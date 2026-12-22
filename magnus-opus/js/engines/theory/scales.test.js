import { setOctaveConvention } from "./notes.js";
import {
  SCALES,
  getScaleDefinitions,
  buildScale,
  getScaleMidiNotes,
  getScaleNotes,
  isMidiInScale,
  quantizeMidiToScale
} from "./scales.js";

/**
 * Executa a bateria de testes do sistema de tonalidades e escalas.
 */
export function runScalesTests() {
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

  setOctaveConvention("scientific");

  test("Contém exatamente as 12 escalas obrigatórias", () => {
    assertEqual(getScaleDefinitions().length, 12);
    const expectedIds = [
      "major",
      "minor",
      "harmonic-minor",
      "melodic-minor",
      "dorian",
      "phrygian",
      "lydian",
      "mixolydian",
      "locrian",
      "pentatonic-major",
      "pentatonic-minor",
      "chromatic"
    ];
    expectedIds.forEach((id) => {
      if (!SCALES[id]) {
        throw new Error(`Escala obrigatória ausente: ${id}`);
      }
    });
  });

  test("Estrutura intervalar de Maior, Menor Natural, Harmônica e Melódica", () => {
    assertArrayEqual(SCALES.major.intervals, [0, 2, 4, 5, 7, 9, 11]);
    assertArrayEqual(SCALES.minor.intervals, [0, 2, 3, 5, 7, 8, 10]);
    assertArrayEqual(SCALES["harmonic-minor"].intervals, [0, 2, 3, 5, 7, 8, 11]);
    assertArrayEqual(SCALES["melodic-minor"].intervals, [0, 2, 3, 5, 7, 9, 11]);
  });

  test("Estrutura intervalar dos modos gregos (Dórico, Frígio, Lídio, Mixolídio, Lócrio)", () => {
    assertArrayEqual(SCALES.dorian.intervals, [0, 2, 3, 5, 7, 9, 10]);
    assertArrayEqual(SCALES.phrygian.intervals, [0, 1, 3, 5, 7, 8, 10]);
    assertArrayEqual(SCALES.lydian.intervals, [0, 2, 4, 6, 7, 9, 11]);
    assertArrayEqual(SCALES.mixolydian.intervals, [0, 2, 4, 5, 7, 9, 10]);
    assertArrayEqual(SCALES.locrian.intervals, [0, 1, 3, 5, 6, 8, 10]);
  });

  test("Estrutura intervalar das Pentatônicas e Cromática", () => {
    assertArrayEqual(SCALES["pentatonic-major"].intervals, [0, 2, 4, 7, 9]);
    assertArrayEqual(SCALES["pentatonic-minor"].intervals, [0, 3, 5, 7, 10]);
    assertArrayEqual(
      SCALES.chromatic.intervals,
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
    );
  });

  test("Constrói C Maior (C4) com notas e números MIDI corretos", () => {
    const scale = buildScale("C", "major", { octave: 4, includeTopOctave: true });
    assertArrayEqual(scale.notes, ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"]);
    assertArrayEqual(scale.midiNotes, [60, 62, 64, 65, 67, 69, 71, 72]);
  });

  test("Constrói A Menor Natural (A3) corretamente", () => {
    const notes = getScaleNotes("A", "minor", { octave: 3 });
    const midi = getScaleMidiNotes("A", "minor", { octave: 3 });
    assertArrayEqual(notes, ["A3", "B3", "C4", "D4", "E4", "F4", "G4"]);
    assertArrayEqual(midi, [57, 59, 60, 62, 64, 65, 67]);
  });

  test("Constrói F# Frígio com múltiplas oitavas", () => {
    const scale = buildScale("F#", "phrygian", { octave: 3, octaves: 2 });
    assertEqual(scale.midiNotes.length, 14);
    assertEqual(scale.midiNotes[0], 54);
    assertEqual(scale.midiNotes[7], 66);
  });

  test("isMidiInScale valida pertinência corretamente", () => {
    assertEqual(isMidiInScale(60, "C", "major"), true);
    assertEqual(isMidiInScale(61, "C", "major"), false);
    assertEqual(isMidiInScale(61, "C", "phrygian"), true);
  });

  test("quantizeMidiToScale encaixa notas fora da escala", () => {
    assertEqual(quantizeMidiToScale(61, "C", "major", "down"), 60);
    assertEqual(quantizeMidiToScale(61, "C", "major", "up"), 62);
    assertEqual(quantizeMidiToScale(60, "C", "major", "nearest"), 60);
  });

  test("Cromática em qualquer fundamental retorna 12 notas consecutivas", () => {
    const midi = getScaleMidiNotes("D", "chromatic", { octave: 4 });
    assertEqual(midi.length, 12);
    for (let i = 1; i < midi.length; i++) {
      assertEqual(midi[i] - midi[i - 1], 1);
    }
  });

  return results;
}
