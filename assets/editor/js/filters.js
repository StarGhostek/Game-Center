/* Image processing filters and local brush effects (GIMP-style). */
import { clamp, createCanvas } from './utils.js';

export const FILTER_DEFS = {
  gaussianBlur: { label: 'Rozmycie Gaussa', range: [-100, 100], default: 35 },
  motionBlur: { label: 'Rozmycie ruchu', range: [0, 100], default: 30, extra: [{ key: 'angle', label: 'Kąt (°)', min: 0, max: 360, default: 0 }] },
  sharpen: { label: 'Wyostrzenie', range: [0, 200], default: 60 },
  grayscale: { label: 'Czarno-biały', range: [0, 100], default: 100 },
  sepia: { label: 'Sepia', range: [0, 100], default: 80 },
  invert: { label: 'Negatyw', range: [0, 100], default: 100 },
  pixelate: { label: 'Pikselizacja', range: [0, 100], default: 40 },
  noise: { label: 'Szum', range: [0, 100], default: 25 },
  brightness: { label: 'Jasność', range: [-100, 100], default: 20 },
  contrast: { label: 'Kontrast', range: [-100, 100], default: 25 },
  saturation: { label: 'Nasycenie', range: [-100, 100], default: 30 },
  hue: { label: 'Odcień', range: [-180, 180], default: 30 },
  opacity: { label: 'Przezroczystość', range: [0, 100], default: 70 },
};

function blendPixel(dst, i, r, g, b, a, amount) {
  dst[i] = clamp(dst[i] + (r - dst[i]) * amount, 0, 255);
  dst[i + 1] = clamp(dst[i + 1] + (g - dst[i + 1]) * amount, 0, 255);
  dst[i + 2] = clamp(dst[i + 2] + (b - dst[i + 2]) * amount, 0, 255);
  if (a !== undefined) dst[i + 3] = clamp(dst[i + 3] * a, 0, 255);
}

/** Separable box blur repeated 3 times approximates a Gaussian. */
function boxBlur(data, w, h, radius) {
  if (radius < 1) return data;
  const r = Math.min(30, Math.round(radius));
  let src = new Uint8ClampedArray(data);
  let dst = new Uint8ClampedArray(data.length);
  for (let pass = 0; pass < 3; pass++) {
    // horizontal
    for (let y = 0; y < h; y++) {
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        const row = y * w;
        for (let x = -r; x <= r; x++) sum += src[(row + clamp(x, 0, w - 1)) * 4 + c];
        const count = 2 * r + 1;
        for (let x = 0; x < w; x++) {
          dst[(row + x) * 4 + c] = sum / count;
          sum += src[(row + clamp(x + r + 1, 0, w - 1)) * 4 + c] - src[(row + clamp(x - r, 0, w - 1)) * 4 + c];
        }
      }
    }
    [src, dst] = [dst, src];
    // vertical
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        for (let y = -r; y <= r; y++) sum += src[(clamp(y, 0, h - 1) * w + x) * 4 + c];
        const count = 2 * r + 1;
        for (let y = 0; y < h; y++) {
          dst[(y * w + x) * 4 + c] = sum / count;
          sum += src[(clamp(y + r + 1, 0, h - 1) * w + x) * 4 + c] - src[(clamp(y - r, 0, h - 1) * w + x) * 4 + c];
        }
      }
    }
    [src, dst] = [dst, src];
  }
  return src;
}

/** Pure pixel-data filter; returns a new Uint8ClampedArray. */
export function filterImageData(imgData, name, options = {}) {
  const w = imgData.width, h = imgData.height;
  const src = imgData.data;
  const out = new Uint8ClampedArray(src);
  const intensity = options.intensity ?? FILTER_DEFS[name]?.default ?? 100;
  const t = clamp(intensity, -180, 200);

  switch (name) {
    case 'gaussianBlur': {
      const radius = Math.max(0, Math.round(Math.abs(t) / 5));
      const blurred = boxBlur(src, w, h, radius);
      out.set(blurred);
      break;
    }
    case 'motionBlur': {
      const angle = ((options.angle ?? 0) * Math.PI) / 180;
      const length = Math.max(1, Math.round(Math.abs(t) / 2.5));
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const copy = new Uint8ClampedArray(src);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let r = 0, g = 0, b = 0, a = 0;
          for (let k = -length; k <= length; k++) {
            const sx = clamp(Math.round(x + dx * k), 0, w - 1);
            const sy = clamp(Math.round(y + dy * k), 0, h - 1);
            const i = (sy * w + sx) * 4;
            r += copy[i]; g += copy[i + 1]; b += copy[i + 2]; a += copy[i + 3];
          }
          const n = 2 * length + 1, i = (y * w + x) * 4;
          out[i] = r / n; out[i + 1] = g / n; out[i + 2] = b / n; out[i + 3] = a / n;
        }
      }
      break;
    }
    case 'sharpen': {
      const amount = clamp(t / 100, 0, 2);
      const blurred = boxBlur(src, w, h, 1);
      const copy = new Uint8ClampedArray(src);
      for (let i = 0; i < out.length; i += 4) {
        for (let c = 0; c < 3; c++) out[i + c] = copy[i + c] + (copy[i + c] - blurred[i + c]) * amount;
        out[i + 3] = copy[i + 3];
      }
      break;
    }
    case 'grayscale': {
      const amount = clamp(t / 100, 0, 1);
      for (let i = 0; i < out.length; i += 4) {
        const l = 0.2126 * src[i] + 0.7152 * src[i + 1] + 0.0722 * src[i + 2];
        blendPixel(out, i, l, l, l, undefined, amount);
      }
      break;
    }
    case 'sepia': {
      const amount = clamp(t / 100, 0, 1);
      for (let i = 0; i < out.length; i += 4) {
        const r = src[i], g = src[i + 1], b = src[i + 2];
        blendPixel(out, i,
          clamp(r * 0.393 + g * 0.769 + b * 0.189, 0, 255),
          clamp(r * 0.349 + g * 0.686 + b * 0.168, 0, 255),
          clamp(r * 0.272 + g * 0.534 + b * 0.131, 0, 255),
          undefined, amount);
      }
      break;
    }
    case 'invert': {
      const amount = clamp(t / 100, 0, 1);
      for (let i = 0; i < out.length; i += 4) {
        blendPixel(out, i, 255 - src[i], 255 - src[i + 1], 255 - src[i + 2], undefined, amount);
      }
      break;
    }
    case 'pixelate': {
      const block = Math.max(2, Math.round(1 + (Math.abs(t) / 100) * 40));
      for (let by = 0; by < h; by += block) {
        for (let bx = 0; bx < w; bx += block) {
          let r = 0, g = 0, b = 0, a = 0, n = 0;
          for (let y = by; y < Math.min(by + block, h); y++) {
            for (let x = bx; x < Math.min(bx + block, w); x++) {
              const i = (y * w + x) * 4;
              r += src[i]; g += src[i + 1]; b += src[i + 2]; a += src[i + 3]; n++;
            }
          }
          r /= n; g /= n; b /= n; a /= n;
          for (let y = by; y < Math.min(by + block, h); y++) {
            for (let x = bx; x < Math.min(bx + block, w); x++) {
              const i = (y * w + x) * 4;
              out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = a;
            }
          }
        }
      }
      break;
    }
    case 'noise': {
      const amp = (Math.abs(t) / 100) * 90;
      for (let i = 0; i < out.length; i += 4) {
        if (src[i + 3] === 0) continue;
        const n = (Math.random() - 0.5) * 2 * amp;
        out[i] = src[i] + n; out[i + 1] = src[i + 1] + n; out[i + 2] = src[i + 2] + n;
      }
      break;
    }
    case 'brightness': {
      const add = t * 1.5;
      for (let i = 0; i < out.length; i += 4) {
        out[i] = src[i] + add; out[i + 1] = src[i + 1] + add; out[i + 2] = src[i + 2] + add;
      }
      break;
    }
    case 'contrast': {
      const factor = (259 * (t * 2.55 + 255)) / (255 * (259 - t * 2.55));
      for (let i = 0; i < out.length; i += 4) {
        out[i] = factor * (src[i] - 128) + 128;
        out[i + 1] = factor * (src[i + 1] - 128) + 128;
        out[i + 2] = factor * (src[i + 2] - 128) + 128;
      }
      break;
    }
    case 'saturation': {
      const factor = 1 + t / 100;
      for (let i = 0; i < out.length; i += 4) {
        const l = 0.2126 * src[i] + 0.7152 * src[i + 1] + 0.0722 * src[i + 2];
        out[i] = l + (src[i] - l) * factor;
        out[i + 1] = l + (src[i + 1] - l) * factor;
        out[i + 2] = l + (src[i + 2] - l) * factor;
      }
      break;
    }
    case 'hue': {
      const shift = t / 360;
      for (let i = 0; i < out.length; i += 4) {
        const [r, g, b] = hueRotate(src[i], src[i + 1], src[i + 2], shift);
        out[i] = r; out[i + 1] = g; out[i + 2] = b;
      }
      break;
    }
    case 'opacity': {
      const alpha = clamp(t / 100, 0, 1);
      for (let i = 3; i < out.length; i += 4) out[i] = src[i] * alpha;
      break;
    }
    default:
      break;
  }
  return out;
}

function hueRotate(r, g, b, shift) {
  const c = Math.cos(shift * 2 * Math.PI), s = Math.sin(shift * 2 * Math.PI);
  const m = [
    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072,
  ];
  return [
    r * m[0] + g * m[1] + b * m[2],
    r * m[3] + g * m[4] + b * m[5],
    r * m[6] + g * m[7] + b * m[8],
  ];
}

/** Apply filter to a canvas, optionally restricted by a selection mask. */
export function applyFilter(canvas, name, options = {}, selectionMask = null) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = canvas.width, h = canvas.height;
  const original = ctx.getImageData(0, 0, w, h);
  const filtered = ctx.createImageData(w, h);
  filtered.data.set(filterImageData(original, name, options));
  if (!selectionMask) {
    ctx.putImageData(filtered, 0, 0);
    return canvas;
  }
  const maskData = selectionMask.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const src = original.data, dst = filtered.data;
  for (let i = 0; i < dst.length; i += 4) {
    const a = maskData[i + 3] / 255;
    if (a <= 0) {
      dst[i] = src[i]; dst[i + 1] = src[i + 1]; dst[i + 2] = src[i + 2]; dst[i + 3] = src[i + 3];
    } else if (a < 1) {
      dst[i] = src[i] + (dst[i] - src[i]) * a;
      dst[i + 1] = src[i + 1] + (dst[i + 1] - src[i + 1]) * a;
      dst[i + 2] = src[i + 2] + (dst[i + 2] - src[i + 2]) * a;
      dst[i + 3] = src[i + 3] + (dst[i + 3] - src[i + 3]) * a;
    }
  }
  ctx.putImageData(filtered, 0, 0);
  return canvas;
}

/**
 * Localized brush effect for Blur / Sharpen / Dodge / Burn tools.
 * `source` is an ImageData snapshot from stroke start; `working` is mutable current ImageData.
 */
export function applyLocalEffect(working, source, x, y, radius, mode, strength = 0.35, maskData = null) {
  const w = working.width, h = working.height;
  const dst = working.data, src = source.data;
  const r = Math.max(2, Math.round(radius / 2));
  const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(w - 1, Math.ceil(x + r));
  const y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(h - 1, Math.ceil(y + r));
  const centerR = Math.max(1, radius / 2);
  const blendMode = ['lighten', 'darken'].includes(mode);

  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      const dist = Math.hypot(px - x, py - y);
      if (dist > centerR) continue;
      const i = (py * w + px) * 4;
      if (maskData && maskData[i + 3] === 0) continue;
      const weight = (1 - dist / centerR) ** 2 * strength * (maskData ? maskData[i + 3] / 255 : 1);
      if (weight <= 0) continue;
      let tr = src[i], tg = src[i + 1], tb = src[i + 2];
      if (!blendMode) {
        // 3x3 average from source snapshot
        let ar = 0, ag = 0, ab = 0, n = 0;
        for (let oy = -1; oy <= 1; oy++) {
          const sy = clamp(py + oy, 0, h - 1);
          for (let ox = -1; ox <= 1; ox++) {
            const sx = clamp(px + ox, 0, w - 1);
            const si = (sy * w + sx) * 4;
            ar += src[si]; ag += src[si + 1]; ab += src[si + 2]; n++;
          }
        }
        ar /= n; ag /= n; ab /= n;
        if (mode === 'sharpen') {
          tr = src[i] + (src[i] - ar) * 1.6;
          tg = src[i + 1] + (src[i + 1] - ag) * 1.6;
          tb = src[i + 2] + (src[i + 2] - ab) * 1.6;
        } else {
          tr = ar; tg = ag; tb = ab;
        }
      } else if (mode === 'lighten') {
        tr = src[i] + (255 - src[i]) * 0.6;
        tg = src[i + 1] + (255 - src[i + 1]) * 0.6;
        tb = src[i + 2] + (255 - src[i + 2]) * 0.6;
      } else if (mode === 'darken') {
        tr = src[i] * 0.35;
        tg = src[i + 1] * 0.35;
        tb = src[i + 2] * 0.35;
      }
      dst[i] = dst[i] + (tr - dst[i]) * weight;
      dst[i + 1] = dst[i + 1] + (tg - dst[i + 1]) * weight;
      dst[i + 2] = dst[i + 2] + (tb - dst[i + 2]) * weight;
    }
  }
}

export function createFilteredCanvas(source, name, options, selectionMask = null) {
  const out = createCanvas(source.width, source.height);
  out.getContext('2d').drawImage(source, 0, 0);
  return applyFilter(out, name, options, selectionMask);
}
