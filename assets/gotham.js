import {
  createCamera,
  createCity,
  findLandmarkAt,
  renderCity,
} from './gotham/model.js';

const LOCATION_ICONS = {
  'city-hall': '♜',
  'wayne-enterprises': '▥',
  museum: '♜',
  'wayne-manor': '⌂',
  arkham: '⚠',
  bridge: '≋',
};

const DEFAULT_STATUS = 'Gotowe. Wybierz lokalizację lub eksploruj panoramę.';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function setPressed(button, pressed) {
  button.setAttribute('aria-pressed', String(pressed));
}

/** Initialize the page when a Gotham canvas is present. */
export function initGotham(root = document) {
  const canvas = root.getElementById('gotham-canvas');
  if (!canvas) return null;
  const wrap = root.getElementById('gotham-canvas-wrap');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const city = createCity();
  const state = {
    camera: createCamera(),
    night: true,
    rain: true,
    labels: true,
    activeId: null,
    autoRotate: false,
    dirty: true,
    time: 0,
  };
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let lastFrame = 0;
  let lastRender = 0;
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const elements = {
    locations: root.getElementById('gotham-locations'),
    mode: root.getElementById('gotham-mode'),
    status: root.getElementById('gotham-status'),
    loading: root.getElementById('gotham-loading'),
    infoKicker: root.getElementById('gotham-info-kicker'),
    infoTitle: root.getElementById('gotham-info-title'),
    infoDescription: root.getElementById('gotham-info-description'),
    infoMeta: root.getElementById('gotham-info-meta'),
    day: root.getElementById('gotham-day'),
    rain: root.getElementById('gotham-rain'),
    labels: root.getElementById('gotham-labels'),
  };

  function status(message = DEFAULT_STATUS) {
    elements.status.textContent = message;
  }

  function render(time = state.time) {
    if (!width || !height) return;
    renderCity(ctx, width, height, city, state.camera, {
      night: state.night,
      rain: state.rain,
      labels: state.labels,
      activeId: state.activeId,
      time,
    });
    state.dirty = false;
  }

  function resize() {
    const rect = wrap.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    pixelRatio = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    state.dirty = true;
    render(state.time);
  }

  function updateMode() {
    elements.mode.textContent = `${state.night ? 'NOC' : 'DZIEŃ'} · ${state.rain ? 'DESZCZ' : 'BEZ DESZCZU'}`;
    elements.day.innerHTML = state.night ? '☾ Noc' : '☀ Dzień';
    setPressed(elements.day, state.night);
    elements.day.title = state.night ? 'Przełącz na dzień (N)' : 'Przełącz na noc (N)';
    setPressed(elements.rain, state.rain);
    setPressed(elements.labels, state.labels);
  }

  function updateInfo() {
    const landmark = city.landmarks.find((item) => item.id === state.activeId);
    elements.infoMeta.replaceChildren();
    if (!landmark) {
      elements.infoKicker.textContent = 'PRZEWODNIK PO MIEŚCIE';
      elements.infoTitle.textContent = 'Wybierz lokalizację';
      elements.infoDescription.textContent = 'Sześć charakterystycznych miejsc Gotham czeka na odkrycie. Model jest stylizowaną, fanowską interpretacją — nie jest to odwzorowanie oryginalnych zasobów gry.';
      return;
    }
    elements.infoKicker.textContent = `${landmark.district.toUpperCase()} · LOKALIZACJA Z ARKHAM KNIGHT`;
    elements.infoTitle.textContent = landmark.name;
    elements.infoDescription.textContent = landmark.description;
    for (const meta of landmark.meta) {
      const chip = root.createElement('span');
      chip.textContent = meta;
      elements.infoMeta.appendChild(chip);
    }
  }

  function updateLocationButtons() {
    for (const button of elements.locations.querySelectorAll('[data-location]')) {
      const active = button.dataset.location === state.activeId;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }

  function focusLocation(id, announce = true) {
    const landmark = city.landmarks.find((item) => item.id === id);
    if (!landmark) return;
    state.activeId = id;
    state.camera.targetX = landmark.x;
    state.camera.targetZ = landmark.z;
    state.camera.zoom = Math.max(state.camera.zoom, 1.45);
    state.dirty = true;
    updateInfo();
    updateLocationButtons();
    if (announce) status(`Wycentrowano: ${landmark.name}.`);
    render(state.time);
  }

  function resetView() {
    state.camera = createCamera();
    state.activeId = null;
    state.dirty = true;
    updateInfo();
    updateLocationButtons();
    status('Widok został zresetowany.');
    render(state.time);
  }

  function rotate(amount) {
    state.camera.yaw += amount;
    state.dirty = true;
    render(state.time);
  }

  function zoom(amount) {
    state.camera.zoom = clamp(state.camera.zoom + amount, 0.65, 2.8);
    state.dirty = true;
    render(state.time);
  }

  function toggleNight() {
    state.night = !state.night;
    state.dirty = true;
    updateMode();
    status(state.night ? 'Gotham o świcie: noc i sygnał nietoperza.' : 'Gotham w świetle dziennym.');
    render(state.time);
  }

  function toggleRain() {
    state.rain = !state.rain;
    state.dirty = true;
    updateMode();
    status(state.rain ? 'Deszcz włączony.' : 'Deszcz wyłączony.');
    render(state.time);
  }

  function toggleLabels() {
    state.labels = !state.labels;
    state.dirty = true;
    updateMode();
    status(state.labels ? 'Etykiety lokalizacji włączone.' : 'Etykiety lokalizacji ukryte.');
    render(state.time);
  }

  function exportPNG() {
    render(state.time);
    canvas.toBlob((blob) => {
      if (!blob) {
        status('Nie udało się zapisać podglądu. Spróbuj ponownie.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = root.createElement('a');
      link.href = url;
      link.download = 'gotham-city-stararena.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status('Zapisano aktualny widok jako gotham-city-stararena.png.');
    }, 'image/png');
  }

  // Build the location list once; all labels come from the local model data.
  for (const landmark of city.landmarks) {
    const button = root.createElement('button');
    button.type = 'button';
    button.className = 'gotham-location';
    button.dataset.location = landmark.id;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `Wycentruj lokalizację ${landmark.name}`);

    const icon = root.createElement('span');
    icon.className = 'gotham-location-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = LOCATION_ICONS[landmark.id] || '◆';
    const copy = root.createElement('span');
    copy.className = 'gotham-location-copy';
    const name = root.createElement('strong');
    name.textContent = landmark.short;
    const district = root.createElement('small');
    district.textContent = landmark.district;
    copy.append(name, district);
    const arrow = root.createElement('span');
    arrow.className = 'gotham-location-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    button.append(icon, copy, arrow);
    button.addEventListener('click', () => focusLocation(landmark.id));
    elements.locations.appendChild(button);
  }

  elements.day.addEventListener('click', toggleNight);
  elements.rain.addEventListener('click', toggleRain);
  elements.labels.addEventListener('click', toggleLabels);
  root.getElementById('gotham-rotate-left').addEventListener('click', () => rotate(-0.35));
  root.getElementById('gotham-rotate-right').addEventListener('click', () => rotate(0.35));
  root.getElementById('gotham-zoom-out').addEventListener('click', () => zoom(-0.18));
  root.getElementById('gotham-zoom-in').addEventListener('click', () => zoom(0.18));
  root.getElementById('gotham-reset').addEventListener('click', resetView);
  root.getElementById('gotham-export').addEventListener('click', exportPNG);

  let pointer = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) pointer.moved = true;
    if (pointer.moved) {
      state.camera.yaw += dx * 0.008;
      state.camera.pitch = clamp(state.camera.pitch + dy * 0.004, 0.25, 1.15);
      state.dirty = true;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const wasClick = !pointer.moved;
    pointer = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    if (!wasClick) return;
    const rect = canvas.getBoundingClientRect();
    const landmark = findLandmarkAt(
      city,
      state.camera,
      width,
      height,
      event.clientX - rect.left,
      event.clientY - rect.top,
    );
    if (landmark) focusLocation(landmark.id);
  });
  canvas.addEventListener('pointercancel', () => { pointer = null; });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    zoom(event.deltaY < 0 ? 0.12 : -0.12);
  }, { passive: false });

  canvas.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (event.key === 'ArrowLeft') rotate(-0.18);
    else if (event.key === 'ArrowRight') rotate(0.18);
    else if (event.key === 'ArrowUp') zoom(0.12);
    else if (event.key === 'ArrowDown') zoom(-0.12);
    else if (key === '+' || key === '=') zoom(0.12);
    else if (key === '-') zoom(-0.12);
    else if (key === 'n') toggleNight();
    else if (key === 'l') toggleLabels();
    else if (key === 'r') resetView();
    else return;
    event.preventDefault();
  });

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);
  } else {
    window.addEventListener('resize', resize);
  }

  function frame(milliseconds) {
    const delta = lastFrame ? Math.min(50, milliseconds - lastFrame) : 16;
    lastFrame = milliseconds;
    state.time = milliseconds / 1000;
    if (state.autoRotate && !reducedMotion) {
      state.camera.yaw += delta * 0.00012;
      state.dirty = true;
    }
    // Rain, traffic and the bat signal are intentionally lightweight animations.
    if (state.dirty || milliseconds - lastRender > 40) {
      render(state.time);
      lastRender = milliseconds;
    }
    requestAnimationFrame(frame);
  }

  updateMode();
  updateInfo();
  resize();
  elements.loading.hidden = true;
  status(DEFAULT_STATUS);
  requestAnimationFrame(frame);

  return { city, state, focusLocation, resetView, render };
}

if (typeof document !== 'undefined') initGotham();
