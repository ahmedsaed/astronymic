# Astronymic

An unofficial constellation-writing studio inspired by [The Alchemy Book](https://www.instagram.com/the_alchemy_book/). The studio is prerendered and editing happens in the browser. Next.js renders shared charts and social previews on demand. There are no accounts, database, or uploads.

## Run locally

Requires Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. This project needs a Next.js runtime (such as Vercel), not a static `out/` host. To check a production build locally, run `npm run build`, then `npm run start -- --port 4816`. In another terminal, run `npm run test:preview` against that server.

**Share** saves the active text or glyph sequence and the chart settings in the URL. New `/share` links advertise a PNG of the actual chart with no Trace labels; opening the link still restores Trace if selected. Older links to `/?text=…` still open the right drawing and retain the generic site card. Chat apps may cache previews or suppress them. Only share text you want others to see: the link contains the text or glyphs, hosting providers may log the query, and chat apps may cache the image.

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
