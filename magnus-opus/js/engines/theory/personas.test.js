import {
  getPersonaList,
  resolvePersonaProfile,
  applyPersonaToGeneratorParams,
  normalizePersonaWeights
} from "./personas.js";
import { getGenreList, blendGenres } from "./genres.js";
import { generateBass } from "../../generators/bassGenerator.js";
import { generateLead } from "../../generators/leadGenerator.js";
import { generatePad } from "../../generators/padGenerator.js";
import { generateArp } from "../../generators/arpGenerator.js";
import { generateKick } from "../../generators/drumsGenerator.js";
import { buildMidiBytes } from "../midi/midiExport.js";
import { createMidiDocument } from "../midi/noteData.js";

export function runPersonasTests() {
  const results = [];
  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true, detail: "OK" });
    } catch (err) {
      results.push({ name, passed: false, detail: err.message });
    }
  }

  test("Biblioteca de gêneros contém 14 gêneros e blendGenres normaliza", () => {
    const list = getGenreList();
    if (list.length < 14) throw new Error(`Esperado >= 14 gêneros, recebido ${list.length}`);
    const b = blendGenres([
      { id: "dark-techno", weight: 70 },
      { id: "electro", weight: 30 }
    ]);
    if (!b.blended) throw new Error("blendGenres não marcou blended=true");
  });

  test("Existem 5 personas musicais distintas", () => {
    if (getPersonaList().length !== 5) throw new Error("Esperado exatamente 5 personas.");
  });

  test("Normalização de combinação soma 100%", () => {
    const norm = normalizePersonaWeights({ "dark-architect": 7, "arcade-runner": 3 });
    const sum = Object.values(norm).reduce((a, b) => a + b, 0);
    if (sum !== 100) throw new Error(`Soma esperada 100, obtida ${sum}`);
  });

  test("Cada uma das 5 personas gera Bass, Lead, Pad, Arp e Kick válidos + MIDI", () => {
    const sigs = new Set();
    getPersonaList().forEach((p) => {
      const profile = resolvePersonaProfile({ weights: { [p.id]: 100 }, intensity: 100 });
      const bass = generateBass({ root: "A", scaleId: "minor", seed: 100, ...applyPersonaToGeneratorParams("bass", {}, profile) });
      const lead = generateLead({ root: "A", scaleId: "minor", seed: 100, ...applyPersonaToGeneratorParams("lead", {}, profile) });
      const pad = generatePad({ root: "A", scaleId: "minor", seed: 100, ...applyPersonaToGeneratorParams("pad", {}, profile) });
      const arp = generateArp({ root: "A", scaleId: "minor", seed: 100, ...applyPersonaToGeneratorParams("arp", {}, profile) });
      const kick = generateKick({ seed: 100, ...applyPersonaToGeneratorParams("drums", {}, profile) });

      const bytes = buildMidiBytes(createMidiDocument({ bpm: 128, tracks: [bass.track, lead.track, pad.track, arp.track, kick.track] }));
      if (bytes.length < 50) throw new Error(`MIDI inválido para ${p.name}`);
      sigs.add(`${bass.meta.algorithm}|${lead.meta.algorithm}|${pad.meta.atmosphere}|${arp.meta.direction}`);
    });
    if (sigs.size < 4) throw new Error("Personas produziram perfis muito parecidos.");
  });

  test("Combinação de 2 e 3 personas funciona corretamente", () => {
    const p2 = resolvePersonaProfile({ weights: { "dark-architect": 70, "arcade-runner": 30 }, intensity: 85 });
    const p3 = resolvePersonaProfile({ weights: { "arcade-runner": 40, "dark-architect": 30, "neon-dreamer": 30 }, intensity: 80 });
    if (!p2.label.includes("+") || !p3.label.includes("+")) {
      throw new Error("Label da mistura não exibiu múltiplas personas.");
    }
  });

  test("Intensidade 25% vs 100% altera os parâmetros reais", () => {
    const low = resolvePersonaProfile({ weights: { "nightmare-machine": 100 }, intensity: 25 });
    const high = resolvePersonaProfile({ weights: { "nightmare-machine": 100 }, intensity: 100 });
    if (low.params.dissonance === high.params.dissonance) {
      throw new Error("Intensidade não alterou os parâmetros.");
    }
  });

  return results;
}
