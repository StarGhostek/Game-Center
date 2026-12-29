import { EpisodeLauncher } from '../smbx/launcher.js';
import { renderLevel as drawLevel, renderWorld as drawWorld } from '../smbx/renderer.js';
import { collectLevelAssets, resolveAudio, resolveImage } from '../smbx/assets.js';
import { levelSection } from '../smbx/renderer.js';

const $ = (id) => document.getElementById(id);
const launcher = new EpisodeLauncher();
const state = { world: null, levels: [], manifest: null, source: null, selected: 0, selectedSection: null, images: new Map(), renderToken: 0 };
const imageTypes = { blocks: 'block', bgos: 'bgo', npcs: 'npc', backgrounds: 'background' };

function status(message, error = false) {
  $('status').textContent = message;
  $('status').classList.toggle('error', error);
}

function article(title, lines = []) {
  const element = document.createElement('article');
  const heading = document.createElement('h3');
  heading.textContent = title;
  element.append(heading);
  for (const line of lines) {
    const paragraph = document.createElement('p');
    paragraph.textContent = line;
    element.append(paragraph);
  }
  return element;
}

function listArticle(title, values, empty = 'Brak wpisów') {
  const element = document.createElement('article');
  const heading = document.createElement('h3');
  heading.textContent = title;
  element.append(heading);
  if (!values.length) {
    const paragraph = document.createElement('p');
    paragraph.textContent = empty;
    element.append(paragraph);
    return element;
  }
  const list = document.createElement('ul');
  for (const value of values) {
    const item = document.createElement('li');
    item.textContent = String(value);
    list.append(item);
  }
  element.append(list);
  return element;
}

function loadImage(url) {
  if (state.images.has(url)) return state.images.get(url);
  const promise = new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
  state.images.set(url, promise);
  return promise;
}

async function imagesForLevel(level) {
  if (!state.manifest || state.source === 'user-import') return {};
  const assets = collectLevelAssets(level);
  const available = state.manifest.source.localFiles ?? [];
  const customFolder = level.filename.replace(/\.lvl$/i, '');
  const requests = [];
  const images = {};
  for (const [collection, type] of Object.entries(imageTypes)) {
    const ids = assets[collection];
    for (const id of ids) {
      const resolution = resolveImage(state.manifest, type, id, { level: customFolder, available });
      const url = launcher.assetURL(state.manifest, resolution);
      if (!url) continue;
      requests.push(loadImage(url).then((image) => {
        if (image) images[`${type}:${id}`] = image;
      }));
    }
  }
  await Promise.all(requests);
  return images;
}

function updateStats() {
  $('stat-world').textContent = state.world ? `fmt ${state.world.version}` : '—';
  $('stat-levels').textContent = state.levels.length || (state.manifest?.levels.length ?? '—');
  const level = state.levels[state.selected];
  $('stat-blocks').textContent = level ? level.blocks.length.toLocaleString('pl-PL') : '—';
  const localImages = state.source === 'user-import' ? 0 : (state.manifest?.source.localFiles.filter((file) => file.startsWith('graphics/') || /^level\d+\//.test(file)).length ?? 0);
  $('stat-assets').textContent = localImages.toLocaleString('pl-PL');
}

function renderWorldView() {
  if (!state.world) return;
  const canvas = $('world-canvas');
  const result = drawWorld(canvas.getContext('2d'), state.world, { width: canvas.width, height: canvas.height });
  $('world-subtitle').textContent = `${state.world.title} · ${result.counts.levels} pól poziomów · placeholdery dla niepobranych grafik`;
  $('world-format').textContent = `WLD fmt ${state.world.version}`;
  $('world-details').replaceChildren(
    article('Początek gry', [state.world.levels.find((box) => box.gameStart)?.title ?? 'Brak zaznaczonego startu']),
    article('Zawartość mapy', [`Tile’e: ${result.counts.tiles}`, `Scenery: ${result.counts.scenery}`, `Ścieżki: ${result.counts.paths}`, `Pola muzyki: ${state.world.music.length}`]),
    listArticle('Pola poziomów', state.world.levels.slice(0, 12).map((box) => `${box.title || box.file} [${box.file}]`)),
  );
}

function populateSections(level) {
  const select = $('section-select');
  select.replaceChildren();
  const sections = level.sections.filter((section) => {
    const b = section.bounds;
    return b && b.right > b.left && b.bottom > b.top;
  });
  for (const section of sections) {
    const option = document.createElement('option');
    option.value = String(section.id);
    option.textContent = `Sekcja ${section.id + 1}`;
    select.append(option);
  }
  const current = levelSection(level, state.selectedSection);
  state.selectedSection = current?.id ?? null;
  select.value = state.selectedSection === null ? '' : String(state.selectedSection);
  select.disabled = sections.length === 0;
}

async function renderLevelView() {
  const level = state.levels[state.selected];
  if (!level) {
    $('level-subtitle').textContent = 'Nie wczytano poziomu. Użyj importu LVL lub bundled demo.';
    $('level-details').replaceChildren();
    return;
  }
  populateSections(level);
  const token = ++state.renderToken;
  $('level-subtitle').textContent = `Wczytywanie grafik dla ${level.filename}…`;
  const images = await imagesForLevel(level);
  if (token !== state.renderToken) return;
  const canvas = $('level-canvas');
  const result = drawLevel(canvas.getContext('2d'), level, { width: canvas.width, height: canvas.height, images, sectionId: state.selectedSection });
  $('level-subtitle').textContent = `${level.filename} · format ${level.version} · sekcja ${(result.sectionId ?? 0) + 1} · ${result.visibleCounts.blocks} bloków w widoku · renderer strukturalny`;
  $('level-details').replaceChildren(
    article('Rekordy', [`Sekcja: ${(result.sectionId ?? 0) + 1}`, `Widok: ${result.visibleCounts.blocks} bloków, ${result.visibleCounts.bgos} BGO, ${result.visibleCounts.npcs} NPC`, `Cały poziom: ${result.counts.blocks} bloków, ${result.counts.bgos} BGO, ${result.counts.npcs} NPC`, `Warpy: ${level.warps.length}`]),
    listArticle('Warstwy', level.layers.map((layer) => `${layer.name}${layer.hidden ? ' (ukryta)' : ''}`)),
    listArticle('Zdarzenia', level.events.map((event) => event.name)),
  );
  updateStats();
  renderAssetReport();
}

function renderAssetReport() {
  const level = state.levels[state.selected];
  const manifest = state.manifest;
  if (!level || !manifest) {
    $('asset-report').replaceChildren(article('Brak manifestu', ['Wczytaj bundled demo lub zaimportuj pliki.']));
    return;
  }
  const assets = collectLevelAssets(level);
  const available = state.source === 'user-import' ? [] : (manifest.source.localFiles ?? []);
  const customFolder = level.filename.replace(/\.lvl$/i, '');
  const resolutions = [];
  for (const [collection, type] of Object.entries(imageTypes)) {
    for (const id of assets[collection]) resolutions.push({ type, id, result: resolveImage(manifest, type, id, { level: customFolder, available }) });
  }
  const local = resolutions.filter((item) => item.result.status === 'local').length;
  const imageCard = article('Grafiki bieżącego poziomu', [
    `${resolutions.length} wymaganych typów/ID`,
    `${local} dostępnych lokalnie`,
    `${resolutions.length - local} nadal wymaga pobrania lub placeholdera`,
    ...resolutions.slice(0, 14).map((item) => `${item.type}-${item.id}: ${item.result.status}${item.result.selected ? ` → ${item.result.selected.path}` : ''}`),
  ]);
  const musicIds = assets.music;
  const music = musicIds.map((id) => resolveAudio(manifest, 'music', id, { available, scope: 'level' }));
  const musicCard = article('Muzyka poziomu', music.slice(0, 12).map((item) => `${item.entry?.name ?? `ID ${item.id}`}: ${item.status}${item.browserPlayable ? '' : ' (wymaga dekodera)'}`));
  const soundIds = assets.sounds;
  const sounds = soundIds.map((id) => resolveAudio(manifest, 'sound', id, { available }));
  const soundCard = article('Dźwięki zdarzeń', sounds.map((item) => `${item.entry?.name ?? `ID ${item.id}`}: ${item.status}`));
  $('asset-report').replaceChildren(imageCard, musicCard, soundCard);
}

function populateLevels() {
  const select = $('level-select');
  select.replaceChildren();
  state.levels.forEach((level, index) => {
    const option = document.createElement('option');
    option.value = String(index);
    option.textContent = `${level.filename} — ${level.title || 'bez tytułu'}`;
    select.append(option);
  });
  select.value = String(state.selected);
  state.selectedSection = null;
  if (state.levels[state.selected]) populateSections(state.levels[state.selected]);
}

function renderAll() {
  updateStats();
  renderWorldView();
  renderLevelView();
}

async function loadDemo() {
  $('demo-button').disabled = true;
  status('Ładowanie bundled demo…');
  try {
    const data = await launcher.loadBundled();
    state.world = data.world;
    state.levels = data.levels;
    state.manifest = data.manifest;
    state.source = data.source;
    state.selected = 0;
    state.images.clear();
    populateLevels();
    renderAll();
    status(`Wczytano ${data.levels.length} poziomy z bundled fixtures. Manifest zawiera ${data.manifest.levels.length} poziomów epizodu.`);
  } catch (error) {
    status(error.message, true);
    console.error(error);
  } finally {
    $('demo-button').disabled = false;
  }
}

async function importSelected() {
  const files = [...$('world-input').files, ...$('level-input').files];
  if (!files.length) {
    status('Najpierw wybierz plik .wld lub .lvl.', true);
    return;
  }
  $('import-button').disabled = true;
  status('Czytanie plików lokalnie…');
  try {
    const data = await launcher.importFiles(files);
    if (data.world) state.world = data.world;
    state.source = data.source;
    state.levels = data.levels;
    state.selected = 0;
    state.renderToken += 1;
    populateLevels();
    renderAll();
    const target = data.world ? 'view-world' : 'view-level';
    document.querySelector(`[data-view="${target === 'view-world' ? 'world' : 'level'}"]`).click();
    status(`Zaimportowano ${data.levels.length} poziomy${data.world ? ' i mapę świata' : ''}. Pliki nie zostały nigdzie wysłane.`);
  } catch (error) {
    status(error.message, true);
  } finally {
    $('import-button').disabled = false;
  }
}

for (const button of document.querySelectorAll('[role="tab"]')) {
  button.addEventListener('click', () => {
    for (const tab of document.querySelectorAll('[role="tab"]')) tab.setAttribute('aria-selected', String(tab === button));
    for (const view of document.querySelectorAll('.gc-view')) view.hidden = view.id !== `view-${button.dataset.view}`;
    if (button.dataset.view === 'assets') renderAssetReport();
  });
}
$('level-select').addEventListener('change', (event) => {
  state.selected = Number(event.target.value);
  state.selectedSection = null;
  renderLevelView();
});
$('section-select').addEventListener('change', (event) => {
  state.selectedSection = event.target.value === '' ? null : Number(event.target.value);
  renderLevelView();
});
$('demo-button').addEventListener('click', loadDemo);
$('import-button').addEventListener('click', importSelected);
loadDemo();
