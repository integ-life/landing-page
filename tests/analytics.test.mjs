import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../docs/analytics.js', import.meta.url), 'utf8');

function run({ hostname = 'integ.life', pathname = '/', search = '', referrer = '', cookies = {} } = {}) {
  const scripts = [];
  const window = {};
  window.top = window.self = window;
  // document.cookie with the browser's shape: writes are "name=value; attributes", reads are "a=1; b=2"
  const jar = new Map(Object.entries(cookies));
  const writes = [];
  const document = {
    referrer,
    createElement: () => ({}),
    head: { append: (s) => scripts.push(s) },
    get cookie() { return [...jar].map(([k, v]) => `${k}=${v}`).join('; '); },
    set cookie(s) {
      writes.push(s);
      const [k, v] = s.split(';')[0].split('=');
      if (/;\s*Max-Age=0(?:;|$)/.test(s)) jar.delete(k);
      else jar.set(k, v);
    },
  };
  vm.runInNewContext(source, { window, document, location: { hostname, pathname, search }, URL, URLSearchParams });
  const commands = Array.from(window.dataLayer || [], (c) => Array.from(c));
  return { scripts, commands, view: commands.find((c) => c[0] === 'event')?.[2], jar, writes };
}

test('internal devices: ?internal=1 sets the family cookie and nothing loads; ?internal=0 clears it', () => {
  const on = run({ search: '?internal=1&utm_source=a' });
  assert.deepEqual(on.writes, ['integ_internal=1; Domain=.integ.life; Path=/; Max-Age=63072000; SameSite=Lax; Secure']);
  assert.equal(on.scripts.length, 0);
  assert.equal(on.commands.length, 0);

  const later = run({ cookies: { theme: 'dark', integ_internal: '1' } });
  assert.equal(later.scripts.length, 0);
  assert.equal(later.commands.length, 0);
  assert.deepEqual(later.writes, []);

  const off = run({ search: '?internal=0', cookies: { integ_internal: '1' } });
  assert.deepEqual(off.writes, ['integ_internal=; Domain=.integ.life; Path=/; Max-Age=0; SameSite=Lax; Secure']);
  assert.equal(off.jar.has('integ_internal'), false);
  assert.equal(off.scripts.length, 2);
  assert.equal(off.view.send_to, 'G-S3SWEL5RC8');

  for (const value of ['0', '11', '']) assert.equal(run({ cookies: { integ_internal: value } }).scripts.length, 2);
});

test('analytics.js keeps an identical copy of the check in integ-gtm.js (it runs before that file loads)', () => {
  const gtm = readFileSync(new URL('../docs/integ-gtm.js', import.meta.url), 'utf8');
  for (const s of [
    '`integ_internal=${value}; Domain=.integ.life; Path=/; Max-Age=${age}; SameSite=Lax; Secure`',
    "if (flag === '0') cookie('', 0);",
    "else if (flag !== null) cookie('1', 63072000);",
    'return /(?:^|;\\s*)integ_internal=1(?:;|$)/.test(',
  ]) {
    assert.ok(source.includes(s), `analytics.js: ${s}`);
    assert.ok(gtm.includes(s), `integ-gtm.js: ${s}`);
  }
});

test('external referrer origin and utm tags are kept; other parameters are dropped', () => {
  const { view, commands } = run({ search: '?utm_source=sitecheck&utm_medium=test&foo=bar', referrer: 'https://www.google.com/search?q=x' });
  assert.equal(view.page_referrer, 'https://www.google.com/');
  assert.equal(view.page_location, 'https://integ.life/?utm_source=sitecheck&utm_medium=test');
  assert.equal(view.send_to, 'G-S3SWEL5RC8');
  assert.ok(!JSON.stringify(commands).includes('foo'));
  assert.ok(!JSON.stringify(commands).includes('q=x'));
});

test('same-host referrer is empty and unknown paths are hidden', () => {
  const { view } = run({ pathname: '/secret/page', referrer: 'https://integ.life/brand/' });
  assert.equal(view.page_referrer, '');
  assert.equal(view.page_location, 'https://integ.life/not-found');
});

test('known pages report their real path by rule: optional language directory, then home or a known section', () => {
  const real = ['/', '/index.html', '/zh/', '/de/', '/ko/index.html', '/sites/', '/brand/', '/zh/brand/', '/investment/', '/investment/index.html'];
  for (const pathname of real) assert.equal(run({ pathname }).view.page_location, `https://integ.life${pathname}`, pathname);
  const hidden = ['/zh', '/zh-CN/', '/ZH/', '/zh/secret/', '/sites/x', '/brand/logo.svg', '/zh/de/', '/abc/', '//zh/', '/sites/../x'];
  for (const pathname of hidden) assert.equal(run({ pathname }).view.page_location, 'https://integ.life/not-found', pathname);
});

test('the 404 page is /not-found whatever address it was served at', () => {
  const source404 = readFileSync(new URL('../docs/404.html', import.meta.url), 'utf8');
  assert.match(source404, /<html lang="en" data-page="not-found">/);
  const window = {};
  window.top = window.self = window;
  const document = { referrer: '', cookie: '', createElement: () => ({}), head: { append() {} }, documentElement: { dataset: { page: 'not-found' } } };
  vm.runInNewContext(source, { window, document, location: { hostname: 'integ.life', pathname: '/xx/', search: '' }, URL, URLSearchParams });
  assert.equal(Array.from(window.dataLayer[2])[2].page_location, 'https://integ.life/not-found');
});

test('previews do not load Google', () => {
  const { scripts, commands } = run({ hostname: 'localhost' });
  assert.equal(scripts.length, 0);
  assert.equal(commands.length, 0);
});

test('production loads gtag and the family GTM loader, which gets the sanitized page and never a page_view', () => {
  const { scripts } = run({ search: '?utm_source=a&foo=bar', referrer: 'https://www.google.com/search?q=x' });
  assert.deepEqual(scripts.map((s) => s.src), ['https://www.googletagmanager.com/gtag/js?id=G-S3SWEL5RC8', '/integ-gtm.js?v=3']);

  // run the loader itself in a bare window, then let analytics.js' onload start it
  const gtmSource = readFileSync(new URL('../docs/integ-gtm.js', import.meta.url), 'utf8');
  const listeners = {};
  const added = [];
  const win = {
    dataLayer: [],
    location: { hostname: 'integ.life' },
    document: {
      readyState: 'complete',
      visibilityState: 'visible',
      documentElement: { scrollHeight: 100 },
      addEventListener: () => {},
      createElement: () => ({}),
      head: { append: (s) => added.push(s) },
    },
    performance: { getEntriesByType: () => [] },
    addEventListener: (type, fn) => { listeners[type] = fn; },
    setInterval: () => 1,
    clearInterval: () => {},
    requestIdleCallback: (fn) => fn(),
  };
  win.top = win.self = win;
  vm.runInNewContext(gtmSource, { window: win, URL, PerformanceObserver: undefined });
  const page = { page_location: 'https://integ.life/?utm_source=a', page_title: 'Integ Life Portal', page_referrer: 'https://www.google.com/' };
  win.integGtm.start({ ga_id: 'G-S3SWEL5RC8', kind: 'portal', ...page }, win);
  // the rollup ID as own ID becomes '' so the container sends each event once
  assert.deepEqual(JSON.parse(JSON.stringify(win.dataLayer[0])), { event: 'integ_init', integ: { v: 1, ga_id: '', kind: 'portal', private: 0, ...page } });
  assert.equal(win.dataLayer[1].event, 'gtm.js');
  assert.deepEqual(added.map((s) => s.src), ['https://www.googletagmanager.com/gtm.js?id=GTM-WCW8475B']);
  assert.ok(!win.dataLayer.some((e) => e.event === 'page_view'));
  assert.deepEqual(JSON.parse(JSON.stringify(win.integGtm.linkEvent('https://x.com/share?text=secret#frag', 'integ.life', false))), ['outbound_click', { link_domain: 'x.com', link_path: '/share' }]);
  assert.equal(win.integGtm.errorText('TypeError', 'https://integ.life/site.js?v=SECRET', 3, 9, false), 'TypeError @site.js:3:9');
  assert.equal(win.integGtm.errorText('TypeError', 'https://notes.integ.life/a.js', 3, 9, true), 'TypeError');
});
