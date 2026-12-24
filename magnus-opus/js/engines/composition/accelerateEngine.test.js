import { accelerateMelody } from "./accelerateEngine.js";
import { generateBass } from "../../generators/bassGenerator.js";
import { generateLead } from "../../generators/leadGenerator.js";
import { isMidiInScale } from "../theory/scales.js";

export function runAccelerateTests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true, detail: "OK" });
    } catch (err) {
      results.push({ name, passed: false, detail: err.message });
    }
  }

  test("Preserva 100% das notas originais (pitch, tempo, duração e velocity) no Lead", () => {
    const lead = generateLead({ root: "A", scaleId: "minor", bars: 4, density: 35, rests: 45, seed: 404 });
    const base = lead.track.notes;
    const acc = accelerateMelody({
      instrument: "lead",
      baseNotes: base,
      root: "A",
      scaleId: "minor",
      bars: 4,
      intensity: "moderado",
      seed: 101
    });

    for (const orig of base) {
      const found = acc.notes.some(
        (n) =>
          n.source === "original" &&
          n.midi === orig.midi &&
          n.startBeat === orig.startBeat &&
          n.durationBeats === orig.durationBeats &&
          n.velocity === orig.velocity
      );
      if (!found) throw new Error(`Nota original alterada ou removida: ${orig.midi}@${orig.startBeat}`);
    }
  });

  test("Novas notas respeitam a escala e não ultrapassam o tamanho do compasso", () => {
    const bass = generateBass({ root: "D", scaleId: "minor", bars: 4, density: 35, sustain: 70, seed: 202 });
    const acc = accelerateMelody({
      instrument: "bass",
      baseNotes: bass.track.notes,
      root: "D",
      scaleId: "minor",
      bars: 4,
      intensity: "insano",
      seed: 303
    });

    acc.notes.forEach((n) => {
      if (!isMidiInScale(n.midi, "D", "minor")) {
        throw new Error(`Nota fora da escala D minor: ${n.midi}`);
      }
      if (n.startBeat >= 16) {
        throw new Error(`Nota ultrapassou 4 compassos: beat ${n.startBeat}`);
      }
    });
  });

  test("Não acumula notas ao clicar ACELERAR repetidamente sobre a base", () => {
    const lead = generateLead({ root: "A", scaleId: "minor", bars: 4, density: 30, rests: 50, seed: 55 });
    const base = lead.track.notes;
    const first = accelerateMelody({ instrument: "lead", baseNotes: base, root: "A", scaleId: "minor", bars: 4, intensity: "moderado", seed: 7 });
    const second = accelerateMelody({ instrument: "lead", baseNotes: base, root: "A", scaleId: "minor", bars: 4, intensity: "moderado", seed: 7 });
    if (first.notes.length !== second.notes.length) {
      throw new Error(`Contagem mudou: ${first.notes.length} vs ${second.notes.length}`);
    }
  });

  test("Aumenta movimentação em melodias esparsas", () => {
    const sparse = [
      { midi: 69, startBeat: 0, durationBeats: 1, velocity: 100, channel: 2 },
      { midi: 72, startBeat: 4, durationBeats: 1, velocity: 100, channel: 2 },
      { midi: 76, startBeat: 8, durationBeats: 1, velocity: 100, channel: 2 }
    ];
    const acc = accelerateMelody({ instrument: "lead", baseNotes: sparse, root: "A", scaleId: "minor", bars: 4, intensity: "insano", seed: 99 });
    if (acc.addedCount <= 0) throw new Error("Não adicionou nenhuma nota em uma melodia muito vazia.");
  });

  return results;
}
