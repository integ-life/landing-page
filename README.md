# integ.life Landing Page

Static multilingual directory for the Integ.Life product family. Its core page
follows the workspace locale contract: `zh-CN`, `en`, `es`, `fr`, `de`, `id`,
`vi`, `th`, `ja`, and `ko`.

## Languages: one URL each

English is the source and stays at the root (`/`, `/brand/`). Every other language is a generated static page
under its own directory (`/zh/`, `/es/`, `/fr/`, `/de/`, `/id/`, `/vi/`, `/th/`, `/ja/`, `/ko/`; the brand page
also at `/zh/brand/`). Each version has its own `<html lang>`, title, description, body text, JSON-LD, a
self-referencing canonical and the full hreflang set (`x-default` = English). The language menu is plain links;
with JS, `shared-layout.js` turns them into the family bar's language select (@integ-life/ui 0.8.0 shell), which
navigates to the same URLs. The bar holds only the switcher, language and appearance: "Brand resources" and
"Product directory" live in each page's footer and the app link in the hero and first product card.
No script rewrites a page into another language; `site.js` only shows a one-time link to the reader's browser
language on the English pages.

- Edit the English pages in `docs/` and the copy in `scripts/portal-copy.mjs` / `scripts/brand-copy.mjs`.
- Run `node scripts/build-locales.mjs` and commit the generated `docs/<lang>/` pages and `docs/sitemap.xml`.
  `node --test tests/` fails when they are out of date.
- `/sites/` exists in one language only.

## Brand resources

The public brand hub lives at `/brand/`. Canonical, reusable files live under
`docs/assets/brand/`; add new public brand assets there and link them from the
hub. Retired marks and compatibility copies are removed after migration.

- `integ-life-wordmark.svg` — scalable horizontal wordmark
- `brand-tokens.css` — canonical public color tokens

The coherent master/product logo system lives in `docs/assets/brand/family/`.
Every product logo retains the master leaf and adds one fixed-position product
badge. These files are the only current public logo set; retired marks are not
kept in the published brand hub.

## Local preview

```bash
python3 -m http.server 8080 --directory docs
```

## Deployment

GitHub Pages publishes `docs/` from the `main` branch to `https://integ.life`.
The unified Integ.Life app is published at `https://app.integ.life`, with Notes, Todo, People, Money, Calendar and time tracking. The previous focused domains remain recovery clients for existing local data and installed PWAs.
Its source lives in `integ-life/life-on-golang` (`frontend/`) and is published to the `integ-life/life` gh-pages branch; the app calls the production backend directly at `https://api.integ.life`.

`docs/service-worker.js` is a permanent retirement worker for the PWA that used
to be served from `https://integ.life`. Do not remove or rename it: browsers with
the legacy root-scope registration must be able to update that exact URL, clear
the old Cache Storage entries, and unregister the worker.

## Investment (retired)

The `/investment/` options research page (SPY Wheel backtests) was retired on 2026-12-09. Its content moved to
the Knowledge Graph essay at https://knowledge.integ.life/investment/derivatives/what-the-wheel-earns/.
`docs/investment/index.html` is only a redirect to it (meta refresh plus `location.replace`, a canonical to the
essay and `noindex`), because GitHub Pages cannot send a 301. The old page, its data, `investment/src/`,
`scripts/build-investment.mjs` and the investment tests remain in git history; the last commit that had them is
`8070167`.

## Page analytics

The **Integ Life Portal** GA4 property uses its own production web stream
`G-S3SWEL5RC8`, separate from the app, Blog and Hopmodo. The tag loads only on
`integ.life` in a top-level page. It counts public page paths without query
strings, fragments, referrers or page content. Unknown paths become
`/not-found`. Enhanced measurement, Google signals and ad personalization
are disabled.
