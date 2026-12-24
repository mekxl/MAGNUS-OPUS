/**
 * MAGNUS OPUS — Cartão Visual do Musical Intelligence Score (MIS)
 * Compacto, com indicador visual, aviso abaixo de 70 ("Melodia provavelmente merda."),
 * botão para gerar outra versão e análise detalhada expansível (<details>).
 */

import { createCard } from "./ui/card.js";
import { createButton } from "./ui/button.js";

export function renderMISCard(mis, { onRegenerate = null } = {}) {
  if (!mis) {
    return createCard({
      title: "Musical Intelligence Score (MIS)",
      tag: "AGUARDANDO",
      children: []
    });
  }

  const cls = mis.classification;
  const wrapper = document.createElement("div");
  wrapper.className = "control-stack";

  // Linha principal (nota + barra + classificação + botão)
  const topRow = document.createElement("div");
  topRow.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;";

  const scoreBlock = document.createElement("div");
  scoreBlock.style.cssText = "display:flex;align-items:center;gap:12px;";
  scoreBlock.innerHTML = `
    <div style="font-family:ui-monospace,monospace;font-size:1.65rem;font-weight:800;color:${cls.color};line-height:1;">
      ${mis.score}<span style="font-size:0.85rem;color:#667085;">/100</span>
    </div>
    <div>
      <div style="font-weight:700;color:${cls.color};font-size:0.95rem;">${cls.label}</div>
      <div style="font-size:0.75rem;color:#98a2b8;">Estimativa heurística de coerência</div>
    </div>
  `;

  topRow.appendChild(scoreBlock);
  if (typeof onRegenerate === "function") {
    topRow.appendChild(
      createButton({
        label: "Gerar outra versão",
        variant: "secondary",
        className: "transport-btn",
        onClick: onRegenerate
      })
    );
  }
  wrapper.appendChild(topRow);

  // Barra visual de progresso
  const barBg = document.createElement("div");
  barBg.style.cssText = "height:8px;width:100%;border-radius:999px;background:#0a0c11;border:1px solid rgba(255,255,255,0.08);overflow:hidden;";
  const barFill = document.createElement("div");
  barFill.style.cssText = `height:100%;width:${mis.score}%;background:${cls.color};border-radius:999px;transition:width 0.25s ease;`;
  barBg.appendChild(barFill);
  wrapper.appendChild(barBg);

  // Aviso obrigatório abaixo de 70
  if (cls.warning) {
    const warn = document.createElement("div");
    warn.className = "inline-message";
    warn.style.cssText = `border-color:${cls.color};color:${cls.color};background:${cls.severe ? "rgba(242,95,92,0.12)" : "rgba(245,185,66,0.12)"};font-weight:700;`;
    warn.textContent = cls.warning;
    wrapper.appendChild(warn);
  }

  // Detalhes expansíveis
  const details = document.createElement("details");
  details.style.cssText = "background:#0a0c11;border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:10px 12px;";
  const summary = document.createElement("summary");
  summary.style.cssText = "cursor:pointer;font-size:0.8rem;font-weight:700;color:#a9bcff;";
  summary.textContent = "Ver análise detalhada por critério";
  details.appendChild(summary);

  const inner = document.createElement("div");
  inner.style.cssText = "display:flex;flex-direction:column;gap:8px;margin-top:10px;font-size:0.8rem;";

  Object.values(mis.criteria).forEach((c) => {
    const row = document.createElement("div");
    row.style.cssText = "display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid rgba(255,255,255,0.05);padding-bottom:6px;";
    row.innerHTML = `
      <div><strong>${c.name}</strong> <span style="color:#667085;">(${Math.round(c.weight * 100)}%)</span><div style="color:#98a2b8;font-size:0.74rem;">${c.justification}</div></div>
      <div style="font-family:ui-monospace,monospace;font-weight:800;color:${c.score >= 70 ? "#2dd483" : c.score >= 50 ? "#f5b942" : "#f25f5c"};">${c.score}</div>
    `;
    inner.appendChild(row);
  });

  if (mis.positives.length > 0) {
    const pos = document.createElement("div");
    pos.style.color = "#bbf7d0";
    pos.innerHTML = `<strong>Pontos positivos:</strong> ${mis.positives.join(" · ")}`;
    inner.appendChild(pos);
  }
  if (mis.issues.length > 0) {
    const iss = document.createElement("div");
    iss.style.color = "#fde68a";
    iss.innerHTML = `<strong>Problemas:</strong> ${mis.issues.join(" · ")}`;
    inner.appendChild(iss);
  }
  if (mis.recommendations.length > 0) {
    const rec = document.createElement("div");
    rec.style.color = "#cdd8ff";
    rec.innerHTML = `<strong>Sugestões:</strong> ${mis.recommendations.join(" · ")}`;
    inner.appendChild(rec);
  }

  details.appendChild(inner);
  wrapper.appendChild(details);

  return createCard({
    title: "Musical Intelligence Score (MIS)",
    tag: `${mis.score}/100 · ${cls.label.toUpperCase()}`,
    children: [wrapper]
  });
}
