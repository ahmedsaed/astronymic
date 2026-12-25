const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

function model() {
  const file = join(__dirname, '../lib/astronymic.ts');
  assert.ok(existsSync(file), 'The alphabet model has not been implemented');
  return require(file);
}

test('all 26 rendered glyph definitions are distinct and can be read back', () => {
  const { ALPHABET, encode, decode } = model();
  const text = 'ABCDE FGHIJ KLMNO PQRST UVWXYZ';
  assert.equal(new Set(ALPHABET.map(({ shape, marks }) => JSON.stringify([shape, marks]))).size, 26);
  assert.equal(decode(encode(text).symbols), text);
});

test('lowercase and whitespace are normalized; unsupported characters are reported', () => {
  const { encode, decode } = model();
  const { symbols, omitted } = encode('  Star!\n log 2ßİéK⭐ ');
  assert.equal(decode(symbols), 'STAR LOG');
  assert.deepEqual(omitted, ['!', '2', 'ß', 'İ', 'é', 'K', '⭐']);
});

test('a full canvas never silently truncates the reported input', () => {
  const { encode, decode, LIMIT } = model();
  const result = encode('A'.repeat(LIMIT) + ' B');
  assert.equal(decode(result.symbols), 'A'.repeat(LIMIT));
  assert.equal(result.truncated, true);
  assert.equal(encode('A'.repeat(LIMIT) + ' ').truncated, false);
});

test('the provisional J is explicitly marked, not presented as a verified variant of I', () => {
  const { ALPHABET } = model();
  assert.deepEqual(ALPHABET.filter(glyph => glyph.provisional).map(glyph => glyph.letter), ['J']);
});

test('a word starts at a marked span, with no connection between words', () => {
  assert.ok(existsSync(join(__dirname, '../lib/plot.ts')), 'The plotting model has not been implemented');
  const { encode } = model();
  const { plot } = require('../lib/plot.ts');
  const chart = plot(encode('STAR LOG').symbols, 'constellation');
  assert.equal(chart.spans.length, 7);
  assert.deepEqual(chart.spans.flatMap((span, i) => span.start ? [i] : []), [0, 4]);
  assert.deepEqual(chart.spans[0].to, chart.spans[1].from);
  assert.notDeepEqual(chart.spans[3].to, chart.spans[4].from);
});

test('study mode keeps each word straight; constellation mode avoids vertical strokes and clips no spans', () => {
  assert.ok(existsSync(join(__dirname, '../lib/plot.ts')), 'The plotting model has not been implemented');
  const { encode } = model();
  const { plot } = require('../lib/plot.ts');
  const symbols = encode('ABCDEFGHIJKL MNOPQRSTUVW X').symbols;
  const study = plot(symbols, 'study');
  assert.ok(study.spans.every(({ from, to }) => from[1] === to[1]));
  const chart = plot(symbols, 'constellation');
  assert.ok(chart.spans.some(({ from, to }) => from[1] !== to[1]));
  for (const { from, to } of chart.spans) {
    assert.ok(to[0] > from[0]);
    for (const [x, y] of [from, to]) {
      assert.ok(x >= 0 && x < chart.width);
      assert.ok(y >= 0 && y < chart.height);
    }
  }
});

function junctions(chart) {
  const counts = new Map();
  for (const { from } of chart.spans) {
    const key = from.join(',');
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.values()].filter(count => count > 1).length;
}

function readClockwise(chart) {
  const byStar = new Map();
  for (const span of chart.spans) {
    const key = span.from.join(',');
    const out = byStar.get(key) || [];
    out.push(span);
    byStar.set(key, out);
  }
  const angle = (at, point) => Math.atan2(point[1] - at[1], point[0] - at[0]);
  function follow(span) {
    const arrival = angle(span.to, span.from);
    const turn = edge => (angle(span.to, edge.to) - arrival + 2 * Math.PI) % (2 * Math.PI);
    const next = [...(byStar.get(span.to.join(',')) || [])].sort((a, b) => turn(a) - turn(b));
    return span.letter + next.map(follow).join('');
  }
  return chart.spans.filter(span => span.start).map(follow).join(' ');
}

test('STAR can share the end of T while A comes before R clockwise', () => {
  const { encode } = model();
  const { plot } = require('../lib/plot.ts');
  for (const layout of ['constellation', 'spiral']) {
    const chart = plot(encode('STAR').symbols, layout, 100);
    const [, t, a, r] = chart.spans;
    assert.deepEqual(a.from, t.to);
    assert.deepEqual(r.from, t.to);
    assert.notDeepEqual(a.to, r.to);
    assert.equal(readClockwise(chart), 'STAR');
  }
});

test('branch density increases the number of junctions; Study always stays flat', () => {
  const { encode } = model();
  const { plot } = require('../lib/plot.ts');
  const symbols = encode('ASTRONYMIC CONSTELLATIONS').symbols;
  for (const layout of ['constellation', 'spiral']) {
    const counts = [0, 50, 100].map(density => junctions(plot(symbols, layout, density)));
    assert.equal(counts[0], 0);
    assert.ok(counts[0] < counts[1] && counts[1] < counts[2], `${layout}: ${counts}`);
  }
  assert.equal(junctions(plot(symbols, 'study', 100)), 0);
});

test('a spiral curls back while preserving readable stroke angles and word boundaries', () => {
  const { encode } = model();
  const { plot } = require('../lib/plot.ts');
  const text = 'ASTRONYMIC CONSTELLATIONS';
  for (const density of [0, 25, 50, 100]) {
    const chart = plot(encode(text).symbols, 'spiral', density);
    assert.equal(readClockwise(chart), text);
    assert.ok(chart.spans.some(({ from, to }) => to[0] < from[0]));
    assert.ok(chart.spans.some(({ from, to }) => to[0] > from[0]));
    assert.ok(chart.spans.every(({ from, to }) => Math.abs(to[0] - from[0]) >= .30 * Math.abs(to[1] - from[1])));
    assert.ok(chart.spans.every(({ from, to }) => [from, to].every(([x, y]) => x > 30 && x < chart.width - 30 && y > 30 && y < chart.height - 30)));
  }
});

function strokeTurns(spans) {
  const angles = spans.map(({ from, to }) => Math.atan2(to[1] - from[1], to[0] - from[0]));
  return angles.slice(1).map((angle, i) => (angle - angles[i] + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
}

test('STAR starts upper-right and follows a counterclockwise spine even with a clockwise fork', () => {
  const { encode } = model();
  const { plot } = require('../lib/plot.ts');
  for (const density of [0, 100]) {
    const { spans } = plot(encode('STAR').symbols, 'spiral', density);
    const spine = density ? [spans[0], spans[1], spans[3]] : spans;
    const [[x, y], ...points] = [spine[0].from, ...spine.map(span => span.to)];
    assert.ok(x > (Math.min(...points.map(p => p[0])) + Math.max(x, ...points.map(p => p[0]))) / 2);
    assert.ok(y < (Math.max(...points.map(p => p[1])) + Math.min(y, ...points.map(p => p[1]))) / 2);
    assert.ok(spine[0].to[0] < x, 'first span heads left');
    assert.ok(strokeTurns(spine).every(turn => turn < 0), 'spine turns counterclockwise in SVG coordinates');
    assert.equal(readClockwise({ spans }), 'STAR');
  }
});

test('repeated words have different spiral shapes, not just different positions or rotations', () => {
  const { encode } = model();
  const { plot } = require('../lib/plot.ts');
  const symbols = encode('STAR STAR STAR').symbols;
  const chart = plot(symbols, 'spiral');
  const shapes = [0, 4, 8].map(start => strokeTurns(chart.spans.slice(start, start + 4)).map(turn => turn.toFixed(3)).join(','));
  assert.equal(new Set(shapes).size, 3);
  assert.deepEqual(plot(symbols, 'spiral'), chart, 'same input keeps the same layout');
});
