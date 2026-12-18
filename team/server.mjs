#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {EventEmitter} from 'node:events';
import {fileURLToPath} from 'node:url';
import {TeamStore} from './store.mjs';
import {createMcpHttpHandler} from './mcp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PORT = 7340;
const DEFAULT_MAX_BODY = 64 * 1024 * 1024;
const SERVICE = 'edithere-team';
const TEAM_HTML = path.join(HERE, '..', 'web', 'EditHere.team.html');
const INBOX_HTML = path.join(HERE, 'inbox.html');
const GUIDE_HTML = path.join(HERE, 'guide.html');
const DOWNLOAD_HTML = path.join(HERE, 'download.html');
const RELEASE_FILE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,200}\.(?:exe|zip|txt)$/;
const INBOX_CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'self'";

function json(res, status, body, head = false) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Length': Buffer.byteLength(text)
  });
  res.end(head ? undefined : text);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let bytes = 0;
    const chunks = [];
    let failed = false;
    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > limit) {
        if (!failed) {
          const error = new Error('Request body is too large.');
          error.status = 413;
          reject(error);
        }
        failed = true;
        chunks.length = 0;
      } else if (!failed) chunks.push(chunk);
    });
    req.on('end', () => {
      if (failed) return;
      const raw = Buffer.concat(chunks).toString('utf8') || '{}';
      try { resolve(JSON.parse(raw)); }
      catch {
        const error = new Error('Invalid JSON body.');
        error.status = 400;
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function bearerEqual(header, expected) {
  const supplied = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : '';
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

function resolveDataDir(dataDir) {
  if (dataDir) return path.resolve(dataDir);
  if (process.env.TEAM_DATA_DIR) return path.resolve(process.env.TEAM_DATA_DIR);
  return path.join(HERE, 'data');
}

export async function startServer({
  host = process.env.TEAM_HOST || '127.0.0.1',
  port = Number(process.env.TEAM_PORT) || DEFAULT_PORT,
  dataDir,
  adminToken = process.env.TEAM_ADMIN_TOKEN,
  submitKey = process.env.TEAM_SUBMIT_KEY || '',
  drafts = process.env.TEAM_DRAFTS !== '0',
  htmlFile,
  inboxFile,
  maxBody = DEFAULT_MAX_BODY
} = {}) {
  if (typeof adminToken !== 'string' || adminToken.length < 16) {
    throw new Error('TEAM_ADMIN_TOKEN must be at least 16 characters.');
  }
  const teamHtmlPath = htmlFile ? path.resolve(htmlFile) : TEAM_HTML;
  if (!fs.existsSync(teamHtmlPath)) {
    throw new Error('run node web/build.cjs');
  }
  const inboxHtmlPath = inboxFile ? path.resolve(inboxFile) : INBOX_HTML;
  let teamHtml = fs.readFileSync(teamHtmlPath, 'utf8');
  teamHtml = teamHtml.replace("connect-src 'none'", "connect-src 'self'");
  const store = new TeamStore(resolveDataDir(dataDir));
  const waitBus = new EventEmitter();
  const submitKeyRequired = Boolean(submitKey);
  const handleMcp = createMcpHttpHandler({
    adminToken,
    bearerEqual,
    readBody,
    json,
    store,
    waitBus,
    maxBody
  });

  const releasesDir = path.join(resolveDataDir(dataDir), 'releases');

  // Desktop installers live in the data volume (uploaded by team/publish-release.sh),
  // never in git. Listing and download need the team key, like submissions.
  function listReleases() {
    if (!fs.existsSync(releasesDir)) return {version: null, items: []};
    const sums = new Map();
    const sumsFile = path.join(releasesDir, 'SHA256SUMS.txt');
    if (fs.existsSync(sumsFile)) {
      for (const line of fs.readFileSync(sumsFile, 'utf8').split(/\r?\n/)) {
        const match = /^([a-f0-9]{64})\s+\*?(.+)$/i.exec(line.trim());
        if (match) sums.set(match[2], match[1].toLowerCase());
      }
    }
    const versionFile = path.join(releasesDir, 'version.txt');
    const version = fs.existsSync(versionFile) ? fs.readFileSync(versionFile, 'utf8').trim().slice(0, 64) : null;
    const items = fs.readdirSync(releasesDir)
      .filter((name) => RELEASE_FILE_RE.test(name) && !/\.txt$/i.test(name))
      .map((name) => {
        const stat = fs.statSync(path.join(releasesDir, name));
        return {name, size: stat.size, modified: stat.mtime.toISOString(), sha256: sums.get(name) || null,
          kind: /setup\.exe$/i.test(name) ? 'installer' : /\.zip$/i.test(name) ? 'portable' : 'file'};
      })
      .filter((item) => fs.statSync(path.join(releasesDir, item.name)).isFile())
      .sort((a, b) => (a.kind === 'installer' ? -1 : 0) - (b.kind === 'installer' ? -1 : 0) || a.name.localeCompare(b.name));
    return {version, items};
  }

  function checkSubmitKey(req, url) {
    if (!submitKeyRequired) return;
    const key = req.headers['x-team-key'] ?? url?.searchParams.get('key');
    if (typeof key !== 'string' || key !== submitKey) {
      const error = new Error('Invalid submit key.');
      error.status = 401;
      throw error;
    }
  }

  function checkAdmin(req) {
    if (!bearerEqual(req.headers.authorization, adminToken)) {
      const error = new Error('Admin authentication required.');
      error.status = 401;
      throw error;
    }
  }

  const server = http.createServer(async (req, res) => {
    const actualPort = server.address()?.port || port;
    let url;
    try { url = new URL(req.url, `http://127.0.0.1:${actualPort}`); }
    catch { json(res, 400, {error: 'Invalid request URL.'}); return; }
    const pathname = url.pathname;
    try {
      if (pathname === '/mcp') {
        await handleMcp(req, res, actualPort);
        return;
      }
      if (pathname === '/api/health' && req.method === 'GET') {
        json(res, 200, {service: SERVICE, version: 1});
        return;
      }
      if (pathname === '/api/releases' && req.method === 'GET') {
        checkSubmitKey(req, url);
        json(res, 200, listReleases());
        return;
      }
      if (pathname.startsWith('/api/releases/') && (req.method === 'GET' || req.method === 'HEAD')) {
        checkSubmitKey(req, url);
        const name = decodeURIComponent(pathname.slice('/api/releases/'.length));
        const file = path.join(releasesDir, name);
        if (!RELEASE_FILE_RE.test(name) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
          json(res, 404, {error: 'Release file not found.'});
          return;
        }
        const size = fs.statSync(file).size;
        res.writeHead(200, {
          'Content-Type': /\.txt$/i.test(name) ? 'text/plain; charset=utf-8' : 'application/octet-stream',
          'Content-Length': size,
          'Content-Disposition': 'attachment; filename="' + name + '"',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff'
        });
        if (req.method === 'HEAD') { res.end(); return; }
        fs.createReadStream(file).pipe(res);
        return;
      }
      if (pathname === '/api/config' && req.method === 'GET') {
        json(res, 200, {submitKeyRequired, drafts});
        return;
      }
      if (pathname.startsWith('/api/')) {
        const needsJson = req.method === 'POST';
        if (needsJson && !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
          json(res, 415, {error: 'application/json is required.'});
          return;
        }
        if (pathname === '/api/drafts' && req.method === 'POST') {
          if (!drafts) { json(res, 404, {error: 'Drafts are disabled.'}); return; }
          checkSubmitKey(req, url);
          const body = await readBody(req, maxBody);
          const result = store.saveDraft(body);
          json(res, 200, result);
          return;
        }
        const discardMatch = /^\/api\/drafts\/([a-f0-9]{32})\/discard$/.exec(pathname);
        if (discardMatch && req.method === 'POST') {
          if (!drafts) { json(res, 404, {error: 'Drafts are disabled.'}); return; }
          checkSubmitKey(req, url);
          await readBody(req, maxBody);
          json(res, 200, store.discardDraft(discardMatch[1]));
          return;
        }
        if (pathname === '/api/projects' && req.method === 'GET') {
          checkSubmitKey(req, url);
          const items = store.listProjects().map((p) => ({
            id: p.id,
            name: p.name,
            description: p.description,
            screens: store.distinctScreens(p.id)
          }));
          json(res, 200, {items});
          return;
        }
        if (pathname === '/api/feedback' && req.method === 'POST') {
          checkSubmitKey(req, url);
          const body = await readBody(req, maxBody);
          const result = store.submitFeedback(body);
          waitBus.emit('submit', result.meta);
          json(res, 201, {id: result.id, status: result.status, summary: result.summary});
          return;
        }
        if (pathname.startsWith('/api/admin/')) {
          checkAdmin(req);
          if (pathname === '/api/admin/projects' && req.method === 'GET') {
            const items = store.loadProjects().map((p) => ({
              ...p,
              counts: store.projectCounts(p.id)
            }));
            json(res, 200, {items});
            return;
          }
          if (pathname === '/api/admin/projects' && req.method === 'POST') {
            const body = await readBody(req, maxBody);
            const project = store.createProject(body);
            json(res, 201, project);
            return;
          }
          const projectPatch = /^\/api\/admin\/projects\/([a-z0-9][a-z0-9-]{1,48})$/.exec(pathname);
          if (projectPatch && req.method === 'POST') {
            const body = await readBody(req, maxBody);
            const project = store.updateProject(projectPatch[1], body);
            json(res, 200, project);
            return;
          }
          if (pathname === '/api/admin/feedback' && req.method === 'GET') {
            const status = url.searchParams.get('status') || undefined;
            const projectParam = url.searchParams.get('project');
            const project = projectParam === null ? undefined : projectParam;
            const screenParam = url.searchParams.get('screen');
            const screen = screenParam === null ? undefined : screenParam;
            json(res, 200, {items: store.listFeedback({status, project, screen})});
            return;
          }
          if (pathname === '/api/admin/drafts' && req.method === 'GET') {
            json(res, 200, {items: store.listDrafts()});
            return;
          }
          const draftDetail = /^\/api\/admin\/drafts\/([a-f0-9]{32})$/.exec(pathname);
          if (draftDetail && req.method === 'GET') {
            json(res, 200, store.getDraft(draftDetail[1]));
            return;
          }
          const annotatedMatch = /^\/api\/admin\/feedback\/(\d{8}-\d{6}-[a-f0-9]{6})\/annotated\/(\d+)$/.exec(pathname);
          if (annotatedMatch && req.method === 'GET') {
            const buffer = store.readAnnotatedPng(annotatedMatch[1], annotatedMatch[2]);
            res.writeHead(200, {
              'Content-Type': 'image/png',
              'Cache-Control': 'no-store',
              'X-Content-Type-Options': 'nosniff',
              'Content-Length': buffer.length
            });
            res.end(buffer);
            return;
          }
          const assignMatch = /^\/api\/admin\/feedback\/(\d{8}-\d{6}-[a-f0-9]{6})\/assign$/.exec(pathname);
          if (assignMatch && req.method === 'POST') {
            const body = await readBody(req, maxBody);
            const meta = store.assignFeedback(assignMatch[1], body);
            json(res, 200, {meta});
            return;
          }
          const statusMatch = /^\/api\/admin\/feedback\/(\d{8}-\d{6}-[a-f0-9]{6})\/status$/.exec(pathname);
          if (statusMatch && req.method === 'POST') {
            const body = await readBody(req, maxBody);
            const meta = store.updateStatus(statusMatch[1], body);
            json(res, 200, {meta});
            return;
          }
          const detailMatch = /^\/api\/admin\/feedback\/(\d{8}-\d{6}-[a-f0-9]{6})$/.exec(pathname);
          if (detailMatch && req.method === 'GET') {
            const id = detailMatch[1];
            const meta = store.loadMeta(id);
            const feedback = store.readJson(path.join(store.feedbackPath(id), 'feedback.json'));
            json(res, 200, {meta, feedback});
            return;
          }
          json(res, 404, {error: 'Not found.'});
          return;
        }
        json(res, 404, {error: 'Not found.'});
        return;
      }
      const pagePath = pathname === '/inbox' ? inboxHtmlPath : pathname === '/guide' ? GUIDE_HTML : pathname === '/download' ? DOWNLOAD_HTML : null;
      if (pagePath) {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405, {Allow: 'GET, HEAD'});
          res.end();
          return;
        }
        if (!fs.existsSync(pagePath)) {
          res.writeHead(503, {'Content-Type': 'text/plain; charset=utf-8'});
          res.end(req.method === 'HEAD' ? undefined : 'page not built');
          return;
        }
        const body = fs.readFileSync(pagePath, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Security-Policy': INBOX_CSP,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer'
        });
        res.end(req.method === 'HEAD' ? undefined : body);
        return;
      }
      if ((pathname === '/' || pathname === '/EditHere.team.html') && (req.method === 'GET' || req.method === 'HEAD')) {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer'
        });
        res.end(req.method === 'HEAD' ? undefined : teamHtml);
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405);
        res.end();
        return;
      }
      res.writeHead(404);
      res.end();
    } catch (error) {
      if (!res.headersSent) json(res, error.status || 500, {error: error.message});
      else try { res.end(); } catch { /* closed */ }
    }
  });

  server.requestTimeout = 65_000;
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.off('error', reject);
      resolve();
    });
  });
  return {server, port: server.address().port, store, waitBus};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const hostArg = process.argv.indexOf('--host');
  const portArg = process.argv.indexOf('--port');
  const host = hostArg >= 0 ? process.argv[hostArg + 1] : process.env.TEAM_HOST || '127.0.0.1';
  const port = portArg >= 0 ? Number(process.argv[portArg + 1]) : Number(process.env.TEAM_PORT) || DEFAULT_PORT;
  startServer({host, port}).then(({port: listening}) => {
    console.log(`EditHere team hub listening on http://${host}:${listening}`);
  }).catch((error) => {
    console.error('EditHere team hub:', error.message);
    process.exitCode = 1;
  });
}