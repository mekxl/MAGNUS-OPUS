/**
 * MAGNUS OPUS — Gerador de Chord / Stab (Sessão 6.4)
 * Stabs curtos, acordes sincopados e repetitivos com inversões, voicings,
 * variações de duração e acentuações por gênero.
 */

import { generateProgression } from "../engines/theory/progressions.js";
import { applyInversion, applyVoicing } from "../engines/theory/chords.js";
import { createNoteEvent, createTrackData } from "../engines/midi/noteData.js";
import { midiToNote } from "../engines/theory/notes.js";

export const STAB_GENRES = Object.freeze({
  techno: { id: "techno", name: "Techno", steps: [0, 3, 6, 10, 14], dur: 0.22, vel: 112 },
  "dark-techno": { id: "dark-techno", name: "Dark Techno", steps: [0, 6, 10], dur: 0.26, vel: 116 },
  house: { id: "house", name: "House", steps: [0, 3, 6, 11, 14], dur: 0.34, vel: 102 },
  "deep-house": { id: "deep-house", name: "Deep House", steps: [0, 6, 12], dur: 0.65, vel: 92 },
  trance: { id: "trance", name: "Trance", steps: [0, 2, 4, 6, 8, 10, 12, 14], dur: 0.28, vel: 106 },
  "hard-techno": { id: "hard-techno", name: "Hard Techno", steps: [0, 2, 6, 10, 14], dur: 0.18, vel: 122 }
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

export function generateChordStab({
  root = "A",
  scaleId = "minor",
  octave = 3,
  bars = 4,
  genre = "techno",
  atmosphere = "dark",
  intensity = 70,
  voicing = "drop2",
  inversion = 0,
  complexity = 50,
  bpm = 128,
  seed = null
} = {}) {
  const gDef = STAB_GENRES[genre] || STAB_GENRES.techno;
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createRng(actualSeed);
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));

  const prog = generateProgression({
    root,
    scaleId,
    chordCount: safeBars,
    bars: safeBars,
    complexity,
    style: atmosphere === "tense" ? "tense" : atmosphere === "emotional" ? "emotional" : "dark",
    variation: 35,
    octave: Math.max(3, Math.min(4, octave)),
    seed: actualSeed
  });

  const notes = [];
  prog.chords.forEach((chord, barIdx) => {
    let chordNotes = applyInversion(chord.midiNotes, Number(inversion) || 0);
    chordNotes = applyVoicing(chordNotes, voicing);

    gDef.steps.forEach((step, idx) => {
      if (idx > 0 && rng() > intensity / 100 + 0.25) return;

      const startBeat = Number((barIdx * 4 + step * 0.25).toFixed(4));
      const isAccent = step === 0 || step === 6;
      const dur = Number((gDef.dur * (isAccent ? 1.2 : 0.9)).toFixed(3));
      const baseVel = Math.round(gDef.vel * (0.75 + (intensity / 100) * 0.35));
      const vel = Math.max(60, Math.min(127, baseVel + (isAccent ? 8 : -6)));

      chordNotes.forEach((midi) => {
        notes.push(
          createNoteEvent({
            midi: Math.max(45, Math.min(82, midi)),
            startBeat,
            durationBeats: dur,
            velocity: vel,
            channel: 6
          })
        );
      });
    });
  });

  const track = createTrackData({
    name: `Chord Stab - ${gDef.name}`,
    channel: 6,
    notes
  });

  return {
    track,
    meta: {
      genre: gDef.id,
      genreName: gDef.name,
      romanSequence: prog.romanSequence,
      symbolSequence: prog.symbolSequence,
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
