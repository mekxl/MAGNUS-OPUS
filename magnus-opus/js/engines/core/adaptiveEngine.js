/**
 * MAGNUS OPUS — Adaptive Engine (MIC · Fase 5)
 * Aprende progressivamente com o feedback local do usuário (localStorage).
 * Utiliza ajustes graduais com teto de segurança (±25) para evitar alterações extremas.
 */

const STORAGE_KEY = "magnus_opus_adaptive_prefs_v1";
const MAX_OFFSET = 25;
const STEP_SIZE = 4;

export const FEEDBACK_TAGS = Object.freeze({
  like: "Gostei",
  dislike: "Não gostei",
  "too-repetitive": "Muito repetitiva",
  "too-random": "Muito aleatória",
  "low-movement": "Pouca movimentação",
  "too-dense": "Excesso de notas",
  "bad-rhythm": "Ritmo ruim",
  "bad-harmony": "Harmonia ruim",
  "good-identity": "Boa identidade",
  "good-energy": "Boa energia"
});

function createDefaultState() {
  return {
    totalFeedback: 0,
    offsets: {
      density: 0,
      movement: 0,
      repetition: 0,
      variation: 0,
      sustain: 0,
      tension: 0
    },
    history: []
  };
}

function clampOffset(val) {
  return Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, Math.round(val)));
}

export class AdaptivePreferenceEngine {
  constructor() {
    this.state = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return { ...createDefaultState(), ...parsed };
    } catch {
      return createDefaultState();
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignora erro de quota
    }
  }

  /**
   * Registra uma avaliação do usuário e ajusta os pesos de forma gradual.
   */
  recordFeedback(tag, instrumentId = "lead") {
    if (!FEEDBACK_TAGS[tag]) return this.getSummary();

    const o = this.state.offsets;
    if (tag === "too-repetitive") {
      o.repetition = clampOffset(o.repetition - STEP_SIZE);
      o.variation = clampOffset(o.variation + STEP_SIZE);
    } else if (tag === "too-random") {
      o.repetition = clampOffset(o.repetition + STEP_SIZE);
      o.variation = clampOffset(o.variation - STEP_SIZE);
    } else if (tag === "low-movement") {
      o.movement = clampOffset(o.movement + STEP_SIZE);
      o.sustain = clampOffset(o.sustain - 2);
    } else if (tag === "too-dense") {
      o.density = clampOffset(o.density - STEP_SIZE);
      o.sustain = clampOffset(o.sustain + 2);
    } else if (tag === "bad-harmony") {
      o.tension = clampOffset(o.tension - STEP_SIZE);
    } else if (tag === "good-identity") {
      o.repetition = clampOffset(o.repetition + 2);
    } else if (tag === "good-energy") {
      o.movement = clampOffset(o.movement + 2);
    }

    this.state.totalFeedback += 1;
    this.state.history.unshift({
      tag,
      label: FEEDBACK_TAGS[tag],
      instrumentId,
      timestamp: Date.now()
    });
    if (this.state.history.length > 50) {
      this.state.history = this.state.history.slice(0, 50);
    }

    this._save();
    return this.getSummary();
  }

  /**
   * Aplica os ajustes aprendidos de forma suave sobre um objeto de parâmetros.
   */
  applyToParams(params = {}) {
    const o = this.state.offsets;
    const confidence = Math.min(1, this.state.totalFeedback / 10);
    const next = { ...params };
    const clampParam = (v) => Math.max(0, Math.min(100, Math.round(v)));

    if (typeof next.density === "number") next.density = clampParam(next.density + o.density * confidence);
    if (typeof next.repetition === "number") next.repetition = clampParam(next.repetition + o.repetition * confidence);
    if (typeof next.motifRepetition === "number") next.motifRepetition = clampParam(next.motifRepetition + o.repetition * confidence);
    if (typeof next.variation === "number") next.variation = clampParam(next.variation + o.variation * confidence);
    if (typeof next.sustain === "number") next.sustain = clampParam(next.sustain + o.sustain * confidence);

    return next;
  }

  getSummary() {
    return {
      totalFeedback: this.state.totalFeedback,
      confidence: Math.round(Math.min(1, this.state.totalFeedback / 10) * 100),
      offsets: { ...this.state.offsets },
      recent: this.state.history.slice(0, 5)
    };
  }

  reset() {
    this.state = createDefaultState();
    this._save();
    return this.getSummary();
  }
}

export const adaptiveEngine = new AdaptivePreferenceEngine();
