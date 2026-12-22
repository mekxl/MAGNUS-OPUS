/**
 * MAGNUS OPUS — Motor de Teoria Musical: Intervalos e Formação de Acordes
 * Depende exclusivamente de ./notes.js e ./scales.js.
 */

import {
  MIDI_MIN,
  MIDI_MAX,
  getOctaveConvention,
  noteNameToPitchClass,
  pitchClassToNoteName,
  noteToMidi,
  midiToNote,
  isValidMidi
} from "./notes.js";
import { getScaleDefinition, getScalePitchClasses } from "./scales.js";

/**
 * Intervalos musicais em semitons.
 */
export const INTERVALS = Object.freeze({
  unison: Object.freeze({ id: "unison", name: "Uníssono", symbol: "1J", semitones: 0 }),
  minor2: Object.freeze({ id: "minor2", name: "Segunda menor", symbol: "2m", semitones: 1 }),
  major2: Object.freeze({ id: "major2", name: "Segunda maior", symbol: "2M", semitones: 2 }),
  minor3: Object.freeze({ id: "minor3", name: "Terça menor", symbol: "3m", semitones: 3 }),
  major3: Object.freeze({ id: "major3", name: "Terça maior", symbol: "3M", semitones: 4 }),
  perfect4: Object.freeze({ id: "perfect4", name: "Quarta justa", symbol: "4J", semitones: 5 }),
  tritone: Object.freeze({ id: "tritone", name: "Trítono", symbol: "4A/5d", semitones: 6 }),
  perfect5: Object.freeze({ id: "perfect5", name: "Quinta justa", symbol: "5J", semitones: 7 }),
  minor6: Object.freeze({ id: "minor6", name: "Sexta menor", symbol: "6m", semitones: 8 }),
  major6: Object.freeze({ id: "major6", name: "Sexta maior", symbol: "6M", semitones: 9 }),
  minor7: Object.freeze({ id: "minor7", name: "Sétima menor", symbol: "7m", semitones: 10 }),
  major7: Object.freeze({ id: "major7", name: "Sétima maior", symbol: "7M", semitones: 11 }),
  octave: Object.freeze({ id: "octave", name: "Oitava justa", symbol: "8J", semitones: 12 }),
  minor9: Object.freeze({ id: "minor9", name: "Nona menor", symbol: "9m", semitones: 13 }),
  major9: Object.freeze({ id: "major9", name: "Nona maior", symbol: "9M", semitones: 14 }),
  perfect11: Object.freeze({ id: "perfect11", name: "Décima primeira justa", symbol: "11J", semitones: 17 }),
  major13: Object.freeze({ id: "major13", name: "Décima terceira maior", symbol: "13M", semitones: 21 })
});

/**
 * Catálogo de acordes (obrigatórios + comuns em música eletrônica).
 */
export const CHORD_TYPES = Object.freeze({
  maj: Object.freeze({ id: "maj", name: "Maior", symbol: "", intervals: Object.freeze([0, 4, 7]) }),
  min: Object.freeze({ id: "min", name: "Menor", symbol: "m", intervals: Object.freeze([0, 3, 7]) }),
  dim: Object.freeze({ id: "dim", name: "Diminuto", symbol: "dim", intervals: Object.freeze([0, 3, 6]) }),
  aug: Object.freeze({ id: "aug", name: "Aumentado", symbol: "aug", intervals: Object.freeze([0, 4, 8]) }),
  sus2: Object.freeze({ id: "sus2", name: "Suspenso 2", symbol: "sus2", intervals: Object.freeze([0, 2, 7]) }),
  sus4: Object.freeze({ id: "sus4", name: "Suspenso 4", symbol: "sus4", intervals: Object.freeze([0, 5, 7]) }),
  maj7: Object.freeze({ id: "maj7", name: "Sétima Maior", symbol: "maj7", intervals: Object.freeze([0, 4, 7, 11]) }),
  min7: Object.freeze({ id: "min7", name: "Menor com Sétima", symbol: "m7", intervals: Object.freeze([0, 3, 7, 10]) }),
  dom7: Object.freeze({ id: "dom7", name: "Dominante 7", symbol: "7", intervals: Object.freeze([0, 4, 7, 10]) }),
  // Extras comuns em música eletrônica
  power: Object.freeze({ id: "power", name: "Power Chord (5)", symbol: "5", intervals: Object.freeze([0, 7]) }),
  add9: Object.freeze({ id: "add9", name: "Add9", symbol: "add9", intervals: Object.freeze([0, 4, 7, 14]) }),
  madd9: Object.freeze({ id: "madd9", name: "Menor Add9", symbol: "m(add9)", intervals: Object.freeze([0, 3, 7, 14]) }),
  maj9: Object.freeze({ id: "maj9", name: "Maj9", symbol: "maj9", intervals: Object.freeze([0, 4, 7, 11, 14]) }),
  min9: Object.freeze({ id: "min9", name: "Min9", symbol: "m9", intervals: Object.freeze([0, 3, 7, 10, 14]) }),
  dom9: Object.freeze({ id: "dom9", name: "Dominante 9", symbol: "9", intervals: Object.freeze([0, 4, 7, 10, 14]) }),
  min11: Object.freeze({ id: "min11", name: "Min11", symbol: "m11", intervals: Object.freeze([0, 3, 7, 10, 14, 17]) }),
  minMaj7: Object.freeze({ id: "minMaj7", name: "Menor com Sétima Maior", symbol: "m(maj7)", intervals: Object.freeze([0, 3, 7, 11]) }),
  halfDim7: Object.freeze({ id: "halfDim7", name: "Meio-Diminuto", symbol: "m7b5", intervals: Object.freeze([0, 3, 6, 10]) }),
  dim7: Object.freeze({ id: "dim7", name: "Diminuto com Sétima", symbol: "dim7", intervals: Object.freeze([0, 3, 6, 9]) }),
  six: Object.freeze({ id: "six", name: "Maior com Sexta", symbol: "6", intervals: Object.freeze([0, 4, 7, 9]) }),
  min6: Object.freeze({ id: "min6", name: "Menor com Sexta", symbol: "m6", intervals: Object.freeze([0, 3, 7, 9]) })
});

export const VOICING_TYPES = Object.freeze([
  "close",
  "open",
  "drop2",
  "drop3",
  "spread",
  "rootless"
]);

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII"];

/**
 * Retorna a definição de um intervalo pelo ID.
 */
export function getIntervalDefinition(intervalId) {
  const def = INTERVALS[intervalId];
  if (!def) {
    const valid = Object.keys(INTERVALS).join(", ");
    throw new RangeError(`Intervalo inválido: "${intervalId}". Use um de: ${valid}.`);
  }
  return def;
}

/**
 * Retorna a diferença em semitons entre duas notas (MIDI ou string).
 */
export function semitonesBetween(fromNote, toNote, { convention = null } = {}) {
  const start = typeof fromNote === "number" ? fromNote : noteToMidi(fromNote, { convention });
  const end = typeof toNote === "number" ? toNote : noteToMidi(toNote, { convention });
  return end - start;
}

/**
 * Transpõe um número MIDI por uma quantidade de semitons.
 */
export function transposeMidi(midi, semitones) {
  if (!isValidMidi(midi)) {
    throw new RangeError(`Número MIDI inválido: ${midi}.`);
  }
  const result = midi + semitones;
  if (!isValidMidi(result)) {
    throw new RangeError(`Transposição resultou em MIDI fora da faixa 0–127: ${result}.`);
  }
  return result;
}

/**
 * Transpõe uma nota em string por uma quantidade de semitons.
 */
export function transposeNote(noteString, semitones, { convention = null, preferFlats = false } = {}) {
  const midi = noteToMidi(noteString, { convention });
  return midiToNote(transposeMidi(midi, semitones), { convention, preferFlats });
}

/**
 * Retorna todas as definições de acordes disponíveis.
 */
export function getChordDefinitions() {
  return Object.values(CHORD_TYPES);
}

/**
 * Retorna a definição de um tipo de acorde pelo ID.
 */
export function getChordDefinition(chordTypeId) {
  const def = CHORD_TYPES[chordTypeId];
  if (!def) {
    const valid = Object.keys(CHORD_TYPES).join(", ");
    throw new RangeError(`Tipo de acorde inválido: "${chordTypeId}". Use um de: ${valid}.`);
  }
  return def;
}

/**
 * Aplica inversões em uma lista de notas MIDI.
 * inversion > 0 sobe a nota mais grave uma oitava; inversion < 0 desce a mais aguda.
 */
export function applyInversion(midiNotes, inversion = 0) {
  if (!Array.isArray(midiNotes) || midiNotes.length === 0) {
    throw new TypeError("midiNotes deve ser um array não vazio.");
  }

  const notes = [...midiNotes].sort((a, b) => a - b);
  const steps = Math.trunc(inversion);

  if (steps > 0) {
    for (let i = 0; i < steps; i++) {
      const lowest = notes.shift();
      notes.push(Math.min(MIDI_MAX, lowest + 12));
      notes.sort((a, b) => a - b);
    }
  } else if (steps < 0) {
    for (let i = 0; i < Math.abs(steps); i++) {
      const highest = notes.pop();
      notes.unshift(Math.max(MIDI_MIN, highest - 12));
      notes.sort((a, b) => a - b);
    }
  }

  return notes;
}

/**
 * Aplica distribuição de vozes (voicing) a um acorde em MIDI.
 */
export function applyVoicing(midiNotes, voicing = "close") {
  if (!Array.isArray(midiNotes) || midiNotes.length === 0) {
    throw new TypeError("midiNotes deve ser um array não vazio.");
  }
  if (!VOICING_TYPES.includes(voicing)) {
    throw new RangeError(
      `Voicing inválido: "${voicing}". Use um de: ${VOICING_TYPES.join(", ")}.`
    );
  }

  const notes = [...midiNotes].sort((a, b) => a - b);

  switch (voicing) {
    case "close":
      return notes;

    case "open":
      if (notes.length >= 3) {
        notes[1] = Math.min(MIDI_MAX, notes[1] + 12);
      }
      return notes.sort((a, b) => a - b);

    case "drop2":
      if (notes.length >= 3) {
        const idx = notes.length - 2;
        notes[idx] = Math.max(MIDI_MIN, notes[idx] - 12);
      }
      return notes.sort((a, b) => a - b);

    case "drop3":
      if (notes.length >= 4) {
        const idx = notes.length - 3;
        notes[idx] = Math.max(MIDI_MIN, notes[idx] - 12);
      }
      return notes.sort((a, b) => a - b);

    case "spread":
      return notes
        .map((midi, idx) => (idx % 2 === 1 ? Math.min(MIDI_MAX, midi + 12) : midi))
        .sort((a, b) => a - b);

    case "rootless":
      return notes.length > 1 ? notes.slice(1) : notes;

    default:
      return notes;
  }
}

/**
 * Desloca todas as notas do acorde em oitavas inteiras, mantendo dentro de 0–127.
 */
export function applyOctaveShift(midiNotes, shiftOctaves = 0) {
  const semitones = Math.trunc(shiftOctaves) * 12;
  return midiNotes.map((midi) =>
    Math.max(MIDI_MIN, Math.min(MIDI_MAX, midi + semitones))
  );
}

/**
 * Ajusta as notas para caberem dentro de uma região [minMidi, maxMidi] dobrando oitavas.
 */
export function constrainToRange(midiNotes, minMidi = 36, maxMidi = 84) {
  return midiNotes
    .map((n) => {
      let val = n;
      while (val < minMidi && val + 12 <= MIDI_MAX) val += 12;
      while (val > maxMidi && val - 12 >= MIDI_MIN) val -= 12;
      return Math.max(MIDI_MIN, Math.min(MIDI_MAX, val));
    })
    .sort((a, b) => a - b);
}

/**
 * Constrói um acorde a partir de uma nota fundamental e tipo de acorde.
 */
export function buildChord(
  root,
  chordTypeId = "maj",
  {
    octave = 4,
    inversion = 0,
    voicing = "close",
    octaveShift = 0,
    preferFlats = false,
    convention = null
  } = {}
) {
  const chordDef = getChordDefinition(chordTypeId);
  const activeConvention = convention || getOctaveConvention();
  const rootPitchClass = noteNameToPitchClass(root);
  const rootName = pitchClassToNoteName(rootPitchClass, { preferFlats });
  const rootMidi = noteToMidi(`${rootName}${octave}`, { convention: activeConvention });

  let midiNotes = chordDef.intervals
    .map((interval) => rootMidi + interval)
    .filter((midi) => midi >= MIDI_MIN && midi <= MIDI_MAX);

  midiNotes = applyInversion(midiNotes, inversion);
  midiNotes = applyVoicing(midiNotes, voicing);
  if (octaveShift !== 0) {
    midiNotes = applyOctaveShift(midiNotes, octaveShift);
  }

  const notes = midiNotes.map((midi) =>
    midiToNote(midi, { convention: activeConvention, preferFlats })
  );

  return {
    root: rootName,
    type: chordDef.id,
    name: `${rootName} ${chordDef.name}`,
    symbol: `${rootName}${chordDef.symbol}`,
    intervals: [...chordDef.intervals],
    inversion,
    voicing,
    midiNotes,
    notes,
    convention: activeConvention
  };
}

/**
 * Identifica a qualidade (maior, menor, diminuto, aumentado, etc.) a partir dos intervalos.
 */
function detectQuality(intervals) {
  const key = intervals.join(",");
  const found = Object.values(CHORD_TYPES).find(
    (def) => def.intervals.join(",") === key
  );
  if (found) return found;
  return {
    id: "custom",
    name: "Personalizado",
    symbol: "",
    intervals
  };
}

/**
 * Constrói um acorde diatônico a partir de tonalidade, escala e grau (1..N).
 */
export function buildDiatonicChord(
  root,
  scaleId,
  degree = 1,
  {
    octave = 4,
    size = 3,
    inversion = 0,
    voicing = "close",
    octaveShift = 0,
    preferFlats = null,
    convention = null
  } = {}
) {
  const scale = getScaleDefinition(scaleId);
  const activeConvention = convention || getOctaveConvention();
  const useFlats = preferFlats !== null ? Boolean(preferFlats) : scale.preferFlats;
  const scaleLength = scale.intervals.length;

  if (!Number.isInteger(degree) || degree < 1) {
    throw new RangeError(`Grau inválido: ${degree}. Use inteiro >= 1.`);
  }
  if (!Number.isInteger(size) || size < 2) {
    throw new RangeError(`Tamanho do acorde inválido: ${size}. Use inteiro >= 2.`);
  }

  const rootPitchClass = noteNameToPitchClass(root);
  const baseMidi = noteToMidi(
    `${pitchClassToNoteName(rootPitchClass, { preferFlats: useFlats })}${octave}`,
    { convention: activeConvention }
  );

  // Empilha terças dentro da escala escolhida
  const rawMidiNotes = [];
  for (let i = 0; i < size; i++) {
    const scaleStep = degree - 1 + i * 2;
    const octaveWrap = Math.floor(scaleStep / scaleLength);
    const indexInScale = scaleStep % scaleLength;
    const midi = baseMidi + octaveWrap * 12 + scale.intervals[indexInScale];
    if (midi >= MIDI_MIN && midi <= MIDI_MAX) {
      rawMidiNotes.push(midi);
    }
  }

  const firstMidi = rawMidiNotes[0];
  const relativeIntervals = rawMidiNotes.map((m) => m - firstMidi);
  const quality = detectQuality(relativeIntervals);

  let midiNotes = applyInversion(rawMidiNotes, inversion);
  midiNotes = applyVoicing(midiNotes, voicing);
  if (octaveShift !== 0) {
    midiNotes = applyOctaveShift(midiNotes, octaveShift);
  }

  const chordRootName = pitchClassToNoteName(firstMidi % 12, { preferFlats: useFlats });
  const notes = midiNotes.map((m) =>
    midiToNote(m, { convention: activeConvention, preferFlats: useFlats })
  );

  const romanBase = ROMAN_NUMERALS[(degree - 1) % ROMAN_NUMERALS.length] || String(degree);
  const isMinorOrDim = relativeIntervals[1] === 3;
  const roman = isMinorOrDim ? romanBase.toLowerCase() : romanBase;

  return {
    degree,
    roman: quality.id === "dim" ? `${roman}°` : roman,
    root: chordRootName,
    type: quality.id,
    name: `${chordRootName} ${quality.name}`,
    symbol: `${chordRootName}${quality.symbol}`,
    scaleId: scale.id,
    scaleName: scale.name,
    intervals: relativeIntervals,
    inversion,
    voicing,
    midiNotes,
    notes,
    convention: activeConvention
  };
}

/**
 * Gera todo o campo harmônico de uma tonalidade e escala.
 */
export function getDiatonicChords(root, scaleId, options = {}) {
  const pitchClasses = getScalePitchClasses(root, scaleId);
  const chords = [];
  for (let degree = 1; degree <= pitchClasses.length; degree++) {
    chords.push(buildDiatonicChord(root, scaleId, degree, options));
  }
  return chords;
}
