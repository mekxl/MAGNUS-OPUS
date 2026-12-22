/**
 * Componente reutilizável de botão.
 * Variantes: "primary" | "secondary" | "chip" | "ghost"
 */
export function createButton({
  label,
  variant = "secondary",
  icon = "",
  type = "button",
  className = "",
  title = "",
  disabled = false,
  dataset = {},
  onClick = null
}) {
  const button = document.createElement("button");
  button.type = type;

  const variantClass =
    variant === "primary"
      ? "btn btn-primary"
      : variant === "chip"
      ? "btn-chip"
      : variant === "ghost"
      ? "btn btn-ghost"
      : "btn btn-secondary";

  button.className = className ? `${variantClass} ${className}` : variantClass;
  button.disabled = Boolean(disabled);

  if (title) {
    button.title = title;
  }

  Object.entries(dataset).forEach(([key, value]) => {
    button.dataset[key] = String(value);
  });

  if (icon) {
    const iconSpan = document.createElement("span");
    iconSpan.className = "btn-icon";
    iconSpan.setAttribute("aria-hidden", "true");
    iconSpan.textContent = icon;
    button.appendChild(iconSpan);
  }

  const labelSpan = document.createElement("span");
  labelSpan.textContent = label;
  button.appendChild(labelSpan);

  if (typeof onClick === "function") {
    button.addEventListener("click", (event) => onClick(event, button));
  }

  return button;
}
