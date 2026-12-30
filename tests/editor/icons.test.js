import test from 'node:test';
import assert from 'node:assert/strict';
import { installDomEnv } from './ui-harness.js';
import { TOOL_ICONS } from '../../assets/editor/js/icons.js';
import { TOOL_LABELS } from '../../assets/editor/js/tools.js';

test('every tool has a unique inline SVG icon', () => {
  assert.deepEqual(Object.keys(TOOL_ICONS).sort(), Object.keys(TOOL_LABELS).sort());
  const values = Object.values(TOOL_ICONS);
  assert.equal(new Set(values).size, values.length, 'tool icons must be distinct');
  for (const [id, icon] of Object.entries(TOOL_ICONS)) {
    assert.match(icon, /^<svg class="ed-tool-icon"/, `${id} icon must be an SVG`);
    assert.match(icon, /viewBox="0 0 24 24"/, `${id} icon viewBox`);
    assert.match(icon, /aria-hidden="true"/, `${id} icon aria`);
    assert.match(icon, /stroke="currentColor"/, `${id} icon uses currentColor`);
    assert.ok(icon.length > 80, `${id} icon looks too trivial`);
  }
});

test('toolbar renders SVG icons instead of emoji/text glyphs', async () => {
  await installDomEnv();
  await import('../../assets/editor/js/main.js');
  const buttons = document.getElementById('toolbar').querySelectorAll('.ed-tool-btn');
  assert.equal(buttons.length, Object.keys(TOOL_LABELS).length);
  for (const btn of buttons) {
    const svg = btn.querySelector('svg.ed-tool-icon');
    assert.ok(svg, `button ${btn.dataset.tool} missing SVG icon`);
    assert.equal(svg.getAttribute('aria-hidden'), 'true');
    assert.equal(btn.textContent.trim(), '', `button ${btn.dataset.tool} still shows text glyph`);
    assert.equal(btn.getAttribute('aria-label'), TOOL_LABELS[btn.dataset.tool]);
  }
});
