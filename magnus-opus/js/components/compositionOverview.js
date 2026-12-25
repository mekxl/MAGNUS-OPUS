/**
 * MAGNUS OPUS — Composition Overview (MIC · Fase 6)
 * Visão geral unificada da composição: instrumentos, funções (Roles),
 * status, MIS, curva de energia, geração contextual de camadas pendentes
 * e aprendizado adaptativo local.
 */

import { createCard } from "./ui/card.js";
import { createButton } from "./ui/button.js";
import { createSelectField } from "./ui/selectField.js";
import { createMessage } from "./ui/message.js";
import { INSTRUMENT_ROLES } from "../engines/core/relationshipEngine.js";
import { ENERGY_CURVES, getEnergyAtBar } from "../engines/core/energyEngine.js";
import { FEEDBACK_TAGS } from "../engines/core/adaptiveEngine.js";

export function renderCompositionOverview(
  container,
  {
    rows = [],
    globalConfig,
    energyCurve = "progressive-build",
    adaptiveSummary,
    compatibilityReport,
    progressionLabel = "—"
  },
  callbacks
) {
  container.innerHTML = "";

  // 1. Cabeçalho
  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `
    <span class="workspace-kicker">Aba 11 · MIC · Fase 6</span>
    <h2>Composition Overview</h2>
    <p>Contexto global: <strong>${globalConfig.root} ${globalConfig.scale}</strong> · ${globalConfig.bpm} BPM · ${globalConfig.bars} Bars · Progressão: <code>${progressionLabel}</code></p>
  `;

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";
  actionBar.appendChild(
    createButton({
      label: "Gerar Pendentes",
      variant: "primary",
      onClick: () => callbacks.onGeneratePending()
    })
  );
  actionBar.appendChild(
    createButton({
      label: "Abrir Mixer & Preview",
      variant: "secondary",
      onClick: () => callbacks.onOpenMixer()
    })
  );
  headerCard.append(titleGroup, actionBar);

  // 2. Tabela de Instrumentos, Roles, Status e MIS
  const tableWrap = document.createElement("div");
  tableWrap.style.cssText = "overflow-x:auto;";
  const table = document.createElement("table");
  table.style.cssText = "width:100%;border-collapse:collapse;font-size:0.84rem;";
  table.innerHTML = `
    <thead>
      <tr style="border-bottom:1px solid rgba(255,255,255,0.12);color:#98a2b8;text-align:left;">
        <th style="padding:8px 10px;">Instrumento</th>
        <th style="padding:8px 10px;">Função (Role)</th>
        <th style="padding:8px 10px;">Status</th>
        <th style="padding:8px 10px;">Notas</th>
        <th style="padding:8px 10px;">MIS</th>
        <th style="padding:8px 10px;">Ação</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;
  const tbody = table.querySelector("tbody");
  const roleOptions = Object.values(INSTRUMENT_ROLES).map((r) => ({ value: r.id, label: r.name }));

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    tr.style.cssText = "border-bottom:1px solid rgba(255,255,255,0.06);";

    const tdName = document.createElement("td");
    tdName.style.cssText = "padding:8px 10px;font-weight:700;";
    tdName.textContent = row.name;

    const tdRole = document.createElement("td");
    tdRole.style.cssText = "padding:8px 10px;";
    const roleSelect = document.createElement("select");
    roleSelect.className = "pr-select";
    roleOptions.forEach((opt) => {
      const o = document.createElement("option");
      o.value = opt.value;
      o.textContent = opt.label;
      if (opt.value === row.role) o.selected = true;
      roleSelect.appendChild(o);
    });
    roleSelect.addEventListener("change", () => callbacks.onChangeRole(row.id, roleSelect.value));
    tdRole.appendChild(roleSelect);

    const tdStatus = document.createElement("td");
    tdStatus.style.cssText = "padding:8px 10px;";
    tdStatus.innerHTML = `<span class="panel-tag" style="${row.generated ? "color:#2dd483;border-color:rgba(45,212,131,0.45);background:rgba(45,212,131,0.12);" : ""}">${row.locked ? "Travado" : row.generated ? "Gerado" : "Pendente"}</span>`;

    const tdNotes = document.createElement("td");
    tdNotes.style.cssText = "padding:8px 10px;font-family:ui-monospace,monospace;color:#98a2b8;";
    tdNotes.textContent = row.noteCount > 0 ? String(row.noteCount) : "—";

    const tdMis = document.createElement("td");
    tdMis.style.cssText = "padding:8px 10px;font-family:ui-monospace,monospace;font-weight:800;";
    if (typeof row.misScore === "number") {
      tdMis.style.color = row.misScore >= 70 ? "#2dd483" : row.misScore >= 50 ? "#f5b942" : "#f25f5c";
      tdMis.textContent = String(row.misScore);
    } else {
      tdMis.style.color = "#667085";
      tdMis.textContent = "—";
    }

    const tdAct = document.createElement("td");
    tdAct.style.cssText = "padding:8px 10px;display:flex;gap:6px;flex-wrap:wrap;";
    tdAct.appendChild(
      createButton({
        label: row.generated ? "Abrir" : "Gerar",
        variant: row.generated ? "ghost" : "secondary",
        className: "transport-btn",
        onClick: () => (row.generated ? callbacks.onOpenTab(row.id) : callbacks.onGenerateOne(row.id))
      })
    );

    tr.append(tdName, tdRole, tdStatus, tdNotes, tdMis, tdAct);
    tbody.appendChild(tr);
  });

  tableWrap.appendChild(table);
  const overviewCard = createCard({
    title: "Visão Geral das Camadas",
    tag: `${rows.filter((r) => r.generated).length}/${rows.length} GERADAS`,
    children: [tableWrap]
  });

  // 3. Curva de Energia (Energy Engine)
  const energySelect = createSelectField({
    id: "overview-energy-curve",
    label: "Curva de Energia da Composição",
    options: Object.values(ENERGY_CURVES).map((c) => ({ value: c.id, label: c.name })),
    value: energyCurve,
    onChange: (v) => callbacks.onChangeEnergyCurve(v)
  });

  const barsRow = document.createElement("div");
  barsRow.style.cssText = "display:flex;align-items:flex-end;gap:6px;height:64px;padding:8px;background:#0a0c11;border:1px solid rgba(255,255,255,0.08);border-radius:8px;margin-top:10px;";
  const barCount = Math.max(1, Math.min(16, Number(globalConfig.bars) || 4));
  for (let b = 0; b < barCount; b++) {
    const val = getEnergyAtBar(energyCurve, b, barCount);
    const col = document.createElement("div");
    col.style.cssText = "flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px;";
    col.innerHTML = `<div style="width:100%;height:${val}%;background:linear-gradient(180deg,#86a0ff,#5574f2);border-radius:3px 3px 0 0;"></div><span style="font-size:0.65rem;color:#667085;font-family:ui-monospace,monospace;">B${b + 1}</span>`;
    barsRow.appendChild(col);
  }
  const energyCard = createCard({
    title: "Energy Engine",
    tag: `${barCount} COMPASSOS`,
    children: [energySelect, barsRow]
  });

  // 4. Aprendizado Adaptativo Local
  const adaptBody = document.createElement("div");
  adaptBody.className = "control-stack";
  const adaptInfo = document.createElement("div");
  adaptInfo.style.cssText = "font-size:0.82rem;color:#98a2b8;";
  adaptInfo.innerHTML = `Avaliações registradas: <strong>${adaptiveSummary.totalFeedback}</strong> · Confiança: <strong>${adaptiveSummary.confidence}%</strong> · Ajustes: <code>dens ${adaptiveSummary.offsets.density >= 0 ? "+" : ""}${adaptiveSummary.offsets.density}</code>, <code>rep ${adaptiveSummary.offsets.repetition >= 0 ? "+" : ""}${adaptiveSummary.offsets.repetition}</code>, <code>var ${adaptiveSummary.offsets.variation >= 0 ? "+" : ""}${adaptiveSummary.offsets.variation}</code>`;

  const tagsRow = document.createElement("div");
  tagsRow.className = "action-bar";
  Object.entries(FEEDBACK_TAGS).forEach(([tag, label]) => {
    tagsRow.appendChild(
      createButton({
        label,
        variant: "ghost",
        className: "transport-btn",
        onClick: () => callbacks.onFeedback(tag)
      })
    );
  });
  tagsRow.appendChild(
    createButton({
      label: "Resetar Preferências",
      variant: "secondary",
      className: "transport-btn",
      onClick: () => callbacks.onResetAdaptive()
    })
  );
  adaptBody.append(adaptInfo, tagsRow);

  const adaptCard = createCard({
    title: "Adaptive Engine (Aprendizado Local)",
    tag: `${adaptiveSummary.confidence}% CONFIANÇA`,
    children: [adaptBody]
  });

  // 5. Compatibilidade entre camadas
  const compatChildren = [];
  if (!compatibilityReport?.ready) {
    compatChildren.push(createMessage({ text: compatibilityReport?.summary || "Gere ao menos 2 camadas para analisar a compatibilidade.", type: "info" }));
  } else {
    compatibilityReport.checks.forEach((item) => {
      const row = document.createElement("div");
      row.className = `inline-message ${item.status === "ok" ? "is-info" : ""}`;
      row.style.borderLeft = item.status === "ok" ? "3px solid #2dd483" : "3px solid #f5b942";
      row.innerHTML = `<span class="inline-message-icon">${item.status === "ok" ? "✓" : "!"}</span><span><strong>${item.label}:</strong> ${item.detail}</span>`;
      compatChildren.push(row);
    });
  }
  const compatCard = createCard({
    title: "Compatibilidade entre Camadas",
    tag: compatibilityReport?.ready ? compatibilityReport.summary : "AGUARDANDO",
    children: compatChildren
  });

  container.append(headerCard, overviewCard, energyCard, compatCard, adaptCard);
}
