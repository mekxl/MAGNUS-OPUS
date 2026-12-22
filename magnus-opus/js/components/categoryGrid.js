/**
 * Renderiza a grade das 9 categorias do MAGNUS OPUS
 * e notifica quando o usuário seleciona uma categoria.
 */
export function renderCategoryGrid(container, categories, onSelect) {
  if (!container) {
    throw new Error("Container da grade de categorias não encontrado.");
  }

  container.innerHTML = "";
  const buttons = [];

  categories.forEach((category, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "category-card";
    button.dataset.categoryId = category.id;

    const indexSpan = document.createElement("span");
    indexSpan.className = "category-index";
    indexSpan.textContent = String(index + 1).padStart(2, "0");

    const title = document.createElement("div");
    title.className = "category-name";
    title.textContent = category.name;

    const desc = document.createElement("div");
    desc.className = "category-desc";
    desc.textContent = category.description;

    button.appendChild(indexSpan);
    button.appendChild(title);
    button.appendChild(desc);

    button.addEventListener("click", () => {
      buttons.forEach((btn) => btn.classList.remove("is-active"));
      button.classList.add("is-active");
      onSelect(category);
    });

    buttons.push(button);
    container.appendChild(button);
  });

  if (buttons.length > 0) {
    buttons[0].click();
  }
}
