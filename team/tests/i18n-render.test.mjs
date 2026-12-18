import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TEAM_HTML = path.join(ROOT, 'web', 'EditHere.team.html');
const require = createRequire(import.meta.url);

const CJK = /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/;
const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];

function firstExisting(paths) {
  return paths.find((p) => p && fs.existsSync(p));
}

function loadChromium() {
  const modPath = firstExisting([
    process.env.EDITHERE_PLAYWRIGHT_MODULE,
    path.join(ROOT, 'node_modules/playwright-core'),
    path.join(ROOT, 'frontend/node_modules/playwright-core'),
  ]);
  assert.ok(modPath, 'playwright-core not found — run npm install --no-save playwright-core');
  const {chromium} = require(modPath.endsWith('.js') ? modPath : path.join(modPath, 'index.js'));
  const executablePath = firstExisting([
    process.env.EDITHERE_BROWSER_PATH,
    path.join(process.env.LOCALAPPDATA || '', 'ms-playwright/chromium-1228/chrome-win64/chrome.exe'),
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  ]);
  return {chromium, executablePath};
}

const SKIP_TEXT = [
  '.notes', '.note-card', '#json-preview', '#note-text', '#group-note-text',
  '#recognized-text', '.recognized-text span', '#pages-editor input',
  '#page-description', '#media-name', '.page-title', '#set-name',
];

async function collectCjkHits(page) {
  return page.evaluate(({cjkSource, attrs, skipText}) => {
    const re = new RegExp(cjkSource);
    const skip = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT']);
    const hits = [];
    const isSkippedText = (el) => skipText.some((sel) => el.closest(sel));

    for (const el of document.querySelectorAll('*')) {
      if (skip.has(el.tagName)) continue;
      for (const name of attrs) {
        const val = el.getAttribute(name);
        if (val && re.test(val)) hits.push({kind: 'attr', tag: el.tagName, id: el.id || '', name, value: val});
      }
    }
    const meta = document.querySelector('meta[name="description"]');
    if (meta?.content && re.test(meta.content)) {
      hits.push({kind: 'meta', name: 'description', value: meta.content});
    }
    if (re.test(document.title)) hits.push({kind: 'title', value: document.title});

    const walkText = (el) => {
      if (skip.has(el.tagName)) return;
      if (isSkippedText(el)) return;
      for (const child of el.childNodes) {
        if (child.nodeType === 3) {
          const t = child.textContent;
          if (t && re.test(t)) {
            hits.push({
              kind: 'text',
              tag: el.tagName,
              id: el.id || '',
              value: t.trim().slice(0, 120),
            });
          }
        } else if (child.nodeType === 1) walkText(child);
      }
    };
    walkText(document.body);
    return hits;
  }, {cjkSource: CJK.source, attrs: ATTRS, skipText: SKIP_TEXT});
}

async function withTeamPage(lang, fn) {
  assert.ok(fs.existsSync(TEAM_HTML), 'run node web/build.cjs first');
  const {chromium, executablePath} = loadChromium();
  const browser = await chromium.launch({executablePath, headless: true});
  try {
    const page = await browser.newPage({offline: true});
    await page.goto(pathToFileURL(TEAM_HTML).href, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => globalThis.EditHereTeamI18n?.setLang, {timeout: 15000});
    await page.evaluate((l) => {
      try { localStorage.setItem('edithere-team-lang', l); } catch { /* noop */ }
      globalThis.EditHereTeamI18n.setLang(l);
    }, lang);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    return await fn(page);
  } finally {
    await browser.close();
  }
}

test('rendered team page (en): no CJK in UI chrome attributes or labels', async () => {
  const hits = await withTeamPage('en', collectCjkHits);
  if (hits.length) console.log('CJK hits (en):\\n' + hits.slice(0, 30).map((h) => JSON.stringify(h)).join('\\n'));
  assert.equal(hits.length, 0, hits.length + ' CJK UI hits after i18n (en)');
});

test('rendered team page (vi): no CJK in UI chrome attributes or labels', async () => {
  const hits = await withTeamPage('vi', collectCjkHits);
  if (hits.length) console.log('CJK hits (vi):\\n' + hits.slice(0, 30).map((h) => JSON.stringify(h)).join('\\n'));
  assert.equal(hits.length, 0, hits.length + ' CJK UI hits after i18n (vi)');
});