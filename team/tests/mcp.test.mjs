import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {startServer} from '../server.mjs';

const require = createRequire(import.meta.url);
const {pngData} = require('../../web/tests/image-fixture.cjs');
const ADMIN = 'test-admin-token-16c';
const clients = [];

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'team-mcp-'));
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

async function mcpFetch(origin, rpc, {token = ADMIN, originHeader} = {}) {
  const headers = {'Content-Type': 'application/json'};
  if (token !== null) headers.Authorization = `Bearer ${token}`;
  if (originHeader !== false) {
    headers.Origin = originHeader ?? origin;
  }
  const response = await fetch(`${origin}/mcp`, {method: 'POST', headers, body: JSON.stringify(rpc)});
  const status = response.status;
  if (status === 202) return {status, json: null};
  const json = await response.json();
  return {status, json};
}

async function submitFeedback(origin, body) {
  const response = await fetch(`${origin}/api/feedback`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body)
  });
  assert.equal(response.status, 201);
  return response.json();
}

test('MCP initialize returns server info and instructions', async () => {
  const {origin} = await boot();
  const {status, json} = await mcpFetch(origin, {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {protocolVersion: '2025-06-18', capabilities: {}}
  });
  assert.equal(status, 200);
  assert.equal(json.result.protocolVersion, '2025-06-18');
  assert.equal(json.result.serverInfo.name, 'edithere-team');
  assert.match(json.result.instructions, /get_screen_feedback/);
  assert.match(json.result.instructions, /\.edithere-team\.json/);
});

test('MCP tools/list exposes seven tools', async () => {
  const {origin} = await boot();
  const {json} = await mcpFetch(origin, {jsonrpc: '2.0', id: 2, method: 'tools/list', params: {}});
  const names = json.result.tools.map((t) => t.name).sort();
  assert.deepEqual(names, [
    'get_feedback',
    'get_screen_feedback',
    'list_drafts',
    'list_feedback',
    'list_projects',
    'set_feedback_status',
    'wait_for_feedback'
  ]);
});

test('MCP 401 without admin token', async () => {
  const {origin} = await boot();
  const {status, json} = await mcpFetch(origin, {jsonrpc: '2.0', id: 3, method: 'ping'}, {token: null});
  assert.equal(status, 401);
  assert.deepEqual(json, {error: 'unauthorized'});
  assert.equal(json.jsonrpc, undefined);
});

test('MCP 403 when Origin does not match server', async () => {
  const {origin} = await boot();
  const {status, json} = await mcpFetch(
    origin,
    {jsonrpc: '2.0', id: 4, method: 'ping'},
    {originHeader: 'http://evil.example:7340'}
  );
  assert.equal(status, 403);
});

test('MCP notification returns 202 with empty body', async () => {
  const {origin} = await boot();
  const response = await fetch(`${origin}/mcp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ADMIN}`,
      Origin: origin
    },
    body: JSON.stringify({jsonrpc: '2.0', method: 'notifications/initialized', params: {}})
  });
  assert.equal(response.status, 202);
  assert.equal(await response.text(), '');
});

test('MCP list_feedback after submit', async () => {
  const {origin} = await boot();
  const png = pngData();
  const {id} = await submitFeedback(origin, {
    author: 'Rae',
    title: 'Dashboard',
    feedback: {objects: [{annotations: [{number: 1, text: 'Fix spacing'}]}]},
    annotated: [{dataUrl: png}]
  });
  const {json} = await mcpFetch(origin, {
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: {name: 'list_feedback', arguments: {status: 'new'}}
  });
  assert.equal(json.result.isError, undefined);
  const items = JSON.parse(json.result.content[0].text);
  assert.ok(items.some((item) => item.id === id));
});

test('MCP get_feedback returns summary text and image content', async () => {
  const {origin} = await boot();
  const png = pngData(32, 24);
  const dataUrl = png;
  const {id} = await submitFeedback(origin, {
    author: 'Kim',
    title: 'Checkout',
    feedback: {
      objects: [{
        annotations: [{number: 1, text: 'Align total'}],
        shot: {mode: 'embedded', dataUrl}
      }]
    },
    annotated: [{dataUrl: png}]
  });
  const {json} = await mcpFetch(origin, {
    jsonrpc: '2.0',
    id: 6,
    method: 'tools/call',
    params: {name: 'get_feedback', arguments: {id}}
  });
  const content = json.result.content;
  assert.ok(content.some((c) => c.type === 'text' && c.text.includes('Align total')));
  assert.ok(content.some((c) => c.type === 'text' && c.text.includes('<image page-1>')));
  const images = content.filter((c) => c.type === 'image');
  assert.ok(images.length >= 1);
  assert.equal(images[0].mimeType, 'image/png');
});

test('MCP wait_for_feedback resolves when submit happens during wait', async () => {
  const {origin} = await boot();
  const since = new Date().toISOString();
  const png = pngData();
  const waitPromise = mcpFetch(origin, {
    jsonrpc: '2.0',
    id: 7,
    method: 'tools/call',
    params: {name: 'wait_for_feedback', arguments: {since, timeoutSeconds: 5}}
  });
  await new Promise((r) => setTimeout(r, 200));
  await submitFeedback(origin, {
    author: 'Val',
    feedback: {objects: [{annotations: [{number: 1, text: 'Hi'}]}]},
    annotated: [{dataUrl: png}]
  });
  const {json} = await waitPromise;
  const payload = JSON.parse(json.result.content[0].text);
  assert.equal(payload.items.length, 1);
  assert.ok(payload.cursor);
});

test('MCP wait_for_feedback returns empty after timeout', async () => {
  const {origin} = await boot();
  const since = new Date().toISOString();
  const {json} = await mcpFetch(origin, {
    jsonrpc: '2.0',
    id: 8,
    method: 'tools/call',
    params: {name: 'wait_for_feedback', arguments: {since, timeoutSeconds: 1}}
  });
  const payload = JSON.parse(json.result.content[0].text);
  assert.equal(payload.items.length, 0);
  assert.equal(payload.cursor, since);
});

test('MCP set_feedback_status updates meta', async () => {
  const {origin} = await boot();
  const png = pngData();
  const {id} = await submitFeedback(origin, {
    author: 'Bo',
    feedback: {objects: [{annotations: [{number: 1, text: 'X'}]}]},
    annotated: [{dataUrl: png}]
  });
  const {json} = await mcpFetch(origin, {
    jsonrpc: '2.0',
    id: 9,
    method: 'tools/call',
    params: {name: 'set_feedback_status', arguments: {id, status: 'done', note: 'Shipped'}}
  });
  const meta = JSON.parse(json.result.content[0].text);
  assert.equal(meta.status, 'done');
});

test('MCP unknown method returns -32601', async () => {
  const {origin} = await boot();
  const {json} = await mcpFetch(origin, {jsonrpc: '2.0', id: 10, method: 'nope/method', params: {}});
  assert.equal(json.error.code, -32601);
});

test('MCP GET /mcp returns 405', async () => {
  const {origin} = await boot();
  const response = await fetch(`${origin}/mcp`, {headers: {Authorization: `Bearer ${ADMIN}`}});
  assert.equal(response.status, 405);
});