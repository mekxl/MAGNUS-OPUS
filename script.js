import { renderWorkspace } from "./magnus-opus/js/components/workspaceView.js";
import { createStatusController } from "./magnus-opus/js/components/statusBar.js";
import { renderTabs } from "./magnus-opus/js/components/ui/tabs.js";
import { musicalState } from "./magnus-opus/js/utils/musicalState.js";
import { SCALES } from "./magnus-opus/js/engines/theory/scales.js";
import { generateBass } from "./magnus-opus/js/generators/bassGenerator.js";
import { generateSubBass } from "./magnus-opus/js/generators/subBassGenerator.js";
import { generateLead } from "./magnus-opus/js/generators/leadGenerator.js";
import { exportSingleTrackMidi } from "./magnus-opus/js/engines/midi/midiExport.js";
import { checkLayersCompatibility } from "./magnus-opus/js/engines/theory/compatibilityChecker.js";
import { renderBassWorkspace, renderSubBassWorkspace } from "./magnus-opus/js/components/bassPanel.js";
import { renderLeadWorkspace } from "./magnus-opus/js/components/leadPanel.js";

const CATEGORIES = [
  { id: "synth", indexLabel: "01", name: "Synth", role: "Síntese", description: "Texturas, frases e linhas sintéticas para camadas principais ou secundárias.", modulePath: "magnus-opus/js/generators/synthGenerator.js", visualizerTitle: "Piano Roll — Synth", rows: ["C4", "B3", "A3", "G3", "F3", "E3", "D3", "C3"], controls: [{ id: "density", label: "Densidade", type: "range", min: 10, max: 100, default: 55, unit: "%" }, { id: "character", label: "Caráter", type: "select", options: ["Neutro", "Dark", "Hipnótico", "Agressivo"], default: "Dark" }, { id: "syncopation", label: "Síncope", type: "range", min: 0, max: 100, default: 35, unit: "%" }] },
  { id: "lead", indexLabel: "02", name: "Lead", role: "Melodia", description: "Melodias principais com foco em memorabilidade e variação rítmica.", modulePath: "magnus-opus/js/generators/leadGenerator.js" },
  { id: "pad", indexLabel: "03", name: "Pad", role: "Atmosfera", description: "Camadas harmônicas sustentadas para preenchimento e clima da faixa.", modulePath: "magnus-opus/js/generators/padGenerator.js", visualizerTitle: "Piano Roll — Pad", rows: ["E4", "D4", "C4", "B3", "A3", "G3", "F3", "E3"], controls: [{ id: "voices", label: "Vozes por Acorde", type: "select", options: ["3 notas", "4 notas", "5 notas"], default: "4 notas" }, { id: "tension", label: "Tensão Harmônica", type: "range", min: 0, max: 100, default: 40, unit: "%" }, { id: "sustain", label: "Sustentação", type: "select", options: ["1 Bar", "2 Bars", "4 Bars"], default: "2 Bars" }] },
  { id: "pluck", indexLabel: "04", name: "Pluck", role: "Percussivo", description: "Notas curtas e rítmicas ideais para groove e movimento contínuo.", modulePath: "magnus-opus/js/generators/pluckGenerator.js", visualizerTitle: "Piano Roll — Pluck", rows: ["C5", "A4", "G4", "E4", "D4", "C4", "A3", "G3"], controls: [{ id: "density", label: "Densidade", type: "range", min: 15, max: 100, default: 65, unit: "%" }, { id: "gate", label: "Comprimento (Gate)", type: "range", min: 10, max: 80, default: 25, unit: "%" }, { id: "swing", label: "Swing", type: "range", min: 0, max: 50, default: 10, unit: "%" }] },
  { id: "arp", indexLabel: "05", name: "Arp", role: "Arpejo", description: "Sequências arpejadas baseadas na escala e progressão global.", modulePath: "magnus-opus/js/generators/arpGenerator.js", visualizerTitle: "Piano Roll — Arp", rows: ["C5", "B4", "A4", "G4", "E4", "C4", "A3", "E3"], controls: [{ id: "mode", label: "Direção", type: "select", options: ["Up", "Down", "Up/Down", "Random"], default: "Up/Down" }, { id: "rate", label: "Subdivisão", type: "select", options: ["1/8", "1/16", "1/16T"], default: "1/16" }, { id: "range", label: "Extensão", type: "select", options: ["1 Oitava", "2 Oitavas"], default: "2 Oitavas" }] },
  { id: "chord-stab", indexLabel: "06", name: "Chord / Stab", role: "Harmonia", description: "Progressões de acordes e stabs curtos para impacto em pista.", modulePath: "magnus-opus/js/generators/chordGenerator.js", visualizerTitle: "Piano Roll — Chord / Stab", rows: ["C4", "B3", "A3", "G3", "F3", "E3", "D3", "C3"], controls: [{ id: "format", label: "Formato", type: "select", options: ["Acordes Longos", "Stabs Rítmicos"], default: "Stabs Rítmicos" }, { id: "voicing", label: "Voicing", type: "select", options: ["Fechado", "Aberto", "Inversão"], default: "Aberto" }, { id: "tension", label: "Tensão", type: "range", min: 0, max: 100, default: 50, unit: "%" }] },
  { id: "bass", indexLabel: "07", name: "Bass", role: "Graves", description: "Linhas de baixo com peso, groove e encaixe harmônico.", modulePath: "magnus-opus/js/generators/bassGenerator.js" },
  { id: "sub-bass", indexLabel: "08", name: "Sub Bass", role: "Subgraves", description: "Fundação grave limpa e estável para sustentar o drop.", modulePath: "magnus-opus/js/generators/subBassGenerator.js" },
  { id: "drums", indexLabel: "09", name: "Drums", role: "Ritmo", description: "Padrões rítmicos de bateria para canais separados no FL Studio.", modulePath: "magnus-opus/js/generators/drumsGenerator.js", visualizerTitle: "Step Sequencer — Drums", rows: ["Kick", "Snare", "Clap", "OH Hat", "CH Hat", "Perc"], controls: [{ id: "groove", label: "Padrão", type: "select", options: ["Four-on-the-Floor", "Breakbeat", "Minimal", "Hard Groove"], default: "Four-on-the-Floor" }, { id: "density", label: "Preenchimento", type: "range", min: 10, max: 100, default: 50, unit: "%" }, { id: "swing", label: "Swing", type: "range", min: 0, max: 50, default: 12, unit: "%" }] }
];

// Estados independentes por camada (regenerar uma não altera as outras)
const bassParams = { genre: "dark-techno", algorithm: "hypnotic", bars: 4, groove: 55, syncopation: 40, density: 65, complexity: 45, repetition: 65, variation: 35, octaveMove: 30, noteDuration: 28 };
let bassResult = null;

const subParams = { mode: "sustained", useBassRef: false, bars: 4, density: 45, variation: 20, octaveMove: 15 };
let subResult = null;
let subLocked = false;

const leadParams = { style: "melodic-techno", algorithm: "motif", bars: 4, complexity: 50, density: 55, range: 14, leaps: 35, motifRepetition: 65, variation: 40 };
let leadResult = null;
let leadLocked = false;

let activeCategoryId = "lead";

function updateSessionReadout(cfg) {
  const readout = document.getElementById("session-readout");
  if (!readout) return;
  const scaleName = SCALES[cfg.scale]?.name || cfg.scale;
  const seedInfo = cfg.seed > 0 ? ` · Seed ${cfg.seed}` : "";
  readout.textContent = `${cfg.bpm} BPM · ${cfg.timeSignature} · ${cfg.root} ${scaleName} · ${cfg.bars} Bars · ${cfg.complexity}%${seedInfo}`;
}

function init() {
  const status = createStatusController();
  const tabList = document.getElementById("tab-list");
  const workspaceArea = document.getElementById("workspace-area");
  let tabsController = null;

  try {
    function runBassGeneration(forceRandomSeed = false) {
      const cfg = musicalState.getEffectiveConfig("bass");
      const seed = forceRandomSeed ? null : cfg.seed > 0 ? cfg.seed : null;
      bassResult = generateBass({ root: cfg.root, scaleId: cfg.scale, octave: cfg.octave, bpm: cfg.bpm, ...bassParams, seed });
      status.setStatus("success", `Bass gerado (${bassResult.meta.genreName}) — ${bassResult.meta.noteCount} notas. Sub Bass e Lead permaneceram intactos.`, "Bass pronto");
      openTab("bass");
    }

    function runSubGeneration(forceRandomSeed = false) {
      if (subLocked) {
        status.setStatus("error", "Sub Bass está travado (Lock). Destrave para gerar novamente.", "Travado");
        return;
      }
      const cfg = musicalState.getEffectiveConfig("sub-bass");
      const seed = forceRandomSeed ? null : cfg.seed > 0 ? cfg.seed : null;
      subResult = generateSubBass({ root: cfg.root, scaleId: cfg.scale, bpm: cfg.bpm, ...subParams, referenceBassTrack: subParams.useBassRef && bassResult ? bassResult.track : null, seed });
      status.setStatus("success", `Sub Bass gerado (${subResult.meta.modeName}) — ${subResult.meta.noteCount} notas. Bass e Lead permaneceram intactos.`, "Sub pronto");
      openTab("sub-bass");
    }

    function runLeadGeneration(forceRandomSeed = false) {
      if (leadLocked) {
        status.setStatus("error", "Lead está travado (Lock). Destrave para gerar novamente.", "Travado");
        return;
      }
      const cfg = musicalState.getEffectiveConfig("lead");
      const seed = forceRandomSeed ? null : cfg.seed > 0 ? cfg.seed : null;
      leadResult = generateLead({ root: cfg.root, scaleId: cfg.scale, octave: cfg.octave, bpm: cfg.bpm, ...leadParams, seed });
      status.setStatus("success", `Lead gerado (${leadResult.meta.styleName} / ${leadResult.meta.algorithmName}) — ${leadResult.meta.noteCount} notas. Bass e Sub Bass permaneceram intactos.`, "Lead pronto");
      openTab("lead");
    }

    function openTab(categoryId) {
      const category = CATEGORIES.find((item) => item.id === categoryId) || CATEGORIES[0];
      activeCategoryId = category.id;
      if (tabsController) tabsController.setActive(category.id);

      const effectiveConfig = musicalState.getEffectiveConfig(category.id);

      if (category.id === "lead") {
        const compat = checkLayersCompatibility({ bass: bassResult, subBass: subResult, lead: leadResult, globalConfig: musicalState.getGlobalConfig() });
        renderLeadWorkspace(workspaceArea, leadParams, leadResult, leadLocked, compat, effectiveConfig, {
          onChangeParam: (key, val) => { leadParams[key] = val; },
          onToggleLock: () => {
            leadLocked = !leadLocked;
            status.setStatus(leadLocked ? "loading" : "idle", leadLocked ? "Lead travado." : "Lead destravado.", leadLocked ? "Travado" : "Sistema pronto");
            openTab("lead");
          },
          onGenerate: () => runLeadGeneration(false),
          onRegenerate: () => runLeadGeneration(true),
          onDownload: () => {
            if (!leadResult) return;
            const info = exportSingleTrackMidi({ track: leadResult.track, bpm: effectiveConfig.bpm, timeSignature: effectiveConfig.timeSignature, fileName: "Lead.mid" });
            status.setStatus("success", `Arquivo ${info.fileName} baixado (${info.byteLength} bytes).`, "MIDI exportado");
          }
        });
        return;
      }

      if (category.id === "bass") {
        renderBassWorkspace(workspaceArea, bassParams, bassResult, effectiveConfig, {
          onChangeParam: (key, val) => { bassParams[key] = val; },
          onGenerate: () => runBassGeneration(false),
          onRegenerate: () => runBassGeneration(true),
          onDownload: () => {
            if (!bassResult) return;
            const info = exportSingleTrackMidi({ track: bassResult.track, bpm: effectiveConfig.bpm, timeSignature: effectiveConfig.timeSignature, fileName: "Bass.mid" });
            status.setStatus("success", `Arquivo ${info.fileName} baixado (${info.byteLength} bytes).`, "MIDI exportado");
          }
        });
        return;
      }

      if (category.id === "sub-bass") {
        renderSubBassWorkspace(workspaceArea, subParams, subResult, subLocked, Boolean(bassResult), effectiveConfig, {
          onChangeParam: (key, val) => { subParams[key] = val; },
          onToggleLock: () => {
            subLocked = !subLocked;
            status.setStatus(subLocked ? "loading" : "idle", subLocked ? "Sub Bass travado." : "Sub Bass destravado.", subLocked ? "Travado" : "Sistema pronto");
            openTab("sub-bass");
          },
          onGenerate: () => runSubGeneration(false),
          onRegenerate: () => runSubGeneration(true),
          onDownload: () => {
            if (!subResult) return;
            const info = exportSingleTrackMidi({ track: subResult.track, bpm: effectiveConfig.bpm, timeSignature: effectiveConfig.timeSignature, fileName: "Sub_Bass.mid" });
            status.setStatus("success", `Arquivo ${info.fileName} baixado (${info.byteLength} bytes).`, "MIDI exportado");
          }
        });
        return;
      }

      renderWorkspace(workspaceArea, category, effectiveConfig, {
        onGenerate: (cat) => {
          const cfg = musicalState.getEffectiveConfig(cat.id);
          const activeScale = musicalState.getActiveScale(cat.id);
          status.setStatus("loading", `Configuração lida para ${cat.name}: ${cfg.root} ${activeScale.scaleName} (${activeScale.noteNames.join(", ")}) a ${cfg.bpm} BPM.`, "Aguardando gerador");
        },
        onExport: (cat) => {
          status.setStatus("error", `Exportação MIDI de ${cat.name} ainda não implementada nesta sessão.`, "MIDI pendente");
        },
        onTransport: (actionId, cat) => {
          status.setStatus("loading", `Controle "${actionId.toUpperCase()}" de ${cat.name} aguardando conexão com o áudio.`, "Áudio pendente");
        }
      });
    }

    tabsController = renderTabs(tabList, CATEGORIES, activeCategoryId, openTab);

    musicalState.subscribe((cfg) => {
      updateSessionReadout(cfg);
      openTab(activeCategoryId);
    });

    const bpmEl = document.getElementById("global-bpm");
    if (bpmEl) bpmEl.addEventListener("input", (e) => musicalState.updateGlobalConfig({ bpm: Number(e.target.value) }));

    const tsEl = document.getElementById("global-time-signature");
    if (tsEl) tsEl.addEventListener("change", (e) => musicalState.updateGlobalConfig({ timeSignature: e.target.value }));

    const rootEl = document.getElementById("global-root");
    if (rootEl) rootEl.addEventListener("change", (e) => musicalState.updateGlobalConfig({ root: e.target.value }));

    const scaleEl = document.getElementById("global-scale");
    if (scaleEl) scaleEl.addEventListener("change", (e) => musicalState.updateGlobalConfig({ scale: e.target.value }));

    const barsEl = document.getElementById("global-bars");
    if (barsEl) barsEl.addEventListener("change", (e) => musicalState.updateGlobalConfig({ bars: Number(e.target.value) }));

    const octEl = document.getElementById("global-octave");
    if (octEl) octEl.addEventListener("change", (e) => musicalState.updateGlobalConfig({ octave: Number(e.target.value) }));

    const complexityInput = document.getElementById("global-complexity");
    const complexityValue = document.getElementById("global-complexity-value");
    if (complexityInput && complexityValue) {
      complexityInput.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        complexityValue.textContent = `${val}%`;
        musicalState.updateGlobalConfig({ complexity: val });
      });
    }

    const seedEl = document.getElementById("global-seed");
    if (seedEl) seedEl.addEventListener("input", (e) => musicalState.updateGlobalConfig({ seed: Number(e.target.value) }));

    document.querySelectorAll("[data-test-state]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.testState;
        if (target === "loading") status.setStatus("loading", "Teste visual: estado de carregamento ativo.", "Carregando...");
        else if (target === "success") status.setStatus("success", "Teste visual: operação concluída com sucesso.", "Sucesso");
        else if (target === "error") status.setStatus("error", "Teste visual: exemplo de alerta de erro.", "Erro");
      });
    });

    updateSessionReadout(musicalState.getGlobalConfig());
    openTab("lead");
    status.setStatus("idle");
  } catch (err) {
    console.error(err);
    status.setStatus("error", `Erro ao inicializar interface: ${err.message}`, "Erro");
  }
}

document.addEventListener("DOMContentLoaded", init);
