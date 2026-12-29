import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EPISODE_ROOT = '/worlds/the invasion 2';
const DEFAULT_LEVEL = 'level0';
const DEFAULT_WORLD = 'world';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.wasm': 'application/wasm',
  '.data': 'application/octet-stream', '.png': 'image/png', '.gif': 'image/gif',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon',
  '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8', '.ini': 'text/plain; charset=utf-8',
  '.lvl': 'application/octet-stream', '.lvlx': 'application/octet-stream',
  '.wld': 'application/octet-stream', '.wldx': 'application/octet-stream',
};

function argument(name, fallback = null) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

function safeRelative(value) {
  const normalized = value.replaceAll('\\', '/').replace(/^\/+/, '');
  if (!normalized || normalized.split('/').some((part) => !part || part === '.' || part === '..')) return null;
  return normalized;
}

async function walk(root, relative = '') {
  const result = [];
  const directory = path.join(root, relative);
  for (const entry of await fsp.readdir(directory, { withFileTypes: true })) {
    const child = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) result.push(...await walk(root, child));
    else if (entry.isFile()) result.push(child);
  }
  return result.sort();
}

/** Map an SMBX episode directory to paths in TheXTech's virtual filesystem. */
export async function episodeManifest(episodeDirectory) {
  const root = path.resolve(episodeDirectory);
  const files = await walk(root);
  const entries = [];
  const directories = new Set();
  for (const relative of files) {
    const clean = safeRelative(relative);
    if (!clean) continue;
    let virtual;
    if (/^graphics\//.test(clean)) {
      // TheXTech uses singular engine directories; SMBX episode exports often use plural names.
      const graphicsDirectories = {
        'graphics/blocks': 'graphics/block', 'graphics/tiles': 'graphics/tile',
        'graphics/scenes': 'graphics/scene', 'graphics/paths': 'graphics/path',
        'graphics/level-icons': 'graphics/level',
      };
      const [first, second, ...rest] = clean.split('/');
      const mapped = graphicsDirectories[`${first}/${second}`];
      virtual = mapped ? `/${[mapped, ...rest].join('/')}` : `/${clean}`;
    } else if (/^(music|sound)\//.test(clean)) {
      virtual = `/${clean}`;
    } else if (/^audio\/music\//.test(clean)) {
      virtual = `/music/${clean.slice('audio/music/'.length)}`;
    } else if (/^audio\/sounds?\//.test(clean)) {
      virtual = `/sound/${clean.replace(/^audio\/sounds?\//, '')}`;
    } else {
      virtual = `${EPISODE_ROOT}/${clean}`;
    }
    const parts = virtual.split('/').filter(Boolean);
    for (let i = 1; i < parts.length; i += 1) directories.add(parts.slice(0, i).join('/'));
    entries.push({ relative: clean, virtual, url: `/episode/${encodeURIComponent(clean)}` });
  }
  return { root, files: entries, directories: [...directories].sort() };
}

function bootstrapSource(manifest) {
  const config = {
    episodeRoot: EPISODE_ROOT,
    files: manifest.files.map(({ virtual, url }) => ({ virtual, url })),
    directories: manifest.directories,
  };
  return `(() => {
  const config = ${JSON.stringify(config)};
  const params = new URLSearchParams(location.search);
  const mode = params.get('mode') || 'menu';
  const has = (name) => config.files.some((file) => file.virtual === config.episodeRoot + '/' + name);
  const levelName = has('level0.lvl') ? 'level0.lvl' : 'level0.lvlx';
  const worldName = has('world.wld') ? 'world.wld' : 'world.wldx';
  const defaultFile = mode === 'world' ? config.episodeRoot + '/' + worldName : config.episodeRoot + '/' + levelName;
  const requested = params.get('file');
  const file = requested || defaultFile;
  const validFile = /^\\/worlds\\/the invasion 2\\/[A-Za-z0-9 _.-]+\\.(?:lvl|lvlx|wld|wldx)$/.test(file) && !file.includes('..');
  let args = [];
  if (mode === 'play' || mode === 'editor') args = [validFile ? file : defaultFile];
  if (mode === 'world') args = [config.episodeRoot + '/' + worldName];
  if (mode === 'editor') args.push('--editor');
  if (params.get('sound') === '0') args.push('--no-sound');
  Module.arguments = args;
  if (config.files.length) {
    // This callback is registered before smbx.js evaluates its embedded data
    // loader. Install the readiness hook first, then let that loader create the
    // packaged filesystem. Loading episode files concurrently with it causes
    // duplicate FS nodes and leaves Emscripten's dependency count stuck.
    Module.preRun.push(() => {
      const removeRunDependency = Module.removeRunDependency;
      let markPackagedDataReady;
      const packagedDataReady = new Promise((resolve) => { markPackagedDataReady = resolve; });
      Module.removeRunDependency = (id) => {
        const result = removeRunDependency(id);
        if (String(id).endsWith('/smbx.data')) markPackagedDataReady();
        return result;
      };
      Module.episodeLoad = { status: 'waiting-for-packaged-data', files: config.files.length };
      Module.addRunDependency('local-episode-files');
      packagedDataReady.then(async () => {
        try {
          for (const directory of config.directories) {
            const parts = directory.split('/');
            let parent = '';
            for (const part of parts) {
              try { Module.FS_createPath(parent || '/', part, true, true); } catch (_) { /* already present */ }
              parent += '/' + part;
            }
          }
          for (const file of config.files) {
            const response = await fetch(file.url, { cache: 'no-store' });
            if (!response.ok) throw new Error(response.status + ': ' + file.url);
            const bytes = new Uint8Array(await response.arrayBuffer());
            const slash = file.virtual.lastIndexOf('/');
            const parent = file.virtual.slice(0, slash) || '/';
            const name = file.virtual.slice(slash + 1);
            // The packaged episode is a fallback, not a reason to fail when
            // an original SMBX64 file deliberately replaces the same path.
            try { Module.FS_unlink(file.virtual); } catch (_) { /* not packaged */ }
            Module.FS_createDataFile(parent, name, bytes, true, true, true);
          }
          Module.episodeLoad = { status: 'loaded', files: config.files.length };
        } catch (error) {
          Module.episodeLoad = { status: 'error', error: String(error.stack || error), files: config.files.length };
          console.error('Could not preload episode files', error);
        } finally {
          Module.removeRunDependency('local-episode-files');
        }
      }).catch((error) => {
        Module.episodeLoad = { status: 'error', error: String(error.stack || error), files: config.files.length };
        console.error('Could not preload episode files', error);
        Module.removeRunDependency('local-episode-files');
      });
    });
  }
})();`;
}

function landingPage(manifest) {
  const count = manifest.files.length;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>TheXTech local episode launcher</title>
  <style>body{font:16px system-ui,sans-serif;max-width:760px;margin:3rem auto;padding:0 1rem;background:#111827;color:#e5e7eb}a{display:block;padding:.8rem;margin:.5rem 0;background:#1f2937;color:#93c5fd;text-decoration:none;border-radius:.4rem}small{color:#9ca3af}</style>
  <h1>TheXTech local episode launcher</h1><p>Official TheXTech WASM + local SMBX64 episode files.</p>
  <p><small>${count} local episode file(s) will be preloaded into the virtual filesystem. No files are uploaded.</small></p>
  <a href="/game?mode=world">Play the episode world</a><a href="/game?mode=play">Test level0 directly</a><a href="/game?mode=editor">Open level0 in the editor</a>
  <p><small>Local compatibility preview only. The official package's asset license does not grant redistribution permission; do not deploy this launcher or its assets without clearance.</small></p></html>`;
}

function contentType(file) {
  return MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
}

function safeRuntimePath(root, urlPath) {
  const relative = safeRelative(decodeURIComponent(urlPath));
  if (!relative) return null;
  const resolved = path.resolve(root, relative);
  return resolved === root || resolved.startsWith(root + path.sep) ? resolved : null;
}

export function createTheXTechServer({ runtimeDirectory, episodeDirectory = null }) {
  const runtimeRoot = path.resolve(runtimeDirectory);
  if (!fs.existsSync(path.join(runtimeRoot, 'smbx.js')) || !fs.existsSync(path.join(runtimeRoot, 'smbx.data'))) {
    throw new Error(`Not a TheXTech web package: ${runtimeRoot}`);
  }
  const manifestPromise = episodeDirectory ? episodeManifest(episodeDirectory) : Promise.resolve({ files: [], directories: [] });
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      const manifest = await manifestPromise;
      if (url.pathname === '/') {
        response.writeHead(200, { 'content-type': MIME['.html'] }); response.end(landingPage(manifest)); return;
      }
      if (url.pathname === '/launcher-bootstrap.js') {
        response.writeHead(200, { 'content-type': MIME['.js'], 'cache-control': 'no-store' });
        response.end(bootstrapSource(manifest)); return;
      }
      if (url.pathname === '/game/') {
        response.writeHead(302, { location: '/game' }); response.end(); return;
      }
      if (url.pathname === '/game') {
        const original = await fsp.readFile(path.join(runtimeRoot, 'index.html'), 'utf8');
        const html = original
          .replace(/navigator\.serviceWorker\.register\("sw\.js"\)/, '/* local launcher: service worker disabled */')
          .replace('<script async src=smbx.js></script>', '<script src="/launcher-bootstrap.js"></script><script async src=smbx.js></script>');
        response.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store' }); response.end(html); return;
      }
      if (url.pathname.startsWith('/episode/')) {
        const relative = safeRelative(decodeURIComponent(url.pathname.slice('/episode/'.length)));
        const entry = relative && manifest.files.find((file) => file.relative === relative);
        if (!entry) { response.writeHead(404); response.end('Unknown episode file'); return; }
        const data = await fsp.readFile(path.join(manifest.root, entry.relative));
        response.writeHead(200, { 'content-type': contentType(entry.relative), 'content-length': data.length, 'cache-control': 'no-store' });
        response.end(data); return;
      }
      const filename = safeRuntimePath(runtimeRoot, url.pathname === '/' ? 'index.html' : url.pathname);
      if (!filename || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) { response.writeHead(404); response.end('Not found'); return; }
      const data = await fsp.readFile(filename);
      response.writeHead(200, { 'content-type': contentType(filename), 'content-length': data.length, 'cache-control': 'no-cache' });
      response.end(data);
    } catch (error) {
      response.writeHead(500, { 'content-type': 'text/plain' }); response.end(String(error.stack || error));
    }
  });
  return { server, manifest: manifestPromise };
}

async function main() {
  const runtime = argument('runtime') || process.env.THEXTECH_RUNTIME || path.resolve('.cache/thextech/web/thextech-super-mario-bros-x');
  const episode = argument('episode');
  const port = Number(argument('port', process.env.PORT || 8080));
  const host = argument('host', '0.0.0.0');
  const { server, manifest } = createTheXTechServer({ runtimeDirectory: runtime, episodeDirectory: episode });
  const files = (await manifest).files;
  server.listen(port, host, () => console.log(`TheXTech launcher: http://${host}:${port}/ (${files.length} episode files)`));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((error) => { console.error(error); process.exitCode = 1; });
