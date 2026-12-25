import type { Letter, Point, Symbol } from './astronymic';

export type Layout = 'constellation' | 'study' | 'spiral';
export type Span = { letter: Letter; from: Point; to: Point; start: boolean };
export type Plot = { width: number; height: number; spans: Span[]; junctions: number };
type Stroke = Pick<Span, 'from' | 'to'>;

const STEP = 78;
const TAU = 2 * Math.PI;
const OFFSETS = [20, -30, 2, -39, -2, 29, -14, 7];
const pointAngle = (from: Point, to: Point) => Math.atan2(to[1] - from[1], to[0] - from[0]);
const clockwise = (from: number, to: number) => (to - from + TAU) % TAU;

function spiral(count: number, word: string, wordIndex: number): Point[] {
  // Seed ornamental variation by spelling and occurrence, not by render time.
  let seed = wordIndex + 1;
  for (const letter of word) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0;
  const sample = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const phase = -.52 - .29 * sample();
  const pitch = 35 + 18 * sample();
  const innerRadius = 30 + 16 * sample();
  const chord = 94 + 19 * sample();
  const stretch = .87 + .28 * sample();
  let theta = 0;
  const turns = [theta];
  for (let i = 0; i < count; i++) {
    const radius = innerRadius + pitch * theta;
    theta += Math.min(1.4, chord * (.92 + .16 * sample()) / Math.hypot(radius, pitch));
    turns.push(theta);
  }
  const points: Point[] = [];
  // Read from the outer, upper-right end inward. Decreasing angles turn
  // counterclockwise in SVG's downward-positive coordinate system.
  for (const turn of turns.reverse()) {
    const radius = innerRadius + pitch * turn;
    const angle = phase + turn - theta;
    const y = radius * Math.sin(angle);
    let x = stretch * radius * Math.cos(angle);
    const previous = points.at(-1);
    if (previous) {
      // Nudge nearly vertical chords so it is still clear which side is above.
      const dx = x - previous[0];
      const minimum = .34 * Math.abs(y - previous[1]);
      if (Math.abs(dx) < minimum) x = previous[0] + (dx < 0 ? -minimum : minimum);
    }
    points.push([x, y]);
  }
  return points;
}

function backbone(count: number, layout: Layout, word: string, wordIndex: number): Point[] {
  if (layout === 'spiral') return spiral(count, word, wordIndex);
  const phase = (wordIndex * 2) % OFFSETS.length;
  return Array.from({ length: count + 1 }, (_, i) => [
    i * STEP, layout === 'study' ? 0 : OFFSETS[(i + phase) % OFFSETS.length],
  ]);
}

export function distanceToStroke([x, y]: Point, { from, to }: Stroke): number {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const t = Math.max(0, Math.min(1, ((x - from[0]) * dx + (y - from[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - from[0] - t * dx, y - from[1] - t * dy);
}

function clearance(a: Stroke, b: Stroke): number {
  const side = ([x, y]: Point, { from, to }: Stroke) => (to[0] - from[0]) * (y - from[1]) - (to[1] - from[1]) * (x - from[0]);
  if (side(a.from, b) * side(a.to, b) < 0 && side(b.from, a) * side(b.to, a) < 0) return 0;
  return Math.min(distanceToStroke(a.from, b), distanceToStroke(a.to, b), distanceToStroke(b.from, a), distanceToStroke(b.to, a));
}

function leaf(hub: Point, parent: Point, next: Point, strokes: readonly Stroke[]): Point {
  const arrival = pointAngle(hub, parent);
  const continuation = pointAngle(hub, next);
  const sweep = clockwise(arrival, continuation);
  let best: { point: Point; score: number } | undefined;
  // Only place leaves before the continuing span in the clockwise sweep from the parent.
  for (const length of [76, 66, 90]) {
    for (let degrees = 28; degrees < sweep * 180 / Math.PI - 21; degrees += 3) {
      const angle = continuation - degrees * Math.PI / 180;
      const dx = length * Math.cos(angle);
      const dy = length * Math.sin(angle);
      if (Math.abs(dx) < .34 * Math.abs(dy)) continue;
      const point: Point = [hub[0] + dx, hub[1] + dy];
      const branch = { from: hub, to: point };
      // Shared endpoints are intentional; still keep a leaf clear of their adjacent strokes.
      const gap = Math.min(...strokes.map(stroke => stroke.from === hub || stroke.to === hub
        ? distanceToStroke(point, stroke) : clearance(branch, stroke)));
      const score = Math.min(gap, 42) - .25 * Math.abs(degrees - 52) - .2 * Math.abs(length - 76);
      if (!best || score > best.score) best = { point, score };
    }
  }
  // Keep a valid clockwise order even if the preferred clearance is unavailable.
  if (best) return best.point;
  const angle = arrival + sweep / 2;
  return [hub[0] + 76 * Math.cos(angle), hub[1] + 76 * Math.sin(angle)];
}

function wordPlot(word: string, branches: ReadonlySet<number>, layout: Layout, wordIndex: number) {
  const points = backbone(word.length - branches.size, layout, word, wordIndex);
  const strokes: Stroke[] = points.slice(1).map((to, i) => ({ from: points[i], to }));
  let j = 0;
  const spans: Span[] = [];
  for (let i = 0; i < word.length; i++) {
    const from = points[j];
    const to = branches.has(i) ? leaf(from, points[j - 1], points[j + 1], strokes) : points[++j];
    const span = { letter: word[i] as Letter, from, to, start: i === 0 };
    if (branches.has(i)) strokes.push(span);
    spans.push(span);
  }
  const all = spans.flatMap(({ from, to }) => [from, to]);
  const xs = all.map(point => point[0]);
  const ys = all.map(point => point[1]);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { spans, left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

export function plot(symbols: readonly Symbol[], layout: Layout, density = 0): Plot {
  const words = symbols.join('').split(' ').filter(Boolean);
  const branches = words.map(() => new Set<number>());
  const candidates = words.flatMap((word, wordIndex) => Array.from(
    { length: Math.max(0, Math.floor((word.length - 2) / 2)) }, (_, i) => ({ wordIndex, index: 2 + 2 * i }),
  )).sort((a, b) => a.index - b.index);
  const junctions = layout === 'study' ? 0 : Math.ceil(candidates.length * Math.min(100, Math.max(0, density)) / 100);
  for (const { wordIndex, index } of candidates.slice(0, junctions)) branches[wordIndex].add(index);

  const GAP = 94;
  const ROW_WIDTH = 720;
  const rows: { words: ReturnType<typeof wordPlot>[]; width: number; height: number }[] = [];
  words.forEach((word, i) => {
    const drawing = wordPlot(word, branches[i], layout, i);
    const row = rows.at(-1);
    if (row && row.width + GAP + drawing.width <= ROW_WIDTH) {
      row.words.push(drawing);
      row.width += GAP + drawing.width;
      row.height = Math.max(row.height, drawing.height);
    } else {
      rows.push({ words: [drawing], width: drawing.width, height: drawing.height });
    }
  });
  const contentHeight = rows.reduce((sum, row) => sum + row.height, Math.max(0, rows.length - 1) * GAP);
  const width = Math.ceil(Math.max(490, ...rows.map(row => row.width + GAP)));
  const height = Math.ceil(Math.max(244, contentHeight + GAP));
  let y = (height - contentHeight) / 2;
  const spans: Span[] = [];
  for (const row of rows) {
    let x = (width - row.width) / 2;
    for (const word of row.words) {
      const translate = ([px, py]: Point): Point => [px + x - word.left, py + y - word.top + (row.height - word.height) / 2];
      spans.push(...word.spans.map(span => ({ ...span, from: translate(span.from), to: translate(span.to) })));
      x += word.width + GAP;
    }
    y += row.height + GAP;
  }
  return { width, height, spans, junctions };
}
