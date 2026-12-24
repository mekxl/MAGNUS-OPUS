/**
 * MAGNUS OPUS — Painel Interativo de Lead (com (?), MIS e ACELERAR) + Compatibilidade
 */

import { createCard } from "./ui/card.js";
import { createButton } from "./ui/button.js";
import { createSlider } from "./ui/slider.js";
import { createSelectField } from "./ui/selectField.js";
import { createMessage } from "./ui/message.js";
import { midiToNote } from "../engines/theory/notes.js";
import { LEAD_STYLES, LEAD_ALGORITHMS, CONTOUR_TYPES } from "../generators/leadGenerator.js";
import { ACCELERATE_INTENSITIES } from "../engines/composition/accelerateEngine.js";
import { renderMISCard } from "./misCard.js";

function withHelp(fieldEl, text) {
  const label = fieldEl.querySelector("label");
  if (label && text) {
    const tip = document.createElement("span");
    tip.className = "help-tip";
    tip.tabIndex = 0;
    tip.textContent = "?";
    tip.setAttribute("data-tip", text);
    tip.setAttribute("aria-label", text);
    label.appendChild(tip);
  }
  return fieldEl;
}

function renderLeadPreview(track) {
  const container = document.createElement("div");
  if (!track || !track.notes || track.notes.length === 0) {
    container.appendChild(createMessage({ text: "Clique em Gerar para criar uma frase de Lead com contorno, pausas e desenvolvimento.", type: "info" }));
    return container;
  }

  const firstBarNotes = track.notes.filter((n) => n.startBeat < 4);
  const pool = firstBarNotes.length > 0 ? firstBarNotes : track.notes;
  const uniqueMidis = [...new Set(pool.map((n) => n.midi))].sort((a, b) => b - a).slice(0, 8);

  const meta = document.createElement("div");
  meta.className = "visualizer-meta";
  meta.innerHTML = `<span>Melodia Lead — 1º compasso (azul = original · verde = acelerado)</span><span>Total: ${track.notes.length} notas</span>`;
  container.appendChild(meta);

  const grid = document.createElement("div");
  grid.className = "visualizer-grid";

  uniqueMidis.forEach((midi) => {
    const label = document.createElement("div");
    label.className = "grid-row-label";
    label.textContent = midiToNote(midi);
    grid.appendChild(label);

    for (let step = 0; step < 16; step++) {
      const cellStart = step * 0.25;
      const cellEnd = cellStart + 0.25;
      const matches = pool.filter(
        (n) => n.midi === midi && n.startBeat <= cellEnd - 0.05 && n.startBeat + n.durationBeats > cellStart + 0.04
      );
      const cell = document.createElement("div");
      const classes = ["grid-cell"];
      if (step % 4 === 0) classes.push("is-beat");
      if (matches.length > 0) {
        const hasAccel = matches.some((n) => n.source === "accelerate");
        classes.push(hasAccel ? "is-accel-note" : "is-active-note");
      }
      cell.className = classes.join(" ");
      grid.appendChild(cell);
    }
  });

  container.appendChild(grid);
  return container;
}

function renderCompatibilityCard(report) {
  const body = document.createElement("div");
  body.className = "control-stack";
  if (!report || !report.ready) {
    body.appendChild(createMessage({ text: report?.summary || "Gere ao menos duas camadas para ver a análise.", type: "info" }));
  } else {
    report.checks.forEach((item) => {
      const row = document.createElement("div");
      row.className = `inline-message ${item.status === "ok" ? "is-info" : ""}`;
      row.style.borderLeft = item.status === "ok" ? "3px solid #2dd483" : "3px solid #f5b942";
      row.innerHTML = `<span class="inline-message-icon">${item.status === "ok" ? "✓" : "!"}</span><span><strong>${item.label}:</strong> ${item.detail}</span>`;
      body.appendChild(row);
    });
  }
  return createCard({ title: "Compatibilidade: Bass · Sub Bass · Lead", tag: report?.ready ? report.summary : "AGUARDANDO", children: [body] });
}

export function renderLeadWorkspace(container, params, result, isLocked, compatibilityReport, globalConfig, callbacks, accelState = {}) {
  container.innerHTML = "";

  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `
    <span class="workspace-kicker">Aba 02 · Melodia · Motor Inteligente</span>
    <h2>Lead</h2>
    <p>Frases melódicas com contorno, pausas, avaliação MIS, <strong>ACELERAR</strong> não destrutivo e exportação em <code>Lead.mid</code>.</p>
  `;

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";
  actionBar.appendChild(createButton({ label: isLocked ? "Travado (Lock)" : "Travar", variant: "ghost", className: isLocked ? "is-locked-btn" : "", onClick: () => callbacks.onToggleLock() }));
  actionBar.appendChild(createButton({ label: "Gerar", variant: "primary", disabled: isLocked, onClick: () => callbacks.onGenerate() }));
  actionBar.appendChild(createButton({ label: "Regenerar", variant: "secondary", disabled: isLocked, onClick: () => callbacks.onRegenerate() }));
  actionBar.appendChild(createButton({ label: "Baixar Lead.mid", variant: "secondary", disabled: !result, onClick: () => callbacks.onDownload() }));
  headerCard.append(titleGroup, actionBar);

  // Barra ACELERAR
  const accelBar = document.createElement("div");
  accelBar.className = "accel-bar";
  const accelSelect = document.createElement("select");
  accelSelect.className = "pr-select";
  Object.values(ACCELERATE_INTENSITIES).forEach((item) => {
    const opt = document.createElement("option");
    opt.value = item.id;
    opt.textContent = item.name;
    if ((accelState.intensity || "moderado") === item.id) opt.selected = true;
    accelSelect.appendChild(opt);
  });
  accelSelect.addEventListener("change", () => callbacks.onChangeAccelIntensity?.(accelSelect.value));

  accelBar.appendChild(createButton({ label: "ACELERAR", variant: "primary", className: "transport-btn", disabled: !result || isLocked, onClick: () => callbacks.onAccelerate?.() }));
  accelBar.appendChild(accelSelect);
  if (accelState.isAccelerated) {
    accelBar.appendChild(createButton({ label: "Original", variant: "ghost", className: "transport-btn", onClick: () => callbacks.onRestoreOriginal?.() }));
    const info = document.createElement("span");
    info.style.cssText = "font-size:0.78rem;color:#2dd483;font-family:ui-monospace,monospace;";
    info.textContent = `+${accelState.addedCount || 0} notas · MIS ${accelState.originalScore ?? "?"} → ${result?.mis?.score ?? "?"}`;
    accelBar.appendChild(info);
  }

  const grid = document.createElement("div");
  grid.className = "controls-grid";
  grid.appendChild(withHelp(createSelectField({ id: "lead-style", label: "Estilo Musical", options: Object.values(LEAD_STYLES).map((s) => ({ value: s.id, label: s.name })), value: params.style, onChange: (v) => callbacks.onChangeParam("style", v) }), "Ajusta a força (velocity) e a oitava natural da melodia."));
  grid.appendChild(withHelp(createSelectField({ id: "lead-algorithm", label: "Algoritmo Melódico", options: Object.entries(LEAD_ALGORITHMS).map(([value, label]) => ({ value, label })), value: params.algorithm, onChange: (v) => callbacks.onChangeParam("algorithm", v) }), "Define a estrutura da frase: motivo e resposta, pergunta e resposta (com pausas), hook crescente ou loop hipnótico."));
  grid.appendChild(withHelp(createSelectField({ id: "lead-contour", label: "Contorno Melódico", options: Object.entries(CONTOUR_TYPES).map(([value, label]) => ({ value, label })), value: params.contour || "arch", onChange: (v) => callbacks.onChangeParam("contour", v) }), "Desenha a curva das notas: Arco sobe e desce; Ascendente gera tensão; Descendente soa mais sombrio."));
  grid.appendChild(withHelp(createSelectField({ id: "lead-bars", label: "Compassos", options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })), value: String(params.bars), onChange: (v) => callbacks.onChangeParam("bars", Number(v)) }), "Duração total da frase. 4 Bars costuma dar o melhor desenvolvimento."));

  grid.appendChild(withHelp(createSlider({ id: "lead-density", label: "Densidade", value: params.density, unit: "%", onChange: (v) => callbacks.onChangeParam("density", v) }), "Quantidade de notas da frase. Se estiver corrido demais, reduza para 30%–45%."));
  grid.appendChild(withHelp(createSlider({ id: "lead-avg-dur", label: "Duração Média", value: params.avgDuration ?? 62, unit: "%", onChange: (v) => callbacks.onChangeParam("avgDuration", v) }), "Mais alto = notas longas e expressivas; mais baixo = notas curtas e rápidas."));
  grid.appendChild(withHelp(createSlider({ id: "lead-rests", label: "Quantidade de Pausas", value: params.rests ?? 35, unit: "%", onChange: (v) => callbacks.onChangeParam("rests", v) }), "Controla os silêncios entre motivos para a melodia respirar e soar mais humana."));
  grid.appendChild(withHelp(createSlider({ id: "lead-range", label: "Extensão (Semitons)", min: 7, max: 24, value: params.range, unit: "st", onChange: (v) => callbacks.onChangeParam("range", v) }), "Distância máxima entre a nota mais grave e a mais aguda (12st = 1 oitava)."));
  grid.appendChild(withHelp(createSlider({ id: "lead-leaps", label: "Saltos Melódicos", value: params.leaps, unit: "%", onChange: (v) => callbacks.onChangeParam("leaps", v) }), "Chance de pular notas da escala em vez de andar em degraus. Baixo = mais suave; alto = mais dramático."));
  grid.appendChild(withHelp(createSlider({ id: "lead-motif-rep", label: "Repetição de Motivos", value: params.motifRepetition, unit: "%", onChange: (v) => callbacks.onChangeParam("motifRepetition", v) }), "Garante que a ideia principal do 1º compasso seja reconhecível nos seguintes."));
  grid.appendChild(withHelp(createSlider({ id: "lead-variation", label: "Variação", value: params.variation, unit: "%", onChange: (v) => callbacks.onChangeParam("variation", v) }), "Modificações sutis de ritmo ou nota nas repetições para manter o interesse."));
  grid.appendChild(withHelp(createSlider({ id: "lead-complexity", label: "Complexidade", value: params.complexity, unit: "%", onChange: (v) => callbacks.onChangeParam("complexity", v) }), "Mistura de notas de passagem e transformações nas frases."));

  const controlsCard = createCard({ title: "Controles do Lead", tag: isLocked ? "TRAVADO" : `${globalConfig.root} · ${globalConfig.bpm} BPM`, children: [grid] });

  const infoRow = document.createElement("div");
  infoRow.className = "gen-info-row";
  if (result) {
    infoRow.innerHTML = `<span class="panel-tag">Dur. média: ${result.meta.avgDuration} beats</span><span class="panel-tag">Faixa: ${result.meta.noteRange}</span><span class="panel-tag">Seed: ${result.meta.seed}</span>`;
  }

  const visCard = createCard({
    title: "Visualização — Lead",
    tag: result ? `${result.meta.noteCount} NOTAS` : "VAZIO",
    children: [result ? infoRow : null, accelBar, renderLeadPreview(result?.track)]
  });

  container.append(
    headerCard,
    controlsCard,
    visCard,
    renderMISCard(result?.mis, { onRegenerate: isLocked ? null : () => callbacks.onRegenerate() }),
    renderCompatibilityCard(compatibilityReport)
  );
}
