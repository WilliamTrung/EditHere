/* Team bridge: optional hub submit + draft autosave when served by team/server.mjs. */
(() => {
  'use strict';
  if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
  const $ = (id) => document.getElementById(id);
  const app = globalThis.EditHereWeb;
  if (!app) return;
  const t = (key) => globalThis.EditHereTeamI18n?.t(key) ?? key;

  const LS_AUTHOR = 'edithere-team-author';
  const LS_KEY = 'edithere-team-key';
  const API = '/api';
  let hub = false;
  let sending = false;
  let clientId = randomHex(16);
  let draftTimer = null;
  let lastDraftRevision = -1;
  let submitKey = localStorage.getItem(LS_KEY) || '';

  const keyParam = new URL(location.href).searchParams.get('key');
  if (keyParam) {
    submitKey = keyParam;
    localStorage.setItem(LS_KEY, submitKey);
  }

  function randomHex(bytes) {
    const array = new Uint8Array(bytes);
    crypto.getRandomValues(array);
    return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function apiFetch(path, {method = 'GET', body} = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const headers = {};
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      if (submitKey) headers['X-Team-Key'] = submitKey;
      const response = await fetch(API + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
        credentials: 'omit',
        cache: 'no-store'
      });
      let data;
      try { data = await response.json(); } catch { data = {}; }
      if (!response.ok) {
        const error = new Error(data.error || t('Team hub request failed'));
        error.status = response.status;
        throw error;
      }
      return data;
    } catch (error) {
      if (error.name === 'AbortError') throw new Error(t('Team hub timed out — your edits are still saved locally.'));
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  function authorName() {
    const name = (localStorage.getItem(LS_AUTHOR) || '').trim();
    return name || null;
  }

  function identityFields() {
    return {
      author: authorName(),
      title: document.body.dataset.teamTitle || '',
      pageUrl: document.body.dataset.teamPageUrl || location.href
    };
  }

  function ensureIdentityDialog() {
    return new Promise((resolve) => {
      let dialog = $('team-identity-dialog');
      if (!dialog) {
        dialog = document.createElement('dialog');
        dialog.id = 'team-identity-dialog';
        dialog.innerHTML = '<form method="dialog" class="card" style="min-width:min(92vw,28rem)">' +
          '<h2>' + t('Send to team') + '</h2>' +
          '<label>' + t('Name') + ' <input name="author" required maxlength="80" autocomplete="name"></label>' +
          '<label>' + t('Title') + ' <input name="title" maxlength="200"></label>' +
          '<label>' + t('Page URL') + ' <input name="pageUrl" maxlength="2000"></label>' +
          '<menu><button value="cancel" type="submit">' + t('Cancel') + '</button>' +
          '<button value="ok" class="primary" type="submit">' + t('Save') + '</button></menu></form>';
        document.body.append(dialog);
        dialog.querySelector('form').addEventListener('submit', (event) => {
          if (event.submitter?.value === 'cancel') return;
          event.preventDefault();
          const form = event.currentTarget;
          const author = form.author.value.trim();
          if (!author) return;
          localStorage.setItem(LS_AUTHOR, author);
          document.body.dataset.teamTitle = form.title.value.trim();
          document.body.dataset.teamPageUrl = form.pageUrl.value.trim() || location.href;
          dialog.close('ok');
        });
      }
      const form = dialog.querySelector('form');
      form.author.value = authorName() || '';
      form.title.value = document.body.dataset.teamTitle || document.title || '';
      form.pageUrl.value = document.body.dataset.teamPageUrl || location.href;
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), {once: true});
      dialog.showModal();
    });
  }

  async function saveDraft() {
    const author = authorName();
    if (!author) return;
    const revision = app.projectRevision();
    if (revision === lastDraftRevision) return;
    try {
      const result = await apiFetch('/drafts', {
        method: 'POST',
        body: {
          clientId,
          author,
          title: document.body.dataset.teamTitle || '',
          pageUrl: document.body.dataset.teamPageUrl || location.href,
          revision,
          project: app.project()
        }
      });
      lastDraftRevision = revision;
      document.body.dataset.teamDraft = 'saved';
      if (result.updatedAt) document.body.dataset.teamDraftAt = result.updatedAt;
    } catch {
      document.body.dataset.teamDraft = 'error';
    }
  }

  function scheduleDraft() {
    if (!hub || sending) return;
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => { saveDraft().catch(() => {}); }, 2000);
  }

  function updateAuthorChip(button) {
    let chip = $('team-author-chip');
    if (!chip) {
      chip = document.createElement('button');
      chip.type = 'button';
      chip.id = 'team-author-chip';
      chip.className = 'button subtle';
      chip.style.marginLeft = '0.35rem';
      button.after(chip);
      chip.addEventListener('click', () => { ensureIdentityDialog(); });
    }
    const name = authorName();
    chip.textContent = name ? '👤 ' + name : '👤 ' + t('name');
    chip.title = t('Edit your name and submission details');
  }

  async function sendToTeam(button) {
    if (sending) return;
    if ($('note-dialog')?.open || $('group-note-dialog')?.open) {
      app.notify(t('Close the note you are editing before sending.'));
      return;
    }
    if (!authorName()) {
      const ok = await ensureIdentityDialog();
      if (!ok || !authorName()) return;
      updateAuthorChip(button);
    }
    let payload;
    try {
      payload = app.feedbackForDsh();
    } catch (error) {
      if (String(error.message || '').includes('视频') || app.project()?.kind === 'video') {
        app.notify(t('Video feedback: use Export instead'));
        return;
      }
      app.notify(error.message);
      return;
    }
    sending = true;
    button.disabled = true;
    try {
      const body = {
        clientId,
        ...identityFields(),
        feedback: payload.feedback,
        annotated: payload.annotated
      };
      const result = await apiFetch('/feedback', {method: 'POST', body});
      const count = result.summary?.annotations ?? 0;
      const sent = t('Sent to team as #{id} — {count} notes');
      app.notify(sent.replace('{id}', result.id).replace('{count}', String(count)));
      clientId = randomHex(16);
      lastDraftRevision = -1;
      document.body.dataset.teamDraft = 'sent';
    } catch (error) {
      app.notify(error.message);
    } finally {
      sending = false;
      button.disabled = false;
    }
  }

  function mount(button) {
    document.body.dataset.teamHub = 'true';
    updateAuthorChip(button);
    app.onProjectChange(scheduleDraft);
    if (authorName()) scheduleDraft();
  }

  async function boot() {
    let health;
    try {
      health = await apiFetch('/health');
    } catch {
      return;
    }
    if (health.service !== 'edithere-team') return;
    hub = true;
    const exportButton = $('export');
    if (!exportButton || $('team-send')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'team-send';
    button.className = 'button primary';
    button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-send"></use></svg><span>' + t('Send to team') + '</span>';
    button.title = t('Send annotated feedback to the team hub');
    button.setAttribute('aria-label', button.title);
    exportButton.before(button);
    button.addEventListener('click', () => { sendToTeam(button); });
    mount(button);
    markModified();
  }

  // Modified-version notice required by the fork: shown under the brand.
  function markModified() {
    if ($('team-modified')) return;
    const note = document.createElement('a');
    note.id = 'team-modified';
    note.href = 'https://github.com/WilliamTrung/EditHere';
    note.target = '_blank';
    note.rel = 'noopener noreferrer';
    note.textContent = t('Team build · modified by WilliamTrung');
    note.title = t('Modified version of EditHere by Inginnng — not an official release');
    note.style.cssText = 'position:fixed;left:16px;top:58px;z-index:30;font:11px/1.4 system-ui,sans-serif;color:var(--muted, #6b7280);text-decoration:none;opacity:.85';
    document.body.append(note);
    const download = document.createElement('a');
    download.id = 'team-download';
    download.href = '/download';
    download.textContent = t('Download desktop app');
    download.style.cssText = 'position:fixed;left:16px;top:76px;z-index:30;font:11px/1.4 system-ui,sans-serif;color:var(--accent, #2f75f0);text-decoration:none';
    document.body.append(download);
  }

  boot().catch(() => {});
})();