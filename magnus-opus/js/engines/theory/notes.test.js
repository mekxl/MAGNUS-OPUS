import {
  NOTE_NAMES_SHARP,
  NOTE_NAMES_FLAT,
  getOctaveConvention,
  setOctaveConvention,
  noteToMidi,
  midiToNote,
  midiToFrequency,
  frequencyToMidi,
  noteToFrequency,
  frequencyToNote,
  convertNoteConvention,
  parseNote,
  normalizeNoteName
} from "./notes.js";

/**
 * Executa a bateria de testes do sistema de notas musicais.
 * Retorna uma lista de resultados { name, passed, detail }.
 */
export function runNotesTests() {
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

  function assertNear(actual, expected, tolerance = 0.01, message = "") {
    if (Math.abs(actual - expected) > tolerance) {
      throw new Error(
        `${message} Esperado ~${expected} (±${tolerance}) | Recebido: ${actual}`
      );
    }
  }

  function assertThrows(fn, message = "Deveria lançar erro.") {
    let threw = false;
    try {
      fn();
    } catch {
      threw = true;
    }
    if (!threw) {
      throw new Error(message);
    }
  }

  // Garante estado inicial previsível
  setOctaveConvention("scientific");

  test("Reconhece as 12 notas musicais (sustenidos e bemóis)", () => {
    assertEqual(NOTE_NAMES_SHARP.length, 12);
    assertEqual(NOTE_NAMES_FLAT.length, 12);
  });

  test("Converte C4 em MIDI 60 e 60 de volta em C4 (convenção científica)", () => {
    assertEqual(noteToMidi("C4"), 60);
    assertEqual(midiToNote(60), "C4");
  });

  test("Converte A4 em MIDI 69 e 440 Hz", () => {
    assertEqual(noteToMidi("A4"), 69);
    assertNear(midiToFrequency(69), 440);
    assertNear(noteToFrequency("A4"), 440);
    assertEqual(frequencyToMidi(440), 69);
    assertEqual(frequencyToNote(440), "A4");
  });

  test("Enarmonia: sustentados e bemóis geram o mesmo MIDI", () => {
    assertEqual(noteToMidi("C#4"), noteToMidi("Db4"));
    assertEqual(noteToMidi("F#3"), noteToMidi("Gb3"));
    assertEqual(noteToMidi("A#2"), noteToMidi("Bb2"));
    assertEqual(midiToNote(61, { preferFlats: false }), "C#4");
    assertEqual(midiToNote(61, { preferFlats: true }), "Db4");
  });

  test("Normaliza símbolos musicais Unicode (♯ e ♭) e minúsculas", () => {
    assertEqual(normalizeNoteName("f♯"), "F#");
    assertEqual(normalizeNoteName("bb"), "Bb");
    assertEqual(noteToMidi("c#4"), 61);
    assertEqual(noteToMidi("D♭4"), 61);
  });

  test("Conversão entre convenções de oitava (Scientific, Yamaha/Ableton, FL Studio)", () => {
    assertEqual(noteToMidi("C3", { convention: "yamaha" }), 60);
    assertEqual(noteToMidi("C5", { convention: "flstudio" }), 60);
    assertEqual(convertNoteConvention("C4", "scientific", "yamaha"), "C3");
    assertEqual(convertNoteConvention("C4", "scientific", "flstudio"), "C5");
    assertEqual(convertNoteConvention("C5", "flstudio", "scientific"), "C4");
  });

  test("Padronização global da convenção interna", () => {
    setOctaveConvention("flstudio");
    assertEqual(getOctaveConvention(), "flstudio");
    assertEqual(midiToNote(60), "C5");
    setOctaveConvention("scientific");
    assertEqual(getOctaveConvention(), "scientific");
    assertEqual(midiToNote(60), "C4");
  });

  test("Limites MIDI válidos (0 e 127) e rejeição fora da faixa", () => {
    assertEqual(midiToNote(0), "C-1");
    assertEqual(noteToMidi("C-1"), 0);
    assertEqual(midiToNote(127), "G9");
    assertEqual(noteToMidi("G9"), 127);
    assertThrows(() => midiToNote(128));
    assertThrows(() => midiToNote(-1));
    assertThrows(() => noteToMidi("C10"));
  });

  test("Frequências de oitavas adjacentes dobram ou dividem por 2", () => {
    assertNear(noteToFrequency("A3"), 220);
    assertNear(noteToFrequency("A4"), 440);
    assertNear(noteToFrequency("A5"), 880);
    assertNear(noteToFrequency("C4"), 261.63, 0.05);
  });

  test("parseNote retorna metadados completos da nota", () => {
    const info = parseNote("F#3");
    assertEqual(info.name, "F#");
    assertEqual(info.fullName, "F#3");
    assertEqual(info.pitchClass, 6);
    assertEqual(info.octave, 3);
    assertEqual(info.accidental, "#");
    assertEqual(info.midi, 54);
    assertNear(info.frequency, 185.0, 0.05);
  });

  test("Round-trip completo de MIDI 0 a 127", () => {
    for (let midi = 0; midi <= 127; midi++) {
      const note = midiToNote(midi);
      assertEqual(noteToMidi(note), midi, `Falha no MIDI ${midi}`);
    }
  });

  return results;
}
