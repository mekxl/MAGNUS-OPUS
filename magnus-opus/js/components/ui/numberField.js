/**
 * Componente reutilizável de campo numérico com unidade opcional.
 */
export function createNumberField({
  id,
  label,
  min = 0,
  max = 999,
  step = 1,
  value = 0,
  unit = "",
  onChange = null
}) {
  const field = document.createElement("div");
  field.className = "field";

  const labelEl = document.createElement("label");
  labelEl.textContent = label;
  labelEl.htmlFor = id;
  field.appendChild(labelEl);

  const wrapper = document.createElement("div");
  wrapper.className = unit ? "input-with-unit" : "";

  const input = document.createElement("input");
  input.type = "number";
  input.id = id;
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);

  input.addEventListener("input", () => {
    const numericValue = Number(input.value);
    if (!Number.isNaN(numericValue) && typeof onChange === "function") {
      onChange(numericValue, input);
    }
  });

  if (unit) {
    wrapper.appendChild(input);
    const unitSpan = document.createElement("span");
    unitSpan.className = "unit";
    unitSpan.textContent = unit;
    wrapper.appendChild(unitSpan);
    field.appendChild(wrapper);
  } else {
    field.appendChild(input);
  }

  return field;
}
