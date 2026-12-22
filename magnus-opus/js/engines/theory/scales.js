/**
 * MAGNUS OPUS — Motor de Teoria Musical: Tonalidades e Escalas
 * Fonte única de verdade para escalas reutilizáveis por todos os geradores.
 * Depende exclusivamente de ./notes.js.
 */

import {
  MIDI_MIN,
  MIDI_MAX,
  getOctaveConvention,
  noteNameToPitchClass,
  pitchClassToNoteName,
  noteToMidi,
  midiToNote
} from "./notes.js";

/**
 * Definições oficiais das 12 escalas com seus intervalos em semitons a partir da tônica (0).
 */
export const SCALES = Object.freeze({
  major: Object.freeze({
    id: "major",
    name: "Maior",
    intervals: Object.freeze([0, 2, 4, 5, 7, 9, 11]),
    preferFlats: false
  }),
  minor: Object.freeze({
    id: "minor",
    name: "Menor Natural",
    intervals: Object.freeze([0, 2, 3, 5, 7, 8, 10]),
    preferFlats: true
  }),
  "harmonic-minor": Object.freeze({
    id: "harmonic-minor",
    name: "Menor Harmônica",
    intervals: Object.freeze([0, 2, 3, 5, 7, 8, 11]),
    preferFlats: true
  }),
  "melodic-minor": Object.freeze({
    id: "melodic-minor",
    name: "Menor Melódica",
    intervals: Object.freeze([0, 2, 3, 5, 7, 9, 11]),
    preferFlats: true
  }),
  dorian: Object.freeze({
    id: "dorian",
    name: "Dórico",
    intervals: Object.freeze([0, 2, 3, 5, 7, 9, 10]),
    preferFlats: true
  }),
  phrygian: Object.freeze({
    id: "phrygian",
    name: "Frígio",
    intervals: Object.freeze([0, 1, 3, 5, 7, 8, 10]),
    preferFlats: true
  }),
  lydian: Object.freeze({
    id: "lydian",
    name: "Lídio",
    intervals: Object.freeze([0, 2, 4, 6, 7, 9, 11]),
    preferFlats: false
  }),
  mixolydian: Object.freeze({
    id: "mixolydian",
    name: "Mixolídio",
    intervals: Object.freeze([0, 2, 4, 5, 7, 9, 10]),
    preferFlats: false
  }),
  locrian: Object.freeze({
    id: "locrian",
    name: "Lócrio",
    intervals: Object.freeze([0, 1, 3, 5, 6, 8, 10]),
    preferFlats: true
  }),
  "pentatonic-major": Object.freeze({
    id: "pentatonic-major",
    name: "Pentatônica Maior",
    intervals: Object.freeze([0, 2, 4, 7, 9]),
    preferFlats: false
  }),
  "pentatonic-minor": Object.freeze({
    id: "pentatonic-minor",
    name: "Pentatônica Menor",
    intervals: Object.freeze([0, 3, 5, 7, 10]),
    preferFlats: true
  }),
  chromatic: Object.freeze({
    id: "chromatic",
    name: "Cromática",
    intervals: Object.freeze([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
    preferFlats: false
  })
});

/**
 * Retorna todas as definições de escalas disponíveis.
 */
export function getScaleDefinitions() {
  return Object.values(SCALES);
}

/**
 * Retorna a definição de uma escala pelo ID.
 */
export function getScaleDefinition(scaleId) {
  const def = SCALES[scaleId];
  if (!def) {
    const valid = Object.keys(SCALES).join(", ");
    throw new RangeError(
      `Escala inválida: "${scaleId}". Use uma de: ${valid}.`
    );
  }
  return def;
}

/**
 * Retorna os índices cromáticos (0–11) pertencentes a uma tonalidade e escala.
 */
export function getScalePitchClasses(root, scaleId) {
  const rootPitchClass = noteNameToPitchClass(root);
  const scale = getScaleDefinition(scaleId);
  return scale.intervals.map((interval) => (rootPitchClass + interval) % 12);
}

/**
 * Constrói uma escala completa para qualquer nota fundamental.
 *
 * @param {string} root - Nota fundamental sem oitava (ex.: "C", "A", "F#", "Bb").
 * @param {string} scaleId - ID da escala (ex.: "minor", "phrygian", "pentatonic-minor").
 * @param {object} [options]
 * @param {number} [options.octave=4] - Oitava inicial da escala.
 * @param {number} [options.octaves=1] - Quantidade de oitavas a gerar.
 * @param {boolean} [options.includeTopOctave=false] - Se true, inclui a tônica final uma oitava acima.
 * @param {boolean|null} [options.preferFlats=null] - Se null, usa a preferência padrão da escala.
 * @param {string|null} [options.convention=null] - Convenção de oitava (ex.: "scientific", "flstudio").
 */
export function buildScale(
  root,
  scaleId,
  {
    octave = 4,
    octaves = 1,
    includeTopOctave = false,
    preferFlats = null,
    convention = null
  } = {}
) {
  const scale = getScaleDefinition(scaleId);
  const rootPitchClass = noteNameToPitchClass(root);
  const activeConvention = convention || getOctaveConvention();
  const useFlats =
    preferFlats !== null ? Boolean(preferFlats) : scale.preferFlats;

  if (!Number.isInteger(octaves) || octaves < 1) {
    throw new RangeError(`Quantidade de oitavas inválida: ${octaves}. Use inteiro >= 1.`);
  }

  const rootName = pitchClassToNoteName(rootPitchClass, { preferFlats: useFlats });
  const startMidi = noteToMidi(`${rootName}${octave}`, { convention: activeConvention });

  const pitchClasses = scale.intervals.map(
    (interval) => (rootPitchClass + interval) % 12
  );

  const noteNames = pitchClasses.map((pc) =>
    pitchClassToNoteName(pc, { preferFlats: useFlats })
  );

  const midiNotes = [];
  const notes = [];

  for (let oct = 0; oct < octaves; oct++) {
    for (const interval of scale.intervals) {
      const midi = startMidi + oct * 12 + interval;
      if (midi >= MIDI_MIN && midi <= MIDI_MAX) {
        midiNotes.push(midi);
        notes.push(
          midiToNote(midi, { convention: activeConvention, preferFlats: useFlats })
        );
      }
    }
  }

  if (includeTopOctave) {
    const topMidi = startMidi + octaves * 12;
    if (topMidi >= MIDI_MIN && topMidi <= MIDI_MAX) {
      midiNotes.push(topMidi);
      notes.push(
        midiToNote(topMidi, { convention: activeConvention, preferFlats: useFlats })
      );
    }
  }

  return {
    root: rootName,
    scaleId: scale.id,
    scaleName: scale.name,
    intervals: [...scale.intervals],
    pitchClasses,
    noteNames,
    midiNotes,
    notes,
    octave,
    octaves,
    convention: activeConvention
  };
}

/**
 * Atalho: retorna apenas os nomes das notas com oitava (ex.: ["A3", "B3", "C4", ...]).
 */
export function getScaleNotes(root, scaleId, options = {}) {
  return buildScale(root, scaleId, options).notes;
}

/**
 * Atalho: retorna apenas os números MIDI da escala (ex.: [57, 59, 60, ...]).
 */
export function getScaleMidiNotes(root, scaleId, options = {}) {
  return buildScale(root, scaleId, options).midiNotes;
}

/**
 * Verifica se um número MIDI pertence à tonalidade e escala informadas.
 */
export function isMidiInScale(midi, root, scaleId) {
  if (!Number.isInteger(midi) || midi < MIDI_MIN || midi > MIDI_MAX) {
    return false;
  }
  const allowedPitchClasses = getScalePitchClasses(root, scaleId);
  return allowedPitchClasses.includes(midi % 12);
}

/**
 * Encaixa um número MIDI na nota válida mais próxima dentro da escala.
 * @param {"nearest"|"up"|"down"} [direction="nearest"]
 */
export function quantizeMidiToScale(
  midi,
  root,
  scaleId,
  direction = "nearest"
) {
  const clamped = Math.max(MIDI_MIN, Math.min(MIDI_MAX, Math.round(Number(midi))));
  if (isMidiInScale(clamped, root, scaleId)) {
    return clamped;
  }

  for (let offset = 1; offset <= 11; offset++) {
    const down = clamped - offset;
    const up = clamped + offset;
    const downValid = down >= MIDI_MIN && isMidiInScale(down, root, scaleId);
    const upValid = up <= MIDI_MAX && isMidiInScale(up, root, scaleId);

    if (direction === "down" && downValid) return down;
    if (direction === "up" && upValid) return up;
    if (direction === "nearest") {
      if (downValid && upValid) return down;
      if (downValid) return down;
      if (upValid) return up;
    }
  }

  return clamped;
}
