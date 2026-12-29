const HEADING = /^[A-Z][A-Z0-9_]*$/;
const RECORD_SECTIONS = {
  HEAD: 'head', SECTION: 'sections', STARTPOINT: 'startpoints', BLOCK: 'blocks',
  BGO: 'bgos', NPC: 'npcs', DOORS: 'doors', PHYSICS: 'physics', LAYERS: 'layers',
  EVENTS_CLASSIC: 'events', TILES: 'tiles', SCENERY: 'scenery', PATHS: 'paths',
  MUSICBOXES: 'musicBoxes', LEVELS: 'levels',
};

function balanced(text) {
  let quoted = false;
  let escaped = false;
  let brackets = 0;
  for (const char of text) {
    if (escaped) { escaped = false; continue; }
    if (quoted && char === '\\') { escaped = true; continue; }
    if (char === '"') { quoted = !quoted; continue; }
    if (!quoted && char === '[') brackets += 1;
    if (!quoted && char === ']') brackets = Math.max(0, brackets - 1);
  }
  return !quoted && !escaped && brackets === 0;
}

function quotedValue(raw) {
  let value = '';
  for (let i = 1; i < raw.length - 1; i += 1) {
    const char = raw[i];
    if (char !== '\\' || i + 1 >= raw.length - 1) { value += char; continue; }
    const next = raw[++i];
    value += next === 'n' ? '\n' : next === 'r' ? '\r' : next === 't' ? '\t' : next;
  }
  return value;
}

function value(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) return quotedValue(trimmed);
  if (trimmed !== '' && Number.isFinite(Number(trimmed))) return Number(trimmed);
  return trimmed;
}

/** Parse semicolon-delimited PGE fields, respecting quoted and nested values. */
export function parsePgeFields(record) {
  const fields = {};
  let index = 0;
  while (index < record.length) {
    while (index < record.length && /[\s;]/.test(record[index])) index += 1;
    if (index >= record.length) break;
    const colon = record.indexOf(':', index);
    if (colon < 0) throw new Error(`PGE field has no colon: ${record.slice(index, index + 80)}`);
    const key = record.slice(index, colon).trim();
    index = colon + 1;
    const start = index;
    let quoted = false;
    let escaped = false;
    let brackets = 0;
    for (; index < record.length; index += 1) {
      const char = record[index];
      if (escaped) { escaped = false; continue; }
      if (quoted && char === '\\') { escaped = true; continue; }
      if (char === '"') { quoted = !quoted; continue; }
      if (!quoted && char === '[') brackets += 1;
      else if (!quoted && char === ']') brackets = Math.max(0, brackets - 1);
      else if (!quoted && brackets === 0 && char === ';') break;
    }
    fields[key] = value(record.slice(start, index));
    if (record[index] === ';') index += 1;
  }
  return fields;
}

const unique = (values) => [...new Set(values.filter((item) => item !== undefined && item !== null && item !== ''))].sort((a, b) => {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b));
});
const id = (record) => Number(record.ID);
const text = (record, key) => record[key] === undefined ? '' : String(record[key]);

/** Read PGE LVLX/WLDX records without executing content. */
export function parsePge(source, { filename = null } = {}) {
  if (typeof source !== 'string') throw new TypeError('PGE input must be text');
  const records = Object.fromEntries(Object.values(RECORD_SECTIONS).map((key) => [key, []]));
  let current = null;
  let buffer = '';
  let bufferLine = 1;
  const lines = source.split(/\r\n|\n|\r/);
  const flush = () => {
    if (!buffer.trim()) { buffer = ''; return; }
    const target = RECORD_SECTIONS[current];
    if (target) {
      try { records[target].push(parsePgeFields(buffer)); }
      catch (error) { throw new Error(`${filename || 'PGE'} ${current} line ${bufferLine}: ${error.message}`); }
    }
    buffer = '';
  };
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (!current) {
      if (HEADING.test(trimmed) && !trimmed.endsWith('_END')) {
        current = trimmed;
        bufferLine = index + 1;
      }
      continue;
    }
    if (trimmed === `${current}_END` && !buffer.trim()) { current = null; continue; }
    if (!buffer.trim()) bufferLine = index + 1;
    buffer += `${buffer ? '\n' : ''}${line}`;
    if (balanced(buffer)) flush();
  }
  if (buffer.trim() || current) throw new Error(`${filename || 'PGE'}: unterminated ${current || 'record'}`);

  const kind = records.tiles.length || records.levels.length || records.scenery.length ? 'world' : 'level';
  const numericIds = (items) => unique(items.map(id).filter(Number.isFinite));
  const result = {
    format: 'pge', kind, filename,
    counts: {
      blocks: records.blocks.length, bgos: records.bgos.length, npcs: records.npcs.length,
      warps: records.doors.length, water: records.physics.length, layers: records.layers.length,
      events: records.events.length, sections: records.sections.length,
      startpoints: records.startpoints.length,
    },
    worldCounts: {
      levels: records.levels.length, tiles: records.tiles.length, scenery: records.scenery.length,
      paths: records.paths.length, music: records.musicBoxes.length,
    },
    assets: {
      blocks: numericIds(records.blocks), bgos: numericIds(records.bgos), npcs: numericIds(records.npcs),
      backgrounds: unique(records.sections.map((record) => Number(record.BG)).filter(Number.isFinite)),
      music: unique([
        ...records.sections.map((record) => Number(record.MZ)),
        ...records.events.map((record) => Number(record.MU)),
      ].filter(Number.isFinite)),
      customMusic: unique(records.sections.map((record) => text(record, 'MF'))),
      tiles: numericIds(records.tiles), scenery: numericIds(records.scenery), paths: numericIds(records.paths),
      levels: numericIds(records.levels),
    },
    layers: unique(records.layers.map((record) => text(record, 'LR'))),
    events: unique(records.events.map((record) => text(record, 'ET'))),
    levelFiles: unique([...records.doors.map((record) => text(record, 'LF')), ...records.levels.map((record) => text(record, 'LF'))]),
  };
  if (kind === 'world') {
    result.title = text(records.head[0] || {}, 'TL');
    result.introLevel = text(records.head[0] || {}, 'IT');
  }
  return result;
}
