#!/usr/bin/env node
import path from 'node:path';
import {writeHandoff} from './handoff.mjs';

function usage() {
  console.error(`Usage:
  node team/cli.mjs list [--status <new|accepted|rejected|sent|done>] [--project <id>] [--screen s]
  node team/cli.mjs projects
  node team/cli.mjs pull <id> --out <dir>
  node team/cli.mjs status <id> <status> [--note text]`);
}

function flagValue(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function serverUrl() {
  return flagValue('--server') || process.env.TEAM_SERVER || 'http://127.0.0.1:7340';
}

function adminToken() {
  const token = flagValue('--token') || process.env.TEAM_ADMIN_TOKEN;
  if (!token) throw new Error('TEAM_ADMIN_TOKEN is required (or pass --token).');
  return token;
}

function positionals() {
  const consumed = new Set();
  for (const flag of ['--server', '--token', '--status', '--project', '--screen', '--out', '--note']) {
    const i = process.argv.indexOf(flag);
    if (i >= 0) {
      consumed.add(i);
      if (process.argv[i + 1]) consumed.add(i + 1);
    }
  }
  return process.argv.slice(2).filter((_, index) => !consumed.has(index + 2));
}

async function api(pathname, {method = 'GET', body} = {}) {
  const response = await fetch(new URL(pathname, serverUrl()), {
    method,
    headers: {
      ...(body !== undefined ? {'Content-Type': 'application/json'} : {}),
      Authorization: `Bearer ${adminToken()}`
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  let data;
  try { data = await response.json(); } catch { data = {}; }
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  return data;
}

async function projectsCommand() {
  const {items} = await api('/api/admin/projects');
  if (!items.length) {
    console.log('(no projects)');
    return;
  }
  for (const p of items) {
    const flag = p.archived ? ' [archived]' : '';
    console.log(`${p.id}\t${p.name}${flag}`);
  }
}

async function listCommand() {
  const status = flagValue('--status') || 'new';
  const params = new URLSearchParams({status});
  const project = flagValue('--project');
  if (project) params.set('project', project);
  const screen = flagValue('--screen');
  if (screen) params.set('screen', screen);
  const {items} = await api(`/api/admin/feedback?${params}`);
  if (!items.length) {
    console.log('(no items)');
    return;
  }
  const widths = {id: 22, status: 10, author: 12, notes: 5, title: 30};
  console.log(`${'id'.padEnd(widths.id)}  ${'status'.padEnd(widths.status)}  ${'author'.padEnd(widths.author)}  ${'notes'.padEnd(widths.notes)}  title`);
  for (const item of items) {
    const notes = item.summary?.annotations ?? 0;
    const title = item.title || '';
    console.log(`${item.id.padEnd(widths.id)}  ${item.status.padEnd(widths.status)}  ${item.author.slice(0, widths.author).padEnd(widths.author)}  ${String(notes).padEnd(widths.notes)}  ${title.slice(0, widths.title)}`);
  }
}

async function pullCommand(id) {
  const outDir = flagValue('--out');
  if (!id || !outDir) {
    usage();
    process.exitCode = 1;
    return;
  }
  const resolved = path.resolve(outDir);
  const {meta, feedback} = await api(`/api/admin/feedback/${encodeURIComponent(id)}`);
  const annotatedPngs = [];
  for (let n = 1; n <= (meta.annotated?.length || 0); n++) {
    const response = await fetch(new URL(`/api/admin/feedback/${encodeURIComponent(id)}/annotated/${n}`, serverUrl()), {
      headers: {Authorization: `Bearer ${adminToken()}`}
    });
    if (!response.ok) throw new Error(`Failed to fetch annotated-${n}.png`);
    const buffer = Buffer.from(await response.arrayBuffer());
    annotatedPngs.push({name: meta.annotated[n - 1], buffer});
  }
  writeHandoff({meta, feedback, annotatedPngs}, resolved);
  console.log(resolved);
  console.log(path.join(resolved, 'NOTES.md'));
}

async function statusCommand(id, status) {
  if (!id || !status) {
    usage();
    process.exitCode = 1;
    return;
  }
  const adminNote = flagValue('--note');
  const {meta} = await api(`/api/admin/feedback/${encodeURIComponent(id)}/status`, {
    method: 'POST',
    body: {status, ...(adminNote !== undefined ? {adminNote} : {})}
  });
  console.log(`${meta.id} → ${meta.status}`);
}

const [cmd, a, b] = positionals();
try {
  if (cmd === 'list') await listCommand();
  else if (cmd === 'projects') await projectsCommand();
  else if (cmd === 'pull') await pullCommand(a);
  else if (cmd === 'status') await statusCommand(a, b);
  else { usage(); process.exitCode = 1; }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}