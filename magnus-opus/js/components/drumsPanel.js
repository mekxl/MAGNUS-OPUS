/**
 * MAGNUS OPUS — Painel da Aba Drums (Sessões 7.2 a 7.5)
 * Permite gerar, regenerar, travar e baixar individualmente:
 * Kick.mid, Clap.mid, Snare.mid, Closed_Hi_Hat.mid, Open_Hi_Hat.mid,
 * Ride.mid, Shaker.mid, Percussion.mid e Cymbals.mid.
 */

import { createCard } from "./ui/card.js";
import { createButton } from "./ui/button.js";
import { createSlider } from "./ui/slider.js";
import { createSelectField } from "./ui/selectField.js";
import { createMessage } from "./ui/message.js";
import { DRUM_GENRES, GM_DRUM_MAP } from "../generators/drumsGenerator.js";

function renderStepGrid(resultsMap) {
  const container = document.createElement("div");
  const grid = document.createElement("div");
  grid.className = "visualizer-grid";

  Object.values(GM_DRUM_MAP).forEach((el) => {
    const label = document.createElement("div");
    label.className = "grid-row-label";
    label.textContent = el.name.replace(" Hi-Hat", " HH");
    grid.appendChild(label);

    const notes = resultsMap[el.id]?.track?.notes || [];
    const barNotes = notes.filter((n) => n.startBeat < 4);

    for (let step = 0; step < 16; step++) {
      const start = step * 0.25;
      const end = start + 0.25;
      const hasHit = barNotes.some((n) => n.startBeat >= start - 0.04 && n.startBeat < end - 0.04);
      const cell = document.createElement("div");
      const cls = ["grid-cell"];
      if (step % 4 === 0) cls.push("is-beat");
      if (hasHit) cls.push("is-active-note");
      cell.className = cls.join(" ");
      grid.appendChild(cell);
    }
  });

  container.appendChild(grid);
  return container;
}

export function renderDrumsWorkspace(container, params, resultsMap, globalConfig, callbacks) {
  container.innerHTML = "";

  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `
    <span class="workspace-kicker">Aba 09 · Ritmo · Sessões 7.1–7.5</span>
    <h2>Drums & Percussão</h2>
    <p>9 geradores independentes com mapeamento General MIDI (ajustável por kit no FL Studio).</p>
  `;

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";
  actionBar.appendChild(createButton({ label: "Gerar Kit Completo", variant: "primary", onClick: () => callbacks.onGenerateAll() }));
  headerCard.appendChild(titleGroup);
  headerCard.appendChild(actionBar);

  // Controles globais de bateria
  const ctrlGrid = document.createElement("div");
  ctrlGrid.className = "controls-grid";
  ctrlGrid.appendChild(
    createSelectField({
      id: "drums-genre",
      label: "Gênero",
      options: Object.values(DRUM_GENRES).map((g) => ({ value: g.id, label: g.name })),
      value: params.genre,
      onChange: (v) => callbacks.onChangeParam("genre", v)
    })
  );
  ctrlGrid.appendChild(
    createSelectField({
      id: "drums-kick-style",
      label: "Estilo do Kick",
      options: [
        { value: "four-on-the-floor", label: "Four-on-the-Floor" },
        { value: "syncopated", label: "Sincopado" },
        { value: "minimal", label: "Minimalista" },
        { value: "experimental", label: "Experimental" },
        { value: "varied", label: "Com Variações" }
      ],
      value: params.kickStyle,
      onChange: (v) => callbacks.onChangeParam("kickStyle", v)
    })
  );
  ctrlGrid.appendChild(
    createSelectField({
      id: "drums-bars",
      label: "Compassos",
      options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })),
      value: String(params.bars),
      onChange: (v) => callbacks.onChangeParam("bars", Number(v))
    })
  );
  ctrlGrid.appendChild(createSlider({ id: "drums-density", label: "Densidade", value: params.density, unit: "%", onChange: (v) => callbacks.onChangeParam("density", v) }));
  ctrlGrid.appendChild(createSlider({ id: "drums-variation", label: "Variação", value: params.variation, unit: "%", onChange: (v) => callbacks.onChangeParam("variation", v) }));
  ctrlGrid.appendChild(createSlider({ id: "drums-swing", label: "Swing", min: 0, max: 60, value: params.swing, unit: "%", onChange: (v) => callbacks.onChangeParam("swing", v) }));

  const controlsCard = createCard({
    title: "Controles Gerais de Bateria",
    tag: `${globalConfig.bpm} BPM · ${globalConfig.timeSignature}`,
    children: [ctrlGrid]
  });

  // Grade de botões independentes por instrumento
  const piecesGrid = document.createElement("div");
  piecesGrid.className = "controls-grid";
  Object.values(GM_DRUM_MAP).forEach((el) => {
    const res = resultsMap[el.id];
    const box = document.createElement("div");
    box.style.cssText = "background:#0a0c11;border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;";
    box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;"><strong>${el.name}</strong><span class="panel-tag">GM ${el.midi}</span></div><div style="font-size:0.78rem;color:#98a2b8;">${res ? `${res.meta.noteCount} notas prontas` : "Ainda não gerado"}</div>`;
    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;";
    row.appendChild(createButton({ label: "Gerar", variant: "ghost", className: "transport-btn", onClick: () => callbacks.onGenerateOne(el.id) }));
    row.appendChild(createButton({ label: el.fileName, variant: "secondary", className: "transport-btn", disabled: !res, onClick: () => callbacks.onDownloadOne(el.id) }));
    box.appendChild(row);
    piecesGrid.appendChild(box);
  });

  const piecesCard = createCard({
    title: "Exportação Individual (.mid separados)",
    tag: "9 CANAIS",
    children: [
      createMessage({ text: "Nota: o mapeamento de bateria pode variar entre plugins/kits no FL Studio. Padrão inicial: General MIDI (canal 10).", type: "info" }),
      piecesGrid
    ]
  });

  const visCard = createCard({
    title: "Step Sequencer — 1º Compasso (16 steps)",
    tag: "LIVE GRID",
    children: [renderStepGrid(resultsMap)]
  });

  container.appendChild(headerCard);
  container.appendChild(controlsCard);
  container.appendChild(visCard);
  container.appendChild(piecesCard);
}
