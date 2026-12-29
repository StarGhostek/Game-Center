# Local TheXTech episode launcher

This is a **local compatibility preview**, not a deployed SMBX2 game and not a redistribution license.

It serves the official TheXTech WebAssembly package and can preload an SMBX64 episode directory into the engine's virtual filesystem. Episode files are fetched from the local server only; they are not uploaded to a third party.

## Prepare

Download the official `super-mario-bros-x-thextech-v1.7.4.3-web.tar.gz` release and keep it in the ignored `.cache` directory. Extract it, then start the server with a complete local SMBX64 episode directory:

```sh
mkdir -p .cache/thextech/web
tar -xzf .cache/thextech/runtime.tar.gz -C .cache/thextech/web
node scripts/thextech-server.mjs \
  --runtime .cache/thextech/web/thextech-super-mario-bros-x \
  --episode google_drive
```

For the small checked-in smoke fixture, use `--episode smbx/data/fixtures` instead. The fixture is not the complete 73-level episode.

The server binds to `0.0.0.0` by default. Open:

- `/` — local launcher and licensing warning
- `/game?mode=world` — the episode world
- `/game?mode=play` — direct level0 play test
- `/game?mode=editor` — direct level0 editor test

Add `&sound=0` to disable audio for automated checks. The bootstrap uses TheXTech's `Module.arguments` and `FS_preloadFile`; it does not modify the official WASM binary.

## Audit the package

```sh
node scripts/inspect-thextech-package.mjs \
  --runtime .cache/thextech/web/thextech-super-mario-bros-x \
  --manifest smbx/data/episode-manifest.json \
  --output .cache/thextech/package-report.json
```

The audit reads Emscripten file metadata, parses all packaged LVLX/WLDX records, checks image/audio references, inventories standalone scripts, and compares level counts with the SMBX64 manifest. A mismatch is reported rather than hidden.

The official package's `the invasion 2` LVLX data is **not byte- or content-equivalent** to the Drive SMBX64 source: the current audit reports six count mismatches, including `level0`. Use the original SMBX64 files for the requested episode; do not silently substitute the packaged LVLX version.

## Limits and release gate

- The official engine is an SMBX 1.3/LVLX runtime. SMBX2 and LunaLua compatibility is not established by this launcher.
- A complete Drive episode, all assets, and all scripts still need to be supplied and verified.
- Browser PLAY and world acceptance remain unverified; screenshots and structural tests are not gameplay acceptance.
- The 2026-12-29 filesystem probe observed an in-session editor write (`level0.lvl`: 35156 → 35495 bytes), but reloading restored the original 35156-byte file. Persistent editor saving is therefore **not** accepted. The launcher preloads `/worlds/the invasion 2` into MEMFS; the official engine's IDBFS mounts are `/settings` and `/user`.
- Export behavior remains unverified; no browser download/export path was established.
- The package license restricts use/redistribution of its GFX, Music, and SFX. Engine GPL licensing does not clear those assets. Do not publish this launcher or the episode/assets without explicit redistribution clearance.

## 2026-12-29 diagnostic snapshot

Read-only Drive metadata queries found all 74 non-empty music source filenames and all 91 sound source filenames in their known Drive folders. The current local cache has 252 files and no audio files, while the checked-in manifest lists 264 local paths and stale audio-local flags. These are different inventories: remote presence does not make an asset available locally or establish redistribution rights. See `thextech-direct-evidence/drive-reconciliation.json` and `thextech-direct-evidence/save-reload-report.json` for the bounded checks and their limitations.

Run the self-contained checks with `npm test`. The optional browser smoke script is `scripts/thextech-browser-smoke.cjs` and requires Playwright.
