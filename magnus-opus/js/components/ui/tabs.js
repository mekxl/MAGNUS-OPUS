/**
 * Componente reutilizável de navegação por abas.
 */
export function renderTabs(container, items, activeId, onSelect) {
  if (!container) {
    throw new Error("Container de abas não encontrado.");
  }

  container.innerHTML = "";
  const buttons = [];

  items.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tab-button";
    button.role = "tab";
    button.dataset.categoryId = item.id;

    const isActive = item.id === activeId;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-selected", String(isActive));

    if (item.indexLabel) {
      const idx = document.createElement("span");
      idx.className = "tab-index";
      idx.textContent = item.indexLabel;
      button.appendChild(idx);
    }

    const label = document.createElement("span");
    label.textContent = item.name;
    button.appendChild(label);

    button.addEventListener("click", () => {
      buttons.forEach((btn) => {
        const selected = btn.dataset.categoryId === item.id;
        btn.classList.toggle("is-active", selected);
        btn.setAttribute("aria-selected", String(selected));
      });
      if (typeof onSelect === "function") {
        onSelect(item.id);
      }
    });

    buttons.push(button);
    container.appendChild(button);
  });

  return {
    setActive(nextId) {
      buttons.forEach((btn) => {
        const selected = btn.dataset.categoryId === nextId;
        btn.classList.toggle("is-active", selected);
        btn.setAttribute("aria-selected", String(selected));
      });
    }
  };
}
