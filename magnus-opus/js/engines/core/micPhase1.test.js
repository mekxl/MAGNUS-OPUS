import { MusicalContextEngine } from "./musicalContext.js";
import { classifyNoteHarmony, getNearestChordResolution, getContextualPitchCandidates } from "./harmonicIntel.js";
import { MusicalHistoryManager } from "./historyManager.js";

export function runMicPhase1Tests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true, detail: "OK" });
    } catch (err) {
      results.push({ name, passed: false, detail: err.message });
    }
  }

  test("MusicalContextEngine constrói progressão compartilhada e retorna acorde por beat", () => {
    const ctx = new MusicalContextEngine();
    ctx.updateConfig({ root: "F", scaleId: "minor", bars: 4, bpm: 128, seed: 42 });
    const c0 = ctx.getActiveChordAtBeat(0);
    const c8 = ctx.getActiveChordAtBeat(8);
    if (!c0 || !c8 || !Array.isArray(c0.midiNotes) || c0.midiNotes.length < 3) {
      throw new Error("Progressão compartilhada não retornou acordes válidos.");
    }
  });

  test("MusicalContextEngine rastreia registros ocupados pelas camadas registradas", () => {
    const ctx = new MusicalContextEngine();
    ctx.registerLayer("bass", {
      track: { notes: [{ midi: 36, startBeat: 0, durationBeats: 1, velocity: 100 }] }
    });
    const occ = ctx.getOccupiedRegisters("lead");
    if (occ.length !== 1 || occ[0].instrumentId !== "bass" || occ[0].minMidi !== 36) {
      throw new Error("Mapa de registros ocupados não refletiu o Bass.");
    }
  });

  test("HarmonicIntel classifica fundamental, terça, quinta e nota fora da escala", () => {
    const amChord = { midiNotes: [57, 60, 64] }; // A3, C4, E4
    const r = classifyNoteHarmony({ midi: 69, chord: amChord, root: "A", scaleId: "minor" });
    const t = classifyNoteHarmony({ midi: 72, chord: amChord, root: "A", scaleId: "minor" });
    const f = classifyNoteHarmony({ midi: 76, chord: amChord, root: "A", scaleId: "minor" });
    const out = classifyNoteHarmony({ midi: 70, chord: amChord, root: "A", scaleId: "minor" }); // Bb4

    if (r.role !== "root" || t.role !== "third" || f.role !== "fifth") {
      throw new Error(`Classificação inesperada: ${r.role}, ${t.role}, ${f.role}`);
    }
    if (out.inScale !== false || out.needsResolution !== true) {
      throw new Error("Nota fora da escala deveria exigir resolução.");
    }
  });

  test("HarmonicIntel sugere resolução mais próxima e gera candidatos ponderados", () => {
    const amChord = { midiNotes: [57, 60, 64] };
    const resolved = getNearestChordResolution(70, amChord); // Bb4 -> A4 (69)
    if (resolved !== 69) throw new Error(`Esperado 69 (A4), recebido ${resolved}`);

    const candidates = getContextualPitchCandidates({
      chord: amChord,
      root: "A",
      scaleId: "minor",
      minMidi: 60,
      maxMidi: 72,
      isStrongBeat: true,
      tensionLevel: 30
    });
    if (candidates.length === 0 || candidates[0].role !== "root") {
      throw new Error("Candidato mais forte em tempo forte deveria ser a fundamental.");
    }
  });

  test("MusicalHistoryManager preserva snapshots imutáveis com Undo e Redo", () => {
    const hist = new MusicalHistoryManager(5);
    const s1 = { notes: [{ midi: 60 }] };
    const s2 = { notes: [{ midi: 60 }, { midi: 64 }] };
    hist.push("lead", s1, "Geração 1");
    hist.push("lead", s2, "ACELERAR");

    // Muta s1 externamente para provar imutabilidade
    s1.notes.push({ midi: 99 });

    const undone = hist.undo("lead");
    if (!undone || undone.snapshot.notes.length !== 1) {
      throw new Error("Undo não restaurou o snapshot imutável original.");
    }
    const redone = hist.redo("lead");
    if (!redone || redone.snapshot.notes.length !== 2) {
      throw new Error("Redo não restaurou a segunda versão.");
    }
  });

  return results;
}
