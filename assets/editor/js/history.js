/* Undo / redo stack of full document snapshots. */
export class HistoryManager {
  constructor(maxStates = 30) {
    this.maxStates = maxStates;
    this.states = [];
    this.pointer = -1;
    this.onChange = null;
  }

  emit() { if (this.onChange) this.onChange(this); }

  get canUndo() { return this.pointer > 0; }
  get canRedo() { return this.pointer >= 0 && this.pointer < this.states.length - 1; }
  get currentLabel() { return this.states[this.pointer]?.label || ''; }

  reset(snapshot, label = 'Nowy dokument') {
    this.states = [{ ...snapshot, label }];
    this.pointer = 0;
    this.emit();
  }

  push(snapshot, label = 'Operacja') {
    this.states = this.states.slice(0, this.pointer + 1);
    this.states.push({ ...snapshot, label });
    if (this.states.length > this.maxStates) {
      this.states.shift();
    }
    this.pointer = this.states.length - 1;
    this.emit();
  }

  undo() {
    if (!this.canUndo) return null;
    this.pointer -= 1;
    this.emit();
    return this.states[this.pointer];
  }

  redo() {
    if (!this.canRedo) return null;
    this.pointer += 1;
    this.emit();
    return this.states[this.pointer];
  }

  clear() {
    this.states = [];
    this.pointer = -1;
    this.emit();
  }
}
