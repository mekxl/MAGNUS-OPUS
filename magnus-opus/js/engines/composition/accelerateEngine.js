/**
 * MAGNUS OPUS — Motor de Aceleração Musical (ACELERAR)
 * Enriquece melodias existentes de Lead e Bass de forma não destrutiva,
 * preservando exatamente as notas originais (pitch, startBeat, durationBeats, velocity, channel).
 * As novas notas recebem `source: "accelerate"`.
 */

import { getScalePitchClasses } from "../theory/scales.js";
import { createNoteEvent } from "../midi/noteData.js";
import { createSeededRng } from "./motifEngine.js";
import { evaluateMIS } from "./misEngine.js";

export const ACCELERATE_INTENSITIES = Object.freeze({
  discreto: { id: "discreto", name: "Discreto" },
  moderado: { id: "moderado", name: "Moderado" },
  insano: { id: "insano", name: "Insano" }
});

const LEAD_CONFIG = {
  discreto: { fillChance: 0.35, maxPerGap: 1, seqChance: 0.15, syncChance: 0.2, minGap: 0.75, velDrop: 14 },
  moderado: { fillChance: 0.65, maxPerGap: 2, seqChance: 0.4, syncChance: 0.35, minGap: 0.5, velDrop: 10 },
  insano: { fillChance: 0.88, maxPerGap: 3, seqChance: 0.65, syncChance: 0.5, minGap: 0.4, velDrop: 6 }
};

const BASS_CONFIG = {
  discreto: { fillChance: 0.28, maxPerGap: 1, approachChance: 0.4, syncChance: 0.18, minGap: 0.75, velDrop: 16 },
  moderado: { fillChance: 0.55, maxPerGap: 2, approachChance: 0.6, syncChance: 0.35, minGap: 0.5, velDrop: 12 },
  insano: { fillChance: 0.8, maxPerGap: 2, approachChance: 0.75, syncChance: 0.5, minGap: 0.45, velDrop: 8 }
};

function snapToScaleMidi(targetMidi, pitchClasses, minMidi = 24, maxMidi = 96) {
  let best = targetMidi;
  let bestDist = 99;
  for (let delta = -2; delta <= 2; delta++) {
    const candidate = targetMidi + delta;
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
 * Analisa a melodia original antes de inserir qualquer nota.
 */
export function analyzeMelody(notes, bars = 4) {
  const totalBeats = Math.max(4, (Number(bars) || 4) * 4);
  if (!Array.isArray(notes) || notes.length === 0) {
    return { count: 0, totalBeats, avgDuration: 0, densityPerBar: 0, barCounts: [], restTotal: totalBeats };
  }

  const sorted = [...notes].sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);
  const durations = sorted.map((n) => n.durationBeats);
  const avgDuration = durations.reduce((a, b) => a + b, 0) / sorted.length;

  const barCounts = [];
  for (let b = 0; b < bars; b++) {
    barCounts.push(sorted.filter((n) => n.startBeat >= b * 4 && n.startBeat < (b + 1) * 4).length);
  }

  const covered = Math.min(totalBeats, durations.reduce((a, b) => a + b, 0));
  return {
    count: sorted.length,
    totalBeats,
    avgDuration: Number(avgDuration.toFixed(3)),
    densityPerBar: Number((sorted.length / Math.max(1, bars)).toFixed(2)),
    barCounts,
    restTotal: Number(Math.max(0, totalBeats - covered).toFixed(3)),
    sorted
  };
}

/**
 * Detecta e classifica lacunas entre pares de notas consecutivas.
 * Classes:
 * - A: Pausa musical intencional (preservar)
 * - B: Espaço adequado para preenchimento
 * - C: Espaço excessivamente longo
 * - D: Oportunidade de sequência melódica
 * - E: Região que exige preservação de sustentação
 */
export function detectGaps(sortedNotes, totalBeats, intensityCfg) {
  const gaps = [];
  if (!sortedNotes || sortedNotes.length === 0) return gaps;

  for (let i = 0; i < sortedNotes.length; i++) {
    const curr = sortedNotes[i];
    const next = sortedNotes[i + 1] || null;
    const currEnd = curr.startBeat + curr.durationBeats;
    const nextStart = next ? next.startBeat : totalBeats;
    const gapBeats = Number((nextStart - currEnd).toFixed(4));

    if (gapBeats < intensityCfg.minGap) continue;

    const pitchDiff = next ? next.midi - curr.midi : 0;
    const absDiff = Math.abs(pitchDiff);

    let type = "B";
    if (curr.durationBeats >= 2.5 && gapBeats < 1.0) type = "E";
    else if (gapBeats >= 2.0) type = "C";
    else if (absDiff >= 4 && gapBeats >= 0.75) type = "D";
    else if (gapBeats <= 0.5 && (i % 4 === 3)) type = "A";

    gaps.push({
      index: i,
      fromNote: curr,
      toNote: next,
      startBeat: currEnd,
      endBeat: nextStart,
      gapBeats,
      pitchDiff,
      type
    });
  }

  return gaps;
}

function buildLeadCandidate({ sorted, gaps, pitchClasses, cfg, rng }) {
  const added = [];

  for (const gap of gaps) {
    if (gap.type === "A" || gap.type === "E") continue;
    if (rng() > cfg.fillChance) continue;

    const count = gap.type === "C" || gap.type === "D"
      ? Math.min(cfg.maxPerGap, Math.max(1, Math.floor(gap.gapBeats / 0.35)))
      : 1;

    const stepDur = Number(Math.min(0.45, Math.max(0.2, gap.gapBeats / (count + 0.35))).toFixed(3));
    const startPitch = gap.fromNote.midi;
    const endPitch = gap.toNote ? gap.toNote.midi : startPitch;

    for (let k = 0; k < count; k++) {
      const t = (k + 1) / (count + 1);
      const interpolated = Math.round(startPitch + (endPitch - startPitch) * t);
      const nudge = count === 1 && rng() < cfg.syncChance ? (rng() < 0.5 ? 2 : -2) : 0;
      const midi = snapToScaleMidi(interpolated + nudge, pitchClasses, 48, 88);

      const rawStart = gap.startBeat + k * stepDur + (rng() < cfg.syncChance * 0.4 ? 0.05 : 0);
      const startBeat = Number(Math.min(gap.endBeat - 0.18, rawStart).toFixed(3));
      if (startBeat <= gap.fromNote.startBeat + 0.05 || startBeat >= gap.endBeat - 0.1) continue;

      const note = createNoteEvent({
        midi,
        startBeat,
        durationBeats: Math.max(0.16, Math.min(gap.endBeat - startBeat - 0.02, Number((stepDur * 0.85).toFixed(3)))),
        velocity: Math.max(55, Math.min(124, gap.fromNote.velocity - cfg.velDrop + Math.round((rng() - 0.5) * 10))),
        channel: gap.fromNote.channel ?? 2
      });
      note.source = "accelerate";
      added.push(note);
    }
  }

  return added;
}

function buildBassCandidate({ sorted, gaps, pitchClasses, cfg, kickTrack, rng }) {
  const added = [];
  const rootPc = pitchClasses[0];
  const kickBeats = kickTrack?.notes?.map((n) => n.startBeat) || [];

  for (const gap of gaps) {
    if (gap.type === "A" || gap.type === "E") continue;
    if (rng() > cfg.fillChance) continue;

    const count = gap.type === "C" ? Math.min(cfg.maxPerGap, 2) : 1;
    const stepDur = Number(Math.min(0.42, Math.max(0.22, gap.gapBeats / (count + 0.5))).toFixed(3));

    for (let k = 0; k < count; k++) {
      let startBeat = Number((gap.startBeat + gap.gapBeats * ((k + 1) / (count + 1)) - stepDur * 0.35).toFixed(3));
      // Evita cair exatamente em cima de outro ataque ou fora da lacuna
      if (startBeat < gap.startBeat + 0.05 || startBeat >= gap.endBeat - 0.15) continue;

      // No Bass, aproxima da fundamental/oitava/quinta sem virar um Lead grave
      let targetMidi = gap.fromNote.midi;
      if (gap.toNote && rng() < cfg.approachChance) {
        const dir = gap.toNote.midi >= gap.fromNote.midi ? -1 : 1;
        targetMidi = gap.toNote.midi + dir * (rng() < 0.65 ? 2 : 1);
      } else if (rng() < 0.45) {
        targetMidi = gap.fromNote.midi + (rng() < 0.5 ? 7 : 12);
      } else {
        targetMidi = gap.fromNote.midi - (gap.fromNote.midi % 12) + rootPc;
      }

      const midi = snapToScaleMidi(targetMidi, pitchClasses, 26, 52);
      const onKick = kickBeats.some((kb) => Math.abs(kb - startBeat) < 0.08);
      const vel = Math.max(
        60,
        Math.min(124, gap.fromNote.velocity - cfg.velDrop + (onKick ? 6 : -2))
      );

      const note = createNoteEvent({
        midi,
        startBeat,
        durationBeats: Math.max(0.18, Math.min(gap.endBeat - startBeat - 0.02, Number((stepDur * 0.82).toFixed(3)))),
        velocity: vel,
        channel: gap.fromNote.channel ?? 0
      });
      note.source = "accelerate";
      added.push(note);
    }
  }

  return added;
}

/**
 * Executa o enriquecimento ACELERAR sobre uma cópia imutável das notas originais.
 *
 * @param {object} params
 * @param {"lead"|"bass"} params.instrument
 * @param {Array<object>} params.baseNotes - Notas originais (nunca são alteradas).
 * @param {string} [params.root="A"]
 * @param {string} [params.scaleId="minor"]
 * @param {number} [params.bars=4]
 * @param {number} [params.bpm=128]
 * @param {string} [params.genre="dark-techno"]
 * @param {"discreto"|"moderado"|"insano"} [params.intensity="moderado"]
 * @param {object|null} [params.kickTrack=null]
 * @param {number|null} [params.seed=null]
 */
export function accelerateMelody({
  instrument = "lead",
  baseNotes = [],
  root = "A",
  scaleId = "minor",
  bars = 4,
  bpm = 128,
  genre = "dark-techno",
  intensity = "moderado",
  kickTrack = null,
  seed = null
}) {
  const safeIntensity = ACCELERATE_INTENSITIES[intensity] ? intensity : "moderado";
  const cfg = instrument === "bass" ? BASS_CONFIG[safeIntensity] : LEAD_CONFIG[safeIntensity];
  const pitchClasses = getScalePitchClasses(root, scaleId);
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createSeededRng(actualSeed);

  // Copia profunda das notas originais (marca como "original" sem alterar pitch/tempo/duração/velocity)
  const preservedOriginals = baseNotes.map((n) => ({
    midi: n.midi,
    startBeat: n.startBeat,
    durationBeats: n.durationBeats,
    velocity: n.velocity,
    channel: n.channel ?? (instrument === "bass" ? 0 : 2),
    source: "original"
  }));

  const analysis = analyzeMelody(preservedOriginals, bars);
  const gaps = detectGaps(analysis.sorted || [], analysis.totalBeats, cfg);
  const originalMis = evaluateMIS({
    instrument,
    notes: preservedOriginals,
    root,
    scaleId,
    bars,
    bpm,
    genre
  });

  if (gaps.length === 0) {
    return {
      notes: preservedOriginals,
      addedCount: 0,
      intensity: safeIntensity,
      originalMis,
      acceleratedMis: originalMis,
      analysis,
      seed: actualSeed
    };
  }

  // Gera 3 candidatos internos e seleciona o melhor equilíbrio entre movimento e MIS
  let bestResult = null;
  for (let c = 0; c < 3; c++) {
    const added =
      instrument === "bass"
        ? buildBassCandidate({ sorted: analysis.sorted, gaps, pitchClasses, cfg, kickTrack, rng })
        : buildLeadCandidate({ sorted: analysis.sorted, gaps, pitchClasses, cfg, rng });

    const combined = [...preservedOriginals, ...added].sort(
      (a, b) => a.startBeat - b.startBeat || a.midi - b.midi
    );
    const mis = evaluateMIS({
      instrument,
      notes: combined,
      root,
      scaleId,
      bars,
      bpm,
      genre
    });

    const rankScore = mis.score + (added.length > 0 ? 4 : -10);
    if (!bestResult || rankScore > bestResult.rankScore) {
      bestResult = {
        notes: combined,
        addedCount: added.length,
        intensity: safeIntensity,
        originalMis,
        acceleratedMis: mis,
        analysis,
        seed: actualSeed,
        rankScore
      };
    }
  }

  return bestResult;
}
