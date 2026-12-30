/* All drawing, shape, selection, fill, text, retouch, move and crop tools. */
import { BRUSH_PRESETS } from './brush.js';
import { applyLocalEffect } from './filters.js';
import { clamp, cloneCanvas, createCanvas, rgbaString } from './utils.js';

const BRUSH_TOOLS = new Set(['brush', 'pencil', 'eraser', 'marker', 'spray', 'softBrush', 'hardBrush', 'pixelBrush']);
const SHAPE_TOOLS = new Set(['line', 'rectangle', 'roundedRect', 'ellipse', 'polygon']);
const RETOUCH_TOOLS = new Set(['blur', 'sharpen', 'lighten', 'darken']);
const SELECTION_TOOLS = new Set(['selectRect', 'selectEllipse', 'selectLasso']);

export const TOOL_LABELS = {
  brush: 'Pędzel', pencil: 'Ołówek', eraser: 'Gumka', marker: 'Marker', spray: 'Spray',
  softBrush: 'Pędzel miękki', hardBrush: 'Pędzel twardy', pixelBrush: 'Pędzel pikselowy',
  line: 'Linia', rectangle: 'Prostokąt', roundedRect: 'Prostokąt zaokrąglony', ellipse: 'Elipsa',
  polygon: 'Wielokąt', bucket: 'Wiaderko', eyedropper: 'Pipeta', text: 'Tekst',
  blur: 'Rozmywanie', sharpen: 'Wyostrzanie', lighten: 'Rozjaśnianie', darken: 'Przyciemnianie',
  selectRect: 'Zaznaczenie prostokątne', selectEllipse: 'Zaznaczenie eliptyczne',
  selectLasso: 'Zaznaczenie odręczne', move: 'Przesuwanie', crop: 'Przycinanie',
};

export class DrawingTools {
  constructor(engine, color, callbacks = {}) {
    this.engine = engine;
    this.color = color;
    this.callbacks = callbacks;
    this.current = 'brush';
    this.active = false;
    this.state = null;
    this.sprayTimer = null;
    this.settings = {
      preset: 'basic',
      size: BRUSH_PRESETS.basic.size,
      opacity: BRUSH_PRESETS.basic.opacity,
      hardness: BRUSH_PRESETS.basic.hardness,
      flow: BRUSH_PRESETS.basic.flow,
      spacing: BRUSH_PRESETS.basic.spacing,
      shape: BRUSH_PRESETS.basic.shape,
      stabilization: BRUSH_PRESETS.basic.stabilization,
      scatter: BRUSH_PRESETS.basic.scatter,
      pressureSize: BRUSH_PRESETS.basic.pressureSize,
      fillShape: false,
      tolerance: 24,
      sampleAll: true,
      contiguous: true,
      textFont: 'Rubik, system-ui, sans-serif',
      textSize: 36,
      textBold: false,
      textItalic: false,
      textAlign: 'left',
    };
    engine.toolOptions = this.settings;
    engine.tools = this;
  }

  setTool(tool) {
    if (!TOOL_LABELS[tool]) return;
    this.cancel();
    this.current = tool;
    this.engine.currentTool = tool;
    this.applyToolDefaults(tool);
    this.callbacks.onToolChange?.(tool);
    this.engine.invalidate();
  }

  applyToolDefaults(tool) {
    const s = this.settings;
    if (tool === 'brush') {
      Object.assign(s, BRUSH_PRESETS[s.preset] || BRUSH_PRESETS.basic, { preset: s.preset });
    } else {
      const defaults = {
        pencil: { hardness: 0.95, shape: 'round', pixel: false, spacing: 0.12, opacity: 0.9, flow: 1, scatter: 0, stabilization: 15, size: 4 },
        eraser: { hardness: 1, shape: 'round', pixel: false, spacing: 0.08, opacity: 1, flow: 1, scatter: 0 },
        marker: { hardness: 1, shape: 'square', pixel: false, spacing: 0.05, opacity: 0.38, flow: 1, scatter: 0 },
        spray: { hardness: 0, shape: 'round', pixel: false, spacing: 0.05, opacity: 0.6, flow: 0.22, scatter: 0.9 },
        softBrush: { hardness: 0, shape: 'round', pixel: false, spacing: 0.1, opacity: 0.7, flow: 0.65, scatter: 0 },
        hardBrush: { hardness: 1, shape: 'round', pixel: false, spacing: 0.1, opacity: 1, flow: 1, scatter: 0 },
        pixelBrush: { hardness: 1, shape: 'square', pixel: true, spacing: 1, opacity: 1, flow: 1, scatter: 0, size: Math.max(2, Math.round(s.size)) },
        blur: { hardness: 0, size: Math.max(s.size, 28) },
        sharpen: { hardness: 0, size: Math.max(s.size, 28) },
        lighten: { hardness: 0, size: Math.max(s.size, 28) },
        darken: { hardness: 0, size: Math.max(s.size, 28) },
      }[tool];
      if (defaults) Object.assign(s, defaults);
    }
    this.callbacks.onSettingsChange?.();
  }

  applyPreset(name) {
    const preset = BRUSH_PRESETS[name];
    if (!preset) return;
    this.settings.preset = name;
    Object.assign(this.settings, preset);
    this.callbacks.onSettingsChange?.();
    this.engine.invalidate();
  }

  setSetting(key, value) {
    this.settings[key] = value;
    if (key === 'preset' && BRUSH_PRESETS[value]) this.applyPreset(value);
    this.callbacks.onSettingsChange?.();
    this.engine.invalidate();
  }

  getBrushSettings() {
    const s = this.settings;
    return {
      size: s.size, opacity: s.opacity, hardness: s.hardness, flow: s.flow,
      spacing: s.spacing, shape: s.shape, stabilization: s.stabilization,
      scatter: s.scatter, pressureSize: s.pressureSize, pixel: Boolean(s.pixel),
    };
  }

  cancel() {
    this.active = false;
    this.state = null;
    if (this.sprayTimer) { clearInterval(this.sprayTimer); this.sprayTimer = null; }
    this.engine.clearOverlay();
    this.engine.strokeCtx.clearRect(0, 0, this.engine.width, this.engine.height);
    this.engine.brush.resetStroke();
    if (this.engine.layerPreviewOffset) {
      this.engine.layerPreviewOffset = null;
      this.engine.invalidate();
    }
  }

  /* ---------- Pointer dispatch ---------- */

  down(p) {
    const e = this.engine;
    if (p.button === 2 && BRUSH_TOOLS.has(this.current)) {
      this._brushDown(p, this.color.bg, 'source-over');
      return;
    }
    if (p.altKey && (BRUSH_TOOLS.has(this.current) || RETOUCH_TOOLS.has(this.current))) {
      this._eyedrop(p);
      return;
    }
    if (BRUSH_TOOLS.has(this.current)) this._brushDown(p, this.color.fg, this.current === 'eraser' ? 'destination-out' : 'source-over');
    else if (RETOUCH_TOOLS.has(this.current)) this._retouchDown(p);
    else if (SHAPE_TOOLS.has(this.current)) this._shapeDown(p);
    else if (SELECTION_TOOLS.has(this.current)) this._selectionDown(p);
    else if (this.current === 'bucket') this._bucket(p);
    else if (this.current === 'eyedropper') this._eyedrop(p);
    else if (this.current === 'text') this._textDown(p);
    else if (this.current === 'move') this._moveDown(p);
    else if (this.current === 'crop') this._cropDown(p);
  }

  move(p) {
    if (!this.active || !this.state) return;
    const st = this.state;
    if (st.kind === 'brush') this._brushMove(p);
    else if (st.kind === 'retouch') this._retouchMove(p);
    else if (st.kind === 'shape') this._shapeMove(p);
    else if (st.kind === 'polygon') this._polygonMove(p);
    else if (st.kind === 'selection') this._selectionMove(p);
    else if (st.kind === 'move') this._moveMove(p);
    else if (st.kind === 'crop') this._cropMove(p);
  }

  up(p) {
    if (!this.active || !this.state) return;
    const st = this.state;
    if (st.kind === 'brush') this._brushUp(p);
    else if (st.kind === 'retouch') this._retouchUp();
    else if (st.kind === 'shape') this._shapeUp(p);
    else if (st.kind === 'move') this._moveUp();
    else if (st.kind === 'crop') this._cropUp(p);
    else if (st.kind === 'selection') this._selectionUp(p);
    else if (st.kind === 'polygon') this._polygonMove(p);
  }

  /* ---------- Brush / eraser / spray ---------- */

  _brushDown(p, color, composite) {
    const e = this.engine;
    const layer = e.layers.getDrawable();
    if (!layer || layer.locked) { this.callbacks.toast?.('Aktywna warstwa jest zablokowana'); return; }
    e.strokeCtx.clearRect(0, 0, e.width, e.height);
    e.brush.resetStroke();
    const settings = this.getBrushSettings();
    this.active = true;
    this.state = { kind: 'brush', tool: this.current, layer, color: { ...color }, composite, last: { x: p.x, y: p.y }, pressure: p.pressure };
    e.brush.stamp(e.strokeCtx, p.x, p.y, settings, this.state.color, p.pressure);
    this._renderBrushOverlay();
    if (this.current === 'spray') {
      this.sprayTimer = setInterval(() => {
        if (!this.active || this.state?.kind !== 'brush') return;
        e.brush.stamp(e.strokeCtx, this.state.last.x, this.state.last.y, this.getBrushSettings(), this.state.color, this.state.pressure);
        this._renderBrushOverlay();
      }, 40);
    }
    e.invalidate();
  }

  _brushMove(p) {
    const st = this.state;
    const settings = this.getBrushSettings();
    const point = settings.stabilization > 0
      ? this.engine.brush.stabilizePoint(p.x, p.y, settings.stabilization)
      : { x: p.x, y: p.y };
    this.engine.brush.strokeSegment(this.engine.strokeCtx, st.last, point, settings, st.color, p.pressure);
    st.last = point;
    st.pressure = p.pressure;
    this._renderBrushOverlay();
  }

  _renderBrushOverlay() {
    const e = this.engine;
    const ctx = e.overlayCtx;
    ctx.clearRect(0, 0, e.width, e.height);
    ctx.save();
    if (this.state.composite === 'destination-out') {
      ctx.globalAlpha = this.settings.opacity;
      ctx.drawImage(e.stroke, 0, 0);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = 'rgba(255,90,90,0.55)';
      ctx.fillRect(0, 0, e.width, e.height);
    } else {
      ctx.globalAlpha = this.settings.opacity;
      ctx.drawImage(e.stroke, 0, 0);
    }
    if (e.selection.hasSelection) {
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(e.selection.mask, 0, 0);
    }
    ctx.restore();
    e.invalidate();
  }

  _brushUp(p) {
    const st = this.state;
    const e = this.engine;
    if (this.sprayTimer) { clearInterval(this.sprayTimer); this.sprayTimer = null; }
    const settings = this.getBrushSettings();
    if (settings.stabilization > 0 && Math.hypot(p.x - st.last.x, p.y - st.last.y) > 0.5) {
      e.brush.strokeSegment(e.strokeCtx, st.last, { x: p.x, y: p.y }, settings, st.color, p.pressure);
    }
    if (e.selection.hasSelection) e.selection.clipCanvas(e.stroke);
    const ctx = st.layer.canvas.getContext('2d');
    ctx.save();
    ctx.globalAlpha = settings.opacity;
    ctx.globalCompositeOperation = st.composite;
    ctx.drawImage(e.stroke, 0, 0);
    ctx.restore();
    e.strokeCtx.clearRect(0, 0, e.width, e.height);
    e.clearOverlay();
    e.commit(TOOL_LABELS[st.tool] || 'Pędzel');
    this.active = false;
    this.state = null;
  }

  /* ---------- Retouch tools (blur, sharpen, lighten, darken) ---------- */

  _retouchDown(p) {
    const layer = this.engine.layers.getDrawable();
    if (!layer || layer.locked) { this.callbacks.toast?.('Aktywna warstwa jest zablokowana'); return; }
    const ctx = layer.canvas.getContext('2d', { willReadFrequently: true });
    const source = ctx.getImageData(0, 0, this.engine.width, this.engine.height);
    const working = ctx.createImageData(this.engine.width, this.engine.height);
    working.data.set(source.data);
    const maskData = this.engine.selection.hasSelection
      ? this.engine.selection.maskCtx.getImageData(0, 0, this.engine.width, this.engine.height).data : null;
    this.active = true;
    this.state = { kind: 'retouch', layer, source, working, maskData, last: { x: p.x, y: p.y } };
    this._retouchStamp(p.x, p.y);
  }

  _retouchStamp(x, y) {
    const st = this.state;
    const strength = clamp(this.settings.flow * this.settings.opacity * 0.55, 0.02, 1);
    applyLocalEffect(st.working, st.source, x, y, this.settings.size, this.current, strength, st.maskData);
    const r = Math.ceil(this.settings.size);
    const x0 = clamp(Math.floor(x - r), 0, this.engine.width - 1);
    const y0 = clamp(Math.floor(y - r), 0, this.engine.height - 1);
    const x1 = clamp(Math.ceil(x + r), 0, this.engine.width - 1);
    const y1 = clamp(Math.ceil(y + r), 0, this.engine.height - 1);
    st.layer.canvas.getContext('2d').putImageData(st.working, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    this.engine.invalidate();
  }

  _retouchMove(p) {
    const st = this.state;
    const step = Math.max(2, this.settings.size * 0.2);
    const d = Math.hypot(p.x - st.last.x, p.y - st.last.y);
    const n = Math.max(1, Math.ceil(d / step));
    for (let i = 1; i <= n; i++) {
      this._retouchStamp(st.last.x + (p.x - st.last.x) * (i / n), st.last.y + (p.y - st.last.y) * (i / n));
    }
    st.last = { x: p.x, y: p.y };
  }

  _retouchUp() {
    this.engine.commit(TOOL_LABELS[this.current]);
    this.active = false;
    this.state = null;
  }

  /* ---------- Shape tools ---------- */

  _shapeDown(p) {
    if (this.current === 'polygon') {
      if (!this.state || this.state.kind !== 'polygon') {
        this.state = { kind: 'polygon', points: [{ x: p.x, y: p.y }], current: { x: p.x, y: p.y } };
        this.active = true;
      } else {
        const first = this.state.points[0];
        if (this.state.points.length >= 3 && Math.hypot(p.x - first.x, p.y - first.y) < 12 / this.engine.zoom) {
          this._finishPolygon();
        } else {
          this.state.points.push({ x: p.x, y: p.y });
          this.state.current = { x: p.x, y: p.y };
        }
      }
      this._renderShapeOverlay();
      return;
    }
    this.active = true;
    this.state = { kind: 'shape', tool: this.current, start: { x: p.x, y: p.y }, current: { x: p.x, y: p.y }, shift: p.shiftKey };
    this._renderShapeOverlay();
  }

  _shapeMove(p) {
    this.state.current = { x: p.x, y: p.y };
    this.state.shift = p.shiftKey;
    this._renderShapeOverlay();
  }

  _shapeUp(p) {
    const st = this.state;
    if (p) st.current = { x: p.x, y: p.y };
    const layer = this.engine.layers.getDrawable();
    if (!layer || layer.locked) { this.callbacks.toast?.('Aktywna warstwa jest zablokowana'); this.cancel(); return; }
    const tmp = createCanvas(this.engine.width, this.engine.height);
    this._drawShape(tmp.getContext('2d'), st.tool, st.start, st.current, st.shift);
    if (this.engine.selection.hasSelection) this.engine.selection.clipCanvas(tmp);
    layer.canvas.getContext('2d').drawImage(tmp, 0, 0);
    this.engine.clearOverlay();
    this.engine.commit(TOOL_LABELS[st.tool]);
    this.active = false;
    this.state = null;
  }

  _polygonMove(p) {
    if (!this.state) return;
    this.state.current = { x: p.x, y: p.y };
    this._renderShapeOverlay();
  }

  finishPolygon() {
    if (this.state?.kind === 'polygon') this._finishPolygon();
  }

  _finishPolygon() {
    const st = this.state;
    const layer = this.engine.layers.getDrawable();
    if (layer && !layer.locked && st.points.length >= 3) {
      const tmp = createCanvas(this.engine.width, this.engine.height);
      this._drawPolygon(tmp.getContext('2d'), st.points);
      if (this.engine.selection.hasSelection) this.engine.selection.clipCanvas(tmp);
      layer.canvas.getContext('2d').drawImage(tmp, 0, 0);
      this.engine.commit('Wielokąt');
    }
    this.cancel();
  }

  _renderShapeOverlay() {
    const ctx = this.engine.overlayCtx;
    ctx.clearRect(0, 0, this.engine.width, this.engine.height);
    ctx.save();
    if (this.state.kind === 'polygon') {
      this._drawPolygon(ctx, this.state.points, this.state.current, true);
    } else {
      this._drawShape(ctx, this.state.tool, this.state.start, this.state.current, this.state.shift, true);
    }
    ctx.restore();
    this.engine.invalidate();
  }

  _constrain(a, b, shift) {
    if (!shift) return b;
    const dx = b.x - a.x, dy = b.y - a.y;
    const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
    const len = Math.hypot(dx, dy);
    return { x: a.x + Math.cos(angle) * len, y: a.y + Math.sin(angle) * len };
  }

  _drawShape(ctx, tool, a, b, shift = false, preview = false) {
    b = this._constrain(a, b, shift && tool === 'line');
    const s = this.settings;
    ctx.save();
    ctx.strokeStyle = rgbaString(this.color.fg, 1);
    ctx.fillStyle = rgbaString(this.color.fg, s.opacity);
    ctx.lineWidth = Math.max(1, s.size);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (preview) ctx.setLineDash([5 / this.engine.zoom, 4 / this.engine.zoom]);
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    const w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
    ctx.beginPath();
    if (tool === 'line') {
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    } else if (tool === 'rectangle') {
      if (s.fillShape && !preview) ctx.fillRect(x, y, w, h);
      ctx.rect(x, y, w, h); ctx.stroke();
    } else if (tool === 'roundedRect') {
      const r = Math.min(w / 2, h / 2, Math.max(6, s.size * 2));
      if (s.fillShape && !preview) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
      ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
    } else if (tool === 'ellipse') {
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      ctx.ellipse(cx, cy, Math.max(0.5, w / 2), Math.max(0.5, h / 2), 0, 0, Math.PI * 2);
      if (s.fillShape && !preview) ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPolygon(ctx, points, current = null, preview = false) {
    if (!points.length) return;
    const s = this.settings;
    ctx.save();
    ctx.strokeStyle = rgbaString(this.color.fg, 1);
    ctx.fillStyle = rgbaString(this.color.fg, s.opacity);
    ctx.lineWidth = Math.max(1, s.size);
    ctx.lineJoin = 'round';
    if (preview) ctx.setLineDash([5 / this.engine.zoom, 4 / this.engine.zoom]);
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    if (current) ctx.lineTo(current.x, current.y);
    if (!preview || points.length >= 2) {
      ctx.closePath();
      if (s.fillShape && !preview) ctx.fill();
      ctx.stroke();
    }
    for (const pt of points) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(2, 4 / this.engine.zoom), 0, Math.PI * 2);
      ctx.fillStyle = '#4ee1ff';
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- Bucket fill ---------- */

  _bucket(p) {
    const e = this.engine;
    const layer = e.layers.getDrawable();
    if (!layer || layer.locked) { this.callbacks.toast?.('Aktywna warstwa jest zablokowana'); return; }
    const x = Math.floor(p.x), y = Math.floor(p.y);
    if (x < 0 || y < 0 || x >= e.width || y >= e.height) return;
    e.renderComposite();
    const sampleSource = this.settings.sampleAll ? e.composite : layer.canvas;
    const sctx = sampleSource.getContext('2d', { willReadFrequently: true });
    const target = sctx.getImageData(0, 0, e.width, e.height);
    const ctx = layer.canvas.getContext('2d', { willReadFrequently: true });
    const img = ctx.getImageData(0, 0, e.width, e.height);
    const d = img.data, t = target.data;
    const tol = clamp(this.settings.tolerance, 0, 255);
    const mask = e.selection.hasSelection ? e.selection.maskCtx.getImageData(0, 0, e.width, e.height).data : null;
    const fill = this.color.fg;
    const fillAlpha = Math.round(clamp(this.color.alpha ?? 1, 0, 1) * 255);
    const idx = (y * e.width + x) * 4;
    const tr = t[idx], tg = t[idx + 1], tb = t[idx + 2], ta = t[idx + 3];
    const matches = (i) => {
      if (mask && mask[i + 3] === 0) return false;
      return Math.abs(t[i] - tr) <= tol && Math.abs(t[i + 1] - tg) <= tol &&
        Math.abs(t[i + 2] - tb) <= tol && Math.abs(t[i + 3] - ta) <= tol;
    };
    if (!matches(idx)) return;
    const paint = (i) => {
      d[i] = fill.r; d[i + 1] = fill.g; d[i + 2] = fill.b;
      d[i + 3] = fillAlpha;
    };
    const W = e.width, H = e.height;
    if (this.settings.contiguous) {
      const visited = new Uint8Array(W * H);
      const stack = [y * W + x];
      while (stack.length) {
        const pos = stack.pop();
        if (pos < 0 || pos >= W * H || visited[pos]) continue;
        visited[pos] = 1;
        const i = pos * 4;
        if (!matches(i)) continue;
        paint(i);
        const px = pos % W, py = (pos - px) / W;
        if (px > 0) stack.push(pos - 1);
        if (px < W - 1) stack.push(pos + 1);
        if (py > 0) stack.push(pos - W);
        if (py < H - 1) stack.push(pos + W);
      }
    } else {
      for (let i = 0; i < d.length; i += 4) if (matches(i)) paint(i);
    }
    ctx.putImageData(img, 0, 0);
    e.commit('Wypełnienie');
    e.invalidate();
  }

  _eyedrop(p) {
    const e = this.engine;
    e.renderComposite();
    const x = clamp(Math.floor(p.x), 0, e.width - 1);
    const y = clamp(Math.floor(p.y), 0, e.height - 1);
    const data = e.compositeCtx.getImageData(x, y, 1, 1).data;
    const hex = `#${[data[0], data[1], data[2]].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
    this.color.setFromPicked(hex, p.button === 2 ? 'bg' : 'fg');
    this.callbacks.toast?.(`Pobrano kolor ${hex.toUpperCase()}`);
  }

  /* ---------- Text ---------- */

  _textDown(p) {
    if (!this.callbacks.openTextEditor) return;
    this.callbacks.openTextEditor({
      x: p.x, y: p.y,
      settings: {
        font: this.settings.textFont, size: this.settings.textSize,
        bold: this.settings.textBold, italic: this.settings.textItalic,
        align: this.settings.textAlign, color: { ...this.color.fg },
      },
      onPreview: (text, style) => {
        const ctx = this.engine.overlayCtx;
        ctx.clearRect(0, 0, this.engine.width, this.engine.height);
        if (text) this._drawText(ctx, text, p.x, p.y, style);
        this.engine.invalidate();
      },
      onCommit: (text, style) => {
        this.engine.clearOverlay();
        if (!text.trim()) return;
        const layer = this.engine.layers.getDrawable();
        if (!layer || layer.locked) { this.callbacks.toast?.('Aktywna warstwa jest zablokowana'); return; }
        Object.assign(this.settings, {
          textFont: style.font, textSize: style.size, textBold: style.bold,
          textItalic: style.italic, textAlign: style.align,
        });
        const tmp = createCanvas(this.engine.width, this.engine.height);
        this._drawText(tmp.getContext('2d'), text, p.x, p.y, style);
        if (this.engine.selection.hasSelection) this.engine.selection.clipCanvas(tmp);
        layer.canvas.getContext('2d').drawImage(tmp, 0, 0);
        this.engine.commit('Tekst');
        this.engine.invalidate();
      },
      onCancel: () => this.engine.clearOverlay(),
    });
  }

  _drawText(ctx, text, x, y, style) {
    const s = this.settings;
    ctx.save();
    ctx.font = `${style.italic ? 'italic ' : ''}${style.bold ? '700 ' : '400 '}${style.size}px ${style.font}`;
    ctx.fillStyle = rgbaString(style.color, 1);
    ctx.textBaseline = 'top';
    ctx.textAlign = style.align;
    const lines = String(text).split('\n');
    const lineHeight = style.size * 1.25;
    lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
    ctx.restore();
  }

  /* ---------- Selection tools ---------- */

  _selectionMode(p) {
    return p.shiftKey ? 'add' : p.altKey ? 'subtract' : 'replace';
  }

  _selectionDown(p) {
    this.active = true;
    this.state = { kind: 'selection', tool: this.current, start: { x: p.x, y: p.y }, current: { x: p.x, y: p.y }, mode: this._selectionMode(p), points: [{ x: p.x, y: p.y }] };
    this._renderSelectionOverlay();
  }

  _selectionMove(p) {
    this.state.current = { x: p.x, y: p.y };
    if (this.state.tool === 'selectLasso') {
      const last = this.state.points[this.state.points.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) > 3 / this.engine.zoom) this.state.points.push({ x: p.x, y: p.y });
    }
    this._renderSelectionOverlay();
  }

  _selectionUp(p) {
    const st = this.state;
    if (p) st.current = { x: p.x, y: p.y };
    const sel = this.engine.selection;
    const a = st.start, b = st.current;
    if (st.tool === 'selectRect') {
      sel.rect(a.x, a.y, b.x - a.x, b.y - a.y, st.mode);
    } else if (st.tool === 'selectEllipse') {
      sel.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, st.mode);
    } else if (st.tool === 'selectLasso' && st.points.length >= 3) {
      sel.lasso(st.points, st.mode);
    }
    this.engine.clearOverlay();
    this.active = false;
    this.state = null;
    this.callbacks.onSelectionChange?.();
  }

  _renderSelectionOverlay() {
    const st = this.state;
    const ctx = this.engine.overlayCtx;
    ctx.clearRect(0, 0, this.engine.width, this.engine.height);
    ctx.save();
    ctx.strokeStyle = '#4ee1ff';
    ctx.lineWidth = 1 / this.engine.zoom;
    ctx.setLineDash([5 / this.engine.zoom, 4 / this.engine.zoom]);
    const a = st.start, b = st.current;
    if (st.tool === 'selectRect') {
      ctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    } else if (st.tool === 'selectEllipse') {
      ctx.beginPath();
      ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.max(0.5, Math.abs(b.x - a.x) / 2), Math.max(0.5, Math.abs(b.y - a.y) / 2), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (st.tool === 'selectLasso') {
      ctx.beginPath();
      st.points.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
    this.engine.invalidate();
  }

  /* ---------- Move tool ---------- */

  _moveDown(p) {
    const layer = this.engine.layers.getDrawable();
    if (!layer || layer.locked) { this.callbacks.toast?.('Aktywna warstwa jest zablokowana'); return; }
    const sel = this.engine.selection;
    this.active = true;
    if (sel.hasSelection) {
      const b = sel.bounds;
      const floating = createCanvas(b.width, b.height);
      floating.getContext('2d').drawImage(layer.canvas, b.x, b.y, b.width, b.height, 0, 0, b.width, b.height);
      const tmp = createCanvas(this.engine.width, this.engine.height);
      tmp.getContext('2d').drawImage(sel.mask, 0, 0);
      const ctx = layer.canvas.getContext('2d');
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      const inverse = createCanvas(this.engine.width, this.engine.height);
      const ictx = inverse.getContext('2d');
      ictx.fillStyle = '#fff';
      ictx.fillRect(0, 0, this.engine.width, this.engine.height);
      ictx.globalCompositeOperation = 'destination-out';
      ictx.drawImage(tmp, 0, 0);
      ctx.drawImage(inverse, 0, 0);
      ctx.restore();
      this.state = { kind: 'move', mode: 'selection', layer, floating, bounds: b, start: { x: p.x, y: p.y }, dx: 0, dy: 0 };
    } else {
      this.state = { kind: 'move', mode: 'layer', layer, start: { x: p.x, y: p.y }, dx: 0, dy: 0 };
      this.engine.layerPreviewOffset = { id: layer.id, dx: 0, dy: 0 };
    }
    this.engine.invalidate();
  }

  _moveMove(p) {
    const st = this.state;
    st.dx = Math.round(p.x - st.start.x);
    st.dy = Math.round(p.y - st.start.y);
    if (st.mode === 'selection') {
      const ctx = this.engine.overlayCtx;
      ctx.clearRect(0, 0, this.engine.width, this.engine.height);
      ctx.drawImage(st.floating, st.bounds.x + st.dx, st.bounds.y + st.dy);
    } else {
      this.engine.layerPreviewOffset = { id: st.layer.id, dx: st.dx, dy: st.dy };
    }
    this.engine.invalidate();
  }

  _moveUp() {
    const st = this.state;
    const e = this.engine;
    if (st.dx !== 0 || st.dy !== 0) {
      if (st.mode === 'selection') {
        st.layer.canvas.getContext('2d').drawImage(st.floating, st.bounds.x + st.dx, st.bounds.y + st.dy);
        e.selection.clear();
        e.commit('Przesunięcie zaznaczenia');
      } else {
        const copy = cloneCanvas(st.layer.canvas);
        const ctx = st.layer.canvas.getContext('2d');
        ctx.clearRect(0, 0, e.width, e.height);
        ctx.drawImage(copy, st.dx, st.dy);
        e.commit('Przesunięcie warstwy');
      }
    } else if (st.mode === 'selection') {
      st.layer.canvas.getContext('2d').drawImage(st.floating, st.bounds.x, st.bounds.y);
    }
    e.layerPreviewOffset = null;
    e.clearOverlay();
    this.active = false;
    this.state = null;
    this.callbacks.onSelectionChange?.();
    e.invalidate();
  }

  /** Nudge active layer or selection by arrow keys. */
  nudge(dx, dy) {
    const e = this.engine;
    const layer = e.layers.getDrawable();
    if (!layer || layer.locked) return;
    if (e.selection.hasSelection) {
      const b = e.selection.bounds;
      const floating = createCanvas(b.width, b.height);
      floating.getContext('2d').drawImage(layer.canvas, b.x, b.y, b.width, b.height, 0, 0, b.width, b.height);
      const inverse = createCanvas(e.width, e.height);
      const ictx = inverse.getContext('2d');
      ictx.fillStyle = '#fff';
      ictx.fillRect(0, 0, e.width, e.height);
      ictx.globalCompositeOperation = 'destination-out';
      ictx.drawImage(e.selection.mask, 0, 0);
      const ctx = layer.canvas.getContext('2d');
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(inverse, 0, 0);
      ctx.restore();
      ctx.drawImage(floating, b.x + dx, b.y + dy);
      e.selection.translate(dx, dy);
      e.commit('Przesunięcie zaznaczenia');
    } else {
      const copy = cloneCanvas(layer.canvas);
      const ctx = layer.canvas.getContext('2d');
      ctx.clearRect(0, 0, e.width, e.height);
      ctx.drawImage(copy, dx, dy);
      e.commit('Przesunięcie warstwy');
    }
    e.invalidate();
  }

  /* ---------- Crop tool ---------- */

  _cropDown(p) {
    this.active = true;
    this.state = { kind: 'crop', start: { x: p.x, y: p.y }, rect: { x: p.x, y: p.y, width: 0, height: 0 } };
    this._renderCropOverlay();
  }

  _cropMove(p) {
    const a = this.state.start;
    this.state.rect = {
      x: clamp(Math.min(a.x, p.x), 0, this.engine.width),
      y: clamp(Math.min(a.y, p.y), 0, this.engine.height),
      width: clamp(Math.abs(p.x - a.x), 1, this.engine.width),
      height: clamp(Math.abs(p.y - a.y), 1, this.engine.height),
    };
    this._renderCropOverlay();
  }

  _cropUp(p) {
    if (p) this._cropMove(p);
    this._renderCropOverlay();
    this.active = false;
    this.callbacks.onCropReady?.(this.state.rect);
  }

  _renderCropOverlay() {
    const r = this.state.rect;
    const ctx = this.engine.overlayCtx;
    const e = this.engine;
    ctx.clearRect(0, 0, e.width, e.height);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, e.width, r.y);
    ctx.fillRect(0, r.y + r.height, e.width, e.height - r.y - r.height);
    ctx.fillRect(0, r.y, r.x, r.height);
    ctx.fillRect(r.x + r.width, r.y, e.width - r.x - r.width, r.height);
    ctx.strokeStyle = '#ffc93d';
    ctx.lineWidth = 1.5 / e.zoom;
    ctx.strokeRect(r.x, r.y, r.width, r.height);
    // rule of thirds
    ctx.strokeStyle = 'rgba(255,201,61,.5)';
    ctx.lineWidth = 1 / e.zoom;
    ctx.beginPath();
    for (let i = 1; i < 3; i++) {
      const x = r.x + (r.width * i) / 3, y = r.y + (r.height * i) / 3;
      ctx.moveTo(x, r.y); ctx.lineTo(x, r.y + r.height);
      ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.width, y);
    }
    ctx.stroke();
    ctx.restore();
    e.invalidate();
  }

  confirmCrop() {
    if (this.state?.kind === 'crop' && this.state.rect.width > 1 && this.state.rect.height > 1) {
      const r = this.state.rect;
      this.engine.crop(r.x, r.y, r.width, r.height);
      this.callbacks.toast?.(`Przycięto do ${Math.round(r.width)} × ${Math.round(r.height)} px`);
    }
    this.cancel();
    this.callbacks.onCropReady?.(null);
  }
}
