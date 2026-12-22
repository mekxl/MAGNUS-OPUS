/**
 * Componente reutilizável de mensagem contextual.
 * Tipos: "info" | "loading" | "success" | "error"
 */
const MESSAGE_ICONS = {
  info: "i",
  loading: "◌",
  success: "✓",
  error: "!"
};

export function createMessage({ text, type = "info", className = "" }) {
  const safeType = ["info", "loading", "success", "error"].includes(type)
    ? type
    : "info";

  const box = document.createElement("div");
  box.className = className
    ? `inline-message is-${safeType} ${className}`
    : `inline-message is-${safeType}`;
  box.setAttribute("role", safeType === "error" ? "alert" : "status");

  const icon = document.createElement("span");
  icon.className = "inline-message-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = MESSAGE_ICONS[safeType];

  const messageText = document.createElement("span");
  messageText.textContent = text;

  box.appendChild(icon);
  box.appendChild(messageText);

  return box;
}
