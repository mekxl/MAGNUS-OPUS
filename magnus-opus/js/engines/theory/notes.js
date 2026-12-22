/**
 * MAGNUS OPUS — Motor de Teoria Musical: Sistema de Notas Musicais
 * Responsável por:
 * - Reconhecer as 12 notas musicais (notação internacional, # e b)
 * - Padronizar convenções de oitava entre softwares (C4, C3, C5 = MIDI 60)
 * - Converter entre nomes de notas, números MIDI (0–127) e frequências (Hz)
 */

export const MIDI_MIN = 0;
export const MIDI_MAX = 127;
export const DEFAULT_A4_FREQUENCY = 440;
export const A4_MIDI_NUMBER = 69;
export const MIDDLE_C_MIDI_NUMBER = 60;

export const NOTE_NAMES_SHARP = Object.freeze([
  "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"
]);

export const NOTE_NAMES_FLAT = Object.freeze([
  "C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"
]);

/**
 * Mapa de aliases para converter qualquer nota com # ou b no índice cromático (0–11).
 */
const NOTE_TO_PITCH_CLASS = Object.freeze({
  C: 0,
  "B#": 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  F: 5,
  "E#": 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
  Cb: 11
});

/**
 * Convenções de oitava suportadas:
 * - scientific: C4 = MIDI 60 (padrão interno do MAGNUS OPUS)
 * - yamaha:     C3 = MIDI 60 (Ableton Live, Logic Pro, Cubase)
 * - flstudio:   C5 = MIDI 60 (exibição do Piano Roll do FL Studio)
 */
export const OCTAVE_CONVENTIONS = Object.freeze({
  scientific: Object.freeze({
    id: "scientific",
    label: "Científica / MIDI Padrão (C4 = 60)",
    middleCOctave: 4
  }),
  yamaha: Object.freeze({
    id: "yamaha",
    label: "Yamaha / Ableton / Logic (C3 = 60)",
    middleCOctave: 3
  }),
  flstudio: Object.freeze({
    id: "flstudio",
    label: "FL Studio Piano Roll (C5 = 60)",
    middleCOctave: 5
  })
});

let currentConvention = "scientific";

/**
 * Retorna a convenção de oitava ativa internamente.
 */
export function getOctaveConvention() {
  return currentConvention;
}

/**
 * Define a convenção de oitava padrão utilizada internamente.
 */
export function setOctaveConvention(conventionId) {
  if (!OCTAVE_CONVENTIONS[conventionId]) {
    const valid = Object.keys(OCTAVE_CONVENTIONS).join(", ");
    throw new RangeError(
      `Convenção de oitava inválida: "${conventionId}". Use uma de: ${valid}.`
    );
  }
  currentConvention = conventionId;
  return currentConvention;
}

function resolveConvention(conventionId) {
  const id = conventionId || currentConvention;
  const convention = OCTAVE_CONVENTIONS[id];
  if (!convention) {
    const valid = Object.keys(OCTAVE_CONVENTIONS).join(", ");
    throw new RangeError(
      `Convenção de oitava inválida: "${id}". Use uma de: ${valid}.`
    );
  }
  return convention;
}

/**
 * Verifica se um número é um valor MIDI válido (inteiro entre 0 e 127).
 */
export function isValidMidi(midi) {
  return Number.isInteger(midi) && midi >= MIDI_MIN && midi <= MIDI_MAX;
}

/**
 * Garante que um número MIDI fique dentro da faixa 0–127.
 */
export function clampMidi(midi) {
  const rounded = Math.round(Number(midi));
  if (Number.isNaN(rounded)) {
    throw new TypeError(`Valor MIDI inválido: ${midi}`);
  }
  return Math.max(MIDI_MIN, Math.min(MIDI_MAX, rounded));
}

/**
 * Normaliza a grafia de uma nota (ex.: "f♯", "db", "C#") para o formato padrão.
 */
export function normalizeNoteName(rawName) {
  if (typeof rawName !== "string") {
    throw new TypeError("O nome da nota deve ser uma string.");
  }

  const cleaned = rawName
    .trim()
    .replaceAll("♯", "#")
    .replaceAll("♭", "b");

  const match = /^([a-gA-G])([#b]?)$/.exec(cleaned);
  if (!match) {
    throw new RangeError(`Nome de nota inválido: "${rawName}".`);
  }

  const letter = match[1].toUpperCase();
  const accidental = match[2] || "";
  return `${letter}${accidental}`;
}

/**
 * Retorna o índice cromático (0–11) de uma nota sem oitava.
 */
export function noteNameToPitchClass(rawName) {
  const normalized = normalizeNoteName(rawName);
  const pitchClass = NOTE_TO_PITCH_CLASS[normalized];
  if (pitchClass === undefined) {
    throw new RangeError(`Nota não reconhecida: "${rawName}".`);
  }
  return pitchClass;
}

/**
 * Converte um índice cromático (0–11) para o nome da nota (em sustenidos ou bemóis).
 */
export function pitchClassToNoteName(pitchClass, { preferFlats = false } = {}) {
  if (!Number.isInteger(pitchClass)) {
    throw new TypeError(`Índice cromático inválido: ${pitchClass}`);
  }
  const wrapped = ((pitchClass % 12) + 12) % 12;
  return preferFlats ? NOTE_NAMES_FLAT[wrapped] : NOTE_NAMES_SHARP[wrapped];
}

/**
 * Converte uma nota com oitava (ex.: "C4", "Db3", "F#5") para número MIDI (0–127).
 */
export function noteToMidi(noteString, { convention = null } = {}) {
  if (typeof noteString !== "string") {
    throw new TypeError("A nota deve ser uma string (ex.: \"C4\").");
  }

  const cleaned = noteString
    .trim()
    .replaceAll("♯", "#")
    .replaceAll("♭", "b");

  const match = /^([a-gA-G])([#b]?)(-?\d+)$/.exec(cleaned);
  if (!match) {
    throw new RangeError(
      `Formato de nota inválido: "${noteString}". Use notação internacional com oitava (ex.: "C4", "F#3", "Bb2").`
    );
  }

  const noteName = `${match[1].toUpperCase()}${match[2] || ""}`;
  const octave = Number(match[3]);
  const pitchClass = noteNameToPitchClass(noteName);
  const activeConvention = resolveConvention(convention);

  const offset = 5 - activeConvention.middleCOctave;
  const midi = (octave + offset) * 12 + pitchClass;

  if (!isValidMidi(midi)) {
    throw new RangeError(
      `A nota "${noteString}" na convenção "${activeConvention.id}" gera MIDI ${midi}, fora do intervalo 0–127.`
    );
  }

  return midi;
}

/**
 * Converte um número MIDI (0–127) para nome de nota com oitava (ex.: 60 -> "C4").
 */
export function midiToNote(
  midi,
  { convention = null, preferFlats = false } = {}
) {
  if (!isValidMidi(midi)) {
    throw new RangeError(
      `Número MIDI inválido: ${midi}. Deve ser um inteiro entre ${MIDI_MIN} e ${MIDI_MAX}.`
    );
  }

  const activeConvention = resolveConvention(convention);
  const offset = 5 - activeConvention.middleCOctave;
  const pitchClass = midi % 12;
  const octave = Math.floor(midi / 12) - offset;
  const noteName = pitchClassToNoteName(pitchClass, { preferFlats });

  return `${noteName}${octave}`;
}

/**
 * Converte um número MIDI (aceita decimais para afinação exata) em frequência (Hz).
 */
export function midiToFrequency(midi, a4Frequency = DEFAULT_A4_FREQUENCY) {
  if (typeof midi !== "number" || Number.isNaN(midi)) {
    throw new TypeError(`Valor MIDI inválido para frequência: ${midi}`);
  }
  if (typeof a4Frequency !== "number" || a4Frequency <= 0) {
    throw new RangeError(`Frequência de referência A4 inválida: ${a4Frequency}`);
  }
  return a4Frequency * Math.pow(2, (midi - A4_MIDI_NUMBER) / 12);
}

/**
 * Converte uma frequência em Hz para o número MIDI exato (com casas decimais).
 */
export function frequencyToExactMidi(
  frequency,
  a4Frequency = DEFAULT_A4_FREQUENCY
) {
  if (typeof frequency !== "number" || frequency <= 0) {
    throw new RangeError(`Frequência inválida: ${frequency}. Deve ser maior que 0 Hz.`);
  }
  if (typeof a4Frequency !== "number" || a4Frequency <= 0) {
    throw new RangeError(`Frequência de referência A4 inválida: ${a4Frequency}`);
  }
  return A4_MIDI_NUMBER + 12 * Math.log2(frequency / a4Frequency);
}

/**
 * Converte uma frequência em Hz para o número MIDI inteiro mais próximo (0–127).
 */
export function frequencyToMidi(
  frequency,
  a4Frequency = DEFAULT_A4_FREQUENCY
) {
  const exact = frequencyToExactMidi(frequency, a4Frequency);
  return clampMidi(Math.round(exact));
}

/**
 * Converte uma nota com oitava diretamente para frequência (Hz).
 */
export function noteToFrequency(
  noteString,
  { convention = null, a4Frequency = DEFAULT_A4_FREQUENCY } = {}
) {
  const midi = noteToMidi(noteString, { convention });
  return midiToFrequency(midi, a4Frequency);
}

/**
 * Converte uma frequência (Hz) diretamente para o nome da nota mais próxima.
 */
export function frequencyToNote(
  frequency,
  {
    convention = null,
    preferFlats = false,
    a4Frequency = DEFAULT_A4_FREQUENCY
  } = {}
) {
  const midi = frequencyToMidi(frequency, a4Frequency);
  return midiToNote(midi, { convention, preferFlats });
}

/**
 * Converte o nome de uma nota de uma convenção de oitava para outra.
 * Ex.: convertNoteConvention("C4", "scientific", "flstudio") -> "C5"
 */
export function convertNoteConvention(
  noteString,
  fromConvention,
  toConvention,
  { preferFlats = false } = {}
) {
  const midi = noteToMidi(noteString, { convention: fromConvention });
  return midiToNote(midi, { convention: toConvention, preferFlats });
}

/**
 * Analisa uma nota em string e retorna todos os seus metadados musicais.
 */
export function parseNote(
  noteString,
  {
    convention = null,
    preferFlats = false,
    a4Frequency = DEFAULT_A4_FREQUENCY
  } = {}
) {
  const activeConvention = resolveConvention(convention);
  const midi = noteToMidi(noteString, { convention: activeConvention.id });
  const pitchClass = midi % 12;
  const offset = 5 - activeConvention.middleCOctave;
  const octave = Math.floor(midi / 12) - offset;
  const name = pitchClassToNoteName(pitchClass, { preferFlats });

  return {
    input: noteString,
    name,
    fullName: `${name}${octave}`,
    pitchClass,
    octave,
    accidental: name.length > 1 ? name[1] : "",
    convention: activeConvention.id,
    midi,
    frequency: Number(midiToFrequency(midi, a4Frequency).toFixed(4))
  };
}
