/* Krita-inspired brush engine: presets, tip shapes, dab caching, spacing, pressure & stabilization. */
import { clamp, createCanvas, rgbaString } from './utils.js';

export const BRUSH_PRESETS = {
  basic: {
    label: 'Basic Brush', size: 22, opacity: 1, hardness: 0.85, flow: 1,
    spacing: 0.12, shape: 'round', stabilization: 0, scatter: 0, pressureSize: true,
  },
  soft: {
    label: 'Soft Brush', size: 48, opacity: 0.65, hardness: 0, flow: 0.65,
    spacing: 0.1, shape: 'round', stabilization: 0, scatter: 0, pressureSize: true,
  },
  hard: {
    label: 'Hard Brush', size: 20, opacity: 1, hardness: 1, flow: 1,
    spacing: 0.1, shape: 'round', stabilization: 0, scatter: 0, pressureSize: false,
  },
  pencil: {
    label: 'Pencil', size: 4, opacity: 0.9, hardness: 0.95, flow: 1,
    spacing: 0.14, shape: 'round', stabilization: 15, scatter: 0, pressureSize: true,
  },
  ink: {
    label: 'Ink Pen', size: 8, opacity: 1, hardness: 1, flow: 1,
    spacing: 0.06, shape: 'round', stabilization: 35, scatter: 0, pressureSize: true,
  },
  pixel: {
    label: 'Pixel Brush', size: 8, opacity: 1, hardness: 1, flow: 1,
    spacing: 1, shape: 'square', stabilization: 0, scatter: 0, pressureSize: false, pixel: true,
  },
  airbrush: {
    label: 'Airbrush', size: 64, opacity: 0.45, hardness: 0, flow: 0.12,
    spacing: 0.05, shape: 'round', stabilization: 0, scatter: 0.35, pressureSize: true,
  },
  sketch: {
    label: 'Sketch Brush', size: 11, opacity: 0.55, hardness: 0.45, flow: 0.7,
    spacing: 0.22, shape: 'round', stabilization: 10, scatter: 0.28, pressureSize: true,
  },
};

export const TIP_SHAPES = ['round', 'square', 'diamond', 'triangle', 'star'];

export function makeDabCanvas(size, hardness, shape, color, pixel = false) {
  const s = Math.max(1, Math.round(size));
  const radius = s / 2;
  const canvas = createCanvas(s, s);
  const ctx = canvas.getContext('2d');
  const hard = clamp(hardness, 0, 1);
  const rgb = { r: color?.r ?? 0, g: color?.g ?? 0, b: color?.b ?? 0 };

  if (pixel || (shape === 'square' && hard >= 1)) {
    ctx.fillStyle = rgbaString(rgb, 1);
    ctx.fillRect(0, 0, s, s);
    return canvas;
  }

  ctx.save();
  if (hard >= 0.999 && shape !== 'round') {
    ctx.fillStyle = rgbaString(rgb, 1);
    drawTipPath(ctx, shape, radius, radius, radius - 0.5);
    ctx.fill();
    ctx.restore();
    return canvas;
  }

  if (shape === 'round') {
    if (hard >= 0.999) {
      ctx.fillStyle = rgbaString(rgb, 1);
      ctx.beginPath();
      ctx.arc(radius, radius, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const grad = ctx.createRadialGradient(radius, radius, radius * hard, radius, radius, radius);
      grad.addColorStop(0, rgbaString(rgb, 1));
      grad.addColorStop(1, rgbaString(rgb, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(radius, radius, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hard > 0.01) {
    // Soft non-round tips: draw solid core then slight feathered edge via clipped radial alpha.
    ctx.fillStyle = rgbaString(rgb, 1);
    drawTipPath(ctx, shape, radius, radius, radius * hard);
    ctx.fill();
    const grad = ctx.createRadialGradient(radius, radius, radius * hard, radius, radius, radius);
    grad.addColorStop(0, rgbaString(rgb, 1));
    grad.addColorStop(1, rgbaString(rgb, 0));
    ctx.fillStyle = grad;
    drawTipPath(ctx, shape, radius, radius, radius);
    ctx.fill();
  } else {
    const grad = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
    grad.addColorStop(0, rgbaString(rgb, 1));
    grad.addColorStop(1, rgbaString(rgb, 0));
    ctx.fillStyle = grad;
    drawTipPath(ctx, shape, radius, radius, radius);
    ctx.fill();
  }
  ctx.restore();
  return canvas;
}

function drawTipPath(ctx, shape, cx, cy, r) {
  ctx.beginPath();
  if (shape === 'square') {
    ctx.rect(cx - r, cy - r, r * 2, r * 2);
  } else if (shape === 'diamond') {
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
  } else if (shape === 'triangle') {
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  } else if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  } else {
    ctx.arc(cx, cy, Math.max(0.5, r), 0, Math.PI * 2);
  }
}

export class BrushEngine {
  constructor() {
    this.cache = new Map();
    this.smoothed = null;
    this.spacingRemainder = 0;
  }

  clearCache() { this.cache.clear(); }

  /** Exponential smoothing; stabilization 0..100 (higher = more lag / smoother). */
  stabilizePoint(x, y, stabilization = 0) {
    const k = clamp(stabilization, 0, 100) / 100;
    if (k <= 0 || !this.smoothed) {
      this.smoothed = { x, y };
      return this.smoothed;
    }
    const alpha = 1 - k * 0.88;
    this.smoothed = {
      x: this.smoothed.x + (x - this.smoothed.x) * alpha,
      y: this.smoothed.y + (y - this.smoothed.y) * alpha,
    };
    return this.smoothed;
  }

  resetStroke() {
    this.smoothed = null;
    this.spacingRemainder = 0;
  }

  getDab(settings, color, sizeOverride = null) {
    const size = Math.max(1, Math.round(sizeOverride ?? settings.size));
    const hardness = clamp(settings.hardness ?? 1, 0, 1);
    const shape = settings.shape || 'round';
    const pixel = Boolean(settings.pixel);
    const key = `${size}|${hardness.toFixed(2)}|${shape}|${color.r},${color.g},${color.b}|${pixel}`;
    let dab = this.cache.get(key);
    if (!dab) {
      dab = makeDabCanvas(size, hardness, shape, color, pixel);
      if (this.cache.size > 80) {
        const first = this.cache.keys().next().value;
        this.cache.delete(first);
      }
      this.cache.set(key, dab);
    }
    return dab;
  }

  stamp(ctx, x, y, settings, color, pressure = 1) {
    const p = clamp(pressure, 0.05, 1);
    const sizeFactor = settings.pressureSize ? 0.3 + 0.7 * p : 1;
    const size = Math.max(1, (settings.size || 1) * sizeFactor);
    const flow = clamp(settings.flow ?? 1, 0.01, 1) * (settings.pressureFlow ? p : 1);
    const scatter = (settings.scatter || 0) * size;
    const jx = scatter ? (Math.random() - 0.5) * 2 * scatter : 0;
    const jy = scatter ? (Math.random() - 0.5) * 2 * scatter : 0;
    const dab = this.getDab(settings, color, settings.pixel ? size : size);
    const px = settings.pixel ? Math.round(x - size / 2) : x - dab.width / 2 + jx;
    const py = settings.pixel ? Math.round(y - size / 2) : y - dab.height / 2 + jy;

    ctx.save();
    ctx.globalAlpha = flow;
    ctx.drawImage(dab, px, py);
    ctx.restore();
  }

  /** Stamp evenly spaced dabs between two points. Returns number of dabs placed. */
  strokeSegment(ctx, from, to, settings, color, pressure = 1) {
    const dx = to.x - from.x, dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    const effectiveSize = Math.max(1, (settings.size || 1) * (settings.pressureSize ? 0.3 + 0.7 * clamp(pressure, 0.05, 1) : 1));
    const spacingPx = Math.max(1, effectiveSize * clamp(settings.spacing ?? 0.15, 0.01, 4));
    let placed = 0;
    if (length < 0.001) {
      this.stamp(ctx, to.x, to.y, settings, color, pressure);
      return 1;
    }
    const step = spacingPx - this.spacingRemainder;
    let travelled = Math.max(0, step);
    while (travelled <= length) {
      const t = travelled / length;
      this.stamp(ctx, from.x + dx * t, from.y + dy * t, settings, color, pressure);
      placed++;
      travelled += spacingPx;
    }
    this.spacingRemainder = (travelled - length) % spacingPx;
    return placed;
  }
}
