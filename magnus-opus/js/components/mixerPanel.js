/**
 * MAGNUS OPUS — Aba Mixer, Reprodução em Camadas, Piano Roll e Regeneração Inteligente
 * Integra os PROMPTS 9.1, 9.2, 9.3 e 9.4.
 */

import { createCard } from "./ui/card.js";
import { createButton } from "./ui/button.js";
import { createSlider } from "./ui/slider.js";
import { createMessage } from "./ui/message.js";
import { createPianoRoll } from "./pianoRoll.js";

export function renderMixerWorkspace(
  container,
  {
    layers,
    selectedEditId,
    isPlaying,
    loopEnabled,
    masterVolume,
    bpm,
    bars
  },
  callbacks
) {
  container.innerHTML = "";

  // 1. Transporte global (Play / Pause / Stop / Loop / Master Volume / Regenerar Desbloqueadas)
  const headerCard = createCard({ className: "workspace-header" });
  const titleGroup = document.createElement("div");
  titleGroup.className = "workspace-title-group";
  titleGroup.innerHTML = `
    <span class="workspace-kicker">Aba 10 · Sessões 9.1 a 9.4</span>
    <h2>Mixer, Preview & Piano Roll</h2>
    <p>Ouça várias camadas juntas, edite notas reais no Piano Roll e regenere apenas camadas desbloqueadas (${bpm} BPM · ${bars} Bars).</p>
  `;

  const actionBar = document.createElement("div");
  actionBar.className = "action-bar";
  actionBar.appendChild(createButton({ label: isPlaying ? "Tocando..." : "Play", variant: "primary", onClick: () => callbacks.onPlay() }));
  actionBar.appendChild(createButton({ label: "Pause", variant: "secondary", onClick: () => callbacks.onPause() }));
  actionBar.appendChild(createButton({ label: "Stop", variant: "secondary", onClick: () => callbacks.onStop() }));
  actionBar.appendChild(createButton({ label: loopEnabled ? "Loop: ON" : "Loop: OFF", variant: "ghost", onClick: () => callbacks.onToggleLoop() }));
  actionBar.appendChild(createButton({ label: "Regenerar Desbloqueadas", variant: "secondary", onClick: () => callbacks.onRegenerateUnlocked() }));

  headerCard.append(titleGroup, actionBar);

  // Volume geral
  const masterCard = createCard({
    title: "Master Output (Prévia Sonora Web Audio API)",
    tag: "NÃO ALTERA MIDI",
    children: [
      createSlider({
        id: "mixer-master-vol",
        label: "Volume Geral",
        min: 0,
        max: 100,
        value: Math.round(masterVolume * 100),
        unit: "%",
        onChange: (v) => callbacks.onMasterVolume(v / 100)
      })
    ]
  });

  // 2. Grade de camadas (Ativar/Desativar, Volume individual, Lock, Editar no Piano Roll)
  const layersGrid = document.createElement("div");
  layersGrid.className = "controls-grid";

  layers.forEach((layer) => {
    const hasNotes = Boolean(layer.track?.notes?.length);
    const box = document.createElement("div");
    box.className = `mixer-layer-card ${selectedEditId === layer.id ? "is-selected" : ""}`;

    const top = document.createElement("div");
    top.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:6px;";
    top.innerHTML = `<strong>${layer.label}</strong><span class="panel-tag">${hasNotes ? `${layer.track.notes.length} notas` : "vazio"}</span>`;

    const genInfo = document.createElement("div");
    genInfo.style.cssText = "font-size:0.72rem;color:#667085;font-family:ui-monospace,monospace;";
    genInfo.textContent = layer.generationId ? `ID: ${layer.generationId}` : "Não gerado";

    const volSlider = createSlider({
      id: `vol-${layer.id}`,
      label: "Volume",
      min: 0,
      max: 100,
      value: Math.round((layer.volume ?? 0.8) * 100),
      unit: "%",
      onChange: (v) => callbacks.onLayerVolume(layer.id, v / 100)
    });

    const btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;";
    btnRow.appendChild(
      createButton({
        label: layer.enabled ? "ON" : "MUTE",
        variant: layer.enabled ? "primary" : "ghost",
        className: "transport-btn",
        onClick: () => callbacks.onToggleEnable(layer.id)
      })
    );
    btnRow.appendChild(
      createButton({
        label: layer.locked ? "Travada" : "Travar",
        variant: "ghost",
        className: `transport-btn ${layer.locked ? "is-locked-btn" : ""}`,
        onClick: () => callbacks.onToggleLock(layer.id)
      })
    );
    if (layer.isMelodic && hasNotes) {
      btnRow.appendChild(
        createButton({
          label: "Editar",
          variant: "secondary",
          className: "transport-btn",
          onClick: () => callbacks.onSelectEdit(layer.id)
        })
      );
    }

    box.append(top, genInfo, volSlider, btnRow);
    layersGrid.appendChild(box);
  });

  const mixerCard = createCard({
    title: "Camadas Ativas (Reprodução Sincronizada)",
    tag: `${layers.filter((l) => l.enabled && l.track?.notes?.length).length} ATIVAS`,
    children: [layersGrid]
  });

  // 3. Piano Roll Interativo (edita a camada selecionada em tempo real)
  const targetLayer = layers.find((l) => l.id === selectedEditId && l.isMelodic && l.track);
  const prChildren = [];
  if (targetLayer) {
    prChildren.push(
      createPianoRoll({
        track: targetLayer.track,
        bars,
        minMidi: targetLayer.id === "sub-bass" ? 24 : targetLayer.id === "bass" ? 24 : 45,
        maxMidi: targetLayer.id === "sub-bass" ? 48 : targetLayer.id === "bass" ? 55 : 84,
        onChange: () => callbacks.onNotesEdited(targetLayer.id)
      })
    );
  } else {
    prChildren.push(
      createMessage({
        text: "Gere qualquer camada melódica (Bass, Sub Bass, Lead, Pad, Pluck, Arp, Chord/Stab ou Synth) e clique em 'Editar' para abrir no Piano Roll interativo.",
        type: "info"
      })
    );
  }

  const prCard = createCard({
    title: targetLayer ? `Piano Roll Interativo — ${targetLayer.label}` : "Piano Roll Interativo",
    tag: "EDIÇÃO REAL MIDI",
    children: prChildren
  });

  container.append(headerCard, masterCard, mixerCard, prCard);
}
