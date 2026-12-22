import { renderCategoryGrid } from "./js/components/categoryGrid.js";

const CATEGORIES = [
  {
    id: "synth",
    name: "Synth",
    description: "Texturas e linhas sintéticas versáteis.",
    modulePath: "js/generators/synthGenerator.js"
  },
  {
    id: "lead",
    name: "Lead",
    description: "Melodias principais de destaque.",
    modulePath: "js/generators/leadGenerator.js"
  },
  {
    id: "pad",
    name: "Pad",
    description: "Camadas atmosféricas e harmônicas contínuas.",
    modulePath: "js/generators/padGenerator.js"
  },
  {
    id: "pluck",
    name: "Pluck",
    description: "Notas curtas e percussivas para movimento.",
    modulePath: "js/generators/pluckGenerator.js"
  },
  {
    id: "arp",
    name: "Arp",
    description: "Arpejos rítmicos baseados em acordes.",
    modulePath: "js/generators/arpGenerator.js"
  },
  {
    id: "chord-stab",
    name: "Chord / Stab",
    description: "Progressões de acordes e stabs de impacto.",
    modulePath: "js/generators/chordGenerator.js"
  },
  {
    id: "bass",
    name: "Bass",
    description: "Linhas de baixo com groove e coesão harmônica.",
    modulePath: "js/generators/bassGenerator.js"
  },
  {
    id: "sub-bass",
    name: "Sub Bass",
    description: "Graves profundos para sustentação de pista.",
    modulePath: "js/generators/subBassGenerator.js"
  },
  {
    id: "drums",
    name: "Drums",
    description: "Padrões rítmicos para bateria e percussão.",
    modulePath: "js/generators/drumsGenerator.js"
  }
];

function updateSelectionPanel(category) {
  const nameEl = document.getElementById("selected-name");
  const descEl = document.getElementById("selected-description");
  const moduleEl = document.getElementById("selected-module");

  nameEl.textContent = category.name;
  descEl.textContent = category.description;
  moduleEl.textContent = category.modulePath;
}

function setAppReady() {
  const statusPill = document.getElementById("app-status");
  const statusText = document.getElementById("app-status-text");

  statusPill.classList.add("is-ready");
  statusText.textContent = "Módulos carregados";
}

function init() {
  const gridContainer = document.getElementById("category-grid");
  const countEl = document.getElementById("category-count");

  countEl.textContent = `${CATEGORIES.length} instrumentos`;
  renderCategoryGrid(gridContainer, CATEGORIES, updateSelectionPanel);
  setAppReady();
}

document.addEventListener("DOMContentLoaded", init);
