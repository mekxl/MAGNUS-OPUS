/**
 * MAGNUS OPUS — Interface do Sistema de Personas Musicais & Biblioteca de Gêneros
 */

import { createCard } from "./ui/card.js";
import { createButton } from "./ui/button.js";
import { createSlider } from "./ui/slider.js";
import { createSelectField } from "./ui/selectField.js";
import { getPersonaList, resolvePersonaProfile } from "../engines/theory/personas.js";
import { getGenreList } from "../engines/theory/genres.js";

const INSTRUMENT_LABELS = [
  { id: "bass", name: "Bass" },
  { id: "sub-bass", name: "Sub Bass" },
  { id: "lead", name: "Lead" },
  { id: "pad", name: "Pad" },
  { id: "pluck", name: "Pluck" },
  { id: "arp", name: "Arp" },
  { id: "chord-stab", name: "Chord / Stab" },
  { id: "synth", name: "Synth" },
  { id: "drums", name: "Drums" }
];

export function renderPersonaWorkspace(
  container,
  personaState,
  savedPresets,
  callbacks
) {
  container.innerHTML = "";
  const profile = resolvePersonaProfile({
    weights: personaState.weights,
    intensity: personaState.intensity
  });

  // 1. Cabeçalho
  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `
    <span class="workspace-kicker">Aba 00 · Inteligência Criativa · Sessões 8.1 & 8.2</span>
    <h2>Personas Musicais & Gêneros</h2>
    <p>Perfil ativo: <strong>${profile.label}</strong></p>
  `;

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";
  actionBar.appendChild(
    createButton({ label: "Aplicar em Todos", variant: "primary", onClick: () => callbacks.onApplyAll() })
  );
  actionBar.appendChild(
    createButton({ label: "Salvar Mistura", variant: "secondary", onClick: () => callbacks.onSavePreset() })
  );
  actionBar.appendChild(
    createButton({ label: "Restaurar Padrão", variant: "ghost", onClick: () => callbacks.onReset() })
  );
  headerCard.appendChild(titleGroup);
  headerCard.appendChild(actionBar);

  // 2. Cartões das 5 Personas
  const personasGrid = document.createElement("div");
  personasGrid.className = "controls-grid";
  getPersonaList().forEach((persona) => {
    const isDominant = profile.dominantId === persona.id;
    const card = document.createElement("div");
    card.style.cssText = `background:#0a0c11;border:1px solid ${isDominant ? "#6e8bff" : "rgba(255,255,255,0.08)"};border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:8px;`;
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="panel-tag">${persona.code}</span>
        <span style="font-size:0.75rem;color:#98a2b8;">${persona.reference}</span>
      </div>
      <strong style="font-size:1rem;">${persona.name}</strong>
      <div style="font-size:0.76rem;color:#86a0ff;">${persona.identity}</div>
      <p style="font-size:0.8rem;color:#98a2b8;flex:1;">${persona.description}</p>
    `;
    card.appendChild(
      createButton({
        label: isDominant ? "Persona Principal" : "Selecionar 100%",
        variant: isDominant ? "primary" : "secondary",
        className: "transport-btn",
        onClick: () => callbacks.onSelectSingle(persona.id)
      })
    );
    personasGrid.appendChild(card);
  });
  const personasCard = createCard({
    title: "5 Produtores Virtuais (Personas)",
    tag: "FILOSOFIAS",
    children: [personasGrid]
  });

  // 3. Mistura (Blend) + Intensidade + Biblioteca de Gêneros
  const mixGrid = document.createElement("div");
  mixGrid.className = "controls-grid";
  mixGrid.appendChild(
    createSlider({
      id: "persona-intensity",
      label: "Intensidade da Inspiração",
      min: 0,
      max: 100,
      value: personaState.intensity,
      unit: "%",
      onChange: (v) => callbacks.onChangeIntensity(v)
    })
  );
  getPersonaList().forEach((persona) => {
    mixGrid.appendChild(
      createSlider({
        id: `mix-${persona.id}`,
        label: `${persona.name} (${profile.weights[persona.id]}%)`,
        min: 0,
        max: 100,
        value: personaState.weights[persona.id] || 0,
        unit: "%",
        onChange: (v) => callbacks.onChangeWeight(persona.id, v)
      })
    );
  });
  const mixCard = createCard({
    title: "Combinação de Personas (Soma Normalizada = 100%)",
    tag: `INTENSIDADE ${personaState.intensity}%`,
    children: [mixGrid]
  });

  // 4. Biblioteca de Gêneros (14 estilos)
  const genreGrid = document.createElement("div");
  genreGrid.className = "controls-grid";
  genreGrid.appendChild(
    createSelectField({
      id: "library-genre-select",
      label: "Gênero da Biblioteca (8.1)",
      options: getGenreList().map((g) => ({
        value: g.id,
        label: `${g.name} (BPM sug.: ${g.suggestedBpm.default})`
      })),
      value: personaState.selectedGenre,
      onChange: (v) => callbacks.onSelectGenre(v)
    })
  );
  const genreCard = createCard({
    title: "Biblioteca de Gêneros (14 estilos — BPM opcional)",
    tag: "GÊNEROS",
    children: [genreGrid]
  });

  // 5. Personalidade Individual por Instrumento
  const instGrid = document.createElement("div");
  instGrid.className = "controls-grid";
  const options = [
    { value: "global", label: "Usar Mistura Global" },
    ...getPersonaList().map((p) => ({ value: p.id, label: p.name }))
  ];
  INSTRUMENT_LABELS.forEach((inst) => {
    instGrid.appendChild(
      createSelectField({
        id: `inst-persona-${inst.id}`,
        label: inst.name,
        options,
        value: personaState.perInstrument[inst.id] || "global",
        onChange: (v) => callbacks.onChangeInstrumentPersona(inst.id, v)
      })
    );
  });
  const instCard = createCard({
    title: "Personalidade Individual por Instrumento",
    tag: "OVERRIDE",
    children: [instGrid]
  });

  container.appendChild(headerCard);
  container.appendChild(personasCard);
  container.appendChild(mixCard);
  container.appendChild(genreCard);
  container.appendChild(instCard);

  if (savedPresets.length > 0) {
    const presetRow = document.createElement("div");
    presetRow.className = "action-bar";
    savedPresets.forEach((pr) => {
      presetRow.appendChild(
        createButton({
          label: `${pr.name} (${pr.intensity}%)`,
          variant: "ghost",
          onClick: () => callbacks.onLoadPreset(pr)
        })
      );
    });
    container.appendChild(
      createCard({ title: "Misturas Salvas", tag: `${savedPresets.length}`, children: [presetRow] })
    );
  }
}
