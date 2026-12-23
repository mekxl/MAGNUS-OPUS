/**
 * MAGNUS OPUS — Biblioteca Estruturada de Gêneros e Subgêneros (PROMPT 8.1)
 * Fornece parâmetros musicais reais e reutilizáveis pelos geradores.
 * Permite combinar características de diferentes gêneros sem forçar o BPM sugerido.
 */

export const GENRE_LIBRARY = Object.freeze({
  "dark-techno": Object.freeze({
    id: "dark-techno",
    name: "Dark Techno",
    family: "Techno",
    suggestedBpm: { min: 128, default: 132, max: 138 },
    preferredScales: ["phrygian", "minor", "harmonic-minor"],
    density: 65,
    syncopation: 35,
    repetition: 82,
    complexity: 42,
    tension: 78,
    swing: 8,
    harmonicStyle: "dark",
    rhythmBias: "four-on-the-floor"
  }),
  "industrial-techno": Object.freeze({
    id: "industrial-techno",
    name: "Industrial Techno",
    family: "Techno",
    suggestedBpm: { min: 132, default: 138, max: 148 },
    preferredScales: ["phrygian", "locrian", "chromatic"],
    density: 78,
    syncopation: 48,
    repetition: 76,
    complexity: 55,
    tension: 92,
    swing: 4,
    harmonicStyle: "tense",
    rhythmBias: "experimental"
  }),
  "melodic-techno": Object.freeze({
    id: "melodic-techno",
    name: "Melodic Techno",
    family: "Techno",
    suggestedBpm: { min: 120, default: 124, max: 128 },
    preferredScales: ["minor", "harmonic-minor", "dorian"],
    density: 58,
    syncopation: 32,
    repetition: 68,
    complexity: 62,
    tension: 64,
    swing: 12,
    harmonicStyle: "melancholic",
    rhythmBias: "four-on-the-floor"
  }),
  "hypnotic-techno": Object.freeze({
    id: "hypnotic-techno",
    name: "Hypnotic Techno",
    family: "Techno",
    suggestedBpm: { min: 128, default: 134, max: 140 },
    preferredScales: ["minor", "phrygian", "pentatonic-minor"],
    density: 54,
    syncopation: 28,
    repetition: 92,
    complexity: 36,
    tension: 68,
    swing: 10,
    harmonicStyle: "sustained-tension",
    rhythmBias: "minimal"
  }),
  "hard-techno": Object.freeze({
    id: "hard-techno",
    name: "Hard Techno",
    family: "Techno",
    suggestedBpm: { min: 142, default: 150, max: 162 },
    preferredScales: ["phrygian", "minor", "locrian"],
    density: 86,
    syncopation: 40,
    repetition: 80,
    complexity: 46,
    tension: 88,
    swing: 2,
    harmonicStyle: "dark",
    rhythmBias: "four-on-the-floor"
  }),
  trance: Object.freeze({
    id: "trance",
    name: "Trance",
    family: "Trance",
    suggestedBpm: { min: 132, default: 138, max: 142 },
    preferredScales: ["minor", "harmonic-minor", "major"],
    density: 82,
    syncopation: 22,
    repetition: 70,
    complexity: 64,
    tension: 72,
    swing: 4,
    harmonicStyle: "emotional",
    rhythmBias: "four-on-the-floor"
  }),
  psytrance: Object.freeze({
    id: "psytrance",
    name: "Psytrance",
    family: "Trance",
    suggestedBpm: { min: 136, default: 142, max: 148 },
    preferredScales: ["phrygian", "harmonic-minor", "locrian"],
    density: 92,
    syncopation: 30,
    repetition: 84,
    complexity: 58,
    tension: 85,
    swing: 0,
    harmonicStyle: "tense",
    rhythmBias: "four-on-the-floor"
  }),
  "progressive-trance": Object.freeze({
    id: "progressive-trance",
    name: "Progressive Trance",
    family: "Trance",
    suggestedBpm: { min: 126, default: 130, max: 134 },
    preferredScales: ["minor", "dorian", "major"],
    density: 66,
    syncopation: 26,
    repetition: 72,
    complexity: 60,
    tension: 58,
    swing: 6,
    harmonicStyle: "cinematic",
    rhythmBias: "four-on-the-floor"
  }),
  "progressive-house": Object.freeze({
    id: "progressive-house",
    name: "Progressive House",
    family: "House",
    suggestedBpm: { min: 120, default: 124, max: 128 },
    preferredScales: ["minor", "major", "dorian"],
    density: 58,
    syncopation: 38,
    repetition: 66,
    complexity: 58,
    tension: 50,
    swing: 16,
    harmonicStyle: "emotional",
    rhythmBias: "four-on-the-floor"
  }),
  "tech-house": Object.freeze({
    id: "tech-house",
    name: "Tech House",
    family: "House",
    suggestedBpm: { min: 124, default: 127, max: 130 },
    preferredScales: ["minor", "pentatonic-minor", "dorian"],
    density: 64,
    syncopation: 62,
    repetition: 78,
    complexity: 42,
    tension: 44,
    swing: 26,
    harmonicStyle: "conventional",
    rhythmBias: "syncopated"
  }),
  "deep-house": Object.freeze({
    id: "deep-house",
    name: "Deep House",
    family: "House",
    suggestedBpm: { min: 118, default: 122, max: 125 },
    preferredScales: ["minor", "dorian", "pentatonic-minor"],
    density: 46,
    syncopation: 48,
    repetition: 72,
    complexity: 54,
    tension: 34,
    swing: 28,
    harmonicStyle: "melancholic",
    rhythmBias: "minimal"
  }),
  "melodic-house": Object.freeze({
    id: "melodic-house",
    name: "Melodic House",
    family: "House",
    suggestedBpm: { min: 118, default: 122, max: 126 },
    preferredScales: ["minor", "major", "lydian"],
    density: 54,
    syncopation: 36,
    repetition: 64,
    complexity: 60,
    tension: 46,
    swing: 18,
    harmonicStyle: "emotional",
    rhythmBias: "four-on-the-floor"
  }),
  electro: Object.freeze({
    id: "electro",
    name: "Electro",
    family: "Electro",
    suggestedBpm: { min: 122, default: 128, max: 136 },
    preferredScales: ["minor", "phrygian", "harmonic-minor"],
    density: 68,
    syncopation: 66,
    repetition: 70,
    complexity: 52,
    tension: 66,
    swing: 14,
    harmonicStyle: "dark",
    rhythmBias: "syncopated"
  }),
  synthwave: Object.freeze({
    id: "synthwave",
    name: "Synthwave / Retrowave",
    family: "Retro",
    suggestedBpm: { min: 92, default: 110, max: 126 },
    preferredScales: ["minor", "major", "dorian"],
    density: 56,
    syncopation: 24,
    repetition: 68,
    complexity: 56,
    tension: 48,
    swing: 10,
    harmonicStyle: "melancholic",
    rhythmBias: "four-on-the-floor"
  })
});

export function getGenreList() {
  return Object.values(GENRE_LIBRARY);
}

export function getGenreById(genreId) {
  return GENRE_LIBRARY[genreId] || GENRE_LIBRARY["dark-techno"];
}

/**
 * Combina características de múltiplos gêneros com pesos normalizados para 100%.
 * Exemplo: blendGenres([{ id: "dark-techno", weight: 70 }, { id: "electro", weight: 30 }])
 */
export function blendGenres(entries = []) {
  const valid = entries
    .map((e) => ({ genre: GENRE_LIBRARY[e.id], weight: Math.max(0, Number(e.weight) || 0) }))
    .filter((e) => Boolean(e.genre) && e.weight > 0);

  if (valid.length === 0) {
    return { ...getGenreById("dark-techno"), blended: false };
  }

  const totalWeight = valid.reduce((acc, e) => acc + e.weight, 0);
  const numericFields = ["density", "syncopation", "repetition", "complexity", "tension", "swing"];
  const blended = {
    id: valid.map((e) => e.genre.id).join("+"),
    name: valid.map((e) => `${Math.round((e.weight / totalWeight) * 100)}% ${e.genre.name}`).join(" + "),
    family: valid[0].genre.family,
    blended: valid.length > 1,
    suggestedBpm: { min: 0, default: 0, max: 0 },
    preferredScales: [...new Set(valid.flatMap((e) => e.genre.preferredScales))],
    harmonicStyle: valid.sort((a, b) => b.weight - a.weight)[0].genre.harmonicStyle,
    rhythmBias: valid[0].genre.rhythmBias
  };

  numericFields.forEach((field) => {
    const sum = valid.reduce((acc, e) => acc + e.genre[field] * (e.weight / totalWeight), 0);
    blended[field] = Math.round(sum);
  });

  ["min", "default", "max"].forEach((k) => {
    const sum = valid.reduce((acc, e) => acc + e.genre.suggestedBpm[k] * (e.weight / totalWeight), 0);
    blended.suggestedBpm[k] = Math.round(sum);
  });

  return blended;
}
