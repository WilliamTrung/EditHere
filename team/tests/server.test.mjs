import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {startServer} from '../server.mjs';

const require = createRequire(import.meta.url);
const {pngData} = require('../../web/tests/image-fixture.cjs');
const ADMIN = 'test-admin-token-16c';
const clients = [];

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'team-srv-'));
}

function tempHtml() {
  const file = path.join(tempDir(), 'team.html');
  fs.writeFileSync(file, "<!DOCTYPE html><html><head><meta http-equiv=\"Content-Security-Policy\" content=\"connect-src 'none'\"></head><body>team</body></html>");
  return file;
}

async function boot(options = {}) {
  const dataDir = options.dataDir || tempDir();
  const htmlFile = options.htmlFile || tempHtml();
  const handle = await startServer({
    host: '127.0.0.1',
    port: 0,
    dataDir,
    adminToken: ADMIN,
    htmlFile,
  ...options
  });
  const origin = `http://127.0.0.1:${handle.port}`;
  clients.push(handle);
  return {...handle, origin, dataDir};
}

after(async () => {
  await Promise.all(clients.map(({server}) => new Promise((resolve) => server.close(resolve))));
});

test('refuses to start without a 16+ char admin token', async () => {
  await assert.rejects(() => startServer({adminToken: 'short', htmlFile: tempHtml(), port: 0}), /16 characters/);
});

test('health and admin auth', async () => {
  const {origin} = await boot();
  const health = await fetch(`${origin}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), {service: 'edithere-team', version: 1});
  const denied = await fetch(`${origin}/api/admin/feedback`);
  assert.equal(denied.status, 401);
});

test('submit key required when configured', async () => {
  const {origin} = await boot({submitKey: 'submit-secret-key'});
  const png = pngData();
  const body = {
    author: 'Pat',
    title: 'Home',
    feedback: {objects: [{source: {x: 0, y: 0, width: 1, height: 1}, annotations: [{number: 1, text: 'Hi'}]}]},
    annotated: [{id: 'p1', index: 1, name: 'Home', dataUrl: png}]
  };
  const noKey = await fetch(`${origin}/api/feedback`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  assert.equal(noKey.status, 401);
  const ok = await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'X-Team-Key': 'submit-secret-key'},
    body: JSON.stringify(body)
  });
  assert.equal(ok.status, 201);
});

test('submit feedback writes disk and summary', async () => {
  const {origin, dataDir} = await boot();
  const png = pngData();
  const feedback = {
    pages: [{
      name: 'Settings',
      feedback: {objects: [{annotations: [{number: 1, text: 'A'}, {number: 2, text: 'B'}]}]}
    }],
    groupNotes: [{number: 1, text: 'G'}]
  };
  const response = await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      author: 'Sam',
      title: 'Settings screen',
      pageUrl: 'https://example/settings',
      feedback,
      annotated: [{dataUrl: png}]
    })
  });
  assert.equal(response.status, 201);
  const created = await response.json();
  assert.equal(created.status, 'new');
  assert.equal(created.summary.annotations, 3);
  assert.equal(created.summary.pages, 1);
  const dir = path.join(dataDir, 'feedback', created.id);
  assert.ok(fs.existsSync(path.join(dir, 'meta.json')));
  assert.ok(fs.existsSync(path.join(dir, 'feedback.json')));
  assert.ok(fs.existsSync(path.join(dir, 'annotated-1.png')));
});

test('draft save, admin list, submit deletes draft', async () => {
  const clientId = 'a'.repeat(32);
  const {origin, dataDir} = await boot();
  const draftRes = await fetch(`${origin}/api/drafts`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({clientId, author: 'Jo', title: 'WIP', revision: 1, project: {kind: 'image'}})
  });
  assert.equal(draftRes.status, 200);
  const list = await fetch(`${origin}/api/admin/drafts`, {headers: {Authorization: `Bearer ${ADMIN}`}});
  const drafts = await list.json();
  assert.equal(drafts.items.length, 1);
  assert.equal(drafts.items[0].clientId, clientId);
  const png = pngData();
  const submit = await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      clientId,
      author: 'Jo',
      feedback: {objects: [{annotations: [{number: 1, text: 'Note'}]}]},
      annotated: [{dataUrl: png}]
    })
  });
  assert.equal(submit.status, 201);
  assert.equal(fs.existsSync(path.join(dataDir, 'drafts', `${clientId}.json`)), false);
});

test('list filter, status history, invalid id, 415', async () => {
  const {origin} = await boot();
  const png = pngData();
  const submit = await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      author: 'Li',
      feedback: {objects: [{annotations: [{number: 1, text: 'X'}]}]},
      annotated: [{dataUrl: png}]
    })
  });
  assert.equal(submit.status, 201);
  const {id} = await submit.json();
  const allNew = await fetch(`${origin}/api/admin/feedback?status=new`, {headers: {Authorization: `Bearer ${ADMIN}`}});
  assert.ok((await allNew.json()).items.some((item) => item.id === id));
  const accepted = await fetch(`${origin}/api/admin/feedback/${id}/status`, {
    method: 'POST',
    headers: {Authorization: `Bearer ${ADMIN}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({status: 'accepted', adminNote: 'Looks good'})
  });
  const meta = (await accepted.json()).meta;
  assert.equal(meta.status, 'accepted');
  assert.equal(meta.history.length, 2);
  const missing = await fetch(`${origin}/api/admin/feedback/20260101-120000-abcdef`, {headers: {Authorization: `Bearer ${ADMIN}`}});
  assert.equal(missing.status, 404);
  const badType = await fetch(`${origin}/api/feedback`, {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: '{}'});
  assert.equal(badType.status, 415);
});

test('oversize body returns 413', async () => {
  const {origin} = await boot({maxBody: 200});
  const big = await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({author: 'Big', feedback: {}, annotated: [], padding: 'x'.repeat(500)})
  });
  assert.equal(big.status, 413);
});

test('inbox returns 503 when inbox file is missing', async () => {
  const {origin} = await boot({inboxFile: path.join(tempDir(), 'missing-inbox.html')});
  const response = await fetch(`${origin}/inbox`);
  assert.equal(response.status, 503);
  assert.equal(await response.text(), 'page not built');
});

test('inbox serves built HTML with inbox CSP', async () => {
  const inboxFile = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'inbox.html');
  const {origin} = await boot({inboxFile});
  const response = await fetch(`${origin}/inbox`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-security-policy') || '', /connect-src 'self'/);
  const html = await response.text();
  assert.match(html, /EditHere team inbox/);
});
test('serves the MCP guide page with the page CSP', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edithere-guide-'));
  const htmlFile = path.join(dir, 'team.html');
  fs.writeFileSync(htmlFile, "<meta http-equiv=\"Content-Security-Policy\" content=\"connect-src 'none'\">");
  const {server, port} = await startServer({host: '127.0.0.1', port: 0, dataDir: dir, adminToken: 'guide-token-1234567890', htmlFile});
  try {
    const response = await fetch(`http://127.0.0.1:${port}/guide`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-security-policy') || '', /connect-src 'self'/);
    const body = await response.text();
    assert.match(body, /wait_for_feedback/);
    assert.match(body, /WilliamTrung/);
  } finally {
    server.close();
  }
});

test('desktop releases: key-protected list, download and path safety', async () => {
  const dataDir = tempDir();
  const releases = path.join(dataDir, 'releases');
  fs.mkdirSync(releases, {recursive: true});
  const bytes = Buffer.from('MZ fake installer bytes');
  fs.writeFileSync(path.join(releases, 'EditHere-0.14.23-win-x64-setup.exe'), bytes);
  fs.writeFileSync(path.join(releases, 'EditHere-0.14.23-win-x64.zip'), Buffer.from('PK'));
  fs.writeFileSync(path.join(releases, 'version.txt'), '0.14.23-team.1\n');
  fs.writeFileSync(path.join(releases, 'SHA256SUMS.txt'), 'a'.repeat(64) + '  EditHere-0.14.23-win-x64-setup.exe\n');
  fs.writeFileSync(path.join(dataDir, 'secret.exe'), 'nope');
  const {origin} = await boot({dataDir, submitKey: 'team-download-key'});

  assert.equal((await fetch(`${origin}/api/releases`)).status, 401);
  const list = await fetch(`${origin}/api/releases`, {headers: {'X-Team-Key': 'team-download-key'}});
  assert.equal(list.status, 200);
  const body = await list.json();
  assert.equal(body.version, '0.14.23-team.1');
  assert.deepEqual(body.items.map((i) => [i.name, i.kind]), [
    ['EditHere-0.14.23-win-x64-setup.exe', 'installer'],
    ['EditHere-0.14.23-win-x64.zip', 'portable']
  ]);
  assert.equal(body.items[0].sha256, 'a'.repeat(64));

  const denied = await fetch(`${origin}/api/releases/EditHere-0.14.23-win-x64-setup.exe`);
  assert.equal(denied.status, 401);
  const download = await fetch(`${origin}/api/releases/EditHere-0.14.23-win-x64-setup.exe?key=team-download-key`);
  assert.equal(download.status, 200);
  assert.match(download.headers.get('content-disposition'), /attachment; filename="EditHere-0\.14\.23-win-x64-setup\.exe"/);
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), bytes);

  for (const evil of ['..%2Fsecret.exe', '%2E%2E%2Fsecret.exe', 'nope.exe', 'x.sh']) {
    const response = await fetch(`${origin}/api/releases/${evil}?key=team-download-key`);
    assert.equal(response.status, 404, evil);
  }
  const page = await fetch(`${origin}/download`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /WilliamTrung/);
});
