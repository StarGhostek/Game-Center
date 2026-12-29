# SMBX64 / SMBX2-inspired foundation

This directory contains non-executing SMBX64 readers and a structural browser preview for the local **The Invasion 2** episode. It is not a complete SMBX2 engine and does not execute Lua/LunaLua, emulate gameplay, or provide editors/save/export.

## Modules

- `csv.js`, `level.js`, `world.js`: SMBX64 CSV-based level and world readers.
- `ini.js`: INI reader with numeric and boolean helpers.
- `assets.js`: asset inventory, SMBX image naming, level overrides, and audio resolution.
- `renderer.js`: Canvas structural renderers with placeholders for unavailable graphics.
- `launcher.js`: same-origin fixture loading and local `.lvl`/`.wld` file import.
- `data/episode-manifest.json`: generated inventory for all 73 levels and `world.wld`.
- `data/fixtures/`: small bundled demo (two levels, world, and scoped graphics), not the complete episode asset pack.

## Asset rules

- Blocks: `graphics/blocks/block-N.png`.
- BGOs: `graphics/background/background-N.png`.
- Section backgrounds: `graphics/background2/background2-N.png`.
- NPCs: `graphics/npc/npc-N.png`.
- A level folder such as `level0/block-8.gif` overrides the global file with the same type and ID.
- Music and sound metadata comes from `music.ini` and `sounds.ini`; OGG is marked browser-playable, while SPC/NSF requires conversion or a decoder.

The full manifest records requirements even when an asset has not been downloaded. `remote` means an inventory requirement, not a verified browser asset. The first-two-level block slice and the known `level0`/`level1` GIF overrides are cached; the complete 73-level graphic and audio packs are not. Remote overrides in other level folders still need inventory/reconciliation before relying on global fallback for the complete episode.

## Commands

```sh
npm test
npm run test:episode       # requires the local google_drive episode cache
node scripts/build-manifest.js
```

The manifest generator recursively indexes the local cache and writes `smbx/data/episode-manifest.json` by default. The preview is served as static files from the repository root; no backend or script execution is required.

For the official TheXTech WASM compatibility preview, see [../THEXTECH.md](../THEXTECH.md). The local launcher can preload original SMBX64 episode files; it does not make the structural Canvas preview a gameplay engine or clear asset redistribution rights.
