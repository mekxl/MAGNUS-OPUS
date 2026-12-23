/**
 * MAGNUS OPUS — Gerador de Bass (Sessão 5.1)
 * 9 gêneros eletrônicos + 7 algoritmos distintos de bassline.
 * Reutiliza o motor de teoria musical e a estrutura padronizada noteData.js.
 */

import { getScalePitchClasses } from "../engines/theory/scales.js";
import { createNoteEvent, createTrackData } from "../engines/midi/noteData.js";
import { midiToNote } from "../engines/theory/notes.js";

export const BASS_GENRES = Object.freeze({
  "dark-techno": Object.freeze({
    id: "dark-techno",
    name: "Dark Techno",
    // Template de 16 steps (0..15): peso rítmico por step
    grid: [0.95, 0.35, 0.85, 0.55, 0.25, 0.75, 0.9, 0.5, 0.95, 0.3, 0.85, 0.6, 0.25, 0.7, 0.9, 0.45],
    octaveOffset: -1,
    baseVelocity: 112,
    defaultDuration: 0.22
  }),
  "industrial-techno": Object.freeze({
    id: "industrial-techno",
    name: "Industrial Techno",
    grid: [1.0, 0.85, 0.4, 0.9, 0.25, 0.8, 0.95, 0.6, 0.95, 0.85, 0.35, 0.9, 0.25, 0.75, 0.95, 0.7],
    octaveOffset: -1,
    baseVelocity: 118,
    defaultDuration: 0.2
  }),
  "melodic-techno": Object.freeze({
    id: "melodic-techno",
    name: "Melodic Techno",
    grid: [0.95, 0.5, 0.9, 0.65, 0.4, 0.85, 0.9, 0.6, 0.95, 0.45, 0.9, 0.7, 0.4, 0.8, 0.85, 0.55],
    octaveOffset: -1,
    baseVelocity: 104,
    defaultDuration: 0.24
  }),
  trance: Object.freeze({
    id: "trance",
    name: "Trance",
    grid: [0.35, 0.95, 0.95, 0.95, 0.35, 0.95, 0.95, 0.95, 0.35, 0.95, 0.95, 0.95, 0.35, 0.95, 0.95, 0.95],
    octaveOffset: -1,
    baseVelocity: 110,
    defaultDuration: 0.2
  }),
  psytrance: Object.freeze({
    id: "psytrance",
    name: "Psytrance",
    grid: [0.15, 1.0, 1.0, 1.0, 0.15, 1.0, 1.0, 1.0, 0.15, 1.0, 1.0, 1.0, 0.15, 1.0, 1.0, 1.0],
    octaveOffset: -1,
    baseVelocity: 116,
    defaultDuration: 0.19
  }),
  "progressive-house": Object.freeze({
    id: "progressive-house",
    name: "Progressive House",
    grid: [0.9, 0.2, 0.75, 0.85, 0.2, 0.6, 0.9, 0.4, 0.85, 0.2, 0.75, 0.85, 0.2, 0.65, 0.85, 0.5],
    octaveOffset: -1,
    baseVelocity: 102,
    defaultDuration: 0.32
  }),
  "tech-house": Object.freeze({
    id: "tech-house",
    name: "Tech House",
    grid: [0.45, 0.2, 0.95, 0.35, 0.2, 0.8, 0.9, 0.3, 0.45, 0.25, 0.95, 0.55, 0.2, 0.75, 0.9, 0.4],
    octaveOffset: -1,
    baseVelocity: 112,
    defaultDuration: 0.24
  }),
  "hard-techno": Object.freeze({
    id: "hard-techno",
    name: "Hard Techno",
    grid: [0.95, 0.7, 0.95, 0.75, 0.2, 0.9, 0.95, 0.8, 0.95, 0.7, 0.95, 0.75, 0.2, 0.9, 0.95, 0.85],
    octaveOffset: -1,
    baseVelocity: 122,
    defaultDuration: 0.2
  }),
  "deep-house": Object.freeze({
    id: "deep-house",
    name: "Deep House",
    grid: [0.95, 0.15, 0.3, 0.85, 0.25, 0.2, 0.75, 0.35, 0.85, 0.15, 0.3, 0.8, 0.2, 0.25, 0.7, 0.35],
    octaveOffset: -1,
    baseVelocity: 98,
    defaultDuration: 0.45
  })
});

export const BASS_ALGORITHMS = Object.freeze({
  repetitive: "Bassline Repetitiva",
  melodic: "Bassline Melódica",
  syncopated: "Bassline Sincopada",
  aggressive: "Bassline Agressiva",
  minimal: "Bassline Minimalista",
  hypnotic: "Bassline Hipnótica",
  varied: "Bassline com Variações"
});

function createRng(seed) {
  let state = (Number(seed) >>> 0) || (Date.now() >>> 0);
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickPitchDegree(algorithm, stepInBar, totalSteps, barIndex, complexity, rng) {
  const c = complexity / 100;
  // Graus da escala (0 = tônica, 1 = 2ª, 2 = 3ª, 3 = 4ª, 4 = 5ª, 5 = 6ª, 6 = 7ª)
  switch (algorithm) {
    case "repetitive":
      if (stepInBar === 14 || stepInBar === 15) return rng() < 0.3 + c * 0.4 ? 4 : 0;
      return 0;

    case "melodic": {
      const contour = [0, 0, 2, 0, 4, 2, 3, 1];
      const base = contour[Math.floor(stepInBar / 2) % contour.length];
      return rng() < c * 0.5 ? (base + (barIndex % 2 === 1 ? 1 : 0)) % 7 : base;
    }

    case "syncopated":
      if (stepInBar % 4 === 2 || stepInBar % 4 === 3) {
        return rng() < 0.45 + c * 0.35 ? 4 : 2;
      }
      return 0;

    case "aggressive":
      // Tônica com tensões de 2ª menor/maior e 5ª/7ª
      if (stepInBar === 11 || stepInBar === 15) return rng() < 0.65 ? 1 : 6;
      return rng() < 0.25 + c * 0.35 ? 4 : 0;

    case "minimal":
      return stepInBar === 14 && rng() < 0.35 + c * 0.3 ? 4 : 0;

    case "hypnotic": {
      const cycle = [0, 0, 0, 4, 0, 0, 2, 0];
      return cycle[(stepInBar + barIndex) % cycle.length];
    }

    case "varied":
    default: {
      if (barIndex % 2 === 0 && stepInBar < 8) return 0;
      if (stepInBar >= 12) return rng() < 0.6 ? 4 : 6;
      return rng() < 0.35 + c * 0.45 ? [0, 2, 3, 4, 5][Math.floor(rng() * 5)] : 0;
    }
  }
}

/**
 * Gera uma linha de Bass completa no formato TrackData padronizado.
 */
export function generateBass({
  root = "A",
  scaleId = "minor",
  octave = 3,
  genre = "dark-techno",
  algorithm = "hypnotic",
  bars = 4,
  groove = 55,
  syncopation = 40,
  density = 65,
  complexity = 45,
  repetition = 65,
  variation = 35,
  octaveMove = 30,
  noteDuration = 28,
  bpm = 128,
  seed = null
} = {}) {
  const genreDef = BASS_GENRES[genre] || BASS_GENRES["dark-techno"];
  const pitchClasses = getScalePitchClasses(root, scaleId);
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createRng(actualSeed);

  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const stepsPerBar = 16;
  const baseOctave = Math.max(1, Math.min(3, octave + genreDef.octaveOffset));
  const rootMidiBase = (baseOctave + 1) * 12 + pitchClasses[0];

  // Constrói o padrão rítmico base de 1 compasso (16 steps)
  const basePattern = [];
  const densityThreshold = 1 - Math.max(0.1, Math.min(1, density / 100));

  for (let s = 0; s < stepsPerBar; s++) {
    let weight = genreDef.grid[s];

    // Ajustes rítmicos por algoritmo
    if (algorithm === "minimal") weight *= s % 2 === 0 ? 0.9 : 0.35;
    if (algorithm === "syncopated" && (s % 4 === 2 || s % 4 === 3)) weight += (syncopation / 100) * 0.45;
    if (algorithm === "aggressive") weight += 0.12;
    if (algorithm === "repetitive" && s % 2 === 0) weight += 0.1;

    // Offbeat groove
    if (s % 4 === 2) weight += (groove / 100) * 0.25;

    const jitter = (rng() - 0.5) * 0.25;
    const active = weight + jitter >= densityThreshold;

    const degreeIndex = pickPitchDegree(algorithm, s, stepsPerBar, 0, complexity, rng) % pitchClasses.length;
    const pitchClass = pitchClasses[degreeIndex];
    const semitoneDiff = (pitchClass - pitchClasses[0] + 12) % 12;
    const octJump = rng() < (octaveMove / 100) * 0.55 ? 12 : 0;

    basePattern.push({
      active,
      midi: Math.max(24, Math.min(55, rootMidiBase + semitoneDiff + octJump)),
      velocity: Math.max(
        60,
        Math.min(127, Math.round(genreDef.baseVelocity + (s % 4 === 0 ? -6 : 6) + (rng() - 0.5) * 18))
      )
    });
  }

  // Garante que pelo menos 1 nota exista no compasso base
  if (!basePattern.some((step) => step.active)) {
    basePattern[0].active = true;
    basePattern[2].active = true;
    basePattern[10].active = true;
  }

  const notes = [];
  const durationBeats = Math.max(
    0.1,
    Math.min(1.5, Number(((noteDuration / 100) * 0.9 + genreDef.defaultDuration * 0.35).toFixed(3)))
  );
  const swingAmount = (groove / 100) * 0.045;

  for (let bar = 0; bar < safeBars; bar++) {
    const keepBase = bar === 0 || rng() < repetition / 100;
    const isTurnaround = bar === safeBars - 1;

    for (let s = 0; s < stepsPerBar; s++) {
      let step = basePattern[s];
      let active = step.active;
      let midi = step.midi;
      let velocity = step.velocity;

      if (!keepBase && rng() < variation / 100) {
        if (rng() < 0.35) active = !active;
        if (active && rng() < 0.45) {
          const deg = pickPitchDegree(algorithm, s, stepsPerBar, bar, complexity, rng) % pitchClasses.length;
          const pc = pitchClasses[deg];
          const diff = (pc - pitchClasses[0] + 12) % 12;
          midi = Math.max(24, Math.min(55, rootMidiBase + diff + (rng() < (octaveMove / 100) * 0.5 ? 12 : 0)));
        }
      }

      // Pequena variação no final do loop (últimos 2 steps do último compasso)
      if (isTurnaround && s >= 14 && rng() < (variation / 100) * 0.8) {
        active = true;
        if (s === 15) {
          const fifth = pitchClasses[Math.min(4, pitchClasses.length - 1)];
          const diff = (fifth - pitchClasses[0] + 12) % 12;
          midi = Math.max(24, Math.min(55, rootMidiBase + diff));
        }
      }

      if (!active) continue;

      const swingOffset = s % 2 === 1 ? swingAmount : 0;
      const startBeat = Number((bar * 4 + s * 0.25 + swingOffset).toFixed(4));

      notes.push(
        createNoteEvent({
          midi,
          startBeat,
          durationBeats,
          velocity,
          channel: 0
        })
      );
    }
  }

  const track = createTrackData({
    name: `Bass - ${genreDef.name}`,
    channel: 0,
    notes
  });

  return {
    track,
    meta: {
      genre: genreDef.id,
      genreName: genreDef.name,
      algorithm,
      algorithmName: BASS_ALGORITHMS[algorithm] || algorithm,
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
