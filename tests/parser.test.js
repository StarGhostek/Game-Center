import test from 'node:test';
import assert from 'node:assert/strict';
import { CSVReader, parseCSV, SMBXParseError, csvString } from '../smbx/csv.js';
import { parseLevel } from '../smbx/level.js';
import { parseWorld } from '../smbx/world.js';

const q = (value) => csvString(value);
const lines = (records) => `${records.join('\r\n')}\r\n`;

function levelFixture() {
  const records = ['64', '0', q('Parser fixture')];
  for (let id = 0; id < 21; id += 1) {
    records.push(String(id * 10), String(id * 20), String(1000 + id), String(2000 + id),
      String(id), '16291944', '#FALSE#', '#FALSE#', String(id + 1), '#FALSE#', '#FALSE#', q(`music-${id}.ogg`));
  }
  records.push('10', '20', '24', '54', '30', '40', '24', '60');
  records.push('32', '64', '32', '32', '605', '1001', '#FALSE#', '#TRUE#', q('Moving'), q('Hit'), q('Hit'), q(''));
  records.push('next');
  records.push('32', '96', '12', q('Default'));
  records.push('next');
  records.push('32', '128', '-1', '76', '2', '#FALSE#', q('Hello, "world"'), '#FALSE#', '#FALSE#', '#FALSE#',
    q('Default'), q('Activate'), q('Die'), q('Talk'), q(''), q('Moving'));
  records.push('next');
  records.push('0', '0', '32', '32', '1', '3', '1', q('level1.lvl'), '0', '#FALSE#', '#FALSE#', '100', '200',
    '0', q('Default'), '#FALSE#', '#FALSE#', '#TRUE#', '#FALSE#');
  records.push('next');
  records.push('0', '0', '320', '240', '1.5', '#FALSE#', q('Water'));
  records.push('next');
  records.push(q('Default'), '#FALSE#', q('Moving'), '#TRUE#');
  records.push('next');
  records.push(q('Level - Start'), q('Line one\nLine two'), '7', '0');
  for (let section = 0; section < 21; section += 1) {
    records.push(section === 0 ? q('Moving') : '', section === 0 ? q('Default') : '', '');
  }
  for (let section = 0; section < 21; section += 1) {
    records.push(String(section), String(section + 1), String(section * 10), String(section * 20),
      String(1000 + section), String(2000 + section));
  }
  records.push(q('StartTrigger'), '15', '#FALSE#');
  for (let i = 0; i < 10; i += 1) records.push(i === 3 ? '#TRUE#' : '#FALSE#');
  records.push('#TRUE#', q('Moving'), '2.5', '-3.5', '4.5', '-5.5', '2');
  return lines(records);
}

function worldFixture() {
  const records = ['56', q('Fixture world'), '#FALSE#', '#TRUE#', '#FALSE#', '#FALSE#', '#FALSE#',
    q('level0.lvl'), '#FALSE#', '#FALSE#', '7', q('Author one'), '', q('Author three'), '', ''];
  records.push('32', '64', '2', 'next');
  records.push('32', '96', '3', 'next');
  records.push('32', '128', '4', 'next');
  records.push('160', '448', '1', q('level0.lvl'), q('The Bros. Pad'), '-1', '-1', '-1', '-1', '0',
    '#FALSE#', '#FALSE#', '#TRUE#', '-1', '-1', '#FALSE#', 'next');
  records.push('448', '64', '1', 'next');
  return lines(records);
}

test('CSV reader preserves blank records, quotes, and multiline fields', () => {
  const rows = parseCSV('a,"b,b"\r\n"line 1\nline 2",c\r\n\r\n');
  assert.deepEqual(rows.map((row) => row.fields), [['a', 'b,b'], ['line 1\nline 2', 'c'], ['']]);
  assert.equal(rows[1].line, 2);
  assert.equal(csvString('a,"b"'), '"a,""b"""');
  const reader = new CSVReader('"next"\r\n');
  reader.expectNext();
  assert.equal(reader.eof, true);
});

test('CSV reader reports malformed numbers and unterminated quotes with source lines', () => {
  assert.throws(() => parseLevel(lines(['not-a-version'])), (error) => error instanceof SMBXParseError && /number/i.test(error.message));
  assert.throws(() => parseCSV('"unterminated'), /Unclosed quoted CSV field/);
});

test('level parser reads core records and all modern tails', () => {
  const level = parseLevel(levelFixture(), { filename: 'fixture.lvl' });
  assert.equal(level.version, 64);
  assert.equal(level.title, 'Parser fixture');
  assert.equal(level.sections.length, 21);
  assert.equal(level.players[0].present, true);
  assert.deepEqual(level.blocks[0], {
    x: 32, y: 64, width: 32, height: 32, id: 605, containedNpcId: 1001,
    invisible: false, slippery: true, layer: 'Moving', eventOnDestroy: 'Hit',
    eventOnHit: 'Hit', eventOnEmptyLayer: '',
  });
  assert.equal(level.bgos[0].layer, 'Default');
  assert.equal(level.npcs[0].special, 2);
  assert.equal(level.npcs[0].message, 'Hello, "world"');
  assert.equal(level.npcs[0].attachLayer, 'Moving');
  assert.equal(level.warps[0].levelFile, 'level1.lvl');
  assert.equal(level.warps[0].allowNPCs, true);
  assert.deepEqual(level.physicalEnvironments[0], { x: 0, y: 0, width: 320, height: 240, buoyancy: 1.5, quicksand: false, layer: 'Water' });
  assert.deepEqual(level.layers, [{ name: 'Default', hidden: false }, { name: 'Moving', hidden: true }]);
  assert.equal(level.events.length, 1);
  assert.equal(level.events[0].message, 'Line one\nLine two');
  assert.equal(level.events[0].layerChanges[0].hide, 'Moving');
  assert.equal(level.events[0].sectionSettings[20].right, 2020);
  assert.equal(level.events[0].controls.drop, true);
  assert.equal(level.events[0].movingLayer, 'Moving');
  assert.equal(level.events[0].cameraSpeedY, -5.5);
  assert.equal(level.bytesConsumed, parseCSV(levelFixture()).length);
});

test('world parser reads headers, all map groups, and start box', () => {
  const world = parseWorld(worldFixture(), { filename: 'fixture.wld' });
  assert.equal(world.version, 56);
  assert.equal(world.title, 'Fixture world');
  assert.deepEqual(world.unavailableCharacters, [false, true, false, false, false]);
  assert.equal(world.introLevel, 'level0.lvl');
  assert.deepEqual(world.authors, ['Author one', 'Author three']);
  assert.equal(world.tiles.length, 1);
  assert.equal(world.scenery.length, 1);
  assert.equal(world.paths.length, 1);
  assert.equal(world.levels[0].title, 'The Bros. Pad');
  assert.equal(world.levels[0].gameStart, true);
  assert.equal(world.music[0].id, 1);
});

test('unsupported future formats fail explicitly instead of being guessed', () => {
  assert.throws(() => parseLevel(lines(['65'])), /Unsupported SMBX level format/);
  assert.throws(() => parseWorld(lines(['65', q('Future')])), /Unsupported SMBX world format/);
});
