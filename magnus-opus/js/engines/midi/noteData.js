/**
 * MAGNUS OPUS — Estrutura de Dados Musical Padronizada
 * Formato único utilizado por todos os geradores e pelo motor de exportação MIDI.
 * Não contém lógica de geração nem de exportação binária.
 */

import { isValidMidi, noteToMidi } from "../theory/notes.js";

export const DEFAULT_PPQ = 480;
export const DEFAULT_VELOCITY = 100;
export const DEFAULT_CHANNEL = 0;

/**
 * Cria e valida um evento de nota padronizado.
 *
 * @param {object} params
 * @param {number|string} params.midi - Número MIDI (0–127) ou nome (ex.: "C4").
 * @param {number} [params.startBeat=0] - Início em beats (0 = começo da faixa).
 * @param {number} [params.durationBeats=1] - Duração em beats.
 * @param {number} [params.velocity=100] - Intensidade (1–127).
 * @param {number} [params.channel=0] - Canal MIDI (0–15; 9 para Drums GM).
 */
export function createNoteEvent({
  midi,
  startBeat = 0,
  durationBeats = 1,
  velocity = DEFAULT_VELOCITY,
  channel = DEFAULT_CHANNEL
}) {
  const midiNumber =
    typeof midi === "string" ? noteToMidi(midi) : Math.round(Number(midi));

  if (!isValidMidi(midiNumber)) {
    throw new RangeError(`Altura MIDI inválida: ${midi}. Use 0–127 ou nota válida (ex.: "C4").`);
  }

  const start = Number(startBeat);
  if (!Number.isFinite(start) || start < 0) {
    throw new RangeError(`startBeat inválido: ${startBeat}. Deve ser >= 0.`);
  }

  const duration = Number(durationBeats);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new RangeError(`durationBeats inválido: ${durationBeats}. Deve ser > 0.`);
  }

  const vel = Math.max(1, Math.min(127, Math.round(Number(velocity) || DEFAULT_VELOCITY)));
  const ch = Math.max(0, Math.min(15, Math.trunc(Number(channel) || 0)));

  return {
    midi: midiNumber,
    startBeat: start,
    durationBeats: duration,
    velocity: vel,
    channel: ch
  };
}

/**
 * Cria e valida uma faixa (track) independente de instrumento.
 *
 * @param {object} params
 * @param {string} [params.name="MAGNUS OPUS Track"]
 * @param {number} [params.channel=0]
 * @param {number|null} [params.program=null] - Program Change GM opcional (0–127).
 * @param {Array<object>} [params.notes=[]]
 */
export function createTrackData({
  name = "MAGNUS OPUS Track",
  channel = DEFAULT_CHANNEL,
  program = null,
  notes = []
} = {}) {
  const safeChannel = Math.max(0, Math.min(15, Math.trunc(Number(channel) || 0)));
  const safeProgram =
    program === null || program === undefined
      ? null
      : Math.max(0, Math.min(127, Math.trunc(Number(program))));

  const normalizedNotes = (Array.isArray(notes) ? notes : [])
    .map((n) => createNoteEvent({ ...n, channel: n.channel ?? safeChannel }))
    .sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);

  return {
    name: String(name || "MAGNUS OPUS Track").trim(),
    channel: safeChannel,
    program: safeProgram,
    notes: normalizedNotes
  };
}

/**
 * Cria um documento MIDI padronizado (aceita 1 ou várias faixas).
 *
 * @param {object} params
 * @param {number} [params.bpm=128]
 * @param {string} [params.timeSignature="4/4"]
 * @param {number} [params.ppq=480]
 * @param {Array<object>} [params.tracks=[]]
 */
export function createMidiDocument({
  bpm = 128,
  timeSignature = "4/4",
  ppq = DEFAULT_PPQ,
  tracks = []
} = {}) {
  const safeBpm = Math.max(40, Math.min(260, Number(bpm) || 128));
  const safePpq = Math.max(96, Math.min(960, Math.trunc(Number(ppq) || DEFAULT_PPQ)));
  const safeTimeSig = /^\d+\/\d+$/.test(String(timeSignature))
    ? String(timeSignature)
    : "4/4";

  return {
    bpm: safeBpm,
    timeSignature: safeTimeSig,
    ppq: safePpq,
    tracks: (Array.isArray(tracks) ? tracks : []).map((t) => createTrackData(t))
  };
}
