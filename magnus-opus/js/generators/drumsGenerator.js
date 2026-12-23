/**
 * MAGNUS OPUS — Geradores Independentes de Bateria e Percussão (Sessões 7.2 a 7.5)
 * 9 geradores separados: Kick, Clap, Snare, Closed Hi-Hat, Open Hi-Hat,
 * Ride, Shaker, Percussion e Cymbals.
 * Mapeamento padrão: General MIDI (canal 10 / índice 9), ajustável por `midiNote`.
 */

import {
  buildRhythmEvents,
  createRhythmRng,
  getBeatsPerBar,
  DRUM_GENRES
} from "../engines/rhythm/rhythmEngine.js";
import { createNoteEvent, createTrackData } from "../engines/midi/noteData.js";

export { DRUM_GENRES };

export const GM_DRUM_MAP = Object.freeze({
  kick: { id: "kick", name: "Kick", midi: 36, fileName: "Kick.mid" },
  snare: { id: "snare", name: "Snare", midi: 38, fileName: "Snare.mid" },
  clap: { id: "clap", name: "Clap", midi: 39, fileName: "Clap.mid" },
  "closed-hi-hat": { id: "closed-hi-hat", name: "Closed Hi-Hat", midi: 42, fileName: "Closed_Hi_Hat.mid" },
  "open-hi-hat": { id: "open-hi-hat", name: "Open Hi-Hat", midi: 46, fileName: "Open_Hi_Hat.mid" },
  ride: { id: "ride", name: "Ride", midi: 51, fileName: "Ride.mid" },
  shaker: { id: "shaker", name: "Shaker", midi: 70, fileName: "Shaker.mid" },
  percussion: { id: "percussion", name: "Percussion", midi: 62, fileName: "Percussion.mid" },
  cymbals: { id: "cymbals", name: "Cymbals", midi: 49, fileName: "Cymbals.mid" }
});

function wrapDrumResult(id, name, midiNote, notes, meta) {
  const track = createTrackData({
    name: `${name} (GM ${midiNote})`,
    channel: 9, // Canal 10 General MIDI
    notes
  });
  return { track, meta: { ...meta, element: id, midiNote, noteCount: track.notes.length } };
}

/**
 * 7.2 — GERADOR DE KICK
 */
export function generateKick({
  genre = "dark-techno",
  style = "four-on-the-floor",
  bars = 4,
  timeSignature = "4/4",
  bpm = 128,
  density = 65,
  repetition = 85,
  variation = 20,
  groove = 25,
  intensity = 118,
  swing = 0,
  midiNote = GM_DRUM_MAP.kick.midi,
  seed = null
} = {}) {
  const templates = {
    "four-on-the-floor": [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    syncopated: [1, 0, 0, 0.55, 1, 0, 0.4, 0, 1, 0, 0, 0.55, 1, 0, 0.5, 0],
    minimal: [1, 0, 0, 0, 0.85, 0, 0, 0, 1, 0, 0, 0, 0.7, 0, 0.3, 0],
    experimental: [1, 0, 0.45, 0, 0, 0.8, 0, 0.5, 1, 0, 0.4, 0, 0.75, 0, 0.6, 0],
    varied: [1, 0, 0, 0.25, 1, 0, 0, 0, 1, 0, 0.35, 0, 1, 0, 0.55, 0.35]
  };
  const weights = templates[style] || templates["four-on-the-floor"];
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);

  const events = buildRhythmEvents({
    weights,
    bars,
    timeSignature,
    subdivision: "1/16",
    density,
    repetition,
    variation,
    groove,
    intensity,
    swing,
    seed: actualSeed
  });

  const notes = events.map((e) =>
    createNoteEvent({ midi: midiNote, startBeat: e.startBeat, durationBeats: 0.25, velocity: e.velocity, channel: 9 })
  );

  return wrapDrumResult("kick", "Kick", midiNote, notes, { genre, style, bars, timeSignature, bpm, seed: actualSeed });
}

/**
 * 7.3a — GERADOR DE CLAP (independente do Snare)
 */
export function generateClap({
  genre = "dark-techno",
  bars = 4,
  timeSignature = "4/4",
  bpm = 128,
  density = 55,
  repetition = 80,
  variation = 25,
  syncopation = 30,
  intensity = 108,
  swing = 5,
  midiNote = GM_DRUM_MAP.clap.midi,
  seed = null
} = {}) {
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const weights =
    genre === "tech-house" || genre === "deep-house"
      ? [0, 0, 0, 0, 1, 0, 0, 0.25, 0, 0, 0, 0, 1, 0, 0, 0.35]
      : [0, 0, 0, 0, 1, 0, 0, syncopation / 180, 0, 0, 0, 0, 1, 0, syncopation / 160, 0];

  const events = buildRhythmEvents({
    weights,
    bars,
    timeSignature,
    subdivision: "1/16",
    density,
    repetition,
    variation,
    groove: syncopation,
    intensity,
    swing,
    seed: actualSeed
  });

  const notes = events.map((e) =>
    createNoteEvent({ midi: midiNote, startBeat: e.startBeat, durationBeats: 0.2, velocity: e.velocity, channel: 9 })
  );

  return wrapDrumResult("clap", "Clap", midiNote, notes, { genre, bars, timeSignature, bpm, seed: actualSeed });
}

/**
 * 7.3b — GERADOR DE SNARE (independente do Clap, inclui Rolls)
 */
export function generateSnare({
  genre = "dark-techno",
  bars = 4,
  timeSignature = "4/4",
  bpm = 128,
  density = 50,
  repetition = 75,
  variation = 35,
  rolls = 40,
  intensity = 104,
  swing = 8,
  midiNote = GM_DRUM_MAP.snare.midi,
  seed = null
} = {}) {
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createRhythmRng(actualSeed);
  const weights = [0, 0, 0, 0, 1, 0, 0, 0.35, 0, 0.25, 0, 0, 1, 0, 0.3, 0.2];

  const events = buildRhythmEvents({
    weights,
    bars,
    timeSignature,
    subdivision: "1/16",
    density,
    repetition,
    variation,
    groove: 25,
    intensity,
    swing,
    seed: actualSeed
  });

  const notes = events.map((e) =>
    createNoteEvent({ midi: midiNote, startBeat: e.startBeat, durationBeats: 0.18, velocity: e.velocity, channel: 9 })
  );

  // Adiciona roll de Snare no final do último compasso conforme parâmetro `rolls`
  if (rng() < rolls / 100) {
    const beatsPerBar = getBeatsPerBar(timeSignature);
    const lastBarStart = (Math.max(1, Number(bars) || 4) - 1) * beatsPerBar;
    for (let i = 0; i < 4; i++) {
      notes.push(
        createNoteEvent({
          midi: midiNote,
          startBeat: Number((lastBarStart + beatsPerBar - 1 + i * 0.25).toFixed(4)),
          durationBeats: 0.12,
          velocity: Math.min(127, 75 + i * 16),
          channel: 9
        })
      );
    }
  }

  return wrapDrumResult("snare", "Snare", midiNote, notes, { genre, bars, timeSignature, bpm, seed: actualSeed });
}

/**
 * 7.4a — GERADOR DE CLOSED HI-HAT
 */
export function generateClosedHiHat({
  genre = "dark-techno",
  subdivision = "1/16",
  bars = 4,
  timeSignature = "4/4",
  bpm = 128,
  density = 75,
  repetition = 65,
  variation = 35,
  intensity = 88,
  swing = 18,
  midiNote = GM_DRUM_MAP["closed-hi-hat"].midi,
  seed = null
} = {}) {
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const weights =
    subdivision === "1/8"
      ? [0.9, 0.9, 0.85, 0.9, 0.85, 0.9, 0.85, 0.9]
      : [0.85, 0.45, 0.95, 0.55, 0.85, 0.4, 0.95, 0.6, 0.85, 0.45, 0.95, 0.55, 0.8, 0.5, 0.95, 0.7];

  const events = buildRhythmEvents({
    weights,
    bars,
    timeSignature,
    subdivision,
    density,
    repetition,
    variation,
    groove: 35,
    intensity,
    swing,
    seed: actualSeed
  });

  const notes = events.map((e) =>
    createNoteEvent({ midi: midiNote, startBeat: e.startBeat, durationBeats: 0.1, velocity: e.velocity, channel: 9 })
  );

  return wrapDrumResult("closed-hi-hat", "Closed Hi-Hat", midiNote, notes, { genre, subdivision, bars, timeSignature, bpm, seed: actualSeed });
}

/**
 * 7.4b — GERADOR DE OPEN HI-HAT (complementar ao Kick)
 */
export function generateOpenHiHat({
  genre = "dark-techno",
  bars = 4,
  timeSignature = "4/4",
  bpm = 128,
  density = 70,
  repetition = 80,
  variation = 20,
  intensity = 98,
  swing = 12,
  midiNote = GM_DRUM_MAP["open-hi-hat"].midi,
  seed = null
} = {}) {
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  // Offbeats clássicos complementares ao Kick (steps 2, 6, 10, 14)
  const weights = [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0.25];

  const events = buildRhythmEvents({
    weights,
    bars,
    timeSignature,
    subdivision: "1/16",
    density,
    repetition,
    variation,
    groove: 30,
    intensity,
    swing,
    seed: actualSeed
  });

  const notes = events.map((e) =>
    createNoteEvent({ midi: midiNote, startBeat: e.startBeat, durationBeats: 0.28, velocity: e.velocity, channel: 9 })
  );

  return wrapDrumResult("open-hi-hat", "Open Hi-Hat", midiNote, notes, { genre, bars, timeSignature, bpm, seed: actualSeed });
}

/**
 * 7.5a — RIDE
 */
export function generateRide({ genre = "dark-techno", bars = 4, timeSignature = "4/4", bpm = 128, density = 75, repetition = 85, variation = 20, intensity = 84, swing = 10, midiNote = GM_DRUM_MAP.ride.midi, seed = null } = {}) {
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const weights = [0.95, 0.2, 0.85, 0.25, 0.95, 0.2, 0.85, 0.3];
  const events = buildRhythmEvents({ weights, bars, timeSignature, subdivision: "1/8", density, repetition, variation, groove: 20, intensity, swing, seed: actualSeed });
  const notes = events.map((e) => createNoteEvent({ midi: midiNote, startBeat: e.startBeat, durationBeats: 0.35, velocity: e.velocity, channel: 9 }));
  return wrapDrumResult("ride", "Ride", midiNote, notes, { genre, bars, timeSignature, bpm, seed: actualSeed });
}

/**
 * 7.5b — SHAKER
 */
export function generateShaker({ genre = "tech-house", bars = 4, timeSignature = "4/4", bpm = 128, density = 80, repetition = 70, variation = 30, intensity = 74, swing = 22, midiNote = GM_DRUM_MAP.shaker.midi, seed = null } = {}) {
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const weights = [0.9, 0.65, 0.95, 0.6, 0.9, 0.65, 0.95, 0.6, 0.9, 0.65, 0.95, 0.6, 0.9, 0.65, 0.95, 0.6];
  const events = buildRhythmEvents({ weights, bars, timeSignature, subdivision: "1/16", density, repetition, variation, groove: 40, intensity, swing, seed: actualSeed });
  const notes = events.map((e) => createNoteEvent({ midi: midiNote, startBeat: e.startBeat, durationBeats: 0.1, velocity: e.velocity, channel: 9 }));
  return wrapDrumResult("shaker", "Shaker", midiNote, notes, { genre, bars, timeSignature, bpm, seed: actualSeed });
}

/**
 * 7.5c — PERCUSSION
 */
export function generatePercussion({ genre = "dark-techno", bars = 4, timeSignature = "4/4", bpm = 128, density = 45, repetition = 60, variation = 45, intensity = 90, swing = 15, midiNote = GM_DRUM_MAP.percussion.midi, seed = null } = {}) {
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const weights = [0.2, 0.55, 0, 0.8, 0, 0.4, 0.7, 0.3, 0.2, 0.6, 0, 0.85, 0, 0.45, 0.65, 0.5];
  const events = buildRhythmEvents({ weights, bars, timeSignature, subdivision: "1/16", density, repetition, variation, groove: 35, intensity, swing, seed: actualSeed });
  const notes = events.map((e) => createNoteEvent({ midi: midiNote, startBeat: e.startBeat, durationBeats: 0.15, velocity: e.velocity, channel: 9 }));
  return wrapDrumResult("percussion", "Percussion", midiNote, notes, { genre, bars, timeSignature, bpm, seed: actualSeed });
}

/**
 * 7.5d — CYMBALS (Crash / Transições)
 */
export function generateCymbals({ genre = "trance", bars = 4, timeSignature = "4/4", bpm = 128, density = 30, repetition = 90, variation = 15, intensity = 102, midiNote = GM_DRUM_MAP.cymbals.midi, seed = null } = {}) {
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const beatsPerBar = getBeatsPerBar(timeSignature);
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const notes = [
    createNoteEvent({ midi: midiNote, startBeat: 0, durationBeats: 2.0, velocity: Math.min(127, intensity), channel: 9 })
  ];
  if (safeBars >= 4 && density > 40) {
    notes.push(
      createNoteEvent({ midi: midiNote, startBeat: beatsPerBar * Math.floor(safeBars / 2), durationBeats: 1.5, velocity: Math.max(60, intensity - 14), channel: 9 })
    );
  }
  return wrapDrumResult("cymbals", "Cymbals", midiNote, notes, { genre, bars: safeBars, timeSignature, bpm, seed: actualSeed });
}
