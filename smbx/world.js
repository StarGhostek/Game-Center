import { CSVReader, SMBXParseError, booleanValue, numberValue, stringValue } from './csv.js';
import { parseLevel } from './level.js';

function requireWorldVersion(version) {
  if (!Number.isInteger(version) || version < 1 || version > 64) {
    throw new SMBXParseError(`Unsupported SMBX world format ${version}; supported formats are 1–64`);
  }
}

function readTriples(reader, fields, { final = false } = {}) {
  const records = [];
  while (!reader.eof && reader.peek()?.toLowerCase() !== 'next' && (final ? reader.peek() !== '' : true)) {
    const record = {};
    for (const [name, read] of fields) record[name] = read(reader);
    records.push(record);
  }
  if (!final) {
    if (reader.eof) throw new SMBXParseError('Unterminated SMBX world record section; expected "next"');
    reader.read(); // Consume the separator before the following group.
  }
  return records;
}

/** Parse an SMBX64 .wld world map. No level files or assets are loaded implicitly. */
export function parseWorld(text, { filename = null } = {}) {
  const reader = new CSVReader(text);
  const version = numberValue(reader);
  requireWorldVersion(version);
  const title = stringValue(reader);
  const unavailableCharacters = [];
  if (version >= 55) {
    const count = version >= 56 ? 5 : 4;
    for (let i = 0; i < count; i += 1) unavailableCharacters.push(booleanValue(reader));
  }
  let introLevel = null;
  let hubStyled = false;
  let restartLevel = false;
  if (version >= 3) {
    introLevel = stringValue(reader);
    hubStyled = booleanValue(reader);
    restartLevel = booleanValue(reader);
  }
  const requiredStars = version >= 20 ? numberValue(reader) : 0;
  const authors = [];
  if (version >= 17) {
    for (let i = 0; i < 5; i += 1) {
      const author = stringValue(reader);
      if (author) authors.push(author);
    }
  }
  const tiles = readTriples(reader, [['x', (r) => numberValue(r)], ['y', (r) => numberValue(r)], ['id', (r) => numberValue(r)]]);
  const scenery = readTriples(reader, [['x', (r) => numberValue(r)], ['y', (r) => numberValue(r)], ['id', (r) => numberValue(r)]]);
  const paths = readTriples(reader, [['x', (r) => numberValue(r)], ['y', (r) => numberValue(r)], ['id', (r) => numberValue(r)]]);
  const levels = readTriples(reader, [
    ['x', (r) => numberValue(r)], ['y', (r) => numberValue(r)], ['id', (r) => numberValue(r)],
    ['file', (r) => stringValue(r)], ['title', (r) => stringValue(r)],
    ['topExit', (r) => numberValue(r)], ['leftExit', (r) => numberValue(r)],
    ['bottomExit', (r) => numberValue(r)], ['rightExit', (r) => numberValue(r)],
    ['enterWarp', (r) => version >= 4 ? numberValue(r) : 0],
    ['alwaysVisible', (r) => version >= 22 ? booleanValue(r) : false],
    ['pathBackground', (r) => version >= 22 ? booleanValue(r) : false],
    ['gameStart', (r) => version >= 22 ? booleanValue(r) : version < 22 && false],
    ['gotoX', (r) => version >= 22 ? numberValue(r) : null],
    ['gotoY', (r) => version >= 22 ? numberValue(r) : null],
    ['bigPathBackground', (r) => version >= 22 ? booleanValue(r) : false],
  ]);
  // The legacy level-1 start rule only applies to old world formats.
  if (version < 22) {
    const first = levels.find((level) => level.id === 1);
    if (first) first.gameStart = true;
  }
  const music = readTriples(reader, [['x', (r) => numberValue(r)], ['y', (r) => numberValue(r)], ['id', (r) => numberValue(r)]], { final: true });
  if (!reader.eof && reader.peek()?.toLowerCase() === 'next') reader.read();
  if (!reader.eof && reader.peek() !== '') {
    throw new SMBXParseError(`Unexpected trailing SMBX world data ${JSON.stringify(reader.peek())}`, reader.line);
  }
  return { format: 'smbx64', kind: 'world', version, filename, title, unavailableCharacters,
    introLevel, hubStyled, restartLevel, requiredStars, authors, tiles, scenery, paths, levels, music,
    complete: true, bytesConsumed: reader.index };
}

/** Resolve world level boxes to local level documents, reporting missing files per box. */
export function resolveWorldLevels(world, readLevel) {
  const resolved = [];
  const missing = [];
  for (const box of world.levels) {
    if (!box.file) continue;
    try {
      const level = readLevel(box.file);
      if (typeof level?.then === 'function') throw new TypeError('resolveWorldLevels expects a synchronous reader');
      resolved.push({ box, level });
    } catch (error) {
      missing.push({ box, error });
    }
  }
  return { levels: resolved, missing };
}

export { parseLevel };
