/**
 * MAGNUS OPUS — Musical Intelligence Score (MIS)
 * Avaliador matemático independente (0–100) com pesos configuráveis por instrumento,
 * justificativas, problemas, recomendações, teto anti-mascaramento e alertas.
 *
 * Aviso: a pontuação é uma estimativa heurística de coerência estrutural e usabilidade,
 * não uma garantia de agradabilidade subjetiva para todos os ouvintes.
 */

import { isMidiInScale } from "../theory/scales.js";

export const DEFAULT_MIS_WEIGHTS = Object.freeze({
  lead: Object.freeze({
    harmony: 0.2,
    melody: 0.2,
    rhythm: 0.15,
    duration: 0.1,
    motif: 0.15,
    contour: 0.1,
    style: 0.1
  }),
  bass: Object.freeze({
    harmony: 0.2,
    groove: 0.25,
    duration: 0.15,
    pattern: 0.15,
    contour: 0.1,
    style: 0.15
  }),
  arp: Object.freeze({
    harmony: 0.25,
    rhythm: 0.25,
    duration: 0.15,
    pattern: 0.2,
    style: 0.15
  }),
  pad: Object.freeze({
    harmony: 0.4,
    duration: 0.3,
    contour: 0.15,
    style: 0.15
  }),
  pluck: Object.freeze({
    harmony: 0.2,
    rhythm: 0.25,
    duration: 0.15,
    motif: 0.25,
    style: 0.15
  })
});

function clamp(val, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(val)));
}

/**
 * Classificação oficial do MIS.
 */
export function classifyMIS(score) {
  const s = clamp(score);
  if (s >= 90) {
    return { label: "Excelente", tier: "excellent", color: "#2dd483", warning: null, severe: false };
  }
  if (s >= 80) {
    return { label: "Muito boa", tier: "great", color: "#58d68d", warning: null, severe: false };
  }
  if (s >= 70) {
    return { label: "Usável", tier: "usable", color: "#86a0ff", warning: null, severe: false };
  }
  if (s >= 50) {
    return {
      label: "Problemática",
      tier: "problematic",
      color: "#f5b942",
      warning: "Melodia provavelmente merda.",
      severe: false
    };
  }
  return {
    label: "Muito ruim",
    tier: "bad",
    color: "#f25f5c",
    warning: "Melodia provavelmente merda. Atenção: problemas graves detectados.",
    severe: true
  };
}

function extractMetrics(notes, bars = 4) {
  const totalBeats = Math.max(4, (Number(bars) || 4) * 4);
  if (!Array.isArray(notes) || notes.length === 0) {
    return { empty: true, count: 0, totalBeats };
  }

  const sorted = [...notes].sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);
  const midis = sorted.map((n) => n.midi);
  const durations = sorted.map((n) => n.durationBeats);

  const avgDuration = durations.reduce((a, b) => a + b, 0) / sorted.length;
  const shortCount = sorted.filter((n) => n.durationBeats <= 0.26).length;
  const mediumCount = sorted.filter((n) => n.durationBeats > 0.26 && n.durationBeats < 1).length;
  const longCount = sorted.filter((n) => n.durationBeats >= 1).length;

  const shortRatio = shortCount / sorted.length;
  const coveredBeats = Math.min(totalBeats, durations.reduce((a, b) => a + b, 0));
  const restRatio = Math.max(0, 1 - coveredBeats / totalBeats);

  const intervals = [];
  let stepwise = 0;
  let leaps = 0;
  let largeLeaps = 0;
  let consecutiveLeaps = 0;
  let directionChanges = 0;
  let prevDir = 0;

  for (let i = 1; i < sorted.length; i++) {
    const diff = sorted[i].midi - sorted[i - 1].midi;
    const abs = Math.abs(diff);
    intervals.push(abs);
    if (abs <= 2) stepwise += 1;
    if (abs >= 5) leaps += 1;
    if (abs >= 10) largeLeaps += 1;
    if (i >= 2 && abs >= 5 && intervals[i - 2] >= 5) consecutiveLeaps += 1;

    const dir = diff === 0 ? 0 : diff > 0 ? 1 : -1;
    if (dir !== 0 && prevDir !== 0 && dir !== prevDir) directionChanges += 1;
    if (dir !== 0) prevDir = dir;
  }

  const uniqueDurations = new Set(durations.map((d) => Math.round(d * 100))).size;
  const uniquePitches = new Set(midis).size;
  const range = Math.max(...midis) - Math.min(...midis);

  const strongBeats = sorted.filter((n) => Math.abs(n.startBeat % 1) < 0.08).length;
  const offbeats = sorted.filter((n) => Math.abs((n.startBeat % 0.5) - 0.25) < 0.08).length;

  // Similaridade rítmica entre compassos (identificação de motivos/padrões)
  const barSignatures = [];
  for (let b = 0; b < bars; b++) {
    const sig = sorted
      .filter((n) => n.startBeat >= b * 4 && n.startBeat < (b + 1) * 4)
      .map((n) => Math.round((n.startBeat - b * 4) * 4))
      .join(",");
    barSignatures.push(sig);
  }
  const uniqueBarSigs = new Set(barSignatures.filter(Boolean)).size;
  const repetitionRatio = bars > 1 ? 1 - Math.max(0, uniqueBarSigs - 1) / Math.max(1, bars - 1) : 0.7;

  // Detecta contorno simplificado
  const third = Math.max(1, Math.floor(sorted.length / 3));
  const avgStart = sorted.slice(0, third).reduce((a, n) => a + n.midi, 0) / third;
  const avgMid = sorted.slice(third, third * 2).reduce((a, n) => a + n.midi, 0) / Math.max(1, sorted.slice(third, third * 2).length);
  const avgEnd = sorted.slice(-third).reduce((a, n) => a + n.midi, 0) / third;

  let contourName = "Estático";
  if (avgMid > avgStart + 1.5 && avgMid > avgEnd + 1.5) contourName = "Arco";
  else if (avgEnd > avgStart + 2.5) contourName = "Ascendente";
  else if (avgStart > avgEnd + 2.5) contourName = "Descendente";
  else if (directionChanges >= Math.max(2, sorted.length * 0.35)) contourName = "Ondulante";

  return {
    empty: false,
    count: sorted.length,
    totalBeats,
    avgDuration: Number(avgDuration.toFixed(3)),
    shortCount,
    mediumCount,
    longCount,
    shortRatio: Number(shortRatio.toFixed(3)),
    restRatio: Number(restRatio.toFixed(3)),
    stepwiseRatio: intervals.length ? stepwise / intervals.length : 1,
    leapRatio: intervals.length ? leaps / intervals.length : 0,
    largeLeaps,
    consecutiveLeaps,
    directionChanges,
    uniqueDurations,
    uniquePitches,
    range,
    strongBeatRatio: strongBeats / sorted.length,
    syncopationRatio: offbeats / sorted.length,
    repetitionRatio: Number(repetitionRatio.toFixed(3)),
    contourName,
    outOfScaleCount: 0,
    notes: sorted
  };
}

function makeCriterion(name, score, weight, justification, issues = [], recommendations = []) {
  return {
    name,
    score: clamp(score),
    weight,
    justification,
    issues,
    recommendations
  };
}

/**
 * Avalia uma faixa usando o Musical Intelligence Score (MIS).
 *
 * @param {object} params
 * @param {"lead"|"bass"|"arp"|"pad"|"pluck"} params.instrument
 * @param {Array<object>} params.notes
 * @param {string} [params.root="A"]
 * @param {string} [params.scaleId="minor"]
 * @param {number} [params.bars=4]
 * @param {number} [params.bpm=128]
 * @param {string} [params.genre="dark-techno"]
 * @param {object} [params.weightsOverride=null]
 */
export function evaluateMIS({
  instrument = "lead",
  notes = [],
  root = "A",
  scaleId = "minor",
  bars = 4,
  bpm = 128,
  genre = "dark-techno",
  weightsOverride = null
}) {
  const m = extractMetrics(notes, bars);
  const alerts = [];
  const positives = [];
  const recommendations = [];

  if (m.empty) {
    return {
      instrument,
      score: 0,
      classification: classifyMIS(0),
      criteria: {},
      positives: [],
      issues: ["Nenhuma nota encontrada para avaliação."],
      recommendations: ["Gere uma nova sequência antes de avaliar."],
      alerts: [{ severity: "critical", message: "Faixa vazia." }],
      stats: m,
      disclaimer: "Estimativa heurística de coerência estrutural; a avaliação final é auditiva."
    };
  }

  const outOfScale = m.notes.filter((n) => !isMidiInScale(n.midi, root, scaleId)).length;
  m.outOfScaleCount = outOfScale;
  const outRatio = outOfScale / m.count;

  const rootPc = m.notes[0].midi % 12;
  const rootPresence = m.notes.filter((n) => n.midi % 12 === rootPc).length / m.count;

  const weights = weightsOverride || DEFAULT_MIS_WEIGHTS[instrument] || DEFAULT_MIS_WEIGHTS.lead;
  const criteria = {};
  let severeCap = 100;

  // --- LEAD (7 critérios) ---
  if (instrument === "lead") {
    // A. Coerência harmônica
    let harmScore = 96 - outOfScale * 18 - (outRatio > 0.25 ? 20 : 0);
    const harmIssues = [];
    const harmRecs = [];
    if (outOfScale > 0) {
      harmIssues.push(`${outOfScale} nota(s) fora da escala ${root} ${scaleId}.`);
      harmRecs.push("Verifique a tonalidade/escala global ou reduza dissonâncias não intencionais.");
      if (outRatio > 0.3) severeCap = Math.min(severeCap, 48);
    } else {
      positives.push(`100% das notas respeitam a escala ${root} ${scaleId}.`);
    }
    criteria.harmony = makeCriterion("Coerência Harmônica", harmScore, weights.harmony, "Compatibilidade tonal e presença de notas estáveis.", harmIssues, harmRecs);

    // B. Construção melódica
    let melScore = 94;
    const melIssues = [];
    const melRecs = [];
    if (m.consecutiveLeaps >= 2) {
      melScore -= m.consecutiveLeaps * 8;
      melIssues.push(`${m.consecutiveLeaps} salto(s) grande(s) consecutivo(s).`);
      melRecs.push("Reduza o slider de Saltos Melódicos para aumentar a fluidez.");
    }
    if (m.largeLeaps > Math.max(2, Math.floor(m.count * 0.25))) {
      melScore -= 18;
      melIssues.push("Excesso de saltos amplos sem preparação.");
    }
    if (m.range < 4) {
      melScore -= 20;
      melIssues.push("Extensão melódica muito restrita (< 4 semitons).");
    } else if (m.range > 24) {
      melScore -= 14;
      melIssues.push("Extensão melódica acima de 2 oitavas.");
    } else {
      positives.push(`Extensão equilibrada (${m.range} semitons).`);
    }
    criteria.melody = makeCriterion("Construção Melódica", melScore, weights.melody, "Proporção entre graus conjuntos, saltos e extensão.", melIssues, melRecs);

    // C. Ritmo e groove
    let rhyScore = 92;
    const rhyIssues = [];
    const rhyRecs = [];
    if (m.syncopationRatio > 0.65) {
      rhyScore -= 22;
      rhyIssues.push("Síncopes excessivas sem ancoragem clara no pulso.");
      rhyRecs.push("Aumente a repetição rítmica ou reduza a densidade.");
    }
    if (m.strongBeatRatio < 0.2) {
      rhyScore -= 15;
      rhyIssues.push("Poucos ataques em tempos fortes do compasso.");
    }
    criteria.rhythm = makeCriterion("Ritmo e Groove", rhyScore, weights.rhythm, "Distribuição métrica dos ataques e equilíbrio de síncopes.", rhyIssues, rhyRecs);

    // D. Duração das notas
    let durScore = 94;
    const durIssues = [];
    const durRecs = [];
    if (m.shortRatio > 0.7) {
      durScore -= 38;
      durIssues.push(`Excesso de notas muito curtas (${Math.round(m.shortRatio * 100)}% <= 1/16).`);
      durRecs.push("Aumente o controle Duração Média para criar frases mais expressivas.");
      severeCap = Math.min(severeCap, 58);
    } else if (m.shortRatio > 0.45) {
      durScore -= 16;
      durIssues.push("Proporção elevada de notas curtas.");
    } else {
      positives.push(`Duração média natural (${m.avgDuration} beats).`);
    }
    if (m.restRatio < 0.08) {
      durScore -= 18;
      durIssues.push("Quase nenhuma pausa/respiração musical.");
      durRecs.push("Aumente o controle Quantidade de Pausas.");
    }
    criteria.duration = makeCriterion("Duração das Notas", durScore, weights.duration, "Equilíbrio entre notas curtas, médias, longas e pausas.", durIssues, durRecs);

    // E. Desenvolvimento de motivos
    let motifScore = 88;
    const motifIssues = [];
    const motifRecs = [];
    if (m.repetitionRatio < 0.25) {
      motifScore -= 32;
      motifIssues.push("Baixa repetição entre compassos (ideia pouco reconhecível).");
      motifRecs.push("Aumente Repetição de Motivos para dar identidade à melodia.");
    } else if (m.repetitionRatio > 0.95 && bars >= 4) {
      motifScore -= 14;
      motifIssues.push("Repetição excessivamente mecânica sem variação.");
      motifRecs.push("Aumente um pouco o slider de Variação.");
    } else {
      positives.push(`Bom equilíbrio entre repetição e variação (${Math.round(m.repetitionRatio * 100)}%).`);
    }
    criteria.motif = makeCriterion("Desenvolvimento de Motivos", motifScore, weights.motif, "Identidade recorrente com variações ao longo da frase.", motifIssues, motifRecs);

    // F. Contorno melódico
    let contScore = m.contourName === "Estático" && m.range < 5 ? 62 : 90;
    const contIssues = [];
    if (m.directionChanges > m.count * 0.7) {
      contScore -= 22;
      contIssues.push("Mudanças bruscas de direção em excesso (zigue-zague sem trajetória).");
    } else {
      positives.push(`Contorno identificável (${m.contourName}).`);
    }
    criteria.contour = makeCriterion("Contorno Melódico", contScore, weights.contour, `Trajetória detectada: ${m.contourName}.`, contIssues, []);

    // G. Adequação estilística
    let styleScore = 88;
    if (bpm >= 140 && m.avgDuration > 2.2) styleScore -= 12;
    if (bpm <= 118 && m.shortRatio > 0.65) styleScore -= 15;
    criteria.style = makeCriterion("Adequação Estilística", styleScore, weights.style, `Compatibilidade geral para ${genre} a ${bpm} BPM.`, [], []);
  } else {
    // --- BASS (6 critérios) ---
    let harmScore = 96 - outOfScale * 18;
    const harmIssues = [];
    if (outOfScale > 0) {
      harmIssues.push(`${outOfScale} nota(s) fora da escala ${root} ${scaleId}.`);
      if (outRatio > 0.3) severeCap = Math.min(severeCap, 48);
    }
    if (rootPresence < 0.25) {
      harmScore -= 20;
      harmIssues.push("Pouca presença de notas fundamentais no baixo.");
    } else {
      positives.push("Boa ancoragem na fundamental.");
    }
    criteria.harmony = makeCriterion("Coerência Harmônica", harmScore, weights.harmony, "Estabilidade harmônica e uso de fundamentais.", harmIssues, []);

    let grooveScore = 92;
    const grooveIssues = [];
    if (m.syncopationRatio > 0.65) {
      grooveScore -= 22;
      grooveIssues.push("Sincopação excessiva prejudicando o groove.");
    }
    if (m.strongBeatRatio < 0.25) {
      grooveScore -= 12;
      grooveIssues.push("Pouca marcação nos tempos fortes.");
    }
    criteria.groove = makeCriterion("Groove e Bateria", grooveScore, weights.groove, "Relação rítmica com o pulso e com o Kick.", grooveIssues, []);

    let durScore = 94;
    const durIssues = [];
    const durRecs = [];
    if (m.shortRatio > 0.72 && genre !== "psytrance") {
      durScore -= 38;
      durIssues.push(`Bass excessivamente fragmentado (${Math.round(m.shortRatio * 100)}% notas <= 1/16).`);
      durRecs.push("Aumente Sustentação e reduza Fragmentação.");
      severeCap = Math.min(severeCap, 58);
    } else {
      positives.push(`Articulação consistente (${m.avgDuration} beats médios).`);
    }
    criteria.duration = makeCriterion("Duração e Articulação", durScore, weights.duration, "Proporção entre notas sustentadas, médias e curtas.", durIssues, durRecs);

    let patScore = 90;
    const patIssues = [];
    if (m.repetitionRatio < 0.3) {
      patScore -= 26;
      patIssues.push("Falta de padrão repetível entre os compassos.");
    }
    criteria.pattern = makeCriterion("Construção de Padrões", patScore, weights.pattern, "Consistência e repetição inteligente do groove.", patIssues, []);

    let contScore = 90;
    const contIssues = [];
    if (m.range > 20) {
      contScore -= 18;
      contIssues.push("Extensão de oitavas excessiva para um Bass.");
    }
    criteria.contour = makeCriterion("Contorno e Movimentação", contScore, weights.contour, `Trajetória ${m.contourName} com extensão de ${m.range} semitons.`, contIssues, []);

    let styleScore = 90;
    if (genre === "psytrance" && m.avgDuration > 1.2) styleScore -= 18;
    criteria.style = makeCriterion("Adequação Estilística", styleScore, weights.style, `Equilíbrio para ${genre} a ${bpm} BPM.`, [], []);
  }

  // Consolidação ponderada com teto anti-mascaramento
  let weightedSum = 0;
  let weightTotal = 0;
  const allIssues = [];

  Object.values(criteria).forEach((c) => {
    weightedSum += c.score * c.weight;
    weightTotal += c.weight;
    c.issues.forEach((msg) => allIssues.push(msg));
    c.recommendations.forEach((msg) => recommendations.push(msg));
  });

  const rawScore = weightTotal > 0 ? weightedSum / weightTotal : 0;
  const finalScore = clamp(Math.min(rawScore, severeCap));
  const classification = classifyMIS(finalScore);

  if (finalScore < 50) {
    alerts.push({ severity: "critical", message: "Problemas graves detectados — recomenda-se regenerar." });
  } else if (finalScore < 70) {
    alerts.push({ severity: "warning", message: "Qualidade abaixo do ideal (MIS < 70)." });
  }

  return {
    instrument,
    score: finalScore,
    classification,
    criteria,
    positives,
    issues: allIssues,
    recommendations,
    alerts,
    stats: m,
    disclaimer: "Estimativa heurística de coerência estrutural; a avaliação final é auditiva."
  };
}
