import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePge, parsePgeFields } from '../smbx/pge.js';

test('PGE fields preserve escaped delimiters and nested arrays', () => {
  const fields = parsePgeFields('ID:198;X:-12;LR:"Return\\, Princess";LH:["One\\; Two"];MG:"Hello\\, world";');
  assert.equal(fields.ID, 198);
  assert.equal(fields.X, -12);
  assert.equal(fields.LR, 'Return, Princess');
  assert.equal(fields.LH, '["One\\; Two"]');
  assert.equal(fields.MG, 'Hello, world');
});

test('PGE level inventory counts records and resolves layer/event names', () => {
  const level = parsePge(`HEAD
CPID:"TheXTech";
HEAD_END
SECTION
SC:0;L:0;R:32;T:0;B:32;MZ:31;BG:2;MF:"";
SECTION_END
BLOCK
ID:3;X:0;Y:0;
ID:8;X:32;Y:0;LR:"Default";
BLOCK_END
BGO
ID:61;X:0;Y:32;
BGO_END
NPC
ID:198;X:0;Y:64;MG:"Hello\\, world";
NPC_END
DOORS
IX:0;IY:0;OX:32;OY:32;DT:1;ID:1;OD:3;
DOORS_END
PHYSICS
X:0;Y:0;W:32;H:32;B:1;
PHYSICS_END
LAYERS
LR:"Default";
LR:"Return\\, Princess";HD:1;
LAYERS_END
EVENTS_CLASSIC
ET:"Level - Start";AS:0;
ET:"Toad";MG:"Hello\\, world";LH:["Return\\, Princess"];
EVENTS_CLASSIC_END
`, { filename: 'synthetic.lvlx' });
  assert.equal(level.kind, 'level');
  assert.deepEqual(level.counts, { blocks: 2, bgos: 1, npcs: 1, warps: 1, water: 1, layers: 2, events: 2, sections: 1, startpoints: 0 });
  assert.deepEqual(level.assets.blocks, [3, 8]);
  assert.deepEqual(level.assets.backgrounds, [2]);
  assert.deepEqual(level.layers, ['Default', 'Return, Princess']);
  assert.deepEqual(level.events, ['Level - Start', 'Toad']);
});

test('PGE world inventory reads map groups and start metadata', () => {
  const world = parsePge(`HEAD
TL:"The Invasion 2";IT:"level0.lvlx";CPID:"TheXTech";
HEAD_END
TILES
ID:2;X:0;Y:0;
TILES_END
SCENERY
ID:52;X:32;Y:0;
SCENERY_END
PATHS
ID:2;X:64;Y:0;
PATHS_END
MUSICBOXES
ID:10;X:96;Y:0;
MUSICBOXES_END
LEVELS
ID:1;X:0;Y:32;LT:"Start";LF:"level0.lvlx";EL:0;ET:0;ER:0;
LEVELS_END
`, { filename: 'world.wldx' });
  assert.equal(world.kind, 'world');
  assert.equal(world.title, 'The Invasion 2');
  assert.equal(world.introLevel, 'level0.lvlx');
  assert.deepEqual(world.worldCounts, { levels: 1, tiles: 1, scenery: 1, paths: 1, music: 1 });
  assert.deepEqual(world.levelFiles, ['level0.lvlx']);
});

test('PGE parser rejects unterminated sections instead of guessing', () => {
  assert.throws(() => parsePge('BLOCK\nID:3;X:0;Y:0;\n'), /unterminated BLOCK/);
});
