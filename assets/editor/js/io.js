/* Import / export (PNG, JPG, WEBP, project JSON) and IndexedDB project storage. */
import { canvasToBlob, createCanvas, downloadBlob, loadImage, uid } from './utils.js';

const DB_NAME = 'stararena-editor-db';
const STORE = 'projects';
const FALLBACK_KEY = 'stararena_editor_projects_fallback';
const AUTOSAVE_KEY = 'stararena_editor_autosave';

export class ProjectManager {
  async _db() {
    if (typeof indexedDB === 'undefined') return null;
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }

  _fallback() {
    try { return JSON.parse(localStorage.getItem(FALLBACK_KEY) || '{}'); } catch { return {}; }
  }

  _fallbackSave(map) {
    try { localStorage.setItem(FALLBACK_KEY, JSON.stringify(map)); } catch { /* quota */ }
  }

  async saveProject(project) {
    const db = await this._db();
    const record = {
      id: project.id || uid('project'),
      name: project.name || 'Bez nazwy',
      updatedAt: Date.now(),
      data: project.data || project,
    };
    if (db) {
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(record);
        tx.oncomplete = () => { db.close(); resolve(record); };
        tx.onerror = () => { db.close(); reject(new Error('Błąd zapisu projektu')); };
      });
    }
    const map = this._fallback();
    map[record.id] = record;
    this._fallbackSave(map);
    return record;
  }

  async listProjects() {
    const db = await this._db();
    if (db) {
      return new Promise((resolve) => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).getAll();
        req.onsuccess = () => {
          db.close();
          resolve((req.result || []).sort((a, b) => b.updatedAt - a.updatedAt));
        };
        req.onerror = () => { db.close(); resolve([]); };
      });
    }
    return Object.values(this._fallback()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async loadProject(id) {
    const db = await this._db();
    if (db) {
      return new Promise((resolve) => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).get(id);
        req.onsuccess = () => { db.close(); resolve(req.result || null); };
        req.onerror = () => { db.close(); resolve(null); };
      });
    }
    return this._fallback()[id] || null;
  }

  async deleteProject(id) {
    const db = await this._db();
    if (db) {
      return new Promise((resolve) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(id);
        tx.oncomplete = () => { db.close(); resolve(true); };
        tx.onerror = () => { db.close(); resolve(false); };
      });
    }
    const map = this._fallback();
    delete map[id];
    this._fallbackSave(map);
    return true;
  }

  async saveAutosave(data) {
    try { localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data)); } catch { /* quota */ }
  }

  loadAutosave() {
    try { return JSON.parse(localStorage.getItem(AUTOSAVE_KEY) || 'null'); } catch { return null; }
  }
}

export class IO {
  constructor(engine, color, projects, callbacks = {}) {
    this.engine = engine;
    this.color = color;
    this.projects = projects;
    this.callbacks = callbacks;
    this.projectId = null;
    this.projectName = 'Bez nazwy';
  }

  async _fileToCanvas(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      const canvas = createCanvas(img.naturalWidth || img.width, img.naturalHeight || img.height);
      canvas.getContext('2d').drawImage(img, 0, 0);
      return canvas;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async importImage(file, asLayer = false) {
    if (!file || !file.type.startsWith('image/')) throw new Error('Wybierz plik obrazu (PNG, JPG, WEBP)');
    const canvas = await this._fileToCanvas(file);
    const e = this.engine;
    if (!asLayer) {
      e.newDocument(canvas.width, canvas.height, { background: 'transparent', name: file.name.replace(/\.[^.]+$/, '') });
      const base = e.layers.nodes[0];
      base.name = 'Obraz';
      base.canvas.getContext('2d').drawImage(canvas, 0, 0);
      e.commit('Import obrazu');
      this.projectName = e.documentName;
    } else {
      const layer = e.layers.addLayer(file.name.replace(/\.[^.]+$/, ''));
      const x = Math.round((e.width - canvas.width) / 2);
      const y = Math.round((e.height - canvas.height) / 2);
      layer.canvas.getContext('2d').drawImage(canvas, x, y);
      e.commit('Import jako warstwa');
    }
    e.invalidate();
    return canvas;
  }

  async importFiles(fileList, asLayer = false) {
    const files = Array.from(fileList || []);
    let last = null;
    for (const file of files) {
      if (/\.stararena\.json$/i.test(file.name) || file.type === 'application/json') {
        await this.openProjectFile(file);
      } else {
        last = await this.importImage(file, asLayer || files.length > 1);
      }
    }
    return last;
  }

  getExportCanvas({ whiteBackground = false } = {}) {
    const e = this.engine;
    e.renderComposite();
    if (!whiteBackground) return e.composite;
    const out = createCanvas(e.width, e.height);
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, e.width, e.height);
    ctx.drawImage(e.composite, 0, 0);
    return out;
  }

  async exportImage(mime = 'image/png', { quality = 0.92, whiteBackground = false, filename = null } = {}) {
    const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/webp' ? 'webp' : 'png';
    const canvas = this.getExportCanvas({ whiteBackground: mime === 'image/jpeg' || whiteBackground });
    const blob = await canvasToBlob(canvas, mime, quality);
    const name = filename || `${this.projectName || 'grafika'}.${ext}`;
    downloadBlob(blob, name);
    return blob;
  }

  async serializeProject(name = this.projectName) {
    const e = this.engine;
    return {
      format: 'stararena-editor-project',
      version: 1,
      id: this.projectId || uid('project'),
      name: name || 'Bez nazwy',
      width: e.width,
      height: e.height,
      resolution: e.resolution,
      guides: e.guides.map((g) => ({ ...g })),
      layers: await e.layers.serialize(),
      color: {
        fg: this.color.hex,
        bg: this.color.bgHex,
        alpha: this.color.alpha,
        recent: this.color.recent,
        favorites: this.color.favorites,
      },
      savedAt: new Date().toISOString(),
    };
  }

  async openProjectData(data) {
    if (!data || data.format !== 'stararena-editor-project' || !data.layers) {
      throw new Error('Nieprawidłowy plik projektu');
    }
    const e = this.engine;
    e.width = data.width;
    e.height = data.height;
    e.resolution = data.resolution || 96;
    await e.layers.deserialize(data.layers);
    e.selection = new (e.selection.constructor)(e.width, e.height);
    e.selection.onChange = () => e.invalidate();
    e.guides = Array.isArray(data.guides) ? data.guides.map((g) => ({ ...g })) : [];
    e._syncCanvases();
    if (data.color) {
      this.color.setHex(data.color.fg || '#000000', 'fg', false);
      this.color.setHex(data.color.bg || '#ffffff', 'bg', false);
      this.color.setAlpha(data.color.alpha ?? 1);
      if (Array.isArray(data.color.recent)) this.color.recent = data.color.recent;
      if (Array.isArray(data.color.favorites)) this.color.favorites = data.color.favorites;
      this.color.emit(false);
    }
    this.projectId = data.id || uid('project');
    this.projectName = data.name || 'Bez nazwy';
    e.documentName = this.projectName;
    e.history.reset(e.snapshot(), 'Otwarcie projektu');
    e.fitToScreen();
    e.invalidate();
    this.callbacks.onProjectOpen?.(this.projectName);
    return data;
  }

  async openProjectFile(file) {
    const text = await file.text();
    const data = JSON.parse(text);
    return this.openProjectData(data);
  }

  async saveToStorage(name = this.projectName) {
    const data = await this.serializeProject(name);
    const rec = await this.projects.saveProject({ id: this.projectId, name, data });
    this.projectId = rec.id;
    this.projectName = rec.name;
    return rec;
  }

  async saveProjectFile() {
    const data = await this.serializeProject();
    const json = JSON.stringify(data);
    const blob = new Blob([json], { type: 'application/json' });
    const name = `${(this.projectName || 'projekt').replace(/\s+/g, '-')}.stararena.json`;
    downloadBlob(blob, name);
    return data;
  }

  async autosave() {
    try {
      const data = await this.serializeProject();
      await this.projects.saveAutosave(data);
    } catch { /* quota */ }
  }
}
