import { renderWorkspace } from "./magnus-opus/js/components/workspaceView.js";
import { createStatusController } from "./magnus-opus/js/components/statusBar.js";
import { renderTabs } from "./magnus-opus/js/components/ui/tabs.js";
import { musicalState } from "./magnus-opus/js/utils/musicalState.js";
import { SCALES } from "./magnus-opus/js/engines/theory/scales.js";
import { exportSingleTrackMidi } from "./magnus-opus/js/engines/midi/midiExport.js";
import { checkLayersCompatibility } from "./magnus-opus/js/engines/theory/compatibilityChecker.js";
import { audioEngine } from "./magnus-opus/js/engines/audio/audioEngine.js";
import { accelerateMelody } from "./magnus-opus/js/engines/composition/accelerateEngine.js";

import { musicalContext } from "./magnus-opus/js/engines/core/musicalContext.js";
import { historyManager } from "./magnus-opus/js/engines/core/historyManager.js";
import { adaptiveEngine } from "./magnus-opus/js/engines/core/adaptiveEngine.js";

import {
  resolvePersonaProfile,
  applyPersonaToGeneratorParams,
  loadSavedPersonaPresets,
  savePersonaPreset
} from "./magnus-opus/js/engines/theory/personas.js";

import { generateBass } from "./magnus-opus/js/generators/bassGenerator.js";
import { generateSubBass } from "./magnus-opus/js/generators/subBassGenerator.js";
import { generateLead } from "./magnus-opus/js/generators/leadGenerator.js";
import { generatePad, PAD_ATMOSPHERES } from "./magnus-opus/js/generators/padGenerator.js";
import { generatePluck } from "./magnus-opus/js/generators/pluckGenerator.js";
import { generateArp, ARP_DIRECTIONS, ARP_SUBDIVISIONS } from "./magnus-opus/js/generators/arpGenerator.js";
import { generateChordStab, STAB_GENRES } from "./magnus-opus/js/generators/chordGenerator.js";
import { generateSynth, SYNTH_MODES } from "./magnus-opus/js/generators/synthGenerator.js";

import {
  GM_DRUM_MAP,
  generateKick,
  generateClap,
  generateSnare,
  generateClosedHiHat,
  generateOpenHiHat,
  generateRide,
  generateShaker,
  generatePercussion,
  generateCymbals
} from "./magnus-opus/js/generators/drumsGenerator.js";

import { renderBassWorkspace, renderSubBassWorkspace } from "./magnus-opus/js/components/bassPanel.js";
import { renderLeadWorkspace } from "./magnus-opus/js/components/leadPanel.js";
import { renderMelodicWorkspace } from "./magnus-opus/js/components/melodicPanel.js";
import { renderDrumsWorkspace } from "./magnus-opus/js/components/drumsPanel.js";
import { renderPersonaWorkspace } from "./magnus-opus/js/components/personaPanel.js";
import { renderMixerWorkspace } from "./magnus-opus/js/components/mixerPanel.js";
import { renderCompositionOverview } from "./magnus-opus/js/components/compositionOverview.js";

const makeGenId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;

const CATEGORIES = [
  { id: "overview", indexLabel: "00", name: "Overview", role: "MIC" },
  { id: "personas", indexLabel: "01", name: "Personas", role: "Identidade" },
  {
    id: "synth", indexLabel: "02", name: "Synth", role: "Experimental", fileName: "Synth.mid",
    description: "Sequências sintéticas próprias.",
    controls: [
      { id: "mode", label: "Modo Synth", type: "select", options: Object.entries(SYNTH_MODES).map(([value, label]) => ({ value, label })) },
      { id: "bars", label: "Compassos", type: "select", isNumber: true, options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })) },
      { id: "density", label: "Densidade", type: "range", min: 10, max: 100, unit: "%" },
      { id: "complexity", label: "Complexidade", type: "range", min: 0, max: 100, unit: "%" },
      { id: "variation", label: "Variação", type: "range", min: 0, max: 100, unit: "%" }
    ]
  },
  { id: "lead", indexLabel: "03", name: "Lead", role: "Melodia" },
  {
    id: "pad", indexLabel: "04", name: "Pad", role: "Atmosfera", fileName: "Pad.mid",
    description: "Acordes sustentados e camadas atmosféricas.",
    controls: [
      { id: "atmosphere", label: "Atmosfera", type: "select", options: Object.values(PAD_ATMOSPHERES).map((a) => ({ value: a.id, label: a.name })) },
      { id: "bars", label: "Compassos", type: "select", isNumber: true, options: [2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bars` })) },
      { id: "chordChanges", label: "Mudanças Harmônicas", type: "range", min: 1, max: 8 },
      { id: "chordDuration", label: "Duração dos Acordes", type: "range", min: 40, max: 100, unit: "%" },
      { id: "density", label: "Densidade (Vozes)", type: "range", min: 10, max: 100, unit: "%" },
      { id: "complexity", label: "Complexidade", type: "range", min: 0, max: 100, unit: "%" },
      { id: "inversion", label: "Inversão", type: "select", isNumber: true, options: [{ value: "0", label: "Fundamental" }, { value: "1", label: "1ª Inversão" }, { value: "2", label: "2ª Inversão" }] }
    ]
  },
  {
    id: "pluck", indexLabel: "05", name: "Pluck", role: "Percussivo", fileName: "Pluck.mid",
    description: "Notas curtas e percussivas.",
    controls: [
      { id: "bars", label: "Compassos", type: "select", isNumber: true, options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })) },
      { id: "density", label: "Densidade", type: "range", min: 15, max: 100, unit: "%" },
      { id: "complexity", label: "Complexidade", type: "range", min: 0, max: 100, unit: "%" },
      { id: "velocity", label: "Velocidade", type: "range", min: 55, max: 127 },
      { id: "repetition", label: "Repetição", type: "range", min: 0, max: 100, unit: "%" },
      { id: "variation", label: "Variação", type: "range", min: 0, max: 100, unit: "%" },
      { id: "octaveSpan", label: "Extensão (Oitavas)", type: "select", isNumber: true, options: ["1", "2", "3"].map((v) => ({ value: v, label: `${v} Oitava${v !== "1" ? "s" : ""}` })) }
    ]
  },
  {
    id: "arp", indexLabel: "06", name: "Arp", role: "Arpejo", fileName: "Arp.mid",
    description: "Arpejos sincronizados com acordes.",
    controls: [
      { id: "direction", label: "Direção", type: "select", options: Object.entries(ARP_DIRECTIONS).map(([value, label]) => ({ value, label })) },
      { id: "subdivision", label: "Subdivisão", type: "select", options: Object.keys(ARP_SUBDIVISIONS) },
      { id: "bars", label: "Compassos", type: "select", isNumber: true, options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })) },
      { id: "octaves", label: "Oitavas", type: "select", isNumber: true, options: ["1", "2", "3"].map((v) => ({ value: v, label: `${v} Oitava${v !== "1" ? "s" : ""}` })) },
      { id: "density", label: "Densidade", type: "range", min: 20, max: 100, unit: "%" },
      { id: "complexity", label: "Complexidade", type: "range", min: 0, max: 100, unit: "%" },
      { id: "velocity", label: "Velocidade", type: "range", min: 55, max: 127 },
      { id: "repetition", label: "Repetição", type: "range", min: 0, max: 100, unit: "%" },
      { id: "variation", label: "Variação", type: "range", min: 0, max: 100, unit: "%" }
    ]
  },
  {
    id: "chord-stab", indexLabel: "07", name: "Chord / Stab", role: "Harmonia", fileName: "Chord_Stab.mid",
    description: "Stabs curtos e acordes sincopados.",
    controls: [
      { id: "genre", label: "Gênero", type: "select", options: Object.values(STAB_GENRES).map((g) => ({ value: g.id, label: g.name })) },
      { id: "atmosphere", label: "Atmosfera", type: "select", options: [{ value: "dark", label: "Sombria" }, { value: "tense", label: "Tensa" }, { value: "emotional", label: "Emocional" }] },
      { id: "voicing", label: "Voicing", type: "select", options: [{ value: "close", label: "Fechado" }, { value: "open", label: "Aberto" }, { value: "drop2", label: "Drop 2" }, { value: "spread", label: "Spread" }] },
      { id: "inversion", label: "Inversão", type: "select", isNumber: true, options: [{ value: "0", label: "Fundamental" }, { value: "1", label: "1ª Inversão" }, { value: "2", label: "2ª Inversão" }] },
      { id: "bars", label: "Compassos", type: "select", isNumber: true, options: [1, 2, 4, 8].map((b) => ({ value: String(b), label: `${b} Bar${b > 1 ? "s" : ""}` })) },
      { id: "intensity", label: "Intensidade", type: "range", min: 20, max: 100, unit: "%" },
      { id: "complexity", label: "Complexidade", type: "range", min: 0, max: 100, unit: "%" }
    ]
  },
  { id: "bass", indexLabel: "08", name: "Bass", role: "Graves" },
  { id: "sub-bass", indexLabel: "09", name: "Sub Bass", role: "Subgraves" },
  { id: "drums", indexLabel: "10", name: "Drums", role: "Ritmo" },
  { id: "mixer", indexLabel: "11", name: "Mixer & Preview", role: "Áudio + Piano Roll" }
];

const personaState = {
  weights: { "dark-architect": 100, "hit-architect": 0, "nightmare-machine": 0, "neon-dreamer": 0, "arcade-runner": 0 },
  intensity: 80,
  selectedGenre: "dark-techno",
  perInstrument: {}
};

const stateMap = {
  bass: { params: { genre: "dark-techno", algorithm: "hypnotic", kickMode: "independent", bars: 4, sustain: 60, fragmentation: 25, groove: 55, syncopation: 30, density: 55, complexity: 45, repetition: 70, variation: 30, octaveMove: 25 }, result: null, baseResult: null, accel: { intensity: "moderado", isAccelerated: false, addedCount: 0, originalScore: null }, locked: false, enabled: true, volume: 0.85, generationId: null },
  "sub-bass": { params: { mode: "sustained", useBassRef: false, bars: 4, density: 45, variation: 20, octaveMove: 15 }, result: null, locked: false, enabled: true, volume: 0.85, generationId: null },
  lead: { params: { style: "melodic-techno", algorithm: "motif", contour: "arch", bars: 4, complexity: 50, density: 50, avgDuration: 62, rests: 35, range: 14, leaps: 30, motifRepetition: 70, variation: 35 }, result: null, baseResult: null, accel: { intensity: "moderado", isAccelerated: false, addedCount: 0, originalScore: null }, locked: false, enabled: true, volume: 0.78, generationId: null },
  pad: { params: { atmosphere: "dark", bars: 4, chordChanges: 4, chordDuration: 85, density: 60, complexity: 50, inversion: 0 }, result: null, locked: false, enabled: true, volume: 0.55, generationId: null },
  pluck: { params: { bars: 4, density: 60, complexity: 45, velocity: 98, repetition: 65, variation: 35, octaveSpan: 2 }, result: null, locked: false, enabled: true, volume: 0.72, generationId: null },
  arp: { params: { direction: "upDown", subdivision: "1/16", bars: 4, octaves: 2, density: 85, complexity: 50, velocity: 96, repetition: 60, variation: 30 }, result: null, locked: false, enabled: true, volume: 0.65, generationId: null },
  "chord-stab": { params: { genre: "techno", atmosphere: "dark", voicing: "drop2", inversion: 0, bars: 4, intensity: 70, complexity: 50 }, result: null, locked: false, enabled: true, volume: 0.7, generationId: null },
  synth: { params: { mode: "experimental", bars: 4, density: 55, complexity: 55, variation: 40 }, result: null, locked: false, enabled: true, volume: 0.7, generationId: null }
};

const drumsParams = { genre: "dark-techno", kickStyle: "four-on-the-floor", bars: 4, density: 65, variation: 25, swing: 12 };
const drumsResults = {};
const drumsState = {};
Object.keys(GM_DRUM_MAP).forEach((id) => {
  drumsState[id] = { enabled: true, locked: false, volume: id === "kick" ? 0.95 : 0.72, generationId: null };
});

const drumGenerators = {
  kick: (opts) => generateKick({ ...opts, style: drumsParams.kickStyle }),
  clap: generateClap,
  snare: generateSnare,
  "closed-hi-hat": generateClosedHiHat,
  "open-hi-hat": generateOpenHiHat,
  ride: generateRide,
  shaker: generateShaker,
  percussion: generatePercussion,
  cymbals: generateCymbals
};

let activeCategoryId = "overview";
let selectedEditId = "bass";
let activeEnergyCurve = "progressive-build";

function getProfileForInstrument(instrumentId) {
  const overrideId = personaState.perInstrument[instrumentId];
  if (overrideId && overrideId !== "global") {
    return resolvePersonaProfile({ weights: { [overrideId]: 100 }, intensity: personaState.intensity });
  }
  return resolvePersonaProfile({ weights: personaState.weights, intensity: personaState.intensity });
}

function updateSessionReadout(cfg) {
  const readout = document.getElementById("session-readout");
  if (!readout) return;
  const scaleName = SCALES[cfg.scale]?.name || cfg.scale;
  const seedInfo = cfg.seed > 0 ? ` · Seed ${cfg.seed}` : "";
  readout.textContent = `${cfg.bpm} BPM · ${cfg.timeSignature} · ${cfg.root} ${scaleName} · ${cfg.bars} Bars · ${cfg.complexity}%${seedInfo}`;
}

function getAllMixerLayers() {
  const melodic = Object.entries(stateMap).map(([id, slot]) => ({
    id,
    label: CATEGORIES.find((c) => c.id === id)?.name || id,
    isMelodic: true,
    enabled: slot.enabled,
    locked: slot.locked,
    volume: slot.volume,
    generationId: slot.generationId,
    track: slot.result?.track || null
  }));
  const drums = Object.values(GM_DRUM_MAP).map((el) => ({
    id: el.id,
    label: el.name,
    isMelodic: false,
    enabled: drumsState[el.id].enabled,
    locked: drumsState[el.id].locked,
    volume: drumsState[el.id].volume,
    generationId: drumsState[el.id].generationId,
    track: drumsResults[el.id]?.track || null
  }));
  return [...melodic, ...drums];
}

function cloneResult(res) {
  if (!res) return null;
  return {
    ...res,
    meta: { ...res.meta },
    track: { ...res.track, notes: res.track.notes.map((n) => ({ ...n })) }
  };
}

function init() {
  const status = createStatusController();
  const tabList = document.getElementById("tab-list");
  const workspaceArea = document.getElementById("workspace-area");
  let tabsController = null;

  function applyPersonaToAllInstruments() {
    Object.keys(stateMap).forEach((id) => {
      if (stateMap[id].locked) return;
      stateMap[id].params = applyPersonaToGeneratorParams(id, stateMap[id].params, getProfileForInstrument(id));
    });
    Object.assign(drumsParams, applyPersonaToGeneratorParams("drums", drumsParams, getProfileForInstrument("drums")));
    status.setStatus("success", "Personas aplicadas às camadas desbloqueadas.", "Aplicado");
  }

  function runGenerator(id, forceRandom = false, rerender = true) {
    const slot = stateMap[id];
    if (!slot || slot.locked) return false;
    const cfg = musicalState.getEffectiveConfig(id);
    const seed = forceRandom ? null : cfg.seed > 0 ? cfg.seed : null;
    const tunedParams = adaptiveEngine.applyToParams(slot.params);
    const base = { root: cfg.root, scaleId: cfg.scale, octave: cfg.octave, bpm: cfg.bpm, ...tunedParams, seed };

    if (id === "bass") slot.result = generateBass({ ...base, kickTrack: drumsResults.kick?.track || null });
    if (id === "sub-bass") slot.result = generateSubBass({ ...base, referenceBassTrack: slot.params.useBassRef && stateMap.bass.result ? stateMap.bass.result.track : null });
    if (id === "lead") slot.result = generateLead(base);
    if (id === "pad") {
      slot.result = generatePad(base);
      if (slot.result?.progression) musicalContext.setProgression(slot.result.progression);
    }
    if (id === "pluck") slot.result = generatePluck(base);
    if (id === "arp") slot.result = generateArp({ ...base, progression: musicalContext.progression || stateMap.pad.result?.progression || null });
    if (id === "chord-stab") slot.result = generateChordStab(base);
    if (id === "synth") slot.result = generateSynth(base);

    if (id === "bass" || id === "lead") {
      slot.baseResult = cloneResult(slot.result);
      slot.accel = { ...slot.accel, isAccelerated: false, addedCount: 0, originalScore: slot.result?.mis?.score ?? null };
    }

    slot.generationId = makeGenId(id);
    musicalContext.registerLayer(id, { track: slot.result?.track, meta: slot.result?.meta, mis: slot.result?.mis });
    historyManager.push(id, slot.result, forceRandom ? "Regeneração" : "Geração");

    if (!selectedEditId) selectedEditId = id;
    if (rerender) {
      const scoreText = slot.result.meta.score ? ` · MIS ${slot.result.meta.score}/100` : "";
      status.setStatus("success", `${id.toUpperCase()} gerado (${slot.result.meta.noteCount} notas${scoreText}).`, "Gerado");
      openTab(id);
    }
    return true;
  }

  function runAccelerate(id) {
    const slot = stateMap[id];
    if (!slot?.baseResult) return;
    const cfg = musicalState.getEffectiveConfig(id);
    const acc = accelerateMelody({
      instrument: id,
      baseNotes: slot.baseResult.track.notes,
      root: cfg.root,
      scaleId: cfg.scale,
      bars: slot.params.bars || cfg.bars,
      bpm: cfg.bpm,
      genre: slot.params.genre || slot.params.style || "dark-techno",
      intensity: slot.accel.intensity,
      kickTrack: id === "bass" ? drumsResults.kick?.track || null : null
    });

    slot.result = {
      ...slot.baseResult,
      track: { ...slot.baseResult.track, notes: acc.notes },
      mis: acc.acceleratedMis,
      meta: { ...slot.baseResult.meta, noteCount: acc.notes.length, score: acc.acceleratedMis.score, avgDuration: acc.acceleratedMis.stats.avgDuration }
    };
    slot.accel = { intensity: acc.intensity, isAccelerated: true, addedCount: acc.addedCount, originalScore: acc.originalMis.score };
    musicalContext.registerLayer(id, { track: slot.result.track, meta: slot.result.meta, mis: slot.result.mis });
    historyManager.push(id, slot.result, `ACELERAR (${acc.intensity})`);
    status.setStatus("success", `${id.toUpperCase()} acelerado: +${acc.addedCount} nota(s), MIS ${acc.originalMis.score} → ${acc.acceleratedMis.score}.`, "Acelerado");
    openTab(id);
  }

  function restoreOriginal(id) {
    const slot = stateMap[id];
    if (!slot?.baseResult) return;
    slot.result = cloneResult(slot.baseResult);
    slot.accel = { ...slot.accel, isAccelerated: false, addedCount: 0, originalScore: slot.baseResult?.mis?.score ?? null };
    musicalContext.registerLayer(id, { track: slot.result.track, meta: slot.result.meta, mis: slot.result.mis });
    openTab(id);
  }

  function runDrumElement(id) {
    if (drumsState[id]?.locked) return false;
    const cfg = musicalState.getGlobalConfig();
    const fn = drumGenerators[id];
    if (!fn) return false;
    drumsResults[id] = fn({
      genre: drumsParams.genre,
      bars: drumsParams.bars,
      timeSignature: cfg.timeSignature,
      bpm: cfg.bpm,
      density: drumsParams.density,
      variation: drumsParams.variation,
      swing: drumsParams.swing
    });
    drumsState[id].generationId = makeGenId(id);
    if (id === "kick") musicalContext.registerLayer("kick", { track: drumsResults[id].track, meta: drumsResults[id].meta });
    return true;
  }

  function exportLayer(id, fileName) {
    const slot = stateMap[id];
    if (!slot?.result) return;
    const cfg = musicalState.getEffectiveConfig(id);
    const info = exportSingleTrackMidi({ track: slot.result.track, bpm: cfg.bpm, timeSignature: cfg.timeSignature, fileName });
    status.setStatus("success", `Arquivo ${info.fileName} baixado (${info.byteLength} bytes).`, "MIDI exportado");
  }

  function openTab(categoryId) {
    const category = CATEGORIES.find((item) => item.id === categoryId) || CATEGORIES[0];
    activeCategoryId = category.id;
    if (tabsController) tabsController.setActive(category.id);
    const cfg = musicalState.getEffectiveConfig(category.id);

    if (category.id === "overview") {
      const rows = Object.entries(stateMap).map(([id, slot]) => ({
        id,
        name: CATEGORIES.find((c) => c.id === id)?.name || id,
        role: musicalContext.getInstrumentRole(id),
        generated: Boolean(slot.result?.track?.notes?.length),
        locked: slot.locked,
        noteCount: slot.result?.track?.notes?.length || 0,
        misScore: slot.result?.mis?.score ?? null
      }));
      const compat = checkLayersCompatibility({ bass: stateMap.bass.result, subBass: stateMap["sub-bass"].result, lead: stateMap.lead.result, globalConfig: musicalState.getGlobalConfig() });
      renderCompositionOverview(
        workspaceArea,
        {
          rows,
          globalConfig: musicalState.getGlobalConfig(),
          energyCurve: activeEnergyCurve,
          adaptiveSummary: adaptiveEngine.getSummary(),
          compatibilityReport: compat,
          progressionLabel: musicalContext.progression?.symbolSequence || "—"
        },
        {
          onChangeRole: (id, role) => { musicalContext.setInstrumentRole(id, role); openTab("overview"); },
          onGenerateOne: (id) => { runGenerator(id, false, false); openTab("overview"); },
          onGeneratePending: () => {
            let count = 0;
            Object.keys(stateMap).forEach((id) => {
              if (!stateMap[id].result && !stateMap[id].locked) {
                if (runGenerator(id, false, false)) count++;
              }
            });
            status.setStatus("success", `${count} camada(s) pendente(s) gerada(s) dentro do contexto MIC.`, "Overview");
            openTab("overview");
          },
          onOpenTab: (id) => openTab(id),
          onOpenMixer: () => openTab("mixer"),
          onChangeEnergyCurve: (curveId) => { activeEnergyCurve = curveId; openTab("overview"); },
          onFeedback: (tag) => {
            adaptiveEngine.recordFeedback(tag, activeCategoryId);
            status.setStatus("success", `Feedback "${tag}" salvo no Adaptive Engine.`, "Aprendizado");
            openTab("overview");
          },
          onResetAdaptive: () => {
            adaptiveEngine.reset();
            status.setStatus("idle", "Preferências adaptativas resetadas.", "Reset");
            openTab("overview");
          }
        }
      );
      return;
    }

    if (category.id === "mixer") {
      renderMixerWorkspace(
        workspaceArea,
        { layers: getAllMixerLayers(), selectedEditId, isPlaying: audioEngine.isPlaying, loopEnabled: audioEngine.loop, masterVolume: audioEngine.masterVolume, bpm: cfg.bpm, bars: cfg.bars },
        {
          onPlay: () => {
            audioEngine.play({
              layersProvider: getAllMixerLayers,
              bpm: cfg.bpm,
              totalBeats: cfg.bars * 4,
              loop: audioEngine.loop,
              onPlayhead: (beat) => {
                const ph = workspaceArea.querySelector(".pr-playhead");
                const grid = workspaceArea.querySelector(".pr-grid");
                if (ph && grid) ph.style.left = `${(beat / (cfg.bars * 4)) * (grid.clientWidth || 1)}px`;
              }
            });
            openTab("mixer");
          },
          onPause: () => { audioEngine.pause(); openTab("mixer"); },
          onStop: () => { audioEngine.stop(); openTab("mixer"); },
          onToggleLoop: () => { audioEngine.setLoop(!audioEngine.loop); openTab("mixer"); },
          onMasterVolume: (v) => audioEngine.setMasterVolume(v),
          onToggleEnable: (id) => {
            if (stateMap[id]) stateMap[id].enabled = !stateMap[id].enabled;
            else if (drumsState[id]) drumsState[id].enabled = !drumsState[id].enabled;
            openTab("mixer");
          },
          onToggleLock: (id) => {
            if (stateMap[id]) stateMap[id].locked = !stateMap[id].locked;
            else if (drumsState[id]) drumsState[id].locked = !drumsState[id].locked;
            openTab("mixer");
          },
          onLayerVolume: (id, v) => {
            if (stateMap[id]) stateMap[id].volume = v;
            else if (drumsState[id]) drumsState[id].volume = v;
          },
          onSelectEdit: (id) => { selectedEditId = id; openTab("mixer"); },
          onNotesEdited: (id) => { status.setStatus("success", `Notas de ${id} atualizadas no MIDI.`, "Editado"); },
          onRegenerateUnlocked: () => {
            let count = 0;
            Object.keys(stateMap).forEach((id) => { if (runGenerator(id, true, false)) count++; });
            Object.keys(drumGenerators).forEach((id) => { if (runDrumElement(id)) count++; });
            status.setStatus("success", `${count} camada(s) desbloqueada(s) regenerada(s).`, "Regeneração inteligente");
            openTab("mixer");
          }
        }
      );
      return;
    }

    if (category.id === "personas") {
      renderPersonaWorkspace(workspaceArea, personaState, loadSavedPersonaPresets(), {
        onSelectSingle: (id) => { Object.keys(personaState.weights).forEach((k) => { personaState.weights[k] = k === id ? 100 : 0; }); applyPersonaToAllInstruments(); openTab("personas"); },
        onChangeWeight: (id, val) => { personaState.weights[id] = val; },
        onChangeIntensity: (val) => { personaState.intensity = val; },
        onSelectGenre: (genreId) => { personaState.selectedGenre = genreId; drumsParams.genre = genreId; },
        onChangeInstrumentPersona: (instId, val) => { personaState.perInstrument[instId] = val; },
        onApplyAll: () => { applyPersonaToAllInstruments(); openTab("personas"); },
        onSavePreset: () => {
          const name = window.prompt("Nome da mistura personalizada:", "Minha Persona");
          if (!name) return;
          savePersonaPreset(name, personaState.weights, personaState.intensity);
          openTab("personas");
        },
        onLoadPreset: (pr) => { personaState.weights = { ...pr.weights }; personaState.intensity = pr.intensity; applyPersonaToAllInstruments(); openTab("personas"); },
        onReset: () => {
          personaState.weights = { "dark-architect": 100, "hit-architect": 0, "nightmare-machine": 0, "neon-dreamer": 0, "arcade-runner": 0 };
          personaState.intensity = 80;
          personaState.perInstrument = {};
          applyPersonaToAllInstruments();
          openTab("personas");
        }
      });
      return;
    }

    if (category.id === "drums") {
      renderDrumsWorkspace(workspaceArea, drumsParams, drumsResults, cfg, {
        onChangeParam: (k, v) => { drumsParams[k] = v; },
        onGenerateAll: () => { Object.keys(drumGenerators).forEach((id) => runDrumElement(id)); status.setStatus("success", "Kit de bateria gerado.", "Kit pronto"); openTab("drums"); },
        onGenerateOne: (id) => { runDrumElement(id); status.setStatus("success", `${GM_DRUM_MAP[id].name} gerado.`, "Gerado"); openTab("drums"); },
        onDownloadOne: (id) => {
          const res = drumsResults[id];
          if (!res) return;
          const info = exportSingleTrackMidi({ track: res.track, bpm: cfg.bpm, timeSignature: cfg.timeSignature, fileName: GM_DRUM_MAP[id].fileName });
          status.setStatus("success", `Arquivo ${info.fileName} baixado.`, "MIDI exportado");
        }
      });
      return;
    }

    if (category.id === "bass") {
      renderBassWorkspace(workspaceArea, stateMap.bass.params, stateMap.bass.result, cfg, {
        onChangeParam: (k, v) => { stateMap.bass.params[k] = v; },
        onGenerate: () => runGenerator("bass", false),
        onRegenerate: () => runGenerator("bass", true),
        onDownload: () => exportLayer("bass", "Bass.mid"),
        onChangeAccelIntensity: (val) => { stateMap.bass.accel.intensity = val; },
        onAccelerate: () => runAccelerate("bass"),
        onRestoreOriginal: () => restoreOriginal("bass")
      }, stateMap.bass.accel);
      return;
    }

    if (category.id === "sub-bass") {
      renderSubBassWorkspace(workspaceArea, stateMap["sub-bass"].params, stateMap["sub-bass"].result, stateMap["sub-bass"].locked, Boolean(stateMap.bass.result), cfg, {
        onChangeParam: (k, v) => { stateMap["sub-bass"].params[k] = v; },
        onToggleLock: () => { stateMap["sub-bass"].locked = !stateMap["sub-bass"].locked; openTab("sub-bass"); },
        onGenerate: () => runGenerator("sub-bass", false),
        onRegenerate: () => runGenerator("sub-bass", true),
        onDownload: () => exportLayer("sub-bass", "Sub_Bass.mid")
      });
      return;
    }

    if (category.id === "lead") {
      const compat = checkLayersCompatibility({ bass: stateMap.bass.result, subBass: stateMap["sub-bass"].result, lead: stateMap.lead.result, globalConfig: musicalState.getGlobalConfig() });
      renderLeadWorkspace(workspaceArea, stateMap.lead.params, stateMap.lead.result, stateMap.lead.locked, compat, cfg, {
        onChangeParam: (k, v) => { stateMap.lead.params[k] = v; },
        onToggleLock: () => { stateMap.lead.locked = !stateMap.lead.locked; openTab("lead"); },
        onGenerate: () => runGenerator("lead", false),
        onRegenerate: () => runGenerator("lead", true),
        onDownload: () => exportLayer("lead", "Lead.mid"),
        onChangeAccelIntensity: (val) => { stateMap.lead.accel.intensity = val; },
        onAccelerate: () => runAccelerate("lead"),
        onRestoreOriginal: () => restoreOriginal("lead")
      }, stateMap.lead.accel);
      return;
    }

    if (stateMap[category.id]) {
      const slot = stateMap[category.id];
      renderMelodicWorkspace(workspaceArea, category, slot.params, slot.result, slot.locked, cfg, {
        onChangeParam: (k, v) => { slot.params[k] = v; },
        onToggleLock: () => { slot.locked = !slot.locked; openTab(category.id); },
        onGenerate: () => runGenerator(category.id, false),
        onRegenerate: () => runGenerator(category.id, true),
        onDownload: () => exportLayer(category.id, category.fileName)
      });
      return;
    }

    renderWorkspace(workspaceArea, category, cfg, {});
  }

  try {
    tabsController = renderTabs(tabList, CATEGORIES, activeCategoryId, openTab);
    musicalState.subscribe((cfg) => {
      audioEngine.setBpm(cfg.bpm);
      musicalContext.updateConfig({
        root: cfg.root,
        scaleId: cfg.scale,
        bpm: cfg.bpm,
        timeSignature: cfg.timeSignature,
        bars: cfg.bars,
        octave: cfg.octave,
        complexity: cfg.complexity,
        seed: cfg.seed
      });
      updateSessionReadout(cfg);
      openTab(activeCategoryId);
    });

    document.getElementById("global-bpm")?.addEventListener("input", (e) => musicalState.updateGlobalConfig({ bpm: Number(e.target.value) }));
    document.getElementById("global-time-signature")?.addEventListener("change", (e) => musicalState.updateGlobalConfig({ timeSignature: e.target.value }));
    document.getElementById("global-root")?.addEventListener("change", (e) => musicalState.updateGlobalConfig({ root: e.target.value }));
    document.getElementById("global-scale")?.addEventListener("change", (e) => musicalState.updateGlobalConfig({ scale: e.target.value }));
    document.getElementById("global-bars")?.addEventListener("change", (e) => musicalState.updateGlobalConfig({ bars: Number(e.target.value) }));
    document.getElementById("global-octave")?.addEventListener("change", (e) => musicalState.updateGlobalConfig({ octave: Number(e.target.value) }));
    const compIn = document.getElementById("global-complexity");
    const compVal = document.getElementById("global-complexity-value");
    if (compIn && compVal) {
      compIn.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        compVal.textContent = `${val}%`;
        musicalState.updateGlobalConfig({ complexity: val });
      });
    }
    document.getElementById("global-seed")?.addEventListener("input", (e) => musicalState.updateGlobalConfig({ seed: Number(e.target.value) }));

    updateSessionReadout(musicalState.getGlobalConfig());
    openTab("overview");
    status.setStatus("idle");
  } catch (err) {
    console.error(err);
    status.setStatus("error", `Erro ao inicializar interface: ${err.message}`, "Erro");
  }
}

document.addEventListener("DOMContentLoaded", init);
