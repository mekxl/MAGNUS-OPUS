/**
 * MAGNUS OPUS — Harmonic Intelligence Engine (MIC · Fase 1)
 * Compreende a função harmônica de cada nota em relação ao acorde ativo e à escala:
 * fundamental, terça, quinta, sétima, extensão, nota de passagem, aproximação e tensão.
 */

import { getScalePitchClasses, isMidiInScale } from "../theory/scales.js";

/**
 * Classifica uma nota MIDI frente ao acorde ativo e à escala global.
 */
export function classifyNoteHarmony({
  midi,
  chord = null,
  root = "A",
  scaleId = "minor"
}) {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  const inScale = isMidiInScale(midi, root, scaleId);
  const scalePcs = getScalePitchClasses(root, scaleId);

  if (!chord || !Array.isArray(chord.midiNotes) || chord.midiNotes.length === 0) {
    const isTonic = pc === scalePcs[0];
    const isFifth = pc === scalePcs[Math.min(4, scalePcs.length - 1)];
    return {
      midi,
      pitchClass: pc,
      inScale,
      inChord: isTonic || isFifth,
      role: isTonic ? "root" : isFifth ? "fifth" : inScale ? "scale-tone" : "outside",
      stability: isTonic ? 100 : isFifth ? 88 : inScale ? 68 : 20,
      needsResolution: !inScale
    };
  }

  const chordPcs = chord.midiNotes.map((m) => ((m % 12) + 12) % 12);
  const chordRootPc = chordPcs[0];
  const intervalFromChordRoot = (pc - chordRootPc + 12) % 12;
  const chordIndex = chordPcs.indexOf(pc);

  if (chordIndex === 0) {
    return { midi, pitchClass: pc, inScale, inChord: true, role: "root", stability: 100, needsResolution: false };
  }
  if (intervalFromChordRoot === 3 || intervalFromChordRoot === 4) {
    return { midi, pitchClass: pc, inScale, inChord: true, role: "third", stability: 90, needsResolution: false };
  }
  if (intervalFromChordRoot === 7) {
    return { midi, pitchClass: pc, inScale, inChord: true, role: "fifth", stability: 88, needsResolution: false };
  }
  if (chordIndex >= 3 || intervalFromChordRoot === 10 || intervalFromChordRoot === 11) {
    return { midi, pitchClass: pc, inScale, inChord: chordIndex >= 0, role: "seventh", stability: 76, needsResolution: false };
  }

  // Notas fora da tríade/tétrade, mas dentro da escala -> extensões, suspensões ou notas de passagem
  if (inScale) {
    const isTension = intervalFromChordRoot === 1 || intervalFromChordRoot === 2 || intervalFromChordRoot === 5 || intervalFromChordRoot === 6 || intervalFromChordRoot === 8 || intervalFromChordRoot === 9;
    return {
      midi,
      pitchClass: pc,
      inScale: true,
      inChord: false,
      role: isTension ? "tension" : "passing",
      stability: intervalFromChordRoot === 1 || intervalFromChordRoot === 6 ? 45 : 62,
      needsResolution: intervalFromChordRoot === 1 || intervalFromChordRoot === 6
    };
  }

  // Nota cromática (fora da escala) — pode atuar como aproximação se estiver a 1 semitom de nota do acorde
  const isChromaticApproach = chordPcs.some((cPc) => {
    const dist = Math.min((cPc - pc + 12) % 12, (pc - cPc + 12) % 12);
    return dist === 1;
  });

  return {
    midi,
    pitchClass: pc,
    inScale: false,
    inChord: false,
    role: isChromaticApproach ? "approach" : "outside",
    stability: isChromaticApproach ? 38 : 15,
    needsResolution: true
  };
}

/**
 * Sugere a nota de resolução mais próxima dentro do acorde ativo.
 */
export function getNearestChordResolution(midi, chord) {
  if (!chord || !Array.isArray(chord.midiNotes) || chord.midiNotes.length === 0) {
    return midi;
  }
  const chordPcs = chord.midiNotes.map((m) => ((m % 12) + 12) % 12);
  let bestMidi = midi;
  let bestDist = 99;

  for (let delta = -4; delta <= 4; delta++) {
    const candidate = midi + delta;
    if (candidate < 24 || candidate > 108) continue;
    const pc = ((candidate % 12) + 12) % 12;
    if (chordPcs.includes(pc) && Math.abs(delta) < bestDist) {
      bestDist = Math.abs(delta);
      bestMidi = candidate;
    }
  }
  return bestMidi;
}

/**
 * Retorna notas candidatas ponderadas para uma posição métrica específica.
 * Em tempos fortes prioriza notas do acorde; em tempos fracos permite passagem e tensão.
 */
export function getContextualPitchCandidates({
  chord,
  root = "A",
  scaleId = "minor",
  minMidi = 48,
  maxMidi = 76,
  isStrongBeat = true,
  tensionLevel = 40
}) {
  const candidates = [];
  const tFactor = Math.max(0, Math.min(100, Number(tensionLevel) || 0)) / 100;

  for (let midi = minMidi; midi <= maxMidi; midi++) {
    const info = classifyNoteHarmony({ midi, chord, root, scaleId });
    if (!info.inScale && tFactor < 0.65) continue;

    let weight = 0;
    if (info.role === "root") weight = isStrongBeat ? 1.0 : 0.65;
    else if (info.role === "third" || info.role === "fifth") weight = isStrongBeat ? 0.85 : 0.7;
    else if (info.role === "seventh") weight = 0.55 + tFactor * 0.25;
    else if (info.role === "tension" || info.role === "passing") {
      weight = isStrongBeat ? 0.2 + tFactor * 0.45 : 0.55 + tFactor * 0.35;
    } else if (info.role === "approach" && !isStrongBeat && tFactor >= 0.65) {
      weight = 0.25 * tFactor;
    }

    if (weight > 0.05) {
      candidates.push({ midi, weight: Number(weight.toFixed(3)), ...info });
    }
  }

  return candidates.sort((a, b) => b.weight - a.weight);
}
