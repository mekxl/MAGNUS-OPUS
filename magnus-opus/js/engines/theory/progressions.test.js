import { setOctaveConvention } from "./notes.js";
import {
  HARMONIC_STYLES,
  getHarmonicStyles,
  getHarmonicFunction,
  voiceLeadingDistance,
  applyVoiceLeading,
  generateProgression
} from "./progressions.js";

/**
 * Executa a bateria de testes do gerador de progressões harmônicas.
 */
export function runProgressionsTests() {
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

  setOctaveConvention("scientific");

  test("Inclui exatamente os 8 estilos harmônicos obrigatórios", () => {
    assertEqual(getHarmonicStyles().length, 8);
    const required = [
      "conventional",
      "melancholic",
      "dark",
      "tense",
      "emotional",
      "cinematic",
      "resolving",
      "sustained-tension"
    ];
    required.forEach((id) => {
      if (!HARMONIC_STYLES[id]) {
        throw new Error(`Estilo ausente: ${id}`);
      }
    });
  });

  test("Classifica corretamente as funções harmônicas (tonic, subdominant, dominant)", () => {
    assertEqual(getHarmonicFunction(1), "tonic");
    assertEqual(getHarmonicFunction(4), "subdominant");
    assertEqual(getHarmonicFunction(5), "dominant");
    assertEqual(getHarmonicFunction(6), "tonic");
    assertEqual(getHarmonicFunction(7), "dominant");
  });

  test("Respeita quantidade de acordes, compassos e timing (startBeat/durationBeats)", () => {
    const prog = generateProgression({
      root: "A",
      scaleId: "minor",
      chordCount: 4,
      bars: 4,
      style: "conventional",
      seed: 101
    });
    assertEqual(prog.chords.length, 4);
    assertEqual(prog.totalBeats, 16);
    assertEqual(prog.chords[0].startBeat, 0);
    assertEqual(prog.chords[0].durationBeats, 4);
    assertEqual(prog.chords[3].startBeat, 12);
  });

  test("Mesma seed produz exatamente a mesma progressão (reprodutibilidade)", () => {
    const a = generateProgression({ root: "F#", scaleId: "minor", style: "dark", seed: 42 });
    const b = generateProgression({ root: "F#", scaleId: "minor", style: "dark", seed: 42 });
    assertEqual(a.symbolSequence, b.symbolSequence);
    assertEqual(a.romanSequence, b.romanSequence);
  });

  test("Diversidade controlada: seeds diferentes geram progressões variadas", () => {
    const sequences = new Set();
    for (let s = 1; s <= 12; s++) {
      const p = generateProgression({
        root: "A",
        scaleId: "minor",
        chordCount: 4,
        style: "melancholic",
        variation: 70,
        seed: s * 17
      });
      sequences.add(p.symbolSequence);
    }
    if (sequences.size < 4) {
      throw new Error(`Baixa diversidade: apenas ${sequences.size} sequências distintas em 12 seeds.`);
    }
  });

  test("Condução de vozes (applyVoiceLeading) reduz salto em relação ao acorde anterior", () => {
    const prev = [57, 60, 64]; // Am
    const nextRaw = [65, 69, 72]; // F alto
    const led = applyVoiceLeading(prev, nextRaw, { minMidi: 48, maxMidi: 76 });
    const distRaw = voiceLeadingDistance(prev, nextRaw);
    const distLed = voiceLeadingDistance(prev, led);
    if (distLed >= distRaw) {
      throw new Error(`Condução de vozes não reduziu distância: raw=${distRaw}, led=${distLed}`);
    }
  });

  test("Complexidade alta gera acordes com 4 ou 5 notas (tétrades/extensões)", () => {
    const prog = generateProgression({
      root: "C",
      scaleId: "dorian",
      chordCount: 6,
      complexity: 90,
      style: "cinematic",
      seed: 777
    });
    const hasExtended = prog.chords.some((c) => c.midiNotes.length >= 4);
    if (!hasExtended) {
      throw new Error("Esperava ao menos um acorde com 4+ notas em complexidade 90.");
    }
  });

  test("Estilo resolving tende a terminar na tônica (grau 1)", () => {
    const prog = generateProgression({
      root: "D",
      scaleId: "minor",
      chordCount: 4,
      style: "resolving",
      seed: 333
    });
    assertEqual(prog.chords[prog.chords.length - 1].degree, 1);
  });

  return results;
}
