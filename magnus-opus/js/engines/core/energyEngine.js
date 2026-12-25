/**
 * MAGNUS OPUS — Energy Engine (MIC · Fase 5)
 * Controla a evolução da energia ao longo da composição.
 * Energia ≠ Densidade: considera ataques, duração, velocity, registro,
 * síncope, tensão harmônica e atividade rítmica de forma distinta por instrumento.
 */

export const ENERGY_CURVES = Object.freeze({
  "progressive-build": {
    id: "progressive-build",
    name: "Construção Progressiva",
    points: [30, 45, 70, 92, 55] // início -> desenvolvimento -> crescimento -> clímax -> resolução
  },
  "drop-impact": {
    id: "drop-impact",
    name: "Impacto de Drop",
    points: [40, 60, 95, 90, 50]
  },
  wave: {
    id: "wave",
    name: "Ondulatória",
    points: [35, 75, 45, 85, 40]
  },
  "sustained-high": {
    id: "sustained-high",
    name: "Alta Sustentada",
    points: [75, 82, 88, 90, 78]
  },
  "dark-tension": {
    id: "dark-tension",
    name: "Tensão Sombria",
    points: [45, 55, 65, 80, 60]
  }
});

function clamp(v, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(v)));
}

/**
 * Interpola o valor de energia (0..100) para um compasso específico dentro da curva escolhida.
 */
export function getEnergyAtBar(curveId = "progressive-build", barIndex = 0, totalBars = 4) {
  const curve = ENERGY_CURVES[curveId] || ENERGY_CURVES["progressive-build"];
  const pts = curve.points;
  const safeBars = Math.max(1, Math.trunc(Number(totalBars) || 4));
  const t = safeBars === 1 ? 0.5 : Math.max(0, Math.min(1, barIndex / (safeBars - 1)));

  const scaled = t * (pts.length - 1);
  const idxLow = Math.floor(scaled);
  const idxHigh = Math.min(pts.length - 1, idxLow + 1);
  const frac = scaled - idxLow;

  return clamp(pts[idxLow] + (pts[idxHigh] - pts[idxLow]) * frac);
}

/**
 * Traduz um nível de energia (0..100) em decisões musicais específicas por instrumento.
 */
export function translateEnergyForInstrument(instrumentId, energy = 60) {
  const e = clamp(energy);
  const norm = e / 100;

  if (instrumentId === "lead") {
    return {
      energy: e,
      velocityScale: Number((0.78 + norm * 0.32).toFixed(2)),
      registerShiftSemitones: e >= 75 ? 12 : e >= 55 ? 0 : -12,
      movementBias: clamp(e * 0.85),
      densityBias: clamp(Math.round((norm - 0.5) * 20), -15, 20)
    };
  }

  if (instrumentId === "bass") {
    return {
      energy: e,
      velocityScale: Number((0.82 + norm * 0.28).toFixed(2)),
      articulation: e >= 70 ? "punchy" : e >= 40 ? "balanced" : "sustained",
      grooveBias: clamp(40 + e * 0.5),
      densityBias: clamp(Math.round((norm - 0.5) * 16), -12, 16)
    };
  }

  if (instrumentId === "pad") {
    return {
      energy: e,
      velocityScale: Number((0.7 + norm * 0.38).toFixed(2)),
      extraVoices: e >= 75 ? 2 : e >= 45 ? 1 : 0,
      registerShiftSemitones: e >= 80 ? 12 : 0
    };
  }

  return {
    energy: e,
    velocityScale: Number((0.8 + norm * 0.3).toFixed(2)),
    densityBias: clamp(Math.round((norm - 0.5) * 15), -10, 15)
  };
}

/**
 * Calcula uma estimativa de energia percebida (0..100) de uma lista de notas.
 */
export function estimateTrackEnergy(notes = [], bars = 4) {
  if (!Array.isArray(notes) || notes.length === 0) return 0;
  const totalBeats = Math.max(4, (Number(bars) || 4) * 4);
  const attackRate = Math.min(1, notes.length / (totalBeats * 2));
  const avgVel = notes.reduce((acc, n) => acc + (n.velocity || 96), 0) / notes.length / 127;
  const avgPitch = notes.reduce((acc, n) => acc + n.midi, 0) / notes.length;
  const pitchFactor = Math.max(0, Math.min(1, (avgPitch - 28) / 56));

  return clamp((attackRate * 0.4 + avgVel * 0.4 + pitchFactor * 0.2) * 100);
}
