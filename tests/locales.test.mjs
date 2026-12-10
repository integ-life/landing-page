import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build, LOCALES, PAGES, urlPath } from '../scripts/build-locales.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.join(root, 'docs');
const ORIGIN = 'https://integ.life';
const read = (urlpath) => readFileSync(path.join(docs, urlpath.slice(1), 'index.html'), 'utf8');
const locale = (code) => LOCALES.find((l) => l.code === code);
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const alternates = (html) => Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)" \/>/g)].map((m) => [m[1], m[2]]));

test('generated locale pages and the sitemap are current (node scripts/build-locales.mjs)', () => {
  for (const [file, content] of build()) {
    assert.ok(existsSync(file), `missing ${path.relative(root, file)}`);
    assert.equal(readFileSync(file, 'utf8'), content, `${path.relative(root, file)} is out of date`);
  }
});

test('every language version is in its own language: lang, title, description, body copy, JSON-LD', () => {
  for (const page of PAGES) for (const code of page.locales) {
    const where = urlPath(page, code), html = read(where);
    assert.match(html, new RegExp(`<html lang="${code}">`), where);
    assert.equal(unesc(html.match(/<title>([^<]*)<\/title>/)[1]), page.meta[code].title, `${where} title`);
    assert.equal(unesc(html.match(/<meta\b[^>]*\bname="description"[^>]*\bcontent="([^"]*)"/)[1]), page.meta[code].description, `${where} description`);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${where} has one h1`);
    for (const m of html.matchAll(/<([a-z0-9]+)\b[^<>]*\bdata-copy="([^"]+)"[^<>]*>([^<]*)<\/\1>/g)) {
      assert.equal(unesc(m[3]).replace(/\s+/g, ' ').trim(), page.copy[code][m[2]].replace(/\s+/g, ' ').trim(), `${where} data-copy="${m[2]}"`);
    }
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    if (page.path === '' || code !== 'en') assert.ok(ld.length > 0, `${where} has JSON-LD`);
    const languages = JSON.stringify(ld).match(/"inLanguage":"([^"]+)"/g) || [];
    for (const found of languages) assert.equal(found, `"inLanguage":"${code}"`, `${where} JSON-LD language`);
  }
});

test('canonical is self-referencing; hreflang is complete, reciprocal and has x-default = English', () => {
  for (const page of PAGES) {
    const expected = Object.fromEntries(page.locales.map((code) => [locale(code).hreflang, ORIGIN + urlPath(page, code)]));
    expected['x-default'] = ORIGIN + urlPath(page, 'en');
    for (const code of page.locales) {
      const where = urlPath(page, code), html = read(where);
      assert.equal(html.match(/<link rel="canonical" href="([^"]+)" \/>/)[1], ORIGIN + where, `${where} canonical`);
      assert.equal(html.match(/<meta property="og:url" content="([^"]+)" \/>/)[1], ORIGIN + where, `${where} og:url`);
      assert.deepEqual(alternates(html), expected, `${where} hreflang`);
    }
  }
});

test('the language menu is plain links to every version, and nothing rewrites the page by browser language', () => {
  for (const page of PAGES) for (const code of page.locales) {
    const where = urlPath(page, code), html = read(where);
    assert.doesNotMatch(html, /<select\b/, `${where} still has a <select>`);
    for (const other of page.locales) {
      const l = locale(other);
      assert.ok(html.includes(`<a href="${urlPath(page, other)}" hreflang="${l.hreflang}" lang="${l.code}"`), `${where} links to ${other}`);
    }
  }
  const site = readFileSync(path.join(docs, 'site.js'), 'utf8');
  assert.doesNotMatch(site, /textContent\s*=\s*copy|documentElement\.lang\s*=|location\.(replace|assign|href\s*=)/, 'site.js must not rewrite or redirect');
});

test('sitemap lists every language version with xhtml:link alternates', () => {
  const xml = readFileSync(path.join(docs, 'sitemap.xml'), 'utf8');
  const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  for (const page of PAGES) for (const code of page.locales) {
    const loc = ORIGIN + urlPath(page, code);
    const entry = entries.find((e) => e.includes(`<loc>${loc}</loc>`));
    assert.ok(entry, `sitemap lacks ${loc}`);
    assert.match(entry, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    for (const other of page.locales) assert.ok(entry.includes(`hreflang="${locale(other).hreflang}" href="${ORIGIN}${urlPath(page, other)}"`), `${loc} lacks alternate ${other}`);
    assert.ok(entry.includes(`hreflang="x-default" href="${ORIGIN}${urlPath(page, 'en')}"`), `${loc} lacks x-default`);
  }
  for (const loc of [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])) {
    assert.ok(existsSync(path.join(docs, loc.slice(ORIGIN.length + 1), 'index.html')), `sitemap URL without a file: ${loc}`);
  }
});

test('the home pages link the core products and send the toys to games.integ.life/#toys (2026-12-10)', () => {
  const core = ['app', 'chat', 'story', 'lang', 'tools', 'games', 'knowledge', 'lab', 'blog', 'fitness', 'snake', 'chess', 'chinese-chess', 'elements', '3d'];
  for (const code of PAGES[0].locales) {
    const html = read(urlPath(PAGES[0], code));
    const hosts = new Set([...html.matchAll(/href="https:\/\/([a-z0-9-]+)\.integ\.life\//g)].map((m) => m[1]));
    assert.deepEqual([...hosts].sort(), [...core].sort(), `${code} links exactly the core subdomains`);
    assert.ok(html.includes('href="https://games.integ.life/#toys"'), `${code} points to the toys on Integ Games`);
    assert.doesNotMatch(html, /assets\/toys\//, `${code} still loads toy card art`);
  }
});

test('no private site is linked from the home pages', () => {
  for (const code of PAGES[0].locales) {
    assert.doesNotMatch(read(urlPath(PAGES[0], code)), /https:\/\/(family|notes|todo|money|people|calendar|pages)\.integ\.life/, code);
  }
});
