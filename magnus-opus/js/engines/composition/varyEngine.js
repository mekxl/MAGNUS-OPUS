/**
 * MAGNUS OPUS — Intelligent VARY Engine (MIC · Fase 4)
 * Gera novas versões de uma melodia existente preservando parte da sua identidade
 * (Melody DNA), com múltiplos modos de variação e avaliação pelo MIS.
 */

import { getScalePitchClasses } from "../theory/scales.js";
import { createNoteEvent } from "../midi/noteData.js";
import { createSeededRng } from "./motifEngine.js";
import { extractMelodyDNA, compareMelodyDNA } from "./melodyDna.js";
import { evaluateMIS } from "./misEngine.js";

export const VARY_MODES = Object.freeze({
  subtle: "Variação Sutil",
  "same-motif-new-rhythm": "Mesmo Motivo, Ritmo Diferente",
  "same-rhythm-new-intervals": "Mesmo Ritmo, Intervalos Diferentes",
  "more-tension": "Mais Tensão",
  "more-melodic": "Mais Melódica",
  "more-aggressive": "Mais Agressiva",
  "more-minimal": "Mais Minimalista",
  "more-complex": "Mais Complexa",
  "more-repetitive": "Mais Repetitiva",
  "different-contour": "Contorno Diferente",
  radical: "Transformação Radical"
});

function snapToScaleMidi(targetMidi, pitchClasses, minMidi = 26, maxMidi = 91) {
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
 * Aplica o modo VARY escolhido sobre uma cópia das notas originais.
 *
 * @param {object} params
 * @param {Array<object>} params.baseNotes - Notas originais (não são mutadas).
 * @param {"lead"|"bass"} [params.instrument="lead"]
 * @param {string} [params.mode="subtle"]
 * @param {number} [params.preservation=70] - 0..100 (quanto maior, mais fiel ao DNA original)
 * @param {string} [params.root="A"]
 * @param {string} [params.scaleId="minor"]
 * @param {number} [params.bars=4]
 * @param {number} [params.bpm=128]
 * @param {string} [params.genre="dark-techno"]
 * @param {number|null} [params.seed=null]
 */
export function varyMelody({
  baseNotes = [],
  instrument = "lead",
  mode = "subtle",
  preservation = 70,
  root = "A",
  scaleId = "minor",
  bars = 4,
  bpm = 128,
  genre = "dark-techno",
  seed = null
}) {
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const totalBeats = safeBars * 4;
  const pitchClasses = getScalePitchClasses(root, scaleId);
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createSeededRng(actualSeed);
  const minMidi = instrument === "bass" ? 26 : 48;
  const maxMidi = instrument === "bass" ? 52 : 88;
  const changeProb = Math.max(0.08, Math.min(0.95, 1 - preservation / 100 + 0.12));

  const originalNotes = baseNotes.map((n) => ({ ...n }));
  const originalDna = extractMelodyDNA(originalNotes, safeBars);
  const originalMis = evaluateMIS({ instrument, notes: originalNotes, root, scaleId, bars: safeBars, bpm, genre });

  if (originalNotes.length === 0) {
    return {
      notes: [],
      mode,
      similarity: 0,
      originalMis,
      variedMis: originalMis,
      seed: actualSeed
    };
  }

  let varied = originalNotes.map((n) => createNoteEvent({ ...n }));

  if (mode === "more-minimal") {
    varied = varied.filter((_, idx) => idx === 0 || rng() > changeProb * 0.65);
  } else if (mode === "more-repetitive") {
    const bar0 = varied.filter((n) => n.startBeat < 4);
    if (bar0.length > 0) {
      varied = [];
      for (let b = 0; b < safeBars; b++) {
        bar0.forEach((n) => {
          varied.push(createNoteEvent({ ...n, startBeat: Number((b * 4 + n.startBeat).toFixed(3)) }));
        });
      }
    }
  } else if (mode === "different-contour") {
    const pivot = varied[0].midi;
    varied = varied.map((n) => {
      const mirrored = pivot - (n.midi - pivot);
      return createNoteEvent({ ...n, midi: snapToScaleMidi(mirrored, pitchClasses, minMidi, maxMidi) });
    });
  } else {
    varied = varied.map((n, idx) => {
      let { midi, startBeat, durationBeats, velocity } = n;

      if (mode === "subtle" && idx > 0 && rng() < changeProb * 0.5) {
        midi = snapToScaleMidi(midi + (rng() < 0.5 ? 2 : -2), pitchClasses, minMidi, maxMidi);
      } else if (mode === "same-motif-new-rhythm" && idx > 0 && rng() < changeProb + 0.2) {
        const shift = rng() < 0.5 ? 0.25 : -0.25;
        startBeat = Math.max(0, Math.min(totalBeats - 0.25, Number((startBeat + shift).toFixed(3))));
      } else if (mode === "same-rhythm-new-intervals" && idx > 0 && rng() < changeProb + 0.2) {
        const step = [2, -2, 3, -3, 5][Math.floor(rng() * 5)];
        midi = snapToScaleMidi(midi + step, pitchClasses, minMidi, maxMidi);
      } else if (mode === "more-tension" && rng() < changeProb + 0.15) {
        midi = snapToScaleMidi(midi + (rng() < 0.5 ? 1 : 6), pitchClasses, minMidi, maxMidi);
        velocity = Math.min(126, velocity + 6);
      } else if (mode === "more-melodic" && idx > 0 && rng() < changeProb + 0.1) {
        const step = rng() < 0.5 ? 2 : 4;
        midi = snapToScaleMidi(midi + (idx % 2 === 0 ? step : -step), pitchClasses, minMidi, maxMidi);
        durationBeats = Math.min(totalBeats - startBeat, Number((durationBeats * 1.15).toFixed(3)));
      } else if (mode === "more-aggressive") {
        velocity = Math.min(127, velocity + 12);
        durationBeats = Math.max(0.18, Number((durationBeats * 0.8).toFixed(3)));
        if (idx > 0 && rng() < changeProb) {
          midi = snapToScaleMidi(midi + (rng() < 0.5 ? -1 : 1), pitchClasses, minMidi, maxMidi);
        }
      } else if (mode === "more-complex" && idx > 0 && rng() < changeProb + 0.2) {
        const shift = rng() < 0.5 ? 0.25 : 0;
        startBeat = Math.max(0, Math.min(totalBeats - 0.25, Number((startBeat + shift).toFixed(3))));
        midi = snapToScaleMidi(midi + (rng() < 0.5 ? 3 : -2), pitchClasses, minMidi, maxMidi);
      } else if (mode === "radical" && idx > 0) {
        const shift = [0, 0.25, -0.25, 0.5][Math.floor(rng() * 4)];
        startBeat = Math.max(0, Math.min(totalBeats - 0.25, Number((startBeat + shift).toFixed(3))));
        midi = snapToScaleMidi(midi + Math.round((rng() - 0.5) * 12), pitchClasses, minMidi, maxMidi);
      }

      return createNoteEvent({
        midi,
        startBeat,
        durationBeats: Math.max(0.15, Math.min(totalBeats - startBeat, durationBeats)),
        velocity,
        channel: n.channel ?? (instrument === "bass" ? 0 : 2)
      });
    });
  }

  varied.sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);
  const variedDna = extractMelodyDNA(varied, safeBars);
  const similarity = compareMelodyDNA(originalDna, variedDna);
  const variedMis = evaluateMIS({ instrument, notes: varied, root, scaleId, bars: safeBars, bpm, genre });

  return {
    notes: varied,
    mode,
    modeName: VARY_MODES[mode] || mode,
    similarity,
    originalMis,
    variedMis,
    seed: actualSeed
  };
}
