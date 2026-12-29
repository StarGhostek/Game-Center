import test from 'node:test';
import assert from 'node:assert/strict';
import { levelBounds, levelSection, renderLevel } from '../smbx/renderer.js';
import { resolveAudio } from '../smbx/assets.js';

function context() {
  return new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return () => {};
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    },
  });
}

function levelFixture() {
  return {
    sections: [
      { id: 0, bounds: { left: -200000, top: -200600, right: -199200, bottom: -199968 }, backgroundColor: 0x17243a, background: 0 },
      { id: 1, bounds: { left: -180000, top: -180608, right: -179200, bottom: -180000 }, backgroundColor: 0x17243a, background: 0 },
    ],
    players: [{ id: 1, x: -179642, y: -180118, width: 24, height: 54, present: true }],
    blocks: [{ id: 3, x: -199968, y: -200096, width: 32, height: 32 }, { id: 3, x: -179968, y: -180096, width: 32, height: 32 }],
    bgos: [], npcs: [], physicalEnvironments: [],
  };
}

test('level camera follows the player spawn instead of distant unused sections', () => {
  const level = levelFixture();
  assert.equal(levelSection(level).id, 1);
  const bounds = levelBounds(level);
  assert.ok(bounds.left >= -180100 && bounds.right <= -179100);
  const result = renderLevel(context(), level, { width: 960, height: 540 });
  assert.equal(result.sectionId, 1);
  assert.equal(result.visibleCounts.blocks, 1);
  assert.equal(result.visibleCounts.players, 1);
});

test('an explicit section can be rendered independently', () => {
  const result = renderLevel(context(), levelFixture(), { sectionId: 0, width: 960, height: 540 });
  assert.equal(result.sectionId, 0);
  assert.equal(result.visibleCounts.blocks, 1);
  assert.equal(result.visibleCounts.players, 0);
});

test('audio resolver fallback uses the sounds folder', () => {
  const manifest = { music: [], sounds: [{ id: 14, file: 'coin.ogg' }] };
  const result = resolveAudio(manifest, 'sound', 14, { available: ['audio/sounds/coin.ogg'] });
  assert.equal(result.path, 'audio/sounds/coin.ogg');
  assert.equal(result.status, 'local');
});
