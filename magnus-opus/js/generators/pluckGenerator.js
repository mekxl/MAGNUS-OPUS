/**
 * MAGNUS OPUS — Gerador de Pluck (Sessão 6.2)
 * Notas curtas e percussivas independentes do Lead e do Arp:
 * pequenos arpejos, síncopes, saltos melódicos e notas de passagem.
 */

import { getScalePitchClasses } from "../engines/theory/scales.js";
import { createNoteEvent, createTrackData } from "../engines/midi/noteData.js";
import { midiToNote } from "../engines/theory/notes.js";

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

export function generatePluck({
  root = "A",
  scaleId = "minor",
  octave = 4,
  bars = 4,
  density = 60,
  complexity = 45,
  velocity = 98,
  repetition = 65,
  variation = 35,
  octaveSpan = 2,
  bpm = 128,
  seed = null
} = {}) {
  const pitchClasses = getScalePitchClasses(root, scaleId);
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createRng(actualSeed);
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const safeSpan = Math.max(1, Math.min(3, Math.trunc(Number(octaveSpan) || 2)));
  const baseMidi = (Math.max(3, Math.min(5, octave)) + 1) * 12 + pitchClasses[0];

  // Célula rítmica de 1 compasso (síncopes e micro-arpejos)
  const basePattern = [];
  const syncWeight = [0.9, 0.35, 0.7, 0.85, 0.3, 0.65, 0.85, 0.45, 0.85, 0.35, 0.75, 0.8, 0.3, 0.6, 0.9, 0.5];
  const threshold = 1 - Math.max(0.15, Math.min(0.95, density / 100));

  for (let s = 0; s < 16; s++) {
    const active = syncWeight[s] + (rng() - 0.5) * 0.3 >= threshold;
    const isArpStep = s % 4 === 1 || s % 4 === 2;
    const degreePool = isArpStep ? [0, 2, 4, 2] : [0, 4, 5, 3, 2];
    const deg = degreePool[(s + Math.floor(rng() * (complexity > 50 ? 4 : 2))) % degreePool.length] % pitchClasses.length;
    const diff = (pitchClasses[deg] - pitchClasses[0] + 12) % 12;
    const octJump = rng() < (safeSpan - 1) * 0.35 ? 12 : 0;

    basePattern.push({
      active,
      midi: Math.max(52, Math.min(88, baseMidi + diff + octJump)),
      vel: Math.max(55, Math.min(126, Math.round(velocity + (s % 4 === 0 ? 6 : -6) + (rng() - 0.5) * 14)))
    });
  }

  if (!basePattern.some((p) => p.active)) {
    basePattern[0].active = true;
    basePattern[3].active = true;
    basePattern[6].active = true;
    basePattern[10].active = true;
  }

  const notes = [];
  for (let bar = 0; bar < safeBars; bar++) {
    const keepBase = bar === 0 || rng() < repetition / 100;
    for (let s = 0; s < 16; s++) {
      let active = basePattern[s].active;
      let midi = basePattern[s].midi;
      let vel = basePattern[s].vel;

      if (!keepBase && rng() < variation / 100) {
        if (rng() < 0.35) active = !active;
        if (active && rng() < 0.5) {
          const deg = Math.floor(rng() * pitchClasses.length);
          const diff = (pitchClasses[deg] - pitchClasses[0] + 12) % 12;
          midi = Math.max(52, Math.min(88, baseMidi + diff + (rng() < 0.3 && safeSpan >= 2 ? 12 : 0)));
        }
      }

      if (!active) continue;
      notes.push(
        createNoteEvent({
          midi,
          startBeat: Number((bar * 4 + s * 0.25).toFixed(4)),
          durationBeats: 0.14 + (rng() < 0.2 ? 0.06 : 0),
          velocity: vel,
          channel: 4
        })
      );
    }
  }

  const track = createTrackData({
    name: "Pluck Sequence",
    channel: 4,
    notes
  });

  return {
    track,
    meta: {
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
