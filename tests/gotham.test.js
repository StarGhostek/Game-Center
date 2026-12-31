import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';
import {
  createCamera,
  createCity,
  findLandmarkAt,
  LANDMARKS,
  projectPoint,
  renderCity,
} from '../assets/gotham/model.js';

test('Gotham model contains the six Arkham Knight locations and procedural city geometry', () => {
  const city = createCity();
  assert.equal(city.landmarks.length, 6);
  assert.deepEqual(city.landmarks.map((item) => item.id), LANDMARKS.map((item) => item.id));
  assert.ok(city.objects.filter((item) => item.primary).length >= 30);
  assert.ok(city.objects.some((item) => item.id === 'wayne-enterprises'));
  assert.ok(city.objects.some((item) => item.id === 'arkham'));
  assert.ok(city.river.length > 0);
  assert.ok(city.roads.length > 0);
});

test('Gotham orthographic projection keeps screen coordinates and depth consistent', () => {
  const camera = createCamera({ yaw: 0, pitch: 0, zoom: 1, targetX: 0, targetZ: 0 });
  const point = projectPoint([10, 20, 30], camera, 230, 170);
  assert.equal(point.x, 125);
  assert.equal(point.y, 89);
  assert.equal(point.depth, 30);

  const city = createCity();
  const landmark = city.landmarks.find((item) => item.id === 'museum');
  const screen = projectPoint([landmark.x, landmark.markerY, landmark.z], camera, 960, 600);
  assert.equal(findLandmarkAt(city, camera, 960, 600, screen.x, screen.y).id, 'museum');
});

test('Gotham renderer draws a non-empty night scene without a browser', async () => {
  const canvas = createCanvas(640, 400);
  const ctx = canvas.getContext('2d');
  renderCity(ctx, 640, 400, createCity(), createCamera(), {
    night: true,
    rain: true,
    labels: true,
    time: 1.5,
  });
  const pixels = ctx.getImageData(0, 0, 640, 400).data;
  let visiblePixels = 0;
  for (let index = 3; index < pixels.length; index += 4) {
    if (pixels[index] > 0) visiblePixels += 1;
  }
  assert.ok(visiblePixels > 100000);
  const png = await canvas.encode('png');
  assert.ok(png.length > 1000);
});

test('Gotham is integrated as a separate Game Center project', () => {
  const gotham = readFileSync(new URL('../gotham.html', import.meta.url), 'utf8');
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const gameCenter = readFileSync(new URL('../game-center.html', import.meta.url), 'utf8');
  for (const id of ['gotham-canvas', 'gotham-locations', 'gotham-day', 'gotham-rain', 'gotham-labels', 'gotham-export']) {
    assert.ok(gotham.includes(`id="${id}"`), `missing Gotham control #${id}`);
  }
  assert.ok(gotham.includes('src="assets/gotham.js"'));
  assert.ok(index.includes('href="gotham.html"'));
  assert.ok(index.includes('Gotham City — Arkham Knight'));
  assert.ok(gameCenter.includes('href="gotham.html"'));
  assert.ok(!gotham.includes('game-center.js'), 'Gotham must not load the SMBX preview script');
});
