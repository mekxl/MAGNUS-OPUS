import { varyMelody } from "./varyEngine.js";
import { regenerateSection } from "./sectionRegenerator.js";
import { generateLead } from "../../generators/leadGenerator.js";

export function runMicPhase4Tests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true, detail: "OK" });
    } catch (err) {
      results.push({ name, passed: false, detail: err.message });
    }
  }

  test("varyMelody preserva parte da identidade no modo subtle", () => {
    const lead = generateLead({ root: "A", scaleId: "minor", bars: 4, seed: 101 });
    const varied = varyMelody({
      baseNotes: lead.track.notes,
      instrument: "lead",
      mode: "subtle",
      preservation: 80,
      root: "A",
      scaleId: "minor",
      bars: 4,
      seed: 202
    });
    if (!varied.notes.length || varied.similarity < 50) {
      throw new Error(`Similaridade baixa demais no modo subtle: ${varied.similarity}`);
    }
  });

  test("varyMelody altera mais a melodia no modo radical do que no subtle", () => {
    const lead = generateLead({ root: "A", scaleId: "minor", bars: 4, seed: 55 });
    const subtle = varyMelody({ baseNotes: lead.track.notes, mode: "subtle", preservation: 85, seed: 10 });
    const radical = varyMelody({ baseNotes: lead.track.notes, mode: "radical", preservation: 20, seed: 10 });
    if (radical.similarity > subtle.similarity) {
      throw new Error(`Esperado radical (${radical.similarity}) <= subtle (${subtle.similarity}).`);
    }
  });

  test("regenerateSection preserva 100% das notas fora dos compassos selecionados", () => {
    const lead = generateLead({ root: "A", scaleId: "minor", bars: 4, seed: 303 });
    const outsideOrig = lead.track.notes.filter((n) => n.startBeat < 8);
    const regen = regenerateSection({
      baseNotes: lead.track.notes,
      instrument: "lead",
      startBar: 2,
      endBar: 3,
      root: "A",
      scaleId: "minor",
      bars: 4,
      seed: 77
    });

    for (const orig of outsideOrig) {
      const found = regen.notes.some(
        (n) =>
          n.midi === orig.midi &&
          n.startBeat === orig.startBeat &&
          n.durationBeats === orig.durationBeats
      );
      if (!found) throw new Error(`Nota fora da seleção foi alterada: ${orig.midi}@${orig.startBeat}`);
    }
  });

  return results;
}
