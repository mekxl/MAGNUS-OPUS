import { createButton } from "./button.js";
import { createCard } from "./card.js";
import { createSlider } from "./slider.js";
import { createSelectField } from "./selectField.js";
import { createNumberField } from "./numberField.js";
import { createAccordion } from "./accordion.js";
import { createMessage } from "./message.js";
import { createTransportControls } from "./transportControls.js";

/**
 * Área de geração reutilizável para todas as 9 abas.
 * Evita duplicação de código entre Synth, Lead, Pad, Pluck, Arp, Chord/Stab, Bass, Sub Bass e Drums.
 */
export function createGenerationArea({ category, globalState, callbacks }) {
  const fragment = document.createDocumentFragment();

  // 1. Cabeçalho da aba com ações principais
  const headerPanel = createCard({ className: "workspace-header" });

  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";

  const kicker = document.createElement("span");
  kicker.className = "workspace-kicker";
  kicker.textContent = `Aba ${category.indexLabel} · ${category.role}`;

  const title = document.createElement("h2");
  title.textContent = category.name;

  const desc = document.createElement("p");
  desc.textContent = category.description;

  titleGroup.appendChild(kicker);
  titleGroup.appendChild(title);
  titleGroup.appendChild(desc);

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";

  actionBar.appendChild(
    createButton({
      label: "Gerar Ideia",
      variant: "primary",
      onClick: () => callbacks.onGenerate(category)
    })
  );

  actionBar.appendChild(
    createButton({
      label: "Exportar MIDI",
      variant: "secondary",
      onClick: () => callbacks.onExport(category)
    })
  );

  headerPanel.appendChild(titleGroup);
  headerPanel.appendChild(actionBar);

  // 2. Controles específicos do instrumento
  const controlsGrid = document.createElement("div");
  controlsGrid.className = "controls-grid";

  category.controls.forEach((ctrl) => {
    const inputId = `ctrl-${category.id}-${ctrl.id}`;

    if (ctrl.type === "select") {
      controlsGrid.appendChild(
        createSelectField({
          id: inputId,
          label: ctrl.label,
          options: ctrl.options,
          value: ctrl.default
        })
      );
    } else if (ctrl.type === "number") {
      controlsGrid.appendChild(
        createNumberField({
          id: inputId,
          label: ctrl.label,
          min: ctrl.min,
          max: ctrl.max,
          step: ctrl.step || 1,
          value: ctrl.default,
          unit: ctrl.unit || ""
        })
      );
    } else {
      controlsGrid.appendChild(
        createSlider({
          id: inputId,
          label: ctrl.label,
          min: ctrl.min,
          max: ctrl.max,
          step: ctrl.step || 1,
          value: ctrl.default,
          unit: ctrl.unit || ""
        })
      );
    }
  });

  const controlsCard = createCard({
    title: `Controles de ${category.name}`,
    tag: "PARÂMETROS",
    children: [controlsGrid]
  });

  // 3. Painel expansível para ajustes avançados (estrutura pronta)
  const advancedContent = document.createElement("div");
  advancedContent.className = "controls-grid";
  advancedContent.appendChild(
    createSlider({
      id: `adv-${category.id}-humanize`,
      label: "Humanização",
      min: 0,
      max: 100,
      value: 15,
      unit: "%"
    })
  );
  advancedContent.appendChild(
    createNumberField({
      id: `adv-${category.id}-seed`,
      label: "Seed (Semente)",
      min: 0,
      max: 999999,
      step: 1,
      value: 0
    })
  );
  advancedContent.appendChild(
    createMessage({
      text: "Os parâmetros avançados serão conectados ao motor de geração nas próximas sessões.",
      type: "info"
    })
  );

  const advancedAccordion = createAccordion({
    title: "Opções Avançadas",
    tag: "EXPANSÍVEL",
    defaultOpen: false,
    content: advancedContent
  });

  // 4. Controles de reprodução + Área de visualização
  const transport = createTransportControls({
    onAction: (actionId) => callbacks.onTransport(actionId, category)
  });

  const visMeta = document.createElement("div");
  visMeta.className = "visualizer-meta";
  visMeta.innerHTML =
    "<span>Grade vazia — aguardando motor de geração</span><span>16 steps / compasso</span>";

  const grid = document.createElement("div");
  grid.className = "visualizer-grid";

  category.rows.forEach((rowLabel) => {
    const labelCell = document.createElement("div");
    labelCell.className = "grid-row-label";
    labelCell.textContent = rowLabel;
    grid.appendChild(labelCell);

    for (let step = 0; step < 16; step++) {
      const cell = document.createElement("div");
      cell.className = step % 4 === 0 ? "grid-cell is-beat" : "grid-cell";
      grid.appendChild(cell);
    }
  });

  const visNote = document.createElement("div");
  visNote.className = "visualizer-note";
  visNote.innerHTML = `<span>Módulo futuro: <code>${category.modulePath}</code></span><span>Nenhum dado fictício exibido</span>`;

  const visualizerCard = createCard({
    title: category.visualizerTitle,
    tag: `${globalState.bpm} BPM · ${globalState.root}`,
    children: [transport, visMeta, grid, visNote]
  });

  fragment.appendChild(headerPanel);
  fragment.appendChild(controlsCard);
  fragment.appendChild(advancedAccordion);
  fragment.appendChild(visualizerCard);

  return fragment;
}
