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
