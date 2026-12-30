/* Interface: menus, toolbar, tool options, layers, color panel, dialogs, shortcuts & status. */
import { BRUSH_PRESETS, TIP_SHAPES } from './brush.js';
import { FILTER_DEFS } from './filters.js';
import { TOOL_LABELS } from './tools.js';
import { clamp, escapeHtml, hslToRgb, rgbToHex, rgbToHsl, rgbToHsv } from './utils.js';

const TOOL_GROUPS = [
  ['brush', '🖌'], ['pencil', '✎'], ['eraser', '⌫'], ['marker', '▰'], ['spray', '⁙'],
  ['softBrush', '◌'], ['hardBrush', '●'], ['pixelBrush', '▦'],
  'sep',
  ['line', '╱'], ['rectangle', '▭'], ['roundedRect', '◫'], ['ellipse', '◯'], ['polygon', '⬠'],
  'sep',
  ['bucket', '🪣'], ['eyedropper', '◉'], ['text', 'T'],
  'sep',
  ['blur', '≈'], ['sharpen', '✧'], ['lighten', '☀'], ['darken', '☾'],
  'sep',
  ['selectRect', '▣'], ['selectEllipse', '⬭'], ['selectLasso', '⌷'], ['move', '✥'], ['crop', '✂'],
];

export class EditorUI {
  constructor({ engine, tools, color, io, projects }) {
    this.engine = engine;
    this.tools = tools;
    this.color = color;
    this.io = io;
    this.projects = projects;
    this.$ = (id) => document.getElementById(id);
    this.colorModel = 'rgb';
    this.updatingColor = false;
    this.textSession = null;
    this.toastTimer = null;
    this.autosaveTimer = null;

    this.color.onChange = () => this.syncColorUI();
    this.engine.onStatus = (info) => this.updateStatus(info);
    this.engine.layers.onChange = () => this.renderLayers();
    this.engine.history.onChange = () => this.updateHistoryButtons();
    this.tools.callbacks = {
      ...this.tools.callbacks,
      toast: (msg) => this.toast(msg),
      onToolChange: () => this.renderToolOptions(),
      onSettingsChange: () => this.renderToolOptions(),
      onSelectionChange: () => this.updateStatus(),
      onCropReady: (rect) => this.showCropBar(rect),
      openTextEditor: (opts) => this.openTextEditor(opts),
    };
    this.io.callbacks.onProjectOpen = (name) => {
      this.$('docName').textContent = name;
      this.toast(`Otwarto projekt: ${name}`);
      this.renderLayers();
      this.updateStatus();
    };

    this.initTheme();
    this.renderMenus();
    this.renderToolbar();
    this.renderToolOptions();
    this.bindColorPanel();
    this.bindLayerControls();
    this.bindStatusBar();
    this.bindHeaderButtons();
    this.bindDragDrop();
    this.bindShortcuts();
    this.syncColorUI();
    this.updateStatus();
    this.updateHistoryButtons();
    this.renderLayers();
  }

  /* ---------- Menus ---------- */

  menuDefinition() {
    const e = this.engine, t = this.tools, io = this.io;
    const act = (fn) => () => fn();
    return [
      { label: 'Plik', items: [
        { label: 'Nowy dokument…', shortcut: 'Ctrl+N', action: act(() => this.dialogNew()) },
        { label: 'Otwórz obraz / projekt…', shortcut: 'Ctrl+O', action: act(() => this.pickFile('image/png,image/jpeg,image/webp,.json')) },
        '---',
        { label: 'Importuj jako warstwę…', action: act(() => this.pickFile('image/*', true)) },
        '---',
        { label: 'Zapisz projekt (przeglądarka)', shortcut: 'Ctrl+S', action: act(() => this.saveProject()) },
        { label: 'Zapisz projekt jako…', shortcut: 'Ctrl+Shift+S', action: act(() => this.dialogSaveAs()) },
        { label: 'Eksportuj plik projektu JSON…', action: act(() => io.saveProjectFile()) },
        '---',
        { label: 'Moje projekty (IndexedDB)…', action: act(() => this.dialogProjects()) },
        { label: 'Eksportuj obraz…', action: act(() => this.dialogExport()) },
        { label: 'Eksportuj PNG (przezroczysty)', action: act(() => io.exportImage('image/png')) },
        { label: 'Eksportuj JPG', action: act(() => io.exportImage('image/jpeg')) },
        { label: 'Eksportuj WEBP', action: act(() => io.exportImage('image/webp')) },
      ]},
      { label: 'Edycja', items: [
        { label: 'Cofnij', shortcut: 'Ctrl+Z', action: act(() => e.undo()) },
        { label: 'Ponów', shortcut: 'Ctrl+Y', action: act(() => e.redo()) },
        '---',
        { label: 'Wytnij', shortcut: 'Ctrl+X', action: act(() => e.cut() || this.toast('Brak aktywnej warstwy')) },
        { label: 'Kopiuj', shortcut: 'Ctrl+C', action: act(() => e.copy() || this.toast('Brak aktywnej warstwy')) },
        { label: 'Wklej', shortcut: 'Ctrl+V', action: act(() => e.paste() || this.toast('Schowek jest pusty')) },
        { label: 'Wyczyść warstwę / zaznaczenie', shortcut: 'Delete', action: act(() => e.clearLayer()) },
        '---',
        { label: 'Zaznacz wszystko', shortcut: 'Ctrl+A', action: act(() => { e.selection.selectAll(); this.updateStatus(); }) },
        { label: 'Odwróć zaznaczenie', shortcut: 'Ctrl+Shift+I', action: act(() => { e.selection.invert(); this.updateStatus(); }) },
        { label: 'Usuń zaznaczenie', shortcut: 'Ctrl+D', action: act(() => { e.selection.clear(); this.updateStatus(); }) },
      ]},
      { label: 'Obraz', items: [
        { label: 'Przycinanie', shortcut: 'C', action: act(() => t.setTool('crop')) },
        { label: 'Rozmiar płótna…', action: act(() => this.dialogCanvasSize()) },
        { label: 'Rozdzielczość (DPI)…', action: act(() => this.dialogResolution()) },
        '---',
        { label: 'Obróć 90° w prawo', action: act(() => e.rotate(90)) },
        { label: 'Obróć 90° w lewo', action: act(() => e.rotate(-90)) },
        { label: 'Obróć 180°', action: act(() => e.rotate(180)) },
        { label: 'Odbij w poziomie', action: act(() => e.flip('horizontal')) },
        { label: 'Odbij w pionie', action: act(() => e.flip('vertical')) },
        '---',
        { label: 'Spłaszcz obraz', action: act(() => { e.layers.mergeVisible(); e.commit('Spłaszczenie'); }) },
      ]},
      { label: 'Warstwa', items: [
        { label: 'Nowa warstwa', shortcut: 'Shift+Ctrl+N', action: act(() => e.layers.addLayer()) },
        { label: 'Nowa grupa warstw', action: act(() => e.layers.addGroup()) },
        { label: 'Duplikuj warstwę', shortcut: 'Ctrl+J', action: act(() => e.layers.duplicate(e.layers.activeId)) },
        { label: 'Usuń warstwę', action: act(() => this.deleteActiveLayer()) },
        '---',
        { label: 'Zmień nazwę…', action: act(() => this.renameLayer(e.layers.activeId)) },
        { label: 'Scal z warstwą poniżej', action: act(() => { if (!e.layers.mergeDown(e.layers.activeId)) this.toast('Nie można scalić tej warstwy'); else e.commit('Scalanie warstwy'); }) },
        { label: 'Scal wszystkie widoczne', action: act(() => { e.layers.mergeVisible(); e.commit('Scalanie widocznych'); }) },
        { label: 'Blokuj / odblokuj', action: act(() => { const n = e.layers.active; if (n) e.layers.setLocked(n.id, !n.locked); }) },
        '---',
        { label: 'Przesuń wyżej', action: act(() => e.layers.move(e.layers.activeId, -1)) },
        { label: 'Przesuń niżej', action: act(() => e.layers.move(e.layers.activeId, 1)) },
      ]},
      { label: 'Filtry', items: [
        { label: 'Panel filtrów z podglądem…', action: act(() => this.dialogFilter()) },
        '---',
        ...Object.entries(FILTER_DEFS).map(([key, def]) => ({ label: def.label, action: act(() => this.dialogFilter(key)) })),
      ]},
      { label: 'Widok', items: [
        { label: 'Powiększ', shortcut: '+', action: act(() => e.zoomIn()) },
        { label: 'Pomniejsz', shortcut: '-', action: act(() => e.zoomOut()) },
        { label: '100%', shortcut: 'Ctrl+1', action: act(() => e.zoom100()) },
        { label: 'Dopasuj do ekranu', shortcut: 'Ctrl+0', action: act(() => e.fitToScreen()) },
        '---',
        { label: 'Siatka', action: act(() => this.toggleGrid()), check: () => e.showGrid },
        { label: 'Rozmiar siatki…', action: act(() => this.dialogGridSize()) },
        { label: 'Linijki', action: act(() => this.toggleRulers()), check: () => e.showRulers },
        { label: 'Prowadnice', action: act(() => this.toggleGuides()), check: () => e.showGuides },
        { label: 'Dodaj prowadnicę…', action: act(() => this.dialogGuide()) },
        { label: 'Usuń wszystkie prowadnice', action: act(() => e.clearGuides()) },
        '---',
        { label: 'Tryb jasny / ciemny', action: act(() => this.toggleTheme()) },
        { label: 'Pełny ekran', shortcut: 'F11', action: act(() => this.toggleFullscreen()) },
      ]},
      { label: 'Pomoc', items: [
        { label: 'Skróty klawiszowe…', shortcut: 'F1', action: act(() => this.dialogShortcuts()) },
        { label: 'O edytorze', action: act(() => this.dialogAbout()) },
      ]},
    ];
  }

  renderMenus() {
    const list = this.$('menuList');
    list.innerHTML = '';
    for (const menu of this.menuDefinition()) {
      const wrap = document.createElement('div');
      wrap.className = 'ed-menu-wrap';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = menu.label;
      const dropdown = document.createElement('div');
      dropdown.className = 'ed-dropdown';
      for (const item of menu.items) {
        if (item === '---') { dropdown.appendChild(document.createElement('hr')); continue; }
        const b = document.createElement('button');
        b.type = 'button';
        const name = document.createElement('span');
        name.textContent = (item.check?.() ? '✓ ' : '') + item.label;
        b.appendChild(name);
        if (item.shortcut) {
          const s = document.createElement('span');
          s.className = 'ed-shortcut';
          s.textContent = item.shortcut;
          b.appendChild(s);
        }
        b.addEventListener('click', () => {
          this.closeMenus();
          item.action();
        });
        dropdown.appendChild(b);
      }
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const wasOpen = wrap.classList.contains('open');
        this.closeMenus();
        if (!wasOpen) wrap.classList.add('open');
      });
      wrap.addEventListener('mouseenter', () => {
        if (list.querySelector('.ed-menu-wrap.open')) {
          this.closeMenus();
          wrap.classList.add('open');
        }
      });
      wrap.append(btn, dropdown);
      list.appendChild(wrap);
    }
    document.addEventListener('click', () => this.closeMenus());
  }

  closeMenus() {
    document.querySelectorAll('.ed-menu-wrap.open').forEach((w) => w.classList.remove('open'));
  }

  /* ---------- Toolbar ---------- */

  renderToolbar() {
    const bar = this.$('toolbar');
    bar.innerHTML = '';
    for (const entry of TOOL_GROUPS) {
      if (entry === 'sep') {
        const sep = document.createElement('div');
        sep.className = 'ed-tool-sep';
        bar.appendChild(sep);
        continue;
      }
      const [id, icon] = entry;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ed-tool-btn';
      btn.dataset.tool = id;
      btn.textContent = icon;
      btn.title = `${TOOL_LABELS[id]}`;
      btn.setAttribute('aria-label', TOOL_LABELS[id]);
      btn.addEventListener('click', () => this.tools.setTool(id));
      bar.appendChild(btn);
    }
    this.updateToolHighlight();
  }

  updateToolHighlight() {
    document.querySelectorAll('.ed-tool-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tool === this.tools.current);
    });
  }

  /* ---------- Tool options ---------- */

  sliderRow(label, key, min, max, step = 1, unit = '', percent = false) {
    const s = this.tools.settings;
    const group = document.createElement('div');
    group.className = 'ed-opt-group';
    const lab = document.createElement('label');
    lab.textContent = label;
    const range = document.createElement('input');
    range.type = 'range';
    range.min = min; range.max = max; range.step = step;
    range.value = percent ? Math.round((s[key] ?? 0) * 100) : (s[key] ?? min);
    const val = document.createElement('span');
    val.className = 'ed-opt-val';
    const fmt = (v) => `${percent ? Math.round(v) : v}${unit}`;
    val.textContent = fmt(range.value);
    range.addEventListener('input', () => {
      const v = percent ? Number(range.value) / 100 : Number(range.value);
      val.textContent = fmt(range.value);
      this.tools.setSetting(key, v);
    });
    lab.appendChild(range);
    group.append(lab, val);
    return group;
  }

  checkboxRow(label, key) {
    const group = document.createElement('div');
    group.className = 'ed-opt-group';
    const lab = document.createElement('label');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = Boolean(this.tools.settings[key]);
    cb.addEventListener('change', () => this.tools.setSetting(key, cb.checked));
    lab.append(cb, document.createTextNode(label));
    group.appendChild(lab);
    return group;
  }

  selectRow(label, key, options) {
    const group = document.createElement('div');
    group.className = 'ed-opt-group';
    const lab = document.createElement('label');
    lab.textContent = label;
    const sel = document.createElement('select');
    for (const [value, text] of options) {
      const opt = document.createElement('option');
      opt.value = value; opt.textContent = text;
      sel.appendChild(opt);
    }
    sel.value = this.tools.settings[key];
    sel.addEventListener('change', () => this.tools.setSetting(key, sel.value));
    lab.appendChild(sel);
    group.appendChild(lab);
    return group;
  }

  renderToolOptions() {
    this.updateToolHighlight();
    const panel = this.$('toolOptions');
    panel.innerHTML = '';
    const t = this.tools.current;
    const isBrush = ['brush', 'pencil', 'eraser', 'marker', 'spray', 'softBrush', 'hardBrush', 'pixelBrush'].includes(t);
    const isRetouch = ['blur', 'sharpen', 'lighten', 'darken'].includes(t);
    const isShape = ['line', 'rectangle', 'roundedRect', 'ellipse', 'polygon'].includes(t);

    if (isBrush) {
      if (t === 'brush') {
        panel.appendChild(this.selectRow('Preset', 'preset', Object.entries(BRUSH_PRESETS).map(([k, v]) => [k, v.label])));
      }
      panel.appendChild(this.sliderRow('Rozmiar', 'size', 1, 300, 1, ' px'));
      panel.appendChild(this.sliderRow('Krycie', 'opacity', 0, 100, 1, '%', true));
      panel.appendChild(this.sliderRow('Twardość', 'hardness', 0, 100, 1, '%', true));
      panel.appendChild(this.sliderRow('Przepływ', 'flow', 1, 100, 1, '%', true));
      panel.appendChild(this.sliderRow('Odstępy', 'spacing', 1, 200, 1, '%', true));
      panel.appendChild(this.sliderRow('Stabilizacja', 'stabilization', 0, 100, 1, '%'));
      panel.appendChild(this.selectRow('Końcówka', 'shape', TIP_SHAPES.map((k) => [k, k])));
      panel.appendChild(this.sliderRow('Rozrzut', 'scatter', 0, 100, 1, '%', true));
      panel.appendChild(this.checkboxRow('Nacisk', 'pressureSize'));
    } else if (isShape) {
      panel.appendChild(this.sliderRow('Grubość', 'size', 1, 80, 1, ' px'));
      panel.appendChild(this.sliderRow('Krycie', 'opacity', 1, 100, 1, '%', true));
      panel.appendChild(this.checkboxRow('Wypełnij', 'fillShape'));
      if (t === 'polygon') {
        const hint = document.createElement('span');
        hint.className = 'ed-opt-hint';
        hint.textContent = 'Klikaj wierzchołki · Enter / dwuklik zamyka · Esc anuluje';
        panel.appendChild(hint);
      }
    } else if (t === 'bucket') {
      panel.appendChild(this.sliderRow('Tolerancja', 'tolerance', 0, 255, 1));
      panel.appendChild(this.checkboxRow('Ciągłe', 'contiguous'));
      panel.appendChild(this.checkboxRow('Próbuj ze wszystkich warstw', 'sampleAll'));
    } else if (t === 'text') {
      panel.appendChild(this.sliderRow('Rozmiar', 'textSize', 6, 200, 1, ' px'));
      panel.appendChild(this.checkboxRow('Pogrubienie', 'textBold'));
      panel.appendChild(this.checkboxRow('Kursywa', 'textItalic'));
      const hint = document.createElement('span');
      hint.className = 'ed-opt-hint';
      hint.textContent = 'Kliknij na płótnie, aby wpisać tekst';
      panel.appendChild(hint);
    } else if (isRetouch) {
      panel.appendChild(this.sliderRow('Promień', 'size', 4, 150, 1, ' px'));
      panel.appendChild(this.sliderRow('Siła', 'flow', 5, 100, 1, '%', true));
      panel.appendChild(this.sliderRow('Krycie', 'opacity', 5, 100, 1, '%', true));
    } else if (t === 'move') {
      const hint = document.createElement('span');
      hint.className = 'ed-opt-hint';
      hint.textContent = 'Przeciągnij warstwę lub zaznaczenie · strzałki przesuwają o 1 px (Shift = 10 px)';
      panel.appendChild(hint);
    } else if (t === 'crop') {
      const hint = document.createElement('span');
      hint.className = 'ed-opt-hint';
      hint.textContent = 'Zaznacz obszar i potwierdź przyciskiem lub Enterem';
      panel.appendChild(hint);
    } else if (t.startsWith('select')) {
      const hint = document.createElement('span');
      hint.className = 'ed-opt-hint';
      hint.textContent = 'Shift = dodaj do zaznaczenia · Alt = odejmij · V = przesuń zaznaczenie';
      panel.appendChild(hint);
    } else if (t === 'eyedropper') {
      const hint = document.createElement('span');
      hint.className = 'ed-opt-hint';
      hint.textContent = 'Kliknij płótno, aby pobrać kolor (Alt działa tymczasowo z pędzlem)';
      panel.appendChild(hint);
    }
  }

  /* ---------- Color panel ---------- */

  bindColorPanel() {
    this.color.attach({ wheel: this.$('wheelCanvas'), sv: this.$('svCanvas') });
    const bindDrag = (canvas, pick) => {
      let dragging = false;
      canvas.addEventListener('pointerdown', (e) => {
        dragging = true;
        canvas.setPointerCapture(e.pointerId);
        pick(e.clientX, e.clientY, false);
      });
      canvas.addEventListener('pointermove', (e) => { if (dragging) pick(e.clientX, e.clientY, false); });
      canvas.addEventListener('pointerup', (e) => { if (dragging) { pick(e.clientX, e.clientY, true); dragging = false; } });
    };
    bindDrag(this.$('wheelCanvas'), (x, y, rec) => this.color.pickWheel(x, y, rec));
    bindDrag(this.$('svCanvas'), (x, y, rec) => this.color.pickSV(x, y, rec));

    this.$('colorTabs').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-model]');
      if (!b) return;
      this.colorModel = b.dataset.model;
      this.syncColorUI();
    });

    this.$('hexInput').addEventListener('change', (e) => {
      if (/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(e.target.value.trim())) {
        this.color.setHex(e.target.value, this.color.activeSlot, true);
      } else this.syncColorUI();
    });

    this.$('alphaSlider').addEventListener('input', (e) => {
      this.color.setAlpha(Number(e.target.value) / 100);
      this.$('alphaLabel').textContent = `${e.target.value}%`;
    });

    const slot = (id, which) => this.$(id).addEventListener('click', () => {
      this.color.activeSlot = which;
      this.syncColorUI();
    });
    slot('fgSwatch', 'fg');
    slot('bgSwatch', 'bg');
    this.$('swapColors').addEventListener('click', () => this.color.swap());
    this.$('resetColors').addEventListener('click', () => this.color.reset());
    this.$('addFav').addEventListener('click', () => this.color.addFavorite());

    for (const [id, listKey] of [['recentColors', 'recent'], ['favColors', 'favorites']]) {
      this.$(id).addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-hex]');
        if (!b) return;
        if (listKey === 'favorites' && ev.altKey) this.color.removeFavorite(b.dataset.hex);
        else this.color.setHex(b.dataset.hex, this.color.activeSlot, true);
      });
    }
  }

  renderColorSliders() {
    const container = this.$('colorSliders');
    const c = this.color;
    const rgb = c.fg;
    const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const models = {
      rgb: { r: ['R', rgb.r, 255, (v) => c.setRgb(v, rgb.g, rgb.b)], g: ['G', rgb.g, 255, (v) => c.setRgb(rgb.r, v, rgb.b)], b: ['B', rgb.b, 255, (v) => c.setRgb(rgb.r, rgb.g, v)] },
      hsv: { h: ['H', Math.round(hsv.h), 360, (v) => c.setHsv(v, hsv.s, hsv.v)], s: ['S', Math.round(hsv.s), 100, (v) => c.setHsv(hsv.h, v, hsv.v)], v: ['V', Math.round(hsv.v), 100, (v) => c.setHsv(hsv.h, hsv.s, v)] },
      hsl: { h: ['H', Math.round(hsl.h), 360, (v) => { const res = hslToRgb(v, hsl.s, hsl.l); c.setHsl(v, hsl.s, hsl.l); }], s: ['S', Math.round(hsl.s), 100, (v) => c.setHsl(hsl.h, v, hsl.l)], l: ['L', Math.round(hsl.l), 100, (v) => c.setHsl(hsl.h, hsl.s, v)] },
    };
    container.innerHTML = '';
    for (const [key, [label, value, max, setter]] of Object.entries(models[this.colorModel])) {
      const row = document.createElement('div');
      row.className = 'ed-color-slider-row';
      const name = document.createElement('span');
      name.textContent = label;
      const range = document.createElement('input');
      range.type = 'range'; range.min = 0; range.max = max; range.value = value;
      const num = document.createElement('input');
      num.type = 'number'; num.min = 0; num.max = max; num.value = value;
      range.addEventListener('input', () => { num.value = range.value; setter(Number(range.value)); });
      num.addEventListener('change', () => { const v = clamp(Number(num.value) || 0, 0, max); range.value = v; setter(v); });
      row.append(name, range, num);
      container.appendChild(row);
    }
  }

  syncColorUI() {
    if (this.updatingColor) return;
    this.updatingColor = true;
    const c = this.color;
    this.$('fgSwatch').style.background = `rgba(${c.fg.r},${c.fg.g},${c.fg.b},${c.alpha})`;
    this.$('bgSwatch').style.background = c.bgHex;
    this.$('fgSwatch').classList.toggle('active', c.activeSlot === 'fg');
    this.$('bgSwatch').classList.toggle('active', c.activeSlot === 'bg');
    this.$('hexInput').value = c.activeSlot === 'fg' ? c.hex : c.bgHex;
    this.$('alphaSlider').value = Math.round(c.alpha * 100);
    this.$('alphaLabel').textContent = `${Math.round(c.alpha * 100)}%`;
    this.$('colorTabs').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.model === this.colorModel));
    this.renderColorSliders();
    const swatches = (id, list) => {
      const el = this.$(id);
      el.innerHTML = '';
      for (const hex of list) {
        const b = document.createElement('button');
        b.style.background = hex;
        b.dataset.hex = hex;
        b.title = id === 'favColors' ? `${hex} (Alt+klik = usuń)` : hex;
        el.appendChild(b);
      }
    };
    swatches('recentColors', c.recent);
    swatches('favColors', c.favorites);
    this.updatingColor = false;
  }

  /* ---------- Layers panel ---------- */

  bindLayerControls() {
    this.$('addLayerBtn').addEventListener('click', () => this.engine.layers.addLayer());
    this.$('addGroupBtn').addEventListener('click', () => this.engine.layers.addGroup());
    this.$('dupLayerBtn').addEventListener('click', () => {
      if (!this.engine.layers.duplicate(this.engine.layers.activeId)) this.toast('Nie można zduplikować');
    });
    this.$('delLayerBtn').addEventListener('click', () => this.deleteActiveLayer());
    this.$('mergeDownBtn').addEventListener('click', () => {
      if (this.engine.layers.mergeDown(this.engine.layers.activeId)) this.engine.commit('Scalanie warstwy');
      else this.toast('Brak warstwy poniżej');
    });
    this.$('mergeVisibleBtn').addEventListener('click', () => {
      this.engine.layers.mergeVisible();
      this.engine.commit('Scalanie widocznych');
    });
    this.$('moveLayerUpBtn').addEventListener('click', () => this.engine.layers.move(this.engine.layers.activeId, -1));
    this.$('moveLayerDownBtn').addEventListener('click', () => this.engine.layers.move(this.engine.layers.activeId, 1));
    this.$('layerOpacity').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      this.$('layerOpacityLabel').textContent = `${v}%`;
      this.engine.layers.setOpacity(this.engine.layers.activeId, v / 100);
    });
    this.$('layerOpacity').addEventListener('change', () => this.engine.commit('Krycie warstwy'));
    this.$('layerBlend').addEventListener('change', (e) => {
      this.engine.layers.setBlend(this.engine.layers.activeId, e.target.value);
      this.engine.commit('Tryb mieszania');
    });
  }

  deleteActiveLayer() {
    if (this.engine.layers.nodes.length <= 1 && !this.engine.layers.active?.parent) {
      this.toast('Projekt musi mieć co najmniej jedną warstwę');
      return;
    }
    if (this.engine.layers.remove(this.engine.layers.activeId)) this.engine.commit('Usunięcie warstwy');
  }

  renameLayer(id) {
    const node = this.engine.layers.get(id);
    if (!node) return;
    const row = this.$('layerList').querySelector(`[data-id="${id}"] .ed-layer-name`);
    if (!row) return;
    const input = document.createElement('input');
    input.value = node.name;
    row.replaceChildren(input);
    input.focus();
    input.select();
    const done = (save) => {
      if (save) { this.engine.layers.setName(id, input.value); this.engine.commit('Zmiana nazwy warstwy'); }
      else this.renderLayers();
    };
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') done(true);
      if (e.key === 'Escape') done(false);
    });
    input.addEventListener('blur', () => done(true));
  }

  renderLayers() {
    const list = this.$('layerList');
    if (!list) return;
    const scroll = list.scrollTop;
    list.innerHTML = '';
    const flat = this.engine.layers.flattenTree();
    for (const { node, depth } of flat) {
      const row = document.createElement('div');
      row.className = 'ed-layer-row';
      row.dataset.id = node.id;
      row.draggable = true;
      if (node.id === this.engine.layers.activeId) row.classList.add('active');
      if (!node.visible) row.classList.add('hidden-layer');
      row.style.paddingLeft = `${4 + depth * 14}px`;

      const expand = document.createElement('button');
      expand.className = 'ed-layer-toggle';
      expand.textContent = node.type === 'group' ? (node.expanded ? '▾' : '▸') : '·';
      if (node.type === 'group') expand.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.engine.layers.setExpanded(node.id, !node.expanded);
      });

      const thumb = document.createElement('canvas');
      thumb.className = 'ed-layer-thumb';
      thumb.width = 40; thumb.height = 30;
      const tctx = thumb.getContext('2d');
      if (node.type === 'layer' && node.canvas) {
        tctx.fillStyle = '#fff';
        tctx.fillRect(0, 0, 40, 30);
        const scale = Math.min(40 / this.engine.width, 30 / this.engine.height);
        const dw = this.engine.width * scale, dh = this.engine.height * scale;
        tctx.drawImage(node.canvas, (40 - dw) / 2, (30 - dh) / 2, dw, dh);
      } else {
        tctx.fillStyle = '#4ee1ff';
        tctx.font = '18px system-ui';
        tctx.textAlign = 'center';
        tctx.textBaseline = 'middle';
        tctx.fillText('🗀', 20, 15);
      }

      const name = document.createElement('span');
      name.className = 'ed-layer-name';
      name.textContent = node.name;
      name.title = 'Kliknij dwukrotnie, aby zmienić nazwę';
      name.addEventListener('dblclick', (ev) => { ev.stopPropagation(); this.renameLayer(node.id); });

      const vis = document.createElement('button');
      vis.className = `ed-layer-toggle ${node.visible ? 'on' : ''}`;
      vis.textContent = node.visible ? '👁' : '🚫';
      vis.title = node.visible ? 'Ukryj' : 'Pokaż';
      vis.addEventListener('click', (ev) => { ev.stopPropagation(); this.engine.layers.setVisible(node.id, !node.visible); });

      const lock = document.createElement('button');
      lock.className = `ed-layer-toggle ${node.locked ? 'on' : ''}`;
      lock.textContent = node.locked ? '🔒' : '🔓';
      lock.title = node.locked ? 'Odblokuj' : 'Zablokuj';
      lock.addEventListener('click', (ev) => { ev.stopPropagation(); this.engine.layers.setLocked(node.id, !node.locked); });

      row.append(expand, thumb, name, vis, lock);
      row.addEventListener('click', () => this.engine.layers.setActive(node.id));
      row.addEventListener('dragstart', (ev) => {
        ev.dataTransfer.setData('text/plain', node.id);
        ev.dataTransfer.effectAllowed = 'move';
      });
      row.addEventListener('dragover', (ev) => { ev.preventDefault(); row.classList.add('drag-over'); });
      row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
      row.addEventListener('drop', (ev) => {
        ev.preventDefault();
        row.classList.remove('drag-over');
        const src = ev.dataTransfer.getData('text/plain');
        if (src && src !== node.id) {
          const rect = row.getBoundingClientRect();
          const position = ev.clientY < rect.top + rect.height / 2 ? 'above' : 'below';
          this.engine.layers.reorder(src, node.id, position);
          this.engine.commit('Zmiana kolejności warstw');
        }
      });
      list.appendChild(row);
    }
    list.scrollTop = scroll;
    const active = this.engine.layers.active;
    this.$('layerOpacity').value = Math.round((active?.opacity ?? 1) * 100);
    this.$('layerOpacityLabel').textContent = `${Math.round((active?.opacity ?? 1) * 100)}%`;
    this.$('layerBlend').value = active?.blend || 'source-over';
  }

  /* ---------- Status bar / header ---------- */

  bindStatusBar() {
    const z = this.$('zoomSlider');
    z.addEventListener('input', () => this.engine.setZoom(Number(z.value) / 100));
    this.$('zoomIn').addEventListener('click', () => this.engine.zoomIn());
    this.$('zoomOut').addEventListener('click', () => this.engine.zoomOut());
    this.$('zoomFit').addEventListener('click', () => this.engine.fitToScreen());
    this.$('btnUndo').addEventListener('click', () => this.engine.undo());
    this.$('btnRedo').addEventListener('click', () => this.engine.redo());
  }

  bindHeaderButtons() {
    this.$('btnTheme').addEventListener('click', () => this.toggleTheme());
    this.$('btnFullscreen').addEventListener('click', () => this.toggleFullscreen());
  }

  updateHistoryButtons() {
    this.$('btnUndo').disabled = !this.engine.history.canUndo;
    this.$('btnRedo').disabled = !this.engine.history.canRedo;
    this.scheduleAutosave();
  }

  scheduleAutosave() {
    clearTimeout(this.autosaveTimer);
    this.autosaveTimer = setTimeout(() => this.io.autosave(), 1800);
  }

  updateStatus(info = null) {
    const e = this.engine;
    if (info) this.$('statusCoords').textContent = `${Math.round(info.x)}, ${Math.round(info.y)}`;
    this.$('statusDoc').textContent = `${e.width} × ${e.height} px · ${e.resolution} dpi`;
    this.$('statusLayer').textContent = `Warstwa: ${e.layers.active?.name || '—'}`;
    const b = e.selection.hasSelection ? e.selection.bounds : null;
    this.$('statusSelection').textContent = b ? `Zaznaczenie: ${b.width}×${b.height}` : '';
    const zoomPct = Math.round(e.zoom * 100);
    this.$('zoomSlider').value = clamp(zoomPct, 10, 800);
    this.$('zoomLabel').textContent = `${zoomPct}%`;
  }

  toggleGrid() { this.engine.showGrid = !this.engine.showGrid; this.engine.invalidate(); this.renderMenus(); }
  toggleRulers() {
    this.engine.showRulers = !this.engine.showRulers;
    this.$('rulerArea').classList.toggle('no-rulers', !this.engine.showRulers);
    this.$('rulerH').hidden = !this.engine.showRulers;
    this.$('rulerV').hidden = !this.engine.showRulers;
    this.$('viewport').style.left = this.engine.showRulers ? '18px' : '0';
    this.$('viewport').style.top = this.engine.showRulers ? '18px' : '0';
    this.engine.invalidate();
    this.renderMenus();
  }
  toggleGuides() { this.engine.showGuides = !this.engine.showGuides; this.engine.invalidate(); this.renderMenus(); }

  initTheme() {
    const saved = localStorage.getItem('stararena_editor_theme') || 'dark';
    this.setTheme(saved);
  }
  setTheme(theme) {
    const t = theme === 'light' ? 'light' : 'dark';
    this.$('edApp').dataset.theme = t;
    this.$('viewCanvas').dataset.theme = t;
    document.documentElement.style.colorScheme = t;
    this.$('btnTheme').textContent = t === 'dark' ? '☀' : '🌙';
    localStorage.setItem('stararena_editor_theme', t);
    this.engine.invalidate();
  }
  toggleTheme() { this.setTheme(this.$('edApp').dataset.theme === 'dark' ? 'light' : 'dark'); }

  async toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await this.$('edApp').requestFullscreen();
      else await document.exitFullscreen();
      setTimeout(() => this.engine.fitToScreen(), 150);
    } catch { this.toast('Pełny ekran niedostępny w tej przeglądarce'); }
  }

  toast(msg) {
    const t = this.$('edToast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { t.hidden = true; }, 2500);
  }

  /* ---------- File picking / drag-drop ---------- */

  pickFile(accept = 'image/*', asLayer = false, multiple = false) {
    const input = this.$('fileInput');
    input.accept = accept;
    input.multiple = multiple;
    input.value = '';
    input.onchange = async () => {
      try {
        await this.io.importFiles(input.files, asLayer);
        this.$('docName').textContent = this.io.projectName;
        this.toast(asLayer ? 'Zaimportowano jako nową warstwę' : 'Wczytano plik');
        this.updateStatus();
      } catch (err) { this.toast(err.message || 'Błąd wczytywania'); }
    };
    input.click();
  }

  bindDragDrop() {
    const vp = this.$('viewport');
    const hint = this.$('dropHint');
    let depth = 0;
    vp.addEventListener('dragenter', (e) => { e.preventDefault(); depth++; hint.hidden = false; });
    vp.addEventListener('dragover', (e) => e.preventDefault());
    vp.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) hint.hidden = true; });
    vp.addEventListener('drop', async (e) => {
      e.preventDefault();
      depth = 0;
      hint.hidden = true;
      try {
        await this.io.importFiles(e.dataTransfer.files, false);
        this.$('docName').textContent = this.io.projectName;
        this.toast('Wczytano plik');
      } catch (err) { this.toast(err.message || 'Błąd wczytywania'); }
    });
  }

  /* ---------- Generic modal ---------- */

  closeModal() {
    this.$('modalBackdrop').hidden = true;
    this.$('modal').innerHTML = '';
    this.engine.filterPreview = null;
    this.engine.invalidate();
  }

  openModal({ title, html, actions = [], onOpen = null }) {
    this.closeMenus();
    const modal = this.$('modal');
    modal.innerHTML = `<h2>${escapeHtml(title)}</h2>${html}`;
    const bar = document.createElement('div');
    bar.className = 'ed-modal-actions';
    for (const a of actions) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = a.primary ? 'ed-primary-btn' : 'ed-secondary-btn';
      b.textContent = a.label;
      b.addEventListener('click', () => a.action?.(modal));
      bar.appendChild(b);
    }
    modal.appendChild(bar);
    this.$('modalBackdrop').hidden = false;
    onOpen?.(modal);
    return modal;
  }

  field(label, inputHtml) {
    return `<div class="ed-field"><label>${escapeHtml(label)}</label>${inputHtml}</div>`;
  }

  /* ---------- Dialogs ---------- */

  dialogNew() {
    this.openModal({
      title: 'Nowy dokument',
      html: [
        this.field('Nazwa', '<input id="ndName" type="text" value="Bez nazwy">'),
        this.field('Szerokość (px)', '<input id="ndWidth" type="number" min="1" max="8192" value="1024">'),
        this.field('Wysokość (px)', '<input id="ndHeight" type="number" min="1" max="8192" value="768">'),
        this.field('Tło', '<select id="ndBg"><option value="white">Białe</option><option value="transparent">Przezroczyste</option><option value="black">Czarne</option></select>'),
        this.field('Szablon', '<select id="ndPreset"><option value="">— wybierz —</option><option value="1024x768">1024 × 768</option><option value="1920x1080">1920 × 1080 (Full HD)</option><option value="800x600">800 × 600</option><option value="512x512">512 × 512 (ikona)</option><option value="256x256">256 × 256 (pixel art)</option></select>'),
      ].join(''),
      onOpen: (m) => {
        m.querySelector('#ndPreset').addEventListener('change', (e) => {
          const [w, h] = e.target.value.split('x').map(Number);
          if (w) { m.querySelector('#ndWidth').value = w; m.querySelector('#ndHeight').value = h; }
        });
      },
      actions: [
        { label: 'Anuluj', action: () => this.closeModal() },
        { label: 'Utwórz', primary: true, action: (m) => {
          const w = Number(m.querySelector('#ndWidth').value);
          const h = Number(m.querySelector('#ndHeight').value);
          const name = m.querySelector('#ndName').value || 'Bez nazwy';
          const bg = m.querySelector('#ndBg').value;
          this.engine.newDocument(w, h, { background: bg, name });
          this.io.projectId = null;
          this.io.projectName = name;
          this.$('docName').textContent = name;
          this.closeModal();
          this.toast('Utworzono nowy dokument');
        } },
      ],
    });
  }

  dialogCanvasSize() {
    const e = this.engine;
    this.openModal({
      title: 'Rozmiar płótna',
      html: [
        this.field('Szerokość (px)', `<input id="csWidth" type="number" min="1" max="8192" value="${e.width}">`),
        this.field('Wysokość (px)', `<input id="csHeight" type="number" min="1" max="8192" value="${e.height}">`),
        this.field('Pozycja zawartości', '<div class="ed-anchor-grid" id="csAnchor">' + [0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => `<button data-x="${x / 2}" data-y="${y / 2}" class="${x === 1 && y === 1 ? 'active' : ''}">●</button>`)).join('') + '</div>'),
        '<label class="ed-check"><input type="checkbox" id="csScale"> Przeskaluj zawartość do nowego rozmiaru</label>',
      ].join(''),
      onOpen: (m) => {
        let anchor = { x: 0.5, y: 0.5 };
        m.querySelectorAll('#csAnchor button').forEach((b) => b.addEventListener('click', () => {
          m.querySelectorAll('#csAnchor button').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
          anchor = { x: Number(b.dataset.x), y: Number(b.dataset.y) };
        }));
        m._getAnchor = () => anchor;
      },
      actions: [
        { label: 'Anuluj', action: () => this.closeModal() },
        { label: 'Zastosuj', primary: true, action: (m) => {
          const a = m._getAnchor();
          e.resizeCanvas(Number(m.querySelector('#csWidth').value), Number(m.querySelector('#csHeight').value), a.x, a.y, m.querySelector('#csScale').checked);
          this.closeModal();
        } },
      ],
    });
  }

  dialogResolution() {
    this.openModal({
      title: 'Rozdzielczość obrazu',
      html: this.field('DPI (poniedziałek / cal)', `<input id="resDpi" type="number" min="1" max="1200" value="${this.engine.resolution}">`),
      actions: [
        { label: 'Anuluj', action: () => this.closeModal() },
        { label: 'Ustaw', primary: true, action: (m) => { this.engine.setResolution(Number(m.querySelector('#resDpi').value)); this.closeModal(); } },
      ],
    });
  }

  dialogGridSize() {
    this.openModal({
      title: 'Rozmiar siatki',
      html: this.field('Krok siatki (px)', `<input id="gridSize" type="number" min="2" max="512" value="${this.engine.gridSize}">`),
      actions: [
        { label: 'Anuluj', action: () => this.closeModal() },
        { label: 'Ustaw', primary: true, action: (m) => { this.engine.gridSize = clamp(Number(m.querySelector('#gridSize').value) || 32, 2, 512); this.engine.invalidate(); this.closeModal(); } },
      ],
    });
  }

  dialogGuide() {
    this.openModal({
      title: 'Dodaj prowadnicę',
      html: [
        this.field('Orientacja', '<select id="gdAxis"><option value="x">Pionowa (X)</option><option value="y">Pozioma (Y)</option></select>'),
        this.field('Pozycja (px)', `<input id="gdPos" type="number" min="0" value="0">`),
      ].join(''),
      actions: [
        { label: 'Anuluj', action: () => this.closeModal() },
        { label: 'Dodaj', primary: true, action: (m) => {
          this.engine.addGuide(m.querySelector('#gdAxis').value, Number(m.querySelector('#gdPos').value));
          this.closeModal();
        } },
      ],
    });
  }

  dialogFilter(preset = 'gaussianBlur') {
    const e = this.engine;
    const html = [
      this.field('Filtr', '<select id="flType">' + Object.entries(FILTER_DEFS).map(([k, v]) => `<option value="${k}" ${k === preset ? 'selected' : ''}>${v.label}</option>`).join('') + '</select>'),
      this.field('Zastosuj do', '<select id="flTarget"><option value="active">Aktywna warstwa</option><option value="all">Wszystkie widoczne warstwy</option></select>'),
      '<div id="flParams"></div>',
    ].join('');
    this.openModal({
      title: 'Filtry i efekty',
      html,
      actions: [
        { label: 'Anuluj', action: () => this.closeModal() },
        { label: 'Zastosuj', primary: true, action: (m) => {
          const type = m.querySelector('#flType').value;
          const options = this._readFilterParams(m, type);
          const target = m.querySelector('#flTarget').value;
          e.filterPreview = null;
          e.applyFilterAll(type, options, target);
          this.closeModal();
        } },
      ],
      onOpen: (m) => {
        const preview = () => {
          const type = m.querySelector('#flType').value;
          this.engine.filterPreview = {
            filter: type,
            options: this._readFilterParams(m),
            target: m.querySelector('#flTarget').value,
          };
          this.engine.invalidate();
        };
        m.querySelector('#flType').addEventListener('change', (ev) => this._renderFilterParams(m, ev.target.value, preview));
        m.querySelector('#flTarget').addEventListener('change', preview);
        this._renderFilterParams(m, preset, preview);
      },
    });
  }

  _renderFilterParams(modal, type, preview) {
    const def = FILTER_DEFS[type];
    const [min, max] = def.range;
    const params = [{ key: 'intensity', label: 'Intensywność', min, max, default: def.default }, ...(def.extra || [])];
    const box = modal.querySelector('#flParams');
    box.innerHTML = params.map((p) => this.field(p.label, `<input type="range" data-key="${p.key}" min="${p.min}" max="${p.max}" step="1" value="${p.default}"><span class="ed-opt-val" data-val="${p.key}">${p.default}</span>`)).join('');
    box.querySelectorAll('input[type="range"]').forEach((r) => r.addEventListener('input', () => {
      box.querySelector(`[data-val="${r.dataset.key}"]`).textContent = r.value;
      preview();
    }));
    preview();
  }

  _readFilterParams(modal) {
    const out = {};
    modal.querySelectorAll('#flParams input[type="range"]').forEach((r) => { out[r.dataset.key] = Number(r.value); });
    return out;
  }

  dialogExport() {
    this.openModal({
      title: 'Eksportuj obraz',
      html: [
        this.field('Format', '<select id="exFormat"><option value="image/png">PNG (przezroczystość)</option><option value="image/jpeg">JPG / JPEG</option><option value="image/webp">WEBP</option></select>'),
        this.field('Jakość (JPG / WEBP)', '<input id="exQuality" type="range" min="10" max="100" value="92"><span id="exQualityVal">92%</span>'),
        this.field('Nazwa pliku', `<input id="exName" type="text" value="${escapeHtml(this.io.projectName || 'grafika')}">`),
        '<label class="ed-check"><input type="checkbox" id="exWhite"> Białe tło zamiast przezroczystości</label>',
      ].join(''),
      onOpen: (m) => {
        m.querySelector('#exQuality').addEventListener('input', (e) => { m.querySelector('#exQualityVal').textContent = `${e.target.value}%`; });
      },
      actions: [
        { label: 'Anuluj', action: () => this.closeModal() },
        { label: 'Eksportuj', primary: true, action: async (m) => {
          const mime = m.querySelector('#exFormat').value;
          const quality = Number(m.querySelector('#exQuality').value) / 100;
          const filename = `${m.querySelector('#exName').value || 'grafika'}.${mime === 'image/jpeg' ? 'jpg' : mime === 'image/webp' ? 'webp' : 'png'}`;
          await this.io.exportImage(mime, { quality, whiteBackground: m.querySelector('#exWhite').checked, filename });
          this.closeModal();
          this.toast(`Wyeksportowano ${filename}`);
        } },
      ],
    });
  }

  async saveProject(name = null) {
    try {
      const rec = await this.io.saveToStorage(name || this.io.projectName);
      this.$('docName').textContent = rec.name;
      this.toast(`Zapisano projekt „${rec.name}”`);
    } catch (err) { this.toast(`Błąd zapisu: ${err.message}`); }
  }

  dialogSaveAs() {
    this.openModal({
      title: 'Zapisz projekt jako…',
      html: [
        this.field('Nazwa projektu', `<input id="svName" type="text" value="${escapeHtml(this.io.projectName || 'Bez nazwy')}">`),
        '<p style="color:var(--ed-muted);font-size:12px">Projekt z wszystkimi warstwami zostanie zapisany w IndexedDB tej przeglądarki. Plik JSON możesz wyeksportować z menu Plik.</p>',
      ].join(''),
      actions: [
        { label: 'Eksportuj plik JSON', action: async (m) => {
          this.io.projectName = m.querySelector('#svName').value || 'Bez nazwy';
          await this.io.saveProjectFile();
          this.closeModal();
          this.toast('Wyeksportowano plik projektu JSON');
        } },
        { label: 'Anuluj', action: () => this.closeModal() },
        { label: 'Zapisz w przeglądarce', primary: true, action: async (m) => {
          const name = m.querySelector('#svName').value || 'Bez nazwy';
          this.io.projectId = null;
          await this.saveProject(name);
          this.closeModal();
        } },
      ],
    });
  }

  async dialogProjects() {
    const list = await this.projects.listProjects();
    const autosave = this.projects.loadAutosave();
    const items = [];
    if (autosave && autosave.format === 'stararena-editor-project') {
      items.push(`<div class="ed-modal-list-item"><b>Auto-zapis (ostatnia sesja)</b><small>${escapeHtml(autosave.name || 'Bez nazwy')}</small><button class="ed-primary-btn" data-autosave="1">Przywróć</button></div>`);
    }
    for (const p of list) {
      items.push(`<div class="ed-modal-list-item"><b>${escapeHtml(p.name)}</b><small>${new Date(p.updatedAt).toLocaleString('pl-PL')}</small><button class="ed-primary-btn" data-open="${escapeHtml(p.id)}">Otwórz</button><button class="ed-danger-btn" data-del="${escapeHtml(p.id)}">✕</button></div>`);
    }
    const html = items.length ? `<div class="ed-modal-list">${items.join('')}</div>`
      : '<p style="color:var(--ed-muted)">Brak zapisanych projektów. Użyj Plik → Zapisz projekt.</p>';
    this.openModal({
      title: 'Zapisane projekty (IndexedDB)',
      html,
      actions: [
        { label: 'Importuj plik projektu JSON…', action: () => { this.closeModal(); this.pickFile('.json,application/json'); } },
        { label: 'Zamknij', primary: true, action: () => this.closeModal() },
      ],
      onOpen: (m) => {
        m.querySelectorAll('[data-autosave]').forEach((b) => b.addEventListener('click', async () => {
          await this.io.openProjectData(autosave);
          this.closeModal();
        }));
        m.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', async () => {
          const rec = await this.projects.loadProject(b.dataset.open);
          if (rec) { await this.io.openProjectData(rec.data); this.closeModal(); }
        }));
        m.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
          await this.projects.deleteProject(b.dataset.del);
          await this.dialogProjects();
        }));
      },
    });
  }

  dialogShortcuts() {
    const rows = [
      ['Cofnij / Ponów', 'Ctrl+Z / Ctrl+Y'], ['Zapisz projekt', 'Ctrl+S'], ['Otwórz plik', 'Ctrl+O'],
      ['Zapisz jako / Eksport', 'Ctrl+Shift+S'], ['Kopiuj / Wytnij / Wklej', 'Ctrl+C / X / V'],
      ['Zaznacz wszystko / Usuń zaznaczenie', 'Ctrl+A / Ctrl+D'],
      ['Pędzel / Ołówek / Gumka', 'B / P / E'], ['Wiaderko / Pipeta / Tekst', 'G / I / T'],
      ['Zaznaczenie / Przesuwanie / Przycinanie', 'M / V / C'],
      ['Rozmiar pędzla', '[ / ]'], ['Tymczasowa pipeta', 'Alt + klik'], ['Kolor tła', 'Prawy przycisk myszy'],
      ['Przesuwanie widoku', 'Spacja + przeciągnij / środkowy przycisk'], ['Powiększanie', 'Ctrl + rolka'],
      ['Przesuwanie zaznaczenia/warstwy', 'Strzałki (Shift = 10 px)'], ['Pełny ekran', 'F11'],
    ];
    this.openModal({
      title: 'Skróty klawiszowe',
      html: `<table class="ed-shortcut-table">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b.split(' / ').map((k) => `<span class="ed-kbd">${escapeHtml(k)}</span>`).join(' / ')}</td></tr>`).join('')}</table>`,
      actions: [{ label: 'Zamknij', primary: true, action: () => this.closeModal() }],
    });
  }

  dialogAbout() {
    this.openModal({
      title: 'StarArena Edytor Graficzny',
      html: '<p>Pełnoprawny edytor rasteryczny w przeglądarce: niezależne warstwy i grupy, pędzle z naciskiem pióra i stabilizacją, zaznaczenia, filtry z podglądem oraz zapis projektów w IndexedDB.</p><p style="color:var(--ed-muted)">Wszystkie dane przetwarzane są lokalnie na Twoim urządzeniu — nic nie jest wysyłane na serwer.</p>',
      actions: [{ label: 'OK', primary: true, action: () => this.closeModal() }],
    });
  }

  /* ---------- Floating text editor ---------- */

  openTextEditor({ x, y, settings, onPreview, onCommit, onCancel }) {
    const box = this.$('textEditor');
    const area = this.$('textArea');
    const pos = this.engine.docToScreen(x, y);
    box.style.left = `${clamp(pos.x, 8, this.$('viewport').clientWidth - 290)}px`;
    box.style.top = `${clamp(pos.y, 8, this.$('viewport').clientHeight - 150)}px`;
    box.hidden = false;
    this.$('textFont').value = settings.font;
    this.$('textSize').value = settings.size;
    this.$('textBold').classList.toggle('active', settings.bold);
    this.$('textItalic').classList.toggle('active', settings.italic);
    this.$('textAlign').value = settings.align;
    area.value = '';
    area.focus();

    const getStyle = () => ({
      font: this.$('textFont').value,
      size: clamp(Number(this.$('textSize').value) || 36, 6, 400),
      bold: this.$('textBold').classList.contains('active'),
      italic: this.$('textItalic').classList.contains('active'),
      align: this.$('textAlign').value,
      color: { ...this.color.fg },
    });
    const preview = () => onPreview(area.value, getStyle());
    const finish = (commit) => {
      if (this.textSession?.finished) return;
      if (this.textSession) this.textSession.finished = true;
      box.hidden = true;
      this.textSession = null;
      if (commit) onCommit(area.value, getStyle());
      else onCancel();
    };
    this.textSession = { finish };
    area.addEventListener('input', preview);
    area.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') finish(false);
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) finish(true);
    });
    this.$('textCommit').onclick = () => finish(true);
    this.$('textCancel').onclick = () => finish(false);
    this.$('textBold').onclick = () => { this.$('textBold').classList.toggle('active'); preview(); area.focus(); };
    this.$('textItalic').onclick = () => { this.$('textItalic').classList.toggle('active'); preview(); area.focus(); };
    for (const id of ['textFont', 'textSize', 'textAlign']) this.$(id).onchange = preview;
  }

  showCropBar(rect) {
    this.$('cropBar').hidden = !rect;
  }

  /* ---------- Shortcuts ---------- */

  isTyping() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  bindShortcuts() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!this.$('modalBackdrop').hidden) { this.closeModal(); return; }
        if (this.textSession) { this.textSession.finish(false); return; }
        this.tools.cancel();
        this.showCropBar(null);
        this.closeMenus();
        return;
      }
      if (this.isTyping()) return;
      if (!this.$('modalBackdrop').hidden) return;
      const ctrl = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (ctrl) {
        const map = {
          z: () => e.shiftKey ? this.engine.redo() : this.engine.undo(),
          y: () => this.engine.redo(),
          s: () => e.shiftKey ? this.dialogSaveAs() : this.saveProject(),
          o: () => this.pickFile('image/png,image/jpeg,image/webp,.json'),
          c: () => this.engine.copy(),
          x: () => this.engine.cut(),
          v: () => this.engine.paste(),
          a: () => this.engine.selection.selectAll(),
          d: () => this.engine.selection.clear(),
          j: () => this.engine.layers.duplicate(this.engine.layers.activeId),
          n: () => e.shiftKey ? this.engine.layers.addGroup() : this.dialogNew(),
          i: () => this.engine.selection.invert(),
          '1': () => this.engine.zoom100(),
          '0': () => this.engine.fitToScreen(),
        };
        if (map[key]) { e.preventDefault(); map[key](); return; }
      }

      if (e.key === 'F11') { e.preventDefault(); this.toggleFullscreen(); return; }
      if (e.key === 'F1') { e.preventDefault(); this.dialogShortcuts(); return; }
      if (e.key === 'Enter') {
        if (this.tools.current === 'polygon') { this.tools.finishPolygon(); return; }
        if (this.tools.state?.kind === 'crop') { this.tools.confirmCrop(); return; }
      }
      if (e.key === ' ' && !e.repeat) {
        e.preventDefault();
        this.engine.spacePan = true;
        this.$('edApp').classList.add('space-pan');
        return;
      }
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
        this.tools.nudge(delta[0], delta[1]);
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.engine.clearLayer(); return; }
      if (e.key === '+' || e.key === '=') { this.engine.zoomIn(); return; }
      if (e.key === '-') { this.engine.zoomOut(); return; }
      if (e.key === '[') { this.tools.setSetting('size', clamp(this.tools.settings.size - 2, 1, 300)); return; }
      if (e.key === ']') { this.tools.setSetting('size', clamp(this.tools.settings.size + 2, 1, 300)); return; }

      const toolKeys = {
        b: 'brush', p: 'pencil', e: 'eraser', g: 'bucket', i: 'eyedropper', t: 'text',
        m: 'selectRect', v: 'move', c: 'crop', l: 'line', r: 'rectangle', o: 'ellipse',
        k: 'selectLasso', u: 'blur', x: () => this.color.swap(), d: () => this.color.reset(),
      };
      if (toolKeys[key]) {
        e.preventDefault();
        if (typeof toolKeys[key] === 'function') toolKeys[key]();
        else this.tools.setTool(toolKeys[key]);
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === ' ') {
        this.engine.spacePan = false;
        this.$('edApp').classList.remove('space-pan');
      }
    });
    this.$('modalBackdrop').addEventListener('click', (e) => {
      if (e.target === this.$('modalBackdrop')) this.closeModal();
    });
  }
}
