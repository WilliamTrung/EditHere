import path from 'node:path';
import {buildHandoffNotes} from './handoff.mjs';

const PROTOCOL_VERSIONS = new Set(['2025-06-18', '2025-03-26', '2024-11-05']);
const STATUSES = new Set(['new', 'accepted', 'rejected', 'sent', 'done']);
const MAX_ORIGINAL_IMAGE_BYTES = 8 * 1024 * 1024;

const INSTRUCTIONS =
  'EditHere team hub stores UI screenshot feedback from teammates. Typical flow: call wait_for_feedback with your last cursor to watch for new items; for each id use get_feedback to read notes and images; implement the requested changes in code; then set_feedback_status to done (or rejected) with an optional note. Use list_feedback to browse; list_drafts for work-in-progress teammate sessions.';

const TOOLS = [
  {
    name: 'list_feedback',
    description: 'List feedback submissions (newest first). Optional status filter and limit.',
    inputSchema: {
      type: 'object',
      properties: {
        status: {type: 'string', enum: ['new', 'accepted', 'rejected', 'sent', 'done']},
        limit: {type: 'integer', minimum: 1, maximum: 100}
      },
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
        status: {type: 'string', enum: ['new', 'accepted', 'rejected', 'sent', 'done']},
        note: {type: 'string', maxLength: 4000}
      },
      required: ['id', 'status'],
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
    createdAt: meta.createdAt,
    summary: meta.summary
  };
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
      let items = store.listFeedback({status: args.status});
      items = items.map(metaBrief).slice(0, limit);
      return rpcResult(JSON.stringify(items, null, 2));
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
      const matching = () => store.listFeedback({status}).filter((m) => m.createdAt > since);
      let items = matching();
      if (!items.length) {
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, timeoutSeconds * 1000);
          const onSubmit = () => {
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
      if (typeof args.id !== 'string' || !args.id.trim()) throw Object.assign(new Error('id is required.'), {code: -32602});
      if (!STATUSES.has(args.status)) throw Object.assign(new Error('Invalid status.'), {code: -32602});
      if (args.note !== undefined && (typeof args.note !== 'string' || args.note.length > 4000)) {
        throw Object.assign(new Error('Invalid note.'), {code: -32602});
      }
      const meta = store.updateStatus(args.id, {
        status: args.status,
        ...(args.note !== undefined ? {adminNote: args.note} : {})
      });
      return rpcResult(JSON.stringify(metaBrief(meta), null, 2));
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