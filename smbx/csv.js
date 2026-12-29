/**
 * SMBX64 uses CSV-like records: one record per line, with quoted strings.
 * This parser deliberately keeps blank records and reports their source line.
 */
export class SMBXParseError extends Error {
  constructor(message, line = null, value = null) {
    super(line == null ? message : `${message} (line ${line})`);
    this.name = 'SMBXParseError';
    this.line = line;
    this.value = value;
  }
}

export function parseCSV(text) {
  if (typeof text !== 'string') throw new TypeError('SMBX input must be text');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let line = 1;
  let rowLine = 1;
  let sawAny = false;

  const finishField = () => {
    row.push(field);
    field = '';
  };
  const finishRow = () => {
    finishField();
    rows.push({ fields: row, line: rowLine });
    row = [];
    rowLine = line + 1;
  };

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    sawAny = true;
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
        if (char === '\n') line += 1;
      }
      continue;
    }

    if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === ',') {
      finishField();
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      finishRow();
      line += 1;
      rowLine = line;
    } else {
      field += char;
    }
  }

  if (quoted) throw new SMBXParseError('Unclosed quoted CSV field', rowLine);
  // A final newline terminates the preceding record; it does not create a new one.
  if (!sawAny || !/[\r\n]$/.test(text) || field.length || row.length) finishRow();
  return rows;
}

export class CSVReader {
  constructor(text) {
    this.rows = parseCSV(text);
    this.index = 0;
  }

  get eof() {
    return this.index >= this.rows.length;
  }

  get line() {
    return this.rows[this.index]?.line ?? null;
  }

  peek() {
    return this.rows[this.index]?.fields[0] ?? null;
  }

  read() {
    if (this.eof) throw new SMBXParseError('Unexpected end of SMBX file', this.line);
    const record = this.rows[this.index];
    this.index += 1;
    return record.fields[0] ?? '';
  }

  readRecord() {
    if (this.eof) throw new SMBXParseError('Unexpected end of SMBX file', this.line);
    return this.rows[this.index++];
  }

  skip() {
    this.read();
  }

  expectNext() {
    const record = this.readRecord();
    if (record.fields[0]?.toLowerCase() !== 'next') {
      throw new SMBXParseError(`Expected "next" separator, received ${JSON.stringify(record.fields[0])}`, record.line);
    }
  }

  remaining() {
    return this.rows.slice(this.index);
  }
}

export function numberValue(reader, integer = true) {
  const record = reader.readRecord();
  const raw = record.fields[0] ?? '';
  const value = Number(raw);
  if (raw.trim() === '' || !Number.isFinite(value)) {
    throw new SMBXParseError(`Expected a number, received ${JSON.stringify(raw)}`, record.line, raw);
  }
  return integer ? Math.trunc(value) : value;
}

export function booleanValue(reader) {
  const record = reader.readRecord();
  const raw = record.fields[0] ?? '';
  if (raw.toUpperCase() === '#TRUE#') return true;
  if (raw.toUpperCase() === '#FALSE#') return false;
  throw new SMBXParseError(`Expected #TRUE# or #FALSE#, received ${JSON.stringify(raw)}`, record.line, raw);
}

export function stringValue(reader) {
  const record = reader.readRecord();
  return record.fields[0] ?? '';
}

export function csvString(value) {
  const text = String(value ?? '');
  // SMBX writers quote strings when they contain CSV delimiters or newlines.
  if (/[",\r\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export function csvBool(value) {
  return value ? '#TRUE#' : '#FALSE#';
}
