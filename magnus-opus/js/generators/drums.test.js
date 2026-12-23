import {
  generateKick,
  generateClap,
  generateSnare,
  generateClosedHiHat,
  generateOpenHiHat,
  generateRide,
  generateShaker,
  generatePercussion,
  generateCymbals,
  GM_DRUM_MAP
} from "./drumsGenerator.js";
import { buildMidiBytes } from "../engines/midi/midiExport.js";
import { createMidiDocument } from "../engines/midi/noteData.js";

/**
 * Bateria de validação completa dos 9 geradores de bateria (PROMPT 7.6).
 */
export function runDrumsTests() {
  const results = [];
  const elements = [
    { id: "kick", fn: generateKick },
    { id: "clap", fn: generateClap },
    { id: "snare", fn: generateSnare },
    { id: "closed-hi-hat", fn: generateClosedHiHat },
    { id: "open-hi-hat", fn: generateOpenHiHat },
    { id: "ride", fn: generateRide },
    { id: "shaker", fn: generateShaker },
    { id: "percussion", fn: generatePercussion },
    { id: "cymbals", fn: generateCymbals }
  ];

  elements.forEach(({ id, fn }) => {
    try {
      const res = fn({ genre: "dark-techno", bars: 4, bpm: 132, timeSignature: "4/4", seed: 77 });
      if (!res.track.notes.length) {
        throw new Error(`${id} não gerou notas.`);
      }
      if (res.track.notes.length > 256) {
        throw new Error(`${id} gerou excesso de notas (${res.track.notes.length}).`);
      }
      const bytes = buildMidiBytes(createMidiDocument({ bpm: 132, timeSignature: "4/4", tracks: [res.track] }));
      if (bytes.length < 30) {
        throw new Error(`MIDI inválido para ${id}.`);
      }
      results.push({
        name: `${GM_DRUM_MAP[id].name} (${GM_DRUM_MAP[id].fileName}): ${res.track.notes.length} notas, ${bytes.length}B MIDI`,
        passed: true,
        detail: "OK"
      });
    } catch (err) {
      results.push({
        name: id,
        passed: false,
        detail: err instanceof Error ? err.message : String(err)
      });
    }
  });

  // Teste extra: compasso 3/4 a 118 BPM
  try {
    const waltzKick = generateKick({ genre: "deep-house", bars: 2, bpm: 118, timeSignature: "3/4", seed: 12 });
    const bytes = buildMidiBytes(createMidiDocument({ bpm: 118, timeSignature: "3/4", tracks: [waltzKick.track] }));
    results.push({
      name: `Kick em compasso 3/4 a 118 BPM: ${waltzKick.track.notes.length} notas, ${bytes.length}B MIDI`,
      passed: bytes.length >= 30 && waltzKick.track.notes.length > 0,
      detail: "OK"
    });
  } catch (err) {
    results.push({ name: "Kick 3/4", passed: false, detail: err.message });
  }

  return results;
}
