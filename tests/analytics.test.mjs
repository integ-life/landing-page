import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../docs/analytics.js', import.meta.url), 'utf8');

function run({ hostname = 'integ.life', pathname = '/', search = '', referrer = '' } = {}) {
  const scripts = [];
  const window = {};
  window.top = window.self = window;
  const document = { referrer, createElement: () => ({}), head: { append: (s) => scripts.push(s) } };
  vm.runInNewContext(source, { window, document, location: { hostname, pathname, search }, URL, URLSearchParams });
  const commands = Array.from(window.dataLayer || [], (c) => Array.from(c));
  return { scripts, commands, view: commands.find((c) => c[0] === 'event')?.[2] };
}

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

test('previews do not load Google', () => {
  const { scripts, commands } = run({ hostname: 'localhost' });
  assert.equal(scripts.length, 0);
  assert.equal(commands.length, 0);
});

test('production loads gtag and the family GTM loader, which gets the sanitized page and never a page_view', () => {
  const { scripts } = run({ search: '?utm_source=a&foo=bar', referrer: 'https://www.google.com/search?q=x' });
  assert.deepEqual(scripts.map((s) => s.src), ['https://www.googletagmanager.com/gtag/js?id=G-S3SWEL5RC8', '/integ-gtm.js?v=2']);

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
