/**
 * Componente reutilizável de painel expansível (accordion).
 * Ideal para opções avançadas sem poluir a interface principal.
 */
export function createAccordion({
  title,
  tag = "",
  defaultOpen = false,
  content = null
}) {
  const details = document.createElement("details");
  details.className = "panel accordion-panel";
  details.open = Boolean(defaultOpen);

  const summary = document.createElement("summary");
  summary.className = "accordion-summary";

  const titleWrap = document.createElement("span");
  titleWrap.className = "accordion-title";
  titleWrap.textContent = title;
  summary.appendChild(titleWrap);

  const rightWrap = document.createElement("span");
  rightWrap.className = "accordion-meta";

  if (tag) {
    const tagEl = document.createElement("span");
    tagEl.className = "panel-tag";
    tagEl.textContent = tag;
    rightWrap.appendChild(tagEl);
  }

  const chevron = document.createElement("span");
  chevron.className = "accordion-chevron";
  chevron.setAttribute("aria-hidden", "true");
  chevron.textContent = "▾";
  rightWrap.appendChild(chevron);

  summary.appendChild(rightWrap);
  details.appendChild(summary);

  const body = document.createElement("div");
  body.className = "accordion-body";
  if (content) {
    body.appendChild(content);
  }
  details.appendChild(body);

  return details;
}
