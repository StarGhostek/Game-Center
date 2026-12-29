import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { parseLevel } from '../smbx/level.js';
import { parseWorld } from '../smbx/world.js';

const directory = path.resolve(process.argv[2] ?? 'google_drive');
if (!fs.existsSync(directory)) {
  console.error(`Episode directory not found: ${directory}`);
  console.error('Download the episode files first, or run the self-contained tests with npm test.');
  process.exit(2);
}

const files = fs.readdirSync(directory).filter((file) => file.endsWith('.lvl')).sort();
assert.equal(files.length, 73, 'The Invasion 2 episode should contain 73 local level files');
const totals = { levels: 0, blocks: 0, bgos: 0, npcs: 0, warps: 0, water: 0, layers: 0, events: 0 };
for (const file of files) {
  const level = parseLevel(fs.readFileSync(path.join(directory, file), 'utf8'), { filename: file });
  assert.equal(level.format, 'smbx64');
  assert.equal(level.sections.length, 21);
  assert.equal(level.players.length, 2);
  assert.ok(level.bytesConsumed > 0);
  for (const event of level.events) {
    assert.equal(event.layerChanges.length, 21, `${file}: ${event.name} layer changes`);
    if (level.version >= 13) assert.equal(event.sectionSettings.length, 21, `${file}: ${event.name} section settings`);
  }
  totals.levels += 1;
  totals.blocks += level.blocks.length;
  totals.bgos += level.bgos.length;
  totals.npcs += level.npcs.length;
  totals.warps += level.warps.length;
  totals.water += level.physicalEnvironments.length;
  totals.layers += level.layers.length;
  totals.events += level.events.length;
}

const world = parseWorld(fs.readFileSync(path.join(directory, 'world.wld'), 'utf8'), { filename: 'world.wld' });
assert.equal(world.title, 'The Invasion 2');
assert.equal(world.levels.length, 91);
assert.equal(world.tiles.length, 8846);
assert.equal(world.scenery.length, 1615);
assert.equal(world.paths.length, 408);
assert.equal(world.music.length, 36);
const start = world.levels.find((box) => box.gameStart);
assert.equal(start?.file, 'level0.lvl');
assert.equal(start?.title, 'The Bros. Pad');

console.log(JSON.stringify({ directory, totals, world: {
  title: world.title, levels: world.levels.length, tiles: world.tiles.length,
  scenery: world.scenery.length, paths: world.paths.length, music: world.music.length,
}}, null, 2));
