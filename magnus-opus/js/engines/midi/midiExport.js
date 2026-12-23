/**
 * MAGNUS OPUS — Motor Central de Exportação MIDI (SMF nativo, sem bibliotecas externas)
 * Compatível diretamente com qualquer navegador moderno (Uint8Array + Blob).
 *
 * Não contém lógica de geração musical: apenas recebe dados padronizados
 * (noteData.js) e os converte em bytes MIDI (.mid) válidos para o FL Studio.
 */

import { DEFAULT_PPQ, createMidiDocument, createTrackData } from "./noteData.js";

/**
 * Codifica um inteiro não negativo em Variable Length Quantity (VLQ) do padrão MIDI.
 */
export function encodeVLQ(value) {
  let v = Math.max(0, Math.trunc(value));
  const bytes = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

function stringToBytes(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    bytes.push(str.charCodeAt(i) & 0x7f);
  }
  return bytes;
}

function uint32ToBytes(value) {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff
  ];
}

function uint16ToBytes(value) {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function parseTimeSignatureBytes(timeSignature = "4/4") {
  const [numStr, denStr] = String(timeSignature).split("/");
  const numerator = Math.max(1, Math.min(32, Number(numStr) || 4));
  const denominator = Math.max(1, Number(denStr) || 4);
  const dd = Math.round(Math.log2(denominator));
  // CC = 24 clocks por semínima, BB = 8 fusas por 24 clocks
  return [numerator & 0xff, dd & 0xff, 24, 8];
}

function buildMetaTrack(bpm, timeSignature) {
  const events = [];

  // Meta Event: Set Tempo (FF 51 03 tt tt tt)
  const microsecondsPerQuarter = Math.round(60_000_000 / bpm);
  events.push({
    tick: 0,
    bytes: [
      0xff, 0x51, 0x03,
      (microsecondsPerQuarter >>> 16) & 0xff,
      (microsecondsPerQuarter >>> 8) & 0xff,
      microsecondsPerQuarter & 0xff
    ]
  });

  // Meta Event: Time Signature (FF 58 04 nn dd cc bb)
  const tsBytes = parseTimeSignatureBytes(timeSignature);
  events.push({
    tick: 0,
    bytes: [0xff, 0x58, 0x04, ...tsBytes]
  });

  return serializeTrackEvents(events);
}

function buildInstrumentTrack(track, ppq) {
  const events = [];

  // Meta Event: Track Name (FF 03 len text)
  const nameBytes = stringToBytes(track.name || "Track");
  events.push({
    tick: 0,
    order: 0,
    bytes: [0xff, 0x03, ...encodeVLQ(nameBytes.length), ...nameBytes]
  });

  // Program Change opcional (Cn pp)
  if (track.program !== null && track.program !== undefined) {
    events.push({
      tick: 0,
      order: 1,
      bytes: [0xc0 | (track.channel & 0x0f), track.program & 0x7f]
    });
  }

  // Converte NoteEvent em Note On + Note Off
  for (const note of track.notes) {
    const startTick = Math.round(note.startBeat * ppq);
    const durationTicks = Math.max(1, Math.round(note.durationBeats * ppq));
    const endTick = startTick + durationTicks;
    const ch = note.channel & 0x0f;

    events.push({
      tick: startTick,
      order: 3, // Note On depois de Note Off no mesmo tick
      bytes: [0x90 | ch, note.midi & 0x7f, note.velocity & 0x7f]
    });

    events.push({
      tick: endTick,
      order: 2, // Note Off antes de Note On no mesmo tick
      bytes: [0x80 | ch, note.midi & 0x7f, 0x00]
    });
  }

  events.sort((a, b) => a.tick - b.tick || a.order - b.order);
  return serializeTrackEvents(events);
}

function serializeTrackEvents(events) {
  const data = [];
  let lastTick = 0;

  for (const ev of events) {
    const delta = Math.max(0, ev.tick - lastTick);
    lastTick = ev.tick;
    data.push(...encodeVLQ(delta), ...ev.bytes);
  }

  // Meta Event obrigatório: End of Track (FF 2F 00)
  data.push(0x00, 0xff, 0x2f, 0x00);

  // Cabeçalho do chunk MTrk + tamanho em 4 bytes
  return [
    0x4d, 0x54, 0x72, 0x6b, // "MTrk"
    ...uint32ToBytes(data.length),
    ...data
  ];
}

/**
 * Gera os bytes (Uint8Array) de um arquivo MIDI (.mid) válido a partir de um MidiDocument.
 *
 * @param {object} documentInput - Objeto no formato criado por createMidiDocument().
 * @returns {Uint8Array}
 */
export function buildMidiBytes(documentInput) {
  const doc = createMidiDocument(documentInput);

  // Sempre usamos Formato 1 (SMF Type 1) com uma faixa de meta (BPM/compasso)
  // seguida pelas faixas individuais de cada instrumento.
  const format = 1;
  const trackChunks = [
    buildMetaTrack(doc.bpm, doc.timeSignature),
    ...doc.tracks.map((track) => buildInstrumentTrack(track, doc.ppq))
  ];

  const header = [
    0x4d, 0x54, 0x68, 0x64, // "MThd"
    ...uint32ToBytes(6),     // Tamanho do header = 6 bytes
    ...uint16ToBytes(format),
    ...uint16ToBytes(trackChunks.length),
    ...uint16ToBytes(doc.ppq)
  ];

  const totalLength = header.length + trackChunks.reduce((sum, c) => sum + c.length, 0);
  const output = new Uint8Array(totalLength);
  let offset = 0;

  output.set(header, offset);
  offset += header.length;

  for (const chunk of trackChunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }

  return output;
}

/**
 * Cria um Blob MIDI (`audio/midi`) pronto para download ou envio.
 */
export function buildMidiBlob(documentInput) {
  const bytes = buildMidiBytes(documentInput);
  return new Blob([bytes], { type: "audio/midi" });
}

/**
 * Sanitiza um nome de arquivo para download seguro (.mid).
 */
export function sanitizeFileName(rawName = "magnus-opus-track") {
  const clean = String(rawName)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  const base = clean || "magnus-opus-track";
  return base.endsWith(".mid") ? base : `${base}.mid`;
}

/**
 * Dispara o download de um arquivo .mid diretamente no navegador.
 */
export function downloadMidiFile(documentInput, fileName = "magnus-opus-track.mid") {
  const blob = buildMidiBlob(documentInput);
  const safeName = sanitizeFileName(fileName);
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Libera memória após o navegador iniciar o download
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { fileName: safeName, byteLength: blob.size };
}

/**
 * Atalho: exporta uma única faixa de instrumento em seu próprio arquivo .mid independente.
 */
export function exportSingleTrackMidi({
  track,
  bpm = 128,
  timeSignature = "4/4",
  ppq = DEFAULT_PPQ,
  fileName = null
}) {
  const normalizedTrack = createTrackData(track);
  const doc = createMidiDocument({
    bpm,
    timeSignature,
    ppq,
    tracks: [normalizedTrack]
  });
  return downloadMidiFile(doc, fileName || normalizedTrack.name);
}
