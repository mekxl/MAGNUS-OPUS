import { createButton } from "./button.js";

/**
 * Componente reutilizável de controles de reprodução (Play, Pause, Stop, Loop).
 * A reprodução sonora real será conectada quando o motor de áudio (Web Audio API) for criado.
 */
export function createTransportControls({ onAction = null } = {}) {
  const bar = document.createElement("div");
  bar.className = "transport-bar";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Controles de reprodução");

  const actions = [
    { id: "play", label: "Play", icon: "▶" },
    { id: "pause", label: "Pause", icon: "⏸" },
    { id: "stop", label: "Stop", icon: "■" },
    { id: "loop", label: "Loop", icon: "↻" }
  ];

  actions.forEach((action) => {
    const btn = createButton({
      label: action.label,
      icon: action.icon,
      variant: "ghost",
      className: "transport-btn",
      dataset: { transport: action.id },
      onClick: () => {
        if (typeof onAction === "function") {
          onAction(action.id);
        }
      }
    });
    bar.appendChild(btn);
  });

  const statusTag = document.createElement("span");
  statusTag.className = "transport-status";
  statusTag.textContent = "Áudio pendente";
  bar.appendChild(statusTag);

  return bar;
}
