import { createMusicalState, parseTimeSignature } from "./musicalState.js";

/**
 * Executa a bateria de testes do sistema de configurações musicais globais.
 */
export function runMusicalStateTests() {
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

  test("Inicializa com todos os campos globais obrigatórios", () => {
    const state = createMusicalState();
    const cfg = state.getGlobalConfig();
    assertEqual(cfg.bpm, 128);
    assertEqual(cfg.root, "A");
    assertEqual(cfg.scale, "minor");
    assertEqual(cfg.timeSignature, "4/4");
    assertEqual(cfg.bars, 4);
    assertEqual(cfg.octave, 3);
    assertEqual(cfg.complexity, 45);
    assertEqual(cfg.seed, 0);
  });

  test("parseTimeSignature lê compassos corretamente", () => {
    const ts = parseTimeSignature("6/8");
    assertEqual(ts.numerator, 6);
    assertEqual(ts.denominator, 8);
    assertEqual(ts.beatsPerBar, 6);
  });

  test("Atualizar tonalidade global reflete em getActiveScale e getActiveDiatonicChords", () => {
    const state = createMusicalState();
    state.updateGlobalConfig({ root: "C", scale: "major", octave: 4 });
    const scale = state.getActiveScale();
    const chords = state.getActiveDiatonicChords();
    assertEqual(scale.root, "C");
    assertEqual(scale.notes[0], "C4");
    assertEqual(chords[0].symbol, "C");
  });

  test("Override de gerador não modifica as configurações globais", () => {
    const state = createMusicalState();
    state.setGeneratorOverride("bass", { octave: 1, complexity: 20 });

    const globalCfg = state.getGlobalConfig();
    const bassCfg = state.getEffectiveConfig("bass");

    assertEqual(globalCfg.octave, 3, "Global não pode ser alterado.");
    assertEqual(globalCfg.complexity, 45, "Global não pode ser alterado.");
    assertEqual(bassCfg.octave, 1, "Bass deve usar override.");
    assertEqual(bassCfg.complexity, 20, "Bass deve usar override.");
    assertEqual(bassCfg.hasOverride, true);
  });

  test("clearGeneratorOverride restaura herança do estado global", () => {
    const state = createMusicalState();
    state.setGeneratorOverride("lead", { root: "F#" });
    state.clearGeneratorOverride("lead");
    const leadCfg = state.getEffectiveConfig("lead");
    assertEqual(leadCfg.root, "A");
    assertEqual(leadCfg.hasOverride, false);
  });

  test("subscribe notifica alterações e permite cancelar inscrição", () => {
    const state = createMusicalState();
    let calls = 0;
    const unsubscribe = state.subscribe(() => {
      calls += 1;
    });
    state.updateGlobalConfig({ bpm: 135 });
    unsubscribe();
    state.updateGlobalConfig({ bpm: 140 });
    assertEqual(calls, 1);
  });

  test("getActiveProgression gera progressão reprodutível quando seed > 0", () => {
    const state = createMusicalState({ root: "D", scale: "minor", seed: 1234 });
    const p1 = state.getActiveProgression("chord-stab");
    const p2 = state.getActiveProgression("chord-stab");
    assertEqual(p1.symbolSequence, p2.symbolSequence);
  });

  test("resetGlobalConfig restaura valores padrão", () => {
    const state = createMusicalState({ bpm: 150, root: "G", bars: 8 });
    state.resetGlobalConfig();
    const cfg = state.getGlobalConfig();
    assertEqual(cfg.bpm, 128);
    assertEqual(cfg.root, "A");
    assertEqual(cfg.bars, 4);
  });

  return results;
}
