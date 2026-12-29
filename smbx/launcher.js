import { parseLevel } from './level.js';
import { parseWorld } from './world.js';

async function responseText(response, url) {
  if (!response.ok) throw new Error(`Could not load ${url}: HTTP ${response.status}`);
  return response.text();
}

/** Browser/Node-neutral loading boundary for the preview and future launcher. */
export class EpisodeLauncher {
  constructor({ fetchImpl = globalThis.fetch, fixtureBase = 'smbx/data/fixtures/', manifestUrl = 'smbx/data/episode-manifest.json' } = {}) {
    if (typeof fetchImpl !== 'function') throw new Error('A fetch implementation is required');
    this.fetchImpl = fetchImpl === globalThis.fetch ? globalThis.fetch.bind(globalThis) : fetchImpl;
    this.fixtureBase = fixtureBase;
    this.manifestUrl = manifestUrl;
  }

  async text(url) {
    return responseText(await this.fetchImpl(url), url);
  }

  async json(url) {
    const response = await this.fetchImpl(url);
    if (!response.ok) throw new Error(`Could not load ${url}: HTTP ${response.status}`);
    return response.json();
  }

  async loadBundled() {
    const [worldText, level0Text, level1Text, manifest] = await Promise.all([
      this.text(`${this.fixtureBase}world.wld`),
      this.text(`${this.fixtureBase}level0.lvl`),
      this.text(`${this.fixtureBase}level1.lvl`),
      this.json(this.manifestUrl),
    ]);
    return {
      world: parseWorld(worldText, { filename: 'world.wld' }),
      levels: [parseLevel(level0Text, { filename: 'level0.lvl' }), parseLevel(level1Text, { filename: 'level1.lvl' })],
      manifest,
      source: 'bundled-fixtures',
    };
  }

  /** Import user-selected .wld/.lvl files without uploading them anywhere. */
  async importFiles(files) {
    const worldFiles = [];
    const levelFiles = [];
    for (const file of files) {
      const text = await file.text();
      if (/\.wld$/i.test(file.name)) worldFiles.push(parseWorld(text, { filename: file.name }));
      else if (/\.lvl$/i.test(file.name)) levelFiles.push(parseLevel(text, { filename: file.name }));
      else throw new Error(`Unsupported file type: ${file.name}`);
    }
    if (!worldFiles.length && !levelFiles.length) throw new Error('Select at least one .wld or .lvl file');
    return { world: worldFiles[0] ?? null, levels: levelFiles, source: 'user-import' };
  }

  /** Return a same-origin fixture URL only when the manifest says an image is cached. */
  assetURL(manifest, resolution) {
    if (!resolution?.selected) return null;
    const path = resolution.selected.path;
    if (path.startsWith('audio/')) return null; // Large audio cache is intentionally not bundled.
    return `${this.fixtureBase}${path}`;
  }
}
