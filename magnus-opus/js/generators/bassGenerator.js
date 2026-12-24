/**
 * MAGNUS OPUS — Gerador Inteligente de Bass integrado ao MIS
 * Gera múltiplos candidatos, descarta falhas graves, preserva diversidade
 * e anexa o relatório completo `mis`.
 */

import { getScalePitchClasses } from "../engines/theory/scales.js";
import { createNoteEvent, createTrackData } from "../engines/midi/noteData.js";
import { midiToNote } from "../engines/theory/notes.js";
import {
  createSeededRng,
  resolveDurationPalette,
  transformMotif
} from "../engines/composition/motifEngine.js";
import { evaluateMIS } from "../engines/composition/misEngine.js";

export const BASS_GENRES = Object.freeze({
  "dark-techno": Object.freeze({ id: "dark-techno", name: "Dark Techno", octaveOffset: -1, baseVelocity: 112, defaultSustain: 55, defaultFrag: 30 }),
  "industrial-techno": Object.freeze({ id: "industrial-techno", name: "Industrial Techno", octaveOffset: -1, baseVelocity: 118, defaultSustain: 45, defaultFrag: 45 }),
  "melodic-techno": Object.freeze({ id: "melodic-techno", name: "Melodic Techno", octaveOffset: -1, baseVelocity: 104, defaultSustain: 70, defaultFrag: 20 }),
  trance: Object.freeze({ id: "trance", name: "Trance", octaveOffset: -1, baseVelocity: 110, defaultSustain: 40, defaultFrag: 50 }),
  psytrance: Object.freeze({ id: "psytrance", name: "Psytrance", octaveOffset: -1, baseVelocity: 116, defaultSustain: 25, defaultFrag: 65 }),
  "progressive-house": Object.freeze({ id: "progressive-house", name: "Progressive House", octaveOffset: -1, baseVelocity: 102, defaultSustain: 72, defaultFrag: 18 }),
  "tech-house": Object.freeze({ id: "tech-house", name: "Tech House", octaveOffset: -1, baseVelocity: 112, defaultSustain: 52, defaultFrag: 32 }),
  "hard-techno": Object.freeze({ id: "hard-techno", name: "Hard Techno", octaveOffset: -1, baseVelocity: 120, defaultSustain: 48, defaultFrag: 40 }),
  "deep-house": Object.freeze({ id: "deep-house", name: "Deep House", octaveOffset: -1, baseVelocity: 98, defaultSustain: 80, defaultFrag: 12 })
});

export const BASS_ALGORITHMS = Object.freeze({
  hypnotic: "Bassline Hipnótica",
  repetitive: "Bassline Repetitiva",
  melodic: "Bassline Melódica",
  syncopated: "Bassline Sincopada",
  aggressive: "Bassline Agressiva",
  minimal: "Bassline Minimalista",
  varied: "Bassline com Variações"
});

export const KICK_INTERACTION_MODES = Object.freeze({
  independent: "Independente",
  lock: "Coincidir com o Kick",
  answer: "Responder ao Kick (Contratempo)",
  fill: "Preencher Espaços",
  anticipate: "Antecipações"
});

function degreeToBassMidi(degreeOffset, pitchClasses, rootMidiBase) {
  const len = pitchClasses.length;
  const wrapped = ((degreeOffset % len) + len) % len;
  const octShift = Math.floor(degreeOffset / len);
  const semitoneDiff = (pitchClasses[wrapped] - pitchClasses[0] + 12) % 12;
  let midi = rootMidiBase + octShift * 12 + semitoneDiff;
  while (midi < 26) midi += 12;
  while (midi > 52) midi -= 12;
  return midi;
}

function buildBassMotif({ algorithm, sustain, fragmentation, density, groove, syncopation, octaveMove, kickTrack, rng }) {
  const palette = resolveDurationPalette(sustain, fragmentation);
  const targetEvents = Math.max(2, Math.min(8, Math.round(2 + (density / 100) * 5)));
  const kickBeats = kickTrack?.notes?.filter((n) => n.startBeat < 4).map((n) => n.startBeat) || [0, 1, 2, 3];

  const events = [];
  let cursor = 0;

  if (algorithm === "minimal") {
    events.push({ startBeat: 0, durationBeats: Math.max(1.5, palette[0] * 0.75), degreeOffset: 0, velocityBoost: 8 });
    if (density >= 35) {
      events.push({ startBeat: 2.5, durationBeats: 1.0, degreeOffset: rng() < 0.35 ? 4 : 0, velocityBoost: -4 });
    }
    return events;
  }

  while (cursor < 3.9 && events.length < targetEvents) {
    const rawDur = palette[Math.floor(rng() * palette.length)];
    const durationBeats = Math.min(4 - cursor, Math.max(0.25, rawDur));
    let startBeat = cursor;

    if (kickBeats.length > 0 && events.length > 0 && kickTrack && rng() < (syncopation / 100) * 0.65) {
      const nearestKick = kickBeats[Math.floor(rng() * kickBeats.length)];
      if (Math.abs(nearestKick - cursor) <= 0.5) startBeat = nearestKick;
    }

    let degreeOffset = 0;
    if (events.length === 0) degreeOffset = 0;
    else if (algorithm === "melodic") degreeOffset = [0, 2, 4, 3, 5][Math.floor(rng() * 5)];
    else if (algorithm === "aggressive") degreeOffset = rng() < 0.65 ? 0 : rng() < 0.5 ? 1 : 4;
    else if (algorithm === "hypnotic" || algorithm === "repetitive") degreeOffset = rng() < 0.72 ? 0 : 4;
    else degreeOffset = rng() < 0.55 ? 0 : rng() < 0.7 ? 4 : 2;

    if (events.length > 0 && rng() < (octaveMove / 100) * 0.45) degreeOffset += 7;

    const grooveAccent = Math.abs((startBeat % 1) - 0.5) < 0.1 && groove > 40 ? 6 : 0;
    events.push({
      startBeat: Number(startBeat.toFixed(3)),
      durationBeats: Number((durationBeats * (0.78 + (sustain / 100) * 0.18)).toFixed(3)),
      degreeOffset,
      velocityBoost: startBeat === 0 ? 8 : grooveAccent
    });

    const gap = rng() < (100 - density) / 140 ? 0.5 : 0;
    cursor = Number((cursor + durationBeats + gap).toFixed(3));
  }

  return events;
}

function generateCandidate(opts) {
  const effectiveKick = opts.kickMode === "independent" ? null : opts.kickTrack;
  const motifBar = buildBassMotif({ ...opts, kickTrack: effectiveKick });
  const notes = [];

  for (let bar = 0; bar < opts.bars; bar++) {
    let barMotif;
    if (bar === 0) barMotif = motifBar;
    else if (bar === 1) {
      barMotif = opts.rng() < opts.repetition / 100
        ? transformMotif(motifBar, "literal")
        : transformMotif(motifBar, "rhythmic-variation", { variationAmount: opts.variation / 100, rng: opts.rng });
    } else if (bar === 2) {
      barMotif = transformMotif(motifBar, opts.complexity > 55 ? "transpose" : "alter-end", {
        shiftDegrees: opts.rng() < 0.5 ? 2 : 4,
        rng: opts.rng
      });
    } else {
      barMotif = transformMotif(motifBar, "alter-end", { shiftDegrees: 4, rng: opts.rng });
    }

    barMotif.forEach((ev) => {
      let start = bar * 4 + ev.startBeat;
      if (opts.kickMode === "answer" && Math.abs(ev.startBeat % 1) < 0.05) start += 0.5;
      else if (opts.kickMode === "anticipate" && ev.startBeat >= 1 && ev.startBeat < 3.5 && opts.rng() < 0.4) start -= 0.25;
      start = Math.max(bar * 4, Math.min((bar + 1) * 4 - 0.25, start));

      notes.push(
        createNoteEvent({
          midi: degreeToBassMidi(ev.degreeOffset, opts.pitchClasses, opts.rootMidiBase),
          startBeat: Number(start.toFixed(3)),
          durationBeats: Math.max(0.2, Math.min((bar + 1) * 4 - start, ev.durationBeats)),
          velocity: Math.max(65, Math.min(126, Math.round(opts.genreDef.baseVelocity + ev.velocityBoost + (opts.rng() - 0.5) * 10))),
          channel: 0
        })
      );
    });
  }
  return notes;
}

export function generateBass({
  root = "A",
  scaleId = "minor",
  octave = 3,
  genre = "dark-techno",
  algorithm = "hypnotic",
  bars = 4,
  groove = 55,
  syncopation = 30,
  density = 55,
  complexity = 45,
  repetition = 70,
  variation = 30,
  octaveMove = 25,
  noteDuration = 60,
  sustain = 60,
  fragmentation = 25,
  kickMode = "independent",
  kickTrack = null,
  bpm = 128,
  seed = null
} = {}) {
  const genreDef = BASS_GENRES[genre] || BASS_GENRES["dark-techno"];
  const pitchClasses = getScalePitchClasses(root, scaleId);
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createSeededRng(actualSeed);
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const baseOctave = Math.max(1, Math.min(3, octave + genreDef.octaveOffset));
  const rootMidiBase = (baseOctave + 1) * 12 + pitchClasses[0];

  // Gera 8 candidatos e avalia com o MIS
  const candidates = [];
  for (let i = 0; i < 8; i++) {
    const notes = generateCandidate({
      genreDef, pitchClasses, rootMidiBase, algorithm, bars: safeBars,
      groove, syncopation, density, complexity, repetition, variation, octaveMove,
      sustain: sustain ?? noteDuration ?? genreDef.defaultSustain,
      fragmentation: fragmentation ?? genreDef.defaultFrag,
      kickTrack, kickMode, rng
    });
    const mis = evaluateMIS({ instrument: "bass", notes, root, scaleId, bars: safeBars, bpm, genre: genreDef.id });
    candidates.push({ notes, mis });
  }

  candidates.sort((a, b) => b.mis.score - a.mis.score);
  const topPool = candidates.filter((c) => c.mis.score >= 70).slice(0, 3);
  const pool = topPool.length > 0 ? topPool : [candidates[0]];
  const chosen = pool[Math.floor(rng() * pool.length)];

  const track = createTrackData({
    name: `Bass - ${genreDef.name}`,
    channel: 0,
    notes: chosen.notes
  });

  return {
    track,
    mis: chosen.mis,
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
      score: chosen.mis.score,
      avgDuration: chosen.mis.stats.avgDuration,
      noteCount: track.notes.length,
      noteRange: track.notes.length
        ? `${midiToNote(Math.min(...track.notes.map((n) => n.midi)))} – ${midiToNote(Math.max(...track.notes.map((n) => n.midi)))}`
        : "—"
    }
  };
}
