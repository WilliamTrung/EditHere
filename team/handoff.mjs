import fs from 'node:fs';
import path from 'node:path';

const MIME_EXT = {png: 'png', jpeg: 'jpg', jpg: 'jpg', webp: 'webp', gif: 'gif', bmp: 'bmp'};

function extensionFromDataUrl(dataUrl) {
  const match = /^data:image\/([a-z]+);base64,/i.exec(dataUrl);
  if (!match) return 'png';
  const mime = match[1].toLowerCase();
  return MIME_EXT[mime] || 'png';
}

function decodeEmbedded(dataUrl) {
  const match = /^data:image\/([a-z]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match || match[2].length % 4 !== 0) throw new Error('Invalid embedded image data URL.');
  return {ext: MIME_EXT[match[1].toLowerCase()] || 'png', buffer: Buffer.from(match[2], 'base64')};
}

function collectNotes(feedback) {
  const sections = [];
  if (feedback && typeof feedback === 'object' && Array.isArray(feedback.pages) && feedback.pages.length) {
    for (const page of feedback.pages) {
      const pageName = typeof page?.name === 'string' && page.name.trim() ? page.name.trim() : 'Page';
      const notes = [];
      walkAnnotations(page.feedback, notes);
      if (notes.length) sections.push({pageName, notes});
    }
    const group = [];
    if (Array.isArray(feedback.groupNotes)) {
      for (const note of feedback.groupNotes) {
        if (note && typeof note.text === 'string' && note.text.trim()) {
          group.push({number: note.number, text: note.text.trim()});
        }
      }
    }
    return {sections, groupNotes: group};
  }
  const notes = [];
  walkAnnotations(feedback, notes);
  const pageName = typeof feedback?.image?.name === 'string' ? feedback.image.name : 'Page';
  return {sections: notes.length ? [{pageName, notes}] : [], groupNotes: []};
}

function walkAnnotations(value, out) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value.annotations)) {
    for (const entry of value.annotations) {
      if (entry && typeof entry.text === 'string' && entry.text.trim()) {
        out.push({number: entry.number, text: entry.text.trim()});
      }
    }
  }
  if (Array.isArray(value.objects)) {
    for (const object of value.objects) walkAnnotations(object, out);
  }
  if (Array.isArray(value.children)) {
    for (const child of value.children) walkAnnotations(child, out);
  }
}

// Image-set exports name companion files in pageIndex/pages[].imageFile. After
// embedded images become page-<k> files, point those names at the real files.
function relinkImageFiles(value) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.pages)) return;
  const fileById = new Map();
  for (const page of value.pages) {
    const file = page?.feedback?.image?.file;
    if (page && typeof page.id === 'string' && typeof file === 'string') fileById.set(page.id, file);
  }
  for (const list of [value.pageIndex, value.pages]) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (entry && typeof entry.imageFile === 'string' && fileById.has(entry.id)) entry.imageFile = fileById.get(entry.id);
    }
  }
}

function convertEmbedded(value, writeImage) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => convertEmbedded(item, writeImage));
  if (typeof value !== 'object') return value;
  if (value.mode === 'embedded' && typeof value.dataUrl === 'string') {
    const {file, ...rest} = value;
    const name = writeImage(value.dataUrl);
    const copy = {...rest};
    delete copy.dataUrl;
    copy.mode = 'file';
    copy.file = name;
    return copy;
  }
  const result = {};
  for (const key of Object.keys(value)) {
    result[key] = convertEmbedded(value[key], writeImage);
  }
  return result;
}

export function writeHandoff({meta, feedback, annotatedPngs}, outDir) {
  fs.mkdirSync(outDir, {recursive: true});
  let fileIndex = 0;
  const writeImage = (dataUrl) => {
    const {ext, buffer} = decodeEmbedded(dataUrl);
    fileIndex += 1;
    const name = `page-${fileIndex}.${ext}`;
    fs.writeFileSync(path.join(outDir, name), buffer);
    return name;
  };
  const converted = convertEmbedded(structuredClone(feedback), writeImage);
  relinkImageFiles(converted);
  fs.writeFileSync(path.join(outDir, 'feedback.json'), JSON.stringify(converted, null, 2));
  if (Array.isArray(annotatedPngs)) {
    for (const item of annotatedPngs) {
      if (!item?.name || !item.buffer) continue;
      fs.writeFileSync(path.join(outDir, item.name), item.buffer);
    }
  }
  fs.writeFileSync(path.join(outDir, 'NOTES.md'), buildHandoffNotes(meta, feedback));
}

export function buildHandoffNotes(meta, feedback) {
  const {sections, groupNotes} = collectNotes(feedback);
  const lines = [];
  if (meta.title) lines.push(`# ${meta.title}`);
  lines.push(`Author: ${meta.author || ''}`);
  lines.push(`Created: ${meta.createdAt || ''}`);
  if (meta.project != null) lines.push(`Project: ${meta.project}`);
  else if (meta.project === null && 'project' in meta) lines.push(`Project: Unassigned`);
  if (meta.screen) lines.push(`Screen: ${meta.screen}`);
  if (meta.pageUrl) lines.push(`Page URL: ${meta.pageUrl}`);
  lines.push('');
  for (const section of sections) {
    lines.push(`## ${section.pageName}`);
    for (const note of section.notes) {
      const num = note.number != null ? note.number : '?';
      lines.push(`${num}. ${note.text}`);
    }
    lines.push('');
  }
  if (groupNotes.length) {
    lines.push('## Group notes');
    for (const note of groupNotes) {
      const num = note.number != null ? note.number : '?';
      lines.push(`${num}. ${note.text}`);
    }
    lines.push('');
  }
  lines.push('Original screenshots: page-*.png. Annotated previews: annotated-*.png. Coordinates in feedback.json are pixels of the original image; `movement` = requested move/resize.');
  return lines.join('\n');
}