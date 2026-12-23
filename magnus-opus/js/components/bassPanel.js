/**
 * MAGNUS OPUS — Painel Interativo de Bass (5.1) e Sub Bass (5.2)
 * Renderiza controles, botões Gerar / Regenerar / Travar / Baixar MIDI
 * e visualização real das notas geradas (primeiro compasso).
 */

import { createCard } from "./ui/card.js";
import { createButton } from "./ui/button.js";
import { createSlider } from "./ui/slider.js";
import { createSelectField } from "./ui/selectField.js";
import { createMessage } from "./ui/message.js";
import { midiToNote } from "../engines/theory/notes.js";
import { BASS_GENRES, BASS_ALGORITHMS } from "../generators/bassGenerator.js";
import { SUB_BASS_MODES } from "../generators/subBassGenerator.js";

function renderPianoRollPreview(track, titleText, emptyText) {
  const container = document.createElement("div");

  if (!track || !track.notes || track.notes.length === 0) {
    container.appendChild(createMessage({ text: emptyText, type: "info" }));
    return container;
  }

  // Mostra as notas únicas (até 8 linhas mais graves/frequentes) nos 16 steps do 1º compasso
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
        (n) => n.midi === midi && n.startBeat >= cellStart - 0.05 && n.startBeat < cellEnd - 0.05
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

/**
 * Renderiza a aba BASS (PROMPT 5.1)
 */
export function renderBassWorkspace(container, params, result, globalConfig, callbacks) {
  container.innerHTML = "";

  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `
    <span class="workspace-kicker">Aba 07 · Graves · Sessão 5.1</span>
    <h2>Bass</h2>
    <p>Gerador musical com 9 gêneros, 7 algoritmos de bassline e exportação independente em <code>Bass.mid</code>.</p>
  `;

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";
  actionBar.appendChild(
    createButton({ label: "Gerar", variant: "primary", onClick: () => callbacks.onGenerate() })
  );
  actionBar.appendChild(
    createButton({ label: "Regenerar", variant: "secondary", onClick: () => callbacks.onRegenerate() })
  );
  actionBar.appendChild(
    createButton({
      label: "Baixar Bass.mid",
      variant: "secondary",
      disabled: !result,
      onClick: () => callbacks.onDownload()
    })
  );

  headerCard.appendChild(titleGroup);
  headerCard.appendChild(actionBar);

  // Controles completos
  const grid = document.createElement("div");
  grid.className = "controls-grid";

  grid.appendChild(
    createSelectField({
      id: "bass-genre",
      label: "Gênero",
      options: Object.values(BASS_GENRES).map((g) => ({ value: g.id, label: g.name })),
      value: params.genre,
      onChange: (v) => callbacks.onChangeParam("genre", v)
    })
  );

  grid.appendChild(
    createSelectField({
      id: "bass-algorithm",
      label: "Algoritmo",
      options: Object.entries(BASS_ALGORITHMS).map(([value, label]) => ({ value, label })),
      value: params.algorithm,
      onChange: (v) => callbacks.onChangeParam("algorithm", v)
    })
  );

  grid.appendChild(
    createSelectField({
      id: "bass-bars",
      label: "Compassos",
      options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })),
      value: String(params.bars),
      onChange: (v) => callbacks.onChangeParam("bars", Number(v))
    })
  );

  grid.appendChild(createSlider({ id: "bass-groove", label: "Groove", value: params.groove, unit: "%", onChange: (v) => callbacks.onChangeParam("groove", v) }));
  grid.appendChild(createSlider({ id: "bass-sync", label: "Sincopação", value: params.syncopation, unit: "%", onChange: (v) => callbacks.onChangeParam("syncopation", v) }));
  grid.appendChild(createSlider({ id: "bass-density", label: "Densidade", value: params.density, unit: "%", onChange: (v) => callbacks.onChangeParam("density", v) }));
  grid.appendChild(createSlider({ id: "bass-complexity", label: "Complexidade", value: params.complexity, unit: "%", onChange: (v) => callbacks.onChangeParam("complexity", v) }));
  grid.appendChild(createSlider({ id: "bass-repetition", label: "Repetição", value: params.repetition, unit: "%", onChange: (v) => callbacks.onChangeParam("repetition", v) }));
  grid.appendChild(createSlider({ id: "bass-variation", label: "Variação", value: params.variation, unit: "%", onChange: (v) => callbacks.onChangeParam("variation", v) }));
  grid.appendChild(createSlider({ id: "bass-octave-move", label: "Movimento entre Oitavas", value: params.octaveMove, unit: "%", onChange: (v) => callbacks.onChangeParam("octaveMove", v) }));
  grid.appendChild(createSlider({ id: "bass-duration", label: "Duração das Notas", min: 10, max: 100, value: params.noteDuration, unit: "%", onChange: (v) => callbacks.onChangeParam("noteDuration", v) }));

  const controlsCard = createCard({
    title: "Controles do Bass",
    tag: `${globalConfig.root} · ${globalConfig.bpm} BPM`,
    children: [grid]
  });

  const infoRow = document.createElement("div");
  infoRow.className = "gen-info-row";
  if (result) {
    infoRow.innerHTML = `
      <span class="panel-tag">${result.meta.genreName}</span>
      <span class="panel-tag">${result.meta.algorithmName}</span>
      <span class="panel-tag">Faixa: ${result.meta.noteRange}</span>
      <span class="panel-tag">Seed: ${result.meta.seed}</span>
    `;
  }

  const visCard = createCard({
    title: "Visualização — Bass",
    tag: result ? `${result.meta.noteCount} NOTAS` : "VAZIO",
    children: [
      result ? infoRow : null,
      renderPianoRollPreview(
        result?.track,
        "Bassline",
        "Clique em Gerar para criar uma bassline respeitando a tonalidade e escala globais."
      )
    ]
  });

  container.appendChild(headerCard);
  container.appendChild(controlsCard);
  container.appendChild(visCard);
}

/**
 * Renderiza a aba SUB BASS (PROMPT 5.2)
 */
export function renderSubBassWorkspace(container, params, result, isLocked, hasBassRef, globalConfig, callbacks) {
  container.innerHTML = "";

  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `
    <span class="workspace-kicker">Aba 08 · Subgraves · Sessão 5.2</span>
    <h2>Sub Bass</h2>
    <p>Linhas independentes de subgrave com predominância de fundamentais, pausas e exportação em <code>Sub_Bass.mid</code>.</p>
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
  actionBar.appendChild(
    createButton({
      label: "Gerar",
      variant: "primary",
      disabled: isLocked,
      onClick: () => callbacks.onGenerate()
    })
  );
  actionBar.appendChild(
    createButton({
      label: "Regenerar",
      variant: "secondary",
      disabled: isLocked,
      onClick: () => callbacks.onRegenerate()
    })
  );
  actionBar.appendChild(
    createButton({
      label: "Baixar Sub_Bass.mid",
      variant: "secondary",
      disabled: !result,
      onClick: () => callbacks.onDownload()
    })
  );

  headerCard.appendChild(titleGroup);
  headerCard.appendChild(actionBar);

  const grid = document.createElement("div");
  grid.className = "controls-grid";

  grid.appendChild(
    createSelectField({
      id: "sub-mode",
      label: "Estilo de Sub Bass",
      options: Object.entries(SUB_BASS_MODES).map(([value, label]) => ({ value, label })),
      value: params.mode,
      onChange: (v) => callbacks.onChangeParam("mode", v)
    })
  );

  grid.appendChild(
    createSelectField({
      id: "sub-ref",
      label: "Fonte Harmônica",
      options: [
        { value: "independent", label: "Independente (escala global)" },
        { value: "bass", label: hasBassRef ? "Usar Bass gerado como referência" : "Usar Bass (gere um Bass antes)" }
      ],
      value: params.useBassRef ? "bass" : "independent",
      onChange: (v) => callbacks.onChangeParam("useBassRef", v === "bass")
    })
  );

  grid.appendChild(
    createSelectField({
      id: "sub-bars",
      label: "Compassos",
      options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })),
      value: String(params.bars),
      onChange: (v) => callbacks.onChangeParam("bars", Number(v))
    })
  );

  grid.appendChild(createSlider({ id: "sub-density", label: "Densidade", value: params.density, unit: "%", onChange: (v) => callbacks.onChangeParam("density", v) }));
  grid.appendChild(createSlider({ id: "sub-variation", label: "Variação", value: params.variation, unit: "%", onChange: (v) => callbacks.onChangeParam("variation", v) }));
  grid.appendChild(createSlider({ id: "sub-octave-move", label: "Oitavas Graves", value: params.octaveMove, unit: "%", onChange: (v) => callbacks.onChangeParam("octaveMove", v) }));

  const controlsCard = createCard({
    title: "Controles do Sub Bass",
    tag: isLocked ? "TRAVADO" : `${globalConfig.root} · ${globalConfig.bpm} BPM`,
    children: [grid]
  });

  const infoRow = document.createElement("div");
  infoRow.className = "gen-info-row";
  if (result) {
    infoRow.innerHTML = `
      <span class="panel-tag">${result.meta.modeName}</span>
      <span class="panel-tag">${result.meta.usedBassReference ? "Ref: Bass" : "Independente"}</span>
      <span class="panel-tag">Faixa: ${result.meta.noteRange}</span>
      <span class="panel-tag">Seed: ${result.meta.seed}</span>
    `;
  }

  const visCard = createCard({
    title: "Visualização — Sub Bass",
    tag: result ? `${result.meta.noteCount} NOTAS` : "VAZIO",
    children: [
      result ? infoRow : null,
      renderPianoRollPreview(
        result?.track,
        "Sub Bass",
        "Clique em Gerar para criar uma linha limpa de subgrave (MIDI 24–40, equivalente a C2–E3 no FL Studio)."
      )
    ]
  });

  container.appendChild(headerCard);
  container.appendChild(controlsCard);
  container.appendChild(visCard);
}
