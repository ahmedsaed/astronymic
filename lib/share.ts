import { encode, LIMIT, type Symbol } from './astronymic.ts';
import type { Layout } from './plot';

export const SHARE_TEXT_LIMIT = 512;
const DEFAULT_TEXT = 'STAR';

export type ShareState = {
  mode: 'write' | 'read';
  text: string;
  glyphs: readonly Symbol[];
  layout: Layout;
  branching: number;
  trace: boolean;
};

function clipText(value: string): string {
  const clipped = value.slice(0, SHARE_TEXT_LIMIT);
  const last = clipped.charCodeAt(clipped.length - 1);
  return last >= 0xd800 && last <= 0xdbff ? clipped.slice(0, -1) : clipped;
}

function readGlyphs(value: string): Symbol[] {
  const { symbols, truncated } = encode(value.slice(0, SHARE_TEXT_LIMIT));
  const letterCount = symbols.filter(symbol => symbol !== ' ').length;
  if (!truncated && letterCount > 0 && letterCount < LIMIT && /\s$/u.test(value)) symbols.push(' ');
  return symbols;
}

export function readShareQuery(search: string): ShareState {
  const query = new URLSearchParams(search);
  const mode = query.get('mode') === 'read' ? 'read' : 'write';
  const layout = query.get('layout');
  const density = query.get('branching') ?? '';
  return {
    mode,
    text: mode === 'write' ? clipText(query.get('text') ?? DEFAULT_TEXT) : DEFAULT_TEXT,
    glyphs: mode === 'read' ? readGlyphs(query.get('glyphs') ?? '') : [],
    layout: layout === 'spiral' || layout === 'study' ? layout : 'constellation',
    branching: /^(?:[0-9]|[1-9][0-9]|100)$/.test(density) && Number(density) % 5 === 0 ? Number(density) : 0,
    trace: query.get('trace') === '1',
  };
}

export function makeShareUrl(base: string, state: ShareState): string {
  const url = new URL(base);
  url.username = '';
  url.password = '';
  url.hash = '';
  url.search = '';
  const query = url.searchParams;
  if (state.mode === 'read') {
    query.set('mode', 'read');
    query.set('glyphs', state.glyphs.join(''));
  } else {
    query.set('text', clipText(state.text));
  }
  if (state.layout !== 'constellation') query.set('layout', state.layout);
  if (state.branching) query.set('branching', String(state.branching));
  if (state.trace) query.set('trace', '1');
  return url.href;
}
