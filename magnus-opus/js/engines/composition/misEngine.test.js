import { evaluateMIS, classifyMIS } from "./misEngine.js";
import { generateBass } from "../../generators/bassGenerator.js";
import { generateLead } from "../../generators/leadGenerator.js";

export function runMISTests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true, detail: "OK" });
    } catch (err) {
      results.push({ name, passed: false, detail: err.message });
    }
  }

  test("Classificação MIS e aviso abaixo de 70 funcionam exatamente", () => {
    if (classifyMIS(92).label !== "Excelente") throw new Error("92 deveria ser Excelente");
    if (classifyMIS(84).label !== "Muito boa") throw new Error("84 deveria ser Muito boa");
    if (classifyMIS(75).label !== "Usável") throw new Error("75 deveria ser Usável");
    const bad = classifyMIS(62);
    if (bad.label !== "Problemática" || !bad.warning?.includes("Melodia provavelmente merda.")) {
      throw new Error("62 deveria exibir o aviso obrigatório.");
    }
    const awful = classifyMIS(35);
    if (awful.label !== "Muito ruim" || !awful.severe) {
      throw new Error("35 deveria marcar falha grave.");
    }
  });

  test("Detecta melodia propositalmente ruim (notas fora da escala + curtas + sem pausa)", () => {
    const trashNotes = [];
    for (let i = 0; i < 64; i++) {
      // Alterna saltos cromáticos fora da escala A menor em semicolcheias
      trashNotes.push({ midi: i % 2 === 0 ? 49 : 87, startBeat: i * 0.25, durationBeats: 0.2, velocity: 100 });
    }
    const mis = evaluateMIS({ instrument: "lead", notes: trashNotes, root: "A", scaleId: "minor", bars: 4, bpm: 128 });
    if (mis.score >= 70) {
      throw new Error(`Melodia ruim recebeu score alto demais: ${mis.score}`);
    }
  });

  test("Lead gerado pelo novo motor obtém MIS >= 70", () => {
    const lead = generateLead({ root: "A", scaleId: "minor", bars: 4, avgDuration: 65, rests: 35, seed: 303 });
    if (!lead.mis || lead.mis.score < 70) {
      throw new Error(`Lead coerente obteve MIS baixo: ${lead.mis?.score}`);
    }
  });

  test("Bass gerado pelo novo motor obtém MIS >= 70", () => {
    const bass = generateBass({ root: "A", scaleId: "minor", bars: 4, sustain: 65, fragmentation: 22, seed: 303 });
    if (!bass.mis || bass.mis.score < 70) {
      throw new Error(`Bass coerente obteve MIS baixo: ${bass.mis?.score}`);
    }
  });

  return results;
}
