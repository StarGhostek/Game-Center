import fs from 'node:fs';
import path from 'node:path';
import { parseLevel } from '../smbx/level.js';
import { parseWorld } from '../smbx/world.js';
import { parseINI } from '../smbx/ini.js';
import { createEpisodeManifest } from '../smbx/assets.js';

const directory = path.resolve(process.argv[2] ?? 'google_drive');
const output = path.resolve(process.argv[3] ?? 'smbx/data/episode-manifest.json');
if (!fs.existsSync(directory)) {
  console.error(`Episode directory not found: ${directory}`);
  process.exit(2);
}

function walkFiles(root, prefix = '') {
  const result = [];
  for (const entry of fs.readdirSync(path.join(root, prefix), { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) result.push(...walkFiles(root, relative));
    else if (entry.isFile()) result.push(relative);
  }
  return result.sort();
}
const localFiles = walkFiles(directory);
const levels = localFiles.filter((file) => !file.includes('/') && file.endsWith('.lvl')).sort().map((file) =>
  parseLevel(fs.readFileSync(path.join(directory, file), 'utf8'), { filename: file }));
const world = parseWorld(fs.readFileSync(path.join(directory, 'world.wld'), 'utf8'), { filename: 'world.wld' });

function audioEntries(iniPath, kind) {
  const trackedPath = path.resolve('smbx/data/config', path.basename(iniPath));
  const sourcePath = fs.existsSync(iniPath) ? iniPath : trackedPath;
  if (!fs.existsSync(sourcePath)) return [];
  const ini = parseINI(fs.readFileSync(sourcePath, 'utf8'));
  const entries = [];
  for (const [section, values] of Object.entries(ini)) {
    const match = section.match(/^(world|level|special)-music-(\d+)$/) || (kind === 'sound' ? section.match(/^sound-(\d+)$/) : null);
    if (!match) continue;
    const id = Number(kind === 'sound' ? match[1] : match[2]);
    const scope = kind === 'sound' ? 'sound' : match[1];
    const file = values.file ?? '';
    const sourceFile = file.split('|')[0];
    const assetPath = `audio/${kind === 'sound' ? 'sounds' : 'music'}/${sourceFile}`;
    const localPath = localFiles.includes(assetPath) ? assetPath : localFiles.includes(sourceFile) ? sourceFile : null;
    entries.push({ id, scope, name: values.name ?? '', file, sourceFile, path: assetPath,
      browserPlayable: /\.(ogg|mp3|wav|m4a|aac|flac)$/i.test(sourceFile),
      local: Boolean(localPath), localPath });
  }
  return entries.sort((a, b) => a.scope.localeCompare(b.scope) || a.id - b.id);
}

const music = audioEntries(path.join(directory, 'music.ini'), 'music');
const sounds = audioEntries(path.join(directory, 'sounds.ini'), 'sound');
const manifest = createEpisodeManifest({
  episode: { id: 'the-invasion-2', title: world.title, engine: 'SMBX2 / SMBX64' },
  levels, world, music, sounds,
  source: {
    drive: {
      episodeFolderId: '1HXkizowEGL5CXODoEm1eHLiqM05J0Ngf',
      worldFileId: '1lXiZU5oM3R8sBEpNDy83qoYHbJxfbnmT',
      configFolderId: '1h8uL18zj2OO7dIJFIlFkGnMtLsn45qav',
      dataFolderId: '16v4aqDcRiK8CAyynUP26vQRnN9XW0Fk3',
      graphicsFolderId: '1wxs40bxRh3upHtRJTQoLF3xSQN0OLGyG',
      musicFolderId: '1HuWbDtXAg1J8Qg21YPG_aPTF64FNaKJO',
      soundFolderId: '109ZOYqJ0cA6JH0y4I3gkbBMsoP9YqTKx',
      // Only folders confirmed by the Drive inventory are listed here.
      levelFolders: {
        level0: '1Jk2k6AQkenq5Lty12_MYV0WCyDCPVauT',
        level1: '1Tt2SxkTX7aHvH66KtjZdDsuQddidAECo',
      },
    },
    localDirectory: 'google_drive',
    localFiles,
  },
});

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Wrote ${output}`);
console.log(JSON.stringify({ levels: levels.length, music: music.length, sounds: sounds.length,
  localFiles: localFiles.length, bytes: fs.statSync(output).size }, null, 2));
