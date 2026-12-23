/**
 * MAGNUS OPUS — Motor de Teoria Musical: Gerador de Progressões Harmônicas
 * Reutiliza ./notes.js, ./scales.js e ./chords.js.
 * Trabalha com graus da escala, funções harmônicas, condução de vozes
 * e diversidade controlada.
 */

import { getOctaveConvention, midiToNote } from "./notes.js";
import { getScaleDefinition } from "./scales.js";
import {
  buildDiatonicChord,
  applyInversion,
  applyVoicing,
  constrainToRange
} from "./chords.js";

/**
 * Funções harmônicas clássicas por grau (1..7).
 */
export const HARMONIC_FUNCTIONS = Object.freeze({
  1: "tonic",
  2: "subdominant",
  3: "tonic",
  4: "subdominant",
  5: "dominant",
  6: "tonic",
  7: "dominant"
});

/**
 * Estilos harmônicos disponíveis com templates de partida e tendências de transição.
 */
export const HARMONIC_STYLES = Object.freeze({
  conventional: Object.freeze({
    id: "conventional",
    name: "Convencional",
    description: "Equilíbrio clássico entre repouso, movimento e tensão.",
    startDegrees: Object.freeze([1, 6, 4]),
    preferredDegrees: Object.freeze([1, 4, 5, 6, 2, 3, 7]),
    endingDegrees: Object.freeze([5, 4, 1]),
    defaultVoicing: "close",
    preferRootStart: true,
    avoidResolution: false
  }),
  melancholic: Object.freeze({
    id: "melancholic",
    name: "Melancólica",
    description: "Clima introspectivo com ênfase em movimentos descendentes.",
    startDegrees: Object.freeze([1, 6, 4]),
    preferredDegrees: Object.freeze([1, 6, 4, 7, 3, 2, 5]),
    endingDegrees: Object.freeze([4, 7, 6, 5]),
    defaultVoicing: "open",
    preferRootStart: true,
    avoidResolution: false
  }),
  dark: Object.freeze({
    id: "dark",
    name: "Sombria",
    description: "Atmosfera densa para techno, dark synth e subgraves pesados.",
    startDegrees: Object.freeze([1, 2, 6]),
    preferredDegrees: Object.freeze([1, 2, 6, 7, 4, 3, 5]),
    endingDegrees: Object.freeze([2, 7, 6, 1]),
    defaultVoicing: "drop2",
    preferRootStart: true,
    avoidResolution: false
  }),
  tense: Object.freeze({
    id: "tense",
    name: "Tensa",
    description: "Alta carga de instabilidade e expectativa harmônica.",
    startDegrees: Object.freeze([2, 5, 7, 1]),
    preferredDegrees: Object.freeze([2, 5, 7, 3, 6, 4, 1]),
    endingDegrees: Object.freeze([5, 7, 2]),
    defaultVoicing: "drop2",
    preferRootStart: false,
    avoidResolution: true
  }),
  emotional: Object.freeze({
    id: "emotional",
    name: "Emocional",
    description: "Progressões abertas com forte apelo melódico e lírico.",
    startDegrees: Object.freeze([6, 4, 1]),
    preferredDegrees: Object.freeze([6, 4, 1, 5, 3, 7, 2]),
    endingDegrees: Object.freeze([5, 4, 6]),
    defaultVoicing: "spread",
    preferRootStart: false,
    avoidResolution: false
  }),
  cinematic: Object.freeze({
    id: "cinematic",
    name: "Cinematográfica",
    description: "Saltos amplos, acordes abertos e senso de grandeza.",
    startDegrees: Object.freeze([1, 6, 3]),
    preferredDegrees: Object.freeze([1, 6, 3, 7, 4, 2, 5]),
    endingDegrees: Object.freeze([7, 4, 5, 1]),
    defaultVoicing: "spread",
    preferRootStart: true,
    avoidResolution: false
  }),
  resolving: Object.freeze({
    id: "resolving",
    name: "Com Resoluções",
    description: "Cadências claras que retornam à sensação de repouso.",
    startDegrees: Object.freeze([1, 4, 6]),
    preferredDegrees: Object.freeze([1, 4, 5, 2, 6, 7, 3]),
    endingDegrees: Object.freeze([5, 7, 4]),
    defaultVoicing: "close",
    preferRootStart: true,
    avoidResolution: false
  }),
  "sustained-tension": Object.freeze({
    id: "sustained-tension",
    name: "Tensão Prolongada",
    description: "Mantém a energia suspensa evitando o repouso na tônica.",
    startDegrees: Object.freeze([4, 2, 5, 6]),
    preferredDegrees: Object.freeze([2, 4, 5, 7, 3, 6]),
    endingDegrees: Object.freeze([5, 7, 2, 4]),
    defaultVoicing: "drop2",
    preferRootStart: false,
    avoidResolution: true
  })
});

/**
 * Gerador pseudoaleatório determinístico (Mulberry32) para reprodutibilidade via seed.
 */
function createSeededRandom(seed) {
  let state = (Number(seed) >>> 0) || (Date.now() >>> 0);
  return function next() {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Retorna a lista de definições de estilos harmônicos.
 */
export function getHarmonicStyles() {
  return Object.values(HARMONIC_STYLES);
}

/**
 * Retorna a função harmônica de um grau da escala.
 */
export function getHarmonicFunction(degree) {
  const normalized = ((Math.trunc(degree) - 1) % 7) + 1;
  return HARMONIC_FUNCTIONS[normalized] || "tonic";
}

/**
 * Calcula a distância total de condução de vozes entre dois acordes MIDI.
 */
export function voiceLeadingDistance(prevMidiNotes, nextMidiNotes) {
  if (!prevMidiNotes?.length || !nextMidiNotes?.length) return 0;
  const len = Math.min(prevMidiNotes.length, nextMidiNotes.length);
  let total = 0;
  for (let i = 0; i < len; i++) {
    total += Math.abs(prevMidiNotes[i] - nextMidiNotes[i]);
  }
  return total;
}

/**
 * Escolhe a inversão e posição mais suave em relação ao acorde anterior (condução de vozes).
 */
export function applyVoiceLeading(
  prevMidiNotes,
  targetMidiNotes,
  { minMidi = 45, maxMidi = 79 } = {}
) {
  if (!prevMidiNotes || prevMidiNotes.length === 0) {
    return constrainToRange(targetMidiNotes, minMidi, maxMidi);
  }

  let bestNotes = constrainToRange(targetMidiNotes, minMidi, maxMidi);
  let bestScore = voiceLeadingDistance(prevMidiNotes, bestNotes);

  for (let inv = -2; inv <= 2; inv++) {
    const inverted = applyInversion(targetMidiNotes, inv);
    const ranged = constrainToRange(inverted, minMidi, maxMidi);
    const score = voiceLeadingDistance(prevMidiNotes, ranged);
    if (score < bestScore) {
      bestScore = score;
      bestNotes = ranged;
    }
  }

  return bestNotes;
}

function weightedPick(candidates, weights, rng) {
  const total = weights.reduce((acc, w) => acc + Math.max(0, w), 0);
  if (total <= 0) return candidates[0];
  let roll = rng() * total;
  for (let i = 0; i < candidates.length; i++) {
    roll -= Math.max(0, weights[i]);
    if (roll <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

function chooseChordSize(complexity, rng) {
  if (complexity < 25) return 3;
  if (complexity < 65) return rng() < complexity / 100 ? 4 : 3;
  return rng() < (complexity - 55) / 100 ? 5 : 4;
}

/**
 * Escolhe o próximo grau usando função harmônica, estilo e variação controlada.
 */
function pickNextDegree({
  prevDegree,
  stepIndex,
  chordCount,
  scaleLength,
  styleDef,
  variation,
  usedDegrees,
  rng
}) {
  const isLast = stepIndex === chordCount - 1;
  const maxDegree = Math.min(7, scaleLength);

  if (stepIndex === 0) {
    if (styleDef.preferRootStart && variation < 45) {
      return 1;
    }
    const pool = styleDef.startDegrees.filter((d) => d <= maxDegree);
    const weights = pool.map((_, i) => (i === 0 ? 3.2 : 1.5 + variation / 80));
    return weightedPick(pool, weights, rng);
  }

  if (isLast && styleDef.id === "resolving" && prevDegree !== 1) {
    return 1;
  }

  const allDegrees = [];
  for (let d = 1; d <= maxDegree; d++) allDegrees.push(d);

  const prevFunc = getHarmonicFunction(prevDegree);

  const weights = allDegrees.map((deg) => {
    if (deg === prevDegree) {
      // Evita repetição monótona seguida
      return variation > 70 ? 0.35 : 0.08;
    }

    let weight = 1;

    // Prioridade do estilo
    const prefIndex = styleDef.preferredDegrees.indexOf(deg);
    if (prefIndex !== -1) {
      weight += Math.max(0.5, 3 - prefIndex * 0.45);
    }

    // Regras de função harmônica
    const nextFunc = getHarmonicFunction(deg);
    if (prevFunc === "tonic" && nextFunc === "subdominant") weight += 2.2;
    if (prevFunc === "subdominant" && nextFunc === "dominant") weight += 2.5;
    if (prevFunc === "dominant" && nextFunc === "tonic") {
      weight += styleDef.avoidResolution ? 0.35 : 2.8;
    }
    if (styleDef.avoidResolution && deg === 1) {
      weight *= 0.25;
    }

    // Finalização da progressão
    if (isLast && styleDef.endingDegrees.includes(deg)) {
      weight += 2.2;
    }

    // Diversidade controlada: incentiva graus ainda pouco usados
    const timesUsed = usedDegrees.filter((d) => d === deg).length;
    if (timesUsed === 0) {
      weight += 0.6 + (variation / 100) * 1.4;
    } else {
      weight *= Math.max(0.25, 1 - timesUsed * 0.28);
    }

    // Achatamento pela variação
    const flatness = (variation / 100) * 0.65;
    return weight * (1 - flatness) + flatness * 2.0;
  });

  return weightedPick(allDegrees, weights, rng);
}

/**
 * Gera uma progressão harmônica completa com condução de vozes e timing.
 */
export function generateProgression({
  root = "A",
  scaleId = "minor",
  chordCount = 4,
  bars = 4,
  complexity = 45,
  style = "conventional",
  variation = 40,
  octave = 3,
  convention = null,
  seed = null
} = {}) {
  const scale = getScaleDefinition(scaleId);
  const styleDef = HARMONIC_STYLES[style];
  if (!styleDef) {
    const valid = Object.keys(HARMONIC_STYLES).join(", ");
    throw new RangeError(`Estilo harmônico inválido: "${style}". Use um de: ${valid}.`);
  }

  const safeChordCount = Math.max(2, Math.min(16, Math.trunc(Number(chordCount) || 4)));
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const safeComplexity = Math.max(0, Math.min(100, Number(complexity) || 0));
  const safeVariation = Math.max(0, Math.min(100, Number(variation) || 0));
  const activeConvention = convention || getOctaveConvention();
  const actualSeed = seed === null ? Math.floor(Math.random() * 1_000_000_000) : Number(seed);
  const rng = createSeededRandom(actualSeed);

  const totalBeats = safeBars * 4;
  const beatsPerChord = totalBeats / safeChordCount;

  const degrees = [];
  const chords = [];
  let prevMidiNotes = null;
  let totalVoiceDistance = 0;

  for (let i = 0; i < safeChordCount; i++) {
    const prevDegree = i > 0 ? degrees[i - 1] : null;
    const degree = pickNextDegree({
      prevDegree,
      stepIndex: i,
      chordCount: safeChordCount,
      scaleLength: scale.intervals.length,
      styleDef,
      variation: safeVariation,
      usedDegrees: degrees,
      rng
    });
    degrees.push(degree);

    const size = chooseChordSize(safeComplexity, rng);
    const voicing =
      safeComplexity > 65 && rng() < 0.45 ? "drop2" : styleDef.defaultVoicing;

    const baseChord = buildDiatonicChord(root, scaleId, degree, {
      octave,
      size,
      inversion: 0,
      voicing: "close",
      convention: activeConvention
    });

    const voiced = applyVoicing(baseChord.midiNotes, voicing);
    const ledMidiNotes = applyVoiceLeading(prevMidiNotes, voiced, {
      minMidi: octave * 12 + 9,
      maxMidi: (octave + 2) * 12 + 7
    });

    if (prevMidiNotes) {
      totalVoiceDistance += voiceLeadingDistance(prevMidiNotes, ledMidiNotes);
    }

    const useFlats = scale.preferFlats;
    const notes = ledMidiNotes.map((m) =>
      midiToNote(m, { convention: activeConvention, preferFlats: useFlats })
    );

    chords.push({
      index: i,
      degree,
      roman: baseChord.roman,
      harmonicFunction: getHarmonicFunction(degree),
      root: baseChord.root,
      type: baseChord.type,
      symbol: baseChord.symbol,
      name: baseChord.name,
      voicing,
      startBeat: Number((i * beatsPerChord).toFixed(3)),
      durationBeats: Number(beatsPerChord.toFixed(3)),
      midiNotes: ledMidiNotes,
      notes
    });

    prevMidiNotes = ledMidiNotes;
  }

  return {
    root,
    scaleId: scale.id,
    scaleName: scale.name,
    style: styleDef.id,
    styleName: styleDef.name,
    bars: safeBars,
    totalBeats,
    chordCount: safeChordCount,
    complexity: safeComplexity,
    variation: safeVariation,
    convention: activeConvention,
    seed: actualSeed,
    degrees,
    romanSequence: chords.map((c) => c.roman).join(" - "),
    symbolSequence: chords.map((c) => c.symbol).join(" - "),
    averageVoiceLeadingDistance:
      safeChordCount > 1
        ? Number((totalVoiceDistance / (safeChordCount - 1)).toFixed(2))
        : 0,
    chords
  };
}
