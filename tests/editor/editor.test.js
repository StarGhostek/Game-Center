import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { installCanvasEnv, makeEngineAsync, pointer, alphaAt, pixelAt } from './harness.js';
import { createCanvas } from '@napi-rs/canvas';

import { hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb } from '../../assets/editor/js/utils.js';
import { ColorManager } from '../../assets/editor/js/color.js';
import { BRUSH_PRESETS, BrushEngine, makeDabCanvas } from '../../assets/editor/js/brush.js';
import { LayerManager, makeLayerNode } from '../../assets/editor/js/layers.js';
import { SelectionSystem } from '../../assets/editor/js/selection.js';
import { HistoryManager } from '../../assets/editor/js/history.js';
import { FILTER_DEFS, applyFilter, filterImageData, applyLocalEffect } from '../../assets/editor/js/filters.js';
import { DrawingTools, TOOL_LABELS } from '../../assets/editor/js/tools.js';
import { ProjectManager, IO } from '../../assets/editor/js/io.js';

before(() => installCanvasEnv());

function setupTools() {
  return makeEngineAsync().then((engine) => {
    const color = new ColorManager();
    const tools = new DrawingTools(engine, color);
    return { engine, color, tools };
  });
}

/* ---------- 1. Color conversions & color manager ---------- */

test('color conversions round-trip across HEX, RGB, HSV and HSL', () => {
  for (const hex of ['#000000', '#ffffff', '#ff0000', '#00ff80', '#3366cc']) {
    const rgb = hexToRgb(hex);
    assert.equal(rgbToHex(rgb.r, rgb.g, rgb.b), hex);
    const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
    const fromHsv = hsvToRgb(hsv.h, hsv.s, hsv.v);
    assert.deepEqual(fromHsv, rgb);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const fromHsl = hslToRgb(hsl.h, hsl.s, hsl.l);
    assert.deepEqual(fromHsl, rgb);
  }
});

test('ColorManager handles RGB/HSV/HSL/HEX, alpha, swap, recent and favorites', () => {
  const color = new ColorManager();
  color.setHex('#ff8800', 'fg', true);
  assert.equal(color.hex, '#ff8800');
  assert.deepEqual(color.recent.slice(0, 1), ['#ff8800']);
  color.setRgb(10, 20, 30);
  assert.equal(color.hex, '#0a141e');
  color.setHsv(120, 100, 100);
  assert.equal(color.hex, '#00ff00');
  color.setHsl(240, 100, 50);
  assert.equal(color.hex, '#0000ff');
  color.setAlpha(0.4);
  assert.equal(color.alpha, 0.4);
  color.addFavorite();
  assert.ok(color.favorites.includes('#0000ff'));
  color.swap();
  assert.equal(color.hex, '#ffffff');
  assert.equal(color.bgHex, '#0000ff');
  color.setFromPicked('#123456', 'bg');
  assert.equal(color.bgHex, '#123456');
  color.reset();
  assert.equal(color.hex, '#000000');
  assert.equal(color.bgHex, '#ffffff');
});

/* ---------- 2. Brush engine ---------- */

test('brush presets cover all required presets and produce correct tip dabs', () => {
  for (const name of ['basic', 'soft', 'hard', 'pencil', 'ink', 'pixel', 'airbrush', 'sketch']) {
    assert.ok(BRUSH_PRESETS[name], `missing preset ${name}`);
  }
  const hard = makeDabCanvas(20, 1, 'round', { r: 255, g: 0, b: 0 });
  const soft = makeDabCanvas(20, 0, 'round', { r: 255, g: 0, b: 0 });
  assert.equal(hard.width, 20);
  assert.ok(alphaAt(hard, 10, 10) > 250);
  assert.ok(alphaAt(soft, 10, 10) > 200);
  assert.ok(alphaAt(soft, 2, 10) < alphaAt(hard, 2, 10));
  const square = makeDabCanvas(10, 1, 'square', { r: 0, g: 0, b: 255 }, true);
  assert.equal(alphaAt(square, 0, 0), 255);
  for (const shape of ['diamond', 'triangle', 'star']) {
    const dab = makeDabCanvas(24, 1, shape, { r: 0, g: 255, b: 0 });
    assert.ok(alphaAt(dab, 12, 12) > 200);
  }
});

test('brush strokeSegment respects spacing and stabilization smooths points', () => {
  const brush = new BrushEngine();
  const c = createCanvas(100, 40);
  const ctx = c.getContext('2d');
  const settings = { size: 10, hardness: 1, shape: 'round', spacing: 0.5, flow: 1, pressureSize: false };
  const count = brush.strokeSegment(ctx, { x: 5, y: 20 }, { x: 85, y: 20 }, settings, { r: 255, g: 0, b: 0 }, 1);
  assert.ok(count >= 15, `expected evenly spaced dabs, got ${count}`);
  assert.ok(alphaAt(c, 45, 20) > 250);
  assert.equal(alphaAt(c, 45, 5), 0);

  const p1 = brush.stabilizePoint(10, 10, 80);
  const p2 = brush.stabilizePoint(90, 10, 80);
  assert.ok(p2.x > p1.x && p2.x < 90, 'stabilization should lag behind raw pointer');
});

/* ---------- 3. Layer manager ---------- */

test('LayerManager supports add, duplicate, rename, visibility, opacity, lock, reorder and groups', () => {
  const lm = new LayerManager(32, 32);
  const a = lm.nodes[0];
  a.canvas.getContext('2d').fillStyle = '#ff0000';
  a.canvas.getContext('2d').fillRect(0, 0, 32, 32);
  const b = lm.addLayer('Warstwa B');
  b.canvas.getContext('2d').fillStyle = '#0000ff';
  b.canvas.getContext('2d').fillRect(0, 0, 16, 16);
  assert.equal(lm.nodes.length, 2);
  const dup = lm.duplicate(b.id);
  assert.equal(lm.nodes.length, 3);
  assert.equal(dup.name, 'Warstwa B (kopia)');
  lm.setName(dup.id, 'Kopia');
  assert.equal(lm.get(dup.id).name, 'Kopia');
  lm.setVisible(dup.id, false);
  assert.equal(lm.get(dup.id).visible, false);
  lm.setOpacity(dup.id, 0.5);
  assert.equal(lm.get(dup.id).opacity, 0.5);
  lm.setLocked(dup.id, true);
  assert.equal(lm.get(dup.id).locked, true);
  lm.move(b.id, -1);
  assert.equal(lm.nodes[0].id, b.id);

  const group = lm.addGroup('Grupa', { aboveId: dup.id });
  lm.reorder(b.id, group.id, 'into');
  assert.equal(group.children.length, 1);
  assert.equal(lm.get(b.id).name, 'Warstwa B');

  const merged = lm.mergeDown(dup.id);
  assert.equal(merged, true);
  assert.equal(lm.allLayers().length, 2);
});

test('LayerManager serializes and restores independent layer pixels and group hierarchy', async () => {
  const lm = new LayerManager(24, 24);
  lm.nodes[0].canvas.getContext('2d').fillStyle = '#123456';
  lm.nodes[0].canvas.getContext('2d').fillRect(0, 0, 24, 24);
  const top = lm.addLayer('Top');
  top.canvas.getContext('2d').fillStyle = 'rgba(255,0,0,0.5)';
  top.canvas.getContext('2d').fillRect(0, 0, 12, 12);
  const group = lm.addGroup('Grupa');
  const child = lm.addLayer('Dziecko', { aboveId: group.id });
  child.canvas.getContext('2d').fillStyle = '#00ff00';
  child.canvas.getContext('2d').fillRect(0, 0, 6, 6);
  lm.reorder(child.id, group.id, 'into');
  const data = await lm.serialize();

  const lm2 = new LayerManager(1, 1);
  await lm2.deserialize(data);
  assert.equal(lm2.width, 24);
  assert.equal(lm2.nodes.length, 3);
  assert.equal(lm2.nodes[0].children.length, 1);
  assert.deepEqual(pixelAt(lm2.get(top.id).canvas, 2, 2), [255, 0, 0, 128]);
  assert.deepEqual(pixelAt(lm2.get(child.id).canvas, 2, 2), [0, 255, 0, 255]);
  assert.deepEqual(pixelAt(lm2.nodes[2].canvas, 20, 20), [0x12, 0x34, 0x56, 255]);
});

/* ---------- 4. Selection system ---------- */

test('SelectionSystem supports rect, ellipse, lasso, boolean modes, translate, clip and invert', () => {
  const sel = new SelectionSystem(40, 40);
  sel.rect(5, 5, 20, 20);
  assert.ok(sel.hasSelection);
  assert.deepEqual(sel.bounds, { x: 5, y: 5, width: 20, height: 20 });
  assert.equal(sel.contains(10, 10), true);
  assert.equal(sel.contains(1, 1), false);
  sel.rect(10, 10, 20, 20, 'add');
  assert.deepEqual(sel.bounds, { x: 5, y: 5, width: 25, height: 25 });
  sel.rect(10, 10, 5, 5, 'subtract');
  assert.equal(sel.contains(12, 12), false);
  sel.translate(3, 0);
  assert.deepEqual(sel.bounds, { x: 8, y: 5, width: 25, height: 25 });

  sel.clear();
  sel.ellipse(20, 20, 10, 10);
  assert.equal(sel.contains(20, 20), true);
  assert.equal(sel.contains(11, 11), false);
  sel.clear();
  sel.lasso([{ x: 2, y: 2 }, { x: 20, y: 2 }, { x: 20, y: 20 }]);
  assert.equal(sel.hasSelection, true);
  sel.invert();
  assert.equal(sel.contains(1, 1), true);

  sel.selectAll();
  const c = createCanvas(40, 40);
  c.getContext('2d').fillStyle = '#fff';
  c.getContext('2d').fillRect(0, 0, 40, 40);
  sel.clear();
  sel.rect(0, 0, 10, 10);
  sel.clipCanvas(c);
  assert.ok(alphaAt(c, 5, 5) > 250);
  assert.equal(alphaAt(c, 20, 20), 0);
});

/* ---------- 5. History ---------- */

test('HistoryManager undo/redo maintains correct stack and labels', () => {
  const h = new HistoryManager(3);
  h.reset({ v: 0 }, 'start');
  h.push({ v: 1 }, 'one');
  h.push({ v: 2 }, 'two');
  assert.equal(h.canUndo, true);
  assert.equal(h.canRedo, false);
  assert.equal(h.undo().v, 1);
  assert.equal(h.canRedo, true);
  assert.equal(h.redo().v, 2);
  h.push({ v: 3 }, 'three');
  h.push({ v: 4 }, 'four');
  assert.equal(h.states.length, 3);
  assert.equal(h.states[0].v, 2);
});

/* ---------- 6. All 13 filters ---------- */

test('all 13 filters produce real pixel changes and intensity control', () => {
  const src = createCanvas(24, 24);
  const ctx = src.getContext('2d', { willReadFrequently: true });
  // Colorful gradient sample
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    ctx.fillStyle = `rgb(${x * 10},${y * 10},120)`;
    ctx.fillRect(x, y, 1, 1);
  }
  const original = ctx.getImageData(0, 0, 24, 24);
  for (const name of Object.keys(FILTER_DEFS)) {
    const out = filterImageData(original, name, { intensity: FILTER_DEFS[name].default });
    let diff = 0;
    for (let i = 0; i < out.length; i++) diff += Math.abs(out[i] - original.data[i]);
    assert.ok(diff > 0, `filter ${name} did not change pixels`);
  }
  // Zero-intensity blend filters must preserve pixels
  for (const name of ['grayscale', 'sepia', 'invert']) {
    const out = filterImageData(original, name, { intensity: 0 });
    assert.deepEqual(Array.from(out), Array.from(original.data), `${name} with 0 intensity altered pixels`);
  }
  // Semantic checks
  const bright = filterImageData(original, 'brightness', { intensity: 50 });
  assert.ok(bright[0] > original.data[0]);
  const gray = filterImageData(original, 'grayscale', { intensity: 100 });
  assert.equal(gray[0], gray[1]);
  assert.equal(gray[1], gray[2]);
  const inv = filterImageData(original, 'invert', { intensity: 100 });
  assert.equal(inv[0], 255 - original.data[0]);
  const trans = filterImageData(original, 'opacity', { intensity: 50 });
  assert.equal(trans[3], 128);
  const opaque = filterImageData(original, 'opacity', { intensity: 100 });
  assert.equal(opaque[3], 255);
});

test('applyFilter respects selection mask and local retouch effects modify region', () => {
  const c = createCanvas(32, 32);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = 'rgb(100,100,100)';
  ctx.fillRect(0, 0, 32, 32);
  const mask = createCanvas(32, 32);
  mask.getContext('2d').fillStyle = '#fff';
  mask.getContext('2d').fillRect(0, 0, 16, 32);
  applyFilter(c, 'invert', { intensity: 100 }, mask);
  assert.equal(pixelAt(c, 5, 5)[0], 155);
  assert.equal(pixelAt(c, 25, 5)[0], 100);

  const source = ctx.getImageData(0, 0, 32, 32);
  const working = ctx.createImageData(32, 32);
  working.data.set(source.data);
  applyLocalEffect(working, source, 10, 10, 20, 'lighten', 0.8);
  assert.ok(working.data[(10 * 32 + 10) * 4] > 100);
  const working2 = ctx.createImageData(32, 32);
  working2.data.set(source.data);
  applyLocalEffect(working2, source, 20, 20, 20, 'darken', 0.8);
  assert.ok(working2.data[(20 * 32 + 20) * 4] < 100);
});

/* ---------- 7. Drawing tools end-to-end ---------- */

test('every drawing tool is registered with a real label', () => {
  const required = ['brush', 'pencil', 'eraser', 'marker', 'spray', 'softBrush', 'hardBrush', 'pixelBrush',
    'line', 'rectangle', 'roundedRect', 'ellipse', 'polygon', 'bucket', 'eyedropper', 'text',
    'blur', 'sharpen', 'lighten', 'darken'];
  for (const name of required) assert.ok(TOOL_LABELS[name], `missing tool ${name}`);
});

test('brush paints, eraser removes, and selection clips strokes', async () => {
  const { engine, color, tools } = await setupTools();
  color.setHex('#ff0000');
  tools.setTool('brush');
  tools.settings.size = 8;
  tools.down(pointer(10, 10));
  tools.move(pointer(30, 30));
  tools.up(pointer(30, 30));
  const layer = engine.layers.getDrawable();
  assert.ok(alphaAt(layer.canvas, 20, 20) > 200, 'brush did not paint');
  assert.deepEqual(pixelAt(layer.canvas, 20, 20).slice(0, 3), [255, 0, 0]);
  assert.equal(engine.history.canUndo, true);

  // Selection clips further painting
  engine.selection.rect(45, 5, 10, 10);
  tools.down(pointer(50, 10));
  tools.up(pointer(50, 10));
  tools.down(pointer(55, 30));
  tools.up(pointer(55, 30));
  assert.equal(alphaAt(layer.canvas, 55, 30), 0, 'selection did not clip stroke');
  assert.ok(alphaAt(layer.canvas, 50, 10) > 200, 'stroke missing inside selection');
  engine.selection.clear();

  tools.setTool('eraser');
  tools.settings.size = 12;
  tools.down(pointer(20, 20));
  tools.up(pointer(20, 20));
  assert.equal(alphaAt(layer.canvas, 20, 20), 0, 'eraser did not erase');
  assert.equal(engine.undo(), true);
  assert.ok(alphaAt(engine.layers.getDrawable().canvas, 20, 20) > 200, 'undo did not restore stroke');
  assert.equal(engine.redo(), true);
  assert.equal(alphaAt(engine.layers.getDrawable().canvas, 20, 20), 0, 'redo did not reapply erase');
});

test('locked layer blocks drawing', async () => {
  const { engine, tools } = await setupTools();
  const layer = engine.layers.getDrawable();
  engine.layers.setLocked(layer.id, true);
  tools.setTool('brush');
  tools.down(pointer(10, 10));
  tools.move(pointer(20, 20));
  tools.up(pointer(20, 20));
  assert.equal(alphaAt(layer.canvas, 15, 15), 0);
});

test('shape tools draw line, rectangle, rounded rect, ellipse and polygon', async () => {
  const { engine, tools } = await setupTools();
  const cases = [
    ['line', (p) => { tools.down(pointer(5, 5, p)); tools.up(pointer(30, 30, p)); }, 17, 17],
    ['rectangle', (p) => { tools.down(pointer(5, 5, p)); tools.up(pointer(30, 30, p)); }, 5, 17],
    ['roundedRect', (p) => { tools.down(pointer(5, 5, p)); tools.up(pointer(30, 30, p)); }, 17, 5],
    ['ellipse', (p) => { tools.down(pointer(5, 5, p)); tools.up(pointer(30, 30, p)); }, 17, 5],
    ['polygon', (p) => {
      tools.down(pointer(10, 10, p));
      tools.down(pointer(50, 10, p));
      tools.down(pointer(50, 50, p));
      tools.down(pointer(10, 50, p));
      tools.finishPolygon();
    }, 10, 30],
  ];
  for (const [tool, run, x, y] of cases) {
    const layer = engine.layers.addLayer(tool);
    tools.setTool(tool);
    tools.settings.size = 2;
    tools.settings.fillShape = false;
    run({});
    assert.ok(alphaAt(layer.canvas, x, y) > 0, `${tool} produced no pixels at ${x},${y}`);
  }
});

test('bucket fill, eyedropper, retouch tools, text and move work', async () => {
  const { engine, color, tools } = await setupTools();
  const layer = engine.layers.getDrawable();
  layer.canvas.getContext('2d').fillStyle = '#ffffff';
  layer.canvas.getContext('2d').fillRect(0, 0, 64, 64);
  layer.canvas.getContext('2d').fillStyle = '#000000';
  layer.canvas.getContext('2d').fillRect(30, 0, 4, 64); // barrier

  color.setHex('#00aa00');
  tools.setTool('bucket');
  tools.down(pointer(10, 10));
  assert.deepEqual(pixelAt(layer.canvas, 10, 10).slice(0, 3), [0, 170, 0]);
  assert.deepEqual(pixelAt(layer.canvas, 50, 10).slice(0, 3), [255, 255, 255], 'fill crossed black barrier');

  tools.setTool('eyedropper');
  tools.down(pointer(10, 10));
  assert.equal(color.hex, '#00aa00');

  tools.setTool('lighten');
  tools.settings.size = 20;
  tools.down(pointer(10, 30));
  tools.up(pointer(10, 30));
  assert.ok(pixelAt(layer.canvas, 10, 30)[0] > 0, 'lighten did nothing');

  tools.setTool('darken');
  tools.down(pointer(10, 30));
  tools.up(pointer(10, 30));
  assert.ok(pixelAt(layer.canvas, 10, 30)[0] < 170, 'darken did nothing');

  tools.setTool('blur');
  tools.down(pointer(32, 30));
  tools.up(pointer(32, 30));
  assert.ok(alphaAt(layer.canvas, 32, 30) > 0);

  tools.setTool('sharpen');
  tools.down(pointer(32, 30));
  tools.up(pointer(32, 30));
  assert.ok(alphaAt(layer.canvas, 32, 30) > 0);

  // Move whole layer
  const before = pixelAt(layer.canvas, 10, 10);
  tools.setTool('move');
  tools.down(pointer(10, 10));
  tools.move(pointer(15, 10));
  tools.up(pointer(15, 10));
  assert.deepEqual(pixelAt(layer.canvas, 15, 10), before);

  // Crop
  tools.setTool('crop');
  tools.down(pointer(5, 5));
  tools.move(pointer(35, 35));
  tools.up(pointer(35, 35));
  tools.confirmCrop();
  assert.equal(engine.width, 30);
  assert.equal(engine.height, 30);
});

test('text tool commits rasterized text via callbacks', async () => {
  const { engine, color, tools } = await setupTools();
  color.setHex('#ff0000');
  tools.setTool('text');
  let session = null;
  tools.callbacks.openTextEditor = (opts) => { session = opts; };
  tools.down(pointer(5, 20));
  assert.ok(session, 'text editor was not opened');
  const layer = engine.layers.getDrawable();
  session.onCommit('ABC', { font: 'sans-serif', size: 20, bold: true, italic: false, align: 'left', color: { r: 255, g: 0, b: 0 } });
  let painted = 0;
  const d = layer.canvas.getContext('2d').getImageData(0, 0, 64, 64).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 0) painted++;
  assert.ok(painted > 20, 'text was not rasterized');
});

/* ---------- 8. Engine document operations ---------- */

test('document resize, rotate, flip, resolution, copy/cut/paste and guides work', async () => {
  const { engine } = await setupTools();
  const layer = engine.layers.getDrawable();
  layer.canvas.getContext('2d').fillStyle = '#ff0000';
  layer.canvas.getContext('2d').fillRect(0, 0, 10, 10);

  engine.setResolution(300);
  assert.equal(engine.resolution, 300);
  engine.addGuide('x', 20);
  assert.equal(engine.guides.length, 1);

  engine.resizeCanvas(80, 80, 0, 0);
  assert.equal(engine.width, 80);
  assert.equal(engine.height, 80);
  assert.deepEqual(pixelAt(layer.canvas, 5, 5), [255, 0, 0, 255]);

  engine.flip('horizontal');
  assert.deepEqual(pixelAt(engine.layers.getDrawable().canvas, 74, 5), [255, 0, 0, 255]);
  engine.flip('vertical');
  assert.deepEqual(pixelAt(engine.layers.getDrawable().canvas, 74, 74), [255, 0, 0, 255]);

  engine.rotate(90);
  assert.equal(engine.width, 80);
  assert.equal(engine.height, 80);
  engine.rotate(180);
  assert.ok(engine.history.canUndo);
  assert.equal(engine.undo(), true);

  engine.selection.selectAll();
  assert.equal(engine.copy(), true);
  assert.equal(engine.paste(true), true);
  assert.equal(engine.layers.nodes.length, 2);
  engine.selection.clear();
  assert.equal(engine.cut(), true);
  assert.equal(alphaAt(engine.layers.getDrawable().canvas, 5, 5), 0);
});

/* ---------- 9. Import/export & project persistence ---------- */

test('IO serializes and restores full project including layers, transparency and PNG export', async () => {
  const { engine, color } = await setupTools();
  const projects = new ProjectManager();
  const io = new IO(engine, color, projects);
  color.setHex('#ff00ff', 'fg', true);

  const base = engine.layers.nodes[0];
  base.canvas.getContext('2d').fillStyle = 'rgba(10,20,30,0.5)';
  base.canvas.getContext('2d').fillRect(0, 0, 64, 64);
  const top = engine.layers.addLayer('Grafika');
  top.canvas.getContext('2d').fillStyle = '#00ff00';
  top.canvas.getContext('2d').fillRect(10, 10, 20, 20);
  engine.layers.addGroup('Grupa');

  const data = await io.serializeProject('Test');
  assert.equal(data.format, 'stararena-editor-project');
  assert.equal(data.layers.nodes.length, 3);
  const png = io.getExportCanvas();
  assert.ok(Math.abs(alphaAt(png, 0, 0) - 127) <= 1, 'PNG export should preserve transparency');

  await io.openProjectData(data);
  assert.equal(io.projectName, 'Test');
  assert.equal(engine.layers.nodes.length, 3);
  assert.deepEqual(pixelAt(engine.layers.getDrawable().canvas, 15, 15), [0, 255, 0, 255]);
  assert.ok(Math.abs(pixelAt(engine.layers.nodes[2].canvas, 0, 0)[3] - 127) <= 1);
  assert.deepEqual(pixelAt(engine.layers.nodes[2].canvas, 0, 0).slice(0, 3), [10, 20, 30]);
  assert.deepEqual(pixelAt(engine.layers.nodes[1].canvas, 15, 15), [0, 255, 0, 255]);
  assert.equal(color.hex, '#ff00ff');

  // IndexedDB fallback storage (localStorage in Node)
  const saved = await projects.saveProject({ name: 'Projekt A', data });
  const listed = await projects.listProjects();
  assert.equal(listed.length, 1);
  const loaded = await projects.loadProject(saved.id);
  assert.equal(loaded.name, 'Projekt A');
  await projects.deleteProject(saved.id);
  assert.equal((await projects.listProjects()).length, 0);
});

/* ---------- 10. UI wiring & shortcut guard (jsdom) ---------- */

test('editor.html has all required panels, tool IDs and navigation links', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync(new URL('../../editor.html', import.meta.url), 'utf8');
  for (const id of ['edMenubar', 'toolbar', 'toolOptions', 'viewCanvas', 'layerList',
    'wheelCanvas', 'svCanvas', 'hexInput', 'alphaSlider', 'recentColors', 'favColors',
    'statusbar', 'zoomSlider', 'rulerH', 'rulerV', 'textEditor', 'cropBar']) {
    assert.ok(html.includes(`id="${id}"`), `missing element #${id}`);
  }
  for (const page of ['index.html', 'hub.html', 'game-center.html']) {
    const pageHtml = fs.readFileSync(new URL(`../../${page}`, import.meta.url), 'utf8');
    assert.ok(pageHtml.includes('href="editor.html"'), `${page} missing editor navigation link`);
  }
});
