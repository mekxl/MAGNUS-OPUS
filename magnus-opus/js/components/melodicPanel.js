/**
 * MAGNUS OPUS — Painel Unificado para Pad, Pluck, Arp, Chord/Stab e Synth
 */

import { createCard } from "./ui/card.js";
import { createButton } from "./ui/button.js";
import { createSlider } from "./ui/slider.js";
import { createSelectField } from "./ui/selectField.js";
import { createMessage } from "./ui/message.js";
import { midiToNote } from "../engines/theory/notes.js";

function renderPreview(track, titleText) {
  const container = document.createElement("div");
  if (!track || !track.notes || track.notes.length === 0) {
    container.appendChild(createMessage({ text: "Clique em Gerar para criar a sequência.", type: "info" }));
    return container;
  }

  const firstBar = track.notes.filter((n) => n.startBeat < 4);
  const pool = firstBar.length > 0 ? firstBar : track.notes;
  const uniqueMidis = [...new Set(pool.map((n) => n.midi))].sort((a, b) => b - a).slice(0, 8);

  const meta = document.createElement("div");
  meta.className = "visualizer-meta";
  meta.innerHTML = `<span>${titleText} — 1º compasso (16 steps)</span><span>Total gerado: ${track.notes.length} notas</span>`;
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
      const hasNote = pool.some(
        (n) => n.midi === midi && n.startBeat >= cellStart - 0.05 && n.startBeat < cellEnd - 0.05
      );
      const cell = document.createElement("div");
      const cls = ["grid-cell"];
      if (step % 4 === 0) cls.push("is-beat");
      if (hasNote) cls.push("is-active-note");
      cell.className = cls.join(" ");
      grid.appendChild(cell);
    }
  });

  container.appendChild(grid);
  return container;
}

export function renderMelodicWorkspace(container, config, params, result, isLocked, globalConfig, callbacks) {
  container.innerHTML = "";

  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `
    <span class="workspace-kicker">Aba ${config.indexLabel} · ${config.role}</span>
    <h2>${config.name}</h2>
    <p>${config.description} Exportação: <code>${config.fileName}</code>.</p>
  `;

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";
  actionBar.appendChild(
    createButton({
      label: isLocked ? "Travado (Lock)" : "Travar",
      variant: "ghost",
      className: isLocked ? "is-locked-btn" : "",
      onClick: () => callbacks.onToggleLock()
    })
  );
  actionBar.appendChild(createButton({ label: "Gerar", variant: "primary", disabled: isLocked, onClick: () => callbacks.onGenerate() }));
  actionBar.appendChild(createButton({ label: "Regenerar", variant: "secondary", disabled: isLocked, onClick: () => callbacks.onRegenerate() }));
  actionBar.appendChild(createButton({ label: `Baixar ${config.fileName}`, variant: "secondary", disabled: !result, onClick: () => callbacks.onDownload() }));

  headerCard.appendChild(titleGroup);
  headerCard.appendChild(actionBar);

  const grid = document.createElement("div");
  grid.className = "controls-grid";

  config.controls.forEach((ctrl) => {
    const id = `${config.id}-${ctrl.id}`;
    if (ctrl.type === "select") {
      grid.appendChild(
        createSelectField({
          id,
          label: ctrl.label,
          options: ctrl.options,
          value: String(params[ctrl.id]),
          onChange: (v) => callbacks.onChangeParam(ctrl.id, ctrl.isNumber ? Number(v) : v)
        })
      );
    } else {
      grid.appendChild(
        createSlider({
          id,
          label: ctrl.label,
          min: ctrl.min ?? 0,
          max: ctrl.max ?? 100,
          value: Number(params[ctrl.id]),
          unit: ctrl.unit || "",
          onChange: (v) => callbacks.onChangeParam(ctrl.id, v)
        })
      );
    }
  });

  const controlsCard = createCard({
    title: `Controles de ${config.name}`,
    tag: isLocked ? "TRAVADO" : `${globalConfig.root} · ${globalConfig.bpm} BPM`,
    children: [grid]
  });

  const infoRow = document.createElement("div");
  infoRow.className = "gen-info-row";
  if (result) {
    const tags = [`Faixa: ${result.meta.noteRange}`, `Seed: ${result.meta.seed}`];
    if (result.meta.romanSequence) tags.unshift(result.meta.romanSequence);
    if (result.meta.atmosphereName) tags.unshift(result.meta.atmosphereName);
    if (result.meta.directionName) tags.unshift(result.meta.directionName);
    if (result.meta.genreName) tags.unshift(result.meta.genreName);
    if (result.meta.modeName) tags.unshift(result.meta.modeName);
    infoRow.innerHTML = tags.map((t) => `<span class="panel-tag">${t}</span>`).join("");
  }

  const visCard = createCard({
    title: `Visualização — ${config.name}`,
    tag: result ? `${result.meta.noteCount} NOTAS` : "VAZIO",
    children: [result ? infoRow : null, renderPreview(result?.track, config.name)]
  });

  container.appendChild(headerCard);
  container.appendChild(controlsCard);
  container.appendChild(visCard);
}
