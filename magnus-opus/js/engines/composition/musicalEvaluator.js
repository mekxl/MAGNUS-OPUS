/**
 * MAGNUS OPUS — Avaliador Central de Candidatos Musicais
 * Avalia sequências nas dimensões Harmonia, Melodia, Ritmo e Estrutura
 * com pesos distintos para Bass e Lead.
 */

import { isMidiInScale } from "../theory/scales.js";

function clampScore(val) {
  return Math.max(0, Math.min(100, Math.round(val)));
}

function computeBasicStats(notes, bars = 4) {
  if (!notes || notes.length === 0) {
    return {
      count: 0,
      avgDuration: 0,
      shortNoteRatio: 1,
      leapRatio: 0,
      largeLeapCount: 0,
      avgInterval: 0,
      range: 0,
      outOfScaleCount: 0,
      restRatio: 1,
      downbeatRatio: 0,
      syncopationRatio: 0
    };
  }

  const totalBeats = Math.max(4, bars * 4);
  const durations = notes.map((n) => n.durationBeats);
  const avgDuration = durations.reduce((a, b) => a + b, 0) / notes.length;
  const shortNotes = notes.filter((n) => n.durationBeats <= 0.26).length;
  const shortNoteRatio = shortNotes / notes.length;

  let totalInterval = 0;
  let leapCount = 0;
  let largeLeapCount = 0;
  for (let i = 1; i < notes.length; i++) {
    const diff = Math.abs(notes[i].midi - notes[i - 1].midi);
    totalInterval += diff;
    if (diff >= 5) leapCount += 1;
    if (diff >= 10) largeLeapCount += 1;
  }
  const avgInterval = notes.length > 1 ? totalInterval / (notes.length - 1) : 0;
  const leapRatio = notes.length > 1 ? leapCount / (notes.length - 1) : 0;

  const midis = notes.map((n) => n.midi);
  const range = Math.max(...midis) - Math.min(...midis);

  const coveredBeats = Math.min(
    totalBeats,
    notes.reduce((acc, n) => acc + n.durationBeats, 0)
  );
  const restRatio = Math.max(0, 1 - coveredBeats / totalBeats);

  const downbeats = notes.filter((n) => Math.abs(n.startBeat % 1) < 0.08).length;
  const offbeats = notes.filter((n) => Math.abs((n.startBeat % 0.5) - 0.25) < 0.08).length;

  return {
    count: notes.length,
    avgDuration: Number(avgDuration.toFixed(3)),
    shortNoteRatio: Number(shortNoteRatio.toFixed(3)),
    leapRatio: Number(leapRatio.toFixed(3)),
    largeLeapCount,
    avgInterval: Number(avgInterval.toFixed(2)),
    range,
    restRatio: Number(restRatio.toFixed(3)),
    downbeatRatio: Number((downbeats / notes.length).toFixed(3)),
    syncopationRatio: Number((offbeats / notes.length).toFixed(3))
  };
}

/**
 * Avalia um candidato de BASS considerando sua função rítmica, harmônica e de sustentação.
 */
export function evaluateBassCandidate({
  notes,
  root,
  scaleId,
  bars = 4,
  sustain = 60,
  fragmentation = 25,
  syncopation = 30
}) {
  const stats = computeBasicStats(notes, bars);
  const penalties = [];

  if (stats.count === 0) {
    return { total: 0, harmony: 0, melody: 0, rhythm: 0, structure: 0, stats, penalties: ["Sem notas"] };
  }

  // Harmonia
  const outOfScale = notes.filter((n) => !isMidiInScale(n.midi, root, scaleId)).length;
  const rootPc = notes[0].midi % 12;
  const rootRatio = notes.filter((n) => n.midi % 12 === rootPc).length / stats.count;
  let harmony = 100 - outOfScale * 18;
  if (rootRatio < 0.25) {
    harmony -= 22;
    penalties.push("Pouca presença de notas fundamentais");
  }

  // Melodia (no Bass, intervalos menores e saltos de oitava são bem-vindos)
  let melody = 92;
  if (stats.avgInterval > 7) {
    melody -= (stats.avgInterval - 7) * 5;
    penalties.push("Intervalos excessivamente amplos");
  }
  if (stats.range > 20) {
    melody -= 15;
    penalties.push("Extensão de oitavas exagerada para Bass");
  }

  // Ritmo (penaliza fragmentação excessiva quando usuário pediu sustentação)
  let rhythm = 95;
  const expectedMinDur = sustain >= 65 ? 0.65 : sustain >= 40 ? 0.42 : 0.25;
  if (stats.avgDuration < expectedMinDur) {
    rhythm -= (expectedMinDur - stats.avgDuration) * 70;
    penalties.push("Duração média abaixo do desejado (fragmentado)");
  }
  if (fragmentation < 45 && stats.shortNoteRatio > 0.45) {
    rhythm -= (stats.shortNoteRatio - 0.45) * 80;
    penalties.push("Excesso de notas curtas (<= 1/16)");
  }
  if (syncopation < 40 && stats.syncopationRatio > 0.5) {
    rhythm -= 16;
    penalties.push("Sincopação exagerada para o ajuste atual");
  }

  // Estrutura (ancoragem no tempo 1 e continuidade entre compassos)
  let structure = 85;
  if (notes.some((n) => Math.abs(n.startBeat) < 0.05)) structure += 10;
  else {
    structure -= 15;
    penalties.push("Ausência de nota estrutural no tempo 1");
  }

  const total = clampScore(harmony * 0.3 + melody * 0.15 + rhythm * 0.35 + structure * 0.2);
  return {
    total,
    harmony: clampScore(harmony),
    melody: clampScore(melody),
    rhythm: clampScore(rhythm),
    structure: clampScore(structure),
    stats,
    penalties
  };
}

/**
 * Avalia um candidato de LEAD considerando fraseado, contorno, pausas, duração e resolução.
 */
export function evaluateLeadCandidate({
  notes,
  root,
  scaleId,
  bars = 4,
  targetDuration = 60,
  targetRests = 35
}) {
  const stats = computeBasicStats(notes, bars);
  const penalties = [];

  if (stats.count === 0) {
    return { total: 0, harmony: 0, melody: 0, rhythm: 0, structure: 0, stats, penalties: ["Sem notas"] };
  }

  // Harmonia
  const outOfScale = notes.filter((n) => !isMidiInScale(n.midi, root, scaleId)).length;
  const harmony = 100 - outOfScale * 20;

  // Melodia (controla saltos grandes e exige variação de altura)
  let melody = 96;
  if (stats.largeLeapCount > Math.max(1, Math.floor(stats.count * 0.18))) {
    melody -= stats.largeLeapCount * 6;
    penalties.push("Excesso de saltos melódicos grandes");
  }
  if (stats.range < 4) {
    melody -= 24;
    penalties.push("Melodia muito estática (extensão < 4 semitons)");
  }
  if (stats.range > 24) {
    melody -= 15;
    penalties.push("Extensão melódica excessiva (> 2 oitavas)");
  }

  // Ritmo (durações expressivas + pausas intencionais)
  let rhythm = 95;
  const minExpectedDur = targetDuration >= 65 ? 0.7 : targetDuration >= 40 ? 0.45 : 0.28;
  if (stats.avgDuration < minExpectedDur) {
    rhythm -= (minExpectedDur - stats.avgDuration) * 65;
    penalties.push("Notas curtas demais para o ajuste de duração média");
  }
  if (stats.shortNoteRatio > 0.5) {
    rhythm -= 22;
    penalties.push("Mais de 50% das notas são muito curtas");
  }
  if (targetRests >= 25 && stats.restRatio < 0.1) {
    rhythm -= 16;
    penalties.push("Falta de pausas / respiração musical");
  }

  // Estrutura (resolução e presença de motivo)
  let structure = 85;
  if (stats.count >= bars * 2 && stats.count <= bars * 10) structure += 10;
  else if (stats.count > bars * 12) {
    structure -= 18;
    penalties.push("Densidade excessiva (perda de clareza da frase)");
  }

  const total = clampScore(harmony * 0.28 + melody * 0.32 + rhythm * 0.25 + structure * 0.15);
  return {
    total,
    harmony: clampScore(harmony),
    melody: clampScore(melody),
    rhythm: clampScore(rhythm),
    structure: clampScore(structure),
    stats,
    penalties
  };
}
