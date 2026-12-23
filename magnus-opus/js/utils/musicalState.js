/**
 * MAGNUS OPUS — Sistema de Configurações Musicais Globais
 * Estado compartilhado em JavaScript puro (sem frameworks).
 *
 * Integra os módulos de teoria musical:
 * - js/engines/theory/notes.js
 * - js/engines/theory/scales.js
 * - js/engines/theory/chords.js
 * - js/engines/theory/progressions.js
 *
 * Permite que qualquer um dos 9 geradores leia as configurações globais
 * ou aplique configurações específicas (overrides) sem alterar o estado global.
 */

import {
  getOctaveConvention,
  setOctaveConvention,
  normalizeNoteName
} from "../engines/theory/notes.js";
import { SCALES, buildScale } from "../engines/theory/scales.js";
import { getDiatonicChords } from "../engines/theory/chords.js";
import { generateProgression } from "../engines/theory/progressions.js";

/**
 * Compassos (time signatures) suportados.
 */
export const TIME_SIGNATURES = Object.freeze([
  "4/4",
  "3/4",
  "6/8",
  "5/4",
  "7/8"
]);

/**
 * Valores padrão das configurações musicais globais.
 */
export const DEFAULT_GLOBAL_CONFIG = Object.freeze({
  bpm: 128,
  root: "A",
  scale: "minor",
  timeSignature: "4/4",
  bars: 4,
  octave: 3,
  complexity: 45,
  seed: 0, // 0 = aleatório a cada geração; > 0 = seed fixa
  convention: "scientific"
});

/**
 * Valida e sanitiza um objeto parcial de configurações musicais.
 *
 * @param {object} partial - Campos a validar.
 * @param {object} [base=DEFAULT_GLOBAL_CONFIG] - Estado base para mesclagem.
 * @returns {object} Novo objeto de configuração validado e imutável (raso).
 */
export function normalizeConfig(partial = {}, base = DEFAULT_GLOBAL_CONFIG) {
  const merged = { ...base, ...partial };

  const bpm = Math.max(40, Math.min(260, Math.round(Number(merged.bpm) || DEFAULT_GLOBAL_CONFIG.bpm)));
  const root = normalizeNoteName(String(merged.root || DEFAULT_GLOBAL_CONFIG.root));
  const scale = SCALES[merged.scale] ? merged.scale : DEFAULT_GLOBAL_CONFIG.scale;
  const timeSignature = TIME_SIGNATURES.includes(merged.timeSignature)
    ? merged.timeSignature
    : DEFAULT_GLOBAL_CONFIG.timeSignature;
  const bars = Math.max(1, Math.min(32, Math.trunc(Number(merged.bars) || DEFAULT_GLOBAL_CONFIG.bars)));
  const octave = Math.max(0, Math.min(7, Math.trunc(Number(merged.octave) || DEFAULT_GLOBAL_CONFIG.octave)));
  const complexity = Math.max(0, Math.min(100, Math.round(Number(merged.complexity) ?? DEFAULT_GLOBAL_CONFIG.complexity)));
  const seed = Math.max(0, Math.trunc(Number(merged.seed) || 0));
  const convention = merged.convention || getOctaveConvention();

  return {
    bpm,
    root,
    scale,
    timeSignature,
    bars,
    octave,
    complexity,
    seed,
    convention
  };
}

/**
 * Quebra uma string de compasso (ex.: "4/4") em numerador e denominador.
 *
 * @param {string} timeSignature
 * @returns {{ numerator: number, denominator: number, beatsPerBar: number }}
 */
export function parseTimeSignature(timeSignature = "4/4") {
  const [numStr, denStr] = String(timeSignature).split("/");
  const numerator = Number(numStr) || 4;
  const denominator = Number(denStr) || 4;
  return {
    numerator,
    denominator,
    beatsPerBar: numerator
  };
}

/**
 * Cria uma instância isolada de gerenciador de estado musical.
 * Útil para testes automatizados ou uso como singleton global (`musicalState`).
 *
 * @param {object} [initialOverrides={}]
 */
export function createMusicalState(initialOverrides = {}) {
  let globalConfig = normalizeConfig(initialOverrides, DEFAULT_GLOBAL_CONFIG);
  const generatorOverrides = new Map();
  const listeners = new Set();

  function notify(changeInfo) {
    const snapshot = getGlobalConfig();
    listeners.forEach((fn) => fn(snapshot, changeInfo));
  }

  /**
   * Retorna uma cópia imutável das configurações globais atuais.
   */
  function getGlobalConfig() {
    return Object.freeze({ ...globalConfig });
  }

  /**
   * Atualiza uma ou mais configurações globais e notifica todos os ouvintes.
   *
   * @param {object} partialUpdate - Ex.: { root: "C#", bpm: 135 }
   * @returns {object} Novo estado global.
   */
  function updateGlobalConfig(partialUpdate = {}) {
    const prev = globalConfig;
    globalConfig = normalizeConfig(partialUpdate, globalConfig);

    if (globalConfig.convention !== prev.convention) {
      setOctaveConvention(globalConfig.convention);
    }

    notify({ type: "global", keys: Object.keys(partialUpdate), prev });
    return getGlobalConfig();
  }

  /**
   * Restaura as configurações globais para os valores padrão.
   */
  function resetGlobalConfig() {
    const prev = globalConfig;
    globalConfig = { ...DEFAULT_GLOBAL_CONFIG };
    setOctaveConvention(globalConfig.convention);
    notify({ type: "reset", keys: Object.keys(globalConfig), prev });
    return getGlobalConfig();
  }

  /**
   * Define overrides específicos para um gerador sem modificar o estado global.
   *
   * @param {string} generatorId - Ex.: "bass", "lead", "pad".
   * @param {object} overrides - Apenas os campos que o gerador deseja sobrescrever.
   * @returns {object} Configuração efetiva resolvida para esse gerador.
   */
  function setGeneratorOverride(generatorId, overrides = {}) {
    if (!generatorId || typeof generatorId !== "string") {
      throw new TypeError("generatorId deve ser uma string não vazia.");
    }
    const existing = generatorOverrides.get(generatorId) || {};
    generatorOverrides.set(generatorId, { ...existing, ...overrides });
    notify({ type: "override", generatorId, keys: Object.keys(overrides) });
    return getEffectiveConfig(generatorId);
  }

  /**
   * Remove os overrides de um gerador, voltando a herdar 100% do estado global.
   *
   * @param {string} generatorId
   */
  function clearGeneratorOverride(generatorId) {
    generatorOverrides.delete(generatorId);
    notify({ type: "clear-override", generatorId, keys: [] });
  }

  /**
   * Retorna apenas os overrides cadastrados para um gerador.
   *
   * @param {string} generatorId
   * @returns {object}
   */
  function getGeneratorOverride(generatorId) {
    return Object.freeze({ ...(generatorOverrides.get(generatorId) || {}) });
  }

  /**
   * Resolve a configuração efetiva de um gerador:
   * globalConfig + overrides salvos do gerador + overrides pontuais desta chamada.
   *
   * @param {string|null} [generatorId=null]
   * @param {object} [localOverrides={}]
   * @returns {object}
   */
  function getEffectiveConfig(generatorId = null, localOverrides = {}) {
    const savedOverride = generatorId ? generatorOverrides.get(generatorId) || {} : {};
    const merged = normalizeConfig(
      { ...savedOverride, ...localOverrides },
      globalConfig
    );
    return Object.freeze({
      ...merged,
      generatorId,
      hasOverride: Object.keys(savedOverride).length > 0 || Object.keys(localOverrides).length > 0
    });
  }

  /**
   * Constrói a escala ativa com base no estado global (ou override de gerador).
   */
  function getActiveScale(generatorId = null, localOverrides = {}) {
    const cfg = getEffectiveConfig(generatorId, localOverrides);
    return buildScale(cfg.root, cfg.scale, {
      octave: cfg.octave,
      octaves: 1,
      convention: cfg.convention
    });
  }

  /**
   * Retorna o campo harmônico diatônico ativo com base no estado global (ou override).
   */
  function getActiveDiatonicChords(generatorId = null, localOverrides = {}) {
    const cfg = getEffectiveConfig(generatorId, localOverrides);
    return getDiatonicChords(cfg.root, cfg.scale, {
      octave: cfg.octave,
      size: cfg.complexity >= 60 ? 4 : 3,
      convention: cfg.convention
    });
  }

  /**
   * Gera uma progressão harmônica usando as configurações globais (ou override).
   */
  function getActiveProgression(generatorId = null, localOverrides = {}) {
    const cfg = getEffectiveConfig(generatorId, localOverrides);
    return generateProgression({
      root: cfg.root,
      scaleId: cfg.scale,
      chordCount: localOverrides.chordCount || 4,
      bars: cfg.bars,
      complexity: cfg.complexity,
      style: localOverrides.style || "conventional",
      variation: localOverrides.variation ?? 40,
      octave: cfg.octave,
      convention: cfg.convention,
      seed: cfg.seed > 0 ? cfg.seed : null
    });
  }

  /**
   * Inscreve uma função ouvinte para ser chamada sempre que o estado mudar.
   *
   * @param {Function} callback - Recebe (globalConfig, changeInfo).
   * @returns {Function} Função de cancelamento (unsubscribe).
   */
  function subscribe(callback) {
    if (typeof callback !== "function") {
      throw new TypeError("callback deve ser uma função.");
    }
    listeners.add(callback);
    return () => listeners.delete(callback);
  }

  return {
    getGlobalConfig,
    updateGlobalConfig,
    resetGlobalConfig,
    setGeneratorOverride,
    clearGeneratorOverride,
    getGeneratorOverride,
    getEffectiveConfig,
    getActiveScale,
    getActiveDiatonicChords,
    getActiveProgression,
    subscribe
  };
}

/**
 * Instância global compartilhada por todo o MAGNUS OPUS.
 */
export const musicalState = createMusicalState();
