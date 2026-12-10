# Integ.Life UI

A small shared React shell and CSS token package, first consumed by Things and Tools.

## MVP card

- Target user: a person moving between Integ.Life products on desktop or phone.
- Job: recognize the product, switch products, navigate locally and finish an existing task.
- Riskiest assumption: the same shell can support a signed-in inventory workspace and anonymous utility catalog without crowding mobile controls or disrupting existing workflows.
- P1 loop: open Things, navigate and inspect an item; switch to Tools, find and run JSON Formatter; change language and appearance without losing the working content.
- Representative conditions: desktop and 390px mobile, keyboard, light/dark, Chinese/English and existing RTL Tools locale.
- Success proof: both products bundle the exact same package; real public versions and browser interaction match the verified builds.
- No-gos: cross-site session changes, data migrations, unrelated home-model changes, camera behavior changes, invented account or notification capabilities.
- Appetite: family header/product switcher, appearance control, accessible mobile navigation and shared geometry/tokens in two consumers.
- Later: remaining products, notification aggregation, cross-origin preference synchronization and general component-library expansion.

## Distribution

Run `npm pack` and commit the versioned tarball to each consumer's `vendor/` directory.
Consumers install a `file:` dependency and bundle it locally; CI needs no private
registry credential, and a shell release cannot change another site implicitly.
The package version is recorded in each product's build-version.json. Source
changes require a new version and an explicit consumer upgrade.

React and React DOM are host peer dependencies. The shell owns presentation and
non-secret origin-local appearance preferences; products own locale selection,
routing, authentication, data, and authorization.

## Static and Astro consumers (0.2.0)

Import `@integ-life/ui/static` and the shared stylesheet, then render
`<integ-family-bar product="games" locale="en" home-href="/">`.
Put existing language/account/audio controls inside a child with
`data-il-actions`; these same DOM nodes and listeners are retained. Changing
`locale` updates the shell copy. `default-theme="dark"` supports an existing
dark game catalog without changing canvas colors or saved game state.

The React and static adapters use the same registry, bundled product marks,
12-language descriptions, theme preference key and CSS. Static hosting can
vendor these ES modules without adding React or a build system. Existing
product marks are copied from the public brand hub; Things retains its own
box badge, and Family retains its existing typographic home mark.

The product switcher groups apps into Tools & life, Learning & reading, and Games. React and static consumers use the same localized group registry.

Host applications can pass `actions` for existing workspace controls and `appearanceControl` for an existing appearance picker (or `null` when the app has no appearance setting). Custom appearance controls retain ownership of the document theme. Context uses its existing bracket mark in the shared product registry.

## Compact family chrome (0.6.0)

From 0.6.0 the header shows a visible product wordmark beside the logo in both
React and static adapters, following Yangyu’s 2026-10-14 decision (UX-14/19).
This replaces the 0.5.0 rule that kept product names out of the header. At
viewport widths of 400px or less, the wordmark is hidden and the logo remains.
The existing `name` prop/attribute supplies the wordmark; the component API is
unchanged. The logo remains the product-switch trigger. Local-home links and
purpose descriptions live in its expanded dialog. A 56px row uses 44px touch
targets for language, appearance and account. Preserve local task navigation below or beside this row
only when it serves the active workflow. Do not duplicate a hero's CTA in it.

`languageControl`, `appearanceControl` and `accountControl` accept one existing
native control (possibly wrapped in its label), retaining routes and handlers.
Controls must have accessible names. `CompactControl` exposes the same icon
wrapper for host-owned menus. Static consumers annotate a single control or
its label with `data-il-compact="language|account|appearance"`; do not annotate
a container with multiple interactive controls. Hover/focus titles expose the
current language or account action. Existing `account` opens its detailed menu.

## Logo opens the switcher, wordmark goes home (0.6.5)

From 0.6.5 (Yangyu, 2026-12-10) the top-left identity has two jobs in every
product: the Integ.Life/product logo is the product-switch button, and the
product name beside it is a link to the current product's home.

- React: the wordmark is `<a class="il-wordmark" href={homeHref}>`. Pass
  `homeHref` when the home is not `/` (hash routers: `#/`; locale prefixes:
  `/zh/`). Pass `onHome` in SPAs: a plain left click calls it with the default
  prevented; modified clicks (new tab, etc.) keep the link. The switcher's
  current-product row uses the same `homeHref`/`onHome`.
- Static: the wordmark is `<a class="il-wordmark" href="{home-href}">`. A plain
  click dispatches a cancelable `il-home` event on `<integ-family-bar>`; call
  `event.preventDefault()` in it to route in-page, otherwise the link navigates.
- The link text is the visible product name (its accessible name). It looks as
  before, with an underline on hover and a focus ring on keyboard focus.
- At 400px or less the wordmark is hidden; home is then reached from the
  current-product row at the top of the switcher dialog.
- Do not cover `.il-identity` with host overlays or links: the logo must stay
  clickable. Hosts that keep their own header can use `ProductSwitcher`
  (logo button + dialog; pass `className` for the button style) next to their
  own home link.

`uiVersion` (and `data-ui-version` on the header) now reports the real package
version; it had stayed at 0.6.0 through 0.6.4.

## One shell for every app (0.8.0)

Yangyu, 2026-12-10: "every app should have a top menu bar where you can switch
between my apps. On the right, if you're signed in it's an account dropdown,
otherwise language switching and so on. All my apps should use the same layout."

```
[logo ▾ | Wordmark]  ……………  [host actions] [signed out: 🌐 ◐ Sign in | signed in: (avatar)]
```

- **Switcher**: the product logo plus a small chevron is one button that opens
  the grouped product menu. A chevron was chosen over a 9-dot "apps" button: it
  keeps a single trigger (the logo stays the switcher, as in 0.6.5) and costs
  ~10px, while a separate 9-dot button costs a 40px slot on phones and leaves the
  logo looking like a second home link. The wordmark still links home (0.6.5).
- **Signed out**: language (icon + native select), appearance (if the app has
  it) and a Sign in / 登录 button (if the app has accounts).
- **Signed in**: exactly one avatar (image or initial) button. Its menu holds
  name and email, the app's own account items (profile, settings, …), phone
  overflow actions, language, appearance and sign out. There are no separate
  language or appearance buttons in the bar when signed in.
- **Host actions** (search, Activity bell, music, …) are 40/44px icon buttons
  left of the account area, at most three. On phones (≤700px) the first two stay
  in the bar and the rest move into the menu (signed out: a phone-only "…"
  button opens it).
- **Not allowed in the bar**: back/forward history buttons, compass/"jump"
  buttons, text links and nav tabs. Put page navigation below the bar.
- **Full-screen canvases** (toys, games in play) use `variant="floating"`: two
  small pills over the canvas — the switcher, and a menu (🌐, or the avatar)
  holding language, appearance, Sign in or the account items.

React:

```jsx
<FamilyBar product="chess" name="Chess" homeHref="#/" onHome={goHome} locale={locale}
  language={{ value: locale, options: [{ value: 'en', label: 'English' }, { value: 'zh', label: '中文' }], onChange: setLocale }}
  appearance            // default: the shell's System/Light/Dark; false for none; {value, options, onChange} for host-owned
  actions={[{ id: 'search', label: t.search, icon: searchSvg, onSelect: openSearch },
            { id: 'activity', label: t.activity, icon: bellSvg, badge: unread || null, href: '#/activity' }]}
  account={user ? { name: user.name, email: user.email, avatarUrl: user.avatar,
                    items: [{ label: t.settings, href: '#/settings' }], onSignOut: logout } : null}
  signIn={{ href: loginUrl }} />
```

Static (`@integ-life/ui/static`): attributes `product name logo home-href locale
appearance="none" default-theme variant="floating" sign-in-href sign-in-label`,
and the same objects as properties, set any time (the bar re-renders):

```js
const bar = document.querySelector('integ-family-bar');
bar.language = { value: 'zh', options: [{ value: 'en', label: 'English', href: '/' }, { value: 'zh', label: '中文', href: '/zh/' }] };
bar.account = session ? { name, email, items: [{ label: '我的进度', href: '/me' }], onSignOut: logout } : null;
bar.signIn = { href: '/api/auth/start' };
bar.actions = [{ id: 'music', label: 'Music', icon: svg, pressed: on, onSelect: toggleMusic }];
bar.addEventListener('il-language', e => { /* e.detail.value; preventDefault() to stop option.href navigation */ });
```

Host DOM actions keep working: a `data-il-actions` child whose element
children are action buttons (with listeners). Language `href` options navigate
unless the host gives `onChange` or cancels `il-language`.

**Deprecated, still rendered in 0.8.x (dev warning)**: React `languageControl`,
`accountControl`, `appearanceControl`; static `data-il-compact="language|account"`.
A pre-0.8 `account={{name, signOutLabel, onSignOut}}` now renders the avatar
menu, with a "Manage account" item when `items` is omitted. Migrate to
`language`/`account`/`signIn` so language moves into the menu when signed in.

The menu is a popover in the top layer (fallback: fixed, z-index max), so host
`overflow` or `z-index` rules cannot clip it. Apps that are not in the product
registry pass `name` and `logo` (React `logo`, static `logo` attribute); do not
add them to `labels.js` without the lead (it drives the public catalogs).

### Notification settings in every account menu (0.8.3)

The notification hub (https://notify.integ.life, integ-auth's `integ-notify`)
is not a switcher row. Instead every signed-in avatar menu ends its account
items with **Notification settings / 通知设置** (bell icon) linking there; apps
get it with no code change. It is left out when `account.notifications ===
false`, when the bar's `product` is `notify` (the hub itself), or when an item
already links to notify.integ.life. `product="notify"` is registered
(`switcher:false`, `listed:false`) so the hub's own bar has a name and mark.

### App retired and hidden (0.8.4)

Yangyu, 2026-12-10: "你把我的 integ-life APP 整体给隐藏掉吧". app.integ.life now
serves a static "retired" page. The `app` entry stays registered (the
description arrays are index-aligned) with `switcher:false` and `listed:false`,
so the switcher, landing and blog catalogs no longer show it.
`check-catalog.mjs` now expects only `switcher !== false` entries in the groups.

### Story renamed Audio Picture Books / 有声绘本 (0.8.7)

Same day, the user: use 有声绘本 in Chinese, not 绘本; "Audio Picture Books" in
English, the other locales translated to match (audio / narrated picture books).
Description: "Audio picture books that tell the story out loud, for ages 3 to
10." / "会讲故事的有声绘本，适合 3 到 10 岁。". Group, id and position unchanged
from 0.8.6. 0.8.6 was released but not rolled out to any consumer.

### Story as Picture Books / 绘本 under Tools & life (0.8.6)

Yangyu, 2026-12-10: "那个 'And Then?' 应该放到 Tools 下面，就叫做'绘本'吧！". The
`story` entry (story.integ.life) moves from Learning & reading to Tools & life
(`group:'life'`) and is named per locale: Picture Books in English, 绘本 in
Chinese, plus short names for the other ten locales (`names`). Its description
now reads as a picture-book app ("Picture-book stories that listen and talk
back, for ages 3 to 10."). id, href, domain, access and position are unchanged.
Only the family entry changes: the app itself keeps its product brand
(`KQ_BRAND` in integ-story), and its own bar passes that brand as `name`.

### Short links in the switcher (0.8.5)

Yangyu, 2026-12-10: "我还有短链接网站 go.integ.life - 你也把他加到我的 integ-life
的导航里面". `go` (Short Links / 短链接, go.integ.life) is shown under Tools & life
with its own mark (`logos/go.svg`, green chain-link badge). Any Integ account can
sign in and make links, so `access:'account'`; the UI is Chinese (`lang:'zh'`).
The site is infra and noindex, so it is `listed:false`: no landing or blog
catalog card, only a plain link on integ.life/sites. The entry is appended last
with its own `descriptions` (like `notify`) so the index-aligned arrays stay valid.

## Registry 0.8.1: every public product in the switcher

Yangyu, 2026-12-10: the switcher was incomplete (Knowledge was missing). Live
`*.integ.life` sites were classified (source: second-brain
`config/integ-sites.json`, the platform docs and each site loaded live):

- **Public products, listed**: the original nine plus Knowledge Graph,
  Say the Elements, And Then? (story), Integ Lab, Hopmodo (fitness),
  Integ Party, 3D Model Viewer and Kids Quest (任务小勇士, Chinese-only).
- **Toys**: the ~37 single-toy sites are one entry, "Toys / 玩具", pointing at
  the toys section of the site index (`https://integ.life/sites/#toys`); there
  is no dedicated toy hub yet. `listed:false` (not a catalog product). Entries
  may carry `names:{<lang>:…}` for a localized name.
- **Not in the public switcher**: personal or private apps (money, people,
  todo, notes, calendar — reached through Integ.Life; pages, trade, podcast),
  paused products (things, family, context), internal tools (overload, admin,
  llm) and infrastructure (auth, go, *-api, visual/quiz redirects).
- Marks are each site's own favicon (copied into `logos/`); Integ Party only
  served Vite's default icon and the toys entry has no site, so both have a
  simple mark of their own here.
- On phones the switcher shows two columns of names (no descriptions) so all
  18 entries fit one 390×844 screen; wider screens keep descriptions.

0.8.2 (Yangyu's decisions, 2026-12-10): Lab is not shown in the switcher (the
entry stays, with `switcher:false`, so lab's own bar keeps its name and mark;
the site stays online). Todo and Notes are part of App, not separate entries:
App's description now reads "Todo · Notes, plus money and calendar" (People
was removed from App). Family and People are not shown.

`listed:true` now covers products that the landing and blog catalogs do not all
show yet; `check-catalog.mjs --landing --blog` reports them as missing until
those catalogs add them.

## 48px bar on phones, `--integ-familybar-height` (0.7.0)

From 0.7.0 (Yangyu, 2026-12-10: "on phones use 48px everywhere — save space")
the family bar is exactly 48px tall, border included, at viewport widths of
700px or less, in every product. Wider screens are unchanged (57px: 44px
controls, 6px padding, 1px border).

- On phones the bar has a fixed height and no block padding. The logo button,
  account button, icon slots and `.il-control`s are 40px tap targets. The logo
  image is 26px and the wordmark is 16px. The wordmark is still hidden at 400px
  or less.
- `--integ-familybar-height` on `:root` is the bar's real outer height: `57px`
  above 700px, `48px` at 700px or less. Lay out against it instead of hardcoding
  56/57px, e.g. `top:var(--integ-familybar-height)` or
  `min-height:calc(100dvh - var(--integ-familybar-height))`.
- Host controls inside the bar must fit in 48px. Controls up to 44px high still
  fit. Host padding overrides on `.il-family-bar` no longer change the phone
  height.

## Authoritative product registry (0.6.0)

`labels.js` owns the product catalog shared by the switcher, public landing
catalog and blog directory. Add or retire products here first, then explicitly
update and verify consumer catalogs before upgrading their vendored package.
Do not maintain a separate authoritative product list in a consumer.

- `id`: stable product identifier; keep existing IDs such as `lingulet`.
- `href`: canonical HTTPS product entrance.
- `domain`: unique display address without scheme or trailing slash, including
  a path for subpath products (for example `integ.life/<path>`).
- `listed`: whether the product belongs in the public landing and blog catalogs.
  Listing does not grant access to private product content.
- `access`: `open` for use without an account, `account` when product use requires
  sign-in, even if its marketing page is public. Verify live login behavior when
  changing this field; HTTP 200 from a frontend shell alone is insufficient.
- `group`: existing switcher group (`life`, `learn`, `play`); group membership is
  derived from this field. `listed` does not change switcher behavior.
- `invite`: optional membership restriction (`true` for invite-only private
  membership). `lang: 'zh'` marks a product whose content is Chinese-only.

Maintain the 12 localized purpose descriptions alongside the registry entries.
A product without its own mark reuses `logos.home`.

Run `node scripts/check-catalog.mjs` to check registry consistency. Optional
read-only comparisons accept repository roots (or the catalog files themselves):

```sh
node scripts/check-catalog.mjs --landing ../integ-life-landing --blog ../integ-blog
```

The coarse comparison reads product-card links in `docs/index.html` and product
URLs in the `PRODUCTS` array of `src/lib/site.ts`, ignoring unrelated navigation,
assets and vendored catalogs. URL schemes, query strings, fragments and trailing
slashes are normalized. Missing or extra catalog links fail with a nonzero exit
code and a printed diff. It does not evaluate arbitrary templates or TypeScript.
The checker uses Node built-ins only and is included in the release tarball.
