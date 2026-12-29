import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EpisodeLauncher } from '../smbx/launcher.js';
import { resolveImage } from '../smbx/assets.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function workspaceFetch(url) {
  const filename = path.join(root, url);
  return Promise.resolve({
    ok: fs.existsSync(filename),
    status: fs.existsSync(filename) ? 200 : 404,
    text: async () => fs.readFileSync(filename, 'utf8'),
    json: async () => JSON.parse(fs.readFileSync(filename, 'utf8')),
  });
}

test('launcher loads bundled world, levels, and manifest without a backend', async () => {
  const launcher = new EpisodeLauncher({ fetchImpl: workspaceFetch });
  const data = await launcher.loadBundled();
  assert.equal(data.source, 'bundled-fixtures');
  assert.equal(data.levels.length, 2);
  assert.equal(data.world.levels.length, 91);
  assert.equal(data.manifest.levels.length, 73);
  const resolution = resolveImage(data.manifest, 'block', 605, { level: 'level0', available: data.manifest.source.localFiles });
  assert.equal(launcher.assetURL(data.manifest, resolution), 'smbx/data/fixtures/graphics/blocks/block-605.png');
});

test('launcher imports local records and rejects unsupported file types', async () => {
  const launcher = new EpisodeLauncher({ fetchImpl: workspaceFetch });
  const level = { name: 'custom.lvl', text: async () => fs.readFileSync(path.join(root, 'smbx/data/fixtures/level0.lvl'), 'utf8') };
  const data = await launcher.importFiles([level]);
  assert.equal(data.source, 'user-import');
  assert.equal(data.levels[0].filename, 'custom.lvl');
  await assert.rejects(() => launcher.importFiles([{ name: 'notes.txt', text: async () => 'hello' }]), /Unsupported file type/);
});
