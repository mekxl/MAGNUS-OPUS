import { renderWorkspace } from "./js/components/workspaceView.js";
import { createStatusController } from "./js/components/statusBar.js";

const SCALE_LABELS = {
  minor: "Menor Natural",
  "harmonic-minor": "Menor Harmônica",
  phrygian: "Frígio",
  dorian: "Dórico",
  major: "Maior",
  "pentatonic-minor": "Pentatônica Menor"
};

const CATEGORIES = [
  {
    id: "synth",
    indexLabel: "01",
    name: "Synth",
    role: "Síntese",
    description: "Texturas, frases e linhas sintéticas para camadas principais ou secundárias.",
    modulePath: "js/generators/synthGenerator.js",
    visualizerTitle: "Piano Roll — Synth",
    rows: ["C4", "B3", "A3", "G3", "F3", "E3", "D3", "C3"],
    controls: [
      { id: "density", label: "Densidade", type: "range", min: 10, max: 100, default: 55, unit: "%" },
      { id: "character", label: "Caráter", type: "select", options: ["Neutro", "Dark", "Hipnótico", "Agressivo"], default: "Dark" },
      { id: "syncopation", label: "Síncope", type: "range", min: 0, max: 100, default: 35, unit: "%" }
    ]
  },
  {
    id: "lead",
    indexLabel: "02",
    name: "Lead",
    role: "Melodia",
    description: "Melodias principais com foco em memorabilidade e variação rítmica.",
    modulePath: "js/generators/leadGenerator.js",
    visualizerTitle: "Piano Roll — Lead",
    rows: ["C5", "B4", "A4", "G4", "F4", "E4", "D4", "C4"],
    controls: [
      { id: "density", label: "Densidade", type: "range", min: 10, max: 100, default: 60, unit: "%" },
      { id: "leap", label: "Saltos Melódicos", type: "range", min: 0, max: 100, default: 30, unit: "%" },
      { id: "style", label: "Perfil", type: "select", options: ["Energético", "Emocional", "Catchy", "Dark"], default: "Dark" }
    ]
  },
  {
    id: "pad",
    indexLabel: "03",
    name: "Pad",
    role: "Atmosfera",
    description: "Camadas harmônicas sustentadas para preenchimento e clima da faixa.",
    modulePath: "js/generators/padGenerator.js",
    visualizerTitle: "Piano Roll — Pad",
    rows: ["E4", "D4", "C4", "B3", "A3", "G3", "F3", "E3"],
    controls: [
      { id: "voices", label: "Vozes por Acorde", type: "select", options: ["3 notas", "4 notas", "5 notas"], default: "4 notas" },
      { id: "tension", label: "Tensão Harmônica", type: "range", min: 0, max: 100, default: 40, unit: "%" },
      { id: "sustain", label: "Sustentação", type: "select", options: ["1 Bar", "2 Bars", "4 Bars"], default: "2 Bars" }
    ]
  },
  {
    id: "pluck",
    indexLabel: "04",
    name: "Pluck",
    role: "Percussivo",
    description: "Notas curtas e rítmicas ideais para groove e movimento contínuo.",
    modulePath: "js/generators/pluckGenerator.js",
    visualizerTitle: "Piano Roll — Pluck",
    rows: ["C5", "A4", "G4", "E4", "D4", "C4", "A3", "G3"],
    controls: [
      { id: "density", label: "Densidade", type: "range", min: 15, max: 100, default: 65, unit: "%" },
      { id: "gate", label: "Comprimento (Gate)", type: "range", min: 10, max: 80, default: 25, unit: "%" },
      { id: "swing", label: "Swing", type: "range", min: 0, max: 50, default: 10, unit: "%" }
    ]
  },
  {
    id: "arp",
    indexLabel: "05",
    name: "Arp",
    role: "Arpejo",
    description: "Sequências arpejadas baseadas na escala e progressão global.",
    modulePath: "js/generators/arpGenerator.js",
    visualizerTitle: "Piano Roll — Arp",
    rows: ["C5", "B4", "A4", "G4", "E4", "C4", "A3", "E3"],
    controls: [
      { id: "mode", label: "Direção", type: "select", options: ["Up", "Down", "Up/Down", "Random"], default: "Up/Down" },
      { id: "rate", label: "Subdivisão", type: "select", options: ["1/8", "1/16", "1/16T"], default: "1/16" },
      { id: "range", label: "Extensão", type: "select", options: ["1 Oitava", "2 Oitavas"], default: "2 Oitavas" }
    ]
  },
  {
    id: "chord-stab",
    indexLabel: "06",
    name: "Chord / Stab",
    role: "Harmonia",
    description: "Progressões de acordes e stabs curtos para impacto em pista.",
    modulePath: "js/generators/chordGenerator.js",
    visualizerTitle: "Piano Roll — Chord / Stab",
    rows: ["C4", "B3", "A3", "G3", "F3", "E3", "D3", "C3"],
    controls: [
      { id: "format", label: "Formato", type: "select", options: ["Acordes Longos", "Stabs Rítmicos"], default: "Stabs Rítmicos" },
      { id: "voicing", label: "Voicing", type: "select", options: ["Fechado", "Aberto", "Inversão"], default: "Aberto" },
      { id: "tension", label: "Tensão", type: "range", min: 0, max: 100, default: 50, unit: "%" }
    ]
  },
  {
    id: "bass",
    indexLabel: "07",
    name: "Bass",
    role: "Graves",
    description: "Linhas de baixo com peso, groove e encaixe harmônico.",
    modulePath: "js/generators/bassGenerator.js",
    visualizerTitle: "Piano Roll — Bass",
    rows: ["C3", "B2", "A2", "G2", "F2", "E2", "D2", "C2"],
    controls: [
      { id: "style", label: "Estilo de Baixo", type: "select", options: ["Fundamental", "Fundamental + 5ª", "Rolling Bass", "Offbeat"], default: "Rolling Bass" },
      { id: "density", label: "Densidade", type: "range", min: 20, max: 100, default: 70, unit: "%" },
      { id: "velocityVar", label: "Variação Velocity", type: "range", min: 0, max: 100, default: 25, unit: "%" }
    ]
  },
  {
    id: "sub-bass",
    indexLabel: "08",
    name: "Sub Bass",
    role: "Subgraves",
    description: "Fundação grave limpa e estável para sustentar o drop.",
    modulePath: "js/generators/subBassGenerator.js",
    visualizerTitle: "Piano Roll — Sub Bass",
    rows: ["G2", "F2", "E2", "D2", "C2", "B1", "A1", "G1"],
    controls: [
      { id: "movement", label: "Movimento", type: "select", options: ["Estático", "Tônica / Oitava", "Slide Raro"], default: "Estático" },
      { id: "density", label: "Densidade", type: "range", min: 10, max: 100, default: 40, unit: "%" }
    ]
  },
  {
    id: "drums",
    indexLabel: "09",
    name: "Drums",
    role: "Ritmo",
    description: "Padrões rítmicos de bateria para canais separados no FL Studio.",
    modulePath: "js/generators/drumsGenerator.js",
    visualizerTitle: "Step Sequencer — Drums",
    rows: ["Kick", "Snare", "Clap", "OH Hat", "CH Hat", "Perc"],
    controls: [
      { id: "groove", label: "Padrão", type: "select", options: ["Four-on-the-Floor", "Breakbeat", "Minimal", "Hard Groove"], default: "Four-on-the-Floor" },
      { id: "density", label: "Preenchimento", type: "range", min: 10, max: 100, default: 50, unit: "%" },
      { id: "swing", label: "Swing", type: "range", min: 0, max: 50, default: 12, unit: "%" }
    ]
  }
];

const globalState = {
  bpm: 128,
  root: "A",
  scale: "minor",
  bars: 4,
  octave: 3,
  activeCategoryId: "synth"
};

function updateSessionReadout() {
  const readout = document.getElementById("session-readout");
  const scaleName = SCALE_LABELS[globalState.scale] || globalState.scale;
  readout.textContent = `${globalState.bpm} BPM · ${globalState.root} ${scaleName} · ${globalState.bars} Bars`;
}

function init() {
  const status = createStatusController();
  const tabList = document.getElementById("tab-list");
  const workspaceArea = document.getElementById("workspace-area");

  function openTab(categoryId) {
    const category = CATEGORIES.find((item) => item.id === categoryId) || CATEGORIES[0];
    globalState.activeCategoryId = category.id;

    tabList.querySelectorAll(".tab-button").forEach((btn) => {
      const isActive = btn.dataset.categoryId === category.id;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    renderWorkspace(workspaceArea, category, globalState, {
      onGenerate: (cat) => {
        status.setStatus(
          "loading",
          `O motor de geração de ${cat.name} ainda não foi implementado (previsto para as próximas sessões). Nenhum dado falso foi gerado.`,
          "Aguardando motor"
        );
      },
      onExport: (cat) => {
        status.setStatus(
          "error",
          `Exportação MIDI de ${cat.name} indisponível nesta sessão. O exportador .mid será conectado após os motores musicais.`,
          "MIDI pendente"
        );
      }
    });
  }

  // Monta as 9 abas
  CATEGORIES.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tab-button";
    button.role = "tab";
    button.dataset.categoryId = category.id;
    button.setAttribute("aria-selected", "false");

    const idx = document.createElement("span");
    idx.className = "tab-index";
    idx.textContent = category.indexLabel;

    const label = document.createElement("span");
    label.textContent = category.name;

    button.appendChild(idx);
    button.appendChild(label);
    button.addEventListener("click", () => openTab(category.id));
    tabList.appendChild(button);
  });

  // Conecta painel de configurações globais ao estado real
  document.getElementById("global-bpm").addEventListener("input", (e) => {
    globalState.bpm = Number(e.target.value) || 128;
    updateSessionReadout();
    openTab(globalState.activeCategoryId);
  });

  document.getElementById("global-root").addEventListener("change", (e) => {
    globalState.root = e.target.value;
    updateSessionReadout();
    openTab(globalState.activeCategoryId);
  });

  document.getElementById("global-scale").addEventListener("change", (e) => {
    globalState.scale = e.target.value;
    updateSessionReadout();
  });

  document.getElementById("global-bars").addEventListener("change", (e) => {
    globalState.bars = Number(e.target.value) || 4;
    updateSessionReadout();
  });

  document.getElementById("global-octave").addEventListener("change", (e) => {
    globalState.octave = Number(e.target.value) || 3;
  });

  // Botões de teste visual dos estados no rodapé
  document.querySelectorAll("[data-test-state]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.testState;
      if (target === "loading") {
        status.setStatus("loading", "Teste visual: estado de carregamento ativo.", "Carregando...");
      } else if (target === "success") {
        status.setStatus("success", "Teste visual: operação concluída com sucesso.", "Sucesso");
      } else if (target === "error") {
        status.setStatus("error", "Teste visual: exemplo de alerta de erro.", "Erro");
      }
    });
  });

  updateSessionReadout();
  openTab("synth");
  status.setStatus("idle");
}

document.addEventListener("DOMContentLoaded", init);
