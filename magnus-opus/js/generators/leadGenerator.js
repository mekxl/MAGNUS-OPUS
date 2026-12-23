/**
 * MAGNUS OPUS — Novo Gerador Inteligente de Lead (Hierárquico em 11 Etapas)
 * Constrói frases reais com contorno melódico, hierarquia tonal, durações expressivas,
 * pausas intencionais, desenvolvimento de motivos e avaliação de múltiplos candidatos.
 */

import { getScalePitchClasses } from "../engines/theory/scales.js";
import { createNoteEvent, createTrackData } from "../engines/midi/noteData.js";
import { midiToNote } from "../engines/theory/notes.js";
import {
  CONTOUR_TYPES,
  createSeededRng,
  evaluateContour,
  resolveDurationPalette,
  transformMotif
} from "../engines/composition/motifEngine.js";
import { evaluateLeadCandidate } from "../engines/composition/musicalEvaluator.js";

export const LEAD_STYLES = Object.freeze({
  "dark-techno": Object.freeze({ id: "dark-techno", name: "Dark Techno", baseVelocity: 108, octaveOffset: 1, defaultContour: "descending" }),
  "melodic-techno": Object.freeze({ id: "melodic-techno", name: "Melodic Techno", baseVelocity: 100, octaveOffset: 1, defaultContour: "arch" }),
  trance: Object.freeze({ id: "trance", name: "Trance", baseVelocity: 112, octaveOffset: 1, defaultContour: "ascending" }),
  "progressive-house": Object.freeze({ id: "progressive-house", name: "Progressive House", baseVelocity: 98, octaveOffset: 1, defaultContour: "arch" }),
  "industrial-techno": Object.freeze({ id: "industrial-techno", name: "Industrial Techno", baseVelocity: 114, octaveOffset: 0, defaultContour: "static" }),
  "deep-house": Object.freeze({ id: "deep-house", name: "Deep House", baseVelocity: 92, octaveOffset: 1, defaultContour: "wave" })
});

export const LEAD_ALGORITHMS = Object.freeze({
  motif: "Motivo & Resposta (A / A' / B / A'')",
  callResponse: "Pergunta e Resposta (Pausas)",
  anthemic: "Hook Épico / Crescente",
  hypnotic: "Frase Hipnótica / Loop Curto",
  arpeggiated: "Melodia Quebrada / Expressiva"
});

export { CONTOUR_TYPES };

function degreeToLeadMidi(degreeOffset, pitchClasses, baseOctaveMidi, minMidi, maxMidi) {
  const len = pitchClasses.length;
  const wrapped = ((degreeOffset % len) + len) % len;
  const octShift = Math.floor(degreeOffset / len);
  const diff = (pitchClasses[wrapped] - pitchClasses[0] + 12) % 12;
  let midi = baseOctaveMidi + octShift * 12 + diff;
  while (midi < minMidi && midi + 12 <= 127) midi += 12;
  while (midi > maxMidi && midi - 12 >= 0) midi -= 12;
  return Math.max(0, Math.min(127, midi));
}

function buildLeadMotif({ contour, density, avgDuration, rests, leaps, rng }) {
  const palette = resolveDurationPalette(avgDuration, Math.max(0, 80 - avgDuration));
  const targetNotes = Math.max(2, Math.min(7, Math.round(2 + (density / 100) * 4.5)));
  const chordDegrees = [0, 2, 4, 7];
  const passingDegrees = [1, 3, 5, 6];

  const motif = [];
  let cursor = rests > 55 && rng() < 0.4 ? 0.5 : 0;

  while (cursor < 3.6 && motif.length < targetNotes) {
    const progress = cursor / 4;
    const contourHeight = evaluateContour(contour, progress); // 0..1
    const baseDur = palette[Math.floor(rng() * palette.length)];
    const dur = Math.min(4 - cursor, Math.max(0.25, baseDur));

    const isStrongBeat = Math.abs(cursor % 1) < 0.08;
    const useChordTone = isStrongBeat || rng() < 0.65;
    let degreeOffset;

    if (useChordTone) {
      const idx = Math.round(contourHeight * (chordDegrees.length - 1));
      degreeOffset = chordDegrees[Math.max(0, Math.min(chordDegrees.length - 1, idx))];
    } else {
      const idx = Math.round(contourHeight * (passingDegrees.length - 1));
      degreeOffset = passingDegrees[Math.max(0, Math.min(passingDegrees.length - 1, idx))];
    }

    // Salto controlado apenas quando permitido
    if (motif.length > 0 && rng() < (leaps / 100) * 0.45) {
      degreeOffset += rng() < 0.5 ? 2 : -2;
    }

    motif.push({
      startBeat: Number(cursor.toFixed(3)),
      durationBeats: Number((dur * 0.9).toFixed(3)),
      degreeOffset,
      velocityBoost: isStrongBeat ? 6 : -4
    });

    // Pausa intencional entre motivos/notas
    const pauseChance = (rests / 100) * 0.65;
    const restBeats = rng() < pauseChance ? (rng() < 0.5 ? 0.5 : 0.75) : 0;
    cursor = Number((cursor + dur + restBeats).toFixed(3));
  }

  return motif;
}

function generateSingleLeadCandidate({
  styleDef,
  algorithm,
  contour,
  pitchClasses,
  baseOctaveMidi,
  minMidi,
  maxMidi,
  bars,
  density,
  avgDuration,
  rests,
  leaps,
  motifRepetition,
  variation,
  rng
}) {
  const mainMotif = buildLeadMotif({ contour, density, avgDuration, rests, leaps, rng });
  const notes = [];

  for (let bar = 0; bar < bars; bar++) {
    let phrase;
    if (bar === 0) {
      phrase = mainMotif;
    } else if (bar === 1) {
      phrase = rng() < motifRepetition / 100
        ? transformMotif(mainMotif, "literal")
        : transformMotif(mainMotif, "rhythmic-variation", { variationAmount: variation / 100, rng });
    } else if (bar === 2) {
      phrase = algorithm === "hypnotic"
        ? transformMotif(mainMotif, "literal")
        : transformMotif(mainMotif, "transpose", { shiftDegrees: algorithm === "anthemic" ? 2 : 1, rng });
    } else {
      // Compasso final: conclusão/resolução na tônica ou quinta
      phrase = transformMotif(mainMotif, "alter-end", { shiftDegrees: rng() < 0.75 ? 0 : 4, rng });
    }

    // Call & Response: deixa respiro extra no 2º e 4º compasso
    const keepCount = algorithm === "callResponse" && bar % 2 === 1
      ? Math.max(1, Math.floor(phrase.length * 0.65))
      : phrase.length;

    phrase.slice(0, keepCount).forEach((ev) => {
      const start = bar * 4 + ev.startBeat;
      notes.push(
        createNoteEvent({
          midi: degreeToLeadMidi(ev.degreeOffset, pitchClasses, baseOctaveMidi, minMidi, maxMidi),
          startBeat: Number(start.toFixed(3)),
          durationBeats: Math.max(0.22, Math.min((bar + 1) * 4 - start, ev.durationBeats)),
          velocity: Math.max(68, Math.min(125, Math.round(styleDef.baseVelocity + ev.velocityBoost + (rng() - 0.5) * 12))),
          channel: 2
        })
      );
    });
  }

  return notes;
}

export function generateLead({
  root = "A",
  scaleId = "minor",
  octave = 4,
  style = "melodic-techno",
  algorithm = "motif",
  contour = "arch",
  bars = 4,
  complexity = 50,
  density = 50,
  avgDuration = 62,
  rests = 35,
  range = 14,
  leaps = 30,
  motifRepetition = 70,
  variation = 35,
  bpm = 128,
  seed = null
} = {}) {
  const styleDef = LEAD_STYLES[style] || LEAD_STYLES["melodic-techno"];
  const pitchClasses = getScalePitchClasses(root, scaleId);
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createSeededRng(actualSeed);

  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const safeRange = Math.max(7, Math.min(28, Math.round(Number(range) || 14)));
  const baseOctave = Math.max(3, Math.min(5, octave + styleDef.octaveOffset));
  const baseOctaveMidi = (baseOctave + 1) * 12 + pitchClasses[0];
  const minMidi = Math.max(52, baseOctaveMidi - 2);
  const maxMidi = Math.min(91, minMidi + safeRange);
  const activeContour = contour || styleDef.defaultContour;

  // Avalia 6 candidatos e escolhe o mais coerente
  let bestNotes = [];
  let bestEval = null;

  for (let c = 0; c < 6; c++) {
    const candidateNotes = generateSingleLeadCandidate({
      styleDef,
      algorithm,
      contour: activeContour,
      pitchClasses,
      baseOctaveMidi,
      minMidi,
      maxMidi,
      bars: safeBars,
      density,
      avgDuration,
      rests,
      leaps,
      motifRepetition,
      variation,
      rng
    });
    const evaluation = evaluateLeadCandidate({
      notes: candidateNotes,
      root,
      scaleId,
      bars: safeBars,
      targetDuration: avgDuration,
      targetRests: rests
    });
    if (!bestEval || evaluation.total > bestEval.total) {
      bestEval = evaluation;
      bestNotes = candidateNotes;
    }
  }

  const track = createTrackData({
    name: `Lead - ${styleDef.name}`,
    channel: 2,
    notes: bestNotes
  });

  return {
    track,
    evaluation: bestEval,
    meta: {
      style: styleDef.id,
      styleName: styleDef.name,
      algorithm,
      algorithmName: LEAD_ALGORITHMS[algorithm] || algorithm,
      contour: activeContour,
      bars: safeBars,
      bpm,
      root,
      scaleId,
      seed: actualSeed,
      score: bestEval.total,
      avgDuration: bestEval.stats.avgDuration,
      noteCount: track.notes.length,
      noteRange: track.notes.length
        ? `${midiToNote(Math.min(...track.notes.map((n) => n.midi)))} – ${midiToNote(Math.max(...track.notes.map((n) => n.midi)))}`
        : "—"
    }
  };
}
