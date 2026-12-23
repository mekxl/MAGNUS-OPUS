/**
 * MAGNUS OPUS — Gerador de Arpejos (Sessão 6.3)
 * Acompanha as mudanças de acordes de uma progressão harmônica.
 */

import { generateProgression } from "../engines/theory/progressions.js";
import { createNoteEvent, createTrackData } from "../engines/midi/noteData.js";
import { midiToNote } from "../engines/theory/notes.js";

export const ARP_DIRECTIONS = Object.freeze({
  up: "Ascendente (Up)",
  down: "Descendente (Down)",
  upDown: "Alternado (Up/Down)",
  random: "Aleatório Controlado",
  octaveJump: "Com Saltos de Oitava",
  repeat: "Com Repetição de Notas"
});

export const ARP_SUBDIVISIONS = Object.freeze({
  "1/8": 0.5,
  "1/16": 0.25,
  "1/16T": 1 / 6,
  "1/32": 0.125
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

function buildArpPool(chordMidiNotes, octaves) {
  const pool = [];
  for (let o = 0; o < octaves; o++) {
    chordMidiNotes.forEach((m) => {
      const val = m + o * 12;
      if (val >= 36 && val <= 96) pool.push(val);
    });
  }
  return [...new Set(pool)].sort((a, b) => a - b);
}

export function generateArp({
  root = "A",
  scaleId = "minor",
  octave = 4,
  bars = 4,
  direction = "upDown",
  subdivision = "1/16",
  octaves = 2,
  density = 85,
  complexity = 50,
  velocity = 96,
  variation = 30,
  repetition = 60,
  bpm = 128,
  progression = null,
  seed = null
} = {}) {
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createRng(actualSeed);
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const stepBeats = ARP_SUBDIVISIONS[subdivision] || 0.25;
  const safeOctaves = Math.max(1, Math.min(3, Math.trunc(Number(octaves) || 2)));

  const prog =
    progression ||
    generateProgression({
      root,
      scaleId,
      chordCount: Math.min(8, Math.max(2, safeBars)),
      bars: safeBars,
      complexity,
      style: "conventional",
      variation: 35,
      octave: Math.max(3, Math.min(4, octave)),
      seed: actualSeed
    });

  const notes = [];

  prog.chords.forEach((chord) => {
    const pool = buildArpPool(chord.midiNotes, safeOctaves);
    if (pool.length === 0) return;

    const totalSteps = Math.max(1, Math.floor(chord.durationBeats / stepBeats));
    let order = [...pool];
    if (direction === "down") order.reverse();
    if (direction === "upDown" && pool.length > 2) {
      order = [...pool, ...pool.slice(1, -1).reverse()];
    }

    for (let i = 0; i < totalSteps; i++) {
      // Pausas rítmicas conforme densidade
      if (i > 0 && rng() > density / 100) continue;

      let midi;
      if (direction === "random") {
        midi = pool[Math.floor(rng() * pool.length)];
      } else if (direction === "octaveJump") {
        const base = pool[i % pool.length];
        midi = i % 2 === 1 && base + 12 <= 96 ? base + 12 : base;
      } else if (direction === "repeat") {
        const idx = Math.floor(i / 2) % pool.length;
        midi = pool[idx];
      } else {
        midi = order[i % order.length];
      }

      // Variação sutil sem sair do acorde
      if (rng() > repetition / 100 && rng() < variation / 100) {
        midi = pool[Math.floor(rng() * pool.length)];
      }

      const startBeat = Number((chord.startBeat + i * stepBeats).toFixed(4));
      const vel = Math.max(55, Math.min(126, Math.round(velocity + (i % 4 === 0 ? 8 : -5) + (rng() - 0.5) * 12)));

      notes.push(
        createNoteEvent({
          midi,
          startBeat,
          durationBeats: Math.max(0.08, Number((stepBeats * 0.78).toFixed(3))),
          velocity: vel,
          channel: 5
        })
      );
    }
  });

  const track = createTrackData({
    name: `Arp - ${ARP_DIRECTIONS[direction] || direction}`,
    channel: 5,
    notes
  });

  return {
    track,
    meta: {
      direction,
      directionName: ARP_DIRECTIONS[direction] || direction,
      subdivision,
      bars: safeBars,
      bpm,
      root,
      scaleId,
      seed: actualSeed,
      romanSequence: prog.romanSequence,
      noteCount: track.notes.length,
      noteRange: track.notes.length
        ? `${midiToNote(Math.min(...track.notes.map((n) => n.midi)))} – ${midiToNote(Math.max(...track.notes.map((n) => n.midi)))}`
        : "—"
    }
  };
}
