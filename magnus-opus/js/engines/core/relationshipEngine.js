/**
 * MAGNUS OPUS — Intelligent Instrument Relationship Engine (MIC · Fase 3)
 * Analisa as camadas já registradas no MusicalContext para gerar recomendações
 * de complementaridade rítmica, separação de registros e papéis musicais (Roles).
 */

export const INSTRUMENT_ROLES = Object.freeze({
  "main-hook": {
    id: "main-hook",
    name: "Main Hook",
    description: "Tema principal memorável com destaque de registro e fraseado.",
    preferredRegister: [60, 81],
    densityBias: 0,
    repetitionBias: 15
  },
  countermelody: {
    id: "countermelody",
    name: "Countermelody",
    description: "Melodia complementar que preenche os espaços deixados pelo tema principal.",
    preferredRegister: [55, 76],
    densityBias: -15,
    repetitionBias: 5
  },
  ostinato: {
    id: "ostinato",
    name: "Ostinato",
    description: "Padrão repetitivo e hipnótico de suporte.",
    preferredRegister: [48, 72],
    densityBias: 10,
    repetitionBias: 30
  },
  atmospheric: {
    id: "atmospheric",
    name: "Atmospheric",
    description: "Camada de sustentação e preenchimento harmônico.",
    preferredRegister: [48, 72],
    densityBias: -30,
    repetitionBias: 20
  },
  "rhythmic-driver": {
    id: "rhythmic-driver",
    name: "Rhythmic Driver",
    description: "Conduz o groove e a propulsão rítmica.",
    preferredRegister: [28, 50],
    densityBias: 10,
    repetitionBias: 20
  },
  arpeggiated: {
    id: "arpeggiated",
    name: "Arpeggiated",
    description: "Sequência de notas que adiciona pulso e movimento harmônico.",
    preferredRegister: [55, 84],
    densityBias: 20,
    repetitionBias: 15
  },
  "harmonic-support": {
    id: "harmonic-support",
    name: "Harmonic Support",
    description: "Sustenta acordes e conduz vozes entre compassos.",
    preferredRegister: [48, 69],
    densityBias: -20,
    repetitionBias: 15
  },
  "accent-stab": {
    id: "accent-stab",
    name: "Accent / Stab",
    description: "Acentos e impactos harmônicos pontuais.",
    preferredRegister: [48, 74],
    densityBias: -10,
    repetitionBias: 10
  },
  "sub-foundation": {
    id: "sub-foundation",
    name: "Sub Foundation",
    description: "Base limpa de subgraves ancorada nas fundamentais.",
    preferredRegister: [24, 40],
    densityBias: -25,
    repetitionBias: 25
  }
});

/**
 * Calcula a densidade rítmica (notas/compasso) de uma faixa.
 */
function measureBarDensity(track, bars = 4) {
  if (!track?.notes?.length) return 0;
  return Number((track.notes.length / Math.max(1, bars)).toFixed(2));
}

/**
 * Retorna um mapa de ocupação rítmica por step de semicolcheia (0..15).
 */
export function buildRhythmOccupancyMap(track) {
  const bins = new Array(16).fill(0);
  if (!track?.notes?.length) return bins;
  for (const n of track.notes) {
    const step = Math.floor((n.startBeat % 4) * 4) % 16;
    if (step >= 0 && step < 16) bins[step] += 1;
  }
  return bins;
}

/**
 * Analisa o contexto atual e devolve diretrizes musicais para um instrumento alvo.
 */
export function getRelationshipGuidance(targetInstrumentId, musicalContext) {
  const snap = musicalContext.getSnapshot();
  const roleId = snap.roles[targetInstrumentId] || "main-hook";
  const role = INSTRUMENT_ROLES[roleId] || INSTRUMENT_ROLES["main-hook"];
  const bars = snap.config.bars || 4;

  let [minMidi, maxMidi] = role.preferredRegister;
  let suggestedDensityDelta = role.densityBias;
  let avoidSteps = [];
  const notes = [];

  const bassLayer = musicalContext.getLayer("bass");
  const leadLayer = musicalContext.getLayer("lead");
  const kickLayer = musicalContext.getLayer("kick") || musicalContext.getLayer("drums");

  // Relação Lead -> considera Bass
  if (targetInstrumentId === "lead" && bassLayer?.track?.notes?.length) {
    const bassMax = Math.max(...bassLayer.track.notes.map((n) => n.midi));
    if (minMidi <= bassMax + 4) {
      minMidi = Math.min(72, bassMax + 5);
      maxMidi = Math.max(minMidi + 12, maxMidi);
      notes.push(`Registro do Lead elevado para evitar sobreposição com o Bass.`);
    }
    const bassDensity = measureBarDensity(bassLayer.track, bars);
    if (bassDensity >= 6) {
      suggestedDensityDelta -= 15;
      notes.push("Bass está bem ativo; recomendado dar mais espaço ao Lead.");
    } else if (bassDensity <= 3) {
      suggestedDensityDelta += 10;
      notes.push("Bass está minimalista; Lead pode ter mais movimentação.");
    }
  }

  // Relação Bass -> considera Lead e Kick
  if (targetInstrumentId === "bass") {
    if (leadLayer?.track?.notes?.length) {
      const leadMin = Math.min(...leadLayer.track.notes.map((n) => n.midi));
      if (maxMidi >= leadMin - 3) {
        maxMidi = Math.max(36, leadMin - 4);
        notes.push("Topo do registro do Bass limitado para manter folga abaixo do Lead.");
      }
    }
    if (kickLayer?.track?.notes?.length) {
      const occ = buildRhythmOccupancyMap(kickLayer.track);
      avoidSteps = occ
        .map((count, step) => ({ count, step }))
        .filter((x) => x.count > 0)
        .map((x) => x.step);
      notes.push("Padrão do Kick detectado para interação rítmica.");
    }
  }

  // Countermelody / Pluck -> evita steps muito cheios do Lead
  if (roleId === "countermelody" && leadLayer?.track?.notes?.length) {
    const occ = buildRhythmOccupancyMap(leadLayer.track);
    avoidSteps = occ
      .map((count, step) => ({ count, step }))
      .filter((x) => x.count >= 2)
      .map((x) => x.step);
    suggestedDensityDelta -= 10;
    notes.push("Countermelody ajustada para responder nos espaços do Lead.");
  }

  return {
    instrumentId: targetInstrumentId,
    roleId,
    roleName: role.name,
    recommendedRegister: { minMidi, maxMidi },
    suggestedDensityDelta,
    avoidSteps,
    notes
  };
}
