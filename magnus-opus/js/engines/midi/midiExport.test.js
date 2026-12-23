import { createNoteEvent, createTrackData, createMidiDocument } from "./noteData.js";
import {
  encodeVLQ,
  buildMidiBytes,
  buildMidiBlob,
  sanitizeFileName
} from "./midiExport.js";

/**
 * Executa a bateria de testes do motor central de exportação MIDI.
 */
export function runMidiExportTests() {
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

  function assertArrayEqual(actual, expected, message = "") {
    const a = JSON.stringify(actual);
    const b = JSON.stringify(expected);
    if (a !== b) {
      throw new Error(`${message} Esperado: ${b} | Recebido: ${a}`);
    }
  }

  test("createNoteEvent aceita string de nota e número MIDI", () => {
    const n1 = createNoteEvent({ midi: "C4", startBeat: 0, durationBeats: 1, velocity: 100 });
    const n2 = createNoteEvent({ midi: 60, startBeat: 1, durationBeats: 0.5, velocity: 90 });
    assertEqual(n1.midi, 60);
    assertEqual(n2.midi, 60);
    assertEqual(n2.durationBeats, 0.5);
  });

  test("encodeVLQ codifica deltas MIDI corretamente", () => {
    assertArrayEqual(encodeVLQ(0), [0x00]);
    assertArrayEqual(encodeVLQ(127), [0x7f]);
    assertArrayEqual(encodeVLQ(128), [0x81, 0x00]);
    assertArrayEqual(encodeVLQ(480), [0x83, 0x60]);
  });

  test("buildMidiBytes gera cabeçalho MThd válido (SMF Formato 1, PPQ 480)", () => {
    const doc = createMidiDocument({
      bpm: 130,
      timeSignature: "4/4",
      tracks: [
        createTrackData({
          name: "Lead",
          notes: [{ midi: "A4", startBeat: 0, durationBeats: 1, velocity: 110 }]
        })
      ]
    });

    const bytes = buildMidiBytes(doc);
    // "MThd"
    assertArrayEqual(Array.from(bytes.slice(0, 4)), [0x4d, 0x54, 0x68, 0x64]);
    // Header length = 6
    assertArrayEqual(Array.from(bytes.slice(4, 8)), [0, 0, 0, 6]);
    // Format = 1
    assertArrayEqual(Array.from(bytes.slice(8, 10)), [0, 1]);
    // Num tracks = 2 (1 meta track + 1 instrument track)
    assertArrayEqual(Array.from(bytes.slice(10, 12)), [0, 2]);
    // PPQ = 480 (0x01E0)
    assertArrayEqual(Array.from(bytes.slice(12, 14)), [0x01, 0xe0]);
  });

  test("Suporta múltiplas faixas independentes no mesmo documento", () => {
    const doc = createMidiDocument({
      bpm: 128,
      timeSignature: "4/4",
      tracks: [
        createTrackData({ name: "Bass", channel: 0, notes: [{ midi: "A2", startBeat: 0, durationBeats: 0.5 }] }),
        createTrackData({ name: "Pad", channel: 1, notes: [{ midi: "A3", startBeat: 0, durationBeats: 4 }] })
      ]
    });
    const bytes = buildMidiBytes(doc);
    // 1 meta + 2 instrument tracks = 3 tracks
    assertEqual((bytes[10] << 8) | bytes[11], 3);
  });

  test("buildMidiBlob gera Blob com tipo MIME audio/midi", () => {
    const blob = buildMidiBlob(
      createMidiDocument({
        bpm: 124,
        tracks: [
          createTrackData({
            name: "Pluck",
            notes: [{ midi: "C4", startBeat: 0, durationBeats: 0.25, velocity: 95 }]
          })
        ]
      })
    );
    assertEqual(blob.type, "audio/midi");
    if (blob.size <= 30) {
      throw new Error(`Tamanho de arquivo MIDI muito pequeno: ${blob.size} bytes`);
    }
  });

  test("sanitizeFileName normaliza acentos e adiciona extensão .mid", () => {
    assertEqual(sanitizeFileName("Acorde Sombrio #1"), "acorde-sombrio-1.mid");
    assertEqual(sanitizeFileName("lead.mid"), "lead.mid");
  });

  return results;
}
