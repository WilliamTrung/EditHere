import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const SOURCE_FILES = [
  'web/src/shell.html',
  'web/src/app.js',
  'web/src/ui.js',
  'web/src/help.js',
  'web/src/layout.js',
  'web/src/feedback.js',
  'web/src/detector.js',
].map((f) => path.join(root, f));

function unescapeJs(s) {
  return s
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

/** @param {string} source @param {string} filename */
export function extractChineseStrings(source, filename) {
  const out = new Set();
  const add = (raw) => {
    let s = raw;
    while (s.startsWith('"') || s.startsWith("'")) s = s.slice(1);
    while (s.endsWith('"') || s.endsWith("'")) s = s.slice(0, -1);
    if (!s || !/[\u4e00-\u9fff]/.test(s)) return;
    if (/[<>{]|function\s|\)=>|\.querySelector|innerHTML\s*=/.test(s)) return;
    if (s.length > 500) return;
    out.add(s);
  };

  if (filename.endsWith('.html')) {
    const html = source.replace(/<script[\s\S]*?<\/script>/gi, '');
    const attrRe = /\b(title|aria-label|placeholder|alt|content)=("([^"]*[\u4e00-\u9fff][^"]*)"|'([^']*[\u4e00-\u9fff][^']*)')/gi;
    let m;
    while ((m = attrRe.exec(html))) add(m[2] || m[3]);
    const textRe = />([^<]+)</g;
    while ((m = textRe.exec(html))) {
      const t = m[1].replace(/\s+/g, ' ').trim();
      if (t) add(t);
    }
    return out;
  }

  const dq = /"((?:\\.|[^"\\])*[\u4e00-\u9fff](?:\\.|[^"\\])*)"/g;
  const sq = /'((?:\\.|[^'\\])*[\u4e00-\u9fff](?:\\.|[^'\\])*)'/g;
  let m;
  while ((m = dq.exec(source))) add(unescapeJs(m[1]));
  while ((m = sq.exec(source))) add(unescapeJs(m[1]));

  for (const tpl of source.matchAll(/`([\s\S]*?)`/g)) {
    for (const part of tpl[1].split(/\$\{/)) {
      if (part.includes('}')) continue;
      if (/[\u4e00-\u9fff]/.test(part)) add(part);
    }
  }
  return out;
}

export function allSourceStrings() {
  const all = new Set();
  for (const file of SOURCE_FILES) {
    for (const s of extractChineseStrings(fs.readFileSync(file, 'utf8'), file)) all.add(s);
  }
  return all;
}

export { SOURCE_FILES };