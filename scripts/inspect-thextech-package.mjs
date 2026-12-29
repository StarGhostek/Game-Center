import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePge } from '../smbx/pge.js';
import { parseINI } from '../smbx/ini.js';

const EPISODE = '/worlds/the invasion 2/';
const argument = (name, fallback = null) => {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : fallback;
};

export function readPackage(runtimeDirectory) {
  const root = path.resolve(runtimeDirectory);
  const javascript = fs.readFileSync(path.join(root, 'smbx.js'), 'utf8');
  const data = fs.readFileSync(path.join(root, 'smbx.data'));
  const pattern = /\{filename:"((?:[^"\\]|\\.)*)",start:(\d+),end:(\d+)\}/g;
  const entries = [];
  const byName = new Map();
  for (const match of javascript.matchAll(pattern)) {
    const name = JSON.parse(`"${match[1]}"`);
    const start = Number(match[2]);
    const end = Number(match[3]);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || end > data.length) {
      throw new Error(`Invalid package offset for ${name}: ${start}..${end}`);
    }
    const entry = { name, start, end };
    entries.push(entry);
    byName.set(name, entry);
  }
  if (!entries.length) throw new Error('No Emscripten file metadata found in smbx.js');
  return {
    root, data, entries, byName,
    read(name) { const entry = byName.get(name); return entry ? data.subarray(entry.start, entry.end) : null; },
    text(name) { return this.read(name)?.toString('utf8') ?? null; },
    has(name) { return byName.has(name); },
  };
}

function imageCandidates(levelName, type, id) {
  const definitions = {
    blocks: ['block', '/graphics/block'], bgos: ['background', '/graphics/background'],
    npcs: ['npc', '/graphics/npc'], backgrounds: ['background2', '/graphics/background2'],
    tiles: ['tile', '/graphics/tile'], scenery: ['scene', '/graphics/scene'],
    paths: ['path', '/graphics/path'], levels: ['level', '/graphics/level'],
  };
  const [stem, globalDirectory] = definitions[type];
  const base = levelName.replace(/\.lvlx$/i, '');
  const names = [`${stem}-${id}.png`, `${stem}-${id}.gif`];
  const candidates = [];
  for (const name of names) candidates.push(`${EPISODE}${base}/${name}`, `${EPISODE}${name}`, `${globalDirectory}/${name}`);
  return candidates;
}

function checkImages(pkg, levels, world) {
  const missing = [];
  let checked = 0;
  const check = (levelName, type, ids) => {
    for (const id of ids) {
      if (!Number.isInteger(id) || id <= 0) continue;
      checked += 1;
      const candidates = imageCandidates(levelName, type, id);
      if (!candidates.some((candidate) => pkg.has(candidate))) missing.push({ level: levelName, type, id, candidates });
    }
  };
  for (const level of levels) for (const type of ['blocks', 'bgos', 'npcs', 'backgrounds']) check(level.filename, type, level.assets[type]);
  if (world) for (const type of ['tiles', 'scenery', 'paths', 'levels']) check('world.wldx', type, world.assets[type]);
  const byType = {};
  for (const item of missing) byType[item.type] = (byType[item.type] || 0) + 1;
  return { checked, missingCount: missing.length, missingByType: byType, missingSamples: missing.slice(0, 40) };
}

function checkAudio(pkg) {
  const entries = [];
  const missing = [];
  let placeholders = 0;
  const inspectIni = (name, kind) => {
    const source = pkg.text(name);
    if (!source) return;
    const ini = parseINI(source);
    for (const [section, values] of Object.entries(ini)) {
      if (kind === 'music' && !/music-\d+$/.test(section)) continue;
      if (kind === 'sound' && !/^sound-\d+$/.test(section)) continue;
      const file = String(values.file || '').split('|')[0];
      if (!file) continue;
      if (file.toLowerCase() === 'dummy') { placeholders += 1; continue; }
      entries.push({ ini: name, section, file });
      const clean = file.replace(/^\/+/, '');
      const basename = clean.split('/').pop();
      const candidates = [clean, `music/${clean}`, `sound/${clean}`, `music/${basename}`, `sound/${basename}`,
        `${EPISODE}${clean}`, `${EPISODE}${basename}`];
      if (!candidates.some((candidate) => pkg.has(`/${candidate}`))) missing.push({ ini: name, section, file, candidates });
    }
  };
  inspectIni('/music.ini', 'music');
  inspectIni('/sounds.ini', 'sound');
  inspectIni(`${EPISODE}sounds.ini`, 'sound');
  for (const name of pkg.entries.map((entry) => entry.name)) {
    if (name !== `${EPISODE}sounds.ini` && name.startsWith(EPISODE) && name.endsWith('/sounds.ini')) inspectIni(name, 'sound');
  }
  return { entries: entries.length, placeholders, missingCount: missing.length, missingSamples: missing.slice(0, 40) };
}

export function inspectPackage(runtimeDirectory, { manifestPath = null } = {}) {
  const pkg = readPackage(runtimeDirectory);
  const episodeEntries = pkg.entries.filter((entry) => entry.name.startsWith(EPISODE));
  const levelNames = episodeEntries.map((entry) => entry.name).filter((name) => name.endsWith('.lvlx')).sort();
  const levels = [];
  const errors = [];
  for (const name of levelNames) {
    try { levels.push(parsePge(pkg.text(name), { filename: name })); }
    catch (error) { errors.push({ file: name, error: error.message }); }
  }
  const worldName = `${EPISODE}world.wldx`;
  let world = null;
  if (pkg.has(worldName)) {
    try { world = parsePge(pkg.text(worldName), { filename: worldName }); }
    catch (error) { errors.push({ file: worldName, error: error.message }); }
  }
  const manifest = manifestPath ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : null;
  const expected = new Map((manifest?.levels || []).map((entry) => [entry.file.replace(/\.lvl$/i, '.lvlx'), entry.counts]));
  const mismatches = [];
  const totals = {};
  for (const level of levels) {
    const shortName = level.filename.slice(EPISODE.length);
    for (const key of ['blocks', 'bgos', 'npcs', 'warps', 'water', 'layers', 'events']) {
      totals[key] = (totals[key] || 0) + level.counts[key];
      const wanted = expected.get(shortName)?.[key];
      if (wanted !== undefined && wanted !== level.counts[key]) mismatches.push({ file: shortName, key, expected: wanted, actual: level.counts[key] });
    }
  }
  const scriptFiles = episodeEntries.map((entry) => entry.name).filter((name) => /\.(?:lua|dll|exe)$/i.test(name));
  const textReferences = [];
  for (const entry of episodeEntries) {
    if (!/\.(?:txt|ini|lvlx|wldx|json)$/i.test(entry.name)) continue;
    const source = pkg.text(entry.name) || '';
    if (/lunalua|lunadll|\blua\b/i.test(source)) textReferences.push(entry.name);
  }
  return {
    runtime: { directory: pkg.root, entries: pkg.entries.length, bytes: pkg.data.length },
    episode: { root: EPISODE, files: episodeEntries.length, levels: levelNames.length,
      worlds: episodeEntries.filter((entry) => entry.name.endsWith('.wldx')).length, totals, parseErrors: errors },
    world: world ? { title: world.title, introLevel: world.introLevel, counts: world.worldCounts } : null,
    manifestComparison: manifest ? { mismatches, mismatchCount: mismatches.length } : null,
    images: checkImages(pkg, levels, world), audio: checkAudio(pkg),
    scripts: { standaloneFiles: scriptFiles, textReferences },
    rights: { clearance: 'unresolved', note: 'Package possession and engine GPL licensing do not grant redistribution rights for episode graphics, music, or sound.' },
  };
}

async function main() {
  const runtime = argument('runtime') || process.env.THEXTECH_RUNTIME || '.cache/thextech/web/thextech-super-mario-bros-x';
  const manifest = argument('manifest', 'smbx/data/episode-manifest.json');
  const output = argument('output', '.cache/thextech/package-report.json');
  const report = inspectPackage(runtime, { manifestPath: manifest });
  fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
  fs.writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ output, runtime: report.runtime, episode: report.episode,
    manifestComparison: report.manifestComparison, images: { checked: report.images.checked, missingCount: report.images.missingCount },
    audio: { entries: report.audio.entries, missingCount: report.audio.missingCount }, scripts: report.scripts }, null, 2));
  if (process.argv.includes('--strict') && (report.manifestComparison?.mismatchCount || report.episode.parseErrors.length)) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((error) => { console.error(error); process.exitCode = 1; });
