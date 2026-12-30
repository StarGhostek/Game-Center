/* Headless canvas + DOM harness for editor integration tests. */
import { createCanvas, Image } from '@napi-rs/canvas';
import { setCanvasFactory } from '../../assets/editor/js/utils.js';

export function installCanvasEnv() {
  setCanvasFactory((w, h) => createCanvas(w, h));
  globalThis.Image = Image;
  globalThis.createCanvas = createCanvas;

  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };

  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  globalThis.window = {
    devicePixelRatio: 1,
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
  };
  globalThis.document = {
    createElement: (tag) => (tag === 'canvas' ? createCanvas(1, 1) : { style: {}, appendChild() {}, remove() {}, click() {} }),
    body: { appendChild() {} },
    addEventListener() {},
    getElementById: () => null,
    querySelectorAll: () => [],
    documentElement: { style: {} },
  };
  globalThis.Blob = globalThis.Blob || class Blob { constructor(parts, opts = {}) { this.parts = parts; this.type = opts.type; } };
  globalThis.URL = globalThis.URL || {};
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => {};
}

export function makeFakeElement(canvas = null) {
  const c = canvas || createCanvas(1024, 768);
  return {
    canvas: c,
    dataset: {},
    width: c.width,
    height: c.height,
    getContext: (...args) => c.getContext(...args),
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 1024, bottom: 768, width: 1024, height: 768 }),
    addEventListener() {},
    setPointerCapture() {},
    releasePointerCapture() {},
    style: {},
  };
}

export async function makeEngineAsync() {
  installCanvasEnv();
  const { CanvasEngine } = await import('../../assets/editor/js/engine.js');
  const display = makeFakeElement();
  const rulerH = makeFakeElement(createCanvas(1024, 18));
  const rulerV = makeFakeElement(createCanvas(18, 768));
  const engine = new CanvasEngine({ display, rulerH, rulerV });
  engine.newDocument(64, 64, { background: 'transparent' });
  return engine;
}

export function pointer(x, y, extra = {}) {
  return {
    x, y, pressure: 1, pointerType: 'mouse', button: 0, buttons: 1,
    shiftKey: false, altKey: false, ctrlKey: false, raw: {},
    ...extra,
  };
}

export function alphaAt(canvas, x, y) {
  return canvas.getContext('2d').getImageData(Math.round(x), Math.round(y), 1, 1).data[3];
}

export function pixelAt(canvas, x, y) {
  return Array.from(canvas.getContext('2d').getImageData(Math.round(x), Math.round(y), 1, 1).data);
}
