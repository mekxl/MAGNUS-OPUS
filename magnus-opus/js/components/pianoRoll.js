/**
 * MAGNUS OPUS — Piano Roll Interativo (PROMPT 9.1)
 * Edição real em HTML/CSS/JS puro: adicionar, excluir, arrastar, redimensionar duração,
 * ajustar grade (1/4, 1/8, 1/16), zoom horizontal e Desfazer/Refazer (Undo/Redo).
 * Atualiza diretamente o array `track.notes` usado na exportação MIDI.
 */

import { midiToNote } from "../engines/theory/notes.js";
import { createNoteEvent } from "../engines/midi/noteData.js";

const GRID_OPTIONS = [
  { label: "1/4", beats: 1 },
  { label: "1/8", beats: 0.5 },
  { label: "1/16", beats: 0.25 }
];

export function createPianoRoll({
  track,
  bars = 4,
  minMidi = 36,
  maxMidi = 72,
  onChange = null
}) {
  const wrapper = document.createElement("div");
  wrapper.className = "pr-wrapper";

  // Estado interno do editor
  let gridBeats = 0.25; // 1/16 padrão
  let pxPerBeat = 112;  // zoom horizontal
  const rowHeight = 22;
  const totalBeats = Math.max(4, (Number(bars) || 4) * 4);

  // Histórico Undo / Redo
  const cloneNotes = (list) => list.map((n) => ({ ...n }));
  let undoStack = [];
  let redoStack = [];

  function pushUndo() {
    undoStack.push(cloneNotes(track.notes));
    if (undoStack.length > 40) undoStack.shift();
    redoStack = [];
  }

  function notifyChange() {
    track.notes.sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);
    if (typeof onChange === "function") onChange(track.notes);
  }

  function snapBeat(beat) {
    return Math.max(0, Math.round(beat / gridBeats) * gridBeats);
  }

  // Barra de ferramentas do Piano Roll
  const toolbar = document.createElement("div");
  toolbar.className = "pr-toolbar";

  const gridLabel = document.createElement("span");
  gridLabel.className = "pr-label";
  gridLabel.textContent = "Grade:";

  const gridSelect = document.createElement("select");
  gridSelect.className = "pr-select";
  GRID_OPTIONS.forEach((opt) => {
    const o = document.createElement("option");
    o.value = String(opt.beats);
    o.textContent = opt.label;
    if (opt.beats === gridBeats) o.selected = true;
    gridSelect.appendChild(o);
  });
  gridSelect.addEventListener("change", () => {
    gridBeats = Number(gridSelect.value);
    renderCanvas();
  });

  const zoomLabel = document.createElement("span");
  zoomLabel.className = "pr-label";
  zoomLabel.textContent = "Zoom:";

  const zoomRange = document.createElement("input");
  zoomRange.type = "range";
  zoomRange.min = "64";
  zoomRange.max = "200";
  zoomRange.value = String(pxPerBeat);
  zoomRange.className = "pr-zoom";
  zoomRange.addEventListener("input", () => {
    pxPerBeat = Number(zoomRange.value);
    renderCanvas();
  });

  const undoBtn = document.createElement("button");
  undoBtn.type = "button";
  undoBtn.className = "btn-chip";
  undoBtn.textContent = "Desfazer";
  undoBtn.addEventListener("click", () => {
    if (undoStack.length === 0) return;
    redoStack.push(cloneNotes(track.notes));
    track.notes = undoStack.pop();
    renderCanvas();
    notifyChange();
  });

  const redoBtn = document.createElement("button");
  redoBtn.type = "button";
  redoBtn.className = "btn-chip";
  redoBtn.textContent = "Refazer";
  redoBtn.addEventListener("click", () => {
    if (redoStack.length === 0) return;
    undoStack.push(cloneNotes(track.notes));
    track.notes = redoStack.pop();
    renderCanvas();
    notifyChange();
  });

  const hint = document.createElement("span");
  hint.className = "pr-hint";
  hint.textContent = "Clique vazio: criar · Duplo clique/Botão direito: apagar · Arrastar: mover/estender";

  toolbar.append(gridLabel, gridSelect, zoomLabel, zoomRange, undoBtn, redoBtn, hint);
  wrapper.appendChild(toolbar);

  // Área rolável do Piano Roll
  const scrollArea = document.createElement("div");
  scrollArea.className = "pr-scroll";
  wrapper.appendChild(scrollArea);

  const pitches = [];
  for (let m = maxMidi; m >= minMidi; m--) pitches.push(m);

  function renderCanvas() {
    scrollArea.innerHTML = "";
    const width = Math.round(totalBeats * pxPerBeat);
    const height = pitches.length * rowHeight;

    const layout = document.createElement("div");
    layout.className = "pr-layout";

    // Teclas laterais (alturas e oitavas)
    const keysCol = document.createElement("div");
    keysCol.className = "pr-keys";
    pitches.forEach((midi) => {
      const name = midiToNote(midi);
      const isSharp = name.includes("#") || name.includes("b");
      const key = document.createElement("div");
      key.className = `pr-key ${isSharp ? "is-sharp" : ""} ${midi % 12 === 0 ? "is-c" : ""}`;
      key.style.height = `${rowHeight}px`;
      key.textContent = name;
      keysCol.appendChild(key);
    });

    // Grade + notas
    const grid = document.createElement("div");
    grid.className = "pr-grid";
    grid.style.width = `${width}px`;
    grid.style.height = `${height}px`;
    grid.style.backgroundSize = `${gridBeats * pxPerBeat}px ${rowHeight}px`;

    // Linhas de compasso (destaque a cada 4 beats)
    for (let b = 0; b <= totalBeats; b++) {
      const line = document.createElement("div");
      line.className = b % 4 === 0 ? "pr-bar-line" : "pr-beat-line";
      line.style.left = `${b * pxPerBeat}px`;
      grid.appendChild(line);
    }

    // Playhead (movido pelo audioEngine durante a reprodução)
    const playhead = document.createElement("div");
    playhead.className = "pr-playhead";
    playhead.style.left = "0px";
    grid.appendChild(playhead);

    // Clique em espaço vazio -> adicionar nota
    grid.addEventListener("pointerdown", (e) => {
      if (e.target !== grid || e.button !== 0) return;
      const rect = grid.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const beat = snapBeat(x / pxPerBeat);
      const rowIdx = Math.max(0, Math.min(pitches.length - 1, Math.floor(y / rowHeight)));
      const midi = pitches[rowIdx];

      pushUndo();
      track.notes.push(
        createNoteEvent({
          midi,
          startBeat: Math.min(totalBeats - gridBeats, beat),
          durationBeats: gridBeats,
          velocity: 100,
          channel: track.channel ?? 0
        })
      );
      renderCanvas();
      notifyChange();
    });

    // Renderiza notas reais
    track.notes.forEach((note, idx) => {
      if (note.midi < minMidi || note.midi > maxMidi) return;
      const rowIdx = pitches.indexOf(note.midi);
      const el = document.createElement("div");
      el.className = "pr-note";
      el.style.left = `${note.startBeat * pxPerBeat}px`;
      el.style.top = `${rowIdx * rowHeight + 2}px`;
      el.style.width = `${Math.max(10, note.durationBeats * pxPerBeat - 2)}px`;
      el.style.height = `${rowHeight - 4}px`;
      el.title = `${midiToNote(note.midi)} | Beat ${note.startBeat} | Dur ${note.durationBeats} | Vel ${note.velocity}`;

      // Alça de redimensionamento (borda direita)
      const resizeHandle = document.createElement("div");
      resizeHandle.className = "pr-resize";
      el.appendChild(resizeHandle);

      // Duplo clique ou botão direito para excluir
      el.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        pushUndo();
        track.notes.splice(idx, 1);
        renderCanvas();
        notifyChange();
      });
      el.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        e.stopPropagation();
        pushUndo();
        track.notes.splice(idx, 1);
        renderCanvas();
        notifyChange();
      });

      // Arrastar para mover nota (tempo e altura)
      el.addEventListener("pointerdown", (e) => {
        if (e.target === resizeHandle || e.button !== 0) return;
        e.stopPropagation();
        pushUndo();
        const startX = e.clientX;
        const startY = e.clientY;
        const origBeat = note.startBeat;
        const origMidi = note.midi;

        const onMove = (ev) => {
          const dxBeats = (ev.clientX - startX) / pxPerBeat;
          const dyRows = Math.round((ev.clientY - startY) / rowHeight);
          note.startBeat = Math.max(0, Math.min(totalBeats - gridBeats, snapBeat(origBeat + dxBeats)));
          note.midi = Math.max(minMidi, Math.min(maxMidi, origMidi - dyRows));
          el.style.left = `${note.startBeat * pxPerBeat}px`;
          el.style.top = `${pitches.indexOf(note.midi) * rowHeight + 2}px`;
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          renderCanvas();
          notifyChange();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });

      // Arrastar borda direita para alterar duração
      resizeHandle.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        pushUndo();
        const startX = e.clientX;
        const origDur = note.durationBeats;

        const onMove = (ev) => {
          const dxBeats = (ev.clientX - startX) / pxPerBeat;
          const nextDur = Math.max(gridBeats, Math.round((origDur + dxBeats) / gridBeats) * gridBeats);
          note.durationBeats = Math.min(totalBeats - note.startBeat, Number(nextDur.toFixed(3)));
          el.style.width = `${Math.max(10, note.durationBeats * pxPerBeat - 2)}px`;
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          renderCanvas();
          notifyChange();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });

      grid.appendChild(el);
    });

    layout.append(keysCol, grid);
    scrollArea.appendChild(layout);
  }

  renderCanvas();
  return wrapper;
}
