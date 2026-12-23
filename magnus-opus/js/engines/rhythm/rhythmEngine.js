/**
 * MAGNUS OPUS — Motor Rítmico Compartilhado (Sessão 7.1)
 * Utilizado pelos geradores de bateria e reutilizável pelos geradores melódicos.
 * Garante precisão temporal compatível com o motor MIDI (480 PPQ).
 */

export const SUBDIVISIONS = Object.freeze({
  "1/4": { id: "1/4", name: "Semínima", beats: 1 },
  "1/8": { id: "1/8", name: "Colcheia", beats: 0.5 },
  "1/16": { id: "1/16", name: "Semicolcheia", beats: 0.25 },
  "1/8T": { id: "1/8T", name: "Tercina de Colcheia (Quiáltera)", beats: 1 / 3 },
  "1/16T": { id: "1/16T", name: "Tercina de Semicolcheia (Quiáltera)", beats: 1 / 6 }
});

export const DRUM_GENRES = Object.freeze({
  "dark-techno": { id: "dark-techno", name: "Dark Techno" },
  "industrial-techno": { id: "industrial-techno", name: "Industrial Techno" },
  "melodic-techno": { id: "melodic-techno", name: "Melodic Techno" },
  trance: { id: "trance", name: "Trance" },
  psytrance: { id: "psytrance", name: "Psytrance" },
  "progressive-house": { id: "progressive-house", name: "Progressive House" },
  "tech-house": { id: "tech-house", name: "Tech House" },
  "hard-techno": { id: "hard-techno", name: "Hard Techno" },
  "deep-house": { id: "deep-house", name: "Deep House" }
});

/**
 * Converte string de compasso (ex.: "4/4", "3/4", "6/8") em beats por compasso.
 */
export function getBeatsPerBar(timeSignature = "4/4") {
  const [numStr, denStr] = String(timeSignature).split("/");
  const num = Math.max(1, Number(numStr) || 4);
  const den = Math.max(1, Number(denStr) || 4);
  // Em 4/4 => 4 beats; em 3/4 => 3 beats; em 6/8 => 3 beats (em semínimas)
  return num * (4 / den);
}

/**
 * Calcula a quantidade de steps por compasso para uma subdivisão.
 */
export function getStepsPerBar(timeSignature = "4/4", subdivision = "1/16") {
  const sub = SUBDIVISIONS[subdivision] || SUBDIVISIONS["1/16"];
  const beatsPerBar = getBeatsPerBar(timeSignature);
  return Math.max(1, Math.round(beatsPerBar / sub.beats));
}

/**
 * Aplica swing em um step ímpar sem ultrapassar os limites do compasso.
 */
export function applySwing(beatPosition, stepIndex, subdivision = "1/16", swingPercent = 0) {
  const sub = SUBDIVISIONS[subdivision] || SUBDIVISIONS["1/16"];
  const safeSwing = Math.max(0, Math.min(100, Number(swingPercent) || 0));
  if (stepIndex % 2 === 0 || safeSwing === 0) return beatPosition;
  const maxOffset = sub.beats * 0.32;
  const offset = (safeSwing / 100) * maxOffset;
  return Number((beatPosition + offset).toFixed(4));
}

/**
 * Converte um step em posição temporal exata em beats (compatível com MIDI PPQ 480).
 */
export function stepToBeat({ barIndex = 0, stepIndex = 0, timeSignature = "4/4", subdivision = "1/16", swing = 0 }) {
  const sub = SUBDIVISIONS[subdivision] || SUBDIVISIONS["1/16"];
  const beatsPerBar = getBeatsPerBar(timeSignature);
  const rawBeat = barIndex * beatsPerBar + stepIndex * sub.beats;
  return applySwing(Number(rawBeat.toFixed(4)), stepIndex, subdivision, swing);
}

/**
 * Gerador pseudoaleatório determinístico para reprodutibilidade via seed.
 */
export function createRhythmRng(seed) {
  let s = (Number(seed) >>> 0) || (Date.now() >>> 0);
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Constrói uma sequência rítmica a partir de um template de pesos (0..1),
 * aplicando densidade, repetição, variação, acentuações, groove e swing.
 */
export function buildRhythmEvents({
  weights = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  bars = 4,
  timeSignature = "4/4",
  subdivision = "1/16",
  density = 60,
  repetition = 70,
  variation = 25,
  groove = 20,
  intensity = 100,
  swing = 0,
  seed = null
}) {
  const rng = createRhythmRng(seed);
  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const stepsPerBar = getStepsPerBar(timeSignature, subdivision);
  const sub = SUBDIVISIONS[subdivision] || SUBDIVISIONS["1/16"];
  const threshold = 1 - Math.max(0.05, Math.min(1, density / 100));

  // Padrão base do 1º compasso
  const baseActive = [];
  for (let s = 0; s < stepsPerBar; s++) {
    const w = weights[s % weights.length] ?? 0;
    const isStrong = s % 4 === 0;
    const active = w >= 0.95 ? true : w > 0 && w + (rng() - 0.5) * 0.25 >= threshold;
    baseActive.push({ active, weight: w, isStrong });
  }

  const events = [];
  for (let bar = 0; bar < safeBars; bar++) {
    const keepBase = bar === 0 || rng() < repetition / 100;
    for (let s = 0; s < stepsPerBar; s++) {
      let active = baseActive[s].active;
      const w = baseActive[s].weight;

      if (!keepBase && rng() < variation / 100) {
        if (w > 0.2 && w < 0.9) active = !active;
        else if (w === 0 && rng() < (variation / 100) * 0.35) active = true;
      }

      if (!active) continue;

      const startBeat = stepToBeat({ barIndex: bar, stepIndex: s, timeSignature, subdivision, swing });
      const grooveBoost = s % 4 === 2 ? (groove / 100) * 10 : 0;
      const accent = baseActive[s].isStrong ? 8 : -6;
      const velocity = Math.max(35, Math.min(127, Math.round(intensity + accent + grooveBoost + (rng() - 0.5) * 12)));

      events.push({
        bar,
        step: s,
        startBeat,
        durationBeats: Math.max(0.08, Number((sub.beats * 0.72).toFixed(3))),
        velocity
      });
    }
  }

  return events;
}
