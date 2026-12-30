/* Selection mask supporting rectangles, ellipses, lasso, boolean modes, translation and marching ants. */
import { clamp, cloneCanvas, createCanvas } from './utils.js';

export class SelectionSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.mask = createCanvas(width, height);
    this.maskCtx = this.mask.getContext('2d', { willReadFrequently: true });
    this.edge = createCanvas(width, height);
    this.scratch = createCanvas(width, height);
    this.patternTile = null;
    this._bounds = null;
    this._boundsComputed = false;
    this.onChange = null;
  }

  emit() {
    this._bounds = null;
    this._boundsComputed = false;
    if (this.onChange) this.onChange();
  }

  get bounds() {
    if (!this._boundsComputed) this.computeBounds();
    return this._bounds;
  }

  get hasSelection() {
    return Boolean(this.bounds);
  }

  computeBounds() {
    const { data } = this.maskCtx.getImageData(0, 0, this.width, this.height);
    let minX = this.width, minY = this.height, maxX = -1, maxY = -1;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (data[(y * this.width + x) * 4 + 3] > 0) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    this._bounds = maxX >= 0 ? { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 } : null;
    this._boundsComputed = true;
    return this._bounds;
  }

  clear() {
    this.maskCtx.clearRect(0, 0, this.width, this.height);
    this.emit();
  }

  selectAll() {
    this.maskCtx.clearRect(0, 0, this.width, this.height);
    this.maskCtx.fillStyle = '#fff';
    this.maskCtx.fillRect(0, 0, this.width, this.height);
    this._bounds = { x: 0, y: 0, width: this.width, height: this.height };
    this.emit();
  }

  invert() {
    const img = this.maskCtx.getImageData(0, 0, this.width, this.height);
    const d = img.data;
    for (let i = 3; i < d.length; i += 4) d[i] = 255 - d[i];
    this.maskCtx.putImageData(img, 0, 0);
    this.emit();
  }

  contains(x, y) {
    const px = Math.floor(x), py = Math.floor(y);
    if (px < 0 || py < 0 || px >= this.width || py >= this.height) return false;
    if (!this.hasSelection) return true;
    return this.maskCtx.getImageData(px, py, 1, 1).data[3] > 0;
  }

  /** Draw a shape into a temporary mask, then combine using mode. */
  applyShape(drawFn, mode = 'replace') {
    if (mode === 'replace') {
      this.maskCtx.globalCompositeOperation = 'source-over';
      this.maskCtx.clearRect(0, 0, this.width, this.height);
      this.maskCtx.fillStyle = '#fff';
      drawFn(this.maskCtx);
      this.emit();
      return;
    }
    const temp = createCanvas(this.width, this.height);
    const tctx = temp.getContext('2d');
    tctx.fillStyle = '#fff';
    drawFn(tctx);
    this.maskCtx.save();
    if (mode === 'add') this.maskCtx.globalCompositeOperation = 'source-over';
    else if (mode === 'subtract') this.maskCtx.globalCompositeOperation = 'destination-out';
    else if (mode === 'intersect') this.maskCtx.globalCompositeOperation = 'destination-in';
    this.maskCtx.drawImage(temp, 0, 0);
    this.maskCtx.restore();
    this.emit();
  }

  rect(x, y, w, h, mode = 'replace') {
    const rx = Math.min(x, x + w), ry = Math.min(y, y + h);
    const rw = Math.abs(w), rh = Math.abs(h);
    this.applyShape((ctx) => ctx.fillRect(rx, ry, rw, rh), mode);
  }

  ellipse(cx, cy, rx, ry, mode = 'replace') {
    this.applyShape((ctx) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(0.5, Math.abs(rx)), Math.max(0.5, Math.abs(ry)), 0, 0, Math.PI * 2);
      ctx.fill();
    }, mode);
  }

  lasso(points, mode = 'replace') {
    if (points.length < 3) return;
    this.applyShape((ctx) => {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.closePath();
      ctx.fill();
    }, mode);
  }

  translate(dx, dy) {
    if (!this.hasSelection) return;
    const next = createCanvas(this.width, this.height);
    const ctx = next.getContext('2d');
    ctx.drawImage(this.mask, Math.round(dx), Math.round(dy));
    this.maskCtx.clearRect(0, 0, this.width, this.height);
    this.maskCtx.drawImage(next, 0, 0);
    this.emit();
  }

  /** Clip a temporary canvas so only selected pixels remain (for drawing/filtering). */
  clipCanvas(canvas) {
    if (!this.hasSelection) return canvas;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(this.mask, 0, 0);
    ctx.restore();
    return canvas;
  }

  /** Extract selected pixels from a source canvas into a new canvas. */
  extract(source, bounds = this.bounds) {
    const out = createCanvas(this.width, this.height);
    const ctx = out.getContext('2d');
    ctx.drawImage(source, 0, 0);
    if (this.hasSelection) this.clipCanvas(out);
    if (!bounds) return out;
    const cropped = createCanvas(bounds.width, bounds.height);
    cropped.getContext('2d').drawImage(out, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, bounds.width, bounds.height);
    return cropped;
  }

  capture() {
    return cloneCanvas(this.mask);
  }

  restore(maskCanvas) {
    this.maskCtx.clearRect(0, 0, this.width, this.height);
    this.maskCtx.drawImage(maskCanvas, 0, 0);
    this.emit();
  }

  resize(width, height, offsetX = 0, offsetY = 0) {
    const next = createCanvas(width, height);
    next.getContext('2d').drawImage(this.mask, offsetX, offsetY);
    this.width = width;
    this.height = height;
    this.mask = next;
    this.maskCtx = next.getContext('2d', { willReadFrequently: true });
    this.edge = createCanvas(width, height);
    this.scratch = createCanvas(width, height);
    this.emit();
  }

  rebuildEdges() {
    const { data } = this.maskCtx.getImageData(0, 0, this.width, this.height);
    const out = this.edge.getContext('2d');
    out.clearRect(0, 0, this.width, this.height);
    const img = out.createImageData(this.width, this.height);
    const dst = img.data;
    const W = this.width, H = this.height;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const a = data[i * 4 + 3];
        const left = x > 0 ? data[(i - 1) * 4 + 3] : 0;
        const right = x < W - 1 ? data[(i + 1) * 4 + 3] : 0;
        const up = y > 0 ? data[(i - W) * 4 + 3] : 0;
        const down = y < H - 1 ? data[(i + W) * 4 + 3] : 0;
        if ((a > 0 && (left === 0 || right === 0 || up === 0 || down === 0)) ||
            (a === 0 && (left > 0 || right > 0 || up > 0 || down > 0))) {
          dst[i * 4] = 255; dst[i * 4 + 1] = 255; dst[i * 4 + 2] = 255; dst[i * 4 + 3] = 255;
        }
      }
    }
    out.putImageData(img, 0, 0);
  }

  /** Draw animated dashed outline in document coordinates. */
  drawOverlay(ctx, phase = 0) {
    if (!this.hasSelection) return;
    this.rebuildEdges();
    const s = this.scratch.getContext('2d');
    s.clearRect(0, 0, this.width, this.height);
    if (!this.patternTile) {
      this.patternTile = createCanvas(8, 8);
      const t = this.patternTile.getContext('2d');
      t.fillStyle = '#000';
      t.fillRect(0, 0, 8, 8);
      t.fillStyle = '#fff';
      t.fillRect(0, 0, 4, 4);
      t.fillRect(4, 4, 4, 4);
    }
    const pattern = s.createPattern(this.patternTile, 'repeat');
    if (pattern && pattern.setTransform) {
      const m = new DOMMatrix();
      m.translateSelf(phase % 8, 0);
      pattern.setTransform(m);
    }
    s.fillStyle = pattern || '#fff';
    s.fillRect(0, 0, this.width, this.height);
    s.save();
    s.globalCompositeOperation = 'destination-in';
    s.drawImage(this.edge, 0, 0);
    s.restore();
    ctx.save();
    ctx.drawImage(this.scratch, 0, 0);
    ctx.restore();
  }
}
