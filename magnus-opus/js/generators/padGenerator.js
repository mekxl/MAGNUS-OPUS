/**
 * MAGNUS OPUS — Gerador de Pad (Sessão 6.1)
 * Acordes sustentados, progressões harmônicas, inversões, voicings,
 * notas de transição e 7 atmosferas musicais.
 */

import { generateProgression } from "../engines/theory/progressions.js";
import { applyInversion, applyVoicing } from "../engines/theory/chords.js";
import { createNoteEvent, createTrackData } from "../engines/midi/noteData.js";
import { midiToNote } from "../engines/theory/notes.js";

export const PAD_ATMOSPHERES = Object.freeze({
  dark: { id: "dark", name: "Sombria", style: "dark", voicing: "drop2", baseVel: 74 },
  melancholic: { id: "melancholic", name: "Melancólica", style: "melancholic", voicing: "open", baseVel: 72 },
  emotional: { id: "emotional", name: "Emocional", style: "emotional", voicing: "spread", baseVel: 78 },
  cinematic: { id: "cinematic", name: "Cinematográfica", style: "cinematic", voicing: "spread", baseVel: 82 },
  epic: { id: "epic", name: "Épica", style: "resolving", voicing: "spread", baseVel: 88 },
  contemplative: { id: "contemplative", name: "Contemplativa", style: "melancholic", voicing: "open", baseVel: 66 },
  tense: { id: "tense", name: "Tensa", style: "sustained-tension", voicing: "drop2", baseVel: 76 }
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

export function generatePad({
  root = "A",
  scaleId = "minor",
  octave = 3,
  bars = 4,
  atmosphere = "dark",
  chordChanges = 4,
  chordDuration = 85, // % da janela do acorde (longo = atmosférico)
  complexity = 50,
  density = 60, // controla quantidade de vozes
  inversion = 0,
  bpm = 128,
  seed = null
} = {}) {
  const atm = PAD_ATMOSPHERES[atmosphere] || PAD_ATMOSPHERES.dark;
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createRng(actualSeed);
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const safeChanges = Math.max(1, Math.min(safeBars * 2, Math.trunc(Number(chordChanges) || 4)));

  const prog = generateProgression({
    root,
    scaleId,
    chordCount: safeChanges,
    bars: safeBars,
    complexity,
    style: atm.style,
    variation: 35 + Math.round(complexity * 0.4),
    octave: Math.max(3, Math.min(4, octave)),
    seed: actualSeed
  });

  const notes = [];
  const maxVoices = density < 35 ? 3 : density < 75 ? 4 : 5;

  prog.chords.forEach((chord, idx) => {
    let voiced = applyInversion(chord.midiNotes, Number(inversion) || 0);
    voiced = applyVoicing(voiced, atm.voicing).slice(0, maxVoices);

    const durBeats = Math.max(0.5, Number((chord.durationBeats * (chordDuration / 100)).toFixed(3)));
    const start = chord.startBeat;

    voiced.forEach((midi, vIdx) => {
      const clampedMidi = Math.max(45, Math.min(81, midi));
      notes.push(
        createNoteEvent({
          midi: clampedMidi,
          startBeat: start,
          durationBeats: durBeats,
          velocity: Math.max(45, Math.min(115, Math.round(atm.baseVel + (vIdx === 0 ? 4 : -2) + (rng() - 0.5) * 10))),
          channel: 3
        })
      );
    });

    // Nota de transição suave no final do acorde para conectar ao próximo
    if (complexity >= 40 && idx < prog.chords.length - 1 && rng() < 0.65) {
      const nextTop = prog.chords[idx + 1].midiNotes[prog.chords[idx + 1].midiNotes.length - 1];
      const transBeat = Number((start + chord.durationBeats - 0.5).toFixed(3));
      if (transBeat > start) {
        notes.push(
          createNoteEvent({
            midi: Math.max(48, Math.min(82, nextTop - (rng() < 0.5 ? 2 : 1))),
            startBeat: transBeat,
            durationBeats: 0.45,
            velocity: Math.max(40, atm.baseVel - 12),
            channel: 3
          })
        );
      }
    }
  });

  const track = createTrackData({
    name: `Pad - ${atm.name}`,
    channel: 3,
    notes
  });

  return {
    track,
    progression: prog,
    meta: {
      atmosphere: atm.id,
      atmosphereName: atm.name,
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
