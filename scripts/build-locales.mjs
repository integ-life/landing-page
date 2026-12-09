#!/usr/bin/env node
// One URL per language (design: second-brain docs/261209-multilingual-urls.md).
//
//   node scripts/build-locales.mjs           write docs/<dir>/…/index.html, the marked blocks of the English
//                                            source pages, and docs/sitemap.xml
//   node scripts/build-locales.mjs --check   write nothing; exit 1 when any of those files is out of date
//
// English stays at the root path (/, /brand/): GitHub Pages cannot send a 301, and those URLs are the ones already
// indexed. Every other language is a static copy under /<dir>/ with its own <html lang>, title, description,
// body text, canonical and JSON-LD. All versions of a page carry the same hreflang set (x-default = English).
// The English source pages are edited by hand; this script only rewrites what sits between
// <!-- hreflang --> … <!-- /hreflang --> and <!-- language-menu --> … <!-- /language-menu --> in them.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as portal from "./portal-copy.mjs";
import * as brand from "./brand-copy.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = path.join(ROOT, "docs");
const ORIGIN = "https://integ.life";

// code = copy key and <html lang>; dir = URL directory ("" = root); hreflang = value in link tags.
export const LOCALES = [
  { code: "en", dir: "", hreflang: "en", name: "English" },
  { code: "zh-CN", dir: "zh", hreflang: "zh-Hans", name: "简体中文" },
  { code: "es", dir: "es", hreflang: "es", name: "Español" },
  { code: "fr", dir: "fr", hreflang: "fr", name: "Français" },
  { code: "de", dir: "de", hreflang: "de", name: "Deutsch" },
  { code: "id", dir: "id", hreflang: "id", name: "Bahasa Indonesia" },
  { code: "vi", dir: "vi", hreflang: "vi", name: "Tiếng Việt" },
  { code: "th", dir: "th", hreflang: "th", name: "ไทย" },
  { code: "ja", dir: "ja", hreflang: "ja", name: "日本語" },
  { code: "ko", dir: "ko", hreflang: "ko", name: "한국어" },
];

const VISUAL_ROOT = "https://visual.integ.life/", VISUAL_EN = "https://visual.integ.life/en/";
const VISUAL_ROOT_LOCALES = ["zh-CN"];

// path = URL path below the locale directory. lastmod is bumped by hand when the page changes.
export const PAGES = [
  { path: "", copy: portal.copy, meta: portal.meta, locales: LOCALES.map((l) => l.code), lastmod: "2026-12-09" },
  { path: "brand/", copy: brand.copy, meta: brand.meta, locales: ["en", "zh-CN"], lastmod: "2026-12-09" },
];
// Single-language pages: listed in the sitemap, no alternates.
const SINGLE = [
  { path: "sites/", lastmod: "2026-12-09" },
  { path: "investment/", lastmod: "2026-12-08" },
];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const locale = (code) => LOCALES.find((l) => l.code === code);
export const urlPath = (page, code) => "/" + (locale(code).dir ? locale(code).dir + "/" : "") + page.path;
const file = (page, code) => path.join(DOCS, urlPath(page, code).slice(1), "index.html");

function block(html, name, body, where) {
  const start = `<!-- ${name} -->`, end = `<!-- /${name} -->`;
  const i = html.indexOf(start), j = html.indexOf(end);
  if (i < 0 || j < i) throw new Error(`${where}: missing ${start} … ${end}`);
  const indent = html.slice(html.lastIndexOf("\n", i) + 1, i);
  return html.slice(0, i) + start + "\n" + body.split("\n").map((line) => indent + line).join("\n") + "\n" + indent + html.slice(j);
}

function hreflangBlock(page) {
  return [
    ...page.locales.map((code) => `<link rel="alternate" hreflang="${locale(code).hreflang}" href="${ORIGIN}${urlPath(page, code)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${urlPath(page, "en")}" />`,
  ].join("\n");
}

// Plain links: the menu works without JavaScript and crawlers can follow it.
function languageMenu(page, current) {
  const label = portal.copy[current].language;
  const items = page.locales.map((code) => {
    const l = locale(code);
    return `    <li><a href="${urlPath(page, code)}" hreflang="${l.hreflang}" lang="${l.code}"${code === current ? ' aria-current="page"' : ""}>${esc(l.name)}</a></li>`;
  });
  return [
    `<details class="language-menu">`,
    `  <summary><span class="visually-hidden">${esc(label)}: </span>${esc(locale(current).name)}</summary>`,
    `  <ul aria-label="${esc(label)}">`,
    ...items,
    `  </ul>`,
    `</details>`,
  ].join("\n");
}

function setMeta(html, attr, name, value, where) {
  const re = new RegExp(`(<meta\\b[^>]*\\b${attr}="${name}"[^>]*\\bcontent=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`${where}: no <meta ${attr}="${name}">`);
  return html.replace(re, (m, a, b) => a + esc(value) + b);
}

// The English source with its two generated blocks refreshed.
function renderSource(page) {
  const where = urlPath(page, "en");
  let html = readFileSync(file(page, "en"), "utf8");
  html = block(html, "hreflang", hreflangBlock(page), where);
  html = block(html, "language-menu", languageMenu(page, "en"), where);
  for (const [key, value] of [["title", page.meta.en.title], ["description", page.meta.en.description]]) {
    const found = key === "title" ? (html.match(/<title>([^<]*)<\/title>/) || [])[1] : (html.match(/<meta\b[^>]*\bname="description"[^>]*\bcontent="([^"]*)"/) || [])[1];
    if (found !== esc(value)) throw new Error(`${where}: <head> ${key} differs from the en copy (${found})`);
  }
  return html;
}

function renderLocale(page, code, source) {
  const where = urlPath(page, code);
  const copy = page.copy[code], meta = page.meta[code], l = locale(code);
  const url = ORIGIN + where;
  let html = source;
  if (!/<html lang="en">/.test(html)) throw new Error(`${where}: source is not <html lang="en">`);
  html = html.replace('<html lang="en">', `<html lang="${l.code}">`);

  // Body text: every data-copy element holds text only.
  const expected = (html.match(/\bdata-copy="/g) || []).length;
  let replaced = 0;
  html = html.replace(/(<([a-z][a-z0-9]*)\b[^<>]*\bdata-copy="([^"]+)"[^<>]*>)([^<]*)(<\/\2>)/g, (m, open, tag, key, text, close) => {
    if (typeof copy[key] !== "string" || !copy[key]) throw new Error(`${where}: no ${code} copy for "${key}"`);
    replaced++;
    return open + esc(copy[key]) + close;
  });
  if (replaced !== expected) throw new Error(`${where}: ${expected} data-copy attributes but ${replaced} replaced (an element with child markup?)`);

  // <head>.
  html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(meta.title)}</title>`);
  html = setMeta(html, "name", "description", meta.description, where);
  for (const [attr, name, value] of [["property", "og:title", meta.title], ["property", "og:description", meta.description],
    ["property", "og:image:alt", meta.title], ["name", "twitter:title", meta.title], ["name", "twitter:description", meta.description],
    ["property", "og:url", url]]) html = setMeta(html, attr, name, value, where);
  html = html.replace(/<link rel="canonical" href="[^"]*" \/>/, () => `<link rel="canonical" href="${url}" />`);
  if (!html.includes(`<link rel="canonical" href="${url}" />`)) throw new Error(`${where}: canonical not set`);

  // JSON-LD: the Organization and WebSite nodes live on the English home page; a translation describes itself.
  const ld = { "@context": "https://schema.org", "@type": "WebPage", "@id": url + "#webpage", url, name: meta.title, description: meta.description,
    inLanguage: l.code, isPartOf: { "@type": "WebSite", "@id": ORIGIN + "/#website", name: "Integ.Life", url: ORIGIN + "/" },
    publisher: { "@type": "Organization", "@id": ORIGIN + "/#org", name: "Integ Life", url: ORIGIN + "/" } };
  const ldTag = `<script type="application/ld+json">\n    ${JSON.stringify(ld).replace(/</g, "\\u003c")}\n    </script>`;
  if (/<script type="application\/ld\+json">[\s\S]*?<\/script>/.test(html)) html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => ldTag);
  else html = html.replace("</head>", () => `  ${ldTag}\n</head>`);

  // Links that have a version in this language stay in this language. The language menu is written after
  // this, so its links keep pointing at the other languages.
  html = block(html, "language-menu", "", where);
  for (const other of PAGES) {
    if (!other.locales.includes(code)) continue;
    html = html.replaceAll(`href="${urlPath(other, "en")}"`, `href="${urlPath(other, code)}"`);
  }
  html = block(html, "language-menu", languageMenu(page, code), where);
  // Visual is Chinese at its root and English under /en/ (2026-12-09): the Chinese portal links the root,
  // every other language the English version.
  if (VISUAL_ROOT_LOCALES.includes(code)) html = html.replaceAll(`href="${VISUAL_EN}"`, `href="${VISUAL_ROOT}"`);
  html = html.replaceAll("#/help/obsidian?lang=en", `#/help/obsidian?lang=${encodeURIComponent(l.code)}`);
  return html.replace("<!doctype html>", `<!doctype html>\n<!-- GENERATED by scripts/build-locales.mjs from docs${urlPath(page, "en")}index.html and scripts/*-copy.mjs. Do not edit. -->`);
}

function sitemap() {
  const out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'];
  const entry = (loc, lastmod, links = []) => out.push("  <url>", `    <loc>${loc}</loc>`, `    <lastmod>${lastmod}</lastmod>`, ...links, "  </url>");
  for (const page of PAGES) {
    const links = [
      ...page.locales.map((code) => `    <xhtml:link rel="alternate" hreflang="${locale(code).hreflang}" href="${ORIGIN}${urlPath(page, code)}" />`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${urlPath(page, "en")}" />`,
    ];
    for (const code of page.locales) entry(ORIGIN + urlPath(page, code), page.lastmod, links);
  }
  for (const page of SINGLE) entry(`${ORIGIN}/${page.path}`, page.lastmod);
  out.push("</urlset>", "");
  return out.join("\n");
}

// {absolute file: content} for everything this script owns.
export function build() {
  const files = new Map();
  for (const page of PAGES) {
    const source = renderSource(page);
    files.set(file(page, "en"), source);
    for (const code of page.locales) if (code !== "en") files.set(file(page, code), renderLocale(page, code, source));
  }
  files.set(path.join(DOCS, "sitemap.xml"), sitemap());
  return files;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const stale = [];
  for (const [target, content] of build()) {
    if (existsSync(target) && readFileSync(target, "utf8") === content) continue;
    stale.push(path.relative(ROOT, target));
    if (!check) { mkdirSync(path.dirname(target), { recursive: true }); writeFileSync(target, content); }
  }
  if (check && stale.length) { console.error("Out of date (run node scripts/build-locales.mjs):\n  " + stale.join("\n  ")); process.exit(1); }
  console.log(check ? "locale pages are current" : `wrote ${stale.length} file(s)`);
}
