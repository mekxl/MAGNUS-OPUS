/**
 * MAGNUS OPUS — Recreate Selected Section Engine (MIC · Fase 4)
 * Recria apenas um trecho de compassos selecionado (ex.: compassos 3–4 ou 13–16),
 * preservando exatamente todas as notas fora da seleção e suportando bloqueios
 * de ritmo, contorno e notas individuais.
 */

import { getScalePitchClasses } from "../theory/scales.js";
import { createNoteEvent } from "../midi/noteData.js";
import { createSeededRng } from "./motifEngine.js";
import { evaluateMIS } from "./misEngine.js";

function snapToScaleMidi(targetMidi, pitchClasses, minMidi, maxMidi) {
  let best = Math.max(minMidi, Math.min(maxMidi, Math.round(targetMidi)));
  let bestDist = 99;
  for (let delta = -3; delta <= 3; delta++) {
    const candidate = Math.round(targetMidi) + delta;
    if (candidate < minMidi || candidate > maxMidi) continue;
    if (pitchClasses.includes(((candidate % 12) + 12) % 12)) {
      if (Math.abs(delta) < bestDist) {
        bestDist = Math.abs(delta);
        best = candidate;
      }
    }
  }
  return best;
}

/**
 * Recria um intervalo de compassos (`startBar` .. `endBar`, 0-based inclusive).
 *
 * @param {object} params
 * @param {Array<object>} params.baseNotes
 * @param {"lead"|"bass"} [params.instrument="lead"]
 * @param {number} [params.startBar=0]
 * @param {number} [params.endBar=0]
 * @param {boolean} [params.lockRhythm=false]
 * @param {boolean} [params.lockContour=false]
 * @param {Array<number>} [params.lockedNoteIndices=[]]
 * @param {string} [params.root="A"]
 * @param {string} [params.scaleId="minor"]
 * @param {number} [params.bars=4]
 * @param {number} [params.bpm=128]
 * @param {string} [params.genre="dark-techno"]
 * @param {number|null} [params.seed=null]
 */
export function regenerateSection({
  baseNotes = [],
  instrument = "lead",
  startBar = 0,
  endBar = 0,
  lockRhythm = false,
  lockContour = false,
  lockedNoteIndices = [],
  root = "A",
  scaleId = "minor",
  bars = 4,
  bpm = 128,
  genre = "dark-techno",
  seed = null
}) {
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const sBar = Math.max(0, Math.min(safeBars - 1, Math.trunc(Number(startBar) || 0)));
  const eBar = Math.max(sBar, Math.min(safeBars - 1, Math.trunc(Number(endBar) || sBar)));
  const rangeStart = sBar * 4;
  const rangeEnd = (eBar + 1) * 4;

  const pitchClasses = getScalePitchClasses(root, scaleId);
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createSeededRng(actualSeed);
  const minMidi = instrument === "bass" ? 26 : 48;
  const maxMidi = instrument === "bass" ? 52 : 88;
  const lockedSet = new Set(lockedNoteIndices);

  const outsideNotes = [];
  const insideNotes = [];

  baseNotes.forEach((n, idx) => {
    const inRange = n.startBeat >= rangeStart - 0.001 && n.startBeat < rangeEnd - 0.001;
    if (!inRange || lockedSet.has(idx)) {
      outsideNotes.push({ ...n });
    } else {
      insideNotes.push({ ...n });
    }
  });

  // Nota âncora antes e depois do trecho para continuidade nas bordas
  const prevNote = [...outsideNotes].filter((n) => n.startBeat < rangeStart).sort((a, b) => b.startBeat - a.startBeat)[0] || null;
  const nextNote = [...outsideNotes].filter((n) => n.startBeat >= rangeEnd).sort((a, b) => a.startBeat - b.startBeat)[0] || null;

  const regenerated = [];

  if (insideNotes.length > 0) {
    insideNotes.forEach((n, idx) => {
      let nextStart = n.startBeat;
      let nextDur = n.durationBeats;
      let nextMidi = n.midi;

      if (!lockRhythm) {
        const shift = [0, 0.25, -0.25, 0.5][Math.floor(rng() * 4)];
        nextStart = Math.max(rangeStart, Math.min(rangeEnd - 0.25, Number((n.startBeat + shift).toFixed(3))));
        nextDur = Math.max(0.2, Math.min(rangeEnd - nextStart, Number((n.durationBeats * (0.85 + rng() * 0.35)).toFixed(3))));
      }

      if (!lockContour) {
        const anchorMidi = idx === 0 && prevNote
          ? prevNote.midi
          : idx === insideNotes.length - 1 && nextNote
          ? nextNote.midi
          : n.midi;
        const step = [-4, -2, 0, 2, 4][Math.floor(rng() * 5)];
        nextMidi = snapToScaleMidi(anchorMidi + step, pitchClasses, minMidi, maxMidi);
      }

      regenerated.push(
        createNoteEvent({
          midi: nextMidi,
          startBeat: nextStart,
          durationBeats: nextDur,
          velocity: n.velocity,
          channel: n.channel ?? (instrument === "bass" ? 0 : 2)
        })
      );
    });
  } else {
    // Se a seção estava vazia, cria uma pequena frase ponte entre as bordas
    const baseMidi = prevNote ? prevNote.midi : (instrument === "bass" ? 36 + pitchClasses[0] : 60 + pitchClasses[0]);
    for (let b = sBar; b <= eBar; b++) {
      regenerated.push(
        createNoteEvent({
          midi: snapToScaleMidi(baseMidi + (b % 2 === 1 ? 2 : 0), pitchClasses, minMidi, maxMidi),
          startBeat: b * 4,
          durationBeats: 1.5,
          velocity: 96,
          channel: instrument === "bass" ? 0 : 2
        })
      );
    }
  }

  const combined = [...outsideNotes, ...regenerated].sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);
  const mis = evaluateMIS({ instrument, notes: combined, root, scaleId, bars: safeBars, bpm, genre });

  return {
    notes: combined,
    preservedCount: outsideNotes.length,
    regeneratedCount: regenerated.length,
    range: { startBar: sBar, endBar: eBar, startBeat: rangeStart, endBeat: rangeEnd },
    mis,
    seed: actualSeed
  };
}
