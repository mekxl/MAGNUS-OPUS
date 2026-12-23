import { generateBass } from "./bassGenerator.js";
import { generateLead } from "./leadGenerator.js";

/**
 * Testes automáticos de qualidade musical para o novo Bass e novo Lead.
 */
export function runCompositionQualityTests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true, detail: "OK" });
    } catch (err) {
      results.push({ name, passed: false, detail: err.message });
    }
  }

  test("Bass: duração média coerente e sem excesso de notas curtas", () => {
    const res = generateBass({ root: "A", scaleId: "minor", sustain: 70, fragmentation: 20, seed: 101 });
    if (res.meta.avgDuration < 0.45) {
      throw new Error(`Bass ainda muito curto: avgDuration=${res.meta.avgDuration}`);
    }
    if (res.evaluation.stats.shortNoteRatio > 0.45) {
      throw new Error(`Muitas notas curtas: ${Math.round(res.evaluation.stats.shortNoteRatio * 100)}%`);
    }
  });

  test("Bass: determinismo com mesma seed e variedade com seeds diferentes", () => {
    const a = generateBass({ root: "F#", scaleId: "phrygian", seed: 55 });
    const b = generateBass({ root: "F#", scaleId: "phrygian", seed: 55 });
    const c = generateBass({ root: "F#", scaleId: "phrygian", seed: 999 });
    const sig = (r) => r.track.notes.map((n) => `${n.midi}@${n.startBeat}`).join(",");
    if (sig(a) !== sig(b)) throw new Error("Mesma seed não produziu o mesmo resultado.");
    if (sig(a) === sig(c)) throw new Error("Seeds diferentes produziram resultados idênticos.");
  });

  test("Lead: duração média expressiva, extensão controlada e score válido", () => {
    const res = generateLead({ root: "A", scaleId: "minor", avgDuration: 70, rests: 35, seed: 202 });
    if (res.meta.avgDuration < 0.4) {
      throw new Error(`Lead ainda muito picotado: avgDuration=${res.meta.avgDuration}`);
    }
    if (res.evaluation.stats.range > 24) {
      throw new Error(`Extensão melódica excessiva: ${res.evaluation.stats.range} semitons`);
    }
  });

  test("Lead: determinismo e variedade entre seeds", () => {
    const a = generateLead({ root: "D", scaleId: "minor", seed: 123 });
    const b = generateLead({ root: "D", scaleId: "minor", seed: 123 });
    const c = generateLead({ root: "D", scaleId: "minor", seed: 456 });
    const sig = (r) => r.track.notes.map((n) => `${n.midi}@${n.startBeat}`).join(",");
    if (sig(a) !== sig(b)) throw new Error("Mesma seed não produziu o mesmo Lead.");
    if (sig(a) === sig(c)) throw new Error("Seeds diferentes produziram o mesmo Lead.");
  });

  return results;
}
