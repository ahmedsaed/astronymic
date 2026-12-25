const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

function share() {
  const path = join(__dirname, '../lib/share.ts');
  assert.ok(existsSync(path), 'The share query codec has not been implemented');
  return require(path);
}

const homepage = 'https://example.com/';

test('Write shares the exact text and chart settings without unrelated query data or fragments', () => {
  const { makeShareUrl, readShareQuery } = share();
  const input = { mode: 'write', text: 'Nova & Luna? +♢\n星', glyphs: [], layout: 'spiral', branching: 65, trace: true };
  const url = new URL(makeShareUrl(`${homepage}?utm_campaign=draft#alphabet`, input));
  assert.deepEqual(Object.fromEntries(url.searchParams), { text: input.text, layout: 'spiral', branching: '65', trace: '1' });
  assert.equal(url.hash, '');
  const clean = new URL(makeShareUrl('https://sample:placeholder@example.com/', input));
  assert.equal(clean.username, '');
  assert.equal(clean.password, '');
  assert.deepEqual(readShareQuery(url.search), input);
});

test('a Read link restores the glyphs and view settings but not the unsent Write draft', () => {
  const { makeShareUrl, readShareQuery } = share();
  const input = { mode: 'read', text: 'Not shared', glyphs: ['S','T','A','R',' ','I',' '], layout: 'study', branching: 70, trace: false };
  const url = new URL(makeShareUrl(homepage, input));
  assert.deepEqual(Object.fromEntries(url.searchParams), { mode: 'read', glyphs: 'STAR I ', layout: 'study', branching: '70' });
  assert.deepEqual(readShareQuery(url.search), { ...input, text: 'STAR' });
});

test('ordinary home visits keep the example; an explicitly empty Write link stays empty', () => {
  const { readShareQuery } = share();
  assert.equal(readShareQuery('?utm_medium=social').text, 'STAR');
  assert.equal(readShareQuery('?text=').text, '');
});

test('untrusted links cannot exceed the text or glyph limit or set invalid options', () => {
  const { readShareQuery, SHARE_TEXT_LIMIT } = share();
  const { LIMIT } = require('../lib/astronymic.ts');
  assert.equal(readShareQuery(`?text=${'A'.repeat(1200)}`).text.length, SHARE_TEXT_LIMIT);
  const boundary = 'A'.repeat(SHARE_TEXT_LIMIT - 1);
  assert.equal(readShareQuery(`?text=${encodeURIComponent(`${boundary}🌟`)}`).text, boundary);
  const bad = readShareQuery(`?mode=read&glyphs=a++%26+${'b'.repeat(50)}+&layout=rotate&branching=Infinity&trace=yes`);
  assert.equal(bad.glyphs.join(''), `A ${'B'.repeat(LIMIT - 1)}`);
  assert.equal(bad.layout, 'constellation');
  assert.equal(bad.branching, 0);
  assert.equal(bad.trace, false);
  assert.equal(readShareQuery('?branching=101').branching, 0);
  assert.equal(readShareQuery('?branching=12').branching, 0);
});
