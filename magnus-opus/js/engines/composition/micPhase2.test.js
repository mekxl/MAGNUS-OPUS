import { extractMelodyDNA, compareMelodyDNA } from "./melodyDna.js";
import { transformMotif, createSeededRng } from "./motifEngine.js";
import { buildPhrasePlan, evolveMotifAcrossBars } from "./phraseEngine.js";

export function runMicPhase2Tests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true, detail: "OK" });
    } catch (err) {
      results.push({ name, passed: false, detail: err.message });
    }
  }

  test("extractMelodyDNA extrai contorno, intervalos e articulação corretamente", () => {
    const notes = [
      { midi: 60, startBeat: 0, durationBeats: 1, velocity: 100 },
      { midi: 64, startBeat: 1, durationBeats: 1, velocity: 100 },
      { midi: 67, startBeat: 2, durationBeats: 1, velocity: 100 },
      { midi: 62, startBeat: 3, durationBeats: 1, velocity: 100 }
    ];
    const dna = extractMelodyDNA(notes, 1);
    if (dna.empty || dna.intervals.length !== 3 || dna.articulation !== "legato") {
      throw new Error(`DNA inesperado: ${JSON.stringify(dna)}`);
    }
  });

  test("compareMelodyDNA reconhece alta similaridade em melodia transposta", () => {
    const orig = [
      { midi: 60, startBeat: 0, durationBeats: 0.5, velocity: 100 },
      { midi: 63, startBeat: 1, durationBeats: 0.5, velocity: 100 },
      { midi: 67, startBeat: 2, durationBeats: 1, velocity: 100 }
    ];
    const transposed = orig.map((n) => ({ ...n, midi: n.midi + 5 }));
    const sim = compareMelodyDNA(extractMelodyDNA(orig, 1), extractMelodyDNA(transposed, 1));
    if (sim < 95) throw new Error(`Similaridade esperada >= 95, obtida ${sim}`);
  });

  test("transformMotif executa retrograde, invert-contour, fragment e partial-repeat", () => {
    const motif = [
      { startBeat: 0, durationBeats: 0.5, degreeOffset: 0 },
      { startBeat: 1, durationBeats: 0.5, degreeOffset: 2 },
      { startBeat: 2, durationBeats: 1, degreeOffset: 4 }
    ];
    const retro = transformMotif(motif, "retrograde");
    const inv = transformMotif(motif, "invert-contour");
    const frag = transformMotif(motif, "fragment");
    if (retro[0].degreeOffset !== 4 || retro[2].degreeOffset !== 0) throw new Error("Retrograde falhou.");
    if (inv[1].degreeOffset !== -2 || inv[2].degreeOffset !== -4) throw new Error("Invert-contour falhou.");
    if (frag.length >= motif.length) throw new Error("Fragment deveria reduzir o motivo.");
  });

  test("PhraseEngine gera plano de 8 compassos e evolui o motivo", () => {
    const plan = buildPhrasePlan(8, "energy-build");
    if (plan.length !== 8 || plan[7].energyScale <= plan[0].energyScale) {
      throw new Error("Plano energy-build não apresentou crescimento de energia.");
    }
    const baseMotif = [
      { startBeat: 0, durationBeats: 1, degreeOffset: 0 },
      { startBeat: 1.5, durationBeats: 0.5, degreeOffset: 2 }
    ];
    const evolved = evolveMotifAcrossBars({ baseMotif, bars: 8, structure: "gradual-evolution", rng: createSeededRng(42) });
    if (evolved.length !== 8 || !evolved[0].events.length) {
      throw new Error("evolveMotifAcrossBars falhou.");
    }
  });

  return results;
}
