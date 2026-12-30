import test from 'node:test';
import assert from 'node:assert/strict';
import { installDomEnv } from './ui-harness.js';
import { TOOL_LABELS } from '../../assets/editor/js/tools.js';

test('main.js boots the complete editor on editor.html and restores autosave', async () => {
  await installDomEnv();
  await import('../../assets/editor/js/main.js');
  const app = window.__stararenaEditor;
  assert.ok(app, 'editor did not expose boot state');
  assert.equal(app.engine.width, 1024);
  assert.equal(app.engine.height, 768);
  assert.equal(app.engine.tools, app.tools);
  assert.equal(app.tools.current, 'brush');
  assert.equal(document.getElementById('toolbar').querySelectorAll('.ed-tool-btn').length, Object.keys(TOOL_LABELS).length);
  assert.equal(document.getElementById('layerList').querySelectorAll('.ed-layer-row').length, 1);
  assert.equal(document.getElementById('menuList').querySelectorAll('.ed-menu-wrap').length, 7);
  assert.ok(document.getElementById('statusDoc').textContent.includes('1024 × 768 px'));

  const data = await app.io.serializeProject('Auto');
  await app.projects.saveAutosave(data);
  await app.ui.dialogProjects();
  const restore = document.querySelector('[data-autosave]');
  assert.ok(restore, 'autosave entry missing');
  restore.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(app.io.projectName, 'Auto');
  assert.equal(app.engine.layers.nodes.length, 1);
});
