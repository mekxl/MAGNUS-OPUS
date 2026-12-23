/**
 * MAGNUS OPUS — Verificador de Compatibilidade (Sessão 5.4)
 * Analisa Bass, Sub Bass e Lead lado a lado sem modificar nenhum deles.
 */

import { isMidiInScale } from "./scales.js";
import { midiToNote } from "./notes.js";

function getRange(result) {
  if (!result?.track?.notes?.length) return null;
  const midis = result.track.notes.map((n) => n.midi);
  return { min: Math.min(...midis), max: Math.max(...midis) };
}

function countOutOfScale(result, root, scaleId) {
  if (!result?.track?.notes?.length) return 0;
  return result.track.notes.filter((n) => !isMidiInScale(n.midi, root, scaleId)).length;
}

/**
 * Executa a verificação completa entre as camadas disponíveis.
 */
export function checkLayersCompatibility({ bass, subBass, lead, globalConfig }) {
  const checks = [];
  const layers = [
    { id: "Bass", data: bass },
    { id: "Sub Bass", data: subBass },
    { id: "Lead", data: lead }
  ].filter((l) => Boolean(l.data));

  if (layers.length < 2) {
    return {
      ready: false,
      summary: "Gere pelo menos 2 camadas (entre Bass, Sub Bass e Lead) para analisar a compatibilidade.",
      checks: []
    };
  }

  // 1. Tonalidade e Escala
  const keyMismatch = layers.some(
    (l) => l.data.meta.root !== globalConfig.root || l.data.meta.scaleId !== globalConfig.scale
  );
  let outOfScaleTotal = 0;
  layers.forEach((l) => {
    outOfScaleTotal += countOutOfScale(l.data, globalConfig.root, globalConfig.scale);
  });
  checks.push({
    label: "Tonalidade e Escala",
    status: !keyMismatch && outOfScaleTotal === 0 ? "ok" : "warn",
    detail:
      !keyMismatch && outOfScaleTotal === 0
        ? `Todas as camadas em ${globalConfig.root} (${globalConfig.scale}) sem notas fora da escala.`
        : `Diferença detectada (${outOfScaleTotal} nota(s) fora da escala global atual).`
  });

  // 2. Quantidade de compassos e sincronização
  const barCounts = [...new Set(layers.map((l) => l.data.meta.bars))];
  const bpmCounts = [...new Set(layers.map((l) => l.data.meta.bpm))];
  checks.push({
    label: "Compassos e Sincronização",
    status: barCounts.length === 1 && bpmCounts.length === 1 ? "ok" : "warn",
    detail:
      barCounts.length === 1 && bpmCounts.length === 1
        ? `Todas alinhadas em ${barCounts[0]} compasso(s) a ${bpmCounts[0]} BPM.`
        : `Compassos: [${barCounts.join(", ")}] · BPM: [${bpmCounts.join(", ")}].`
  });

  // 3. Distribuição de oitavas e conflitos melódicos
  const bassRange = getRange(bass);
  const subRange = getRange(subBass);
  const leadRange = getRange(lead);

  if (bassRange && leadRange) {
    const overlap = leadRange.min <= bassRange.max;
    checks.push({
      label: "Separação Bass vs Lead",
      status: overlap ? "warn" : "ok",
      detail: overlap
        ? `Sobreposição leve (${midiToNote(leadRange.min)} ≤ ${midiToNote(bassRange.max)}). Suba a oitava do Lead ou baixe o Bass.`
        : `Separação limpa: Bass (${midiToNote(bassRange.min)}–${midiToNote(bassRange.max)}) e Lead (${midiToNote(leadRange.min)}–${midiToNote(leadRange.max)}).`
    });
  }

  if (subRange && leadRange) {
    const safe = leadRange.min - subRange.max >= 12;
    checks.push({
      label: "Separação Sub Bass vs Lead",
      status: safe ? "ok" : "warn",
      detail: safe
        ? `Folga de mais de 1 oitava entre Sub (${midiToNote(subRange.max)}) e Lead (${midiToNote(leadRange.min)}).`
        : `Distância curta entre Sub Bass e Lead.`
    });
  }

  // 4. Coerência rítmica (ataques simultâneos no tempo 1)
  const hasDownbeat = layers.every((l) =>
    l.data.track.notes.some((n) => Math.abs(n.startBeat % 4) < 0.1)
  );
  checks.push({
    label: "Coerência Rítmica",
    status: hasDownbeat ? "ok" : "warn",
    detail: hasDownbeat
      ? "Todas as camadas ancoram corretamente no início dos compassos."
      : "Alguma camada entra apenas em contratempo (verifique no FL Studio se é intencional)."
  });

  const okCount = checks.filter((c) => c.status === "ok").length;
  return {
    ready: true,
    summary: `${okCount}/${checks.length} verificações OK`,
    checks
  };
}
