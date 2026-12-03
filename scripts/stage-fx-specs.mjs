// Stages the FX project's external presentation route (SystemDesigns/UI/presentation/) into
// content/projects/fx-quant-trading/specs/{en,zh,assets}/, served by src/pages/[...locale]/fx-quant-trading-details/[spec].astro.
// Re-run whenever the FX presentation pages change, then `npm run build` (check-dist validates the result).
//
// Usage: npm run fx:specs -- --src <path to the FX repo's Design&Dev-plan/SystemDesigns>
//    or: FX_SYSTEMDESIGNS=<path> npm run fx:specs
//
// What it does to each page:
//   - drops Google Fonts, points KaTeX at the self-hosted /vendor/katex/, normalises the viewport meta (CSP is injected on it);
//   - inlines shared/presentation.css + shared/suite_sidebar.css + fx-specs/topbar.css, shared/results.js + fx-specs/sidebar.js;
//   - rewrites chapter links to /[zh/]fx-quant-trading-details/<slug>/ and removes links to the internal design/ route;
//   - adds the portfolio return bar; copies the referenced images into specs/assets/.
import { readFileSync, writeFileSync, readdirSync, rmSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const DST = join(ROOT, 'content/projects/fx-quant-trading/specs');

const argIdx = process.argv.indexOf('--src');
const SRC = argIdx > -1 ? process.argv[argIdx + 1] : process.env.FX_SYSTEMDESIGNS;
if (!SRC) {
  console.error('stage-fx-specs: pass --src <FX repo>/Design&Dev-plan/SystemDesigns (or set FX_SYSTEMDESIGNS)');
  process.exit(1);
}
const UI = join(SRC, 'UI');

/** Source file stem → portfolio slug, in chapter order. */
const SLUG = { index: 'overview', data: 'data', model: 'model', state_risk: 'state_risk', strategy: 'strategy' };
const STEMS = Object.keys(SLUG);
const url = (slug, lang, anchor = '') => `${lang === 'zh' ? '/zh' : ''}/fx-quant-trading-details/${slug}/${anchor}`;

const read = (p) => readFileSync(p, 'utf8');
const css = [read(join(UI, 'shared/presentation.css')), read(join(UI, 'shared/suite_sidebar.css')), read(join(HERE, 'fx-specs/topbar.css'))].join('\n');
const js = [read(join(UI, 'shared/results.js')), read(join(HERE, 'fx-specs/sidebar.js'))];

// Images the case-study page also imports are optimised to webp by Astro and the original PNG is dropped from dist/;
// Vite also dedupes identical bytes. So spec copies of those get their own name and a PNG text chunk (pixels unchanged).
const CASE_ASSETS = new Set(readdirSync(join(DST, '..', 'assets')));
const stagedName = (name) => (CASE_ASSETS.has(name) ? `spec_${name}` : name);

const fail = (msg) => {
  console.error(`stage-fx-specs: ${msg}`);
  process.exit(1);
};

const assets = new Set();

function transform(text, stem, lang) {
  // head: fonts, CDN, shared files
  text = text.replace(/<link rel="preconnect"[^>]*>\n/g, '');
  text = text.replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>\n/g, '');
  text = text.replaceAll('https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/', '/vendor/katex/');
  text = text.replaceAll('initial-scale=1.0"', 'initial-scale=1"');
  text = text.replace('<link rel="stylesheet" href="../shared/presentation.css">\n', '');
  text = text.replace('<link rel="stylesheet" href="../shared/suite_sidebar.css">\n', () => `<style>\n${css}</style>\n`);
  text = text.replace('<script defer src="../shared/suite_sidebar.js"></script>\n', '');
  text = text.replace('<script defer src="../shared/results.js"></script>\n', '');
  // inline scripts at the end of <body>, after the content they act on
  text = text.replace('</body>', () => js.map((s) => `<script>\n${s}\n</script>\n`).join('') + '</body>');
  if (/\.\.\/shared\/|googleapis|jsdelivr/.test(text)) fail(`leftover shared/CDN reference in ${stem} (${lang})`);

  // images
  text = text.replace(/\.\.\/\.\.\/assets\/([A-Za-z0-9_.-]+\.(?:png|svg))/g, (_, name) => {
    assets.add(name);
    return `assets/${stagedName(name)}`;
  });

  // links to the internal system-design route are not published
  text = text.replace(/\n\s*<a class="cta ghost" href="\.\.\/design\/index(?:_en)?\.html">[^<]*<\/a>/g, '');
  text = text.replace('逐层网络结构和完整实验记录见<a href="../design/index.html">系统设计视图</a>。', '');
  text = text.replace(' Layer-by-layer network specs and the full experiment log are in the <a href="../design/index_en.html">system design view</a>.', '');
  if (text.includes('../design/')) fail(`leftover design/ link in ${stem} (${lang}); add a removal rule above`);

  // chapter links: the _en suffix decides the target language
  text = text.replace(/href="(index|data|model|state_risk|strategy)(_en)?\.html(#[^"]*)?"/g, (_, s, en, anchor) => `href="${url(SLUG[s], en ? 'en' : 'zh', anchor ?? '')}"`);
  if (/href="[^"/#][^":]*\.html/.test(text)) fail(`leftover relative .html link in ${stem} (${lang})`);

  // portfolio return bar at the top of .wrap
  const zh = lang === 'zh';
  const idx = STEMS.indexOf(stem);
  const badge = idx === 0 ? (zh ? '总览' : 'Overview') : zh ? `第 ${idx} 章 / 4` : `Chapter ${idx} / 4`;
  const bar =
    `<nav class="pf-topbar" aria-label="${zh ? '作品集导航' : 'Portfolio navigation'}">` +
    `<div class="pf-topbar-group"><a class="pf-btn pf-btn-primary" href="${zh ? '/zh' : ''}/projects/fx-quant-trading/">` +
    `${zh ? '← 外汇量化交易项目页' : '← FX Quant Trading Case Study'}</a>` +
    `<a class="pf-btn" href="${zh ? '/zh/' : '/'}">${zh ? '作品集首页' : 'Portfolio'}</a></div>` +
    `<div class="pf-topbar-group"><span class="pf-badge">${badge}</span></div></nav>\n`;
  if (!text.includes('<div class="wrap">\n')) fail(`no <div class="wrap"> in ${stem} (${lang})`);
  return text.replace('<div class="wrap">\n', () => '<div class="wrap">\n' + bar);
}

// --- PNG tEXt chunk -------------------------------------------------------------------------------
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngWithComment(data) {
  const text = Buffer.from('Comment\0FX presentation copy', 'latin1');
  const body = Buffer.concat([Buffer.from('tEXt', 'latin1'), text]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(text.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  const ihdrEnd = 8 + 8 + 13 + 4; // signature + IHDR header + IHDR data + CRC
  return Buffer.concat([data.subarray(0, ihdrEnd), len, body, crc, data.subarray(ihdrEnd)]);
}

// --- stage ----------------------------------------------------------------------------------------
const pages = [];
for (const stem of STEMS) {
  for (const [lang, suffix] of [['zh', ''], ['en', '_en']]) {
    pages.push([lang, SLUG[stem], transform(read(join(UI, 'presentation', `${stem}${suffix}.html`)), stem, lang)]);
  }
}

// only replace the old specs once every page transformed cleanly
for (const d of ['en', 'zh', 'assets']) {
  rmSync(join(DST, d), { recursive: true, force: true });
  mkdirSync(join(DST, d), { recursive: true });
}
for (const [lang, slug, html] of pages) writeFileSync(join(DST, lang, `${slug}.html`), html);
for (const name of [...assets].sort()) {
  let data = readFileSync(join(SRC, 'assets', name));
  if (CASE_ASSETS.has(name) && name.endsWith('.png')) data = pngWithComment(data);
  writeFileSync(join(DST, 'assets', stagedName(name)), data);
}
console.log(`stage-fx-specs: ${pages.length} pages, ${assets.size} assets → content/projects/fx-quant-trading/specs/`);
