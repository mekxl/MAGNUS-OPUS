/**
 * MAGNUS OPUS — Musical History Manager (MIC · Fase 1)
 * Mantém snapshots imutáveis por instrumento com Undo / Redo e limite de memória.
 * Garante que nenhuma melodia boa seja perdida ao testar VARY, ACELERAR ou edições manuais.
 */

const MAX_HISTORY_PER_LAYER = 20;

function deepClone(obj) {
  if (obj === null || obj === undefined) return obj;
  return JSON.parse(JSON.stringify(obj));
}

export class MusicalHistoryManager {
  constructor(maxEntries = MAX_HISTORY_PER_LAYER) {
    this.maxEntries = Math.max(5, Number(maxEntries) || MAX_HISTORY_PER_LAYER);
    this.stacks = new Map(); // instrumentId -> { entries: [], pointer: -1 }
  }

  _ensure(instrumentId) {
    if (!this.stacks.has(instrumentId)) {
      this.stacks.set(instrumentId, { entries: [], pointer: -1 });
    }
    return this.stacks.get(instrumentId);
  }

  /**
   * Salva um novo snapshot imutável para o instrumento.
   */
  push(instrumentId, stateSnapshot, label = "Geração") {
    const stack = this._ensure(instrumentId);

    // Descarta ramo futuro se o usuário estava no meio do histórico (após Undo)
    if (stack.pointer < stack.entries.length - 1) {
      stack.entries = stack.entries.slice(0, stack.pointer + 1);
    }

    const entry = {
      id: `${instrumentId}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`,
      label,
      timestamp: Date.now(),
      snapshot: deepClone(stateSnapshot)
    };

    stack.entries.push(entry);
    if (stack.entries.length > this.maxEntries) {
      stack.entries.shift();
    }
    stack.pointer = stack.entries.length - 1;

    return entry;
  }

  canUndo(instrumentId) {
    const stack = this.stacks.get(instrumentId);
    return Boolean(stack && stack.pointer > 0);
  }

  canRedo(instrumentId) {
    const stack = this.stacks.get(instrumentId);
    return Boolean(stack && stack.pointer >= 0 && stack.pointer < stack.entries.length - 1);
  }

  undo(instrumentId) {
    if (!this.canUndo(instrumentId)) return null;
    const stack = this.stacks.get(instrumentId);
    stack.pointer -= 1;
    return deepClone(stack.entries[stack.pointer]);
  }

  redo(instrumentId) {
    if (!this.canRedo(instrumentId)) return null;
    const stack = this.stacks.get(instrumentId);
    stack.pointer += 1;
    return deepClone(stack.entries[stack.pointer]);
  }

  restoreById(instrumentId, entryId) {
    const stack = this.stacks.get(instrumentId);
    if (!stack) return null;
    const idx = stack.entries.findIndex((e) => e.id === entryId);
    if (idx < 0) return null;
    stack.pointer = idx;
    return deepClone(stack.entries[idx]);
  }

  getList(instrumentId) {
    const stack = this.stacks.get(instrumentId);
    if (!stack) return [];
    return stack.entries.map((e, idx) => ({
      id: e.id,
      label: e.label,
      timestamp: e.timestamp,
      isCurrent: idx === stack.pointer
    }));
  }

  clear(instrumentId) {
    if (instrumentId) this.stacks.delete(instrumentId);
    else this.stacks.clear();
  }
}

export const historyManager = new MusicalHistoryManager();
