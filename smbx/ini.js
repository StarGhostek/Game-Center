/** A small, non-executing reader for the SMBX/PGE INI metadata files. */
export function parseINI(text) {
  if (typeof text !== 'string') throw new TypeError('INI input must be text');
  const root = {};
  let section = root;
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) continue;
    const header = line.match(/^\[([^\]]+)\]$/);
    if (header) {
      const name = header[1].trim();
      section = root[name] ??= {};
      continue;
    }
    const equals = line.indexOf('=');
    if (equals < 0) continue;
    const key = line.slice(0, equals).trim();
    let value = line.slice(equals + 1).trim();
    // Strip an unquoted trailing comment. Quoted values may contain semicolons.
    let quoted = false;
    for (let i = 0; i < value.length; i += 1) {
      if (value[i] === '"') quoted = !quoted;
      if (!quoted && value[i] === ';' && (i === 0 || /\s/.test(value[i - 1]))) {
        value = value.slice(0, i).trim();
        break;
      }
    }
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      value = value.slice(1, -1).replaceAll('\\"', '"').replaceAll('\\\\', '\\');
    }
    section[key] = value;
  }
  return root;
}

export function iniNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function iniBoolean(value, fallback = false) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    if (/^(true|1|yes|on)$/i.test(value.trim())) return true;
    if (/^(false|0|no|off)$/i.test(value.trim())) return false;
  }
  return fallback;
}
