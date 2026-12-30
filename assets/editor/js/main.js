/* Bootstrap the StarArena graphics editor. */
import { CanvasEngine } from './engine.js';
import { ColorManager } from './color.js';
import { DrawingTools } from './tools.js';
import { ProjectManager, IO } from './io.js';
import { EditorUI } from './ui.js';

const $ = (id) => document.getElementById(id);

const engine = new CanvasEngine({
  display: $('viewCanvas'),
  rulerH: $('rulerH'),
  rulerV: $('rulerV'),
});

const color = new ColorManager();
const tools = new DrawingTools(engine, color);
engine.tools = tools;
const projects = new ProjectManager();
const io = new IO(engine, color, projects);
const ui = new EditorUI({ engine, tools, color, io, projects });

engine.newDocument(1024, 768, { background: 'transparent', name: 'Bez nazwy' });
ui.renderLayers();
ui.updateStatus();

$('cropConfirm').addEventListener('click', () => tools.confirmCrop());
$('cropCancel').addEventListener('click', () => {
  tools.cancel();
  ui.showCropBar(null);
});

// Expose for debugging / automated checks
window.__stararenaEditor = { engine, tools, color, io, projects, ui };

// Let the user restore the last autosaved session from the projects dialog.
const autosave = projects.loadAutosave();
if (autosave && autosave.format === 'stararena-editor-project' && autosave.layers?.nodes?.length) {
  ui.toast('Dostępny auto-zapis — odtwórz go w Plik → Moje projekty');
}
