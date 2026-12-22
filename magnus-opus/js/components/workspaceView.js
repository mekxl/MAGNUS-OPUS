/**
 * Renderiza a área de trabalho individual de cada uma das 9 abas
 * com seus controles visuais e área de visualização (sem gerar música ainda).
 */
export function renderWorkspace(container, category, globalState, callbacks) {
  container.innerHTML = "";

  // 1. Cabeçalho da aba com botões de geração e exportação
  const headerPanel = document.createElement("section");
  headerPanel.className = "panel workspace-header";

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

  const generateBtn = document.createElement("button");
  generateBtn.type = "button";
  generateBtn.className = "btn btn-primary";
  generateBtn.textContent = "Gerar Ideia";
  generateBtn.addEventListener("click", () => callbacks.onGenerate(category));

  const exportBtn = document.createElement("button");
  exportBtn.type = "button";
  exportBtn.className = "btn btn-secondary";
  exportBtn.textContent = "Exportar MIDI";
  exportBtn.addEventListener("click", () => callbacks.onExport(category));

  actionBar.appendChild(generateBtn);
  actionBar.appendChild(exportBtn);

  headerPanel.appendChild(titleGroup);
  headerPanel.appendChild(actionBar);

  // 2. Painel de controles específicos do instrumento
  const controlsPanel = document.createElement("section");
  controlsPanel.className = "panel";

  const controlsHeader = document.createElement("div");
  controlsHeader.className = "panel-header";
  const controlsTitle = document.createElement("h3");
  controlsTitle.textContent = `Controles de ${category.name}`;
  const controlsTag = document.createElement("span");
  controlsTag.className = "panel-tag";
  controlsTag.textContent = "PARÂMETROS";
  controlsHeader.appendChild(controlsTitle);
  controlsHeader.appendChild(controlsTag);

  const controlsGrid = document.createElement("div");
  controlsGrid.className = "controls-grid";

  category.controls.forEach((ctrl) => {
    const field = document.createElement("div");
    field.className = "field";

    const label = document.createElement("label");
    label.textContent = ctrl.label;
    const inputId = `ctrl-${category.id}-${ctrl.id}`;
    label.htmlFor = inputId;
    field.appendChild(label);

    if (ctrl.type === "select") {
      const select = document.createElement("select");
      select.id = inputId;
      ctrl.options.forEach((opt) => {
        const option = document.createElement("option");
        option.value = opt;
        option.textContent = opt;
        if (opt === ctrl.default) option.selected = true;
        select.appendChild(option);
      });
      field.appendChild(select);
    } else {
      const rangeRow = document.createElement("div");
      rangeRow.className = "range-row";

      const range = document.createElement("input");
      range.type = "range";
      range.id = inputId;
      range.min = String(ctrl.min);
      range.max = String(ctrl.max);
      range.value = String(ctrl.default);

      const valueLabel = document.createElement("span");
      valueLabel.className = "range-value";
      valueLabel.textContent = `${ctrl.default}${ctrl.unit || ""}`;

      range.addEventListener("input", () => {
        valueLabel.textContent = `${range.value}${ctrl.unit || ""}`;
      });

      rangeRow.appendChild(range);
      rangeRow.appendChild(valueLabel);
      field.appendChild(rangeRow);
    }

    controlsGrid.appendChild(field);
  });

  controlsPanel.appendChild(controlsHeader);
  controlsPanel.appendChild(controlsGrid);

  // 3. Área de visualização (Piano Roll / Step Sequencer)
  const visualizerPanel = document.createElement("section");
  visualizerPanel.className = "panel";

  const visHeader = document.createElement("div");
  visHeader.className = "panel-header";
  const visTitle = document.createElement("h3");
  visTitle.textContent = category.visualizerTitle;
  const visTag = document.createElement("span");
  visTag.className = "panel-tag";
  visTag.textContent = `${globalState.bpm} BPM · ${globalState.root}`;
  visHeader.appendChild(visTitle);
  visHeader.appendChild(visTag);

  const visMeta = document.createElement("div");
  visMeta.className = "visualizer-meta";
  visMeta.innerHTML = `<span>Grade vazia — aguardando motor de geração</span><span>16 steps / compasso</span>`;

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

  visualizerPanel.appendChild(visHeader);
  visualizerPanel.appendChild(visMeta);
  visualizerPanel.appendChild(grid);
  visualizerPanel.appendChild(visNote);

  container.appendChild(headerPanel);
  container.appendChild(controlsPanel);
  container.appendChild(visualizerPanel);
}
