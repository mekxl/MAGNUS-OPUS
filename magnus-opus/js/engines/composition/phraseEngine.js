/**
 * MAGNUS OPUS — Phrase & Evolution Engine (MIC · Fase 2)
 * Planeja estruturas de frase e evolução temporal (4, 8 ou 16 compassos):
 * apresentação, repetição, desenvolvimento, clímax e resolução.
 */

import { transformMotif } from "./motifEngine.js";

export const EVOLUTION_STRUCTURES = Object.freeze({
  "gradual-evolution": { id: "gradual-evolution", name: "Evolução Gradual" },
  "hypnotic-loop": { id: "hypnotic-loop", name: "Repetição Hipnótica" },
  "melodic-development": { id: "melodic-development", name: "Desenvolvimento Melódico" },
  "energy-build": { id: "energy-build", name: "Construção de Energia" },
  "call-response": { id: "call-response", name: "Pergunta e Resposta" }
});

/**
 * Gera um plano de funções por compasso (ex.: 4, 8 ou 16 compassos).
 */
export function buildPhrasePlan(bars = 4, structure = "gradual-evolution") {
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const plan = [];

  for (let bar = 0; bar < safeBars; bar++) {
    const pos = bar / Math.max(1, safeBars - 1);
    const isLast = bar === safeBars - 1;
    const isMidClimax = safeBars >= 4 && bar === Math.floor(safeBars * 0.65);

    if (structure === "hypnotic-loop") {
      plan.push({
        bar,
        section: bar === 0 ? "presentation" : isLast ? "turnaround" : "repeat",
        transform: isLast ? "alter-end" : bar % 4 === 2 ? "rhythmic-variation" : "literal",
        energyScale: isLast ? 1.08 : 1.0,
        registerShift: 0
      });
      continue;
    }

    if (structure === "call-response") {
      const isResponse = bar % 2 === 1;
      plan.push({
        bar,
        section: isResponse ? (isLast ? "resolution" : "response") : "question",
        transform: isLast ? "alter-end" : isResponse ? "fragment" : bar === 0 ? "literal" : "transpose",
        energyScale: isResponse ? 0.9 : 1.05,
        registerShift: isResponse ? 0 : bar >= 4 ? 2 : 0
      });
      continue;
    }

    if (structure === "energy-build") {
      plan.push({
        bar,
        section: pos < 0.35 ? "presentation" : pos < 0.75 ? "build" : isLast ? "climax-turnaround" : "climax",
        transform: bar === 0 ? "literal" : isLast ? "anticipate" : pos > 0.5 ? "transpose" : "rhythmic-variation",
        energyScale: Number((0.8 + pos * 0.35).toFixed(2)),
        registerShift: pos > 0.65 ? 2 : 0
      });
      continue;
    }

    if (structure === "melodic-development") {
      const transforms = ["literal", "interval-variation", "transpose", "invert-contour", "partial-repeat", "alter-end"];
      plan.push({
        bar,
        section: bar === 0 ? "presentation" : isMidClimax ? "climax" : isLast ? "resolution" : "development",
        transform: bar === 0 ? "literal" : isLast ? "alter-end" : transforms[bar % transforms.length],
        energyScale: isMidClimax ? 1.15 : isLast ? 0.95 : 1.0,
        registerShift: isMidClimax ? 2 : 0
      });
      continue;
    }

    // gradual-evolution (padrão equilibrado)
    plan.push({
      bar,
      section: bar === 0 ? "presentation" : isLast ? "resolution" : bar < safeBars / 2 ? "repeat" : "development",
      transform: bar === 0 ? "literal" : isLast ? "alter-end" : bar % 4 === 1 ? "literal" : bar % 4 === 2 ? "transpose" : "rhythmic-variation",
      energyScale: isLast ? 1.05 : bar >= safeBars / 2 ? 1.08 : 1.0,
      registerShift: bar >= safeBars / 2 && !isLast ? 1 : 0
    });
  }

  return plan;
}

/**
 * Expande um motivo de 1 compasso ao longo de `bars` compassos seguindo o plano de frase.
 */
export function evolveMotifAcrossBars({
  baseMotif = [],
  bars = 4,
  structure = "gradual-evolution",
  variation = 35,
  rng = Math.random
}) {
  const plan = buildPhrasePlan(bars, structure);
  const developedBars = [];

  for (const step of plan) {
    const transformed = transformMotif(baseMotif, step.transform, {
      shiftDegrees: step.registerShift,
      variationAmount: Math.max(0.1, Math.min(0.9, variation / 100)),
      rng,
      barBeats: 4
    });

    developedBars.push({
      ...step,
      events: transformed
    });
  }

  return developedBars;
}
