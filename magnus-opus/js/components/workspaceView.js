import { createGenerationArea } from "./ui/generationArea.js";

/**
 * Monta a área de trabalho da aba ativa usando o componente reutilizável generationArea.
 */
export function renderWorkspace(container, category, globalState, callbacks) {
  if (!container) {
    throw new Error("Container da área de trabalho não encontrado.");
  }

  container.innerHTML = "";
  const area = createGenerationArea({ category, globalState, callbacks });
  container.appendChild(area);
}
