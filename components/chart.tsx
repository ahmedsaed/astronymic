import type { CSSProperties, Ref } from 'react';
import { GLYPHS, type Letter, type Point } from '../lib/astronymic';
import { distanceToStroke, type Plot, type Span } from '../lib/plot';

type GlyphProps = { letter: Letter; from: Point; to: Point; endpoints?: boolean };

function Star({ x, y, radius, fill }: { x: number; y: number; radius: number; fill: string }) {
  const inset = radius * .24;
  return <path fill={fill} d={`M ${x} ${y - radius} l ${inset} ${radius - inset} ${radius - inset} ${inset} ${inset - radius} ${inset} ${-inset} ${radius - inset} ${-inset} ${inset - radius} ${inset - radius} ${-inset} ${radius - inset} ${-inset} Z`} />;
}

function Glyph({ letter, from, to, endpoints }: GlyphProps) {
  const { shape, marks } = GLYPHS[letter];
  // Glyph positions are defined relative to page-left, independently of reading direction.
  const [left, right] = from[0] <= to[0] ? [from, to] : [to, from];
  const dx = right[0] - left[0];
  const dy = right[1] - left[1];
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  const paths = [`M 0 0 H ${length}`];
  const corners: Point[] = [];
  if (shape === 'triangle-up' || shape === 'triangle-down') {
    const sign = shape === 'triangle-up' ? -1 : 1;
    const apex = sign * length * .28;
    paths.push(`M 0 0 L ${length / 2} ${apex} L ${length} 0`);
    corners.push([length / 2, apex]);
  } else if (shape === 'trapezoid') {
    const top = -length * .25;
    paths.push(`M 0 0 L ${length * .28} ${top} H ${length * .72} L ${length} 0`);
    corners.push([length * .28, top], [length * .72, top]);
  } else if (shape === 'dip') {
    paths[0] = `M 0 0 Q ${length / 2} ${length * .23} ${length} 0`;
  } else if (shape === 'double') {
    paths[0] = `M 0 -2.2 H ${length} M 0 2.2 H ${length}`;
  } else if (shape === 'slashes') {
    paths.push(`M ${length * .43} 5 l 7 -10 M ${length * .53} 5 l 7 -10`);
  }
  return <g data-glyph={letter} transform={`translate(${left.join(' ')}) rotate(${angle})`}>
    {paths.map(path => <path key={path} d={path} fill="none" stroke="#c4d4cf" strokeWidth="1.15" strokeLinecap="round" />)}
    {corners.map(([x, y]) => <Star key={x} x={x} y={y} radius={4.1} fill="#fff3ca" />)}
    {marks.map(([x, y]) => <Star key={`${x}/${y}`} x={x * length} y={y * length} radius={2.85} fill="#eecb8b" />)}
    {endpoints && <><Star x={0} y={0} radius={5} fill="#fff3ca" /><Star x={length} y={0} radius={5} fill="#fff3ca" /></>}
  </g>;
}

export function GlyphTile({ letter }: { letter: Letter }) {
  return <svg aria-hidden="true" viewBox="0 0 92 54" focusable="false"><Glyph letter={letter} from={[9, 28]} to={[83, 28]} endpoints /></svg>;
}

function tracePositions(spans: readonly Span[]): Point[] {
  const placed: Point[] = [];
  spans.forEach((span, i) => {
    const { from, to, letter } = span;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const dir = from[0] < to[0] ? 1 : -1;
    const nx = dir * (from[1] - to[1]) / length;
    const ny = dir * (to[0] - from[0]) / length;
    const shape = GLYPHS[letter].shape;
    const preferred = shape === 'triangle-down' || shape === 'dip' ? -1 : 1;
    let best: { point: Point; score: number } | undefined;
    for (const side of [preferred, -preferred]) {
      for (const t of [.5, .36, .64]) {
        for (const offset of [27, 37]) {
          const point: Point = [from[0] + t * (to[0] - from[0]) + nx * side * offset, from[1] + t * (to[1] - from[1]) + ny * side * offset];
          const gap = Math.min(30, ...spans.map((other, j) => i === j ? Infinity : distanceToStroke(point, other)),
            ...placed.map(([x, y]) => Math.hypot(x - point[0], y - point[1])));
          const score = gap - (side === preferred ? 0 : 4) - Math.abs(.5 - t) * 15 - (offset - 27) * .3;
          if (!best || score > best.score) best = { point, score };
        }
      }
    }
    if (best) placed.push(best.point);
  });
  return placed;
}

export function Chart({ chart, trace, name, svgRef }: { chart: Plot; trace: boolean; name: string; svgRef: Ref<SVGSVGElement> }) {
  const stars = new Map<string, { at: Point; start: boolean }>();
  const labels = trace ? tracePositions(chart.spans) : [];
  for (const { from, to, start } of chart.spans) {
    stars.set(from.join('/'), { at: from, start });
    stars.set(to.join('/'), { at: to, start: false });
  }
  return <svg ref={svgRef} className="drawing" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={name} viewBox={`0 0 ${chart.width} ${chart.height}`} style={{ '--drawing-width': `${chart.width}px`, '--drawing-min': `${Math.ceil(chart.width * .58)}px` } as CSSProperties}>
    {chart.spans.map(({ letter, from, to }, i) => <Glyph key={i} letter={letter} from={from} to={to} />)}
    {Array.from(stars.values(), ({ at: [x, y], start }) => <g key={`${x}/${y}`}>
      {start && <circle cx={x} cy={y} r="12" fill="none" stroke="#dcb475" strokeWidth="1.05" />}
      <Star x={x} y={y} radius={6.1} fill="#fff3ca" />
    </g>)}
    {labels.map(([x, y], i) => <text key={i} data-trace-label="true" x={x} y={y} textAnchor="middle" dominantBaseline="middle" fill="#f4ce91" stroke="#17242e" strokeWidth="3" paintOrder="stroke" fontFamily="monospace" fontSize="14">{chart.spans[i].letter}</text>)}
  </svg>;
}

// Stable decorative stars: unrelated to the letters and never included in exports.
const dust = Array.from({ length: 115 }, (_, i) => ({
  x: ((i * 743 + i * i * 47 + 91) % 991) + 5,
  y: ((i * 349 + i * i * 41 + 38) % 449) + 5,
  r: i % 8 === 0 ? 1.25 : i % 3 === 0 ? .82 : .48,
  opacity: .15 + (i % 6) * .10,
}));

export function Sky() {
  return <svg className="sky" aria-hidden="true" viewBox="0 0 1000 460" preserveAspectRatio="xMidYMid slice">
    <g fill="none" stroke="#99abb0" strokeWidth="1" opacity=".14">
      <path d="M70 225H930 M500 34V425" strokeDasharray="2 7" />
      <ellipse cx="500" cy="225" rx="178" ry="120" /><ellipse cx="500" cy="225" rx="266" ry="179" strokeDasharray="2 6" />
      <path d="M95 76v-14h14 M891 62h14v14 M905 380v14h-14 M109 394H95v-14 M500 48h-9m9 0h9 M500 402h-9m9 0h9" />
    </g>
    {dust.map(({ x, y, r, opacity }, i) => <circle key={i} cx={x} cy={y} r={r} opacity={opacity} fill={i % 5 === 0 ? '#f7d6a1' : '#b5cbd6'} />)}
    <g fill="#d9b780" opacity=".65">
      <Star x={179} y={112} radius={4} fill="#d6bc93" /><Star x={820} y={337} radius={4.5} fill="#d6bc93" /><Star x={770} y={100} radius={3} fill="#d6bc93" />
    </g>
  </svg>;
}
