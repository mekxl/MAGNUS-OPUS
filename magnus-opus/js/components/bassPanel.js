/**
 * MAGNUS OPUS — Painel Interativo de Bass (Reconstruído) e Sub Bass
 */

import { createCard } from "./ui/card.js";
import { createButton } from "./ui/button.js";
import { createSlider } from "./ui/slider.js";
import { createSelectField } from "./ui/selectField.js";
import { createMessage } from "./ui/message.js";
import { midiToNote } from "../engines/theory/notes.js";
import { BASS_GENRES, BASS_ALGORITHMS, KICK_INTERACTION_MODES } from "../generators/bassGenerator.js";
import { SUB_BASS_MODES } from "../generators/subBassGenerator.js";

function renderPianoRollPreview(track, titleText, emptyText) {
  const container = document.createElement("div");
  if (!track || !track.notes || track.notes.length === 0) {
    container.appendChild(createMessage({ text: emptyText, type: "info" }));
    return container;
  }

  const firstBarNotes = track.notes.filter((n) => n.startBeat < 4);
  const pool = firstBarNotes.length > 0 ? firstBarNotes : track.notes;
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
        (n) => n.midi === midi && n.startBeat <= cellEnd - 0.05 && n.startBeat + n.durationBeats > cellStart + 0.04
      );
      const cell = document.createElement("div");
      const classes = ["grid-cell"];
      if (step % 4 === 0) classes.push("is-beat");
      if (hasNote) classes.push("is-active-note");
      cell.className = classes.join(" ");
      grid.appendChild(cell);
    }
  });

  container.appendChild(grid);
  return container;
}

export function renderBassWorkspace(container, params, result, globalConfig, callbacks) {
  container.innerHTML = "";

  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `
    <span class="workspace-kicker">Aba 07 · Graves · Motor Inteligente</span>
    <h2>Bass</h2>
    <p>Frases contínuas com motivos, avaliação de candidatos, sustentação real e exportação em <code>Bass.mid</code>.</p>
  `;

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";
  actionBar.appendChild(createButton({ label: "Gerar", variant: "primary", onClick: () => callbacks.onGenerate() }));
  actionBar.appendChild(createButton({ label: "Regenerar", variant: "secondary", onClick: () => callbacks.onRegenerate() }));
  actionBar.appendChild(createButton({ label: "Baixar Bass.mid", variant: "secondary", disabled: !result, onClick: () => callbacks.onDownload() }));
  headerCard.append(titleGroup, actionBar);

  const grid = document.createElement("div");
  grid.className = "controls-grid";

  grid.appendChild(createSelectField({ id: "bass-genre", label: "Gênero", options: Object.values(BASS_GENRES).map((g) => ({ value: g.id, label: g.name })), value: params.genre, onChange: (v) => callbacks.onChangeParam("genre", v) }));
  grid.appendChild(createSelectField({ id: "bass-algorithm", label: "Algoritmo", options: Object.entries(BASS_ALGORITHMS).map(([value, label]) => ({ value, label })), value: params.algorithm, onChange: (v) => callbacks.onChangeParam("algorithm", v) }));
  grid.appendChild(createSelectField({ id: "bass-kick-mode", label: "Interação com Kick", options: Object.entries(KICK_INTERACTION_MODES).map(([value, label]) => ({ value, label })), value: params.kickMode || "independent", onChange: (v) => callbacks.onChangeParam("kickMode", v) }));
  grid.appendChild(createSelectField({ id: "bass-bars", label: "Compassos", options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })), value: String(params.bars), onChange: (v) => callbacks.onChangeParam("bars", Number(v)) }));

  grid.appendChild(createSlider({ id: "bass-sustain", label: "Sustentação", value: params.sustain ?? 60, unit: "%", onChange: (v) => callbacks.onChangeParam("sustain", v) }));
  grid.appendChild(createSlider({ id: "bass-frag", label: "Fragmentação", value: params.fragmentation ?? 25, unit: "%", onChange: (v) => callbacks.onChangeParam("fragmentation", v) }));
  grid.appendChild(createSlider({ id: "bass-density", label: "Densidade", value: params.density, unit: "%", onChange: (v) => callbacks.onChangeParam("density", v) }));
  grid.appendChild(createSlider({ id: "bass-groove", label: "Groove", value: params.groove, unit: "%", onChange: (v) => callbacks.onChangeParam("groove", v) }));
  grid.appendChild(createSlider({ id: "bass-sync", label: "Sincopação", value: params.syncopation, unit: "%", onChange: (v) => callbacks.onChangeParam("syncopation", v) }));
  grid.appendChild(createSlider({ id: "bass-repetition", label: "Repetição", value: params.repetition, unit: "%", onChange: (v) => callbacks.onChangeParam("repetition", v) }));
  grid.appendChild(createSlider({ id: "bass-variation", label: "Variação", value: params.variation, unit: "%", onChange: (v) => callbacks.onChangeParam("variation", v) }));
  grid.appendChild(createSlider({ id: "bass-octave-move", label: "Oitavas", value: params.octaveMove, unit: "%", onChange: (v) => callbacks.onChangeParam("octaveMove", v) }));

  const controlsCard = createCard({ title: "Controles do Bass", tag: `${globalConfig.root} · ${globalConfig.bpm} BPM`, children: [grid] });

  const infoRow = document.createElement("div");
  infoRow.className = "gen-info-row";
  if (result) {
    infoRow.innerHTML = `
      <span class="panel-tag">Score: ${result.meta.score}/100</span>
      <span class="panel-tag">Dur. média: ${result.meta.avgDuration} beats</span>
      <span class="panel-tag">Faixa: ${result.meta.noteRange}</span>
      <span class="panel-tag">Seed: ${result.meta.seed}</span>
    `;
  }

  const visCard = createCard({
    title: "Visualização — Bass",
    tag: result ? `${result.meta.noteCount} NOTAS` : "VAZIO",
    children: [result ? infoRow : null, renderPianoRollPreview(result?.track, "Bassline", "Clique em Gerar para criar uma bassline musicalmente coerente.")]
  });

  container.append(headerCard, controlsCard, visCard);
}

export function renderSubBassWorkspace(container, params, result, isLocked, hasBassRef, globalConfig, callbacks) {
  container.innerHTML = "";

  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `
    <span class="workspace-kicker">Aba 08 · Subgraves</span>
    <h2>Sub Bass</h2>
    <p>Linhas independentes de subgrave com predominância de fundamentais e exportação em <code>Sub_Bass.mid</code>.</p>
  `;

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";
  actionBar.appendChild(createButton({ label: isLocked ? "Travado (Lock)" : "Travar", variant: "ghost", className: isLocked ? "is-locked-btn" : "", onClick: () => callbacks.onToggleLock() }));
  actionBar.appendChild(createButton({ label: "Gerar", variant: "primary", disabled: isLocked, onClick: () => callbacks.onGenerate() }));
  actionBar.appendChild(createButton({ label: "Regenerar", variant: "secondary", disabled: isLocked, onClick: () => callbacks.onRegenerate() }));
  actionBar.appendChild(createButton({ label: "Baixar Sub_Bass.mid", variant: "secondary", disabled: !result, onClick: () => callbacks.onDownload() }));
  headerCard.append(titleGroup, actionBar);

  const grid = document.createElement("div");
  grid.className = "controls-grid";
  grid.appendChild(createSelectField({ id: "sub-mode", label: "Estilo de Sub Bass", options: Object.entries(SUB_BASS_MODES).map(([value, label]) => ({ value, label })), value: params.mode, onChange: (v) => callbacks.onChangeParam("mode", v) }));
  grid.appendChild(createSelectField({ id: "sub-ref", label: "Fonte Harmônica", options: [{ value: "independent", label: "Independente (escala global)" }, { value: "bass", label: hasBassRef ? "Usar Bass gerado como referência" : "Usar Bass (gere um Bass antes)" }], value: params.useBassRef ? "bass" : "independent", onChange: (v) => callbacks.onChangeParam("useBassRef", v === "bass") }));
  grid.appendChild(createSelectField({ id: "sub-bars", label: "Compassos", options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })), value: String(params.bars), onChange: (v) => callbacks.onChangeParam("bars", Number(v)) }));
  grid.appendChild(createSlider({ id: "sub-density", label: "Densidade", value: params.density, unit: "%", onChange: (v) => callbacks.onChangeParam("density", v) }));
  grid.appendChild(createSlider({ id: "sub-variation", label: "Variação", value: params.variation, unit: "%", onChange: (v) => callbacks.onChangeParam("variation", v) }));
  grid.appendChild(createSlider({ id: "sub-octave-move", label: "Oitavas Graves", value: params.octaveMove, unit: "%", onChange: (v) => callbacks.onChangeParam("octaveMove", v) }));

  const controlsCard = createCard({ title: "Controles do Sub Bass", tag: isLocked ? "TRAVADO" : `${globalConfig.root} · ${globalConfig.bpm} BPM`, children: [grid] });

  const infoRow = document.createElement("div");
  infoRow.className = "gen-info-row";
  if (result) {
    infoRow.innerHTML = `<span class="panel-tag">${result.meta.modeName}</span><span class="panel-tag">Faixa: ${result.meta.noteRange}</span><span class="panel-tag">Seed: ${result.meta.seed}</span>`;
  }

  const visCard = createCard({
    title: "Visualização — Sub Bass",
    tag: result ? `${result.meta.noteCount} NOTAS` : "VAZIO",
    children: [result ? infoRow : null, renderPianoRollPreview(result?.track, "Sub Bass", "Clique em Gerar para criar uma linha limpa de subgrave.")]
  });

  container.append(headerCard, controlsCard, visCard);
}
