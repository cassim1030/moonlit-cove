// Keyboard and mouse, folded into one input snapshot per step. SPACE (or
// mouse hold) is the one-button verb: charge, throw, hook, wind.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.hold = false;
    this.pressQueued = false;
    this.uiKeys = [];
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.keys.add(e.code);
        if (e.code === 'Space') { this.hold = true; this.pressQueued = true; }
        this.uiKeys.push(e.code);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') this.hold = false;
    });
    canvas.addEventListener('pointerdown', () => { this.hold = true; this.pressQueued = true; });
    window.addEventListener('pointerup', () => { this.hold = false; });
  }

  /** Snapshot for one fixed step; `press` is true only on the step it began. */
  snapshot() {
    const move = (this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : 0)
      - (this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? 1 : 0);
    const trim = (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0)
      - (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0);
    const press = this.pressQueued;
    this.pressQueued = false;
    return { move, trim, hold: this.hold, press };
  }

  takeUiKeys() {
    const keys = this.uiKeys;
    this.uiKeys = [];
    return keys;
  }
}
