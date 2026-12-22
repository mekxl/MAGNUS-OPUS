import { setOctaveConvention } from "./notes.js";
import {
  INTERVALS,
  CHORD_TYPES,
  getIntervalDefinition,
  semitonesBetween,
  transposeNote,
  applyInversion,
  applyVoicing,
  constrainToRange,
  buildChord,
  buildDiatonicChord,
  getDiatonicChords
} from "./chords.js";

/**
 * Executa a bateria de testes do sistema de intervalos e acordes.
 */
export function runChordsTests() {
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

  test("Intervalos obrigatórios possuem semitons corretos", () => {
    assertEqual(INTERVALS.minor2.semitones, 1);
    assertEqual(INTERVALS.major2.semitones, 2);
    assertEqual(INTERVALS.minor3.semitones, 3);
    assertEqual(INTERVALS.major3.semitones, 4);
    assertEqual(INTERVALS.perfect4.semitones, 5);
    assertEqual(INTERVALS.tritone.semitones, 6);
    assertEqual(INTERVALS.perfect5.semitones, 7);
    assertEqual(INTERVALS.minor6.semitones, 8);
    assertEqual(INTERVALS.major6.semitones, 9);
    assertEqual(INTERVALS.minor7.semitones, 10);
    assertEqual(INTERVALS.major7.semitones, 11);
    assertEqual(INTERVALS.octave.semitones, 12);
    assertEqual(getIntervalDefinition("tritone").semitones, 6);
  });

  test("semitonesBetween e transposeNote calculam distâncias exatas", () => {
    assertEqual(semitonesBetween("C4", "G4"), 7);
    assertEqual(semitonesBetween("C4", "C5"), 12);
    assertEqual(transposeNote("C4", 7), "G4");
    assertEqual(transposeNote("A3", 3), "C4");
  });

  test("Constrói tríades obrigatórias (maj, min, dim, aug, sus2, sus4)", () => {
    assertArrayEqual(buildChord("C", "maj", { octave: 4 }).midiNotes, [60, 64, 67]);
    assertArrayEqual(buildChord("C", "min", { octave: 4 }).midiNotes, [60, 63, 67]);
    assertArrayEqual(buildChord("C", "dim", { octave: 4 }).midiNotes, [60, 63, 66]);
    assertArrayEqual(buildChord("C", "aug", { octave: 4 }).midiNotes, [60, 64, 68]);
    assertArrayEqual(buildChord("C", "sus2", { octave: 4 }).midiNotes, [60, 62, 67]);
    assertArrayEqual(buildChord("C", "sus4", { octave: 4 }).midiNotes, [60, 65, 67]);
  });

  test("Constrói tétrades obrigatórias (maj7, min7, dom7)", () => {
    assertArrayEqual(buildChord("C", "maj7", { octave: 4 }).midiNotes, [60, 64, 67, 71]);
    assertArrayEqual(buildChord("C", "min7", { octave: 4 }).midiNotes, [60, 63, 67, 70]);
    assertArrayEqual(buildChord("C", "dom7", { octave: 4 }).midiNotes, [60, 64, 67, 70]);
  });

  test("Inclui acordes extras comuns na música eletrônica", () => {
    assertEqual(Boolean(CHORD_TYPES.power), true);
    assertEqual(Boolean(CHORD_TYPES.min9), true);
    assertEqual(Boolean(CHORD_TYPES.maj9), true);
    assertEqual(Boolean(CHORD_TYPES.min11), true);
    assertEqual(Boolean(CHORD_TYPES.halfDim7), true);
    assertArrayEqual(buildChord("A", "min9", { octave: 3 }).midiNotes, [57, 60, 64, 67, 71]);
  });

  test("applyInversion funciona para 1ª, 2ª inversão e inversão negativa", () => {
    assertArrayEqual(applyInversion([60, 64, 67], 1), [64, 67, 72]);
    assertArrayEqual(applyInversion([60, 64, 67], 2), [67, 72, 76]);
    assertArrayEqual(applyInversion([60, 64, 67], -1), [55, 60, 64]);
  });

  test("applyVoicing aplica close, open, drop2, spread e rootless", () => {
    assertArrayEqual(applyVoicing([60, 64, 67], "close"), [60, 64, 67]);
    assertArrayEqual(applyVoicing([60, 64, 67], "open"), [60, 67, 76]);
    assertArrayEqual(applyVoicing([60, 64, 67, 71], "drop2"), [55, 60, 64, 71]);
    assertArrayEqual(applyVoicing([60, 64, 67, 71], "rootless"), [64, 67, 71]);
  });

  test("constrainToRange mantém todas as notas dentro da faixa escolhida", () => {
    const ranged = constrainToRange([24, 96, 60], 48, 72);
    ranged.forEach((midi) => {
      if (midi < 48 || midi > 72) {
        throw new Error(`Nota fora da faixa 48–72: ${midi}`);
      }
    });
  });

  test("buildDiatonicChord constrói graus corretos em C Maior", () => {
    const I = buildDiatonicChord("C", "major", 1, { octave: 4, size: 3 });
    const ii = buildDiatonicChord("C", "major", 2, { octave: 4, size: 3 });
    const vii = buildDiatonicChord("C", "major", 7, { octave: 4, size: 3 });
    assertEqual(I.type, "maj");
    assertEqual(ii.type, "min");
    assertEqual(vii.type, "dim");
    assertArrayEqual(I.midiNotes, [60, 64, 67]);
  });

  test("getDiatonicChords retorna os 7 acordes do campo harmônico de A Menor", () => {
    const field = getDiatonicChords("A", "minor", { octave: 3, size: 3 });
    assertEqual(field.length, 7);
    assertEqual(field[0].symbol, "Am");
    assertEqual(field[1].type, "dim");
    assertEqual(field[2].symbol, "C");
    assertEqual(field[6].symbol, "G");
  });

  return results;
}
