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
  return fs.mkdtempSync(path.join(os.tmpdir(), 'team-proj-'));
}

function tempHtml() {
  const file = path.join(tempDir(), 'team.html');
  fs.writeFileSync(file, '<!DOCTYPE html><html><body>team</body></html>');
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

async function admin(origin, pathname, {method = 'GET', body} = {}) {
  const response = await fetch(`${origin}${pathname}`, {
    method,
    headers: {
      Authorization: `Bearer ${ADMIN}`,
      ...(body !== undefined ? {'Content-Type': 'application/json'} : {})
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  return {response, data};
}

async function createProject(origin, id = 'app', name = 'App') {
  const {response} = await admin(origin, '/api/admin/projects', {
    method: 'POST',
    body: {id, name, description: 'Main product'}
  });
  assert.equal(response.status, 201);
}

function feedbackBody(overrides = {}) {
  const png = pngData();
  return {
    author: 'Pat',
    feedback: {objects: [{annotations: [{number: 1, text: 'Hi'}]}]},
    annotated: [{dataUrl: png}],
    ...overrides
  };
}

test('project CRUD and 409 on duplicate id', async () => {
  const {origin} = await boot();
  await createProject(origin, 'studio', 'Studio');
  const dup = await admin(origin, '/api/admin/projects', {
    method: 'POST',
    body: {id: 'studio', name: 'Again'}
  });
  assert.equal(dup.response.status, 409);
  const list = await admin(origin, '/api/admin/projects');
  assert.equal(list.data.items.length, 1);
  assert.equal(list.data.items[0].counts.new, 0);
  const renamed = await admin(origin, '/api/admin/projects/studio', {
    method: 'POST',
    body: {name: 'Studio renamed', archived: true}
  });
  assert.equal(renamed.data.name, 'Studio renamed');
  assert.equal(renamed.data.archived, true);
});

test('submit without project is stored unassigned when projects exist', async () => {
  const {origin} = await boot();
  await createProject(origin);
  const missing = await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(feedbackBody())
  });
  assert.equal(missing.status, 201);
  const unassigned = await fetch(`${origin}/api/admin/feedback?project=__none__`, {headers: {Authorization: `Bearer ${ADMIN}`}});
  assert.equal((await unassigned.json()).items.length, 1);
});

test('unknown and archived project rejected on submit', async () => {
  const {origin} = await boot();
  await createProject(origin);
  const unknown = await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(feedbackBody({project: 'missing'}))
  });
  assert.equal(unknown.status, 400);
  assert.equal((await unknown.json()).error, 'Unknown project.');
  await admin(origin, '/api/admin/projects/app', {method: 'POST', body: {archived: true}});
  const archived = await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(feedbackBody({project: 'app'}))
  });
  assert.equal(archived.status, 400);
});

test('legacy record has null project and can be assigned', async () => {
  const {origin, dataDir} = await boot();
  const submit = await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(feedbackBody())
  });
  assert.equal(submit.status, 201);
  const {id} = await submit.json();
  const metaPath = path.join(dataDir, 'feedback', id, 'meta.json');
  const raw = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  delete raw.project;
  fs.writeFileSync(metaPath, JSON.stringify(raw, null, 2));
  await createProject(origin);
  const detail = await admin(origin, `/api/admin/feedback/${id}`);
  assert.equal(detail.data.meta.project, null);
  const assigned = await admin(origin, `/api/admin/feedback/${id}/assign`, {
    method: 'POST',
    body: {project: 'app', screen: 'Login'}
  });
  assert.equal(assigned.data.meta.project, 'app');
  assert.equal(assigned.data.meta.screen, 'Login');
});

test('admin filters project __none__ and screen; public projects screens', async () => {
  const {origin} = await boot();
  await createProject(origin);
  const png = pngData();
  const a = await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      author: 'A',
      project: 'app',
      screen: 'Home',
      feedback: {objects: [{annotations: [{number: 1, text: 'x'}]}]},
      annotated: [{dataUrl: png}]
    })
  });
  assert.equal(a.status, 201);
  await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      author: 'B',
      project: 'app',
      screen: 'Settings',
      feedback: {objects: [{annotations: [{number: 1, text: 'y'}]}]},
      annotated: [{dataUrl: png}]
    })
  });
  const byScreen = await admin(origin, '/api/admin/feedback?status=new&project=app&screen=Home');
  assert.equal(byScreen.data.items.length, 1);
  const unassigned = await admin(origin, '/api/admin/feedback?project=__none__');
  assert.ok(unassigned.data.items.every((item) => item.project === null));
  const pub = await fetch(`${origin}/api/projects`);
  assert.equal(pub.status, 200);
  const projects = await pub.json();
  assert.ok(projects.items.some((p) => p.id === 'app'));
  assert.deepEqual(projects.items.find((p) => p.id === 'app').screens, ['Settings', 'Home']);
});

test('inbox HTML contains project filter', async () => {
  const inboxFile = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'inbox.html');
  const html = fs.readFileSync(inboxFile, 'utf8');
  assert.match(html, /id="project-filter"/);
  assert.match(html, /projectsBtn/);
});

test('MCP list_projects, get_screen_feedback, wait project filter, set ids batch', async () => {
  const {origin} = await boot();
  await createProject(origin);
  const png = pngData();
  async function submit(screen) {
    const response = await fetch(`${origin}/api/feedback`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        author: 'Z',
        project: 'app',
        screen,
        feedback: {objects: [{annotations: [{number: 1, text: screen}]}]},
        annotated: [{dataUrl: png}]
      })
    });
    assert.equal(response.status, 201);
    return response.json();
  }
  const one = await submit('Dash');
  await submit('Dash');
  const mcp = async (rpc) => {
    const response = await fetch(`${origin}/mcp`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: `Bearer ${ADMIN}`, Origin: origin},
      body: JSON.stringify(rpc)
    });
    return response.json();
  };
  const projects = await mcp({jsonrpc: '2.0', id: 11, method: 'tools/call', params: {name: 'list_projects', arguments: {}}});
  const parsed = JSON.parse(projects.result.content[0].text);
  assert.equal(parsed[0].id, 'app');
  assert.ok(parsed[0].screens.includes('Dash'));
  const screenFb = await mcp({
    jsonrpc: '2.0',
    id: 12,
    method: 'tools/call',
    params: {name: 'get_screen_feedback', arguments: {project: 'app', screen: 'Dash', status: 'new'}}
  });
  const content = screenFb.result.content;
  assert.ok(content[0].text.includes('Dash'));
  assert.ok(content.some((c) => c.type === 'text' && c.text.includes('annotated preview')));
  assert.ok(content.some((c) => c.type === 'image'));
  const since = new Date(0).toISOString();
  const waitOther = mcp({
    jsonrpc: '2.0',
    id: 13,
    method: 'tools/call',
    params: {name: 'wait_for_feedback', arguments: {since, project: 'missing-proj', timeoutSeconds: 1}}
  });
  await submit('Other');
  const waitJson = await waitOther;
  const waited = JSON.parse(waitJson.result.content[0].text);
  assert.equal(waited.items.length, 0);
  const batch = await mcp({
    jsonrpc: '2.0',
    id: 14,
    method: 'tools/call',
    params: {name: 'set_feedback_status', arguments: {ids: [one.id], status: 'done', note: 'ok'}}
  });
  const batchMeta = JSON.parse(batch.result.content[0].text);
  assert.equal(batchMeta.status, 'done');
});