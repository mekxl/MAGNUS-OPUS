/**
 * Componente reutilizável de seletor (<select>).
 * Aceita opções como array de strings ou objetos { value, label }.
 */
export function createSelectField({
  id,
  label,
  options = [],
  value = "",
  onChange = null
}) {
  const field = document.createElement("div");
  field.className = "field";

  const labelEl = document.createElement("label");
  labelEl.textContent = label;
  labelEl.htmlFor = id;
  field.appendChild(labelEl);

  const select = document.createElement("select");
  select.id = id;

  options.forEach((opt) => {
    const optionEl = document.createElement("option");
    const optValue = typeof opt === "object" ? opt.value : opt;
    const optLabel = typeof opt === "object" ? opt.label : opt;

    optionEl.value = String(optValue);
    optionEl.textContent = String(optLabel);

    if (String(optValue) === String(value)) {
      optionEl.selected = true;
    }

    select.appendChild(optionEl);
  });

  select.addEventListener("change", () => {
    if (typeof onChange === "function") {
      onChange(select.value, select);
    }
  });

  field.appendChild(select);
  return field;
}
