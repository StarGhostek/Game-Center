/* jsdom + headless canvas environment for EditorUI integration tests. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { createCanvas, Image } from '@napi-rs/canvas';
import { setCanvasFactory } from '../../assets/editor/js/utils.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export async function installDomEnv() {
  const html = fs.readFileSync(path.join(ROOT, 'editor.html'), 'utf8');
  const dom = new JSDOM(html, { url: 'https://example.test/editor.html', pretendToBeVisual: true, runScripts: 'outside-only' });
  const { window } = dom;

  setCanvasFactory((w, h) => createCanvas(w, h));

  // Bridge jsdom <canvas> elements to @napi-rs/canvas
  const backing = new WeakMap();
  const getBacking = (el) => {
    let c = backing.get(el);
    if (!c || c.width !== el.width || c.height !== el.height) {
      c = createCanvas(Math.max(1, el.width || 300), Math.max(1, el.height || 150));
      backing.set(el, c);
    }
    return c;
  };
  window.HTMLCanvasElement.prototype.getContext = function (type, opts) {
    return getBacking(this).getContext(type, opts);
  };
  window.HTMLCanvasElement.prototype.toDataURL = function (...args) {
    return getBacking(this).toDataURL(...args);
  };

  // Deterministic non-zero geometry for layout-dependent code
  window.Element.prototype.setPointerCapture = function () {};
  window.Element.prototype.releasePointerCapture = function () {};
  window.Element.prototype.getBoundingClientRect = function () {
    if (this.id === 'viewCanvas' || this.id === 'viewport') {
      return { left: 68, top: 98, right: 1068, bottom: 798, width: 1000, height: 700, x: 68, y: 98 };
    }
    if (this.id === 'rulerH') return { left: 18, top: 0, right: 1068, bottom: 18, width: 1000, height: 18, x: 18, y: 0 };
    if (this.id === 'rulerV') return { left: 0, top: 18, right: 18, bottom: 798, width: 18, height: 700, x: 0, y: 18 };
    if (this.id === 'wheelCanvas') return { left: 0, top: 0, right: 128, bottom: 128, width: 128, height: 128, x: 0, y: 0 };
    if (this.id === 'svCanvas') return { left: 0, top: 0, right: 128, bottom: 76, width: 128, height: 76, x: 0, y: 0 };
    return { left: 0, top: 0, right: 100, bottom: 30, width: 100, height: 30, x: 0, y: 0 };
  };
  Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', { get: () => 1000, configurable: true });
  Object.defineProperty(window.HTMLElement.prototype, 'clientHeight', { get: () => 700, configurable: true });

  window.requestAnimationFrame = () => 1;
  window.cancelAnimationFrame = () => {};
  window.devicePixelRatio = 1;
  window.URL.createObjectURL = () => 'blob:test';
  window.URL.revokeObjectURL = () => {};

  // Expose globals used by modules that reference bare `window`, `document`, `Image`, etc.
  for (const key of ['window', 'document', 'Image', 'HTMLElement', 'HTMLCanvasElement', 'Node', 'Event',
    'KeyboardEvent', 'MouseEvent', 'PointerEvent', 'DOMMatrix', 'localStorage', 'requestAnimationFrame',
    'cancelAnimationFrame', 'devicePixelRatio', 'Blob', 'File']) {
    if (window[key] !== undefined) globalThis[key] = window[key];
  }
  globalThis.Image = Image;
  globalThis.requestAnimationFrame = window.requestAnimationFrame;
  globalThis.cancelAnimationFrame = window.cancelAnimationFrame;
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.localStorage = window.localStorage;
  return dom;
}
