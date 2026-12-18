import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {writeHandoff} from '../handoff.mjs';

const require = createRequire(import.meta.url);
const {pngData} = require('../../web/tests/image-fixture.cjs');

test('writeHandoff converts embedded images and writes NOTES.md', () => {
  const dataUrl = pngData(40, 30);
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'team-handoff-'));
  const feedback = {
    schemaVersion: 'feedback-minimal-4',
    objects: [{
      source: {x: 0, y: 0, width: 40, height: 30},
      annotations: [{number: 1, text: 'Make the button bigger'}],
      embeddedImage: {mode: 'embedded', dataUrl, name: 'screen.png'}
    }]
  };
  const meta = {
    title: 'Login',
    author: 'Alex',
    createdAt: '2026-01-01T00:00:00.000Z',
    pageUrl: 'https://app.example/login'
  };
  writeHandoff({meta, feedback, annotatedPngs: [{name: 'annotated-1.png', buffer: Buffer.from('png')}]}, outDir);
  const saved = JSON.parse(fs.readFileSync(path.join(outDir, 'feedback.json'), 'utf8'));
  const embedded = saved.objects[0].embeddedImage;
  assert.equal(embedded.mode, 'file');
  assert.match(embedded.file, /^page-1\.png$/);
  assert.equal(embedded.dataUrl, undefined);
  assert.ok(fs.existsSync(path.join(outDir, 'page-1.png')));
  assert.ok(fs.existsSync(path.join(outDir, 'annotated-1.png')));
  const notes = fs.readFileSync(path.join(outDir, 'NOTES.md'), 'utf8');
  assert.match(notes, /Login/);
  assert.match(notes, /Make the button bigger/);
  assert.match(notes, /movement/);
});