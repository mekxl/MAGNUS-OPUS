/**
 * MAGNUS OPUS — Gerador de Lead (Sessão 5.3)
 * Constrói melodias principais com motivos, frases (pergunta/resposta),
 * repetições inteligentes, variações, saltos controlados, notas de passagem,
 * pausas, desenvolvimento, tensão e resolução.
 */

import { getScalePitchClasses } from "../engines/theory/scales.js";
import { createNoteEvent, createTrackData } from "../engines/midi/noteData.js";
import { midiToNote } from "../engines/theory/notes.js";

export const LEAD_STYLES = Object.freeze({
  "dark-techno": Object.freeze({
    id: "dark-techno",
    name: "Dark Techno",
    preferredSteps: [0, 3, 6, 8, 10, 14],
    baseVelocity: 108,
    octaveOffset: 1,
    defaultDuration: 0.24
  }),
  "melodic-techno": Object.freeze({
    id: "melodic-techno",
    name: "Melodic Techno",
    preferredSteps: [0, 2, 3, 6, 8, 11, 14],
    baseVelocity: 100,
    octaveOffset: 1,
    defaultDuration: 0.36
  }),
  trance: Object.freeze({
    id: "trance",
    name: "Trance",
    preferredSteps: [0, 2, 4, 6, 7, 8, 10, 12, 14],
    baseVelocity: 112,
    octaveOffset: 1,
    defaultDuration: 0.28
  }),
  "progressive-house": Object.freeze({
    id: "progressive-house",
    name: "Progressive House",
    preferredSteps: [0, 3, 6, 10, 12, 14],
    baseVelocity: 98,
    octaveOffset: 1,
    defaultDuration: 0.42
  }),
  "industrial-techno": Object.freeze({
    id: "industrial-techno",
    name: "Industrial Techno",
    preferredSteps: [0, 2, 5, 8, 11, 13],
    baseVelocity: 116,
    octaveOffset: 0,
    defaultDuration: 0.2
  }),
  "deep-house": Object.freeze({
    id: "deep-house",
    name: "Deep House",
    preferredSteps: [0, 3, 7, 10, 14],
    baseVelocity: 92,
    octaveOffset: 1,
    defaultDuration: 0.48
  })
});

export const LEAD_ALGORITHMS = Object.freeze({
  motif: "Motivo & Resposta (A / A' / B / A'')",
  callResponse: "Pergunta e Resposta (Pausas)",
  arpeggiated: "Melodia Quebrada / Arpejada",
  anthemic: "Hook Épico / Crescente",
  hypnotic: "Frase Hipnótica / Loop Curto"
});

function createRng(seed) {
  let state = (Number(seed) >>> 0) || (Date.now() >>> 0);
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Converte um grau relativo (pode ser negativo ou > scaleLen) em MIDI real dentro da escala.
 */
function degreeToMidi(degree, pitchClasses, baseOctaveMidi, minMidi, maxMidi) {
  const len = pitchClasses.length;
  const wrapped = ((degree % len) + len) % len;
  const octShift = Math.floor(degree / len);
  let midi = baseOctaveMidi + octShift * 12 + ((pitchClasses[wrapped] - pitchClasses[0] + 12) % 12);

  while (midi < minMidi && midi + 12 <= 127) midi += 12;
  while (midi > maxMidi && midi - 12 >= 0) midi -= 12;
  return Math.max(0, Math.min(127, midi));
}

/**
 * Gera o motivo base (1 compasso = 16 steps) com ritmo coerente e pausas.
 */
function buildMotif({ styleDef, algorithm, density, leaps, complexity, rng }) {
  const steps = [];
  const targetNotes = Math.max(2, Math.min(10, Math.round(2 + (density / 100) * 7)));
  const maxStepJump = 1 + Math.round((leaps / 100) * 4);

  // Seleciona posições rítmicas priorizando o estilo (evita notas aleatórias perdidas)
  const candidates = [...styleDef.preferredSteps];
  for (let s = 0; s < 16; s++) {
    if (!candidates.includes(s)) candidates.push(s);
  }

  const chosenSteps = new Set([0]); // Ancora no tempo 1 na maioria dos motivos
  if (algorithm === "callResponse") {
    // Deixa a segunda metade do compasso com espaço para pausa/resposta
    const firstHalf = candidates.filter((s) => s < 10);
    while (chosenSteps.size < Math.min(targetNotes, 5) && firstHalf.length > 0) {
      const idx = Math.floor(rng() * Math.min(firstHalf.length, 6));
      chosenSteps.add(firstHalf.splice(idx, 1)[0]);
    }
  } else {
    while (chosenSteps.size < targetNotes && candidates.length > 0) {
      const bias = Math.floor(Math.pow(rng(), 1.6) * candidates.length);
      chosenSteps.add(candidates.splice(bias, 1)[0]);
    }
  }

  const sortedSteps = [...chosenSteps].sort((a, b) => a - b);

  // Constrói contorno melódico com graus estáveis (0, 2, 4) e notas de passagem
  let currentDegree = rng() < 0.65 ? 0 : 4;
  for (let i = 0; i < sortedSteps.length; i++) {
    const step = sortedSteps[i];
    const isLast = i === sortedSteps.length - 1;

    if (i > 0) {
      const isLeap = rng() < leaps / 100;
      const stepSize = isLeap
        ? 2 + Math.floor(rng() * Math.max(1, maxStepJump - 1))
        : 1 + (rng() < complexity / 200 ? 1 : 0);

      let direction = rng() < 0.5 ? 1 : -1;
      if (algorithm === "anthemic") direction = i < sortedSteps.length * 0.6 ? 1 : -1;
      if (algorithm === "arpeggiated") direction = i % 2 === 0 ? 1 : 1;

      currentDegree += direction * stepSize;
      // Mantém o motivo coeso em torno da tônica
      if (currentDegree > 8) currentDegree -= 3;
      if (currentDegree < -2) currentDegree += 3;
    }

    // Duração varia conforme a distância até a próxima nota (evita sobreposição embolada)
    const nextStep = i < sortedSteps.length - 1 ? sortedSteps[i + 1] : 16;
    const gapBeats = (nextStep - step) * 0.25;
    const rawDuration = isLast ? Math.min(gapBeats, styleDef.defaultDuration * 1.4) : Math.min(gapBeats * 0.88, styleDef.defaultDuration);

    steps.push({
      step,
      degree: currentDegree,
      durationBeats: Math.max(0.18, Number(rawDuration.toFixed(3))),
      velocity: Math.max(70, Math.min(126, Math.round(styleDef.baseVelocity + (step % 4 === 0 ? 6 : -4) + (rng() - 0.5) * 16)))
    });
  }

  return steps;
}

/**
 * Gera uma melodia completa de Lead no formato TrackData padronizado.
 */
export function generateLead({
  root = "A",
  scaleId = "minor",
  octave = 4,
  style = "melodic-techno",
  algorithm = "motif",
  bars = 4,
  complexity = 50,
  density = 55,
  range = 14, // semitons de extensão melódica (ex.: 12 = 1 oitava, 24 = 2 oitavas)
  leaps = 35,
  motifRepetition = 65,
  variation = 40,
  bpm = 128,
  seed = null
} = {}) {
  const styleDef = LEAD_STYLES[style] || LEAD_STYLES["melodic-techno"];
  const pitchClasses = getScalePitchClasses(root, scaleId);
  const actualSeed = seed && Number(seed) > 0 ? Number(seed) : Math.floor(Math.random() * 1_000_000_000);
  const rng = createRng(actualSeed);

  const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(bars) || 4)));
  const safeRange = Math.max(7, Math.min(28, Math.round(Number(range) || 14)));
  const baseOctave = Math.max(3, Math.min(5, octave + styleDef.octaveOffset));
  const baseOctaveMidi = (baseOctave + 1) * 12 + pitchClasses[0];
  const minMidi = Math.max(52, baseOctaveMidi - 2);
  const maxMidi = Math.min(91, minMidi + safeRange);

  const baseMotif = buildMotif({ styleDef, algorithm, density, leaps, complexity, rng });
  const notes = [];

  for (let bar = 0; bar < safeBars; bar++) {
    const isFirstBar = bar === 0;
    const isLastBar = bar === safeBars - 1;
    const isRepeatBar = !isFirstBar && rng() < motifRepetition / 100;

    // Desenvolvimento da frase: A -> A' (variação leve) -> B (contraste/tensão) -> A'' (resolução)
    const sectionShift =
      algorithm === "hypnotic"
        ? 0
        : bar % 4 === 2
        ? 2 // Sobe a frase para criar tensão no 3º compasso
        : bar % 4 === 3
        ? -1
        : 0;

    baseMotif.forEach((ev, idx) => {
      // Pausas inteligentes em repetições ou desenvolvimento
      if (!isFirstBar && rng() < (variation / 100) * 0.2 && idx > 0 && idx < baseMotif.length - 1) {
        return;
      }

      let deg = ev.degree + sectionShift;

      // Variação controlada sem virar notas aleatórias
      if (!isRepeatBar && rng() < variation / 100) {
        deg += rng() < 0.5 ? 1 : -1;
      }

      // Nota de passagem ocasional em complexidade mais alta
      if (complexity > 55 && idx < baseMotif.length - 1 && rng() < (complexity - 45) / 220) {
        const passDeg = deg + 1;
        const passMidi = degreeToMidi(passDeg, pitchClasses, baseOctaveMidi, minMidi, maxMidi);
        const passBeat = Number((bar * 4 + ev.step * 0.25 + 0.18).toFixed(4));
        if (passBeat < (bar + 1) * 4) {
          notes.push(
            createNoteEvent({
              midi: passMidi,
              startBeat: passBeat,
              durationBeats: 0.15,
              velocity: Math.max(60, ev.velocity - 18),
              channel: 2
            })
          );
        }
      }

      // Tensão no penúltimo compasso / resolução na tônica (0) ou quinta (4) no final
      if (isLastBar && idx === baseMotif.length - 1) {
        deg = rng() < 0.72 ? 0 : 4;
      } else if (bar === safeBars - 2 && idx === baseMotif.length - 1) {
        deg = 4; // Tensão de dominante
      }

      const midi = degreeToMidi(deg, pitchClasses, baseOctaveMidi, minMidi, maxMidi);
      const startBeat = Number((bar * 4 + ev.step * 0.25).toFixed(4));

      notes.push(
        createNoteEvent({
          midi,
          startBeat,
          durationBeats: ev.durationBeats,
          velocity: ev.velocity,
          channel: 2
        })
      );
    });
  }

  const track = createTrackData({
    name: `Lead - ${styleDef.name}`,
    channel: 2,
    notes
  });

  return {
    track,
    meta: {
      style: styleDef.id,
      styleName: styleDef.name,
      algorithm,
      algorithmName: LEAD_ALGORITHMS[algorithm] || algorithm,
      bars: safeBars,
      bpm,
      root,
      scaleId,
      seed: actualSeed,
      noteCount: track.notes.length,
      noteRange: track.notes.length
        ? `${midiToNote(Math.min(...track.notes.map((n) => n.midi)))} – ${midiToNote(Math.max(...track.notes.map((n) => n.midi)))}`
        : "—"
    }
  };
}
