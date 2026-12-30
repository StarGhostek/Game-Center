/* Canvas engine: rendering pipeline, view transforms, document operations, pointer routing. */
import { clamp, cloneCanvas, createCanvas, uid } from './utils.js';
import { LayerManager } from './layers.js';
import { SelectionSystem } from './selection.js';
import { HistoryManager } from './history.js';
import { BrushEngine } from './brush.js';
import { applyFilter } from './filters.js';

export class CanvasEngine {
  constructor({ display, rulerH, rulerV, onStatus = () => {} }) {
    this.display = display;
    this.dctx = display.getContext('2d');
    this.rulerH = rulerH;
    this.rulerV = rulerV;
    this.onStatus = onStatus;

    this.width = 1024;
    this.height = 768;
    this.resolution = 96;
    this.layers = new LayerManager(this.width, this.height);
    this.selection = new SelectionSystem(this.width, this.height);
    this.history = new HistoryManager(30);
    this.brush = new BrushEngine();

    this.composite = createCanvas(this.width, this.height);
    this.compositeCtx = this.composite.getContext('2d');
    this.overlay = createCanvas(this.width, this.height);
    this.overlayCtx = this.overlay.getContext('2d');
    this.stroke = createCanvas(this.width, this.height);
    this.strokeCtx = this.stroke.getContext('2d');
    this.checker = null;

    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.pointer = null;
    this.cursor = { x: -100, y: -100, visible: false, radius: 10 };
    this.spacePan = false;
    this.rulerDrag = null;

    this.showGrid = false;
    this.gridSize = 32;
    this.showRulers = true;
    this.showGuides = true;
    this.guides = [];
    this.filterPreview = null;
    this.clipboard = null;
    this.toolOptions = {};
    this.currentTool = 'brush';
    this.tools = null;
    this.color = null;

    this.dirty = true;
    this.phase = 0;
    this.lastPhaseTick = 0;
    this._raf = null;
    this._bindEvents();
    this._loop();
  }

  /* ---------- View / coordinate transforms ---------- */

  get canvasRect() { return this.display.getBoundingClientRect(); }

  screenToDoc(clientX, clientY) {
    const r = this.canvasRect;
    return {
      x: (clientX - r.left - this.panX) / this.zoom,
      y: (clientY - r.top - this.panY) / this.zoom,
    };
  }

  docToScreen(x, y) {
    return { x: x * this.zoom + this.panX, y: y * this.zoom + this.panY };
  }

  setZoom(zoom, anchor = null) {
    const r = this.canvasRect;
    const sx = anchor ? anchor.x : r.width / 2;
    const sy = anchor ? anchor.y : r.height / 2;
    const docX = (sx - this.panX) / this.zoom;
    const docY = (sy - this.panY) / this.zoom;
    this.zoom = clamp(zoom, 0.05, 32);
    this.panX = sx - docX * this.zoom;
    this.panY = sy - docY * this.zoom;
    this.invalidate();
  }

  zoomIn() { this.setZoom(this.zoom * 1.25); }
  zoomOut() { this.setZoom(this.zoom / 1.25); }
  zoom100() { this.setZoom(1); }

  fitToScreen() {
    const r = this.canvasRect;
    if (r.width < 20 || r.height < 20) return;
    const pad = 48;
    const z = Math.min((r.width - pad) / this.width, (r.height - pad) / this.height);
    this.zoom = clamp(z, 0.05, 32);
    this.panX = (r.width - this.width * this.zoom) / 2;
    this.panY = (r.height - this.height * this.zoom) / 2;
    this.invalidate();
  }

  centerView() { this.fitToScreen(); }

  panBy(dx, dy) {
    this.panX += dx;
    this.panY += dy;
    this.invalidate();
  }

  invalidate() { this.dirty = true; }

  /* ---------- Rendering ---------- */

  _loop(timestamp = 0) {
    this._raf = requestAnimationFrame((t) => this._loop(t));
    const antsActive = this.selection.hasSelection;
    const phaseTick = Math.floor(timestamp / 90);
    const phaseChanged = antsActive && phaseTick !== this.lastPhaseTick;
    if (phaseChanged) {
      this.phase = (this.phase + 1) % 8;
      this.lastPhaseTick = phaseTick;
    }
    if (this.dirty || phaseChanged) {
      this.dirty = false;
      this.render();
    }
  }

  renderComposite() {
    if (this.filterPreview) {
      const { filter, options, target } = this.filterPreview;
      const active = this.layers.getDrawable();
      const mask = this.selection.hasSelection ? this.selection.mask : null;
      this.layers.composite(this.compositeCtx, this.width, this.height, {
        matches: (node) => target === 'all' || (active && node.id === active.id),
        apply: (canvas) => applyFilter(canvas, filter, options, mask),
      }, this.layerPreviewOffset);
    } else {
      this.layers.composite(this.compositeCtx, this.width, this.height, null, this.layerPreviewOffset);
    }
  }

  render() {
    const r = this.canvasRect;
    const dpr = window.devicePixelRatio || 1;
    const cw = Math.max(1, Math.round(r.width * dpr));
    const ch = Math.max(1, Math.round(r.height * dpr));
    if (this.display.width !== cw || this.display.height !== ch) {
      this.display.width = cw;
      this.display.height = ch;
      this.rulerH.width = cw;
      this.rulerV.height = ch;
      this.dirty = true;
    }

    const ctx = this.dctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);

    // Workspace backdrop
    ctx.fillStyle = this.display.dataset.theme === 'light' ? '#d8dde8' : '#1a1e2b';
    ctx.fillRect(0, 0, r.width, r.height);

    this.renderComposite();

    const docX = this.panX, docY = this.panY;
    const dw = this.width * this.zoom, dh = this.height * this.zoom;

    // Document shadow & checkerboard transparency backdrop
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.55)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#000';
    ctx.fillRect(docX, docY, dw, dh);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(docX, docY, dw, dh);
    ctx.clip();
    ctx.fillStyle = this._checkerPattern(ctx);
    ctx.fillRect(docX, docY, dw, dh);
    ctx.imageSmoothingEnabled = this.zoom < 3;
    ctx.drawImage(this.composite, docX, docY, dw, dh);

    // Grid
    if (this.showGrid && this.zoom >= 0.25) {
      const step = this.gridSize * this.zoom;
      ctx.strokeStyle = 'rgba(120,190,255,.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = docX; x <= docX + dw; x += step) {
        ctx.moveTo(Math.round(x) + 0.5, docY);
        ctx.lineTo(Math.round(x) + 0.5, docY + dh);
      }
      for (let y = docY; y <= docY + dh; y += step) {
        ctx.moveTo(docX, Math.round(y) + 0.5);
        ctx.lineTo(docX + dw, Math.round(y) + 0.5);
      }
      ctx.stroke();
    }

    // Tool overlay in doc coordinates
    ctx.save();
    ctx.translate(docX, docY);
    ctx.scale(this.zoom, this.zoom);
    ctx.drawImage(this.overlay, 0, 0);
    if (this.selection.hasSelection) this.selection.drawOverlay(ctx, this.phase);
    ctx.restore();

    // Guides
    if (this.showGuides) {
      ctx.strokeStyle = '#4ee1ff';
      ctx.lineWidth = 1;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (const g of this.guides) {
        if (g.axis === 'x') {
          const sx = Math.round(docX + g.pos * this.zoom) + 0.5;
          ctx.moveTo(sx, 0); ctx.lineTo(sx, r.height);
        } else {
          const sy = Math.round(docY + g.pos * this.zoom) + 0.5;
          ctx.moveTo(0, sy); ctx.lineTo(r.width, sy);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Document border
    ctx.strokeStyle = 'rgba(255,255,255,.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(docX) + 0.5, Math.round(docY) + 0.5, Math.round(dw), Math.round(dh));

    // Brush cursor ring
    if (this.cursor.visible && !this.spacePan && this.pointer?.pointerType !== 'touch') {
      const cx = docX + this.cursor.x * this.zoom;
      const cy = docY + this.cursor.y * this.zoom;
      const rad = Math.max(2, this.cursor.radius * this.zoom / 2);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,.65)';
      ctx.beginPath();
      ctx.arc(cx, cy, rad + 1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.showRulers) this.renderRulers(dpr, r);
  }

  _checkerPattern(ctx) {
    if (!this.checker) {
      const tile = createCanvas(16, 16);
      const t = tile.getContext('2d');
      t.fillStyle = '#ffffff';
      t.fillRect(0, 0, 16, 16);
      t.fillStyle = '#d5d9e2';
      t.fillRect(0, 0, 8, 8);
      t.fillRect(8, 8, 8, 8);
      this.checker = tile;
    }
    return ctx.createPattern(this.checker, 'repeat');
  }

  renderRulers(dpr, r) {
    const hctx = this.rulerH.getContext('2d');
    const vctx = this.rulerV.getContext('2d');
    const light = this.display.dataset.theme === 'light';
    const bg = light ? '#e4e8f0' : '#141824';
    const fg = light ? '#5b6478' : '#9aa5c0';
    const rulerSize = 18;
    hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hctx.fillStyle = bg; hctx.fillRect(0, 0, r.width, rulerSize);
    vctx.fillStyle = bg; vctx.fillRect(0, 0, rulerSize, r.height);

    // Choose tick spacing so labels don't collide
    let step = 10;
    while (step * this.zoom < 55) step *= 2;
    while (step * this.zoom > 140) step /= 2;

    hctx.fillStyle = fg;
    hctx.strokeStyle = fg;
    hctx.font = '9px system-ui';
    hctx.lineWidth = 1;
    hctx.beginPath();
    const firstX = Math.floor((0 - this.panX) / this.zoom / step) * step;
    for (let x = firstX; x * this.zoom + this.panX < r.width; x += step) {
      const sx = Math.round(x * this.zoom + this.panX) + 0.5;
      if (sx < rulerSize) continue;
      hctx.moveTo(sx, rulerSize); hctx.lineTo(sx, rulerSize - 6);
      hctx.fillText(String(x), sx + 2, 10);
    }
    hctx.stroke();

    vctx.fillStyle = fg;
    vctx.strokeStyle = fg;
    vctx.font = '9px system-ui';
    vctx.beginPath();
    const firstY = Math.floor((0 - this.panY) / this.zoom / step) * step;
    for (let y = firstY; y * this.zoom + this.panY < r.height; y += step) {
      const sy = Math.round(y * this.zoom + this.panY) + 0.5;
      if (sy < rulerSize) continue;
      vctx.moveTo(rulerSize, sy); vctx.lineTo(rulerSize - 6, sy);
      vctx.save();
      vctx.translate(10, sy - 2);
      vctx.rotate(-Math.PI / 2);
      vctx.fillText(String(y), 0, 0);
      vctx.restore();
    }
    vctx.stroke();
  }

  clearOverlay() {
    this.overlayCtx.clearRect(0, 0, this.overlay.width, this.overlay.height);
    this.invalidate();
  }

  /* ---------- History ---------- */

  snapshot() {
    return {
      width: this.width,
      height: this.height,
      resolution: this.resolution,
      layers: this.layers.capture(),
      selection: this.selection.capture(),
      guides: this.guides.map((g) => ({ ...g })),
    };
  }

  restore(state) {
    this.width = state.width;
    this.height = state.height;
    this.resolution = state.resolution;
    this.layers.restore(state.layers);
    this.selection.resize(this.width, this.height);
    this.selection.restore(state.selection);
    this.guides = (state.guides || []).map((g) => ({ ...g }));
    this._syncCanvases();
    this.clearOverlay();
    this.invalidate();
    this.onStatus();
  }

  commit(label = 'Operacja') {
    this.history.push(this.snapshot(), label);
    this.onStatus();
  }

  undo() {
    const state = this.history.undo();
    if (state) { this.restore(state); return true; }
    return false;
  }

  redo() {
    const state = this.history.redo();
    if (state) { this.restore(state); return true; }
    return false;
  }

  _syncCanvases() {
    for (const c of [this.composite, this.overlay, this.stroke]) {
      if (c.width !== this.width || c.height !== this.height) {
        c.width = this.width;
        c.height = this.height;
      }
    }
    this.selection.resize(this.width, this.height);
    this.brush.clearCache();
  }

  /* ---------- Document operations ---------- */

  newDocument(width, height, { background = 'white', name = 'Bez nazwy' } = {}) {
    this.width = clamp(Math.round(width), 1, 8192);
    this.height = clamp(Math.round(height), 1, 8192);
    this.documentName = name;
    const layersOnChange = this.layers?.onChange;
    const selectionOnChange = this.selection?.onChange;
    this.layers = new LayerManager(this.width, this.height);
    this.layers.onChange = layersOnChange;
    if (background === 'transparent') {
      this.layers.nodes[0].canvas.getContext('2d').clearRect(0, 0, this.width, this.height);
    } else if (background !== 'none') {
      const ctx = this.layers.nodes[0].canvas.getContext('2d');
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    this.selection = new SelectionSystem(this.width, this.height);
    this.selection.onChange = selectionOnChange || (() => this.invalidate());
    this.guides = [];
    this.filterPreview = null;
    this.clipboard = null;
    this._syncCanvases();
    this.history.reset(this.snapshot(), 'Nowy dokument');
    this.fitToScreen();
    this.invalidate();
    this.onStatus();
  }

  resizeCanvas(width, height, anchorX = 0.5, anchorY = 0.5, scaleContent = false) {
    const w = clamp(Math.round(width), 1, 8192);
    const h = clamp(Math.round(height), 1, 8192);
    const ox = scaleContent ? 0 : Math.round((w - this.width) * anchorX);
    const oy = scaleContent ? 0 : Math.round((h - this.height) * anchorY);
    const sx = scaleContent ? w : this.width;
    const sy = scaleContent ? h : this.height;
    this.layers.resize(w, h, ox, oy, { scale: scaleContent });
    this.width = w;
    this.height = h;
    this.selection.resize(w, h, ox, oy);
    this.guides = this.guides.filter((g) => (g.axis === 'x' ? g.pos + ox >= 0 && g.pos + ox <= w : g.pos + oy >= 0 && g.pos + oy <= h))
      .map((g) => ({ ...g, pos: g.axis === 'x' ? g.pos + ox : g.pos + oy }));
    this._syncCanvases();
    this.commit('Rozmiar płótna');
    this.invalidate();
  }

  crop(x, y, w, h) {
    const rx = clamp(Math.round(x), 0, this.width - 1);
    const ry = clamp(Math.round(y), 0, this.height - 1);
    const rw = clamp(Math.round(w), 1, this.width - rx);
    const rh = clamp(Math.round(h), 1, this.height - ry);
    this.layers.resize(rw, rh, -rx, -ry);
    this.width = rw;
    this.height = rh;
    this.selection.resize(rw, rh, -rx, -ry);
    this.guides = this.guides.map((g) => ({ ...g, pos: (g.axis === 'x' ? g.pos - rx : g.pos - ry) }))
      .filter((g) => g.pos >= 0 && g.pos <= (g.axis === 'x' ? rw : rh));
    this._syncCanvases();
    this.commit('Przycinanie');
    this.invalidate();
  }

  rotate(angle) {
    const cw = angle === 180 ? this.width : this.height;
    const ch = angle === 180 ? this.height : this.width;
    for (const node of this.layers.allLayers()) {
      const next = createCanvas(cw, ch);
      const ctx = next.getContext('2d');
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate((angle * Math.PI) / 180);
      ctx.drawImage(node.canvas, -this.width / 2, -this.height / 2);
      node.canvas = next;
    }
    // Rotate selection mask and guides
    const mask = createCanvas(cw, ch);
    const mctx = mask.getContext('2d');
    mctx.translate(cw / 2, ch / 2);
    mctx.rotate((angle * Math.PI) / 180);
    mctx.drawImage(this.selection.mask, -this.width / 2, -this.height / 2);
    this.width = cw;
    this.height = ch;
    this.layers.width = cw;
    this.layers.height = ch;
    this.selection.width = cw;
    this.selection.height = ch;
    this.selection.mask = mask;
    this.selection.maskCtx = mask.getContext('2d', { willReadFrequently: true });
    this.selection.edge = createCanvas(cw, ch);
    this.selection.scratch = createCanvas(cw, ch);
    this.selection.emit();
    this.guides = this.guides.map((g) => {
      if (angle === 180) return { ...g, pos: g.axis === 'x' ? cw - g.pos : ch - g.pos };
      if (angle === 90) return g.axis === 'x' ? { ...g, axis: 'y', pos: g.pos } : { ...g, axis: 'x', pos: cw - g.pos };
      return g.axis === 'x' ? { ...g, axis: 'y', pos: ch - g.pos } : { ...g, axis: 'x', pos: g.pos };
    });
    this._syncCanvases();
    this.commit(`Obrót ${angle}°`);
    this.invalidate();
  }

  flip(axis = 'horizontal') {
    for (const node of this.layers.allLayers()) {
      const next = createCanvas(this.width, this.height);
      const ctx = next.getContext('2d');
      ctx.translate(axis === 'horizontal' ? this.width : 0, axis === 'vertical' ? this.height : 0);
      ctx.scale(axis === 'horizontal' ? -1 : 1, axis === 'vertical' ? -1 : 1);
      ctx.drawImage(node.canvas, 0, 0);
      node.canvas = next;
    }
    const mask = createCanvas(this.width, this.height);
    const mctx = mask.getContext('2d');
    mctx.translate(axis === 'horizontal' ? this.width : 0, axis === 'vertical' ? this.height : 0);
    mctx.scale(axis === 'horizontal' ? -1 : 1, axis === 'vertical' ? -1 : 1);
    mctx.drawImage(this.selection.mask, 0, 0);
    this.selection.mask = mask;
    this.selection.maskCtx = mask.getContext('2d', { willReadFrequently: true });
    this.selection.emit();
    this.guides = this.guides.map((g) => ({
      ...g,
      pos: g.axis === (axis === 'horizontal' ? 'x' : 'y')
        ? (g.axis === 'x' ? this.width - g.pos : this.height - g.pos) : g.pos,
    }));
    this.commit('Odbicie');
    this.invalidate();
  }

  setResolution(dpi) {
    this.resolution = clamp(Math.round(dpi), 1, 1200);
    this.commit('Rozdzielczość');
    this.onStatus();
  }

  /* ---------- Clipboard ---------- */

  copy() {
    const layer = this.layers.getDrawable();
    if (!layer) return false;
    const src = this.selection.hasSelection ? this.selection.extract(layer.canvas) : cloneCanvas(layer.canvas);
    this.clipboard = { canvas: src, bounds: this.selection.hasSelection ? { ...this.selection.bounds } : null };
    return true;
  }

  cut() {
    const layer = this.layers.getDrawable();
    if (!layer || layer.locked) return false;
    if (!this.copy()) return false;
    if (this.selection.hasSelection) {
      const ctx = layer.canvas.getContext('2d');
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(this.selection.mask, 0, 0);
      ctx.restore();
    } else {
      layer.canvas.getContext('2d').clearRect(0, 0, this.width, this.height);
    }
    this.commit('Wytnij');
    this.invalidate();
    return true;
  }

  paste(asNewLayer = true) {
    if (!this.clipboard) return false;
    const { canvas, bounds } = this.clipboard;
    let target = this.layers.getDrawable();
    if (asNewLayer || !target) {
      target = this.layers.addLayer('Wklejone');
    }
    if (target.locked) return false;
    const x = bounds ? bounds.x : Math.round((this.width - canvas.width) / 2);
    const y = bounds ? bounds.y : Math.round((this.height - canvas.height) / 2);
    const ctx = target.canvas.getContext('2d');
    ctx.drawImage(canvas, x, y);
    this.selection.clear();
    this.commit('Wklej');
    this.invalidate();
    return true;
  }

  clearLayer() {
    const layer = this.layers.getDrawable();
    if (!layer || layer.locked) return false;
    const ctx = layer.canvas.getContext('2d');
    if (this.selection.hasSelection) {
      const tmp = createCanvas(this.width, this.height);
      tmp.getContext('2d').drawImage(this.selection.mask, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(tmp, 0, 0);
      ctx.restore();
    } else {
      ctx.clearRect(0, 0, this.width, this.height);
    }
    this.commit('Wyczyść');
    this.invalidate();
    return true;
  }

  applyFilterAll(name, options, target = 'active') {
    const active = this.layers.getDrawable();
    const nodes = target === 'all' ? this.layers.allLayers() : (active ? [active] : []);
    let changed = false;
    for (const node of nodes) {
      if (node.locked) continue;
      applyFilter(node.canvas, name, options, this.selection.hasSelection ? this.selection.mask : null);
      changed = true;
    }
    if (changed) { this.commit(`Filtr: ${name}`); this.invalidate(); }
    return changed;
  }

  /* ---------- Guides ---------- */

  addGuide(axis, pos) {
    this.guides.push({ id: uid('guide'), axis, pos: clamp(Math.round(pos), 0, axis === 'x' ? this.width : this.height) });
    this.invalidate();
    this.onStatus();
  }

  clearGuides() { this.guides = []; this.invalidate(); }

  /* ---------- Pointer / input events ---------- */

  _eventInfo(e) {
    const doc = this.screenToDoc(e.clientX, e.clientY);
    return {
      ...doc,
      pressure: e.pointerType === 'pen' ? (e.pressure || 0.5) : 1,
      pointerType: e.pointerType || 'mouse',
      button: e.button,
      buttons: e.buttons,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
      ctrlKey: e.ctrlKey || e.metaKey,
      raw: e,
    };
  }

  _bindEvents() {
    const el = this.display;

    el.addEventListener('contextmenu', (e) => e.preventDefault());

    el.addEventListener('pointerdown', (e) => {
      if (e.button === 1 || this.spacePan) {
        this._panning = { x: e.clientX, y: e.clientY };
        el.setPointerCapture(e.pointerId);
        e.preventDefault();
        return;
      }
      if (e.button !== 0 && e.button !== 2) return;
      el.setPointerCapture(e.pointerId);
      const info = this._eventInfo(e);
      this.pointer = info;
      this.cursor = { x: info.x, y: info.y, visible: true, radius: this.toolOptions.size || 10 };
      if (this.tools) this.tools.down(info);
      this.invalidate();
    });

    el.addEventListener('pointermove', (e) => {
      if (this._panning) {
        this.panBy(e.clientX - this._panning.x, e.clientY - this._panning.y);
        this._panning = { x: e.clientX, y: e.clientY };
        return;
      }
      const info = this._eventInfo(e);
      this.pointer = info;
      this.cursor = { x: info.x, y: info.y, visible: true, radius: this.toolOptions.size || 10 };
      if (this.tools) this.tools.move(info);
      this.onStatus(info);
      this.invalidate();
    });

    const finish = (e) => {
      if (this._panning) { this._panning = null; return; }
      const info = this._eventInfo(e);
      this.pointer = info;
      if (this.tools) this.tools.up(info);
      this.invalidate();
    };
    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', finish);
    el.addEventListener('pointerleave', () => {
      if (!this.tools?.active) {
        this.cursor.visible = false;
        this.invalidate();
      }
    });

    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const r = this.canvasRect;
        this.setZoom(this.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), { x: e.clientX - r.left, y: e.clientY - r.top });
      } else {
        this.panBy(-e.deltaX, -e.deltaY);
      }
    }, { passive: false });

    /* Ruler guide creation */
    const rulerPointer = (axis) => ({
      down: (e) => {
        const pos = axis === 'x'
          ? (e.clientX - this.canvasRect.left - this.panX) / this.zoom
          : (e.clientY - this.canvasRect.top - this.panY) / this.zoom;
        this.rulerDrag = { axis, pos };
        if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId);
        this.invalidate();
      },
      move: (e) => {
        if (!this.rulerDrag || this.rulerDrag.axis !== axis) return;
        this.rulerDrag.pos = axis === 'x'
          ? (e.clientX - this.canvasRect.left - this.panX) / this.zoom
          : (e.clientY - this.canvasRect.top - this.panY) / this.zoom;
        this.invalidate();
      },
      up: () => {
        if (this.rulerDrag) {
          this.addGuide(this.rulerDrag.axis, this.rulerDrag.pos);
          this.rulerDrag = null;
        }
      },
    });
    for (const [axis, ruler] of [['x', this.rulerH], ['y', this.rulerV]]) {
      const h = rulerPointer(axis);
      ruler.addEventListener('pointerdown', h.down);
      ruler.addEventListener('pointermove', h.move);
      ruler.addEventListener('pointerup', h.up);
    }
  }
}
