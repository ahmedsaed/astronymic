# Astronymic

An unofficial constellation-writing studio inspired by [The Alchemy Book](https://www.instagram.com/the_alchemy_book/). Phase 1 is a frontend-only Next.js application. No accounts, database, runtime server, or uploads. Fonts are bundled; text and glyph selections stay in the browser.

## Run locally

Requires Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. `npm run build` exports static assets to `out/`; serve that directory from any static host. For a local check of the actual export, run `python3 -m http.server 4816 --bind 127.0.0.1 --directory out` and open http://127.0.0.1:4816.

**Share** saves the active text or glyph sequence and the chart settings in the URL. No account is needed; the content is readable from the URL, so do not share private text this way. Social apps show the site's static card, not the contents of your drawing. Opening a shared link sends its query to the hosting provider, which may log it.

The build uses `https://astronymic-kappa.vercel.app` for the canonical URL, social cards, and sitemap. If you move to a custom domain, set `SITE_URL` to its HTTPS origin in the build environment and rebuild. Share links use the origin from which the studio was opened.

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

## Phase 1 conventions

- **Write:** Latin A–Z only. Case is folded, whitespace separates words, unsupported characters are reported and omitted, and the chart plots up to 32 letters. Each word has its own start ring. **Constellation** uses sloping spans, **Spiral** starts on the upper-right side and curls inward counterclockwise, with deterministic variation by word and position, and **Study** stays flat and unbranched. **Branching** controls how many eligible junctions are used in the first two layouts; words shorter than four letters stay unbranched. At a fork, turn clockwise from the line you came in on, read the leaf, then return to continue. This is our working convention, not a claim about all of the original script’s traversal rules. **Trace** labels spans with letters only. SVG export preserves the chart and Trace setting but omits decorative stars.
- **Read:** Manually select matching glyphs in order; the browser reads that sequence back as text. It does not recognize photos, handwriting, or other SVGs.
- **Source of truth:** A–Z was transcribed from the supplied alphabet screenshot with the supplied *Astronymic: A Guide to Constellation Writing* as a working reference. The [creator’s tutorial link](https://www.instagram.com/p/De7NweIBW_y/) is listed there; its full rules were not independently verified. The dipped J is only a prototype convention. No canonical branching, traversal, vowel attachment, punctuation, or digit rules are asserted.

`lib/astronymic.ts` describes the script independently of rendering. `lib/plot.ts` returns spans with coordinates, so a later real-sky comparison can use the drawing geometry rather than reading pixels or decorative stars.
