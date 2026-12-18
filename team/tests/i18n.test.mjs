import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {allSourceStrings} from '../../tools/extract-zh.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TEAM_I18N = path.join(ROOT, 'web', 'src', 'team-i18n.js');
const TEAM_HTML = path.join(ROOT, 'web', 'EditHere.team.html');
const MAIN_HTML = path.join(ROOT, 'web', 'EditHere.html');

function loadI18n() {
  let source = fs.readFileSync(TEAM_I18N, 'utf8');
  source = source.replace(
    /if \(document\.readyState === 'loading'\)[\s\S]*(?=globalThis\.EditHereTeamI18n)/,
    '',
  );
  const sandbox = {
    globalThis: {},
    document: {},
    localStorage: {getItem: () => null, setItem: () => {}},
    navigator: {language: 'en'},
    MutationObserver: class {
      constructor() {}
      observe() {}
      disconnect() {}
    },
  };
  sandbox.globalThis = sandbox;
  const documentElement = {lang: '', append: () => {}, addEventListener: () => {}, observe: () => {}};
  sandbox.document = {
    readyState: 'complete',
    documentElement,
    head: {},
    body: {append: () => {}},
    title: '',
    addEventListener: () => {},
    createTreeWalker: () => ({nextNode: () => null}),
    querySelector: () => null,
    getElementById: () => null,
  };
  vm.runInNewContext(source, sandbox);
  return sandbox.globalThis.EditHereTeamI18n;
}

function covered(zh, {DICT, PATTERNS}) {
  if (DICT[zh] || DICT[zh.trim()]) return true;
  for (const entry of PATTERNS) {
    const re = entry.re instanceof RegExp ? entry.re : new RegExp(entry.re);
    if (re.test(zh) || re.test(zh.trim())) return true;
  }
  return false;
}

test('source Chinese strings have dictionary or pattern coverage', () => {
  const i18n = loadI18n();
  const strings = [...allSourceStrings()];
  const misses = strings.filter((s) => !covered(s, i18n));
  const rate = strings.length ? (strings.length - misses.length) / strings.length : 1;
  if (misses.length) {
    console.log('i18n misses (' + misses.length + '/' + strings.length + '):');
    for (const m of misses.slice(0, 40)) console.log(' - ' + JSON.stringify(m));
  }
  assert.equal(misses.length, 0, 'coverage ' + Math.round(rate * 100) + '% — missing ' + misses.length + ' strings');
});

test('dictionary entries have en and vi', () => {
  const {DICT, BRAND_SAME} = loadI18n();
  for (const [zh, pair] of Object.entries(DICT)) {
    assert.ok(pair.en && String(pair.en).trim(), 'empty en for ' + JSON.stringify(zh));
    assert.ok(pair.vi && String(pair.vi).trim(), 'empty vi for ' + JSON.stringify(zh));
    if (pair.en === pair.vi && !BRAND_SAME.has(pair.en) && !/^[\x00-\x7F]+$/.test(zh)) {
      assert.fail('vi equals en for ' + JSON.stringify(zh));
    }
  }
});

test('bridge translation keys have en and vi', () => {
  const {TRANSLATIONS_BRIDGE, BRAND_SAME} = loadI18n();
  for (const [key, pair] of Object.entries(TRANSLATIONS_BRIDGE)) {
    assert.ok(pair.en && String(pair.en).trim(), 'empty en for bridge ' + JSON.stringify(key));
    assert.ok(pair.vi && String(pair.vi).trim(), 'empty vi for bridge ' + JSON.stringify(key));
    if (pair.en === pair.vi && !BRAND_SAME.has(pair.en) && key !== 'name') {
      assert.fail('vi equals en for bridge ' + JSON.stringify(key));
    }
  }
});

test('team HTML includes i18n before bridge; main HTML does not', () => {
  assert.ok(fs.existsSync(TEAM_HTML), 'run node web/build.cjs first');
  const team = fs.readFileSync(TEAM_HTML, 'utf8');
  const main = fs.readFileSync(MAIN_HTML, 'utf8');
  assert.match(team, /data-edithere-team-i18n/);
  assert.match(team, /data-edithere-team-bridge/);
  const i18nAt = team.indexOf('data-edithere-team-i18n');
  const bridgeAt = team.indexOf('data-edithere-team-bridge');
  assert.ok(i18nAt >= 0 && bridgeAt > i18nAt, 'i18n must appear before bridge');
  assert.doesNotMatch(main, /data-edithere-team-i18n/);
});
// Real translations only: no Chinese characters and no placeholder markers in
// any English or Vietnamese value (dictionary and pattern replacements).
test('translations contain no Chinese and no placeholders', () => {
  const {DICT, PATTERNS} = loadI18n();
  const cjk = /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/;
  const bad = [];
  const check = (where, value) => {
    if (typeof value !== 'string') return;
    if (cjk.test(value) || /\(vi\)|\(en\)|TODO|TBD/i.test(value)) bad.push(where + ' => ' + JSON.stringify(value));
  };
  for (const [zh, pair] of Object.entries(DICT)) { check('en ' + zh, pair.en); check('vi ' + zh, pair.vi); }
  const {TRANSLATIONS_BRIDGE} = loadI18n();
  for (const [key, pair] of Object.entries(TRANSLATIONS_BRIDGE)) {
    check('bridge en ' + key, pair.en);
    check('bridge vi ' + key, pair.vi);
  }
  PATTERNS.forEach((p, i) => { check('pattern#' + i + ' en', p.en); check('pattern#' + i + ' vi', p.vi); });
  if (bad.length) console.log(bad.slice(0, 40).join('\n'));
  assert.equal(bad.length, 0, bad.length + ' untranslated values');
});

test('Vietnamese uses diacritics (sanity: real Vietnamese text)', () => {
  const {DICT} = loadI18n();
  const vi = Object.values(DICT).map((p) => p.vi).filter((v) => /[a-z]{3,}/i.test(v));
  const withMarks = vi.filter((v) => /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i.test(v));
  assert.ok(withMarks.length / Math.max(vi.length, 1) >= 0.7, 'only ' + withMarks.length + '/' + vi.length + ' vi strings have diacritics');
});
