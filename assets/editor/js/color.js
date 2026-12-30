/* Color manager: wheel + SV square, RGB/HSV/HSL, HEX, alpha, foreground/background, history & favorites. */
import { clamp, hexToRgb, hslToRgb, hsvToRgb, rgbToHex, rgbToHsl, rgbToHsv } from './utils.js';

const STORAGE_KEY = 'stararena_editor_colors';

export class ColorManager {
  constructor(onChange = () => {}) {
    this.fg = { r: 0, g: 0, b: 0 };
    this.bg = { r: 255, g: 255, b: 255 };
    this.alpha = 1;
    this.activeSlot = 'fg';
    this.h = 0;
    this.s = 0;
    this.v = 0;
    this.onChange = onChange;
    this.wheelCanvas = null;
    this.svCanvas = null;
    this.recent = [];
    this.favorites = [];
    this._load();
    this._syncHsv();
  }

  _load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (Array.isArray(data.recent)) this.recent = data.recent.slice(0, 14);
      if (Array.isArray(data.favorites)) this.favorites = data.favorites.slice(0, 24);
      if (data.fg) this.fg = hexToRgb(data.fg);
      if (data.bg) this.bg = hexToRgb(data.bg);
    } catch { /* ignore */ }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        fg: this.hex, bg: rgbToHex(this.bg.r, this.bg.g, this.bg.b),
        recent: this.recent, favorites: this.favorites,
      }));
    } catch { /* ignore */ }
  }

  _syncHsv() {
    const hsv = rgbToHsv(this.fg.r, this.fg.g, this.fg.b);
    this.h = hsv.h; this.s = hsv.s; this.v = hsv.v;
  }

  get hex() { return rgbToHex(this.fg.r, this.fg.g, this.fg.b); }
  get bgHex() { return rgbToHex(this.bg.r, this.bg.g, this.bg.b); }

  attach({ wheel, sv }) {
    this.wheelCanvas = wheel;
    this.svCanvas = sv;
    this.renderWheel();
    this.renderSV();
  }

  emit(record = false) {
    if (record) this._recordRecent(this.hex);
    this._save();
    this.renderWheel();
    this.renderSV();
    this.onChange(this);
  }

  _recordRecent(hex) {
    this.recent = [hex, ...this.recent.filter((c) => c !== hex)].slice(0, 14);
  }

  setHex(hex, slot = this.activeSlot, record = true) {
    const rgb = hexToRgb(hex);
    if (slot === 'bg') this.bg = rgb;
    else this.fg = rgb;
    this._syncHsv();
    this.emit(record);
  }

  setRgb(r, g, b, record = false) {
    this.fg = { r: clamp(Math.round(r), 0, 255), g: clamp(Math.round(g), 0, 255), b: clamp(Math.round(b), 0, 255) };
    this._syncHsv();
    this.emit(record);
  }

  setHsv(h, s, v, record = false) {
    this.h = ((h % 360) + 360) % 360;
    this.s = clamp(s, 0, 100);
    this.v = clamp(v, 0, 100);
    this.fg = hsvToRgb(this.h, this.s, this.v);
    this.emit(record);
  }

  setHsl(h, s, l, record = false) {
    this.fg = hslToRgb(h, s, l);
    this._syncHsv();
    this.emit(record);
  }

  setAlpha(a) {
    this.alpha = clamp(a, 0, 1);
    this.emit(false);
  }

  setFromPicked(hex, slot = 'fg') {
    this.setHex(hex, slot, true);
    this.activeSlot = slot;
    this.emit(true);
  }

  swap() {
    [this.fg, this.bg] = [this.bg, this.fg];
    this._syncHsv();
    this.emit(false);
  }

  reset() {
    this.fg = { r: 0, g: 0, b: 0 };
    this.bg = { r: 255, g: 255, b: 255 };
    this.alpha = 1;
    this._syncHsv();
    this.emit(false);
  }

  addFavorite() {
    const hex = this.hex;
    this.favorites = [hex, ...this.favorites.filter((c) => c !== hex)].slice(0, 24);
    this.emit(false);
  }

  removeFavorite(hex) {
    this.favorites = this.favorites.filter((c) => c !== hex);
    this.emit(false);
  }

  /* ---------- Wheel / SV square rendering ---------- */

  renderWheel() {
    const canvas = this.wheelCanvas;
    if (!canvas) return;
    const size = canvas.width;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const d = img.data;
    const cx = size / 2, cy = size / 2, R = size / 2 - 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - cx, dy = y - cy;
        const radius = Math.hypot(dx, dy);
        const i = (y * size + x) * 4;
        if (radius > R) { d[i + 3] = 0; continue; }
        const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
        const sat = clamp((radius / R) * 100, 0, 100);
        const rgb = hsvToRgb(angle, sat, 100);
        d[i] = rgb.r; d[i + 1] = rgb.g; d[i + 2] = rgb.b; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    // current selection marker
    const a = (this.h * Math.PI) / 180;
    const r = (this.s / 100) * R;
    const mx = cx + Math.cos(a) * r, my = cy + Math.sin(a) * r;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(mx, my, 6.5, 0, Math.PI * 2); ctx.stroke();
  }

  renderSV() {
    const canvas = this.svCanvas;
    if (!canvas) return;
    const w = canvas.width, h = canvas.height;
    const ctx = canvas.getContext('2d');
    const pure = hsvToRgb(this.h, 100, 100);
    ctx.fillStyle = `rgb(${pure.r},${pure.g},${pure.b})`;
    ctx.fillRect(0, 0, w, h);
    const white = ctx.createLinearGradient(0, 0, w, 0);
    white.addColorStop(0, '#fff');
    white.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = white;
    ctx.fillRect(0, 0, w, h);
    const black = ctx.createLinearGradient(0, 0, 0, h);
    black.addColorStop(0, 'rgba(0,0,0,0)');
    black.addColorStop(1, '#000');
    ctx.fillStyle = black;
    ctx.fillRect(0, 0, w, h);
    const mx = (this.s / 100) * w, my = (1 - this.v / 100) * h;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(mx, my, 6.5, 0, Math.PI * 2); ctx.stroke();
  }

  pickWheel(clientX, clientY, record = false) {
    const r = this.wheelCanvas.getBoundingClientRect();
    const dx = clientX - r.left - r.width / 2;
    const dy = clientY - r.top - r.height / 2;
    const R = r.width / 2 - 2 * (r.width / this.wheelCanvas.width);
    const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    const sat = clamp((Math.hypot(dx, dy) / R) * 100, 0, 100);
    this.setHsv(angle, sat, Math.max(this.v, 30), record);
  }

  pickSV(clientX, clientY, record = false) {
    const r = this.svCanvas.getBoundingClientRect();
    const s = clamp(((clientX - r.left) / r.width) * 100, 0, 100);
    const v = clamp((1 - (clientY - r.top) / r.height) * 100, 0, 100);
    this.setHsv(this.h, s, v, record);
  }
}
