import assert from 'node:assert/strict';
import { test } from 'node:test';

const base = new URL(process.env.PREVIEW_TEST_URL ?? 'http://127.0.0.1:4816');
const crawler = { 'User-Agent': 'Slackbot-LinkExpanding 1.0' };
const dimensions = [1200, 630];

async function tags(path) {
  const response = await fetch(new URL(path, base), { headers: crawler });
  assert.equal(response.status, 200, path);
  const html = await response.text();
  const head = html.split('</head>', 1)[0];
  const images = [...head.matchAll(/<meta property="og:image" content="([^"]+)"/g)];
  assert.equal(images.length, 1, `Expected one Open Graph image in <head> for ${path}`);
  const image = new URL(images[0][1].replaceAll('&amp;', '&'));
  const twitter = head.match(/<meta name="twitter:image" content="([^"]+)"/);
  assert.equal(twitter?.[1].replaceAll('&amp;', '&'), image.href, path);
  return { head, image, html };
}

async function png(image) {
  const response = await fetch(new URL(image.pathname + image.search, base));
  assert.equal(response.status, 200, image.pathname);
  assert.match(response.headers.get('content-type'), /^image\/png\b/);
  const data = Buffer.from(await response.arrayBuffer());
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], dimensions);
  return data;
}

test('crawler gets a distinct chart PNG for each drawing and layout, without Trace text', async () => {
  const queries = ['text=STAR&layout=spiral&branching=50&trace=1', 'text=ORION', 'text=STAR&layout=study', 'mode=read&glyphs=JAZZ+SKY&branching=90'];
  const pages = await Promise.all(queries.map(query => tags(`/share?${query}`)));
  const images = await Promise.all(pages.map(({ image }) => png(image)));
  for (const [i, { head, image }] of pages.entries()) {
    assert.match(head, /<meta name="robots" content="noindex, follow"/);
    assert.equal(image.pathname, '/share/image');
    assert.equal(image.searchParams.has('trace'), false);
    for (const other of images.slice(i + 1)) assert.notDeepEqual(images[i], other);
  }
  assert.match(pages[0].html, /data-trace-label="true"/);
  assert.match(pages[3].html, /data-glyph="J"/);
  const ignoredBranching = await tags('/share?mode=read&glyphs=JAZZ+SKY');
  assert.equal(ignoredBranching.image.href, pages[3].image.href);
});

test('home and empty shares retain the generic card', async () => {
  const home = await tags('/');
  assert.equal(home.image.pathname, '/social-card.png');
  for (const query of ['', '?text=%F0%9F%8C%9F', '?mode=read&glyphs=']) {
    assert.equal((await tags(`/share${query}`)).image.href, home.image.href);
  }
  assert.equal((await fetch(new URL('/share/image?text=!', base))).status, 404);
});

test('preview handles a maximum-size chart deterministically', async () => {
  const text = 'BCHPQJVW'.repeat(8);
  const { image } = await tags(`/share?text=${text}&layout=spiral&branching=100`);
  assert.equal(image.searchParams.get('text'), text.slice(0, 32));
  assert.deepEqual(await png(image), await png(image));
});

test('share metadata points at the new card artwork without changing the share URL', async () => {
  const { head, image } = await tags('/share?text=STAR');
  assert.equal(image.searchParams.get('v'), '2', 'Use a new image URL so caches can fetch the updated sky');
  assert.match(head, /<meta property="og:url" content="https:\/\/[^"/]+\/share\?text=STAR"/);
  await png(image);
});
