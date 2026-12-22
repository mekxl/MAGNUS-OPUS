/**
 * Componente reutilizável de slider estilo hardware com leitura numérica.
 */
export function createSlider({
  id,
  label,
  min = 0,
  max = 100,
  step = 1,
  value = 50,
  unit = "",
  onChange = null
}) {
  const field = document.createElement("div");
  field.className = "field";

  const labelEl = document.createElement("label");
  labelEl.textContent = label;
  labelEl.htmlFor = id;
  field.appendChild(labelEl);

  const row = document.createElement("div");
  row.className = "range-row";

  const input = document.createElement("input");
  input.type = "range";
  input.id = id;
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);

  const readout = document.createElement("span");
  readout.className = "range-value";
  readout.textContent = `${value}${unit}`;

  input.addEventListener("input", () => {
    const numericValue = Number(input.value);
    readout.textContent = `${numericValue}${unit}`;
    if (typeof onChange === "function") {
      onChange(numericValue, input);
    }
  });

  row.appendChild(input);
  row.appendChild(readout);
  field.appendChild(row);

  return field;
}
