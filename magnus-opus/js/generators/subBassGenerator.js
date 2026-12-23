/**
 * MAGNUS OPUS — Gerador de Sub Bass (Sessão 5.2)
 * Algoritmo dedicado exclusivamente a subgraves (predominância de fundamentais,
 * oitavas graves controladas, ritmos limpos, pausas e compatibilidade harmônica com o Bass).
 */

import { getScalePitchClasses } from "../engines/theory/scales.js";
import { createNoteEvent, createTrackData } from "../engines/midi/noteData.js";
import { midiToNote } from "../engines/theory/notes.js";

export const SUB_BASS_MODES = Object.freeze({
  sustained: "Sub Sustentado (Peso Longo)",
  pulsed: "Sub Pulsado (Ritmo Simples)",
  offbeat: "Sub Offbeat (Contratempo)",
  sparse: "Sub Minimal (Com Pausas)",
  octave: "Fundamental + Oitava Grave"
});

function createRng(seed) {
  let state = (Number(seed) >>> 0) || (Date.now() >>> 0);
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Converte qualquer nota MIDI para a região limpa de Sub Bass (MIDI 24–40 => C1–E2 científico / C2–E3 FL Studio).
 */
function foldToSubRange(midi) {
  let val = Math.round(midi);
  while (val > 40) val -= 12;
  while (val < 24) val += 12;
  return val;
}

/**
 * Gera uma linha de Sub Bass independente ou usando o Bass como referência harmônica.
 */
export function generateSubBass({
  root = "A",
  scaleId = "minor",
  bars = 4,
  mode = "sustained",
  density = 45,
  variation = 20,
  octaveMove = 15,
  bpm = 128,
  referenceBassTrack = null,
  seed = null
} = {}) {
  const pitchClasses = getScalePitchClasses(root, scaleId);
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createRng(actualSeed);

  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const rootSubMidi = foldToSubRange(24 + pitchClasses[0]); // C1–B1
  const fifthPitchClass = pitchClasses[Math.min(4, pitchClasses.length - 1)];
  const fifthSubMidi = foldToSubRange(24 + fifthPitchClass);

  // Extrai a nota fundamental predominante de cada compasso do Bass (se houver referência)
  function getBarRootFromReference(barIndex) {
    if (!referenceBassTrack || !Array.isArray(referenceBassTrack.notes) || referenceBassTrack.notes.length === 0) {
      return rootSubMidi;
    }
    const start = barIndex * 4;
    const end = start + 4;
    const barNotes = referenceBassTrack.notes.filter((n) => n.startBeat >= start && n.startBeat < end);
    if (barNotes.length === 0) return rootSubMidi;

    const counts = new Map();
    for (const n of barNotes) {
      const pc = n.midi % 12;
      counts.set(pc, (counts.get(pc) || 0) + 1);
    }
    let dominantPc = pitchClasses[0];
    let bestCount = -1;
    counts.forEach((count, pc) => {
      if (count > bestCount) {
        bestCount = count;
        dominantPc = pc;
      }
    });
    return foldToSubRange(24 + dominantPc);
  }

  const notes = [];

  for (let bar = 0; bar < safeBars; bar++) {
    const barRoot = getBarRootFromReference(bar);
    const useFifthTail = bar === safeBars - 1 && rng() < (variation / 100) * 0.7;

    if (mode === "sustained") {
      // Nota longa com pausa curta no final para não embolar o kick
      notes.push(
        createNoteEvent({
          midi: barRoot,
          startBeat: bar * 4,
          durationBeats: 3.5,
          velocity: 108,
          channel: 1
        })
      );
      if (useFifthTail) {
        notes.push(
          createNoteEvent({
            midi: fifthSubMidi,
            startBeat: bar * 4 + 3.5,
            durationBeats: 0.45,
            velocity: 96,
            channel: 1
          })
        );
      }
      continue;
    }

    if (mode === "offbeat") {
      for (let beat = 0; beat < 4; beat++) {
        if (rng() > density / 100 + 0.35) continue;
        const midi =
          beat === 3 && rng() < octaveMove / 100
            ? foldToSubRange(barRoot + 12)
            : barRoot;
        notes.push(
          createNoteEvent({
            midi,
            startBeat: bar * 4 + beat + 0.5,
            durationBeats: 0.42,
            velocity: beat % 2 === 0 ? 110 : 102,
            channel: 1
          })
        );
      }
      continue;
    }

    if (mode === "sparse") {
      notes.push(
        createNoteEvent({
          midi: barRoot,
          startBeat: bar * 4,
          durationBeats: 1.75,
          velocity: 106,
          channel: 1
        })
      );
      if (rng() < density / 100 + 0.2) {
        notes.push(
          createNoteEvent({
            midi: useFifthTail ? fifthSubMidi : barRoot,
            startBeat: bar * 4 + 2.5,
            durationBeats: 1.0,
            velocity: 98,
            channel: 1
          })
        );
      }
      continue;
    }

    if (mode === "octave") {
      const pattern = [0, 1.5, 2.5, 3.5];
      pattern.forEach((offset, idx) => {
        if (idx > 0 && rng() > density / 100 + 0.3) return;
        const isHigh = idx === 2 && rng() < Math.max(0.35, octaveMove / 100);
        notes.push(
          createNoteEvent({
            midi: isHigh ? Math.min(43, barRoot + 12) : barRoot,
            startBeat: bar * 4 + offset,
            durationBeats: idx === 0 ? 1.25 : 0.45,
            velocity: isHigh ? 100 : 112,
            channel: 1
          })
        );
      });
      continue;
    }

    // pulsed (padrão simples)
    for (let beat = 0; beat < 4; beat++) {
      if (beat > 0 && rng() > density / 100 + 0.25) continue;
      notes.push(
        createNoteEvent({
          midi: useFifthTail && beat === 3 ? fifthSubMidi : barRoot,
          startBeat: bar * 4 + beat,
          durationBeats: 0.78,
          velocity: beat === 0 ? 114 : 104,
          channel: 1
        })
      );
    }
  }

  const track = createTrackData({
    name: `Sub Bass - ${SUB_BASS_MODES[mode] || mode}`,
    channel: 1,
    notes
  });

  return {
    track,
    meta: {
      mode,
      modeName: SUB_BASS_MODES[mode] || mode,
      bars: safeBars,
      bpm,
      root,
      scaleId,
      usedBassReference: Boolean(referenceBassTrack),
      seed: actualSeed,
      noteCount: track.notes.length,
      noteRange: track.notes.length
        ? `${midiToNote(Math.min(...track.notes.map((n) => n.midi)))} – ${midiToNote(Math.max(...track.notes.map((n) => n.midi)))}`
        : "—"
    }
  };
}
