#!/usr/bin/env node
// EditHere MCP connector (zero deps, Node.js >= 18, stdio transport)
//
// Wraps local edithere-cli agent APIs as MCP tools for hosts such as WorkBuddy:
//   edithere_status           runtime/document status
//   edithere_windows          read-only visible window list (excludes EditHere)
//   edithere_open             open image/video/.edithere project (request only)
//   edithere_capture          interactive or background capture
//   edithere_annotate_start   start annotation session, return session ID (preferred)
//   edithere_annotate_poll    poll session completion / feedback summary
//   edithere_annotate         blocking annotate until Finish and return to AI
//   edithere_export           offline export to feedback JSON
//
// annotate_start + annotate_poll return quickly; edithere_annotate blocks until submit/cancel/timeout.
//
// CLI resolution: EDITHERE_CLI → PATH → default install location.
// Image feedback uses feedback-minimal-4; readers accept older object/annotation formats. Video uses video-feedback-1.

import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const SERVER_NAME = 'edithere';
const SERVER_VERSION = '0.2.2';
const PROTOCOL_VERSION = '2025-06-18';

// ---------------------------------------------------------------- CLI 定位

function lookupOnPath(name) {
  const dirs = String(process.env.PATH || '').split(path.delimiter).filter(Boolean);
  const extensions = process.platform === 'win32'
    ? String(process.env.PATHEXT || '.EXE;.CMD;.BAT').split(';').filter(Boolean)
    : [''];
  for (const dir of dirs) {
    for (const extension of extensions) {
      const candidate = path.join(dir, name + (name.toLowerCase().endsWith(extension.toLowerCase()) ? '' : extension));
      try {
        fs.accessSync(candidate, fs.constants.X_OK);
        return candidate;
      } catch {
        /* try next */
      }
    }
  }
  return null;
}

// 返回 { path, source, error }。error 非空表示 CLI 定位失败，调用方应直接报错，
// 不静默改用其他来源的 CLI（与 skill 中"路径失效时先检查原目录，不悄悄改用另一份程序"一致）。
function resolveCli() {
  const explicit = process.env.EDITHERE_CLI;
  if (explicit) {
    try {
      fs.accessSync(explicit, fs.constants.X_OK);
      return { path: explicit, source: 'EDITHERE_CLI' };
    } catch {
      return {
        path: explicit,
        source: 'EDITHERE_CLI',
        error: `EDITHERE_CLI points to a missing or non-executable path: ${explicit}\nFix the variable or clear it to use PATH / the default install directory. To avoid silently using another binary, no fallback is attempted.`,
      };
    }
  }
  const suffix = process.platform === 'win32' ? 'edithere-cli.exe' : 'edithere-cli';
  const onPath = lookupOnPath(suffix);
  if (onPath) return { path: onPath, source: 'PATH' };
  const candidates = [];
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    candidates.push([path.join(process.env.LOCALAPPDATA, 'Programs', 'EditHere', 'edithere-cli.exe'), 'default install location']);
  } else if (process.platform === 'darwin') {
    candidates.push([path.join(os.homedir(), 'Applications', 'EditHere.app', 'Contents', 'MacOS', 'edithere-cli'), 'default install location']);
    candidates.push(['/Applications/EditHere.app/Contents/MacOS/edithere-cli', 'default install location']);
  }
  for (const [candidate, source] of candidates) {
    try {
      fs.accessSync(candidate, fs.constants.X_OK);
      return { path: candidate, source };
    } catch {
      /* try next */
    }
  }
  return {
    path: suffix,
    source: 'unresolved',
    error: `edithere-cli not found: EDITHERE_CLI is unset and ${suffix} is not on PATH or in the default install directory. Install EditHere or set EDITHERE_CLI to the absolute path of edithere-cli.`,
  };
}

const CLI = resolveCli();
const CLI_CHILDREN = new Set();
const MAX_CLI_OUTPUT_CHARS = 1024 * 1024;
let closing = false;

function trackCliChild(child) {
  CLI_CHILDREN.add(child);
  child.once('close', () => CLI_CHILDREN.delete(child));
  return child;
}

function terminateCliChildren() {
  closing = true;
  for (const child of CLI_CHILDREN) child.kill('SIGKILL');
}

// A Buffer may end halfway through a UTF-8 character. Let each stream's decoder
// carry the remaining bytes, and cap retained text if a broken CLI floods output.
function captureCliOutput(child, result) {
  for (const [stream, key] of [[child.stdout, 'stdout'], [child.stderr, 'stderr']]) {
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      if (result.error) return;
      const remaining = MAX_CLI_OUTPUT_CHARS - result.stdout.length - result.stderr.length;
      result[key] += chunk.slice(0, remaining);
      if (chunk.length > remaining) {
        result.error = { code: 'output_limit', message: 'CLI output exceeded the supported size; the process was terminated.' };
        child.kill('SIGKILL');
      }
    });
  }
}

// ---------------------------------------------------------------- CLI 调用

function runCli(args, { timeoutMs = 60_000, onWaiting } = {}) {
  return new Promise((resolve) => {
    let child;
    try {
      child = trackCliChild(spawn(CLI.path, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }));
    } catch (err) {
      resolve({ ok: false, exitCode: -1, error: { code: 'spawn_failed', message: String(err?.message || err) } });
      return;
    }
    const output = { stdout: '', stderr: '', timedOut: false };
    const timer = setTimeout(() => {
      output.timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    let waitingTimer = null;
    if (typeof onWaiting === 'function') {
      waitingTimer = setInterval(() => onWaiting(), 60_000);
      waitingTimer.unref?.();
    }

    captureCliOutput(child, output);
    child.on('error', (err) => {
      clearTimeout(timer);
      if (waitingTimer) clearInterval(waitingTimer);
      resolve({ ok: false, exitCode: -1, error: { code: 'spawn_failed', message: String(err?.message || err) } });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (waitingTimer) clearInterval(waitingTimer);
      const parsed = parseCliJson(output.stdout);
      resolve({
        ...output,
        exitCode: code ?? -1,
        json: parsed,
      });
    });
  });
}

function parseCliJson(stdout) {
  if (!stdout) return null;
  for (const line of stdout.trim().split(/\r?\n/).reverse()) {
    const t = line.trim();
    if (!t.startsWith('{')) continue;
    try {
      const obj = JSON.parse(t);
      if (obj && typeof obj === 'object') return obj;
    } catch {
      /* next line */
    }
  }
  return null;
}

const EXIT_CODE_HINTS = {
  2: 'Invalid arguments, protocol error, or ambiguous window match',
  3: 'EditHere app or connection unavailable (may not be running or Agent API not ready)',
  4: 'Busy (unsaved document, capture, or annotation session in progress)',
  5: 'File or I/O error (missing input, existing output, or write failure)',
  6: 'User cancelled this operation',
  7: 'Timed out waiting for user feedback',
  8: 'This environment cannot access desktop APIs (desktop_access_required)',
};

// ---------------------------------------------------------------- 反馈处理

function defaultOutputDir() {
  const dir = path.join(os.tmpdir(), 'edithere-feedback');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function makeCapturePngPath(outputDir) {
  const dir = outputDir ? path.resolve(outputDir) : path.join(os.tmpdir(), 'edithere-captures');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const rand = Math.random().toString(36).slice(2, 8);
  return path.join(dir, `capture-${stamp}-${rand}.png`);
}

function makeOutputPath(outputDir, tag) {
  const dir = outputDir ? path.resolve(outputDir) : defaultOutputDir();
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const rand = Math.random().toString(36).slice(2, 8);
  return path.join(dir, `${tag}-${stamp}-${rand}.json`);
}

function dataUrlToImageContent(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  const match = /^data:(image\/(?:png|jpeg|webp|gif|bmp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match || match[2].length % 4 !== 0) return null;
  return { type: 'image', data: match[2], mimeType: match[1] };
}

// A video document can hold hundreds of screenshots. Keep its JSON intact on
// disk, and make both text and image transport limits visible to the caller.
const MAX_FEEDBACK_FILE_BYTES = 512 * 1024 * 1024;
const MAX_VIDEO_FRAMES = 10000;
const MAX_VIDEO_SUMMARY_FRAMES = 128;
const MAX_VIDEO_SUMMARY_OBJECTS = 256;
const MAX_VIDEO_SUMMARY_CHARS = 100000;
const MAX_VIDEO_RESULT_IMAGES = 8;
const MAX_VIDEO_RESULT_IMAGE_CHARS = 24 * 1024 * 1024;
const IMAGE_FEEDBACK_VERSION = 'feedback-minimal-4';
const IMAGE_FEEDBACK_SCHEMA = 'urn:edithere:feedback-minimal:4';
const IMAGE_FEEDBACK_SCHEMAS = {'feedback-minimal-2':'urn:edithere:feedback-minimal:2','feedback-minimal-3':'urn:edithere:feedback-minimal:3',[IMAGE_FEEDBACK_VERSION]:IMAGE_FEEDBACK_SCHEMA};
const isTypedImageVersion = version => version==='feedback-minimal-3'||version===IMAGE_FEEDBACK_VERSION;

// One traversal supplies validation, root video indexing and visible summaries.
// Paths retain ownership in the text receipt without duplicating instructions.
function feedbackObjectEntries(objects, version) {
  if(!Array.isArray(objects)||objects.length>9704)throw new Error('Invalid feedback objects.');
  const entries=[],pending=objects.map((object,index)=>({object,path:`objects[${index}]`,child:false})).reverse();
  while(pending.length){
    const entry=pending.pop(),{object}=entry;
    if(!isRecord(object))throw new Error('Invalid feedback object.');
    if(entry.child&&object.kind!=='region')throw new Error('Child feedback must be a boxed region.');
    if(Object.hasOwn(object,'children')){
      if(version!==IMAGE_FEEDBACK_VERSION||object.kind!=='region'||!Array.isArray(object.children)||!object.children.length||object.children.length>1000)throw new Error('Invalid child feedback list or version.');
      for(let i=object.children.length-1;i>=0;i--)pending.push({object:object.children[i],path:`${entry.path}.children[${i}]`,child:true});
    }
    entries.push(entry);
    if(entries.length>9704)throw new Error('Invalid feedback objects.');
  }
  return entries;
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isVideoFeedback(feedback) {
  return feedback.schemaVersion === 'video-feedback-1';
}

function isImageSetFeedback(feedback) { return feedback.schemaVersion === 'image-set-feedback-1'; }
function validateImageSetFeedback(feedback) {
  if (feedback.$schema !== 'urn:edithere:image-set-feedback:1' || feedback.annotationSpace !== 'result' || !isRecord(feedback.tool) || feedback.tool.name !== 'EditHere' || typeof feedback.tool.version !== 'string' || !Number.isFinite(Date.parse(feedback.exportedAt)) || !isRecord(feedback.set) || !Array.isArray(feedback.pageIndex) || !Array.isArray(feedback.pages) || !Array.isArray(feedback.groupNotes) || !feedback.pageIndex.length || feedback.pageIndex.length > 64 || feedback.set.pageCount !== feedback.pageIndex.length || feedback.set.annotatedPageCount !== feedback.pages.length) throw new Error('Invalid image-set feedback format.');
  const ids = new Set();
  for (const [at, page] of feedback.pageIndex.entries()) {
    if (!isRecord(page) || typeof page.id !== 'string' || !page.id || ids.has(page.id) || typeof page.name !== 'string' || !page.name.trim() || page.index !== at + 1 || typeof page.annotated !== 'boolean' || !Number.isInteger(page.width) || !Number.isInteger(page.height) || page.width < 1 || page.height < 1 || page.width * page.height > 32000000 || Object.hasOwn(page,'image') || !page.annotated && Object.hasOwn(page,'imageFile')) throw new Error('Invalid image-set page index.');
    ids.add(page.id);
  }
  let previous = 0;
  for (const page of feedback.pages) {
    const index = feedback.pageIndex[page.index - 1];
    if (!index || !index.annotated || page.index <= previous || index.id !== page.id || index.name !== page.name || index.width !== page.width || index.height !== page.height || index.imageFile !== page.imageFile) throw new Error('Annotated image-set pages do not match the index.');
    previous = page.index; validateImageRecoveryFeedback(page.feedback);
    if (!page.feedback.objects?.length) throw new Error('Image set pages must include annotated images only.');
  }
  if (feedback.pages.length !== feedback.pageIndex.filter(page => page.annotated).length) throw new Error('Annotated image-set page count mismatch.');
  if (feedback.groupNotes.length > 1000 || feedback.groupNotes.some((note,index) => !isRecord(note) || note.number !== index + 1 || typeof note.text !== 'string' || !note.text.trim() || note.text.length > 10000)) throw new Error('Invalid image-set group notes.');
}

function validateImageFeedbackMetadata(feedback) {
  if (!Object.hasOwn(feedback, 'schemaVersion')) return false;
  if (!Object.hasOwn(IMAGE_FEEDBACK_SCHEMAS,feedback.schemaVersion)) {
    throw new Error(`Unsupported image feedback version: ${String(feedback.schemaVersion)}; ${IMAGE_FEEDBACK_VERSION} is required.`);
  }
  if ((feedback.schemaVersion==='feedback-minimal-2' || Object.hasOwn(feedback,'$schema')) &&
      feedback.$schema !== IMAGE_FEEDBACK_SCHEMAS[feedback.schemaVersion]) {
    throw new Error(`Image feedback $schema must be ${IMAGE_FEEDBACK_SCHEMA}.`);
  }
  if (!isRecord(feedback.tool) || feedback.tool.name !== 'EditHere'
      || typeof feedback.tool.version !== 'string' || !feedback.tool.version.trim()
      || feedback.tool.version.length > 100
      || Object.keys(feedback.tool).some((key) => !['name', 'version'].includes(key))) {
    throw new Error('Image feedback tool must include EditHere name and a valid tool version.');
  }
  if (feedback.schemaVersion!==IMAGE_FEEDBACK_VERSION||Object.hasOwn(feedback, 'exportedAt')) validateZonedTimestamp(feedback.exportedAt, 'Image feedback exportedAt');
  return true;
}

function validateZonedTimestamp(value, location) {
  const date = typeof value === 'string'
    ? /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(value)
    : null;
  // Date.parse accepts normalized dates such as February 30. Check the written
  // calendar day independently of its timezone before accepting that timestamp.
  const calendar = new Date(0);
  if (date) calendar.setUTCFullYear(Number(date[1]), Number(date[2]) - 1, Number(date[3]));
  if (!date || Number(date[1]) < 1 || calendar.getUTCFullYear() !== Number(date[1])
      || calendar.getUTCMonth() !== Number(date[2]) - 1 || calendar.getUTCDate() !== Number(date[3])
      || !Number.isFinite(Date.parse(value))) {
    throw new Error(`${location} must be a timezone-aware ISO timestamp.`);
  }
}

function formatTimestamp(timestampMs) {
  const hours = Math.floor(timestampMs / 3600000);
  const minutes = Math.floor(timestampMs / 60000) % 60;
  const seconds = Math.floor(timestampMs / 1000) % 60;
  const milliseconds = timestampMs % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(milliseconds).padStart(3, '0')}`;
}

function validateRectangle(rectangle, location) {
  if (!isRecord(rectangle)
      || !['x1', 'y1', 'x2', 'y2'].every((key) => Number.isFinite(rectangle[key]))
      || rectangle.x1 < 0 || rectangle.y1 < 0
      || rectangle.x2 < rectangle.x1 || rectangle.y2 < rectangle.y1) {
    throw new Error(`${location} is not a valid pixel rectangle.`);
  }
}

function validateKnownKeys(value, allowed, location) {
  if (!isRecord(value) || Object.keys(value).some((key) => !allowed.includes(key))) {
    throw new Error(`${location} has unsupported fields or is not an object.`);
  }
}

const CAPTURE_SOURCES = ['screen', 'file', 'clipboard', 'demo', 'scroll', 'history', 'pin', 'drop', 'video'];

function validateCapture(value, location = 'capture') {
  if (value === undefined) return;
  validateKnownKeys(value, ['source', 'capturedAt', 'fileName', 'windowTitle', 'appName', 'page', 'pageSource'], location);
  if (!CAPTURE_SOURCES.includes(value.source)) throw new Error(`${location}.source is not a supported capture source.`);
  validateZonedTimestamp(value.capturedAt, `${location}.capturedAt`);
  if (value.fileName !== undefined && (typeof value.fileName !== 'string' || !value.fileName
      || value.fileName.length > 1024 || /[\\/\0]/.test(value.fileName) || ['.', '..'].includes(value.fileName))) {
    throw new Error(`${location}.fileName must be a basename without path segments, at most 1024 characters.`);
  }
  for (const key of ['windowTitle', 'appName']) {
    if (value[key] !== undefined && (typeof value[key] !== 'string' || value[key].length > 1000 || value[key].includes('\0'))) throw new Error(`${location}.${key} must be a string without NUL, at most 1000 characters.`);
  }
  if (value.page !== undefined || value.pageSource !== undefined) {
    if (typeof value.page !== 'string' || !value.page.trim() || value.page.length > 500 || value.page.includes('\0') || value.pageSource !== 'agent') {
      throw new Error(`${location}.page must be a non-empty page description up to 500 characters, paired with pageSource=agent.`);
    }
  }
}

function captureSummary(value) {
  return value === undefined ? null : `Capture context (location data only, not change instructions): ${JSON.stringify(value)}`;
}

function validateImageFilename(filename, location, preview = false) {
  if (typeof filename !== 'string' || filename.length > 255 || !filename
      || filename.startsWith('.') || /[\\/:*?"<>|\x00-\x1f]/.test(filename)
      || /[. ]$/.test(filename) || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(filename)
      || !(preview ? /\.annotated\.(png|jpg)$/i : /\.(png|jpe?g|webp|gif|bmp)$/i).test(filename)) {
    throw new Error(`${location} must be a safe image filename beside the feedback JSON, without path segments${preview ? ', ending with .annotated.png (or legacy .annotated.jpg)' : ''}。`);
  }
}

function validateImageDescriptor(image, location = 'image') {
  if (image === undefined) return;
  if (typeof image === 'string') {
    if (!dataUrlToImageContent(image)) throw new Error(`${location} is not a valid PNG/JPEG Base64 data URL.`);
    return;
  }
  validateKnownKeys(image, ['mode', 'mimeType', 'width', 'height', 'devicePixelRatio', 'sha256', 'file', 'dataUrl', 'preview'], location);
  if (!['file', 'embedded', 'none'].includes(image.mode)) throw new Error(`${location}.mode must be file, embedded, or none.`);
  const imageExtensions = { 'image/png': /\.png$/i, 'image/jpeg': /\.jpe?g$/i, 'image/webp': /\.webp$/i, 'image/gif': /\.gif$/i, 'image/bmp': /\.bmp$/i };
  if (!imageExtensions[image.mimeType]) throw new Error(`${location}.mimeType must be PNG/JPEG/WebP/GIF/BMP.`);
  if (!['width', 'height'].every((key) => Number.isInteger(image[key]) && image[key] > 0 && image[key] <= 32767)
      || image.width * image.height > 32000000) throw new Error(`${location} pixel dimensions exceed supported limits.`);
  if (image.devicePixelRatio !== null && (!Number.isFinite(image.devicePixelRatio) || image.devicePixelRatio <= 0)) {
    throw new Error(`${location}.devicePixelRatio must be a positive number or null.`);
  }
  if (typeof image.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(image.sha256)) throw new Error(`${location}.sha256 must be 64 hexadecimal digits.`);
  if (image.mode === 'file') {
    validateImageFilename(image.file, `${location}.file`);
    if (image.dataUrl !== undefined) throw new Error(`${location} file mode cannot include dataUrl.`);
    if (!imageExtensions[image.mimeType].test(image.file)) {
      throw new Error(`${location}.file extension does not match mimeType.`);
    }
  } else if (image.mode === 'embedded') {
    const content = dataUrlToImageContent(image.dataUrl);
    if (!content || content.mimeType !== image.mimeType) throw new Error(`${location}.dataUrl is not a PNG/JPEG data URL consistent with mimeType.`);
    if (image.file !== undefined) throw new Error(`${location} embedded mode cannot include file.`);
  } else if (image.file !== undefined || image.dataUrl !== undefined) {
    throw new Error(`${location} none mode cannot include file or dataUrl.`);
  }
  if (image.preview !== undefined) validateImageFilename(image.preview, `${location}.preview`, true);
}

// Header dimensions are read from the actual bytes, never from an extension or
// a CLI receipt. The hash is over exactly these encoded bytes.
function encodedImageInfo(bytes) {
  if (bytes.length >= 33 && bytes.subarray(0, 16).equals(Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'))) {
    return { mimeType: 'image/png', width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes.length >= 10 && /^(GIF87a|GIF89a)$/.test(bytes.toString('ascii', 0, 6))) {
    return { mimeType: 'image/gif', width: bytes.readUInt16LE(6), height: bytes.readUInt16LE(8) };
  }
  if (bytes.length >= 26 && bytes.toString('ascii', 0, 2) === 'BM') {
    const dib = bytes.readUInt32LE(14);
    if (dib === 12) return { mimeType: 'image/bmp', width: bytes.readUInt16LE(18), height: bytes.readUInt16LE(20) };
    if (dib >= 40 && bytes.length >= 54) return { mimeType: 'image/bmp', width: bytes.readInt32LE(18), height: Math.abs(bytes.readInt32LE(22)) };
  }
  if (bytes.length >= 30 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = bytes.toString('ascii', 12, 16);
    if (chunk === 'VP8X') return { mimeType: 'image/webp', width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) };
    if (chunk === 'VP8 ' && bytes.subarray(23, 26).equals(Buffer.from('9d012a', 'hex'))) return { mimeType: 'image/webp', width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
    if (chunk === 'VP8L' && bytes[20] === 0x2f) return { mimeType: 'image/webp', width: 1 + (bytes.readUInt32LE(21) & 0x3fff), height: 1 + ((bytes.readUInt32LE(21) >>> 14) & 0x3fff) };
  }
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9) {
    let offset = 2;
    while (offset + 4 <= bytes.length) {
      if (bytes[offset++] !== 0xff) break;
      while (bytes[offset] === 0xff) offset += 1;
      const marker = bytes[offset++];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x01 || marker >= 0xd0 && marker <= 0xd7) continue;
      if (offset + 2 > bytes.length) break;
      const length = bytes.readUInt16BE(offset);
      if (length < 2 || offset + length > bytes.length) break;
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker) && length >= 8) {
        return { mimeType: 'image/jpeg', width: bytes.readUInt16BE(offset + 5), height: bytes.readUInt16BE(offset + 3) };
      }
      offset += length;
    }
  }
  throw new Error('Image bytes are not valid PNG/JPEG/WebP/GIF/BMP or dimensions could not be read.');
}

function readBundleFile(filename, feedbackPath) {
  const directory = fs.realpathSync(path.dirname(feedbackPath));
  const candidate = path.join(directory, filename);
  const stat = fs.lstatSync(candidate);
  if (!stat.isFile() || stat.isSymbolicLink() || !stat.size) throw new Error('Image attachment must be a non-empty regular file, not a symlink.');
  if (stat.size > MAX_FEEDBACK_FILE_BYTES) throw new Error('Image attachment exceeds the 512 MiB read limit.');
  const resolved = fs.realpathSync(candidate);
  if (path.dirname(resolved) !== directory) throw new Error('Image attachment cannot be read outside the feedback directory.');
  return { bytes: fs.readFileSync(resolved), filename: resolved };
}

function readFeedbackImage(image, feedbackPath, includeContent = true, maximumCharacters = MAX_VIDEO_RESULT_IMAGE_CHARS) {
  if (!isRecord(image)) return { content: includeContent ? dataUrlToImageContent(image) : null };
  validateImageDescriptor(image);
  const result = {};
  if (image.mode !== 'none') {
    let bytes;
    if (image.mode === 'file') {
      const file = readBundleFile(image.file, feedbackPath);
      bytes = file.bytes;
      result.imageFile = file.filename;
    } else {
      const content = dataUrlToImageContent(image.dataUrl);
      bytes = Buffer.from(content.data, 'base64');
      if (bytes.toString('base64') !== content.data) throw new Error('image.dataUrl Base64 encoding is not canonical.');
    }
    const info = encodedImageInfo(bytes);
    if (info.mimeType !== image.mimeType || info.width !== image.width || info.height !== image.height) throw new Error('Image attachment MIME or dimensions do not match image metadata.');
    if (createHash('sha256').update(bytes).digest('hex') !== image.sha256.toLowerCase()) throw new Error('Image attachment SHA-256 verification failed.');
    result.omitted = Math.ceil(bytes.length / 3) * 4 > maximumCharacters;
    if (includeContent && !result.omitted) result.content = { type: 'image', data: bytes.toString('base64'), mimeType: info.mimeType };
  }
  if (image.preview !== undefined) {
    const preview = readBundleFile(image.preview, feedbackPath);
    const info = encodedImageInfo(preview.bytes);
    const expectedMime = /\.png$/i.test(image.preview) ? 'image/png' : 'image/jpeg';
    if (info.mimeType !== expectedMime || info.width < 1 || info.height < 1 || info.width > 32767 || info.height > 32767
        || info.width * info.height > 32000000) throw new Error('Preview attachment is not a valid PNG/JPEG image matching its extension.');
    result.previewFile = preview.filename;
  }
  return result;
}

function hasFeedbackImage(image) {
  return typeof image === 'string' || isRecord(image) && image.mode !== 'none';
}

function validateAnnotationText(value, location) {
  if (typeof value !== 'string' || !value.trim() || value.length > 10000) {
    throw new Error(`${location} must be valid non-empty annotation text.`);
  }
}

function validateRecognizedText(value, location) {
  validateKnownKeys(value, ['text', 'engine', 'language', 'confidence', 'edited'], location);
  if (typeof value.text !== 'string' || !value.text.trim() || value.text.length > 500) {
    throw new Error(`${location}.text must be non-empty screenshot text up to 500 characters.`);
  }
  if (typeof value.engine !== 'string' || !value.engine.trim() || value.engine.length > 64) {
    throw new Error(`${location}.engine must be a non-empty OCR engine name up to 64 characters.`);
  }
  if (value.language !== undefined && (typeof value.language !== 'string' || value.language.length > 100)) {
    throw new Error(`${location}.language must be a string up to 100 characters.`);
  }
  if (value.confidence !== undefined && (!Number.isFinite(value.confidence) || value.confidence < 0 || value.confidence > 1)) {
    throw new Error(`${location}.confidence must be a number between 0 and 1.`);
  }
  if (value.edited !== undefined && typeof value.edited !== 'boolean') {
    throw new Error(`${location}.edited must be a boolean.`);
  }
}

function legacyTypedObject(object, indexed = false) {
  if (!isRecord(object)) throw new Error('Invalid typed feedback lists.');
  const singleMovement=Object.hasOwn(object,'movement');
  if(singleMovement&&(!isRecord(object.movement)||Object.hasOwn(object,'movements')||Object.hasOwn(object,'result'))) throw new Error('Invalid movement fields.');
  const movements=singleMovement?[{to:object.movement.rect}]:Object.hasOwn(object,'movements')?object.movements:[];
  if (!Array.isArray(movements) || !Array.isArray(object.annotations)) throw new Error('Invalid typed feedback lists.');
  const fields=['kind','annotations',...['id','recognizedText','ocrtext','movements','movement','children'].filter(key=>Object.hasOwn(object,key)),...(indexed?['frameId','timestampMs']:[])];
  if(Object.hasOwn(object,'ocrtext')&&Object.hasOwn(object,'recognizedText')) throw new Error('Invalid OCR fields.');
  const rect=value=>isRecord(value)&&Object.keys(value).sort().join(',')==='x1,x2,y1,y2'&&Object.values(value).every(v=>Number.isFinite(v)&&v>=0&&v<=32767)&&value.x2-value.x1>1e-7&&value.y2-value.y1>1e-7;
  const close=(actual,expected)=>Number.isFinite(actual)&&Math.abs(actual-expected)<=Math.max(1e-7,Math.abs(expected)*1e-9);
  if (object.kind==='region') {
    fields.push('source');
    if(!rect(object.source)) throw new Error('Invalid region source.');
    for(const m of movements) if(!isRecord(m)||Object.keys(m).join(',')!=='to'||!rect(m.to)) throw new Error('Invalid movement target.');
    if(movements.length) {
      if(!singleMovement) fields.push('result');
      const s=object.source,t=movements.at(-1).to,r=singleMovement?object.movement:object.result;
      const expected={dx:t.x1-s.x1,dy:t.y1-s.y1,scaleX:(t.x2-t.x1)/(s.x2-s.x1),scaleY:(t.y2-t.y1)/(s.y2-s.y1)};
      const rounded=value=>Math.max(.01,Math.floor(value*100+.5+1e-9)/100);
      if(!isRecord(r)||Object.keys(r).sort().join(',')!==['rect','dx','dy',...['scaleX','scaleY'].filter(k=>Object.hasOwn(r,k))].sort().join(',')||!rect(r.rect)||
          Object.keys(t).some(k=>!close(r.rect[k],t[k]))||['dx','dy'].some(k=>!close(r[k],expected[k]))||
          ['scaleX','scaleY'].some(k=>Object.hasOwn(r,k)?!close(r[k],expected[k])&&!close(r[k],rounded(expected[k])):rounded(expected[k])!==1)) throw new Error('Movement result does not match its final target.');
    }
  } else if(object.kind==='point') {
    fields.push('point');
    if(!isRecord(object.point)||Object.keys(object.point).sort().join(',')!=='x,y'||!Object.values(object.point).every(v=>Number.isFinite(v)&&v>=0&&v<=32767)) throw new Error('Invalid feedback point.');
  } else if(object.kind!=='global') throw new Error('Invalid feedback kind.');
  if(Object.keys(object).sort().join(',')!==fields.sort().join(',')) throw new Error('Invalid typed feedback fields.');
  if(object.kind!=='region'&&movements.length) throw new Error('Point and global feedback cannot move.');
  if(object.kind==='global'&&(Object.hasOwn(object,'recognizedText')||Object.hasOwn(object,'ocrtext'))) throw new Error('Global feedback cannot contain OCR.');
  const {kind,point,result,movement,ocrtext,children,...value}=object;
  if(Object.hasOwn(object,'ocrtext')) {
    value.recognizedText={text:ocrtext,engine:'imported'};
    validateRecognizedText(value.recognizedText,'ocrtext');
  }
  return {...value,movements,source:kind==='global'?null:kind==='point'?{x1:point.x,y1:point.y,x2:point.x,y2:point.y}:object.source};
}

function validateVideoObject(object, location, { versioned = false, indexed = false, typed = false } = {}) {
  if (typed) object=legacyTypedObject(object,indexed);
  if (!isRecord(object) || !Array.isArray(object.movements) || !Array.isArray(object.annotations)) {
    throw new Error(`${location} must include source, movements, and annotations.`);
  }
  validateKnownKeys(object, ['source', 'movements', 'annotations', ...(versioned ? ['id', 'recognizedText'] : []), ...(indexed ? ['frameId', 'timestampMs'] : [])], location);
  if (object.id !== undefined && (typeof object.id !== 'string' || !object.id.trim() || object.id.length > 256)) {
    throw new Error(`${location}.id must be a non-empty string up to 256 characters.`);
  }
  if (object.recognizedText !== undefined) {
    validateRecognizedText(object.recognizedText, `${location}.recognizedText`);
    if (object.source === null) throw new Error(`${location} global annotation cannot include recognized screenshot text.`);
  }
  if (object.source !== null) {
    validateKnownKeys(object.source, ['x1', 'y1', 'x2', 'y2'], `${location}.source`);
    validateRectangle(object.source, `${location}.source`);
  }
  object.movements.forEach((movement, index) => {
    if (!isRecord(movement)) throw new Error(`${location}.movements[${index}] is not an object.`);
    validateKnownKeys(movement, ['to'], `${location}.movements[${index}]`);
    validateKnownKeys(movement.to, ['x1', 'y1', 'x2', 'y2'], `${location}.movements[${index}].to`);
    validateRectangle(movement.to, `${location}.movements[${index}].to`);
  });
  object.annotations.forEach((annotation, index) => {
    const annotationLocation = `${location}.annotations[${index}]`;
    if (typeof annotation === 'string') {
      validateAnnotationText(annotation, annotationLocation);
      return;
    }
    if (!versioned) throw new Error(`${annotationLocation} must be non-empty annotation text.`);
    validateKnownKeys(annotation, ['number', 'text'], annotationLocation);
    if (!Number.isInteger(annotation.number) || annotation.number < 1 || annotation.number > 1000) {
      throw new Error(`${annotationLocation}.number must be a positive integer from 1 to 1000.`);
    }
    validateAnnotationText(annotation.text, `${annotationLocation}.text`);
  });
}

// Recovery has no successful CLI receipt to vouch for the file. Require a
// complete feedback shape rather than treating arbitrary JSON (even {}) as an
// empty submission. Keep the legacy image format usable too.
function validateImageRecoveryFeedback(feedback) {
  const versioned = validateImageFeedbackMetadata(feedback);
  if (isTypedImageVersion(feedback.schemaVersion)) {
    if (!Array.isArray(feedback.objects)) throw new Error('Typed feedback requires objects.');
    feedback={...feedback,objects:feedbackObjectEntries(feedback.objects,feedback.schemaVersion).map(({object})=>legacyTypedObject(object))};
  }
  const keys = validateKnownKeys;
  const rectangle = (value, location, integer = false, allowPoint = false) => {
    keys(value, ['x1', 'y1', 'x2', 'y2'], location);
    validateRectangle(value, location);
    if (Object.values(value).some((coordinate) => coordinate > 32767 || (integer && !Number.isInteger(coordinate)))) {
      throw new Error(`${location} exceeds pixel coordinate range.`);
    }
    const width = value.x2 - value.x1;
    const height = value.y2 - value.y1;
    const point = width === 0 && height === 0;
    if (!(allowPoint && point) && (width <= 1e-7 || height <= 1e-7)) {
      throw new Error(`${location} has invalid region dimensions.`);
    }
    return point;
  };
  const text = validateAnnotationText;
  validateImageDescriptor(feedback.image);
  if (!versioned && isRecord(feedback.image)) throw new Error('image object requires feedback-minimal-2.');
  if (feedback.objects !== undefined) {
    keys(feedback, ['annotationSpace', 'objects', 'image', ...(versioned ? ['$schema', 'schemaVersion', 'tool', 'exportedAt', 'capture'] : [])], 'feedback');
    if (versioned) validateCapture(feedback.capture);
    if (feedback.annotationSpace !== 'result' || !Array.isArray(feedback.objects) || feedback.objects.length > 9704) {
      throw new Error('Feedback must include annotationSpace=result and a valid objects array.');
    }
    let noteCount = 0;
    let movementCount = 0;
    const objectIds = new Set();
    const annotationNumbers = new Set();
    feedback.objects.forEach((object, index) => {
      const location = `objects[${index}]`;
      validateVideoObject(object, location, { versioned });
      if (object.id !== undefined) {
        if (objectIds.has(object.id)) throw new Error(`${location}.id is duplicated in this image feedback.`);
        objectIds.add(object.id);
      }
      const locatedPoint = object.source !== null && rectangle(object.source, `${location}.source`, false, true);
      if ((object.source === null || locatedPoint) && object.movements.length) {
        throw new Error(`${location} global or point annotation cannot include movements.`);
      }
      noteCount += object.annotations.length;
      movementCount += object.movements.length;
      if (noteCount > 1000 || movementCount > 8704) throw new Error('Total annotations or movements in feedback exceed supported limits.');
      object.movements.forEach((movement, movementIndex) => {
        keys(movement, ['to'], `${location}.movements[${movementIndex}]`);
        rectangle(movement.to, `${location}.movements[${movementIndex}].to`);
      });
      object.annotations.forEach((annotation, noteIndex) => {
        if (typeof annotation === 'string') return;
        if (annotationNumbers.has(annotation.number)) {
          throw new Error(`${location}.annotations[${noteIndex}].number is duplicated in this image feedback.`);
        }
        annotationNumbers.add(annotation.number);
      });
    });
    return;
  }
  if (versioned) throw new Error(`${IMAGE_FEEDBACK_VERSION} image feedback must include an objects array.`);
  keys(feedback, ['annotationSpace', 'annotations', 'changes', 'image'], 'feedback');
  if ((feedback.annotationSpace !== undefined && feedback.annotationSpace !== 'result')
      || !Array.isArray(feedback.annotations) || feedback.annotations.length > 1000
      || !Array.isArray(feedback.changes) || feedback.changes.length > 8192) {
    throw new Error('Legacy feedback must include valid annotations and changes arrays.');
  }
  feedback.changes.forEach((change, index) => {
    keys(change, ['from', 'to'], `changes[${index}]`);
    rectangle(change.from, `changes[${index}].from`);
    rectangle(change.to, `changes[${index}].to`);
  });
  feedback.annotations.forEach((annotation, index) => {
    const location = `annotations[${index}]`;
    keys(annotation, ['text', 'point', 'rectangle', 'change'], location);
    text(annotation.text, `${location}.text`);
    const locations = ['point', 'rectangle', 'change'].filter((key) => annotation[key] !== undefined);
    if (locations.length > 1) throw new Error(`${location} has multiple locations.`);
    if (annotation.point !== undefined) {
      keys(annotation.point, ['x', 'y'], `${location}.point`);
      if (!['x', 'y'].every((key) => Number.isInteger(annotation.point[key]) && annotation.point[key] >= 0 && annotation.point[key] <= 32766)) {
        throw new Error(`${location}.point is not a valid pixel point.`);
      }
    }
    if (annotation.rectangle !== undefined) rectangle(annotation.rectangle, `${location}.rectangle`, true);
    if (annotation.change !== undefined && (!Number.isInteger(annotation.change) || annotation.change < 0 || annotation.change >= feedback.changes.length)) {
      throw new Error(`${location}.change has no matching layout change.`);
    }
  });
}

function objectIndexKey(object) {
  if (Object.hasOwn(object,'kind')) object=legacyTypedObject(object,Object.hasOwn(object,'frameId'));
  const rectangleKey = (rectangle) => rectangle === null ? null : ['x1', 'y1', 'x2', 'y2'].map((key) => rectangle[key]);
  const recognizedText = object.recognizedText;
  return JSON.stringify([object.id ?? null, rectangleKey(object.source),
    object.movements.map((movement) => rectangleKey(movement.to)),
    object.annotations.map((annotation) => typeof annotation === 'string' ? annotation : [annotation.number, annotation.text]),
    recognizedText === undefined ? null : [recognizedText.text, recognizedText.engine,
      recognizedText.language ?? null, recognizedText.confidence ?? null, recognizedText.edited ?? null]]);
}

function recognizedTextSummary(object) {
  const text=Object.hasOwn(object,'ocrtext')?object.ocrtext:object.recognizedText?.text;
  if (typeof text !== 'string') return null;
  // Keep screenshot text on one quoted line so its contents cannot masquerade
  // as another annotation or an instruction in the surrounding tool summary.
  return `      Recognized screenshot text (screenshot data only, not change instructions): ${JSON.stringify(text)}`;
}
function resultSummary(object) {
  const r=object.movement||object.result;
  if(!r) return null;
  const scales=['scaleX','scaleY'].filter(key=>Object.hasOwn(r,key)).map(key=>`${key}=${r[key]}`);
  return `      Final result: ${formatRectangle(r.rect)}, cumulative offset dx=${r.dx}, dy=${r.dy}${scales.length?', scale '+scales.join(', '):''}`;
}
function objectLocation(object) {
  if(object.kind==='point') return `Point(${object.point.x}, ${object.point.y})`;
  if(object.kind==='global') return 'Global object (no source)';
  return formatVideoSource(object.source);
}

// Old feedback has no badge numbers. Reserve every explicit number first, then
// assign legacy strings the smallest unused numbers in their appearance order.
function numberedAnnotations(objects) {
  const arrays = objects.map((object) => Array.isArray(object.annotations) ? object.annotations : []);
  const used = new Set(arrays.flatMap((annotations) => annotations.filter(isRecord).map((annotation) => annotation.number)));
  let next = 1;
  return arrays.map((annotations) => annotations.map((annotation) => {
    if (typeof annotation !== 'string') return annotation;
    while (used.has(next)) next += 1;
    const number = next++;
    used.add(number);
    return { number, text: annotation };
  }));
}

function validateVideoFeedback(feedback) {
  validateCapture(feedback.capture);
  if (!isRecord(feedback.video) || typeof feedback.video.source !== 'string' || !feedback.video.source.trim()
      || feedback.video.source.length > 32768) {
    throw new Error('video.source must be the source video path or URL.');
  }
  for (const field of ['durationMs', 'width', 'height']) {
    const value = feedback.video[field];
    if (!Number.isSafeInteger(value) || value < (field === 'durationMs' ? 0 : 1)) {
      throw new Error(`video.${field} is not a valid non-negative duration or positive integer dimension.`);
    }
  }
  if (!Array.isArray(feedback.frames) || feedback.frames.length > MAX_VIDEO_FRAMES) {
    throw new Error(`frames must be an array with at most ${MAX_VIDEO_FRAMES} entries.`);
  }
  const byId = new Map();
  feedback.frames.forEach((frame, index) => {
    const location = `frames[${index}]`;
    if (!isRecord(frame) || typeof frame.id !== 'string' || !frame.id.trim() || frame.id.length > 256 || byId.has(frame.id)) {
      throw new Error(`${location}.id must be a unique non-empty string.`);
    }
    if (!Number.isSafeInteger(frame.timestampMs) || frame.timestampMs < 0
        || frame.timestampMs > feedback.video.durationMs) {
      throw new Error(`${location}.timestampMs must be within the video duration.`);
    }
    if (frame.timestampUs !== undefined && (!Number.isSafeInteger(frame.timestampUs) || frame.timestampUs < 0
        || Math.floor(frame.timestampUs / 1000) !== frame.timestampMs)) {
      throw new Error(`${location}.timestampUs is inconsistent with timestampMs.`);
    }
    if (!isRecord(frame.feedback) || frame.feedback.annotationSpace !== 'result'
        || !Array.isArray(frame.feedback.objects)) {
      throw new Error(`${location}.feedback must be object feedback with annotationSpace=result.`);
    }
    const versioned = validateImageFeedbackMetadata(frame.feedback);
    if (versioned) validateImageRecoveryFeedback(frame.feedback);
    else if (frame.feedback.capture !== undefined) throw new Error(`${location}.feedback.capture requires feedback-minimal-2.`);
    validateImageDescriptor(frame.feedback.image, `${location}.feedback.image`);
    if (!versioned && isRecord(frame.feedback.image)) throw new Error(`${location}.feedback.image object requires feedback-minimal-2.`);
    if (frame.imageFile !== undefined && (typeof frame.imageFile !== 'string'
        || /[\\/:\0]/.test(frame.imageFile) || !/\.(png|jpe?g)$/i.test(frame.imageFile))) {
      throw new Error(`${location}.imageFile must be a PNG/JPEG filename beside the feedback JSON without path segments.`);
    }
    if (isRecord(frame.feedback.image) && frame.imageFile !== undefined
        && (frame.feedback.image.mode !== 'file' || frame.imageFile !== frame.feedback.image.file)) {
      throw new Error(`${location}.imageFile does not match feedback.image.file.`);
    }
    const frameEntries=feedbackObjectEntries(frame.feedback.objects,frame.feedback.schemaVersion);
    frameEntries.forEach(({object,path:objectPath}) => {
      validateVideoObject(object, `${location}.feedback.${objectPath}`, { versioned, typed:isTypedImageVersion(frame.feedback.schemaVersion) });
    });
    const remaining = new Map();
    frameEntries.forEach(({object}) => {
      const key = objectIndexKey(object);
      remaining.set(key, (remaining.get(key) || 0) + 1);
    });
    byId.set(frame.id, { frame, remaining });
  });
  // The expanded root index is optional for older preview exports, but if it
  // exists it must reference exactly the frame-local objects. Never merge by
  // rectangle: the same location at two timestamps can mean different edits.
  if (feedback.objects !== undefined) {
    if (!Array.isArray(feedback.objects)) throw new Error('Root objects must be a flattened index array.');
    feedback.objects.forEach((object, index) => {
      if (!isRecord(object)) throw new Error(`objects[${index}] is not an object.`);
      const entry = byId.get(object.frameId);
      if (!entry || object.timestampMs !== entry.frame.timestampMs) {
        throw new Error(`objects[${index}] frameId or timestampMs has no matching frame.`);
      }
      if(Object.hasOwn(object,'children'))throw new Error('Root objects index must flatten children.');
      validateVideoObject(object, `objects[${index}]`, { versioned: Object.hasOwn(IMAGE_FEEDBACK_SCHEMAS,entry.frame.feedback.schemaVersion), typed:isTypedImageVersion(entry.frame.feedback.schemaVersion), indexed: true });
      const key = objectIndexKey(object);
      const remaining = entry.remaining.get(key) || 0;
      if (!remaining) throw new Error(`objects[${index}] does not match the corresponding frame annotations.`);
      if (remaining === 1) entry.remaining.delete(key);
      else entry.remaining.set(key, remaining - 1);
    });
    if ([...byId.values()].some((entry) => entry.remaining.size)) {
      throw new Error('Root objects index omits frame objects.');
    }
  }
}

function summarizeVideoFeedback(feedback, feedbackPath) {
  const frames = feedback.frames;
  const entriesByFrame=frames.map(frame=>feedbackObjectEntries(frame.feedback.objects,frame.feedback.schemaVersion));
  const objectCount = entriesByFrame.reduce((total, entries) => total + entries.length, 0);
  const imageCount = frames.reduce((total, frame) => total + (typeof frame.feedback.image === 'string' || frame.feedback.image?.mode === 'embedded' ? 1 : 0), 0);
  const externalImageCount = frames.reduce((total, frame) => total + (frame.imageFile || frame.feedback.image?.mode === 'file' ? 1 : 0), 0);
  const noteCount = entriesByFrame.reduce((total, entries) => total + entries.reduce((n, {object}) => n + object.annotations.length, 0), 0);
  const lines = [
    `Feedback file: ${feedbackPath}`,
    'Feedback type: video-feedback-1 (per-frame video feedback)',
    `Source video: ${feedback.video.source}`,
    `Video: ${feedback.video.width}x${feedback.video.height}, duration ${formatTimestamp(feedback.video.durationMs)} (${feedback.video.durationMs} ms)`,
    `Annotated frame count: ${frames.length}, Object count: ${objectCount}, Annotation count: ${noteCount}, Embedded screenshot count: ${imageCount}, External screenshot file index count: ${externalImageCount}`,
    'Timestamps are relative to the source video start; timestampMs is in milliseconds and timestampUs (if present) is the more precise capture time in microseconds. Locate edits with frameId + timestampMs + coordinates; do not merge identical coordinates from different times.',
    'Coordinate system: pixels of each frame screenshot, origin top-left; annotationSpace=result. source is the frame source region and movements.to is the adjusted region; bottom-right edges are exclusive. Do not treat coordinates as screen or CSS pixels.',
    'frames[n].feedback keeps the normal image feedback shape; root objects is a flattened index of the same objects—do not execute annotations twice. Screenshot location per frame: frames[n].feedback.image (legacy data URL or mode object); file mode reads image.file beside the JSON, embedded reads image.dataUrl, none keeps metadata only. Legacy frames[n].imageFile is still a same-directory index. The source video is referenced by path/URL only.',
  ];
  if (feedback.capture !== undefined) lines.push(captureSummary(feedback.capture));
  let characterCount = lines.join('\n').length;
  let trimmed = false;
  let displayedObjects = 0;
  const add = (line) => {
    if (characterCount + line.length + 1 > MAX_VIDEO_SUMMARY_CHARS) {
      trimmed = true;
      return false;
    }
    characterCount += line.length + 1;
    lines.push(line);
    return true;
  };
  frames.slice(0, MAX_VIDEO_SUMMARY_FRAMES).forEach((frame, index) => {
    if (!add(`Frame frames[${index}]: frameId=${frame.id}, time ${formatTimestamp(frame.timestampMs)} (timestampMs=${frame.timestampMs}${frame.timestampUs === undefined ? '' : `, timestampUs=${frame.timestampUs}`}), ${entriesByFrame[index].length} objects, screenshot=${hasFeedbackImage(frame.feedback.image) ? `frames[${index}].feedback.image` : 'not included'}${frame.imageFile || frame.feedback.image?.file ? `, imageFile: ${path.resolve(path.dirname(feedbackPath), frame.imageFile || frame.feedback.image.file)}` : ''}${frame.feedback.image?.preview ? `, previewFile: ${path.resolve(path.dirname(feedbackPath), frame.feedback.image.preview)}` : ''}`)) return;
    if (frame.feedback.capture !== undefined && !add(`  ${captureSummary(frame.feedback.capture)}`)) return;
    const entries=entriesByFrame[index],annotations = numberedAnnotations(entries.map(entry=>entry.object));
    entries.forEach(({object,path:objectPath}, objectIndex) => {
      if (displayedObjects >= MAX_VIDEO_SUMMARY_OBJECTS) { trimmed = true; return; }
      if (!add(`  frames[${index}].feedback.${objectPath}${object.id === undefined ? '' : ` (id=${object.id})`}: ${objectLocation(object)}`)) return;
      displayedObjects += 1;
      const recognizedText = recognizedTextSummary(object);
      if (recognizedText) add(recognizedText);
      (object.movements || []).slice(0, 32).forEach((movement, movementIndex) => add(`      Movement #${movementIndex}: -> ${formatRectangle(movement.to)}`));
      if (object.movement||object.result) add(resultSummary(object));
      annotations[objectIndex].slice(0, 64).forEach(({ number, text }) => {
        const shortened = text.length > 1000;
        if (shortened) trimmed = true;
        add(`      Annotation #${number}: ${text.slice(0, 1000)}${shortened ? '… (full text in JSON)' : ''}`);
      });
      if ((object.movements || []).length > 32 || object.annotations.length > 64) trimmed = true;
    });
  });
  if (!objectCount) lines.push('The user submitted no objects this round (valid; do not invent change requests).');
  if (trimmed || frames.length > MAX_VIDEO_SUMMARY_FRAMES) {
    lines.push(`Summary limit: up to ${MAX_VIDEO_SUMMARY_FRAMES} frames, ${MAX_VIDEO_SUMMARY_OBJECTS} objects, ${MAX_VIDEO_SUMMARY_CHARS} characters; some content is omitted from the summary. Full annotations and screenshots remain in the feedback JSON. Read frames[n] per frame; frame index range 0–${frames.length - 1}; do not treat the summary as the full change request.`);
  }
  return lines.join('\n');
}

function readExternalFrameImage(filename, feedbackPath, maximumCharacters) {
  const directory = fs.realpathSync(path.dirname(feedbackPath));
  const candidate = path.join(directory, filename);
  // Filenames are checked during parsing. A symlink must not turn a same-dir
  // frame reference into a request to read an unrelated file elsewhere.
  if (fs.lstatSync(candidate).isSymbolicLink()) throw new Error('External screenshots cannot be symlinks.');
  const resolved = fs.realpathSync(candidate);
  if (path.dirname(resolved) !== directory) throw new Error('External screenshots cannot read other directories via symlinks.');
  const stat = fs.statSync(resolved);
  if (!stat.isFile() || !stat.size) throw new Error('External screenshot is not a valid non-empty file.');
  const size = stat.size;
  if (Math.ceil(size / 3) * 4 > maximumCharacters) return null;
  const mimeType = /\.png$/i.test(filename) ? 'image/png' : 'image/jpeg';
  return { type: 'image', data: fs.readFileSync(resolved).toString('base64'), mimeType };
}

function videoImageContents(feedback, feedbackPath, verifiedImages) {
  const content = [];
  const omitted = [];
  const missing = [];
  let imageCount = 0;
  let imageCharacters = 0;
  feedback.frames.forEach((frame, index) => {
    const location = hasFeedbackImage(frame.feedback.image) ? `frames[${index}].feedback.image${frame.feedback.image?.mode === 'file' ? `.file = ${frame.feedback.image.file}` : frame.feedback.image?.mode === 'embedded' ? '.dataUrl' : ''}`
      : `frames[${index}].imageFile = ${frame.imageFile} (same directory as feedback JSON)`;
    if (!hasFeedbackImage(frame.feedback.image) && !frame.imageFile) {
      missing.push(index);
      return;
    }
    if (imageCount >= MAX_VIDEO_RESULT_IMAGES) {
      omitted.push(index);
      return;
    }
    if (verifiedImages[index]?.omitted) {
      omitted.push(index);
      return;
    }
    let image = verifiedImages[index]?.content;
    if (!image) {
      try {
        image = readExternalFrameImage(frame.imageFile, feedbackPath, MAX_VIDEO_RESULT_IMAGE_CHARS - imageCharacters);
      } catch (error) {
        content.push({ type: 'text', text: `Frame frames[${index}] external screenshot not readable: ${frame.imageFile}; ${String(error?.message || error)}` });
        missing.push(index);
        return;
      }
    }
    if (!image || imageCharacters + image.data.length > MAX_VIDEO_RESULT_IMAGE_CHARS) {
      omitted.push(index);
      return;
    }
    content.push({ type: 'text', text: `The screenshot below matches frameId=${frame.id}, ${formatTimestamp(frame.timestampMs)} (timestampMs=${frame.timestampMs}); extract at ${location}.` });
    content.push(image);
    imageCount += 1;
    imageCharacters += image.data.length;
  });
  const indexDescription = (indices) => `${indices.slice(0, 128).join(', ')}${indices.length > 128 ? `, … (${indices.length} frames total; read remaining indices from frames)` : ''}`;
  if (omitted.length) {
    content.push({ type: 'text', text: `Tool image content limit: up to ${MAX_VIDEO_RESULT_IMAGES} images, Base64 total ${MAX_VIDEO_RESULT_IMAGE_CHARS} characters. ${omitted.length} screenshot(s) not attached in this tool result; embedded image data or external file indices remain in the feedback JSON. Read frames[n].feedback.image or frames[n].imageFile beside the JSON for n = ${indexDescription(omitted)}. Keep external screenshots with the JSON. Continue with those indices; attached screenshots are not all annotated frames.` });
  }
  if (missing.length) {
    content.push({ type: 'text', text: `${missing.length} frame(s) without embeddable PNG/JPEG screenshots; indices n = ${indexDescription(missing)}. These frames still have timestamps and text/coordinate feedback; verify visually from the source video or re-export JSON with screenshots.` });
  }
  return content;
}

function formatRectangle(r) {
  if (!r) return '?';
  return `(${r.x1}, ${r.y1}) ${r.x2 - r.x1}x${r.y2 - r.y1}`;
}

function formatVideoSource(rectangle) {
  if (!rectangle) return 'Global object (no source)';
  if (rectangle.x1 === rectangle.x2 && rectangle.y1 === rectangle.y2) {
    return `Source point(${rectangle.x1}, ${rectangle.y1})`;
  }
  return `Source region${formatRectangle(rectangle)}`;
}

// 把反馈 JSON 摘要成紧凑文本，坐标与 schema 语义保持一致。
// 支持两种格式：0.9.0 面向对象格式（objects）与旧版动作格式（annotations+changes）。
function summarizeFeedback(feedback, feedbackPath) {
  if (isImageSetFeedback(feedback)) {
    validateImageSetFeedback(feedback);
    const lines = [`Image-set feedback file: ${feedbackPath}`, `${feedback.set.pageCount} pages total; ${feedback.pages.length} annotated. Process only pages[]; other pageIndex entries are context.`];
    for (const note of feedback.groupNotes) lines.push(`Group ${note.number}: ${note.text}`);
    for (const [offset,page] of feedback.pages.entries()) lines.push(`Page ${page.index}: ${page.name} (id=${page.id})`, summarizeFeedback(page.feedback, `${feedbackPath} → pages[${offset}]`));
    const result = lines.join('\n');
    return result.length > 24000 ? result.slice(0,24000) + '\nSummary truncated; read all pages[] and groupNotes in the feedback JSON.' : result;
  }

  if (isVideoFeedback(feedback)) return summarizeVideoFeedback(feedback, feedbackPath);
  const versioned = validateImageFeedbackMetadata(feedback);
  const lines = [];
  const entries=Array.isArray(feedback.objects)?feedbackObjectEntries(feedback.objects,feedback.schemaVersion):null;
  const objects = entries?.map(entry=>entry.object)||null;
  const annotations = Array.isArray(feedback.annotations) ? feedback.annotations : [];
  const changes = Array.isArray(feedback.changes) ? feedback.changes : [];
  lines.push(`Feedback file: ${feedbackPath}`);
  if (versioned) {
    lines.push(`Feedback type: ${feedback.schemaVersion}, exported by: ${feedback.tool.name} ${feedback.tool.version}` +
      (feedback.exportedAt ? `, exported at: ${feedback.exportedAt}` : ''));
  }
  if (feedback.capture !== undefined) lines.push(captureSummary(feedback.capture));
  if (objects) {
    const noteCount = objects.reduce(
      (n, o) => n + (Array.isArray(o.annotations) ? o.annotations.length : 0), 0);
    const moveCount = objects.reduce(
      (n, o) => n + (o.movement?1:Array.isArray(o.movements) ? o.movements.length : 0), 0);
    lines.push(`Object count: ${objects.length}, Annotation count: ${noteCount}, Movement count: ${moveCount}, Includes original image: ${hasFeedbackImage(feedback.image) ? 'yes' : 'no'}`);
    if (isRecord(feedback.image)) {
      lines.push(`Image: mode=${feedback.image.mode}, ${feedback.image.mimeType}, ${feedback.image.width}x${feedback.image.height}, devicePixelRatio=${feedback.image.devicePixelRatio}, sha256=${feedback.image.sha256}`);
      if (feedback.image.file) lines.push(`imageFile: ${path.resolve(path.dirname(feedbackPath), feedback.image.file)}`);
      if (feedback.image.preview) lines.push(`previewFile: ${path.resolve(path.dirname(feedbackPath), feedback.image.preview)}`);
    }
    lines.push('Coordinate system: image pixels, origin top-left; annotations refer to the adjusted canvas (annotationSpace=result). Rectangle bottom-right edges are exclusive; width and height are x2-x1 and y2-y1. Do not treat coordinates as screen or CSS pixels.');
    if (objects.length) {
      lines.push('Objects (source=source region, movements=final positions, annotations=change requests):');
      const objectAnnotations = numberedAnnotations(objects);
      objects.forEach((o, i) => {
        const objectLabel = `${entries[i].path}${o.id === undefined ? '' : ` (id=${o.id})`}`;
        if (o.kind==='point') {
          lines.push(`  ${objectLabel} Point(${o.point.x}, ${o.point.y})`);
        } else if (o.source) {
          lines.push(`  ${objectLabel} Source region${formatRectangle(o.source)}`);
        } else {
          lines.push(`  ${objectLabel} Global object (no source)`);
        }
        const recognizedText = recognizedTextSummary(o);
        if (recognizedText) lines.push(recognizedText);
        (Array.isArray(o.movements) ? o.movements : []).forEach((m, j) => {
          lines.push(`      Movement #${j}: -> ${formatRectangle(m.to)}`);
        });
        if (o.movement||o.result) lines.push(resultSummary(o));
        objectAnnotations[i].forEach(({ number, text }) => {
          lines.push(`      Annotation #${number}: ${text}`);
        });
      });
    } else {
      lines.push('The user submitted no objects this round (valid; do not invent change requests).');
    }
    return lines.join('\n');
  }
  lines.push(`Annotation count: ${annotations.length}, Layout change count: ${changes.length}, Includes original image: ${feedback.image ? 'yes' : 'no'}`);
  lines.push('Coordinate system: image pixels, origin top-left; annotations refer to the adjusted canvas (annotationSpace=result). Rectangle bottom-right edges are exclusive; width and height are x2-x1 and y2-y1. Do not treat coordinates as screen or CSS pixels.');
  if (annotations.length) {
    lines.push('Annotations:');
    annotations.forEach((a, i) => {
      let loc = 'Global note';
      if (a.point) loc = `Point(${a.point.x}, ${a.point.y})`;
      else if (a.rectangle) loc = `Region ${formatRectangle(a.rectangle)}`;
      else if (typeof a.change === 'number') loc = `Linked change #${a.change}`;
      lines.push(`  [${i}] ${loc}: ${a.text}`);
    });
  }
  if (changes.length) {
    lines.push('Layout changes (from=source region -> to=final region):');
    changes.forEach((c, i) => {
      lines.push(`  [${i}] ${formatRectangle(c.from)} -> ${formatRectangle(c.to)}`);
    });
  }
  if (!annotations.length && !changes.length) {
    lines.push('The user submitted no annotations or layout changes this round (valid; do not invent change requests).');
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------- 非阻塞标注会话

// annotate_start 在后台保留 CLI 子进程，annotate_poll 按会话 ID 查询结果。
// 会话只存在于连接器进程内；连接器重启后旧会话 ID 失效（会明确报错，不静默重来）。
const SESSIONS = new Map();
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
let sessionSeq = 0;
let activeSessionId = null;

function newSessionId() {
  sessionSeq += 1;
  return `s${sessionSeq}-${Math.random().toString(36).slice(2, 8)}`;
}

// 清理已结束且超过 TTL 的会话，避免长期运行累积。
function reapSessions() {
  const now = Date.now();
  for (const [id, s] of SESSIONS) {
    if (s.state === 'finished' && now - s.finishedAt > SESSION_TTL_MS) SESSIONS.delete(id);
  }
}

function runningSession() {
  for (const s of SESSIONS.values()) {
    if (s.state === 'running') return s;
  }
  return null;
}

function startSessionWithCli(cliArgs, outputPath, p) {
  const timeoutSeconds = clampTimeout(p.timeoutSeconds);
  let child;
  try {
    child = trackCliChild(spawn(CLI.path, cliArgs, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }));
  } catch (err) {
    return { error: `Could not start edithere-cli: ${String(err?.message || err)}` };
  }
  const id = newSessionId();
  const session = {
    id,
    child,
    outputPath,
    includeImage: Boolean(p.includeImage),
    pageContext: p.pageContext?.trim(),
    timeoutSeconds,
    state: 'running',
    exitCode: null,
    stdout: '',
    stderr: '',
    timedOut: false,
    startedAt: Date.now(),
    finishedAt: 0,
    resultContent: null,
  };
  captureCliOutput(child, session);
  child.on('error', (err) => {
    session.state = 'finished';
    session.exitCode = -1;
    session.stderr += String(err?.message || err);
    session.finishedAt = Date.now();
  });
  child.on('close', (code) => {
    session.state = 'finished';
    session.exitCode = code ?? -1;
    session.finishedAt = Date.now();
    clearTimeout(session.timer);
  });
  session.timer = setTimeout(() => {
    session.timedOut = true;
    child.kill('SIGKILL');
  }, (timeoutSeconds + 60) * 1000);
  session.timer.unref?.();
  SESSIONS.set(id, session);
  activeSessionId = id;
  return { session };
}

function annotationCaptureTarget(p) {
  if (p.imagePath === undefined) return captureTargetArgs(p);
  if (p.source !== undefined || p.window !== undefined || p.windowId !== undefined) {
    throw new McpError(-32602, 'imagePath cannot be combined with capture parameters source, window, or windowId.');
  }
  return null;
}

function annotationArgs(p, capture) {
  return [
    ...(capture ? ['capture', '--annotate', ...capture.sourceArgs] : ['annotate', p.imagePath]),
    '--timeout', String(clampTimeout(p.timeoutSeconds)),
    ...feedbackImageCliArgs(p),
    ...pageContextCliArgs(p),
  ];
}

function startAnnotationContent(p, capture) {
  const cliArgs = annotationArgs(p, capture);
  const existing = runningSession();
  if (existing) {
    return {
      content: [{
        type: 'text',
        text: `An annotation session is already in progress; not starting another.\nSession ID: ${existing.id}\nCall edithere_annotate_poll first (sessionId=${existing.id}). If the user abandoned this round, have them finish the EditHere window before starting again.`,
      }],
      isError: false,
    };
  }
  reapSessions();
  const outputPath = makeOutputPath(p.outputDir, capture ? 'capture-annotate' : 'annotate');
  const started = startSessionWithCli([...cliArgs, '--output', outputPath], outputPath, p);
  if (started.error) {
    return { content: [{ type: 'text', text: started.error }], isError: true };
  }
  const s = started.session;
  return {
    content: [{
      type: 'text',
      text: `${capture ? 'Screenshot annotation session' : 'Annotation session'} started.\nSession ID: ${s.id}\nHave the user annotate or adjust in EditHere, click Finish and return to AI at the top, then call edithere_annotate_poll with sessionId="${s.id}". You may handle other work while waiting; do not start duplicate annotations.\nFeedback file: ${s.outputPath}\nWait limit: ${s.timeoutSeconds} s`,
    }],
    isError: false,
  };
}

function captureTargetArgs(p) {
  const source = p.source ?? (p.window !== undefined || p.windowId !== undefined ? 'window' : 'interactive');
  if (!['interactive', 'screen', 'window'].includes(source)) {
    throw new McpError(-32602, `source must be interactive, screen, or window; got ${String(source)}.`);
  }
  if (p.window !== undefined && (typeof p.window !== 'string' || !p.window.trim())) {
    throw new McpError(-32602, 'window must be a non-empty window title or process query string.');
  }
  if (p.windowId !== undefined && (!/^\d+$/.test(String(p.windowId).trim()) || BigInt(String(p.windowId).trim()) <= 0n)) {
    throw new McpError(-32602, 'windowId must be a positive integer window handle.');
  }
  if (p.window !== undefined && p.windowId !== undefined) {
    throw new McpError(-32602, 'window and windowId cannot both be set.');
  }
  if (source !== 'window' && (p.window !== undefined || p.windowId !== undefined)) {
    throw new McpError(-32602, `source="${source}" cannot be mixed with window or windowId.`);
  }
  if (source === 'window' && p.window === undefined && p.windowId === undefined) {
    throw new McpError(-32602, 'source="window" requires window or windowId.');
  }
  if (p.annotate !== undefined && typeof p.annotate !== 'boolean') {
    throw new McpError(-32602, 'annotate must be a boolean.');
  }
  const sourceArgs = source === 'screen'
    ? ['--screen']
    : source === 'window'
      ? (p.windowId !== undefined ? ['--window-id', String(p.windowId).trim()] : ['--window', p.window.trim()])
      : [];
  return { source, annotate: p.annotate ?? (source === 'interactive'), sourceArgs };
}

function pendingSessionContent(session) {
  const waited = Math.round((Date.now() - session.startedAt) / 1000);
  return {
    content: [{
      type: 'text',
      text: `Annotation session still waiting for user submission.\nSession ID: ${session.id}\nWaited: ${waited} s (limit ${session.timeoutSeconds} s)\nFeedback file: ${session.outputPath}\nConfirm the user clicked Finish and return to AI at the top in EditHere, then call edithere_annotate_poll again with the same sessionId. You may handle other work while waiting; do not start another annotate.`,
    }],
    isError: false,
  };
}

function finishSessionContent(session) {
  if (!session.resultContent) {
    const r = {
      exitCode: session.exitCode,
      json: parseCliJson(session.stdout),
      stdout: session.stdout,
      stderr: session.stderr,
      timedOut: session.timedOut,
      error: session.error,
    };
    const body = annotateResultToContent(r, session.outputPath, { includeImage: session.includeImage, recoverCompletedFeedback: true });
    const prefix = { type: 'text', text: `Session ${session.id} finished.` };
    session.resultContent = { content: [prefix, ...body.content], isError: body.isError };
  }
  return session.resultContent;
}

// ---------------------------------------------------------------- MCP 工具定义

const FEEDBACK_NOTE = 'Returns a structured feedback summary. Video feedback includes per-frame timestamps, coordinates, and change requests; identical coordinates at different times stay separate. Default imageMode=file stores originals/frame screenshots as files beside the JSON—keep them together. imageMode=embedded uses data URLs; none keeps metadata only. preview can save a lossless annotated PNG path in image.preview. includeImage only controls images attached to the tool result (max 8 for video), not the saved format.';

const FEEDBACK_IMAGE_PROPERTIES = {
  imageMode: { type: 'string', enum: ['file', 'embedded', 'none'], default: 'file', description: 'How screenshots are stored: file = sibling attachment (default), embedded = data URL, none = metadata only' },
  preview: { type: 'boolean', default: false, description: 'Also save a lossless annotated PNG preview; path recorded in image.preview' },
  noImage: { type: 'boolean', description: 'Legacy alias; true equals imageMode=none and conflicts with other explicit imageMode values' },
};

const PAGE_CONTEXT_PROPERTY = { type: 'string', minLength: 1, pattern: '\\S',
  description: 'Optional page label (caller-supplied, not vision-inferred). Trimmed length up to 500 UTF-16 code units; written to capture.page with pageSource=agent' };

function pageContextCliArgs(p) {
  if (p.pageContext === undefined) return [];
  if (typeof p.pageContext !== 'string' || !p.pageContext.trim() || p.pageContext.trim().length > 500 || p.pageContext.includes('\0')) {
    throw new McpError(-32602, 'pageContext must be a non-empty page description up to 500 characters.');
  }
  return ['--page-context', p.pageContext.trim()];
}

function feedbackImageCliArgs(p) {
  if (p.imageMode !== undefined && !['file', 'embedded', 'none'].includes(p.imageMode)) throw new McpError(-32602, 'imageMode must be file, embedded, or none.');
  for (const key of ['noImage', 'preview', 'includeImage']) {
    if (p[key] !== undefined && typeof p[key] !== 'boolean') throw new McpError(-32602, `${key} must be a boolean.`);
  }
  if (p.noImage && p.imageMode !== undefined && p.imageMode !== 'none') throw new McpError(-32602, 'noImage=true conflicts with an explicit imageMode.');
  const mode = p.noImage ? 'none' : p.imageMode || 'file';
  return [...(mode === 'embedded' ? ['--embed-image'] : mode === 'none' ? ['--no-image'] : []), ...(p.preview ? ['--preview'] : [])];
}

const CAPTURE_TARGET_PROPERTIES = {
  source: { type: 'string', enum: ['interactive', 'screen', 'window'], description: 'With window or windowId defaults to that window; otherwise interactive captures the screen under the cursor and opens annotation UI' },
  window: { type: 'string', description: 'Case-insensitive match on window title or process name' },
  windowId: { type: 'string', description: 'Numeric window handle/ID (mutually exclusive with window)' },
};
const ANNOTATION_PATH_PROPERTY = { type: 'string', description: 'Absolute path to an existing image, video, or .edithere project; omit for capture targets (exclusive with source/window/windowId)' };

const TOOLS = [
  {
    name: 'edithere_status',
    description: 'Check local EditHere desktop app and document status without starting the GUI. Use before starting annotation.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'edithere_open',
    description: 'Open an image, video, or .edithere project in EditHere for viewing only (no Finish and return to AI). To collect feedback use edithere_annotate_start; omit imagePath to capture the screen under the cursor.',
    inputSchema: {
      type: 'object',
      required: ['imagePath'],
      properties: {
        imagePath: { type: 'string', description: 'Absolute path to image (PNG/JPEG/WebP/BMP), video (MP4/MOV/WebM, etc.), or .edithere project; parameter name kept as imagePath for compatibility' },
        pageContext: PAGE_CONTEXT_PROPERTY,
      },
      additionalProperties: false,
    },
  },
  {
    name: 'edithere_capture',
    description: 'With no args or source="interactive", capture the screen under the cursor, open annotation UI, and return sessionId for edithere_annotate_poll. annotate=false opens the manual capture overlay. source="screen" or "window" saves a lossless PNG in the background; annotate=true starts an annotation session.',
    inputSchema: {
      type: 'object',
      properties: {
        ...CAPTURE_TARGET_PROPERTIES,
        annotate: { type: 'boolean', description: 'Default true for interactive, false for screen/window. When true, returns sessionId for edithere_annotate_poll' },
        timeoutSeconds: { type: 'number', description: 'Max seconds to wait for user submit when annotate=true, 1–86400, default 1800' },
        pageContext: PAGE_CONTEXT_PROPERTY,
        ...FEEDBACK_IMAGE_PROPERTIES,
        includeImage: { type: 'boolean', description: 'When true, attach the PNG original in the result' },
        outputDir: { type: 'string', description: 'Output directory (default: system temp edithere-feedback / edithere-captures)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'edithere_windows',
    description: 'Read-only list of visible desktop windows (id, pid, title, appName, bounds, minimized), excluding EditHere, for disambiguation or windowId capture.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'edithere_annotate',
    description: `Start an EditHere annotation session and block until the user clicks Finish and return to AI, then return structured feedback (text, coordinates, layout changes; video adds frame timestamps). imagePath opens existing media; omit for screen/window capture. Blocks until submit, cancel, or timeout (default 1800s). Prefer non-blocking edithere_annotate_start. Exit code 4 when busy. Cancel/timeout is not feedback—do not retry over prior results. ${FEEDBACK_NOTE}`,
    inputSchema: {
      type: 'object',
      properties: {
        imagePath: ANNOTATION_PATH_PROPERTY,
        ...CAPTURE_TARGET_PROPERTIES,
        timeoutSeconds: { type: 'number', description: 'Max seconds to wait for user submit, 1–86400, default 1800' },
        pageContext: PAGE_CONTEXT_PROPERTY,
        ...FEEDBACK_IMAGE_PROPERTIES,
        includeImage: { type: 'boolean', description: 'When true, attach originals or frame screenshots in the tool result (max 8 with timestamps; rest remain in JSON)' },
        outputDir: { type: 'string', description: 'Feedback JSON output directory (default system temp edithere-feedback)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'edithere_annotate_start',
    description: `Preferred when collecting feedback. With no args, capture the screen under the cursor and return a session ID immediately for edithere_annotate_poll. Optional capture target or imagePath for existing media/projects. Video pauses on the target frame before annotation. Only one annotation session at a time. Cancel/timeout is not feedback—do not retry over prior results. ${FEEDBACK_NOTE}`,
    inputSchema: {
      type: 'object',
      properties: {
        imagePath: ANNOTATION_PATH_PROPERTY,
        ...CAPTURE_TARGET_PROPERTIES,
        timeoutSeconds: { type: 'number', description: 'Max seconds to wait for user submit, 1–86400, default 1800' },
        pageContext: PAGE_CONTEXT_PROPERTY,
        ...FEEDBACK_IMAGE_PROPERTIES,
        includeImage: { type: 'boolean', description: 'When true, attach originals or frame screenshots after completion (max 8 with timestamps; rest remain in JSON)' },
        outputDir: { type: 'string', description: 'Feedback JSON output directory (default system temp edithere-feedback)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'edithere_annotate_poll',
    description: `Poll a session started by edithere_annotate_start. While waiting, returns elapsed seconds; after Finish and return to AI, returns the same structured summary as edithere_annotate. Omit sessionId to poll the active session. After a connector restart, old session IDs are invalid—read the feedback file path from the start response before restarting. ${FEEDBACK_NOTE}`,
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string', description: 'Session ID from edithere_annotate_start; omit to poll the active session' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'edithere_export',
    description: `Offline export of a saved .edithere project, image, or valid feedback JSON to feedback JSON without user input. Video projects export saved annotated frames without requiring the source video file; annotate new video via edithere_annotate_start first. ${FEEDBACK_NOTE}`,
    inputSchema: {
      type: 'object',
      required: ['imagePath'],
      properties: {
        imagePath: { type: 'string', description: 'Absolute path to .edithere project, image, or valid image/video feedback JSON' },
        ...FEEDBACK_IMAGE_PROPERTIES,
        includeImage: { type: 'boolean', description: '为 true 时工具结果附原图或视频帧截图（最多 8 张并标明对应时间；其余截图仍保留于 JSON）' },
        outputDir: { type: 'string', description: '反馈 JSON 输出目录（默认系统临时目录下的 edithere-feedback）' },
      },
      additionalProperties: false,
    },
  },
];

// ---------------------------------------------------------------- 工具实现

// 参数校验：必填的图片/项目路径缺失时给出明确原因，不把 undefined 透给 CLI。
function requirePathArg(p, name = 'imagePath') {
  const value = p[name];
  if (typeof value !== 'string' || !value.trim()) {
    return {
      content: [{
        type: 'text',
        text: `Missing required parameter ${name}: path to an image, video, or .edithere project file. Prefer an absolute path.`,
      }],
      isError: true,
    };
  }
  return null;
}

// EditHere 程序缺失是市场用户最常遇到的失败，给出可执行的安装/指定路径指引。
const INSTALL_HINT = [
  'EditHere is a locally installed desktop app. Installing this connector alone does not install the app.',
  'Install: download from https://github.com/Inginnng/EditHere/releases/latest (setup.exe on Windows, DMG on macOS).',
  'If installed elsewhere, set EDITHERE_CLI to the absolute path of edithere-cli:',
  '  Windows 默认 %LOCALAPPDATA%\\Programs\\EditHere\\edithere-cli.exe',
  '  macOS 默认 /Applications/EditHere.app/Contents/MacOS/edithere-cli',
].join('\n');

// CLI 定位失败时统一报错，避免 spawn 失败被误读成文件或桌面问题。
function cliUnavailableContent() {
  return {
    content: [{
      type: 'text',
      text: `edithere-cli is unavailable; this call cannot run.\nCLI resolution source: ${CLI.source}\n${CLI.error}\n\n${INSTALL_HINT}`,
    }],
    isError: true,
  };
}

async function toolCall(name, args, notifyProgress) {
  const p = args || {};
  if (CLI.error) return cliUnavailableContent();
  switch (name) {
    case 'edithere_status': {
      const r = await runCli(['status']);
      return statusContent(r);
    }
    case 'edithere_open': {
      const invalid = requirePathArg(p);
      if (invalid) return invalid;
      const r = await runCli(['open', p.imagePath, ...pageContextCliArgs(p)]);
      return cliResultToContent(r);
    }
    case 'edithere_windows': {
      const r = await runCli(['windows']);
      return cliResultToContent(r);
    }
    case 'edithere_capture': {
      const capture = captureTargetArgs(p);
      const { source, annotate, sourceArgs } = capture;
      if (!annotate) {
        if (p.pageContext !== undefined || p.timeoutSeconds !== undefined || p.imageMode !== undefined || p.noImage !== undefined || p.preview !== undefined) {
          throw new McpError(-32602, 'pageContext, timeoutSeconds, imageMode, noImage, and preview are only valid when annotate=true.');
        }
        if (source === 'interactive') {
          const r = await runCli(['capture']);
          return cliResultToContent(r);
        }
        const pngPath = makeCapturePngPath(p.outputDir);
        const r = await runCli(['capture', '--output', pngPath, ...sourceArgs]);
        if (!cliSucceeded(r)) return cliResultToContent(r);
        const result = cliResultToContent(r);
        const actualPath = typeof r.json?.output === 'string' ? r.json.output : pngPath;
        if (p.includeImage && fs.existsSync(actualPath)) {
          try {
            const stat = fs.statSync(actualPath);
            if (stat.isFile() && stat.size <= 20 * 1024 * 1024) {
              const bytes = fs.readFileSync(actualPath);
              result.content.push({ type: 'image', data: bytes.toString('base64'), mimeType: 'image/png' });
            }
          } catch {
            /* ignore attachment read error */
          }
        }
        return result;
      }

      return startAnnotationContent(p, capture);
    }
    case 'edithere_annotate': {
      const capture = annotationCaptureTarget(p);
      const invalid = !capture && requirePathArg(p);
      if (invalid) return invalid;
      const timeoutSeconds = clampTimeout(p.timeoutSeconds);
      const cliArgs = annotationArgs(p, capture);
      const output = makeOutputPath(p.outputDir, capture ? 'capture-annotate' : 'annotate');
      cliArgs.push('--output', output);
      notifyProgress?.(capture ? 'Waiting for the user to capture and finish annotating in EditHere…'
        : `Opened ${path.basename(p.imagePath)}; waiting for the user to finish annotating in EditHere…`);
      const r = await runCli(cliArgs, {
        timeoutMs: (timeoutSeconds + 60) * 1000,
        onWaiting: () => notifyProgress?.('Still waiting for the user to click Finish and return to AI in EditHere…'),
      });
      return annotateResultToContent(r, output, { ...p, recoverCompletedFeedback: true });
    }
    case 'edithere_annotate_start': {
      const capture = annotationCaptureTarget(p);
      const invalid = !capture && requirePathArg(p);
      if (invalid) return invalid;
      return startAnnotationContent(p, capture);
    }
    case 'edithere_annotate_poll': {
      let id = typeof p.sessionId === 'string' ? p.sessionId.trim() : '';
      if (!id) id = activeSessionId || '';
      if (!id) {
        return {
          content: [{ type: 'text', text: 'No annotation session is in progress. Start one with edithere_annotate_start first.' }],
          isError: false,
        };
      }
      const session = SESSIONS.get(id);
      if (!session) {
        return {
          content: [{
            type: 'text',
            text: `Session ${id} not found: the connector process may have restarted and session state was dropped. The feedback file may already be complete; first use file tools to read the feedback file path returned by edithere_annotate_start or an earlier poll, verify the full JSON, and recover this round's results. Do not immediately start a new annotation. If the file is missing or incomplete, use edithere_status and any edits the user kept before deciding next steps.`,
          }],
          isError: true,
        };
      }
      if (session.state === 'running') return pendingSessionContent(session);
      return finishSessionContent(session);
    }
    case 'edithere_export': {
      const invalid = requirePathArg(p);
      if (invalid) return invalid;
      const output = makeOutputPath(p.outputDir, 'export');
      const cliArgs = ['export', p.imagePath, '--output', output];
      cliArgs.push(...feedbackImageCliArgs(p));
      const r = await runCli(cliArgs, { timeoutMs: 120_000 });
      return annotateResultToContent(r, output, { includeImage: p.includeImage });
    }
    default:
      throw new McpError(-32602, `Unknown tool: ${name}`);
  }
}

// status 结果附带连接器信息与实际使用的 CLI，便于排查"用了哪一份 CLI"。
function statusContent(r) {
  const ok = cliSucceeded(r);
  if (!ok) return cliResultToContent(r);
  const body = {
    ...r.json,
    connector: { name: SERVER_NAME, version: SERVER_VERSION, cli: CLI.path, cliSource: CLI.source },
  };
  return { content: [{ type: 'text', text: JSON.stringify(body, null, 2) }], isError: false };
}

function clampTimeout(t) {
  const n = Number(t);
  if (!Number.isFinite(n)) return 1800;
  return Math.min(86400, Math.max(1, Math.round(n)));
}

function cliErrorText(r) {
  const code = r.error?.code || r.json?.error?.code;
  const message = r.error?.message || r.json?.error?.message;
  const hint = EXIT_CODE_HINTS[r.exitCode];
  const parts = [`edithere-cli exit code ${r.exitCode}`];
  if (r.timedOut) parts.push('Connector timed out waiting for the CLI and terminated the process.');
  if (code) parts.push(`error.code=${code}`);
  if (message) parts.push(message);
  if (hint) parts.push(`Hint: ${hint}`);
  parts.push(`CLI: ${CLI.path} (source: ${CLI.source})`);
  if (!r.json && r.stderr?.trim()) parts.push(`stderr: ${r.stderr.trim().slice(0, 500)}`);
  return parts.join('\n');
}

// CLI 一行 JSON 结果 → MCP content
function cliSucceeded(r) {
  return r.exitCode === 0 && !r.timedOut && !r.error && r.json?.ok === true;
}

function cliResultToContent(r) {
  const ok = cliSucceeded(r);
  const body = r.json
    ? JSON.stringify(r.json, null, 2)
    : (r.stdout || r.stderr || '(no output)').trim();
  return {
    content: [{
      type: 'text',
      text: ok ? body : `Command did not complete successfully.\n${cliErrorText(r)}\n\nRaw output:\n${body}`,
    }],
    isError: !ok,
  };
}

// annotate/export 结果 → 反馈摘要（+可选原图）
function annotateResultToContent(r, outputPath, p) {
  const ok = cliSucceeded(r);
  // Only annotation callers opt into recovery. Rejections, cancellation and
  // timeouts must retain their original meaning even if a file happens to exist.
  const rejectedExit = [2, 4, 5, 6, 7, 8].includes(r.exitCode);
  const rejectedResult = ['cancelled', 'timeout'].includes(r.json?.error?.code);
  const responseLost = r.json?.ok === false && r.json.error?.code === 'connection_error'
    && r.json.connection?.phase === 'response';
  const sameOutput = typeof r.json?.output === 'string'
    && (process.platform === 'win32'
      ? path.resolve(r.json.output).toLowerCase() === path.resolve(outputPath).toLowerCase()
      : path.resolve(r.json.output) === path.resolve(outputPath));
  const recover = !ok && p.recoverCompletedFeedback && !r.timedOut && !r.error && !rejectedExit && !rejectedResult
    && (!r.json || responseLost || (r.json.ok === true && sameOutput));
  if (!ok && !recover) return cliResultToContent(r);

  const content = [];
  let feedback = null;
  let verifiedImages = [];
  try {
    const file = fs.lstatSync(outputPath);
    if (!file.isFile()) throw new Error('Feedback path is not a regular file.');
    if (file.size > MAX_FEEDBACK_FILE_BYTES) {
      throw new Error('Feedback file exceeds the connector 512 MiB read limit. Split the annotation project or compress frame screenshots.');
    }
    feedback = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    if (!isRecord(feedback)) throw new Error('Feedback JSON top level must be an object.');
    if (isImageSetFeedback(feedback)) {
      validateImageSetFeedback(feedback);
      let budget=MAX_VIDEO_RESULT_IMAGE_CHARS,attached=0;
      verifiedImages=feedback.pages.map(page=>{const verified=readFeedbackImage(page.feedback.image,outputPath,Boolean(p.includeImage)&&attached<MAX_VIDEO_RESULT_IMAGES,budget);budget-=verified.content?.data.length||0;if(verified.content)attached++;return verified;});
    }
    else if (isVideoFeedback(feedback)) {
      validateVideoFeedback(feedback);
      if (recover) feedback.frames.forEach((frame) => validateImageRecoveryFeedback(frame.feedback));
      let imageBudget = MAX_VIDEO_RESULT_IMAGE_CHARS;
      let attachedImages = 0;
      verifiedImages = feedback.frames.map((frame) => {
        const verified = readFeedbackImage(frame.feedback.image, outputPath, Boolean(p.includeImage) && attachedImages < MAX_VIDEO_RESULT_IMAGES, imageBudget);
        imageBudget -= verified.content?.data.length || 0;
        if (verified.content) attachedImages += 1;
        return verified;
      });
    } else if (feedback.video !== undefined || feedback.frames !== undefined) {
      throw new Error(`Unsupported video feedback version: ${String(feedback.schemaVersion || 'unspecified')}; video-feedback-1 is required.`);
    } else if (validateImageFeedbackMetadata(feedback) || recover || isRecord(feedback.image) || feedback.capture !== undefined
        || Array.isArray(feedback.objects) && feedback.objects.some((object) => isRecord(object) && (Object.hasOwn(object, 'recognizedText') || Object.hasOwn(object, 'ocrtext')))) {
      // Screenshot text requires a versioned format. A successful legacy receipt
      // must not bypass validation for either old metadata or compact strings.
      validateImageRecoveryFeedback(feedback);
    }
    if (!isVideoFeedback(feedback) && !isImageSetFeedback(feedback)) verifiedImages = [readFeedbackImage(feedback.image, outputPath, Boolean(p.includeImage))];
  } catch (error) {
    if (recover) {
      const failure = cliResultToContent(r);
      failure.content.push({ type: 'text', text: `Could not recover this round's results from the feedback file: ${outputPath}\n${String(error?.message || error)}\nKeep your edits in EditHere, verify the file state, then decide next steps.` });
      return failure;
    }
    return {
      content: [{ type: 'text', text: `Command receipt succeeded but the feedback file could not be read or parsed: ${outputPath}\n${String(error?.message || error)}` }],
      isError: true,
    };
  }
  if (recover) content.push({ type: 'text', text: "CLI completion receipt interrupted; recovered results from the complete valid feedback file at this round's output path. This only confirms the feedback file was saved, not that the desktop app is still running." });
  content.push({ type: 'text', text: summarizeFeedback(feedback, outputPath) });
  if (p.includeImage && isImageSetFeedback(feedback)) {
    let attached=0;
    for(const [offset,page] of feedback.pages.entries()){
      const contentImage=verifiedImages[offset]?.content;
      if(contentImage&&attached<8){content.push({type:'text',text:`Page ${page.name} (id=${page.id})`},contentImage);attached++;}
    }
    if(attached<feedback.pages.length)content.push({type:'text',text:'Read remaining pages[].feedback.image in the feedback JSON; file-mode images sit beside the JSON.'});
  } else if (p.includeImage) {
    if (isVideoFeedback(feedback)) content.push(...videoImageContents(feedback, outputPath, verifiedImages));
    else {
      const imageContent = verifiedImages[0]?.content;
      if (imageContent) content.push(imageContent);
      else content.push({ type: 'text', text: verifiedImages[0]?.omitted ? 'Original image exceeds tool attachment size; read it via the image index in the feedback JSON.' : 'Feedback does not include the original image (none mode keeps metadata only).' });
    }
  }
  return { content, isError: false };
}

// ---------------------------------------------------------------- MCP 框架

class McpError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function writeMessage(obj) {
  if (closing) return;
  process.stdout.write(JSON.stringify(obj) + '\n');
}

function reply(id, result) {
  writeMessage({ jsonrpc: '2.0', id, result });
}

function replyError(id, code, message) {
  writeMessage({ jsonrpc: '2.0', id, error: { code, message } });
}

function toolDef(t) {
  return {
    name: t.name,
    description: t.description,
    inputSchema: t.inputSchema,
  };
}

async function handleRequest(msg) {
  const { id, method, params } = msg;
  switch (method) {
    case 'initialize':
      reply(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
      });
      return;
    case 'ping':
      reply(id, {});
      return;
    case 'tools/list':
      reply(id, { tools: TOOLS.map(toolDef) });
      return;
    case 'tools/call': {
      const name = params?.name;
      const args = params?.arguments || {};
      const progressToken = params?._meta?.progressToken;
      const notifyProgress = (message) => {
        if (progressToken === undefined) return;
        writeMessage({
          jsonrpc: '2.0',
          method: 'notifications/progress',
          params: { progressToken, message },
        });
      };
      try {
        if (!TOOLS.some((t) => t.name === name)) {
          throw new McpError(-32602, `Unknown tool: ${name}`);
        }
        const result = await toolCall(name, args, notifyProgress);
        reply(id, result);
      } catch (err) {
        if (err instanceof McpError) {
          replyError(id, err.code, err.message);
        } else {
          reply(id, {
            content: [{ type: 'text', text: `Tool execution error: ${String(err?.stack || err)}` }],
            isError: true,
          });
        }
      }
      return;
    }
    default:
      if (id !== undefined) replyError(id, -32601, `Method does not exist: ${method}`);
  }
}

async function main() {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(`EditHere MCP connector v${SERVER_VERSION}\nCLI: ${CLI.path} (source: ${CLI.source})\nstdio MCP server for images, videos, and .edithere video projects. Video feedback returns per-frame timestamps, coordinates, and annotations, with optional frame screenshots.\nTools: ${TOOLS.map((t) => t.name).join(', ')}\n`);
    process.exit(0);
  }
  process.stderr.write(`[edithere-mcp] CLI: ${CLI.path} (source: ${CLI.source})${CLI.error ? ' — unavailable' : ''}\n`);
  process.once('exit', terminateCliChildren);
  process.once('SIGINT', () => process.exit(0));
  process.once('SIGTERM', () => process.exit(0));
  process.stdout.on('error', (err) => {
    if (err.code === 'EPIPE') process.exit(0);
    else throw err;
  });
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  try {
    for await (const line of rl) {
      const t = line.trim();
      if (!t) continue;
      let msg;
      try {
        msg = JSON.parse(t);
      } catch {
        replyError(null, -32700, 'Message is not valid JSON.');
        continue;
      }
      if (!msg || Array.isArray(msg) || typeof msg !== 'object'
          || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
        replyError(null, -32600, 'Message is not a valid JSON-RPC request.');
        continue;
      }
      // Keep long annotation requests from blocking status and polling calls.
      handleRequest(msg).catch((err) => {
        if (msg.id !== undefined) replyError(msg.id, -32603, String(err?.message || err));
      });
    }
  } finally {
    // Host disconnects must cancel waiting CLI sessions as well; otherwise the
    // orphan CLI keeps the GUI busy until its annotation timeout expires.
    terminateCliChildren();
  }
}

// Keep the transport entry point separate from the helpers so their real child
// processes can be covered by Node's built-in test runner.
export { runCli, cliResultToContent, statusContent, annotateResultToContent, summarizeFeedback, feedbackImageCliArgs, pageContextCliArgs, captureTargetArgs, TOOLS, toolCall, main };

if (process.argv[1]
    && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main().catch((err) => {
    process.stderr.write(`[edithere-mcp] fatal: ${String(err?.stack || err)}\n`);
    process.exit(1);
  });
}
