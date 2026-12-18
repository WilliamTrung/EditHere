import path from 'node:path';
import {buildHandoffNotes} from './handoff.mjs';

const PROTOCOL_VERSIONS = new Set(['2025-06-18', '2025-03-26', '2024-11-05']);
const STATUSES = new Set(['new', 'accepted', 'rejected', 'sent', 'done']);
const MAX_ORIGINAL_IMAGE_BYTES = 8 * 1024 * 1024;

const INSTRUCTIONS =
  'EditHere team hub stores UI screenshot feedback from teammates. Read `.edithere-team.json` in the repo root for the project id; use get_screen_feedback to take a screen\'s records as one task. Typical flow: call wait_for_feedback with your last cursor to watch for new items; for each id use get_feedback to read notes and images; implement the requested changes in code; then set_feedback_status to done (or rejected) with an optional note. Use list_feedback to browse; list_projects for hub projects; list_drafts for work-in-progress teammate sessions.';

const TOOLS = [
  {
    name: 'list_feedback',
    description: 'List feedback submissions (newest first). Optional status filter and limit.',
    inputSchema: {
      type: 'object',
      properties: {
        status: {type: 'string', enum: ['new', 'accepted', 'rejected', 'sent', 'done']},
        project: {type: 'string'},
        screen: {type: 'string'},
        limit: {type: 'integer', minimum: 1, maximum: 100}
      },
      additionalProperties: false
    }
  },
  {
    name: 'list_projects',
    description: 'List team projects with screen suggestions and per-status counts.',
    inputSchema: {type: 'object', additionalProperties: false}
  },
  {
    name: 'get_screen_feedback',
    description: 'Load feedback for a project, grouped by screen (markdown summary, JSON payload, annotated preview images).',
    inputSchema: {
      type: 'object',
      properties: {
        project: {type: 'string'},
        screen: {type: 'string'},
        status: {type: 'string', enum: ['new', 'accepted', 'rejected', 'sent', 'done']},
        includeImages: {type: 'boolean'},
        limit: {type: 'integer', minimum: 1, maximum: 50}
      },
      required: ['project'],
      additionalProperties: false
    }
  },
  {
    name: 'get_feedback',
    description: 'Load one feedback item: summary text, JSON with image placeholders, and image content.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {type: 'string'},
        includeImages: {type: 'boolean'}
      },
      required: ['id'],
      additionalProperties: false
    }
  },
  {
    name: 'wait_for_feedback',
    description: 'Return new feedback since a cursor, or wait until one arrives or timeout.',
    inputSchema: {
      type: 'object',
      properties: {
        since: {type: 'string'},
        status: {type: 'string', enum: ['new', 'accepted', 'rejected', 'sent', 'done']},
        project: {type: 'string'},
        timeoutSeconds: {type: 'integer', minimum: 1, maximum: 55}
      },
      additionalProperties: false
    }
  },
  {
    name: 'set_feedback_status',
    description: 'Update feedback status and optional admin note.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {type: 'string'},
        ids: {type: 'array', items: {type: 'string'}, minItems: 1, maxItems: 50},
        status: {type: 'string', enum: ['new', 'accepted', 'rejected', 'sent', 'done']},
        note: {type: 'string', maxLength: 4000}
      },
      required: ['status'],
      additionalProperties: false
    }
  },
  {
    name: 'list_drafts',
    description: 'List teammate draft autosaves on the hub.',
    inputSchema: {type: 'object', additionalProperties: false}
  }
];

function metaBrief(meta) {
  return {
    id: meta.id,
    status: meta.status,
    author: meta.author,
    title: meta.title,
    pageUrl: meta.pageUrl,
    project: meta.project ?? null,
    screen: meta.screen ?? '',
    createdAt: meta.createdAt,
    summary: meta.summary
  };
}

function notesForRecord(feedback) {
  const lines = [];
  function walk(value, out) {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value.annotations)) {
      for (const entry of value.annotations) {
        if (entry && typeof entry.text === 'string' && entry.text.trim()) {
          const num = entry.number != null ? entry.number : '?';
          out.push(`${num}. ${entry.text.trim()}`);
        }
      }
    }
    if (Array.isArray(value.objects)) value.objects.forEach((o) => walk(o, out));
    if (Array.isArray(value.children)) value.children.forEach((c) => walk(c, out));
  }
  if (feedback && Array.isArray(feedback.pages)) {
    for (const page of feedback.pages) {
      const pageNotes = [];
      walk(page.feedback, pageNotes);
      if (pageNotes.length) {
        lines.push(`#### ${page?.name?.trim() || 'Page'}`);
        lines.push(...pageNotes);
      }
    }
    if (Array.isArray(feedback.groupNotes)) {
      for (const note of feedback.groupNotes) {
        if (note && typeof note.text === 'string' && note.text.trim()) {
          const num = note.number != null ? note.number : '?';
          lines.push(`${num}. ${note.text.trim()}`);
        }
      }
    }
    return lines;
  }
  walk(feedback, lines);
  return lines;
}

function screenLabel(screen) {
  return screen && screen.trim() ? screen.trim() : 'No screen';
}

function buildScreenMarkdown(items, feedbackById) {
  const byScreen = new Map();
  for (const meta of items) {
    const key = meta.screen || '';
    if (!byScreen.has(key)) byScreen.set(key, []);
    byScreen.get(key).push(meta);
  }
  const lines = [];
  for (const [screen, metas] of byScreen) {
    lines.push(`## ${screenLabel(screen)}`);
    for (const meta of metas) {
      lines.push(`### ${meta.id} · ${meta.author} · ${meta.createdAt}`);
      const feedback = feedbackById.get(meta.id);
      const noteLines = notesForRecord(feedback);
      lines.push(...noteLines);
      lines.push('');
    }
  }
  return lines.join('\n').trim();
}

function mimeFromDataUrl(dataUrl) {
  const match = /^data:image\/([a-z]+);base64,/i.exec(dataUrl);
  if (!match) return 'image/png';
  const mime = match[1].toLowerCase();
  if (mime === 'jpg') return 'image/jpeg';
  return `image/${mime}`;
}

function base64FromDataUrl(dataUrl) {
  const i = dataUrl.indexOf(',');
  return i >= 0 ? dataUrl.slice(i + 1) : '';
}

function collectEmbeddedImages(feedback) {
  const images = [];
  let totalBytes = 0;
  let pageIndex = 0;
  function walk(value) {
    if (value === null || value === undefined) return value;
    if (Array.isArray(value)) return value.map(walk);
    if (typeof value !== 'object') return value;
    if (value.mode === 'embedded' && typeof value.dataUrl === 'string') {
      pageIndex += 1;
      const label = `<image page-${pageIndex}>`;
      const b64 = base64FromDataUrl(value.dataUrl);
      totalBytes += Buffer.byteLength(b64, 'utf8');
      if (totalBytes <= MAX_ORIGINAL_IMAGE_BYTES) {
        images.push({label, data: b64, mimeType: mimeFromDataUrl(value.dataUrl)});
      }
      return {...value, dataUrl: label};
    }
    const result = {};
    for (const key of Object.keys(value)) result[key] = walk(value[key]);
    return result;
  }
  const stripped = walk(structuredClone(feedback));
  const includeOriginals = totalBytes <= MAX_ORIGINAL_IMAGE_BYTES;
  return {stripped, images: includeOriginals ? images : [], originalsSkipped: !includeOriginals && pageIndex > 0};
}

function rpcResult(content) {
  return {content: Array.isArray(content) ? content : [{type: 'text', text: content}]};
}

function rpcError(message) {
  return {isError: true, content: [{type: 'text', text: message}]};
}

function parseIso(value, name) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    throw Object.assign(new Error(`Invalid ${name}.`), {code: -32602});
  }
  return value;
}

export function createMcpHandler({store, waitBus}) {
  async function callTool(name, args) {
    args = args && typeof args === 'object' && !Array.isArray(args) ? args : {};
    if (name === 'list_feedback') {
      if (args.status !== undefined && !STATUSES.has(args.status)) throw Object.assign(new Error('Invalid status.'), {code: -32602});
      if (args.limit !== undefined && (!Number.isInteger(args.limit) || args.limit < 1 || args.limit > 100)) {
        throw Object.assign(new Error('Invalid limit.'), {code: -32602});
      }
      const limit = args.limit ?? 20;
      let items = store.listFeedback({
        status: args.status,
        project: args.project,
        screen: args.screen
      });
      items = items.map(metaBrief).slice(0, limit);
      return rpcResult(JSON.stringify(items, null, 2));
    }
    if (name === 'list_projects') {
      if (Object.keys(args).length) throw Object.assign(new Error('Unexpected arguments.'), {code: -32602});
      const items = store.listProjects().map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        screens: store.distinctScreens(p.id),
        counts: store.projectCounts(p.id)
      }));
      return rpcResult(JSON.stringify(items, null, 2));
    }
    if (name === 'get_screen_feedback') {
      if (typeof args.project !== 'string' || !args.project.trim()) {
        throw Object.assign(new Error('project is required.'), {code: -32602});
      }
      const project = args.project.trim();
      if (!store.getProject(project) || store.getProject(project).archived) {
        throw Object.assign(new Error('Unknown project.'), {status: 400});
      }
      const status = args.status ?? 'new';
      if (!STATUSES.has(status)) throw Object.assign(new Error('Invalid status.'), {code: -32602});
      let limit = args.limit ?? 20;
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
        throw Object.assign(new Error('Invalid limit.'), {code: -32602});
      }
      const includeImages = args.includeImages !== false;
      const filter = {status, project};
      if (args.screen !== undefined) filter.screen = args.screen;
      let items = store.listFeedback(filter).slice(0, limit);
      const feedbackById = new Map();
      const jsonItems = [];
      const strippedById = new Map();
      const allOriginalImages = [];
      let totalOriginalBytes = 0;
      for (const meta of items) {
        const feedback = store.readJson(path.join(store.feedbackPath(meta.id), 'feedback.json'));
        feedbackById.set(meta.id, feedback);
        const {stripped, images} = collectEmbeddedImages(feedback);
        strippedById.set(meta.id, stripped);
        for (const img of images) {
          totalOriginalBytes += Buffer.byteLength(img.data, 'utf8');
          allOriginalImages.push(img);
        }
      }
      const includeOriginals = totalOriginalBytes <= MAX_ORIGINAL_IMAGE_BYTES;
      for (const meta of items) {
        jsonItems.push({
          id: meta.id,
          author: meta.author,
          screen: meta.screen || '',
          feedback: strippedById.get(meta.id)
        });
      }
      const content = [
        {type: 'text', text: buildScreenMarkdown(items, feedbackById)},
        {type: 'text', text: JSON.stringify(jsonItems, null, 2)}
      ];
      if (!includeOriginals && allOriginalImages.length) {
        content.push({type: 'text', text: 'Original page images skipped (total embedded base64 exceeds 8 MiB).'});
      }
      if (includeImages) {
        for (const meta of items) {
          for (let n = 1; n <= (meta.annotated?.length || 0); n++) {
            content.push({type: 'text', text: `record ${meta.id} · ${meta.author} · annotated preview`});
            const buffer = store.readAnnotatedPng(meta.id, n);
            content.push({type: 'image', data: buffer.toString('base64'), mimeType: 'image/png'});
          }
        }
        if (includeOriginals) {
          for (const img of allOriginalImages) {
            content.push({type: 'image', data: img.data, mimeType: img.mimeType});
          }
        }
      }
      return {content};
    }
    if (name === 'get_feedback') {
      if (typeof args.id !== 'string' || !args.id.trim()) throw Object.assign(new Error('id is required.'), {code: -32602});
      const includeImages = args.includeImages !== false;
      const meta = store.loadMeta(args.id);
      const feedback = store.readJson(path.join(store.feedbackPath(args.id), 'feedback.json'));
      const content = [{type: 'text', text: buildHandoffNotes(meta, feedback)}];
      const {stripped, images, originalsSkipped} = collectEmbeddedImages(feedback);
      content.push({type: 'text', text: JSON.stringify(stripped, null, 2)});
      if (originalsSkipped) {
        content.push({type: 'text', text: 'Original page images skipped (total embedded base64 exceeds 8 MiB).'});
      }
      if (includeImages) {
        for (let n = 1; n <= (meta.annotated?.length || 0); n++) {
          const buffer = store.readAnnotatedPng(args.id, n);
          content.push({type: 'image', data: buffer.toString('base64'), mimeType: 'image/png'});
        }
        for (const img of images) {
          content.push({type: 'image', data: img.data, mimeType: img.mimeType});
        }
      }
      return {content};
    }
    if (name === 'wait_for_feedback') {
      const since = parseIso(args.since, 'since') ?? new Date().toISOString();
      const status = args.status ?? 'new';
      if (!STATUSES.has(status)) throw Object.assign(new Error('Invalid status.'), {code: -32602});
      let timeoutSeconds = args.timeoutSeconds ?? 50;
      if (!Number.isInteger(timeoutSeconds) || timeoutSeconds < 1 || timeoutSeconds > 55) {
        throw Object.assign(new Error('Invalid timeoutSeconds.'), {code: -32602});
      }
      const projectFilter = typeof args.project === 'string' && args.project.trim() ? args.project.trim() : undefined;
      const matching = () => store.listFeedback({status, project: projectFilter})
        .filter((m) => m.createdAt > since);
      let items = matching();
      if (!items.length) {
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, timeoutSeconds * 1000);
          const onSubmit = (meta) => {
            if (projectFilter && meta?.project !== projectFilter) return;
            if (matching().length) {
              clearTimeout(timer);
              waitBus.off('submit', onSubmit);
              resolve();
            }
          };
          waitBus.on('submit', onSubmit);
        });
        items = matching();
      }
      items = items.map(metaBrief);
      const cursor = items.length
        ? items.reduce((a, b) => (a.createdAt > b.createdAt ? a : b)).createdAt
        : since;
      return rpcResult(JSON.stringify({items, cursor}, null, 2));
    }
    if (name === 'set_feedback_status') {
      if (!STATUSES.has(args.status)) throw Object.assign(new Error('Invalid status.'), {code: -32602});
      if (args.note !== undefined && (typeof args.note !== 'string' || args.note.length > 4000)) {
        throw Object.assign(new Error('Invalid note.'), {code: -32602});
      }
      let ids;
      if (Array.isArray(args.ids)) {
        if (args.ids.length < 1 || args.ids.length > 50) throw Object.assign(new Error('Invalid ids.'), {code: -32602});
        ids = args.ids;
      } else if (typeof args.id === 'string' && args.id.trim()) {
        ids = [args.id.trim()];
      } else {
        throw Object.assign(new Error('id or ids is required.'), {code: -32602});
      }
      const updated = [];
      for (const id of ids) {
        if (typeof id !== 'string' || !id.trim()) throw Object.assign(new Error('Invalid id.'), {code: -32602});
        const meta = store.updateStatus(id.trim(), {
          status: args.status,
          ...(args.note !== undefined ? {adminNote: args.note} : {})
        });
        updated.push(metaBrief(meta));
      }
      return rpcResult(JSON.stringify(updated.length === 1 ? updated[0] : updated, null, 2));
    }
    if (name === 'list_drafts') {
      if (Object.keys(args).length) throw Object.assign(new Error('Unexpected arguments.'), {code: -32602});
      const items = store.listDrafts().map((d) => ({
        clientId: d.clientId,
        author: d.author,
        title: d.title,
        updatedAt: d.updatedAt
      }));
      return rpcResult(JSON.stringify(items, null, 2));
    }
    throw Object.assign(new Error(`Unknown tool: ${name}`), {tool: true});
  }

  return async function handleMcpRpc(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw Object.assign(new Error('Invalid JSON-RPC request.'), {code: -32600});
    }
    const {jsonrpc, method, params, id} = body;
    if (jsonrpc !== '2.0' || typeof method !== 'string') {
      throw Object.assign(new Error('Invalid JSON-RPC request.'), {code: -32600});
    }
    if (id === undefined || id === null) {
      return {notification: true};
    }
    const respond = (result) => ({jsonrpc: '2.0', id, result});
    const respondError = (code, message) => ({jsonrpc: '2.0', id, error: {code, message}});

    try {
      if (method === 'initialize') {
        const clientVersion = params?.protocolVersion;
        const protocolVersion = PROTOCOL_VERSIONS.has(clientVersion) ? clientVersion : '2025-06-18';
        return respond({
          protocolVersion,
          capabilities: {tools: {listChanged: false}},
          serverInfo: {name: 'edithere-team', version: '1.0.0'},
          instructions: INSTRUCTIONS
        });
      }
      if (method === 'ping') return respond({});
      if (method === 'tools/list') return respond({tools: TOOLS});
      if (method === 'tools/call') {
        const toolName = params?.name;
        const toolArgs = params?.arguments;
        if (typeof toolName !== 'string') return respondError(-32602, 'Invalid params: tool name required.');
        try {
          const result = await callTool(toolName, toolArgs);
          return respond(result);
        } catch (error) {
          if (error.code === -32602) return respondError(-32602, error.message);
          if (error.status) return respond(await Promise.resolve(rpcError(error.message)));
          if (error.tool) return respond(rpcError(error.message));
          return respond(rpcError(error.message || 'Tool failed.'));
        }
      }
      return respondError(-32601, `Method not found: ${method}`);
    } catch (error) {
      if (error.code === -32600) return respondError(-32600, error.message);
      return respondError(-32603, error.message || 'Internal error');
    }
  };
}

export function createMcpHttpHandler({adminToken, bearerEqual, readBody, json, store, waitBus, maxBody}) {
  const handleRpc = createMcpHandler({store, waitBus});

  return async function handleMcp(req, res, actualPort) {
    if (req.method === 'GET' || req.method === 'DELETE') {
      res.writeHead(405, {Allow: 'POST'});
      res.end();
      return;
    }
    if (req.method !== 'POST') {
      res.writeHead(405);
      res.end();
      return;
    }
    if (!bearerEqual(req.headers.authorization, adminToken)) {
      json(res, 401, {error: 'unauthorized'});
      return;
    }
    const origin = req.headers.origin;
    if (origin !== undefined && origin !== null && origin !== '') {
      // Behind a TLS-terminating proxy (Cloudflare) browsers send https://<host>.
      const host = req.headers.host || `127.0.0.1:${actualPort}`;
      if (origin !== `http://${host}` && origin !== `https://${host}`) {
        res.writeHead(403, {'Content-Type': 'application/json; charset=utf-8'});
        res.end(JSON.stringify({error: 'forbidden origin'}));
        return;
      }
    }
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
      json(res, 415, {error: 'application/json is required.'});
      return;
    }
    let body;
    try {
      body = await readBody(req, maxBody);
    } catch (error) {
      json(res, error.status || 400, {error: error.message});
      return;
    }
    let outcome;
    try {
      outcome = await handleRpc(body);
    } catch (error) {
      json(res, 500, {error: error.message});
      return;
    }
    if (outcome?.notification) {
      res.writeHead(202);
      res.end();
      return;
    }
    json(res, 200, outcome);
  };
}