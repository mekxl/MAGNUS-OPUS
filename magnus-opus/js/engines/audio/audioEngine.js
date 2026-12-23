/**
 * MAGNUS OPUS — Motor de Prévia Sonora & Reprodução em Camadas (PROMPTS 9.2 e 9.3)
 * Usa exclusivamente Web Audio API nativa (sem build e sem bibliotecas externas).
 * Lê exatamente os mesmos `NoteEvent` exportados para MIDI (sem alterar o MIDI).
 */

import { midiToFrequency } from "../theory/notes.js";

class MagnusAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.isPaused = false;
    this.loop = true;
    this.bpm = 128;
    this.totalBeats = 16;
    this.masterVolume = 0.75;
    this.timerId = null;
    this.playheadBeat = 0;
    this.lastTickMs = 0;
    this.scheduledUpToBeat = -0.001;
    this.layersProvider = () => [];
    this.onPlayhead = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  setMasterVolume(vol) {
    this.masterVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.02);
    }
  }

  setBpm(bpm) {
    this.bpm = Math.max(40, Math.min(260, Number(bpm) || 128));
  }

  setLoop(enabled) {
    this.loop = Boolean(enabled);
  }

  play({ layersProvider, bpm = 128, totalBeats = 16, loop = true, onPlayhead = null }) {
    this.ensureContext();
    this.layersProvider = layersProvider;
    this.setBpm(bpm);
    this.totalBeats = Math.max(4, totalBeats);
    this.loop = Boolean(loop);
    this.onPlayhead = onPlayhead;

    if (!this.isPaused) {
      this.playheadBeat = 0;
      this.scheduledUpToBeat = -0.001;
    }

    this.isPlaying = true;
    this.isPaused = false;
    this.lastTickMs = performance.now();

    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => this._tick(), 30);
  }

  pause() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.isPaused = true;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  stop() {
    this.isPlaying = false;
    this.isPaused = false;
    this.playheadBeat = 0;
    this.scheduledUpToBeat = -0.001;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (typeof this.onPlayhead === "function") {
      this.onPlayhead(0);
    }
  }

  _tick() {
    if (!this.isPlaying || !this.ctx) return;
    const nowMs = performance.now();
    const dtSec = Math.min(0.1, (nowMs - this.lastTickMs) / 1000);
    this.lastTickMs = nowMs;

    const beatsPerSec = this.bpm / 60;
    const prevBeat = this.playheadBeat;
    let nextBeat = prevBeat + dtSec * beatsPerSec;

    this._scheduleWindow(this.scheduledUpToBeat, nextBeat);
    this.scheduledUpToBeat = nextBeat;

    if (nextBeat >= this.totalBeats) {
      if (this.loop) {
        nextBeat = nextBeat % this.totalBeats;
        this.scheduledUpToBeat = -0.001;
      } else {
        this.stop();
        return;
      }
    }

    this.playheadBeat = nextBeat;
    if (typeof this.onPlayhead === "function") {
      this.onPlayhead(this.playheadBeat);
    }
  }

  _scheduleWindow(fromBeat, toBeat) {
    const layers = this.layersProvider();
    const now = this.ctx.currentTime;
    const secPerBeat = 60 / this.bpm;

    layers.forEach((layer) => {
      if (!layer.enabled || !layer.track?.notes?.length) return;
      const gainScale = (layer.volume ?? 0.8) * 0.4;

      layer.track.notes.forEach((note) => {
        if (note.startBeat > fromBeat && note.startBeat <= toBeat) {
          const vel = (note.velocity || 100) / 127;
          const durSec = Math.max(0.05, Math.min(2.5, note.durationBeats * secPerBeat));
          this._triggerVoice(layer.id, note.midi, now, durSec, vel * gainScale);
        }
      });
    });
  }

  _triggerVoice(layerId, midi, time, dur, gainLevel) {
    if (layerId === "kick") return this._playKick(time, gainLevel * 1.4);
    if (layerId === "clap") return this._playNoise(time, 0.14, 1800, "bandpass", gainLevel);
    if (layerId === "snare") return this._playNoise(time, 0.16, 1200, "highpass", gainLevel * 0.9);
    if (layerId === "closed-hi-hat") return this._playNoise(time, 0.05, 7000, "highpass", gainLevel * 0.6);
    if (layerId === "open-hi-hat") return this._playNoise(time, 0.25, 6500, "highpass", gainLevel * 0.65);
    if (layerId === "ride" || layerId === "cymbals" || layerId === "shaker") {
      return this._playNoise(time, layerId === "shaker" ? 0.06 : 0.4, 5500, "highpass", gainLevel * 0.55);
    }
    if (layerId === "percussion") return this._playPerc(time, gainLevel);

    // Timbres melódicos / harmônicos demonstrativos
    const freq = midiToFrequency(midi);
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    if (layerId === "sub-bass") {
      osc.type = "sine";
      filter.frequency.value = 180;
    } else if (layerId === "bass") {
      osc.type = "sawtooth";
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(620, time);
    } else if (layerId === "pad") {
      osc.type = "triangle";
      filter.type = "lowpass";
      filter.frequency.value = 1200;
    } else if (layerId === "pluck") {
      osc.type = "square";
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2400, time);
      filter.frequency.exponentialRampToValueAtTime(400, time + Math.min(dur, 0.22));
    } else if (layerId === "chord-stab") {
      osc.type = "sawtooth";
      filter.type = "lowpass";
      filter.frequency.value = 1600;
    } else {
      // lead, arp, synth
      osc.type = layerId === "lead" ? "sawtooth" : "triangle";
      filter.type = "lowpass";
      filter.frequency.value = 2600;
    }

    osc.frequency.setValueAtTime(freq, time);
    const attack = layerId === "pad" ? 0.08 : 0.01;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(Math.max(0.001, gainLevel), time + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  _playKick(time, gainLevel) {
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    env.gain.setValueAtTime(gainLevel, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  _playPerc(time, gainLevel) {
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(280, time);
    osc.frequency.exponentialRampToValueAtTime(150, time + 0.09);
    env.gain.setValueAtTime(gainLevel, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.13);
  }

  _playNoise(time, dur, cutoff, filterType, gainLevel) {
    const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = cutoff;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gainLevel, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(time);
    src.stop(time + dur + 0.01);
  }
}

export const audioEngine = new MagnusAudioEngine();
