import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const FEEDBACK_ID_RE = /^\d{8}-\d{6}-[a-f0-9]{6}$/;
export const CLIENT_ID_RE = /^[a-f0-9]{32}$/;
export const PROJECT_ID_RE = /^[a-z0-9][a-z0-9-]{1,48}$/;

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

export function normalizeScreen(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw Object.assign(new Error('Invalid screen.'), {status: 400});
  const collapsed = value.trim().replace(/\s+/g, ' ');
  if (collapsed.length > 120) throw Object.assign(new Error('screen is too long.'), {status: 400});
  return collapsed;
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

function normalizeMeta(meta) {
  if (meta.project === undefined) meta.project = null;
  if (meta.screen === undefined) meta.screen = '';
  return meta;
}

export class TeamStore {
  constructor(dataDir) {
    this.dataDir = path.resolve(dataDir);
    this.feedbackDir = path.join(this.dataDir, 'feedback');
    this.draftsDir = path.join(this.dataDir, 'drafts');
    this.projectsFile = path.join(this.dataDir, 'projects.json');
    fs.mkdirSync(this.feedbackDir, {recursive: true});
    fs.mkdirSync(this.draftsDir, {recursive: true});
  }

  loadProjects() {
    try {
      const raw = this.readJson(this.projectsFile);
      if (!Array.isArray(raw)) return [];
      return raw;
    } catch (error) {
      if (error.status === 404) return [];
      throw error;
    }
  }

  saveProjects(projects) {
    atomicWrite(this.projectsFile, JSON.stringify(projects, null, 2));
  }

  listProjects({includeArchived = false} = {}) {
    return this.loadProjects().filter((p) => includeArchived || !p.archived);
  }

  activeProjectIds() {
    return new Set(this.listProjects().map((p) => p.id));
  }

  hasActiveProjects() {
    return this.listProjects().length > 0;
  }

  getProject(id) {
    return this.loadProjects().find((p) => p.id === id);
  }

  createProject({id, name, description = ''}) {
    if (!PROJECT_ID_RE.test(id)) throw Object.assign(new Error('Invalid project id.'), {status: 400});
    const projects = this.loadProjects();
    if (projects.some((p) => p.id === id)) {
      throw Object.assign(new Error('Project id already exists.'), {status: 409});
    }
    const now = nowIso();
    const project = {
      id,
      name: trimField(name, 80, {required: true, name: 'name'}),
      description: trimField(description, 500, {name: 'description'}),
      archived: false,
      createdAt: now,
      updatedAt: now
    };
    projects.push(project);
    this.saveProjects(projects);
    return project;
  }

  updateProject(id, {name, description, archived}) {
    if (!PROJECT_ID_RE.test(id)) throw Object.assign(new Error('Project not found.'), {status: 404});
    const projects = this.loadProjects();
    const index = projects.findIndex((p) => p.id === id);
    if (index < 0) throw Object.assign(new Error('Project not found.'), {status: 404});
    const project = projects[index];
    const at = nowIso();
    if (name !== undefined) project.name = trimField(name, 80, {required: true, name: 'name'});
    if (description !== undefined) project.description = trimField(description, 500, {name: 'description'});
    if (archived !== undefined) {
      if (typeof archived !== 'boolean') throw Object.assign(new Error('Invalid archived.'), {status: 400});
      project.archived = archived;
    }
    project.updatedAt = at;
    projects[index] = project;
    this.saveProjects(projects);
    return project;
  }

  distinctScreens(projectId, {limit = 50} = {}) {
    const items = this.listFeedback({project: projectId});
    const seen = new Set();
    const screens = [];
    for (const meta of items) {
      const screen = meta.screen || '';
      if (seen.has(screen)) continue;
      seen.add(screen);
      screens.push(screen);
      if (screens.length >= limit) break;
    }
    return screens;
  }

  projectCounts(projectId) {
    const counts = {new: 0, accepted: 0, sent: 0, done: 0, rejected: 0};
    for (const meta of this.listFeedback({project: projectId})) {
      if (counts[meta.status] !== undefined) counts[meta.status] += 1;
    }
    return counts;
  }

  // Missing project is accepted as unassigned (project null) so clients older than the
  // project picker keep working; the admin assigns it in the inbox. Unknown ids are rejected.
  resolveTeamProject(body) {
    if (body.project === undefined || body.project === null || body.project === '') return null;
    if (typeof body.project !== 'string') throw Object.assign(new Error('Invalid project.'), {status: 400});
    const id = body.project.trim();
    if (!id) return null;
    const project = this.getProject(id);
    if (!project || project.archived) throw Object.assign(new Error('Unknown project.'), {status: 400});
    return id;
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
    const meta = normalizeMeta(this.readJson(path.join(dir, 'meta.json')));
    if (meta.id !== id) throw Object.assign(new Error('Invalid feedback record.'), {status: 500});
    return meta;
  }

  assignFeedback(id, body) {
    const dir = this.feedbackPath(id);
    const metaPath = path.join(dir, 'meta.json');
    const meta = normalizeMeta(this.readJson(metaPath));
    const projectId = this.resolveTeamProject(body);
    const screen = body.screen !== undefined ? normalizeScreen(body.screen) : meta.screen;
    const at = nowIso();
    meta.project = projectId;
    meta.screen = screen;
    meta.updatedAt = at;
    meta.history.push({at, assigned: projectId});
    atomicWrite(metaPath, JSON.stringify(meta, null, 2));
    return meta;
  }

  listFeedback({status, project, screen} = {}) {
    let names;
    try { names = fs.readdirSync(this.feedbackDir); } catch { return []; }
    const items = [];
    for (const name of names) {
      if (!FEEDBACK_ID_RE.test(name)) continue;
      try {
        const meta = normalizeMeta(this.readJson(path.join(this.feedbackDir, name, 'meta.json')));
        if (status && meta.status !== status) continue;
        if (project !== undefined) {
          if (project === '__none__') {
            if (meta.project !== null) continue;
          } else if (meta.project !== project) continue;
        }
        if (screen !== undefined && meta.screen !== screen) continue;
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
    const teamProject = this.resolveTeamProject(body);
    const screen = normalizeScreen(body.screen);
    const id = generateId();
    const createdAt = nowIso();
    const summary = {pages: pageCount(body.feedback), annotations: countAnnotations(body.feedback)};
    const meta = {
      id,
      status: 'new',
      author,
      title,
      pageUrl,
      project: teamProject,
      screen,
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
    let teamProject = null;
    if (body.teamProject !== undefined && body.teamProject !== null && body.teamProject !== '') {
      if (typeof body.teamProject !== 'string') throw Object.assign(new Error('Invalid teamProject.'), {status: 400});
      teamProject = this.resolveTeamProject({project: body.teamProject});
    }
    const screen = normalizeScreen(body.screen);
    const updatedAt = nowIso();
    const record = {
      clientId: body.clientId,
      author,
      title,
      pageUrl,
      updatedAt,
      revision: body.revision,
      project: body.project,
      teamProject,
      screen
    };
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