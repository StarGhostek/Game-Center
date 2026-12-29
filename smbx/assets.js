export const ASSET_TYPES = Object.freeze({
  block: { prefix: 'block', folder: 'graphics/blocks' },
  // SMBX calls BGO images background-N; section backgrounds are background2-N.
  bgo: { prefix: 'background', folder: 'graphics/background' },
  npc: { prefix: 'npc', folder: 'graphics/npc' },
  background: { prefix: 'background2', folder: 'graphics/background2' },
  tile: { prefix: 'tile', folder: 'graphics/tiles' },
  scenery: { prefix: 'scene', folder: 'graphics/scenes' },
  path: { prefix: 'path', folder: 'graphics/paths' },
  level: { prefix: 'level', folder: 'graphics/level-icons' },
});

const ids = (values) => [...new Set(values.filter((value) => Number.isInteger(value) && value > 0))].sort((a, b) => a - b);
const unique = (values) => [...new Set(values.filter(Boolean))].sort();

export function imageNames(type, id) {
  const definition = ASSET_TYPES[type];
  if (!definition) throw new Error(`Unknown SMBX asset type: ${type}`);
  const base = `${definition.prefix}-${id}`;
  // SMBX2 libraries use PNG, while older episode overrides commonly use GIF.
  return [`${base}.png`, `${base}.gif`];
}

export function maskNames(type, id) {
  return imageNames(type, id).map((name) => name.replace(/(\.(?:png|gif))$/, 'm$1'));
}

export function collectLevelAssets(level) {
  const music = level.sections.map((section) => section.musicId);
  const sounds = level.events.map((event) => event.soundId);
  for (const event of level.events) {
    for (const settings of event.sectionSettings) music.push(settings.musicId);
  }
  return {
    blocks: ids(level.blocks.map((item) => item.id)),
    bgos: ids(level.bgos.map((item) => item.id)),
    npcs: ids(level.npcs.map((item) => item.id)),
    backgrounds: ids(level.sections.map((section) => section.background)),
    music: ids(music),
    sounds: ids(sounds),
    customMusic: unique(level.sections.map((section) => section.musicFile)),
    layers: unique(level.layers.map((layer) => layer.name)),
    events: unique(level.events.map((event) => event.name)),
  };
}

export function collectWorldAssets(world) {
  return {
    tiles: ids(world.tiles.map((item) => item.id)),
    scenery: ids(world.scenery.map((item) => item.id)),
    paths: ids(world.paths.map((item) => item.id)),
    levels: ids(world.levels.map((item) => item.id)),
    music: ids(world.music.map((item) => item.id)),
  };
}

/**
 * Build a compact, serializable manifest from parsed documents.
 * Audio metadata is supplied separately because it comes from music.ini/sounds.ini.
 */
export function createEpisodeManifest({ episode, levels, world, music = [], sounds = [], source = {} }) {
  const levelEntries = levels.map((level) => {
    const assets = collectLevelAssets(level);
    return {
      file: level.filename,
      title: level.title,
      format: level.version,
      customFolder: level.filename?.replace(/\.lvl$/i, '') ?? null,
      counts: {
        blocks: level.blocks.length, bgos: level.bgos.length, npcs: level.npcs.length,
        warps: level.warps.length, water: level.physicalEnvironments.length,
        layers: level.layers.length, events: level.events.length,
      },
      assets,
    };
  });
  const worldAssets = collectWorldAssets(world);
  const global = {};
  for (const type of ['block', 'bgo', 'npc', 'background']) {
    const key = `${type}s`;
    global[key] = ids(levelEntries.flatMap((level) => level.assets[key]));
  }
  global.tiles = worldAssets.tiles;
  global.scenery = worldAssets.scenery;
  global.paths = worldAssets.paths;
  global.levels = worldAssets.levels;
  return {
    schema: 'smbx-episode-manifest/v1',
    episode,
    source,
    levels: levelEntries,
    world: {
      file: world.filename,
      title: world.title,
      format: world.version,
      introLevel: world.introLevel,
      assets: worldAssets,
      counts: { levels: world.levels.length, tiles: world.tiles.length, scenery: world.scenery.length,
        paths: world.paths.length, music: world.music.length },
    },
    global,
    music,
    sounds,
    limitations: [
      'Structural SMBX64 data only; Lua/LunaLua and gameplay behavior are not implemented by this manifest.',
      'A cached level-local image overrides the global library image with the same type and ID.',
      'Remote overrides in other level folders require inventory and reconciliation before using global fallback.',
      'Remote entries are inventory requirements, not downloaded or verified browser assets.',
      'SPC and NSF music require a decoder/conversion step before browser playback.',
    ],
  };
}

function availableSet(available) {
  if (available instanceof Set) return available;
  if (Array.isArray(available)) return new Set(available);
  if (available && typeof available === 'object') return new Set(Object.keys(available).filter((key) => available[key]));
  return new Set();
}

/** Resolve an image with level-local precedence and explicit availability status. */
export function resolveImage(manifest, type, id, { level = null, available = [] } = {}) {
  const definition = ASSET_TYPES[type];
  if (!definition) throw new Error(`Unknown SMBX asset type: ${type}`);
  const has = availableSet(available);
  const candidates = [];
  if (level) {
    for (const name of imageNames(type, id)) candidates.push({ scope: 'level', level, path: `${level}/${name}`, name });
  }
  for (const name of imageNames(type, id)) candidates.push({ scope: 'global', path: `${definition.folder}/${name}`, name });
  let selected = candidates.find((candidate) => has.has(candidate.path)) ?? null;
  // The download cache is flat; recognize its global files by basename as well.
  if (!selected) {
    const cached = candidates.find((candidate) => candidate.scope === 'global' && has.has(candidate.name));
    if (cached) selected = { ...cached, path: cached.name };
  }
  return { type, id, level, candidates, selected, status: selected ? 'local' : 'remote' };
}

export function resolveAudio(manifest, kind, id, { available = [], scope = null } = {}) {
  const collection = kind === 'music' ? manifest.music : manifest.sounds;
  const entry = collection.find((item) => item.id === id && (scope ? item.scope === scope : kind !== 'music' || item.scope === 'level'));
  if (!entry) return { kind, id, status: 'missing', entry: null };
  const file = entry.file?.split('|')[0] ?? '';
  const path = entry.path ?? `audio/${kind === 'sound' ? 'sounds' : 'music'}/${file}`;
  const has = availableSet(available).has(path) || availableSet(available).has(file);
  const browserPlayable = /\.(ogg|mp3|wav|m4a|aac|flac)$/i.test(file);
  return { kind, id, entry, path, status: has ? 'local' : 'remote', browserPlayable };
}
