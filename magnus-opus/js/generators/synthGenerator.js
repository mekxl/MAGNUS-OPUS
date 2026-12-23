/**
 * MAGNUS OPUS — Gerador Geral de Synth (Sessão 6.5)
 * Identidade própria experimental: sequências repetitivas, drones/sustentados,
 * padrões rítmicos, motivos sintéticos, combinações de durações e minimalismo.
 */

import { getScalePitchClasses } from "../engines/theory/scales.js";
import { createNoteEvent, createTrackData } from "../engines/midi/noteData.js";
import { midiToNote } from "../engines/theory/notes.js";

export const SYNTH_MODES = Object.freeze({
  experimental: "Experimental (Durações Mistas)",
  rhythmic: "Sequência Rítmica Modular",
  minimal: "Minimalista / Hipnótico",
  atmospheric: "Atmosférico / Drones",
  motif: "Motivo Sintético Repetitivo"
});

function createRng(seed) {
  let s = (Number(seed) >>> 0) || (Date.now() >>> 0);
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSynth({
  root = "A",
  scaleId = "minor",
  octave = 4,
  bars = 4,
  mode = "experimental",
  density = 55,
  complexity = 55,
  variation = 40,
  bpm = 128,
  seed = null
} = {}) {
  const pitchClasses = getScalePitchClasses(root, scaleId);
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createRng(actualSeed);
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const baseMidi = (Math.max(3, Math.min(5, octave)) + 1) * 12 + pitchClasses[0];

  const notes = [];
  const totalBeats = safeBars * 4;
  let cursor = 0;

  // Durações combinadas para identidade própria de sintetizador modular
  const durationPools = {
    experimental: [0.25, 0.5, 0.75, 1.5, 0.25],
    rhythmic: [0.25, 0.25, 0.5, 0.25],
    minimal: [1.0, 2.0, 1.5],
    atmospheric: [2.0, 3.0, 4.0],
    motif: [0.5, 0.25, 0.75, 0.5]
  };
  const dPool = durationPools[mode] || durationPools.experimental;

  // Cria uma célula cíclica de graus (3 a 5 notas) — soa intencional, não aleatório
  const cellLen = mode === "minimal" ? 3 : mode === "motif" ? 4 : 5;
  const degreeCell = [];
  for (let i = 0; i < cellLen; i++) {
    degreeCell.push(i === 0 ? 0 : [0, 1, 2, 4, 5, 6][Math.floor(rng() * 6)] % pitchClasses.length);
  }

  let stepIdx = 0;
  while (cursor < totalBeats) {
    const stepDur = dPool[stepIdx % dPool.length];
    const shouldPlay = stepIdx === 0 || rng() < (density / 100) * 0.85 + 0.15;

    if (shouldPlay) {
      let deg = degreeCell[stepIdx % degreeCell.length];
      if (rng() < variation / 100 && complexity > 40) {
        deg = (deg + (rng() < 0.5 ? 1 : -1) + pitchClasses.length) % pitchClasses.length;
      }
      const diff = (pitchClasses[deg] - pitchClasses[0] + 12) % 12;
      const octShift = rng() < complexity / 250 ? 12 : 0;
      const midi = Math.max(48, Math.min(86, baseMidi + diff + octShift));
      const clampedDur = Math.min(stepDur, totalBeats - cursor);

      if (clampedDur > 0.05) {
        notes.push(
          createNoteEvent({
            midi,
            startBeat: Number(cursor.toFixed(4)),
            durationBeats: Number((clampedDur * (mode === "atmospheric" ? 0.96 : 0.78)).toFixed(3)),
            velocity: Math.max(55, Math.min(120, Math.round(92 + (stepIdx % 2 === 0 ? 8 : -8) + (rng() - 0.5) * 14))),
            channel: 7
          })
        );
      }
    }

    cursor += stepDur;
    stepIdx += 1;
  }

  const track = createTrackData({
    name: `Synth - ${SYNTH_MODES[mode] || mode}`,
    channel: 7,
    notes
  });

  return {
    track,
    meta: {
      mode,
      modeName: SYNTH_MODES[mode] || mode,
      bars: safeBars,
      bpm,
      root,
      scaleId,
      seed: actualSeed,
      noteCount: track.notes.length,
      noteRange: track.notes.length
        ? `${midiToNote(Math.min(...track.notes.map((n) => n.midi)))} – ${midiToNote(Math.max(...track.notes.map((n) => n.midi)))}`
        : "—"
    }
  };
}
