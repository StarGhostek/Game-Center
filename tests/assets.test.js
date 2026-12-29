import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseINI, iniBoolean, iniNumber } from '../smbx/ini.js';
import { ASSET_TYPES, collectLevelAssets, collectWorldAssets, createEpisodeManifest, imageNames, resolveAudio, resolveImage } from '../smbx/assets.js';

test('INI reader handles sections, quoted values, comments, and scalar helpers', () => {
  const ini = parseINI('; comment\n[music-main]\ntotal-world=16\n[world-music-1]\nname="A; B"\nfile="song.ogg" ; trailing\nenabled=true\n');
  assert.equal(ini['music-main']['total-world'], '16');
  assert.equal(ini['world-music-1'].name, 'A; B');
  assert.equal(ini['world-music-1'].file, 'song.ogg');
  assert.equal(iniNumber(ini['music-main']['total-world']), 16);
  assert.equal(iniBoolean(ini['world-music-1'].enabled), true);
});

test('SMBX image names preserve BGO versus section-background naming', () => {
  assert.deepEqual(imageNames('bgo', 17), ['background-17.png', 'background-17.gif']);
  assert.deepEqual(imageNames('background', 26), ['background2-26.png', 'background2-26.gif']);
  assert.equal(ASSET_TYPES.tile.folder, 'graphics/tiles');
});

function levelFixture() {
  return {
    filename: 'level0.lvl', title: 'Start', version: 64,
    blocks: [{ id: 3 }, { id: 605 }, { id: 3 }], bgos: [{ id: 17 }], npcs: [{ id: 198 }],
    warps: [], physicalEnvironments: [], layers: [{ name: 'Default' }],
    sections: [{ musicId: 13, background: 26, musicFile: '' }, { musicId: 0, background: 0, musicFile: 'custom.ogg' }],
    events: [{ name: 'Start', soundId: 14, sectionSettings: [{ musicId: 20 }] }],
  };
}

function worldFixture() {
  return { filename: 'world.wld', title: 'World', version: 56, introLevel: 'level0.lvl',
    tiles: [{ id: 1 }, { id: 2 }], scenery: [{ id: 4 }], paths: [{ id: 7 }],
    levels: [{ id: 1 }], music: [{ id: 5 }] };
}

test('manifest collects unique asset IDs and resolves level overrides before global files', () => {
  const level = levelFixture();
  const world = worldFixture();
  const manifest = createEpisodeManifest({ episode: { title: 'World' }, levels: [level], world,
    music: [{ id: 13, scope: 'level', file: 'song.ogg', path: 'audio/music/song.ogg' }],
    sounds: [{ id: 14, scope: 'sound', file: 'coin.ogg', path: 'audio/sounds/coin.ogg' }] });
  assert.deepEqual(manifest.levels[0].assets.blocks, [3, 605]);
  assert.deepEqual(manifest.levels[0].assets.music, [13, 20]);
  assert.deepEqual(manifest.global.tiles, [1, 2]);
  const available = ['graphics/blocks/block-3.png', 'level0/block-3.gif', 'level0/background-17.gif',
    'graphics/background/background-17.png', 'audio/music/song.ogg', 'audio/sounds/coin.ogg'];
  const block = resolveImage(manifest, 'block', 3, { level: 'level0', available });
  assert.equal(block.selected.path, 'level0/block-3.gif');
  assert.equal(block.selected.scope, 'level');
  const bgo = resolveImage(manifest, 'bgo', 17, { level: 'level0', available });
  assert.equal(bgo.selected.path, 'level0/background-17.gif');
  const global = resolveImage(manifest, 'npc', 198, { available: ['graphics/npc/npc-198.png'] });
  assert.equal(global.selected.path, 'graphics/npc/npc-198.png');
  assert.equal(resolveAudio(manifest, 'music', 13, { available }).status, 'local');
  assert.equal(resolveAudio(manifest, 'sound', 14, { available }).browserPlayable, true);
});

test('checked-in episode manifest has complete level and audio inventories', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../smbx/data/episode-manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.levels.length, 73);
  assert.equal(manifest.music.length, 75);
  assert.equal(manifest.sounds.length, 91);
  assert.equal(manifest.world.counts.levels, 91);
  assert.ok(manifest.source.localFiles.includes('level0/npc-198.gif'));
  assert.ok(manifest.source.localFiles.includes('graphics/blocks/block-3.png'));
  assert.equal(manifest.music.find((entry) => entry.scope === 'level' && entry.id === 1).browserPlayable, false);
  const demoBlockIds = [...new Set(manifest.levels.filter((entry) => ['level0.lvl', 'level1.lvl'].includes(entry.file))
    .flatMap((entry) => entry.assets.blocks))];
  assert.equal(demoBlockIds.length, 65);
  for (const id of demoBlockIds) assert.ok(manifest.source.localFiles.includes(`graphics/blocks/block-${id}.png`), `missing block ${id}`);
  assert.equal(resolveImage(manifest, 'block', 8, { level: 'level1', available: manifest.source.localFiles }).selected.path, 'level1/block-8.gif');
  assert.equal(resolveImage(manifest, 'npc', 198, { level: 'level0', available: manifest.source.localFiles }).selected.path, 'level0/npc-198.gif');
});
