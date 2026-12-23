/**
 * MAGNUS OPUS — Sistema de Personas Musicais (PROMPT 8.2)
 * 5 produtores virtuais com filosofias de composição distintas,
 * combinação normalizada (100%), controle de intensidade (0–100%),
 * personalização individual por instrumento e presets salvos em localStorage.
 */

export const MUSICAL_PERSONAS = Object.freeze({
  "dark-architect": Object.freeze({
    id: "dark-architect",
    code: "01",
    name: "The Dark Architect",
    reference: "Gesaffelstein",
    identity: "Dark Techno · Industrial · EBM · Dark Electro · New Wave",
    description:
      "Produção fria, mecânica e monumental. Prioriza motivos curtos, repetição hipnótica, basslines secas e dissonância controlada.",
    traits: ["Bassline agressiva e seca", "Leads minimalistas", "Pads densos e sombrios", "Ritmos mecânicos"],
    params: Object.freeze({
      harmonyPreference: 35,
      intervalTension: 82,
      melodicDensity: 34,
      rhythmicDensity: 66,
      complexity: 42,
      repetition: 88,
      syncopation: 30,
      groove: 28,
      octaveSpread: 38,
      noteDuration: 36,
      velocity: 112,
      motifDevelopment: 32,
      variation: 22,
      tensionBuild: 86,
      resolutionStrength: 24,
      dissonance: 72,
      voiceSpread: 45,
      chordMovement: 28,
      phrasing: 40
    }),
    preferredGenre: "dark-techno",
    preferredScales: ["phrygian", "harmonic-minor", "minor"],
    bassAlgorithm: "aggressive",
    leadAlgorithm: "hypnotic",
    padAtmosphere: "dark",
    arpDirection: "repeat",
    stabGenre: "dark-techno",
    synthMode: "minimal",
    kickStyle: "four-on-the-floor"
  }),

  "hit-architect": Object.freeze({
    id: "hit-architect",
    code: "02",
    name: "The Hit Architect",
    reference: "Alok (Festival / Commercial)",
    identity: "Brazilian Bass · Commercial House · EDM · Festival Music",
    description:
      "Foco em energia de pista, melodias memoráveis, grooves dançantes, progressões acessíveis e drops de alto impacto.",
    traits: ["Bassline com groove", "Hooks memoráveis", "Progressões acessíveis", "Drops energéticos"],
    params: Object.freeze({
      harmonyPreference: 88,
      intervalTension: 26,
      melodicDensity: 64,
      rhythmicDensity: 72,
      complexity: 36,
      repetition: 74,
      syncopation: 58,
      groove: 78,
      octaveSpread: 55,
      noteDuration: 34,
      velocity: 114,
      motifDevelopment: 68,
      variation: 38,
      tensionBuild: 76,
      resolutionStrength: 90,
      dissonance: 14,
      voiceSpread: 60,
      chordMovement: 78,
      phrasing: 82
    }),
    preferredGenre: "tech-house",
    preferredScales: ["minor", "major", "pentatonic-minor"],
    bassAlgorithm: "syncopated",
    leadAlgorithm: "anthemic",
    padAtmosphere: "emotional",
    arpDirection: "up",
    stabGenre: "house",
    synthMode: "motif",
    kickStyle: "four-on-the-floor"
  }),

  "nightmare-machine": Object.freeze({
    id: "nightmare-machine",
    code: "03",
    name: "The Nightmare Machine",
    reference: "Owl Vision",
    identity: "Death Electro · Dark Electro · Industrial Electro · Dark Synthwave",
    description:
      "Caos controlado, tensão extrema e brutalidade rítmica. Usa cromatismos, intervalos dissonantes e quebras imprevisíveis.",
    traits: ["Baixos imprevisíveis", "Dissonância pesada", "Percussão industrial", "Mudanças bruscas"],
    params: Object.freeze({
      harmonyPreference: 22,
      intervalTension: 96,
      melodicDensity: 62,
      rhythmicDensity: 84,
      complexity: 78,
      repetition: 52,
      syncopation: 68,
      groove: 44,
      octaveSpread: 68,
      noteDuration: 24,
      velocity: 122,
      motifDevelopment: 58,
      variation: 76,
      tensionBuild: 96,
      resolutionStrength: 16,
      dissonance: 92,
      voiceSpread: 52,
      chordMovement: 62,
      phrasing: 48
    }),
    preferredGenre: "industrial-techno",
    preferredScales: ["locrian", "chromatic", "phrygian"],
    bassAlgorithm: "varied",
    leadAlgorithm: "arpeggiated",
    padAtmosphere: "tense",
    arpDirection: "random",
    stabGenre: "hard-techno",
    synthMode: "experimental",
    kickStyle: "experimental"
  }),

  "neon-dreamer": Object.freeze({
    id: "neon-dreamer",
    code: "04",
    name: "The Neon Dreamer",
    reference: "Maximum Love",
    identity: "Synthwave · Retrowave · Chillwave · Electro · Darkwave",
    description:
      "Nostalgia noturna, melodias emocionais, acordes com sétimas e extensões, pads expansivos e contraste entre melancolia e esperança.",
    traits: ["Melodias nostálgicas", "Bassline melódica", "Pads expansivos", "Arpejos retrô"],
    params: Object.freeze({
      harmonyPreference: 84,
      intervalTension: 44,
      melodicDensity: 56,
      rhythmicDensity: 52,
      complexity: 64,
      repetition: 68,
      syncopation: 24,
      groove: 42,
      octaveSpread: 72,
      noteDuration: 68,
      velocity: 88,
      motifDevelopment: 76,
      variation: 44,
      tensionBuild: 58,
      resolutionStrength: 74,
      dissonance: 24,
      voiceSpread: 88,
      chordMovement: 72,
      phrasing: 86
    }),
    preferredGenre: "synthwave",
    preferredScales: ["minor", "dorian", "major"],
    bassAlgorithm: "melodic",
    leadAlgorithm: "callResponse",
    padAtmosphere: "cinematic",
    arpDirection: "upDown",
    stabGenre: "deep-house",
    synthMode: "atmospheric",
    kickStyle: "minimal"
  }),

  "arcade-runner": Object.freeze({
    id: "arcade-runner",
    code: "05",
    name: "The Arcade Runner",
    reference: "M|O|O|N (M.O.O.N.)",
    identity: "Electro · Retro Electro · Arcade Electronic · Dark Electronic",
    description:
      "Adrenalina, velocidade e perseguição. Basslines pulsantes, grooves viciantes, arpejos acelerados e sequências não lineares.",
    traits: ["Bassline pulsante", "Arpejos velozes", "Leads evolutivos", "Percussão insistente"],
    params: Object.freeze({
      harmonyPreference: 56,
      intervalTension: 68,
      melodicDensity: 68,
      rhythmicDensity: 78,
      complexity: 58,
      repetition: 76,
      syncopation: 54,
      groove: 66,
      octaveSpread: 64,
      noteDuration: 26,
      velocity: 108,
      motifDevelopment: 64,
      variation: 52,
      tensionBuild: 80,
      resolutionStrength: 42,
      dissonance: 52,
      voiceSpread: 54,
      chordMovement: 56,
      phrasing: 66
    }),
    preferredGenre: "electro",
    preferredScales: ["minor", "phrygian", "harmonic-minor"],
    bassAlgorithm: "hypnotic",
    leadAlgorithm: "motif",
    padAtmosphere: "contemplative",
    arpDirection: "octaveJump",
    stabGenre: "techno",
    synthMode: "rhythmic",
    kickStyle: "syncopated"
  })
});

export const PERSONA_IDS = Object.freeze(Object.keys(MUSICAL_PERSONAS));

export function getPersonaList() {
  return Object.values(MUSICAL_PERSONAS);
}

/**
 * Normaliza pesos de combinação de personas para que somem exatamente 100%.
 */
export function normalizePersonaWeights(weightsMap = {}) {
  const entries = PERSONA_IDS.map((id) => ({
    id,
    raw: Math.max(0, Number(weightsMap[id]) || 0)
  }));

  const total = entries.reduce((acc, e) => acc + e.raw, 0);
  const normalized = {};

  if (total <= 0) {
    PERSONA_IDS.forEach((id, idx) => {
      normalized[id] = idx === 0 ? 100 : 0;
    });
    return normalized;
  }

  let running = 0;
  entries.forEach((e, idx) => {
    if (idx === entries.length - 1) {
      normalized[e.id] = Math.max(0, 100 - running);
    } else {
      const pct = Math.round((e.raw / total) * 100);
      normalized[e.id] = pct;
      running += pct;
    }
  });

  return normalized;
}

/**
 * Combina os parâmetros de uma ou mais personas respeitando pesos e intensidade.
 * A intensidade (0–100%) interpola entre o perfil neutro (50) e o perfil da persona.
 */
export function resolvePersonaProfile({ weights = {}, intensity = 75 } = {}) {
  const normWeights = normalizePersonaWeights(weights);
  const factor = Math.max(0, Math.min(100, Number(intensity) ?? 75)) / 100;

  const activeEntries = PERSONA_IDS
    .filter((id) => normWeights[id] > 0)
    .map((id) => ({ persona: MUSICAL_PERSONAS[id], share: normWeights[id] / 100 }))
    .sort((a, b) => b.share - a.share);

  const dominant = activeEntries[0]?.persona || MUSICAL_PERSONAS["dark-architect"];
  const paramKeys = Object.keys(dominant.params);
  const blendedParams = {};

  paramKeys.forEach((key) => {
    const weightedValue = activeEntries.reduce(
      (acc, e) => acc + e.persona.params[key] * e.share,
      0
    );
    // Interpolação com base neutra (50) conforme intensidade da inspiração
    blendedParams[key] = Math.round(50 + (weightedValue - 50) * factor);
  });

  return {
    dominantId: dominant.id,
    dominantName: dominant.name,
    dominantReference: dominant.reference,
    weights: normWeights,
    intensity: Math.round(factor * 100),
    label:
      activeEntries.length === 1
        ? `${dominant.name} (${Math.round(factor * 100)}%)`
        : activeEntries.map((e) => `${Math.round(e.share * 100)}% ${e.persona.name}`).join(" + "),
    params: blendedParams,
    defaults: {
      preferredGenre: dominant.preferredGenre,
      preferredScales: dominant.preferredScales,
      bassAlgorithm: dominant.bassAlgorithm,
      leadAlgorithm: dominant.leadAlgorithm,
      padAtmosphere: dominant.padAtmosphere,
      arpDirection: dominant.arpDirection,
      stabGenre: dominant.stabGenre,
      synthMode: dominant.synthMode,
      kickStyle: dominant.kickStyle
    }
  };
}

/**
 * Converte um perfil de persona resolvido em ajustes prontos para cada gerador.
 */
export function applyPersonaToGeneratorParams(generatorId, baseParams, profile) {
  if (!profile?.params) return { ...baseParams };
  const p = profile.params;
  const d = profile.defaults;
  const next = { ...baseParams };

  if (generatorId === "bass") {
    next.genre = d.preferredGenre;
    next.algorithm = d.bassAlgorithm;
    next.groove = p.groove;
    next.syncopation = p.syncopation;
    next.density = p.rhythmicDensity;
    next.complexity = p.complexity;
    next.repetition = p.repetition;
    next.variation = p.variation;
    next.octaveMove = p.octaveSpread;
    next.noteDuration = p.noteDuration;
  } else if (generatorId === "sub-bass") {
    next.density = Math.max(25, Math.min(90, Math.round(p.rhythmicDensity * 0.65)));
    next.variation = Math.round(p.variation * 0.6);
    next.octaveMove = Math.round(p.octaveSpread * 0.5);
  } else if (generatorId === "lead") {
    next.algorithm = d.leadAlgorithm;
    next.complexity = p.complexity;
    next.density = p.melodicDensity;
    next.range = Math.max(8, Math.min(24, Math.round(8 + (p.octaveSpread / 100) * 16)));
    next.leaps = p.intervalTension;
    next.motifRepetition = p.repetition;
    next.variation = p.variation;
  } else if (generatorId === "pad") {
    next.atmosphere = d.padAtmosphere;
    next.density = p.voiceSpread;
    next.complexity = p.complexity;
    next.chordDuration = Math.max(55, Math.min(100, Math.round(55 + (p.noteDuration / 100) * 45)));
  } else if (generatorId === "pluck") {
    next.density = p.rhythmicDensity;
    next.complexity = p.complexity;
    next.velocity = p.velocity;
    next.repetition = p.repetition;
    next.variation = p.variation;
  } else if (generatorId === "arp") {
    next.direction = d.arpDirection;
    next.density = Math.max(45, p.rhythmicDensity);
    next.complexity = p.complexity;
    next.velocity = p.velocity;
    next.repetition = p.repetition;
    next.variation = p.variation;
  } else if (generatorId === "chord-stab") {
    next.genre = d.stabGenre;
    next.intensity = p.velocity;
    next.complexity = p.complexity;
  } else if (generatorId === "synth") {
    next.mode = d.synthMode;
    next.density = p.melodicDensity;
    next.complexity = p.complexity;
    next.variation = p.variation;
  } else if (generatorId === "drums") {
    next.kickStyle = d.kickStyle;
    next.density = p.rhythmicDensity;
    next.variation = p.variation;
    next.swing = Math.round(p.groove * 0.45);
  }

  return next;
}

const STORAGE_KEY = "magnus_opus_persona_presets_v1";

export function loadSavedPersonaPresets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePersonaPreset(name, weights, intensity) {
  const list = loadSavedPersonaPresets();
  const entry = {
    id: `preset-${Date.now()}`,
    name: String(name || "Mistura Personalizada").trim(),
    weights: normalizePersonaWeights(weights),
    intensity: Math.round(Number(intensity) || 75)
  };
  list.unshift(entry);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 12)));
  } catch {
    // ignora erro de quota
  }
  return entry;
}
