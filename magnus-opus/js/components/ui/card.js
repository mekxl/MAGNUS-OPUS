/**
 * Componente reutilizável de cartão / painel com cabeçalho opcional.
 */
export function createCard({
  title = "",
  tag = "",
  className = "",
  children = []
}) {
  const section = document.createElement("section");
  section.className = className ? `panel ${className}` : "panel";

  if (title || tag) {
    const header = document.createElement("div");
    header.className = "panel-header";

    if (title) {
      const heading = document.createElement("h3");
      heading.textContent = title;
      header.appendChild(heading);
    }

    if (tag) {
      const tagEl = document.createElement("span");
      tagEl.className = "panel-tag";
      tagEl.textContent = tag;
      header.appendChild(tagEl);
    }

    section.appendChild(header);
  }

  children.forEach((child) => {
    if (child) {
      section.appendChild(child);
    }
  });

  return section;
}
