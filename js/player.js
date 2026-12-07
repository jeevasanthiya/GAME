/**
 * Player Input & Magnetic Generator Controller for G0407 - Magnetic Field
 * Supports mouse, touch, and keyboard controls with clean listener teardown.
 */
(function (MF) {
  const { distance } = MF.Collision;

  class PlayerController {
  constructor(canvas, logicalWidth, logicalHeight, callbacks) {
    this.canvas = canvas;
    this.logicalWidth = logicalWidth;
    this.logicalHeight = logicalHeight;
    this.callbacks = callbacks;

    this.selectedGeneratorId = null;
    this.draggingAimGenId = null;
    this.hoverGeneratorId = null;

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onContextMenu = this._handleContextMenu.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    this.canvas.addEventListener('contextmenu', this._onContextMenu);
    window.addEventListener('keydown', this._onKeyDown);
  }

  _toLogicalCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * this.logicalWidth,
      y: ((clientY - rect.top) / rect.height) * this.logicalHeight,
    };
  }

  _getGenerators() {
    return this.callbacks.getGenerators?.() || [];
  }

  _findAimHandleAt(x, y) {
    for (const gen of this._getGenerators()) {
      if (gen.mode !== 'beam') continue;
      const handle = gen.getAimHandlePos();
      if (distance(x, y, handle.x, handle.y) <= 18) {
        return gen;
      }
    }
    return null;
  }

  _findGeneratorAt(x, y) {
    for (const gen of this._getGenerators()) {
      if (distance(x, y, gen.x, gen.y) <= gen.radius + 14) {
        return gen;
      }
    }
    return null;
  }

  _handlePointerDown(e) {
    if (!this.callbacks.isPlaying?.()) return;
    if (e.button === 2) return; // Handled by contextmenu

    const pos = this._toLogicalCoords(e.clientX, e.clientY);

    // Priority 1: Dragging Beam Aim Handle
    const aimGen = this._findAimHandleAt(pos.x, pos.y);
    if (aimGen) {
      this.selectedGeneratorId = aimGen.id;
      this.draggingAimGenId = aimGen.id;
      this.callbacks.onSelectGenerator?.(aimGen);
      if (this.canvas.setPointerCapture) {
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors on synthetic pointers
        }
      }
      return;
    }

    // Priority 2: Clicking a Generator Core -> Select + Toggle Power
    const gen = this._findGeneratorAt(pos.x, pos.y);
    if (gen) {
      this.selectedGeneratorId = gen.id;
      this.callbacks.onSelectGenerator?.(gen);
      this.callbacks.onToggleGeneratorPower?.(gen);
    }
  }

  _handlePointerMove(e) {
    if (!this.callbacks.isPlaying?.()) return;
    const pos = this._toLogicalCoords(e.clientX, e.clientY);

    if (this.draggingAimGenId) {
      const gen = this._getGenerators().find((g) => g.id === this.draggingAimGenId);
      if (gen) {
        gen.angle = Math.atan2(pos.y - gen.y, pos.x - gen.x);
        this.callbacks.onGeneratorUpdated?.(gen);
      }
      return;
    }

    const aimGen = this._findAimHandleAt(pos.x, pos.y);
    const bodyGen = this._findGeneratorAt(pos.x, pos.y);
    const hovered = aimGen || bodyGen;
    this.hoverGeneratorId = hovered ? hovered.id : null;
    this.canvas.style.cursor = hovered ? 'pointer' : 'default';
    this.callbacks.onPointerHover?.(pos);
  }

  _handlePointerUp() {
    this.draggingAimGenId = null;
  }

  _handleContextMenu(e) {
    e.preventDefault();
    if (!this.callbacks.isPlaying?.()) return;
    const pos = this._toLogicalCoords(e.clientX, e.clientY);
    const gen = this._findGeneratorAt(pos.x, pos.y);
    if (gen) {
      this.selectedGeneratorId = gen.id;
      this.callbacks.onSelectGenerator?.(gen);
      this.callbacks.onSwitchPolarity?.(gen);
    }
  }

  _handleKeyDown(e) {
    // Ignore shortcuts when typing in inputs if any
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

    const key = e.key;
    if (key === ' ' || key === 'Spacebar') {
      if (this.callbacks.canTogglePause?.()) {
        e.preventDefault();
        this.callbacks.onTogglePause?.();
      }
      return;
    }

    if (key === 'Escape') {
      if (this.callbacks.canTogglePause?.()) {
        e.preventDefault();
        this.callbacks.onTogglePause?.();
      }
      return;
    }

    if (key === 'r' || key === 'R') {
      if (this.callbacks.canRestart?.()) {
        e.preventDefault();
        this.callbacks.onRestart?.();
      }
      return;
    }

    if (key === 'm' || key === 'M') {
      e.preventDefault();
      this.callbacks.onToggleMute?.();
      return;
    }

    if (key === 'h' || key === 'H') {
      if (this.callbacks.canTogglePause?.()) {
        e.preventDefault();
        this.callbacks.onToggleHelp?.();
      }
      return;
    }

    if (!this.callbacks.isPlaying?.()) return;

    if (key === 'i' || key === 'I') {
      e.preventDefault();
      this.callbacks.onRequestHint?.();
      return;
    }

    if (key === 'f' || key === 'F') {
      e.preventDefault();
      this.callbacks.onToggleSpeed?.();
      return;
    }

    // Number keys 1..9 select generator
    if (/^[1-9]$/.test(key)) {
      const idx = Number(key) - 1;
      const gens = this._getGenerators();
      if (gens[idx]) {
        this.selectedGeneratorId = gens[idx].id;
        this.callbacks.onSelectGenerator?.(gens[idx]);
      }
      return;
    }

    const selected = this.getSelectedGenerator();
    if (!selected) return;

    if (key === 'e' || key === 'E' || key === 'Enter') {
      e.preventDefault();
      this.callbacks.onToggleGeneratorPower?.(selected);
    } else if (key === 'q' || key === 'Q') {
      e.preventDefault();
      this.callbacks.onSwitchPolarity?.(selected);
    } else if (key === 'b' || key === 'B') {
      e.preventDefault();
      this.callbacks.onToggleMode?.(selected);
    } else if (key === 'ArrowUp' || key === '+' || key === '=') {
      e.preventDefault();
      this.callbacks.onAdjustStrength?.(selected, 1);
    } else if (key === 'ArrowDown' || key === '-' || key === '_') {
      e.preventDefault();
      this.callbacks.onAdjustStrength?.(selected, -1);
    } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      if (selected.mode === 'beam') {
        e.preventDefault();
        selected.angle -= 0.18;
        this.callbacks.onGeneratorUpdated?.(selected);
      }
    } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      if (selected.mode === 'beam') {
        e.preventDefault();
        selected.angle += 0.18;
        this.callbacks.onGeneratorUpdated?.(selected);
      }
    }
  }

  getSelectedGenerator() {
    const gens = this._getGenerators();
    return gens.find((g) => g.id === this.selectedGeneratorId) || gens[0] || null;
  }

  selectGeneratorById(id) {
    this.selectedGeneratorId = id;
    const gen = this.getSelectedGenerator();
    if (gen) {
      this.callbacks.onSelectGenerator?.(gen);
    }
  }

  destroy() {
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this.canvas.removeEventListener('contextmenu', this._onContextMenu);
    window.removeEventListener('keydown', this._onKeyDown);
  }
  }

  MF.PlayerController = PlayerController;
})((window.MF = window.MF || {}));
