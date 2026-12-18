import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const FEEDBACK_ID_RE = /^\d{8}-\d{6}-[a-f0-9]{6}$/;
export const CLIENT_ID_RE = /^[a-f0-9]{32}$/;

function nowIso() {
  return new Date().toISOString();
}

function generateId() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}`;
  const time = `${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
  return `${date}-${time}-${crypto.randomBytes(3).toString('hex')}`;
}

function atomicWrite(file, data) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const tmp = file + '.' + crypto.randomBytes(6).toString('hex') + '.tmp';
  try {
    fs.writeFileSync(tmp, data);
    fs.renameSync(tmp, file);
  } finally {
    try { fs.unlinkSync(tmp); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}

function trimField(value, max, {required = false, name = 'field'} = {}) {
  if (value === undefined || value === null) {
    if (required) throw Object.assign(new Error(`${name} is required.`), {status: 400});
    return '';
  }
  if (typeof value !== 'string') throw Object.assign(new Error(`Invalid ${name}.`), {status: 400});
  const trimmed = value.trim();
  if (required && !trimmed) throw Object.assign(new Error(`${name} is required.`), {status: 400});
  if (trimmed.length > max) throw Object.assign(new Error(`${name} is too long.` ), {status: 400});
  return trimmed;
}

export function countAnnotations(feedback) {
  let count = 0;
  function walk(value) {
    if (value === null || value === undefined) return;
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    if (typeof value !== 'object') return;
    if (Array.isArray(value.annotations)) {
      for (const entry of value.annotations) {
        if (entry && typeof entry === 'object' && typeof entry.number === 'number' && typeof entry.text === 'string') {
          count += 1;
        }
      }
    }
    if (Array.isArray(value.groupNotes)) {
      for (const entry of value.groupNotes) {
        if (entry && typeof entry === 'object' && typeof entry.text === 'string' && entry.text.trim()) {
          count += 1;
        }
      }
    }
    for (const key of Object.keys(value)) {
      if (key === 'annotations' || key === 'groupNotes') continue;
      walk(value[key]);
    }
  }
  walk(feedback);
  return count;
}

function pageCount(feedback) {
  if (feedback && typeof feedback === 'object' && Array.isArray(feedback.pages) && feedback.pages.length) {
    return feedback.pages.length;
  }
  return 1;
}

function decodePngDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string' || !/^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.test(dataUrl)) {
    throw Object.assign(new Error('Each annotated image must be a PNG data URL.'), {status: 400});
  }
  const base64 = dataUrl.slice('data:image/png;base64,'.length);
  if (base64.length % 4 !== 0) throw Object.assign(new Error('Invalid PNG base64.'), {status: 400});
  const buffer = Buffer.from(base64, 'base64');
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return buffer;
  throw Object.assign(new Error('Annotated image is not a valid PNG.'), {status: 400});
}

const STATUSES = new Set(['new', 'accepted', 'rejected', 'sent', 'done']);

export class TeamStore {
  constructor(dataDir) {
    this.dataDir = path.resolve(dataDir);
    this.feedbackDir = path.join(this.dataDir, 'feedback');
    this.draftsDir = path.join(this.dataDir, 'drafts');
    fs.mkdirSync(this.feedbackDir, {recursive: true});
    fs.mkdirSync(this.draftsDir, {recursive: true});
  }

  feedbackPath(id) {
    if (!FEEDBACK_ID_RE.test(id)) throw Object.assign(new Error('Feedback not found.'), {status: 404});
    return path.join(this.feedbackDir, id);
  }

  draftPath(clientId) {
    if (!CLIENT_ID_RE.test(clientId)) throw Object.assign(new Error('Draft not found.'), {status: 404});
    return path.join(this.draftsDir, clientId + '.json');
  }

  readJson(file) {
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (error) {
      if (error.code === 'ENOENT') throw Object.assign(new Error('Not found.'), {status: 404});
      throw error;
    }
  }

  loadMeta(id) {
    const dir = this.feedbackPath(id);
    const meta = this.readJson(path.join(dir, 'meta.json'));
    if (meta.id !== id) throw Object.assign(new Error('Invalid feedback record.'), {status: 500});
    return meta;
  }

  listFeedback({status} = {}) {
    let names;
    try { names = fs.readdirSync(this.feedbackDir); } catch { return []; }
    const items = [];
    for (const name of names) {
      if (!FEEDBACK_ID_RE.test(name)) continue;
      try {
        const meta = this.readJson(path.join(this.feedbackDir, name, 'meta.json'));
        if (status && meta.status !== status) continue;
        items.push(meta);
      } catch { /* skip corrupt */ }
    }
    items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
    return items;
  }

  submitFeedback(body) {
    const author = trimField(body.author, 80, {required: true, name: 'author'});
    const title = trimField(body.title, 200, {name: 'title'});
    const pageUrl = trimField(body.pageUrl, 2000, {name: 'pageUrl'});
    const clientId = body.clientId === undefined || body.clientId === null || body.clientId === ''
      ? undefined
      : (() => {
        if (typeof body.clientId !== 'string' || !CLIENT_ID_RE.test(body.clientId)) {
          throw Object.assign(new Error('Invalid clientId.'), {status: 400});
        }
        return body.clientId;
      })();
    if (!body.feedback || typeof body.feedback !== 'object' || Array.isArray(body.feedback)) {
      throw Object.assign(new Error('feedback must be an object.'), {status: 400});
    }
    if (!Array.isArray(body.annotated)) {
      throw Object.assign(new Error('annotated must be an array.'), {status: 400});
    }
    const annotatedFiles = [];
    const pngs = [];
    for (let i = 0; i < body.annotated.length; i++) {
      const item = body.annotated[i];
      if (!item || typeof item !== 'object' || typeof item.dataUrl !== 'string') {
        throw Object.assign(new Error('Invalid annotated entry.'), {status: 400});
      }
      const buffer = decodePngDataUrl(item.dataUrl);
      const name = `annotated-${i + 1}.png`;
      annotatedFiles.push(name);
      pngs.push({name, buffer});
    }
    const id = generateId();
    const createdAt = nowIso();
    const summary = {pages: pageCount(body.feedback), annotations: countAnnotations(body.feedback)};
    const meta = {
      id,
      status: 'new',
      author,
      title,
      pageUrl,
      createdAt,
      updatedAt: createdAt,
      adminNote: '',
      summary,
      annotated: annotatedFiles,
      history: [{at: createdAt, status: 'new'}]
    };
    const dir = path.join(this.feedbackDir, id);
    fs.mkdirSync(dir, {recursive: true});
    atomicWrite(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2));
    atomicWrite(path.join(dir, 'feedback.json'), JSON.stringify(body.feedback, null, 2));
    for (const png of pngs) atomicWrite(path.join(dir, png.name), png.buffer);
    if (clientId) {
      try { fs.unlinkSync(this.draftPath(clientId)); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    return {id, status: 'new', summary, meta};
  }

  updateStatus(id, {status, adminNote}) {
    if (!STATUSES.has(status)) throw Object.assign(new Error('Invalid status.'), {status: 400});
    const dir = this.feedbackPath(id);
    const metaPath = path.join(dir, 'meta.json');
    const meta = this.readJson(metaPath);
    const at = nowIso();
    if (adminNote !== undefined) {
      meta.adminNote = trimField(adminNote, 4000, {name: 'adminNote'});
    }
    meta.status = status;
    meta.updatedAt = at;
    meta.history.push({at, status});
    atomicWrite(metaPath, JSON.stringify(meta, null, 2));
    return meta;
  }

  readAnnotatedPng(id, index) {
    const dir = this.feedbackPath(id);
    const meta = this.loadMeta(id);
    const n = Number(index);
    if (!Number.isInteger(n) || n < 1 || n > meta.annotated.length) {
      throw Object.assign(new Error('Annotated image not found.'), {status: 404});
    }
    const file = path.join(dir, meta.annotated[n - 1]);
    try {
      return fs.readFileSync(file);
    } catch (error) {
      if (error.code === 'ENOENT') throw Object.assign(new Error('Annotated image not found.'), {status: 404});
      throw error;
    }
  }

  saveDraft(body) {
    if (typeof body.clientId !== 'string' || !CLIENT_ID_RE.test(body.clientId)) {
      throw Object.assign(new Error('Invalid clientId.'), {status: 400});
    }
    const author = trimField(body.author, 80, {required: true, name: 'author'});
    const title = trimField(body.title, 200, {name: 'title'});
    const pageUrl = trimField(body.pageUrl, 2000, {name: 'pageUrl'});
    if (typeof body.revision !== 'number' || !Number.isFinite(body.revision)) {
      throw Object.assign(new Error('Invalid revision.'), {status: 400});
    }
    if (!body.project || typeof body.project !== 'object') {
      throw Object.assign(new Error('project is required.'), {status: 400});
    }
    const updatedAt = nowIso();
    const record = {clientId: body.clientId, author, title, pageUrl, updatedAt, revision: body.revision, project: body.project};
    atomicWrite(this.draftPath(body.clientId), JSON.stringify(record));
    return {ok: true, updatedAt};
  }

  discardDraft(clientId) {
    try { fs.unlinkSync(this.draftPath(clientId)); } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    return {ok: true};
  }

  listDrafts() {
    let files;
    try { files = fs.readdirSync(this.draftsDir); } catch { return []; }
    const items = [];
    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      const clientId = file.slice(0, -5);
      if (!CLIENT_ID_RE.test(clientId)) continue;
      try {
        const draft = this.readJson(path.join(this.draftsDir, file));
        items.push({
          clientId: draft.clientId || clientId,
          author: draft.author || '',
          title: draft.title || '',
          pageUrl: draft.pageUrl || '',
          updatedAt: draft.updatedAt || ''
        });
      } catch { /* skip */ }
    }
    items.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0));
    return items;
  }

  getDraft(clientId) {
    return this.readJson(this.draftPath(clientId));
  }
}