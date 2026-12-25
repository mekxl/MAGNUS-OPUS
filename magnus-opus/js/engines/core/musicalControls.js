/**
 * MAGNUS OPUS — Musical Controls Engine (MIC · Fase 3)
 * Mapeia 7 controles musicais de alto nível em parâmetros concretos,
 * com interpretações diferentes conforme a função de cada instrumento.
 *
 * Controles: density, movement, repetition, complexity, tension, space, energy.
 * (Energia ≠ Densidade.)
 */

export const MUSICAL_CONTROL_DEFS = Object.freeze({
  density: { id: "density", name: "Densidade", tip: "Quantidade de eventos musicais." },
  movement: { id: "movement", name: "Movimentação", tip: "Variação de altura, ritmo e atividade." },
  repetition: { id: "repetition", name: "Repetição", tip: "Preservação e recorrência dos motivos." },
  complexity: { id: "complexity", name: "Complexidade", tip: "Complexidade rítmica, intervalar e estrutural." },
  tension: { id: "tension", name: "Tensão", tip: "Uso de suspensões, antecipações e notas de tensão." },
  space: { id: "space", name: "Espaço", tip: "Preservação de pausas e respiração musical." },
  energy: { id: "energy", name: "Energia", tip: "Intensidade musical (ataque, registro, groove — não só quantidade de notas)." }
});

function clamp(v, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(v)));
}

/**
 * Traduz controles musicais de alto nível para parâmetros de um gerador específico.
 */
export function mapMusicalControlsToParams(instrumentId, controls = {}) {
  const c = {
    density: clamp(controls.density ?? 55),
    movement: clamp(controls.movement ?? 50),
    repetition: clamp(controls.repetition ?? 70),
    complexity: clamp(controls.complexity ?? 45),
    tension: clamp(controls.tension ?? 40),
    space: clamp(controls.space ?? 35),
    energy: clamp(controls.energy ?? 60)
  };

  if (instrumentId === "bass") {
    return {
      density: clamp(c.density - c.space * 0.25),
      sustain: clamp(75 - c.energy * 0.25 + c.space * 0.2),
      fragmentation: clamp(c.movement * 0.45 + c.energy * 0.2 - c.space * 0.2),
      groove: clamp(40 + c.energy * 0.45),
      syncopation: clamp(c.complexity * 0.5 + c.tension * 0.35),
      repetition: c.repetition,
      variation: clamp(100 - c.repetition * 0.65 + c.movement * 0.2),
      octaveMove: clamp(c.movement * 0.5 + c.energy * 0.2),
      complexity: c.complexity
    };
  }

  if (instrumentId === "lead") {
    return {
      density: clamp(c.density - c.space * 0.3),
      avgDuration: clamp(80 - c.movement * 0.35 + c.space * 0.25),
      rests: clamp(c.space * 0.85 + 10),
      range: Math.max(8, Math.min(24, Math.round(8 + (c.movement / 100) * 10 + (c.energy / 100) * 6))),
      leaps: clamp(c.tension * 0.55 + c.movement * 0.35),
      motifRepetition: c.repetition,
      variation: clamp(100 - c.repetition * 0.6 + c.complexity * 0.25),
      complexity: c.complexity
    };
  }

  if (instrumentId === "pad") {
    // No Pad, complexidade significa riqueza harmônica/vozes, não quantidade de notas
    return {
      density: clamp(30 + c.complexity * 0.5 + c.energy * 0.2),
      chordDuration: clamp(70 + c.space * 0.25 - c.movement * 0.15),
      chordChanges: Math.max(1, Math.min(8, Math.round(1 + (c.movement / 100) * 5))),
      complexity: c.complexity
    };
  }

  if (instrumentId === "arp") {
    return {
      density: clamp(c.density + c.energy * 0.15 - c.space * 0.25),
      complexity: c.complexity,
      repetition: c.repetition,
      variation: clamp(100 - c.repetition * 0.6 + c.movement * 0.25),
      velocity: Math.max(60, Math.min(126, Math.round(70 + c.energy * 0.52)))
    };
  }

  if (instrumentId === "pluck") {
    return {
      density: clamp(c.density - c.space * 0.3),
      complexity: c.complexity,
      repetition: c.repetition,
      variation: clamp(c.movement * 0.6),
      velocity: Math.max(60, Math.min(126, Math.round(72 + c.energy * 0.5)))
    };
  }

  // Fallback genérico
  return {
    density: c.density,
    complexity: c.complexity,
    repetition: c.repetition,
    variation: clamp(100 - c.repetition * 0.5)
  };
}
