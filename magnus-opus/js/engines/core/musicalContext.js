/**
 * MAGNUS OPUS — Musical Context Engine (MIC · Fase 1)
 * Núcleo central de contexto musical compartilhado entre todos os geradores.
 * Centraliza tonalidade, escala, BPM, progressão harmônica por compasso,
 * funções dos instrumentos, camadas geradas e registros ocupados.
 */

import { getScalePitchClasses } from "../theory/scales.js";
import { generateProgression } from "../theory/progressions.js";
import { midiToNote } from "../theory/notes.js";

export const DEFAULT_INSTRUMENT_ROLES = Object.freeze({
  lead: "main-hook",
  bass: "rhythmic-driver",
  "sub-bass": "sub-foundation",
  pad: "atmospheric",
  arp: "arpeggiated",
  pluck: "countermelody",
  "chord-stab": "accent-stab",
  synth: "ostinato",
  drums: "rhythmic-driver"
});

class MusicalContextEngine {
  constructor() {
    this.config = {
      root: "A",
      scaleId: "minor",
      bpm: 128,
      timeSignature: "4/4",
      bars: 4,
      octave: 3,
      complexity: 50,
      energy: 60,
      tension: 45,
      density: 55,
      harmonicStyle: "dark",
      seed: 101
    };

    this.progression = null;
    this.roles = { ...DEFAULT_INSTRUMENT_ROLES };
    this.layers = new Map(); // instrumentId -> { track, meta, mis, dna, updatedAt }
    this.listeners = new Set();

    this.rebuildProgression();
  }

  /**
   * Atualiza o contexto global e reconstrói a progressão harmônica se necessário.
   */
  updateConfig(partial = {}, { rebuildHarmony = true } = {}) {
    const prev = this.config;
    this.config = { ...prev, ...partial };

    const harmonyChanged =
      rebuildHarmony &&
      (!this.progression ||
        prev.root !== this.config.root ||
        prev.scaleId !== this.config.scaleId ||
        prev.bars !== this.config.bars ||
        prev.harmonicStyle !== this.config.harmonicStyle ||
        prev.complexity !== this.config.complexity ||
        prev.seed !== this.config.seed);

    if (harmonyChanged) {
      this.rebuildProgression();
    }

    this._notify();
    return this.getSnapshot();
  }

  /**
   * Gera ou regenera a progressão harmônica compartilhada para toda a composição.
   */
  rebuildProgression(customOptions = {}) {
    const cfg = this.config;
    const safeBars = Math.max(1, Math.min(16, Math.trunc(Number(cfg.bars) || 4)));
    const chordCount = customOptions.chordCount || Math.min(8, Math.max(1, safeBars));

    this.progression = generateProgression({
      root: cfg.root,
      scaleId: cfg.scaleId,
      chordCount,
      bars: safeBars,
      complexity: cfg.complexity,
      style: customOptions.style || cfg.harmonicStyle || "dark",
      variation: customOptions.variation ?? 35,
      octave: Math.max(3, Math.min(4, Number(cfg.octave) || 3)),
      seed: customOptions.seed ?? (cfg.seed > 0 ? cfg.seed : 101)
    });

    return this.progression;
  }

  /**
   * Define manualmente uma progressão já existente (ex.: gerada pelo Pad).
   */
  setProgression(progression) {
    if (progression && Array.isArray(progression.chords) && progression.chords.length > 0) {
      this.progression = progression;
      this._notify();
    }
  }

  /**
   * Retorna o acorde ativo em um determinado beat (0 .. bars * 4).
   */
  getActiveChordAtBeat(beat = 0) {
    if (!this.progression?.chords?.length) return null;
    const totalBeats = Math.max(4, this.config.bars * 4);
    const wrappedBeat = ((Number(beat) || 0) % totalBeats + totalBeats) % totalBeats;

    for (const chord of this.progression.chords) {
      const start = chord.startBeat ?? 0;
      const end = start + (chord.durationBeats ?? 4);
      if (wrappedBeat >= start - 0.001 && wrappedBeat < end - 0.001) {
        return chord;
      }
    }
    return this.progression.chords[this.progression.chords.length - 1];
  }

  /**
   * Retorna o acorde ativo para um índice de compasso (0-based).
   */
  getChordForBar(barIndex = 0) {
    return this.getActiveChordAtBeat(Math.max(0, barIndex) * 4);
  }

  /**
   * Registra ou atualiza uma camada gerada no contexto compartilhado.
   */
  registerLayer(instrumentId, payload = {}) {
    if (!instrumentId) return;
    this.layers.set(instrumentId, {
      instrumentId,
      role: this.roles[instrumentId] || "melodic",
      track: payload.track || null,
      meta: payload.meta || {},
      mis: payload.mis || null,
      dna: payload.dna || null,
      updatedAt: Date.now()
    });
    this._notify();
  }

  removeLayer(instrumentId) {
    this.layers.delete(instrumentId);
    this._notify();
  }

  getLayer(instrumentId) {
    return this.layers.get(instrumentId) || null;
  }

  setInstrumentRole(instrumentId, role) {
    if (!instrumentId || !role) return;
    this.roles[instrumentId] = role;
    const existing = this.layers.get(instrumentId);
    if (existing) existing.role = role;
    this._notify();
  }

  getInstrumentRole(instrumentId) {
    return this.roles[instrumentId] || DEFAULT_INSTRUMENT_ROLES[instrumentId] || "melodic";
  }

  /**
   * Calcula o mapa de registros MIDI ocupados pelas camadas já geradas.
   */
  getOccupiedRegisters(excludeInstrumentId = null) {
    const occupied = [];
    this.layers.forEach((layer, id) => {
      if (id === excludeInstrumentId) return;
      const notes = layer.track?.notes;
      if (!Array.isArray(notes) || notes.length === 0) return;
      const midis = notes.map((n) => n.midi);
      const min = Math.min(...midis);
      const max = Math.max(...midis);
      occupied.push({
        instrumentId: id,
        role: layer.role,
        minMidi: min,
        maxMidi: max,
        label: `${midiToNote(min)}–${midiToNote(max)}`,
        noteCount: notes.length
      });
    });
    return occupied;
  }

  /**
   * Retorna as classes de altura da escala global ativa.
   */
  getScalePitchClasses() {
    return getScalePitchClasses(this.config.root, this.config.scaleId);
  }

  /**
   * Retorna um snapshot somente leitura do contexto para consulta pelos geradores.
   */
  getSnapshot() {
    return {
      config: { ...this.config },
      scalePitchClasses: this.getScalePitchClasses(),
      progression: this.progression,
      roles: { ...this.roles },
      occupiedRegisters: this.getOccupiedRegisters(),
      layerIds: [...this.layers.keys()]
    };
  }

  subscribe(listener) {
    if (typeof listener === "function") this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _notify() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => {
      try {
        fn(snap);
      } catch (err) {
        console.error("MusicalContext listener error:", err);
      }
    });
  }
}

export const musicalContext = new MusicalContextEngine();
export { MusicalContextEngine };
