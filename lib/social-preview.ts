import { encode } from './astronymic';
import { makeShareUrl, readShareQuery } from './share';
import { SHARE_IMAGE_PATH, SHARE_PATH } from './share-paths';
import { siteUrl, socialImage } from './site';

export const previewOrigin = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
  ? new URL(`https://${process.env.VERCEL_URL}`)
  : siteUrl;

export const chartImage = { width: socialImage.width, height: socialImage.height, type: 'image/png', alt: 'A star chart drawn in Astronymic glyphs.' };

type SearchParams = Record<string, string | string[] | undefined>;
const shareKeys = ['mode', 'text', 'glyphs', 'layout', 'branching', 'trace'] as const;

export function shareSearch(params: SearchParams): string {
  const query = new URLSearchParams();
  for (const key of shareKeys) {
    const value = params[key];
    const first = Array.isArray(value) ? value[0] : value;
    if (first !== undefined) query.set(key, first);
  }
  return query.size ? `?${query}` : '';
}

export function previewDrawing(search: string) {
  const query = new URLSearchParams(search);
  const state = readShareQuery(search);
  if (state.mode === 'write' && !query.has('text')) return null;
  const symbols = state.mode === 'read' ? state.glyphs : encode(state.text).symbols;
  if (!symbols.length) return null;
  const branching = state.mode === 'read' || state.layout === 'study' ? 0 : state.branching;
  return { state, symbols, branching };
}

export function shareCard(search: string) {
  const drawing = previewDrawing(search);
  if (!drawing) return { url: SHARE_PATH, image: socialImage };
  const { state, symbols, branching } = drawing;
  const url = makeShareUrl(new URL(SHARE_PATH, previewOrigin).href, state);
  const imageUrl = new URL(makeShareUrl(new URL(SHARE_IMAGE_PATH, previewOrigin).href, {
    ...state, text: symbols.join(''), glyphs: symbols, branching, trace: false,
  }));
  // Refresh the image in CDN caches without changing the shared drawing URL.
  imageUrl.searchParams.set('v', '2');
  return { url, image: { ...chartImage, url: imageUrl.href } };
}
