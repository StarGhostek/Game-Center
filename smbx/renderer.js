/** Structural Canvas renderers. These draw parsed records; they do not simulate SMBX gameplay. */

const TILE = 32;

function includeBounds(target, rect) {
  if (!rect || ![rect.left, rect.top, rect.right, rect.bottom].every(Number.isFinite)) return;
  target.left = Math.min(target.left, rect.left);
  target.top = Math.min(target.top, rect.top);
  target.right = Math.max(target.right, rect.right);
  target.bottom = Math.max(target.bottom, rect.bottom);
}

function validSection(section) {
  const b = section?.bounds;
  return Boolean(b && [b.left, b.top, b.right, b.bottom].every(Number.isFinite)
    && b.right > b.left && b.bottom > b.top);
}

function contains(section, item) {
  if (!validSection(section) || !Number.isFinite(item?.x) || !Number.isFinite(item?.y)) return false;
  const b = section.bounds;
  return item.x >= b.left && item.x < b.right && item.y >= b.top && item.y < b.bottom;
}

function inSection(records, section) {
  return section ? records.filter((item) => contains(section, item)) : records;
}

/** Choose the section containing a player spawn, or the section with the most records. */
export function levelSection(level, sectionId = null) {
  if (sectionId !== null && sectionId !== undefined) {
    return level.sections.find((section) => section.id === Number(sectionId) && validSection(section)) ?? null;
  }
  for (const player of level.players) {
    if (!player.present) continue;
    const section = level.sections.find((candidate) => contains(candidate, player));
    if (section) return section;
  }
  const candidates = level.sections.filter(validSection);
  let best = null;
  let bestCount = 0;
  for (const section of candidates) {
    const count = level.blocks.filter((item) => contains(section, item)).length
      + level.bgos.filter((item) => contains(section, item)).length
      + level.npcs.filter((item) => contains(section, item)).length
      + level.physicalEnvironments.filter((item) => contains(section, item)).length;
    if (count > bestCount) {
      best = section;
      bestCount = count;
    }
  }
  return best ?? candidates[0] ?? null;
}

function padded(bounds, padding = TILE * 2) {
  if (![bounds.left, bounds.top, bounds.right, bounds.bottom].every(Number.isFinite)
      || bounds.right <= bounds.left || bounds.bottom <= bounds.top) {
    return { left: -400, top: -300, right: 400, bottom: 300 };
  }
  return { left: bounds.left - padding, top: bounds.top - padding,
    right: bounds.right + padding, bottom: bounds.bottom + padding };
}

export function levelBounds(level, { sectionId = null } = {}) {
  const section = levelSection(level, sectionId);
  if (section) {
    const bounds = { ...section.bounds };
    const records = [
      ...inSection(level.blocks, section), ...inSection(level.bgos, section),
      ...inSection(level.npcs, section), ...inSection(level.physicalEnvironments, section),
      ...inSection(level.players.filter((player) => player.present), section),
    ];
    for (const item of records) {
      includeBounds(bounds, { left: item.x, top: item.y,
        right: item.x + (item.width ?? TILE), bottom: item.y + (item.height ?? TILE) });
    }
    return padded(bounds);
  }
  const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const item of [...level.blocks, ...level.bgos, ...level.npcs, ...level.physicalEnvironments,
    ...level.players.filter((player) => player.present)]) {
    includeBounds(bounds, { left: item.x, top: item.y,
      right: item.x + (item.width ?? TILE), bottom: item.y + (item.height ?? TILE) });
  }
  return padded(bounds);
}

export function worldBounds(world) {
  const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  const add = (item, size = TILE) => includeBounds(bounds, { left: item.x, top: item.y, right: item.x + size, bottom: item.y + size });
  for (const item of [...world.tiles, ...world.scenery, ...world.paths, ...world.levels, ...world.music]) add(item, item.file ? 64 : TILE);
  if (!Number.isFinite(bounds.left)) return { left: 0, top: 0, right: 668, bottom: 404 };
  return padded(bounds, TILE);
}

export function fitTransform(bounds, width, height, padding = 16) {
  const worldWidth = Math.max(1, bounds.right - bounds.left);
  const worldHeight = Math.max(1, bounds.bottom - bounds.top);
  const scale = Math.min((width - padding * 2) / worldWidth, (height - padding * 2) / worldHeight);
  return { scale, x: (width - worldWidth * scale) / 2 - bounds.left * scale,
    y: (height - worldHeight * scale) / 2 - bounds.top * scale };
}

function applyTransform(ctx, transform) {
  ctx.translate(transform.x, transform.y);
  ctx.scale(transform.scale, transform.scale);
}

function imageFor(images, type, id) {
  return images?.[`${type}:${id}`] ?? null;
}

function drawSprite(ctx, image, x, y, width, height, color) {
  if (image && image.complete !== false && (image.naturalWidth === undefined || image.naturalWidth > 0)) {
    ctx.drawImage(image, x, y, width, height);
  } else {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, Math.max(0, width - 1), Math.max(0, height - 1));
  }
}

function label(ctx, text, x, y, scale, color = '#fff') {
  ctx.fillStyle = color;
  ctx.font = `${Math.max(8, 12 / scale)}px sans-serif`;
  ctx.fillText(text, x, y);
}

export function renderWorld(ctx, world, { width = 800, height = 600, images = {} } = {}) {
  const bounds = worldBounds(world);
  const transform = fitTransform(bounds, width, height);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#101b2d';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  applyTransform(ctx, transform);
  for (const tile of world.tiles) drawSprite(ctx, imageFor(images, 'tile', tile.id), tile.x, tile.y, TILE, TILE, '#38745a');
  for (const scenery of world.scenery) drawSprite(ctx, imageFor(images, 'scenery', scenery.id), scenery.x, scenery.y, TILE, TILE, '#6b8f4e');
  for (const path of world.paths) drawSprite(ctx, imageFor(images, 'path', path.id), path.x, path.y, TILE, TILE, '#b58a55');
  for (const music of world.music) drawSprite(ctx, null, music.x, music.y, 24, 24, '#8b5cf6');
  for (const box of world.levels) {
    const color = box.gameStart ? '#ffc93d' : '#e8edff';
    drawSprite(ctx, imageFor(images, 'level', box.id), box.x, box.y, 64, 64, color);
    if (box.gameStart) label(ctx, box.title || box.file || `#${box.id}`, box.x, box.y - 5, transform.scale, color);
  }
  ctx.restore();
  return { bounds, transform, counts: { tiles: world.tiles.length, scenery: world.scenery.length, paths: world.paths.length, levels: world.levels.length } };
}

export function renderLevel(ctx, level, { width = 800, height = 600, images = {}, sectionId = null } = {}) {
  const section = levelSection(level, sectionId);
  const bounds = levelBounds(level, { sectionId: section?.id ?? null });
  const transform = fitTransform(bounds, width, height);
  ctx.clearRect(0, 0, width, height);
  const backgroundSection = section ?? level.sections.find((item) => item.background > 0);
  ctx.fillStyle = backgroundSection ? `#${backgroundSection.backgroundColor.toString(16).padStart(6, '0')}` : '#17243a';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  applyTransform(ctx, transform);
  const water = inSection(level.physicalEnvironments, section);
  const bgos = inSection(level.bgos, section);
  const blocks = inSection(level.blocks, section);
  const npcs = inSection(level.npcs, section);
  const players = inSection(level.players.filter((player) => player.present), section);
  for (const item of water) {
    ctx.fillStyle = item.quicksand ? 'rgba(190,150,70,.35)' : 'rgba(40,130,220,.35)';
    ctx.fillRect(item.x, item.y, item.width, item.height);
  }
  for (const item of bgos) drawSprite(ctx, imageFor(images, 'bgo', item.id), item.x, item.y, TILE, TILE, '#6b8f4e');
  for (const item of blocks) drawSprite(ctx, imageFor(images, 'block', item.id), item.x, item.y, item.width, item.height, item.invisible ? 'rgba(255,255,255,.12)' : '#b58a55');
  for (const item of npcs) drawSprite(ctx, imageFor(images, 'npc', item.id), item.x, item.y, TILE, TILE, item.friendly ? '#62d6a4' : '#e76f51');
  for (const item of players) {
    ctx.fillStyle = item.id === 1 ? '#ffc93d' : '#62d6a4';
    ctx.fillRect(item.x, item.y, item.width, item.height);
  }
  ctx.restore();
  return { bounds, transform, sectionId: section?.id ?? null,
    counts: { blocks: level.blocks.length, bgos: level.bgos.length, npcs: level.npcs.length, water: level.physicalEnvironments.length },
    visibleCounts: { blocks: blocks.length, bgos: bgos.length, npcs: npcs.length, water: water.length, players: players.length } };
}
