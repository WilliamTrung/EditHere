import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer} from '../server.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TEAM_HTML = path.join(ROOT, 'web', 'EditHere.team.html');
const ADMIN = 'test-admin-token-16c';
let server;

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('team HTML embeds bridge; server serves relaxed CSP', async () => {
  assert.ok(fs.existsSync(TEAM_HTML), 'run node web/build.cjs first');
  const built = fs.readFileSync(TEAM_HTML, 'utf8');
  assert.match(built, /data-edithere-team-bridge/);
  assert.match(built, /edithere-team-project/);
  assert.match(built, /apiFetch\('\/projects'\)/);
  assert.match(built, /team-screen-list/);
  assert.match(built, /connect-src 'none'/);
  const handle = await startServer({port: 0, adminToken: ADMIN, htmlFile: TEAM_HTML});
  server = handle.server;
  const origin = `http://127.0.0.1:${handle.port}`;
  const page = await fetch(`${origin}/`);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /connect-src 'self'/);
  assert.doesNotMatch(html, /connect-src 'none'/);
});