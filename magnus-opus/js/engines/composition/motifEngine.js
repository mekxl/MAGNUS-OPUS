/**
 * MAGNUS OPUS — Motor de Motivos Musicais (MIC · Fase 2)
 * Preserva todas as funções existentes e adiciona transformações musicais completas:
 * transposição, inversão intervalar, retrogradação, expansão/compressão rítmica,
 * fragmentação, repetição parcial, variação intervalar, deslocamento e antecipação.
 */

export const CONTOUR_TYPES = Object.freeze({
  arch: "Arco (Sobe e Desce)",
  ascending: "Ascendente",
  descending: "Descendente",
  wave: "Ondulatório",
  static: "Estático / Hipnótico"
});

export const DURATION_PALETTES = Object.freeze({
  sustained: [4, 2, 2, 1.5, 1],
  balanced: [2, 1.5, 1, 1, 0.75, 0.5],
  rhythmic: [1, 0.75, 0.5, 0.5, 0.25],
  fragmented: [0.5, 0.25, 0.5, 0.25, 0.75]
});

export function createSeededRng(seed) {
  let state = (Number(seed) >>> 0) || (Date.now() >>> 0);
  return function next() {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function resolveDurationPalette(sustain = 60, fragmentation = 25) {
  const score = sustain - fragmentation;
  if (score >= 45) return DURATION_PALETTES.sustained;
  if (score >= 0) return DURATION_PALETTES.balanced;
  if (score >= -35) return DURATION_PALETTES.rhythmic;
  return DURATION_PALETTES.fragmented;
}

export function evaluateContour(contourType, progress) {
  const t = Math.max(0, Math.min(1, progress));
  switch (contourType) {
    case "ascending":
      return t;
    case "descending":
      return 1 - t;
    case "wave":
      return 0.5 + 0.45 * Math.sin(t * Math.PI * 2);
    case "static":
      return 0.35;
    case "arch":
    default:
      return Math.sin(t * Math.PI);
  }
}

export function cloneMotif(motifEvents) {
  return motifEvents.map((e) => ({ ...e }));
}

/**
 * Transformações musicais reais sobre motivos.
 */
export function transformMotif(motifEvents, transformation, options = {}) {
  const {
    shiftDegrees = 0,
    variationAmount = 0.3,
    rng = Math.random,
    barBeats = 4
  } = options;

  const events = cloneMotif(motifEvents);
  if (events.length === 0) return events;

  switch (transformation) {
    case "literal":
      return events;

    case "transpose":
      return events.map((e) => ({
        ...e,
        degreeOffset: e.degreeOffset + shiftDegrees
      }));

    case "alter-end": {
      const last = events[events.length - 1];
      last.degreeOffset = shiftDegrees !== 0 ? shiftDegrees : last.degreeOffset + (rng() < 0.5 ? 1 : -1);
      last.durationBeats = Math.min(barBeats - last.startBeat, Math.max(0.25, last.durationBeats * 1.25));
      return events;
    }

    case "invert-contour": {
      const pivot = events[0].degreeOffset;
      return events.map((e) => ({
        ...e,
        degreeOffset: pivot - (e.degreeOffset - pivot)
      }));
    }

    case "retrograde": {
      const reversedDegrees = events.map((e) => e.degreeOffset).reverse();
      return events.map((e, idx) => ({
        ...e,
        degreeOffset: reversedDegrees[idx]
      }));
    }

    case "fragment": {
      const keep = Math.max(1, Math.ceil(events.length * 0.5));
      return events.slice(0, keep);
    }

    case "partial-repeat": {
      const head = events.slice(0, Math.max(1, Math.ceil(events.length / 2)));
      const tail = head.map((e) => ({
        ...e,
        startBeat: Number(Math.min(barBeats - 0.25, e.startBeat + 2).toFixed(3)),
        degreeOffset: e.degreeOffset + shiftDegrees
      }));
      return [...head, ...tail].filter((e) => e.startBeat < barBeats);
    }

    case "interval-variation":
      return events.map((e, idx) => {
        if (idx === 0 || rng() > variationAmount) return e;
        return { ...e, degreeOffset: e.degreeOffset + (rng() < 0.5 ? 1 : -1) };
      });

    case "rhythmic-shift":
      return events
        .map((e) => ({
          ...e,
          startBeat: Number(Math.max(0, Math.min(barBeats - 0.25, e.startBeat + 0.5)).toFixed(3))
        }))
        .filter((e) => e.startBeat < barBeats);

    case "anticipate":
      return events.map((e, idx) => {
        if (idx === 0 || e.startBeat < 0.5 || rng() > variationAmount + 0.2) return e;
        return { ...e, startBeat: Number((e.startBeat - 0.25).toFixed(3)) };
      });

    case "rhythmic-variation":
      return events.map((e, idx) => {
        if (idx === 0 || rng() > variationAmount) return e;
        const nudge = rng() < 0.5 ? -0.25 : 0.25;
        const nextStart = Math.max(0, Math.min(barBeats - 0.25, e.startBeat + nudge));
        return { ...e, startBeat: Number(nextStart.toFixed(3)) };
      });

    case "augment":
      return events
        .map((e) => ({
          ...e,
          startBeat: Number((e.startBeat * 1.5).toFixed(3)),
          durationBeats: Number((e.durationBeats * 1.5).toFixed(3))
        }))
        .filter((e) => e.startBeat < barBeats);

    case "diminish":
      return events.map((e) => ({
        ...e,
        startBeat: Number((e.startBeat * 0.5).toFixed(3)),
        durationBeats: Math.max(0.2, Number((e.durationBeats * 0.5).toFixed(3)))
      }));

    default:
      return events;
  }
}
