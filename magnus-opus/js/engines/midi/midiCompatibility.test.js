import { createTrackData, createMidiDocument } from "./noteData.js";
import { buildMidiBytes } from "./midiExport.js";
import { convertNoteConvention, noteToMidi, midiToNote } from "../theory/notes.js";

/**
 * Procura uma sequência de bytes dentro de um Uint8Array.
 */
function findByteSequence(haystack, needle) {
  for (let i = 0; i <= haystack.length - needle.length; i++) {
    let match = true;
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) {
        match = false;
        break;
      }
    }
    if (match) return i;
  }
  return -1;
}

/**
 * Bateria completa de testes de compatibilidade MIDI (Sessão 4.2).
 */
export function runMidiCompatibilityTests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true, detail: "OK" });
    } catch (err) {
      results.push({
        name,
        passed: false,
        detail: err instanceof Error ? err.message : String(err)
      });
    }
  }

  function assertEqual(actual, expected, message = "") {
    if (actual !== expected) {
      throw new Error(`${message} Esperado: ${expected} | Recebido: ${actual}`);
    }
  }

  test("Validade SMF: cabeçalho MThd e fechamento MTrk / End of Track", () => {
    const doc = createMidiDocument({
      bpm: 128,
      timeSignature: "4/4",
      tracks: [createTrackData({ name: "Teste", notes: [{ midi: 60, startBeat: 0, durationBeats: 1 }] })]
    });
    const bytes = buildMidiBytes(doc);
    assertEqual(findByteSequence(bytes, [0x4d, 0x54, 0x68, 0x64]), 0, "MThd deve iniciar no byte 0.");
    assertEqual(findByteSequence(bytes, [0x4d, 0x54, 0x72, 0x6b]) > 0, true, "MTrk presente.");
    assertEqual(findByteSequence(bytes, [0xff, 0x2f, 0x00]) > 0, true, "End of Track presente.");
  });

  test("BPM gravado corretamente no evento Set Tempo (FF 51 03)", () => {
    const bpm = 140;
    const expectedUs = Math.round(60_000_000 / bpm);
    const bytes = buildMidiBytes(
      createMidiDocument({
        bpm,
        tracks: [createTrackData({ name: "BPM", notes: [{ midi: 60, startBeat: 0, durationBeats: 1 }] })]
      }),
      { includeTempo: true }
    );
    const idx = findByteSequence(bytes, [0xff, 0x51, 0x03]);
    assertEqual(idx >= 0, true, "Meta-evento Set Tempo não encontrado.");
    const encodedUs = (bytes[idx + 3] << 16) | (bytes[idx + 4] << 8) | bytes[idx + 5];
    assertEqual(encodedUs, expectedUs);
  });

  test("Modo SEM andamento: omite Set Tempo quando includeTempo=false", () => {
    const bytes = buildMidiBytes(
      createMidiDocument({
        bpm: 128,
        timeSignature: "4/4",
        tracks: [createTrackData({ name: "SemTempo", notes: [{ midi: 60, startBeat: 0, durationBeats: 1 }] })]
      }),
      { includeTempo: false, includeTimeSignature: true }
    );
    assertEqual(findByteSequence(bytes, [0xff, 0x51, 0x03]), -1, "Set Tempo não deve existir.");
    assertEqual(findByteSequence(bytes, [0xff, 0x58, 0x04]) >= 0, true, "Time Signature deve existir.");
  });

  test("Compasso gravado corretamente (4/4, 3/4 e 6/8)", () => {
    const b44 = buildMidiBytes(createMidiDocument({ timeSignature: "4/4", tracks: [createTrackData({ notes: [{ midi: 60, startBeat: 0, durationBeats: 1 }] })] }));
    const b34 = buildMidiBytes(createMidiDocument({ timeSignature: "3/4", tracks: [createTrackData({ notes: [{ midi: 60, startBeat: 0, durationBeats: 1 }] })] }));
    const b68 = buildMidiBytes(createMidiDocument({ timeSignature: "6/8", tracks: [createTrackData({ notes: [{ midi: 60, startBeat: 0, durationBeats: 1 }] })] }));

    assertEqual(findByteSequence(b44, [0xff, 0x58, 0x04, 4, 2, 24, 8]) >= 0, true, "Compasso 4/4 inválido.");
    assertEqual(findByteSequence(b34, [0xff, 0x58, 0x04, 3, 2, 24, 8]) >= 0, true, "Compasso 3/4 inválido.");
    assertEqual(findByteSequence(b68, [0xff, 0x58, 0x04, 6, 3, 24, 8]) >= 0, true, "Compasso 6/8 inválido.");
  });

  test("Velocity gravada exatamente nos eventos Note On (9n kk vv)", () => {
    const bytes = buildMidiBytes(
      createMidiDocument({
        tracks: [
          createTrackData({
            name: "Vel",
            channel: 0,
            notes: [{ midi: 64, startBeat: 0, durationBeats: 1, velocity: 117 }]
          })
        ]
      })
    );
    assertEqual(findByteSequence(bytes, [0x90, 64, 117]) >= 0, true, "Note On com velocity 117 ausente.");
  });

  test("Convenção de oitavas: MIDI 60 = C4 (científico) e C5 (FL Studio)", () => {
    assertEqual(noteToMidi("C4", { convention: "scientific" }), 60);
    assertEqual(midiToNote(60, { convention: "flstudio" }), "C5");
    assertEqual(convertNoteConvention("C4", "scientific", "flstudio"), "C5");
  });

  test("Exportação de múltiplas faixas independentes (canais separados)", () => {
    const doc = createMidiDocument({
      bpm: 128,
      tracks: [
        createTrackData({ name: "Bass", channel: 0, notes: [{ midi: 45, startBeat: 0, durationBeats: 0.5, velocity: 110 }] }),
        createTrackData({ name: "Lead", channel: 1, notes: [{ midi: 69, startBeat: 0, durationBeats: 1, velocity: 100 }] }),
        createTrackData({ name: "Drums", channel: 9, notes: [{ midi: 36, startBeat: 0, durationBeats: 0.25, velocity: 125 }] })
      ]
    });
    const bytes = buildMidiBytes(doc);
    // 1 meta track + 3 instrument tracks = 4 tracks
    assertEqual((bytes[10] << 8) | bytes[11], 4);
    assertEqual(findByteSequence(bytes, [0x99, 36, 125]) >= 0, true, "Kick no canal 10 (índice 9) ausente.");
  });

  return results;
}
