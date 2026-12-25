import { getEnergyAtBar, translateEnergyForInstrument, estimateTrackEnergy } from "./energyEngine.js";
import { AdaptivePreferenceEngine } from "./adaptiveEngine.js";

export function runMicPhase5Tests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true, detail: "OK" });
    } catch (err) {
      results.push({ name, passed: false, detail: err.message });
    }
  }

  test("EnergyEngine interpola curva progressive-build corretamente", () => {
    const start = getEnergyAtBar("progressive-build", 0, 8);
    const peak = getEnergyAtBar("progressive-build", 6, 8);
    if (peak <= start) throw new Error(`Energia no clímax (${peak}) deveria ser maior que no início (${start}).`);
  });

  test("EnergyEngine traduz energia de forma distinta por instrumento", () => {
    const leadHigh = translateEnergyForInstrument("lead", 90);
    const bassHigh = translateEnergyForInstrument("bass", 90);
    const padHigh = translateEnergyForInstrument("pad", 90);
    if (leadHigh.registerShiftSemitones !== 12 || bassHigh.articulation !== "punchy" || padHigh.extraVoices !== 2) {
      throw new Error("Tradução de energia por instrumento inesperada.");
    }
  });

  test("estimateTrackEnergy retorna valor entre 0 e 100", () => {
    const e = estimateTrackEnergy([
      { midi: 69, startBeat: 0, durationBeats: 0.5, velocity: 110 },
      { midi: 72, startBeat: 0.5, durationBeats: 0.5, velocity: 115 }
    ], 1);
    if (e < 0 || e > 100) throw new Error(`Energia fora do intervalo: ${e}`);
  });

  test("AdaptivePreferenceEngine aplica ajustes graduais e permite reset", () => {
    const engine = new AdaptivePreferenceEngine();
    engine.reset();
    engine.recordFeedback("too-dense", "lead");
    engine.recordFeedback("too-dense", "lead");
    const summary = engine.getSummary();
    if (summary.offsets.density >= 0) throw new Error("Feedback 'too-dense' deveria reduzir densidade.");
    engine.reset();
    if (engine.getSummary().totalFeedback !== 0) throw new Error("Reset não limpou o histórico.");
  });

  return results;
}
