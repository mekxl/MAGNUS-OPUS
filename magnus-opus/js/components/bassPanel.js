/**
 * MAGNUS OPUS — Painel Interativo de Bass (com (?), MIS e ACELERAR) e Sub Bass
 */

import { createCard } from "./ui/card.js";
import { createButton } from "./ui/button.js";
import { createSlider } from "./ui/slider.js";
import { createSelectField } from "./ui/selectField.js";
import { createMessage } from "./ui/message.js";
import { midiToNote } from "../engines/theory/notes.js";
import { BASS_GENRES, BASS_ALGORITHMS, KICK_INTERACTION_MODES } from "../generators/bassGenerator.js";
import { SUB_BASS_MODES } from "../generators/subBassGenerator.js";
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
  meta.innerHTML = `<span>${titleText} — 1º compasso (azul = original · verde = acelerado)</span><span>Total: ${track.notes.length} notas</span>`;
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

export function renderBassWorkspace(container, params, result, globalConfig, callbacks, accelState = {}) {
  container.innerHTML = "";

  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `
    <span class="workspace-kicker">Aba 07 · Graves · Motor Inteligente</span>
    <h2>Bass</h2>
    <p>Frases contínuas com motivos, avaliação MIS, <strong>ACELERAR</strong> não destrutivo e exportação em <code>Bass.mid</code>.</p>
  `;

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";
  actionBar.appendChild(createButton({ label: "Gerar", variant: "primary", onClick: () => callbacks.onGenerate() }));
  actionBar.appendChild(createButton({ label: "Regenerar", variant: "secondary", onClick: () => callbacks.onRegenerate() }));
  actionBar.appendChild(createButton({ label: "Baixar Bass.mid", variant: "secondary", disabled: !result, onClick: () => callbacks.onDownload() }));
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

  accelBar.appendChild(createButton({ label: "ACELERAR", variant: "primary", className: "transport-btn", disabled: !result, onClick: () => callbacks.onAccelerate?.() }));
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
  grid.appendChild(withHelp(createSelectField({ id: "bass-genre", label: "Gênero", options: Object.values(BASS_GENRES).map((g) => ({ value: g.id, label: g.name })), value: params.genre, onChange: (v) => callbacks.onChangeParam("genre", v) }), "Define a oitava, a força (velocity) e a referência rítmica do baixo."));
  grid.appendChild(withHelp(createSelectField({ id: "bass-algorithm", label: "Algoritmo", options: Object.entries(BASS_ALGORITHMS).map(([value, label]) => ({ value, label })), value: params.algorithm, onChange: (v) => callbacks.onChangeParam("algorithm", v) }), "Escolhe como as notas são criadas: hipnótica/repetitiva foca na tônica e 5ª; melódica passeia mais na escala; agressiva usa tensões."));
  grid.appendChild(withHelp(createSelectField({ id: "bass-kick-mode", label: "Interação com Kick", options: Object.entries(KICK_INTERACTION_MODES).map(([value, label]) => ({ value, label })), value: params.kickMode || "independent", onChange: (v) => callbacks.onChangeParam("kickMode", v) }), "Controla se o baixo ignora o Kick, bate junto, responde no contratempo ou antecipa. Gere um Kick antes na aba Drums."));
  grid.appendChild(withHelp(createSelectField({ id: "bass-bars", label: "Compassos", options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })), value: String(params.bars), onChange: (v) => callbacks.onChangeParam("bars", Number(v)) }), "Tamanho total do loop gerado. 4 Bars costuma dar o melhor equilíbrio."));

  grid.appendChild(withHelp(createSlider({ id: "bass-sustain", label: "Sustentação", value: params.sustain ?? 60, unit: "%", onChange: (v) => callbacks.onChangeParam("sustain", v) }), "Preferência por notas longas e contínuas. Mais alto = baixo mais cheio e arrastado."));
  grid.appendChild(withHelp(createSlider({ id: "bass-frag", label: "Fragmentação", value: params.fragmentation ?? 25, unit: "%", onChange: (v) => callbacks.onChangeParam("fragmentation", v) }), "Chance de usar notas curtas (semicolcheias). Mantenha baixo (15%–35%) para evitar excesso de picote."));
  grid.appendChild(withHelp(createSlider({ id: "bass-density", label: "Densidade", value: params.density, unit: "%", onChange: (v) => callbacks.onChangeParam("density", v) }), "Quantidade total de notas no compasso. Baixo = mais espaço e peso; alto = linha mais cheia."));
  grid.appendChild(withHelp(createSlider({ id: "bass-groove", label: "Groove", value: params.groove, unit: "%", onChange: (v) => callbacks.onChangeParam("groove", v) }), "Acentuação nos contratempos para deixar o baixo menos reto e mais dançante."));
  grid.appendChild(withHelp(createSlider({ id: "bass-sync", label: "Sincopação", value: params.syncopation, unit: "%", onChange: (v) => callbacks.onChangeParam("syncopation", v) }), "Deslocamento de notas para fora dos tempos fortes. Entre 20% e 45% soa natural."));
  grid.appendChild(withHelp(createSlider({ id: "bass-repetition", label: "Repetição", value: params.repetition, unit: "%", onChange: (v) => callbacks.onChangeParam("repetition", v) }), "Chance do 2º compasso repetir o motivo do 1º. Alto = efeito hipnótico."));
  grid.appendChild(withHelp(createSlider({ id: "bass-variation", label: "Variação", value: params.variation, unit: "%", onChange: (v) => callbacks.onChangeParam("variation", v) }), "Quantidade de mudanças no 3º e 4º compassos para não ficar monótono."));
  grid.appendChild(withHelp(createSlider({ id: "bass-octave-move", label: "Oitavas", value: params.octaveMove, unit: "%", onChange: (v) => callbacks.onChangeParam("octaveMove", v) }), "Probabilidade de alguma nota dar um salto de oitava acima para criar destaque."));

  const controlsCard = createCard({ title: "Controles do Bass", tag: `${globalConfig.root} · ${globalConfig.bpm} BPM`, children: [grid] });

  const infoRow = document.createElement("div");
  infoRow.className = "gen-info-row";
  if (result) {
    infoRow.innerHTML = `<span class="panel-tag">Dur. média: ${result.meta.avgDuration} beats</span><span class="panel-tag">Faixa: ${result.meta.noteRange}</span><span class="panel-tag">Seed: ${result.meta.seed}</span>`;
  }

  const visCard = createCard({
    title: "Visualização — Bass",
    tag: result ? `${result.meta.noteCount} NOTAS` : "VAZIO",
    children: [result ? infoRow : null, accelBar, renderPianoRollPreview(result?.track, "Bassline", "Clique em Gerar para criar uma bassline musicalmente coerente.")]
  });

  container.append(headerCard, controlsCard, visCard, renderMISCard(result?.mis, { onRegenerate: () => callbacks.onRegenerate() }));
}

export function renderSubBassWorkspace(container, params, result, isLocked, hasBassRef, globalConfig, callbacks) {
  container.innerHTML = "";
  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `<span class="workspace-kicker">Aba 08 · Subgraves</span><h2>Sub Bass</h2><p>Linhas independentes de subgrave com predominância de fundamentais e exportação em <code>Sub_Bass.mid</code>.</p>`;

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";
  actionBar.appendChild(createButton({ label: isLocked ? "Travado (Lock)" : "Travar", variant: "ghost", className: isLocked ? "is-locked-btn" : "", onClick: () => callbacks.onToggleLock() }));
  actionBar.appendChild(createButton({ label: "Gerar", variant: "primary", disabled: isLocked, onClick: () => callbacks.onGenerate() }));
  actionBar.appendChild(createButton({ label: "Regenerar", variant: "secondary", disabled: isLocked, onClick: () => callbacks.onRegenerate() }));
  actionBar.appendChild(createButton({ label: "Baixar Sub_Bass.mid", variant: "secondary", disabled: !result, onClick: () => callbacks.onDownload() }));
  headerCard.append(titleGroup, actionBar);

  const grid = document.createElement("div");
  grid.className = "controls-grid";
  grid.appendChild(withHelp(createSelectField({ id: "sub-mode", label: "Estilo de Sub Bass", options: Object.entries(SUB_BASS_MODES).map(([value, label]) => ({ value, label })), value: params.mode, onChange: (v) => callbacks.onChangeParam("mode", v) }), "Define o ritmo do subgrave: sustentado, pulsado, contratempo, minimal ou com oitavas."));
  grid.appendChild(withHelp(createSelectField({ id: "sub-ref", label: "Fonte Harmônica", options: [{ value: "independent", label: "Independente (escala global)" }, { value: "bass", label: hasBassRef ? "Usar Bass gerado como referência" : "Usar Bass (gere um Bass antes)" }], value: params.useBassRef ? "bass" : "independent", onChange: (v) => callbacks.onChangeParam("useBassRef", v === "bass") }), "Permite seguir a nota fundamental predominante de cada compasso do Bass sem copiar o ritmo dele."));
  grid.appendChild(withHelp(createSelectField({ id: "sub-bars", label: "Compassos", options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })), value: String(params.bars), onChange: (v) => callbacks.onChangeParam("bars", Number(v)) }), "Quantidade de compassos do loop de Sub Bass."));
  grid.appendChild(withHelp(createSlider({ id: "sub-density", label: "Densidade", value: params.density, unit: "%", onChange: (v) => callbacks.onChangeParam("density", v) }), "Controla quantas notas aparecem dentro do compasso."));
  grid.appendChild(withHelp(createSlider({ id: "sub-variation", label: "Variação", value: params.variation, unit: "%", onChange: (v) => callbacks.onChangeParam("variation", v) }), "Chance de incluir uma nota de tensão/quinta no final do loop."));
  grid.appendChild(withHelp(createSlider({ id: "sub-octave-move", label: "Oitavas Graves", value: params.octaveMove, unit: "%", onChange: (v) => callbacks.onChangeParam("octaveMove", v) }), "Uso controlado de oitava acima dentro da região segura de subgrave."));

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
