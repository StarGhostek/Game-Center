import { CSVReader, SMBXParseError, booleanValue, numberValue, stringValue } from './csv.js';

const optional = (reader, version, minimum, read) => version >= minimum ? read() : undefined;
const positiveInteger = (value) => Number.isInteger(value) && value >= 0;

function requireVersion(version, kind) {
  if (!Number.isInteger(version) || version < 1 || version > 64) {
    throw new SMBXParseError(`Unsupported SMBX ${kind} format ${version}; supported formats are 1–64`);
  }
}

function readSections(reader, version) {
  const count = version >= 8 ? 21 : 6;
  const sections = [];
  for (let id = 0; id < count; id += 1) {
    const left = numberValue(reader);
    const top = numberValue(reader);
    const bottom = numberValue(reader);
    const right = numberValue(reader);
    const musicId = numberValue(reader);
    const backgroundColor = numberValue(reader);
    const wrapHorizontal = booleanValue(reader);
    const offscreenExit = booleanValue(reader);
    const background = numberValue(reader);
    const lockLeftScroll = optional(reader, version, 1, () => booleanValue(reader));
    const underwater = optional(reader, version, 30, () => booleanValue(reader));
    const musicFile = optional(reader, version, 2, () => stringValue(reader));
    sections.push({ id, bounds: { left, top, bottom, right }, musicId, musicFile: musicFile ?? '',
      backgroundColor, wrapHorizontal, offscreenExit, background, lockLeftScroll: lockLeftScroll ?? false,
      underwater: underwater ?? false });
  }
  // Older files only physically contain their first six sections. Fill the rest in memory.
  while (sections.length < 21) {
    const id = sections.length;
    sections.push({ id, bounds: { left: 0, top: 0, bottom: 0, right: 0 }, musicId: 0,
      musicFile: '', backgroundColor: 16291944, wrapHorizontal: false, offscreenExit: false,
      background: 0, lockLeftScroll: false, underwater: false });
  }
  return sections;
}

function readPlayerPoints(reader) {
  const points = [];
  for (let id = 1; id <= 2; id += 1) {
    const x = numberValue(reader);
    const y = numberValue(reader);
    const width = numberValue(reader);
    const height = numberValue(reader);
    points.push({ id, x, y, width, height, present: Boolean(x || y || width || height) });
  }
  return points;
}

function readUntilNext(reader, readRecord) {
  const records = [];
  while (!reader.eof && reader.peek()?.toLowerCase() !== 'next') records.push(readRecord(reader));
  if (reader.eof) throw new SMBXParseError('Unterminated SMBX record section; expected "next"');
  reader.read(); // Consume the quoted "next" separator before the following group.
  return records;
}

function readBlocks(reader, version) {
  return readUntilNext(reader, (input) => {
    const x = numberValue(input);
    const y = numberValue(input);
    const height = numberValue(input);
    const width = numberValue(input);
    const id = numberValue(input);
    const containedNpcId = numberValue(input);
    const invisible = booleanValue(input);
    const slippery = optional(input, version, 61, () => booleanValue(input));
    const layer = optional(input, version, 10, () => stringValue(input));
    const eventOnDestroy = optional(input, version, 14, () => stringValue(input));
    const eventOnHit = optional(input, version, 14, () => stringValue(input));
    const eventOnEmptyLayer = optional(input, version, 14, () => stringValue(input));
    if (!positiveInteger(id)) throw new SMBXParseError(`Invalid block ID ${id}`, input.line);
    return { x, y, width, height, id, containedNpcId, invisible, slippery: slippery ?? false,
      layer: layer ?? '', eventOnDestroy, eventOnHit, eventOnEmptyLayer };
  });
}

function readBGOs(reader, version) {
  return readUntilNext(reader, (input) => {
    const x = numberValue(input);
    const y = numberValue(input);
    const id = numberValue(input);
    const layer = optional(input, version, 10, () => stringValue(input));
    return { x, y, id, layer: layer ?? '' };
  });
}

const NPC_SPECIAL = new Set([76, 121, 122, 123, 124, 161, 176, 177, 243, 244, 28, 229, 230, 232, 233, 234, 236, 288, 289, 260]);
const NPC_CONTENTS = new Set([91, 96, 283, 284]);

function readNPCs(reader, version) {
  return readUntilNext(reader, (input) => {
    const x = numberValue(input);
    const y = numberValue(input);
    const direction = numberValue(input);
    const id = numberValue(input);
    let special = null;
    let contents = null;
    // Format 15 and older has no special value for parakoopa 76. Format 31 and older uses 2 for Cheep-Cheep 28.
    if (NPC_SPECIAL.has(id) && !(id === 76 && version < 15) && !(id === 28 && version < 31)) {
      special = numberValue(input);
    }
    if (NPC_CONTENTS.has(id)) {
      contents = numberValue(input);
      if (id === 91 && (contents === 288 || contents === 289 || contents === 260)) special = numberValue(input);
    }
    let generator = false;
    let generatorDirection = 1;
    let generatorType = 1;
    let generatorPeriod = 0;
    if (version >= 3) {
      generator = booleanValue(input);
      if (generator) {
        generatorDirection = Math.max(1, numberValue(input));
        generatorType = numberValue(input);
        generatorPeriod = numberValue(input);
      }
    }
    const message = optional(input, version, 5, () => stringValue(input)) ?? '';
    const friendly = optional(input, version, 6, () => booleanValue(input)) ?? false;
    const noMove = optional(input, version, 6, () => booleanValue(input)) ?? false;
    const boss = optional(input, version, 9, () => booleanValue(input)) ?? [15, 39, 86].includes(id);
    const layer = optional(input, version, 10, () => stringValue(input)) ?? '';
    const eventOnActivate = optional(input, version, 10, () => stringValue(input));
    const eventOnDeath = optional(input, version, 10, () => stringValue(input));
    const eventOnTalk = optional(input, version, 10, () => stringValue(input));
    const eventOnEmptyLayer = optional(input, version, 14, () => stringValue(input));
    const attachLayer = optional(input, version, 63, () => stringValue(input));
    return { x, y, direction, id, special, contents, generator, generatorDirection, generatorType,
      generatorPeriod, message, friendly, noMove, boss, layer, eventOnActivate, eventOnDeath,
      eventOnTalk, eventOnEmptyLayer, attachLayer };
  });
}

function readWarps(reader, version) {
  const warps = [];
  while (!reader.eof && reader.peek()?.toLowerCase() !== 'next' && (version >= 10 || reader.peek() !== '')) {
    const entranceX = numberValue(reader);
    const entranceY = numberValue(reader);
    const exitX = numberValue(reader);
    const exitY = numberValue(reader);
    const entranceDirection = numberValue(reader);
    const exitDirection = numberValue(reader);
    const type = numberValue(reader);
    const levelFile = optional(reader, version, 3, () => stringValue(reader)) ?? '';
    const targetWarp = optional(reader, version, 3, () => numberValue(reader));
    const entranceLocked = optional(reader, version, 3, () => booleanValue(reader)) ?? false;
    const exitLocked = optional(reader, version, 4, () => booleanValue(reader)) ?? false;
    const worldX = optional(reader, version, 4, () => numberValue(reader));
    const worldY = optional(reader, version, 4, () => numberValue(reader));
    const requiredStars = optional(reader, version, 7, () => numberValue(reader));
    const layer = optional(reader, version, 12, () => stringValue(reader)) ?? '';
    const unusedFlag = optional(reader, version, 12, () => booleanValue(reader));
    const noVehicles = optional(reader, version, 23, () => booleanValue(reader)) ?? false;
    const allowNPCs = optional(reader, version, 25, () => booleanValue(reader)) ?? false;
    const locked = optional(reader, version, 26, () => booleanValue(reader)) ?? false;
    warps.push({ entrance: { x: entranceX, y: entranceY }, exit: { x: exitX, y: exitY },
      entranceDirection, exitDirection, type, levelFile, targetWarp, entranceLocked, exitLocked,
      worldX, worldY, requiredStars, layer, unusedFlag, noVehicles, allowNPCs, locked });
  }
  if (!reader.eof && reader.peek()?.toLowerCase() === 'next') reader.read();
  return warps;
}

function readPhysicalEnvironments(reader, version) {
  if (version < 29) return [];
  return readUntilNext(reader, (input) => {
    const x = numberValue(input);
    const y = numberValue(input);
    const width = numberValue(input);
    const height = numberValue(input);
    const buoyancy = numberValue(input, false);
    const quicksand = optional(input, version, 62, () => booleanValue(input)) ?? false;
    const layer = optional(input, version, 0, () => stringValue(input)) ?? '';
    return { x, y, width, height, buoyancy, quicksand, layer };
  });
}

function readLayers(reader, version) {
  if (version < 10) return [];
  const layers = [];
  while (!reader.eof && reader.peek()?.toLowerCase() !== 'next') {
    const name = stringValue(reader);
    const hidden = booleanValue(reader);
    layers.push({ name, hidden });
  }
  if (reader.eof) throw new SMBXParseError('Unterminated SMBX layer section; expected "next"');
  reader.read(); // Consume the separator before events.
  return layers;
}

function readEvents(reader, version, sectionCount) {
  if (version < 10) return [];
  const events = [];
  while (!reader.eof && reader.peek() !== '' && reader.peek()?.toLowerCase() !== 'next') {
    const name = stringValue(reader);
    const message = optional(reader, version, 11, () => stringValue(reader)) ?? '';
    const soundId = optional(reader, version, 14, () => numberValue(reader));
    const endGame = optional(reader, version, 18, () => numberValue(reader));
    const layerChanges = [];
    for (let section = 0; section < sectionCount; section += 1) {
      const hide = stringValue(reader);
      const show = stringValue(reader);
      const toggle = optional(reader, version, 14, () => stringValue(reader)) ?? '';
      layerChanges.push({ section, hide, show, toggle });
    }
    const sectionSettings = [];
    if (version >= 13) {
      for (let section = 0; section < 21; section += 1) {
        sectionSettings.push({ section, musicId: numberValue(reader), backgroundId: numberValue(reader),
          left: numberValue(reader), top: numberValue(reader), bottom: numberValue(reader), right: numberValue(reader) });
      }
    }
    const trigger = optional(reader, version, 26, () => stringValue(reader)) ?? '';
    const triggerTimer = optional(reader, version, 26, () => numberValue(reader));
    const noSmoke = optional(reader, version, 27, () => booleanValue(reader)) ?? false;
    const controls = {};
    if (version >= 28) {
      for (const control of ['altJump', 'altRun', 'down', 'drop', 'jump', 'left', 'right', 'run', 'start', 'up']) {
        controls[control] = booleanValue(reader);
      }
    }
    const autostart = optional(reader, version, 32, () => booleanValue(reader)) ?? false;
    const movingLayer = optional(reader, version, 32, () => stringValue(reader)) ?? '';
    const layerSpeedX = optional(reader, version, 32, () => numberValue(reader, false)) ?? 0;
    const layerSpeedY = optional(reader, version, 32, () => numberValue(reader, false)) ?? 0;
    const cameraSpeedX = optional(reader, version, 33, () => numberValue(reader, false)) ?? 0;
    const cameraSpeedY = optional(reader, version, 33, () => numberValue(reader, false)) ?? 0;
    const scrollSection = optional(reader, version, 33, () => numberValue(reader));
    events.push({ name, message, soundId, endGame, layerChanges, sectionSettings, trigger, triggerTimer,
      noSmoke, controls, autostart, movingLayer: movingLayer || null, layerSpeedX, layerSpeedY,
      cameraSpeedX, cameraSpeedY, scrollSection });
  }
  return events;
}

/**
 * Parse an SMBX64 .lvl document without executing scripts or loading assets.
 * Unknown future fields are not guessed: format versions above 64 are rejected.
 */
export function parseLevel(text, { filename = null } = {}) {
  const reader = new CSVReader(text);
  const version = numberValue(reader);
  requireVersion(version, 'level');
  const stars = optional(reader, version, 17, () => numberValue(reader)) ?? 0;
  const title = optional(reader, version, 60, () => stringValue(reader)) ?? '';
  const sections = readSections(reader, version);
  const players = readPlayerPoints(reader);
  const blocks = readBlocks(reader, version);
  const bgos = readBGOs(reader, version);
  const npcs = readNPCs(reader, version);
  const warps = readWarps(reader, version);
  const physicalEnvironments = readPhysicalEnvironments(reader, version);
  const layers = readLayers(reader, version);
  const events = readEvents(reader, version, version >= 8 ? 21 : 6);
  if (!reader.eof && reader.peek()?.toLowerCase() !== 'next') {
    throw new SMBXParseError(`Unexpected trailing SMBX level data ${JSON.stringify(reader.peek())}`, reader.line);
  }
  return { format: 'smbx64', kind: 'level', version, filename, title, stars, sections, players,
    blocks, bgos, npcs, warps, physicalEnvironments, layers, events,
    complete: true, bytesConsumed: reader.index };
}
