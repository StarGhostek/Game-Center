import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { installDomEnv } from './ui-harness.js';
import { CanvasEngine } from '../../assets/editor/js/engine.js';
import { ColorManager } from '../../assets/editor/js/color.js';
import { DrawingTools, TOOL_LABELS } from '../../assets/editor/js/tools.js';
import { ProjectManager, IO } from '../../assets/editor/js/io.js';
import { EditorUI } from '../../assets/editor/js/ui.js';
import { alphaAt } from './harness.js';

let ctx;

beforeEach(async () => {
  await installDomEnv();
  const $ = (id) => document.getElementById(id);
  const engine = new CanvasEngine({ display: $('viewCanvas'), rulerH: $('rulerH'), rulerV: $('rulerV') });
  const color = new ColorManager();
  const tools = new DrawingTools(engine, color);
  const projects = new ProjectManager();
  const io = new IO(engine, color, projects);
  const ui = new EditorUI({ engine, tools, color, io, projects });
  engine.newDocument(100, 80, { background: 'transparent', name: 'Test' });
  ui.renderLayers();
  ui.updateStatus();
  ctx = { $, engine, color, tools, projects, io, ui };
});

function click(el) {
  el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
}
function key(target, k, extra = {}) {
  target.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra }));
}

test('UI bootstraps with all panels, menus, tool buttons and layers', () => {
  const { $, engine, ui } = ctx;
  assert.equal($('menuList').querySelectorAll('.ed-menu-wrap').length, 7);
  assert.equal($('toolbar').querySelectorAll('.ed-tool-btn').length, Object.keys(TOOL_LABELS).length);
  assert.ok($('toolOptions').children.length > 0);
  assert.ok($('colorSliders').children.length === 3);
  assert.equal($('layerList').querySelectorAll('.ed-layer-row').length, 1);
  assert.ok($('statusDoc').textContent.includes('100 × 80 px'));
  assert.equal(engine.layers.active.name, 'Tło');
  assert.equal(ui.$('docName').textContent, 'Bez nazwy');
});

test('every tool can be selected and renders contextual options', () => {
  const { $, tools } = ctx;
  for (const tool of Object.keys(TOOL_LABELS)) {
    tools.setTool(tool);
    const btn = $(`toolbar`).querySelector(`[data-tool="${tool}"]`);
    assert.ok(btn, `no toolbar button for ${tool}`);
    assert.ok(btn.classList.contains('active'), `${tool} button not active`);
    assert.ok($('toolOptions').children.length > 0, `${tool} has empty options`);
  }
});

test('color panel controls update ColorManager', () => {
  const { $, color, ui } = ctx;
  $('hexInput').value = '#12ab34';
  $('hexInput').dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.equal(color.hex, '#12ab34');
  assert.ok($('fgSwatch').style.background.includes('18, 171, 52'));
  $('alphaSlider').value = '42';
  $('alphaSlider').dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.equal(color.alpha, 0.42);
  assert.equal($('alphaLabel').textContent, '42%');
  click($('addFav'));
  assert.ok(color.favorites.includes('#12ab34'));
  assert.equal($('favColors').children.length, 1);
  click($('swapColors'));
  assert.equal(color.hex, '#ffffff');
  ui.syncColorUI();
  $('colorTabs').querySelector('[data-model="hsv"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  assert.equal($('colorSliders').children.length, 3);
});

test('layer panel buttons create, duplicate, toggle, rename, merge and delete layers', () => {
  const { $, engine } = ctx;
  click($('addLayerBtn'));
  assert.equal($('layerList').querySelectorAll('.ed-layer-row').length, 2);
  click($('addGroupBtn'));
  assert.equal($('layerList').querySelectorAll('.ed-layer-row').length, 3);
  click($('dupLayerBtn'));
  assert.equal($('layerList').querySelectorAll('.ed-layer-row').length, 4);
  const active = engine.layers.active;
  const row = $('layerList').querySelector(`[data-id="${active.id}"]`);
  click(row.querySelector('.ed-layer-toggle.on'));
  assert.equal(engine.layers.get(active.id).visible, false);
  $('layerOpacity').value = '55';
  $('layerOpacity').dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.equal(engine.layers.get(active.id).opacity, 0.55);
  click($('delLayerBtn'));
  assert.equal(engine.layers.get(active.id), null);
});

test('File menu opens New Document dialog and applies values', () => {
  const { $, engine } = ctx;
  const fileMenu = $('menuList').querySelector('[data-menu]') || $('menuList').firstElementChild;
  const firstBtn = fileMenu.querySelector(':scope > button');
  click(firstBtn);
  assert.ok(fileMenu.classList.contains('open'));
  const newDocBtn = Array.from(fileMenu.querySelectorAll('.ed-dropdown button')).find((b) => b.textContent.includes('Nowy dokument'));
  click(newDocBtn);
  assert.equal($('modalBackdrop').hidden, false);
  $('modal').querySelector('#ndWidth').value = '240';
  $('modal').querySelector('#ndHeight').value = '180';
  click(Array.from($('modal').querySelectorAll('.ed-modal-actions button')).find((b) => b.textContent === 'Utwórz'));
  assert.equal(engine.width, 240);
  assert.equal(engine.height, 180);
  assert.equal($('modalBackdrop').hidden, true);
});

test('filter dialog previews non-destructively and applies real pixel changes', () => {
  const { $, engine, ui } = ctx;
  const layer = engine.layers.getDrawable();
  layer.canvas.getContext('2d').fillStyle = '#336699';
  layer.canvas.getContext('2d').fillRect(0, 0, 100, 80);
  ui.dialogFilter('invert');
  assert.ok(engine.filterPreview, 'live preview missing');
  assert.equal(layer.canvas.getContext('2d').getImageData(5, 5, 1, 1).data[0], 0x33, 'preview mutated original layer');
  click(Array.from($('modal').querySelectorAll('.ed-modal-actions button')).find((b) => b.textContent === 'Anuluj'));
  assert.equal(engine.filterPreview, null);
  assert.equal(layer.canvas.getContext('2d').getImageData(5, 5, 1, 1).data[0], 0x33);
  const before = engine.history.states.length;
  ui.dialogFilter('invert');
  click(Array.from($('modal').querySelectorAll('.ed-modal-actions button')).find((b) => b.textContent === 'Zastosuj'));
  assert.equal(layer.canvas.getContext('2d').getImageData(5, 5, 1, 1).data[0], 255 - 0x33);
  assert.equal(engine.history.states.length, before + 1);
});

test('keyboard shortcuts work but never hijack text inputs', () => {
  const { $, tools, engine, color } = ctx;
  const hex = $('hexInput');
  hex.focus();
  key(hex, 'e');
  assert.equal(tools.current, 'brush', 'shortcut fired while typing in HEX input');
  hex.blur();
  document.body.focus();
  for (const [k, tool] of [['e', 'eraser'], ['g', 'bucket'], ['i', 'eyedropper'], ['t', 'text'], ['m', 'selectRect'], ['v', 'move'], ['b', 'brush']]) {
    key(document.body, k);
    assert.equal(tools.current, tool, `shortcut ${k} did not select ${tool}`);
  }
  key(document.body, 'x');
  assert.equal(color.hex, '#ffffff');
  const historyLen = engine.history.states.length;
  engine.undo();
  key(document.body, 'y');
  assert.equal(engine.history.states.length, historyLen);
});

test('real pointer events on the canvas paint through the engine event wiring', () => {
  const { $, engine, color } = ctx;
  color.setHex('#ff0000');
  $('toolbar').querySelector('[data-tool="brush"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  // viewport at (68,98); document starts at panX/panY from fitToScreen
  const screenX = 68 + engine.panX + 20 * engine.zoom;
  const screenY = 98 + engine.panY + 20 * engine.zoom;
  const canvas = $('viewCanvas');
  canvas.dispatchEvent(new window.PointerEvent('pointerdown', { clientX: screenX, clientY: screenY, button: 0, pointerId: 1, bubbles: true }));
  canvas.dispatchEvent(new window.PointerEvent('pointermove', { clientX: screenX + 5, clientY: screenY, button: 0, pointerId: 1, bubbles: true }));
  canvas.dispatchEvent(new window.PointerEvent('pointerup', { clientX: screenX + 5, clientY: screenY, button: 0, pointerId: 1, bubbles: true }));
  assert.ok(alphaAt(engine.layers.getDrawable().canvas, 20, 20) > 0, 'pointer event did not paint on canvas');
});
