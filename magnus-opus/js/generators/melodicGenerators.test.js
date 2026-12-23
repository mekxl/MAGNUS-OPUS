import { generateBass } from "./bassGenerator.js";
import { generateSubBass } from "./subBassGenerator.js";
import { generateLead } from "./leadGenerator.js";
import { generatePad } from "./padGenerator.js";
import { generatePluck } from "./pluckGenerator.js";
import { generateArp } from "./arpGenerator.js";
import { generateChordStab } from "./chordGenerator.js";
import { generateSynth } from "./synthGenerator.js";
import { isMidiInScale } from "../engines/theory/scales.js";
import { buildMidiBytes } from "../engines/midi/midiExport.js";
import { createMidiDocument } from "../engines/midi/noteData.js";

/**
 * Testa todos os 8 geradores melódicos/harmônicos (PROMPT 6.6).
 */
export function runAllMelodicTests() {
  const results = [];
  const root = "A";
  const scaleId = "minor";
  const bars = 4;
  const bpm = 128;

  const generators = [
    { name: "Synth", fn: (seed) => generateSynth({ root, scaleId, bars, bpm, seed }) },
    { name: "Lead", fn: (seed) => generateLead({ root, scaleId, bars, bpm, seed }) },
    { name: "Pad", fn: (seed) => generatePad({ root, scaleId, bars, bpm, seed }) },
    { name: "Pluck", fn: (seed) => generatePluck({ root, scaleId, bars, bpm, seed }) },
    { name: "Arp", fn: (seed) => generateArp({ root, scaleId, bars, bpm, seed }) },
    { name: "Chord / Stab", fn: (seed) => generateChordStab({ root, scaleId, bars, bpm, seed }) },
    { name: "Bass", fn: (seed) => generateBass({ root, scaleId, bars, bpm, seed }) },
    { name: "Sub Bass", fn: (seed) => generateSubBass({ root, scaleId, bars, bpm, seed }) }
  ];

  generators.forEach(({ name, fn }) => {
    try {
      const a = fn(101);
      const b = fn(999);

      if (!a.track.notes.length) {
        throw new Error(`${name} não gerou notas.`);
      }

      const outOfScale = a.track.notes.filter((n) => !isMidiInScale(n.midi, root, scaleId));
      if (outOfScale.length > 0) {
        throw new Error(`${name} gerou ${outOfScale.length} nota(s) fora da escala ${root} ${scaleId}.`);
      }

      const bytes = buildMidiBytes(createMidiDocument({ bpm, timeSignature: "4/4", tracks: [a.track] }));
      if (bytes.length < 30) {
        throw new Error(`${name} gerou arquivo MIDI muito pequeno (${bytes.length} bytes).`);
      }

      const maxBeat = Math.max(...a.track.notes.map((n) => n.startBeat));
      if (maxBeat > bars * 4) {
        throw new Error(`${name} ultrapassou os ${bars} compassos (beat ${maxBeat}).`);
      }

      const sigA = a.track.notes.map((n) => `${n.midi}@${n.startBeat}`).join(",");
      const sigB = b.track.notes.map((n) => `${n.midi}@${n.startBeat}`).join(",");

      results.push({
        name: `${name}: escala, MIDI (${bytes.length}B), ${a.track.notes.length} notas, variedade=${sigA !== sigB ? "SIM" : "FIXA"}`,
        passed: true,
        detail: "OK"
      });
    } catch (err) {
      results.push({
        name,
        passed: false,
        detail: err instanceof Error ? err.message : String(err)
      });
    }
  });

  return results;
}
