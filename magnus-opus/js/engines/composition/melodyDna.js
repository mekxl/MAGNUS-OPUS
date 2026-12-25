/**
 * MAGNUS OPUS — Melody DNA Engine (MIC · Fase 2)
 * Extrai a identidade estrutural de uma melodia (intervalos, contorno, ritmo,
 * durações, pausas, densidade e articulação) independentemente da tonalidade absoluta.
 */

function clamp(val, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(val)));
}

/**
 * Extrai o Melody DNA de uma lista de NoteEvents.
 */
export function extractMelodyDNA(notes = [], bars = 4) {
  const totalBeats = Math.max(4, (Number(bars) || 4) * 4);
  if (!Array.isArray(notes) || notes.length === 0) {
    return {
      empty: true,
      noteCount: 0,
      bars,
      intervals: [],
      directions: [],
      contour: "static",
      rhythmOffsets: [],
      durations: [],
      avgDuration: 0,
      density: 0,
      restRatio: 1,
      range: 0,
      articulation: "staccato",
      anchorBeats: []
    };
  }

  const sorted = [...notes].sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);
  const intervals = [];
  const directions = [];

  for (let i = 1; i < sorted.length; i++) {
    const diff = sorted[i].midi - sorted[i - 1].midi;
    intervals.push(diff);
    directions.push(diff === 0 ? 0 : diff > 0 ? 1 : -1);
  }

  const midis = sorted.map((n) => n.midi);
  const durations = sorted.map((n) => Number(n.durationBeats.toFixed(3)));
  const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
  const covered = Math.min(totalBeats, durations.reduce((a, b) => a + b, 0));
  const restRatio = Number(Math.max(0, 1 - covered / totalBeats).toFixed(3));
  const range = Math.max(...midis) - Math.min(...midis);

  // Contorno geral em 3 terços
  const third = Math.max(1, Math.floor(sorted.length / 3));
  const startAvg = sorted.slice(0, third).reduce((a, n) => a + n.midi, 0) / third;
  const midSlice = sorted.slice(third, third * 2);
  const midAvg = midSlice.length ? midSlice.reduce((a, n) => a + n.midi, 0) / midSlice.length : startAvg;
  const endAvg = sorted.slice(-third).reduce((a, n) => a + n.midi, 0) / third;

  let contour = "static";
  if (midAvg > startAvg + 1.5 && midAvg > endAvg + 1.5) contour = "arch";
  else if (endAvg > startAvg + 2) contour = "ascending";
  else if (startAvg > endAvg + 2) contour = "descending";
  else if (range >= 4) contour = "wave";

  // Assinatura rítmica relativa ao compasso (0..3.75)
  const rhythmOffsets = sorted.map((n) => Number((n.startBeat % 4).toFixed(3)));
  const anchorBeats = sorted
    .filter((n) => Math.abs(n.startBeat % 1) < 0.08)
    .map((n) => Number(n.startBeat.toFixed(3)));

  const articulation = avgDuration >= 0.9 ? "legato" : avgDuration >= 0.4 ? "balanced" : "staccato";
  const density = Number((sorted.length / Math.max(1, bars)).toFixed(2));

  return {
    empty: false,
    noteCount: sorted.length,
    bars,
    intervals,
    directions,
    contour,
    rhythmOffsets,
    durations,
    avgDuration: Number(avgDuration.toFixed(3)),
    density,
    restRatio,
    range,
    articulation,
    anchorBeats
  };
}

/**
 * Compara dois Melody DNAs e retorna uma similaridade estrutural de 0 a 100.
 * Permite verificar se VARY ou Phrase Evolution preservou a identidade original.
 */
export function compareMelodyDNA(dnaA, dnaB) {
  if (!dnaA || !dnaB || dnaA.empty || dnaB.empty) return 0;

  // 1. Similaridade de direção de contorno (40%)
  const minDirLen = Math.min(dnaA.directions.length, dnaB.directions.length);
  let dirMatches = 0;
  for (let i = 0; i < minDirLen; i++) {
    if (dnaA.directions[i] === dnaB.directions[i]) dirMatches += 1;
  }
  const dirScore = minDirLen > 0 ? (dirMatches / Math.max(dnaA.directions.length, dnaB.directions.length)) * 100 : 100;

  // 2. Similaridade rítmica (30%)
  const setA = new Set(dnaA.rhythmOffsets.map((v) => Math.round(v * 4)));
  const setB = new Set(dnaB.rhythmOffsets.map((v) => Math.round(v * 4)));
  const union = new Set([...setA, ...setB]).size || 1;
  let inter = 0;
  setA.forEach((v) => { if (setB.has(v)) inter += 1; });
  const rhythmScore = (inter / union) * 100;

  // 3. Similaridade de duração e contorno global (30%)
  const durDiff = Math.abs(dnaA.avgDuration - dnaB.avgDuration);
  const durScore = Math.max(0, 100 - durDiff * 60);
  const contourBonus = dnaA.contour === dnaB.contour ? 100 : 45;

  return clamp(dirScore * 0.4 + rhythmScore * 0.3 + durScore * 0.15 + contourBonus * 0.15);
}
