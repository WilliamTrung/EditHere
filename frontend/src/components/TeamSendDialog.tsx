import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../i18n';
import { desktopRpc, isDesktopWebView } from '../bridge/desktopBridge';
import type { TeamPreferences, TeamProjectItem } from '../bridge/types';
import { CloseIcon } from './AppIcons';

interface TeamSendDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  team: TeamPreferences | undefined;
  windowTitle: string;
  onSend: (values: { author: string; project: string; screen: string; title: string }) => Promise<void>;
  sending: boolean;
}

export default function TeamSendDialog({
  open,
  onOpenChange,
  team,
  windowTitle,
  onSend,
  sending,
}: TeamSendDialogProps) {
  const t = useI18n();
  const [author, setAuthor] = useState('');
  const [project, setProject] = useState('');
  const [screen, setScreen] = useState('');
  const [title, setTitle] = useState('');
  const [projects, setProjects] = useState<TeamProjectItem[]>([]);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!open) return;
    setAuthor(team?.author ?? '');
    setProject(team?.project ?? '');
    setScreen(windowTitle);
    setTitle('');
    setLoadError('');
    if (!isDesktopWebView()) {
      setProjects([]);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await desktopRpc<{ items?: TeamProjectItem[] }>('team.projects', {}, 60000);
        if (cancelled) return;
        setProjects(Array.isArray(res.items) ? res.items : []);
      } catch (err) {
        if (cancelled) return;
        setProjects([]);
        setLoadError(err instanceof Error ? err.message : t('team.sendFailed'));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, team?.author, team?.project, windowTitle, t]);

  const screenSuggestions = useMemo(() => {
    const item = projects.find((p) => p.id === project);
    return item?.screens ?? [];
  }, [project, projects]);

  const projectRequired = projects.length > 0;
  const canSubmit = author.trim().length > 0 && (!projectRequired || project.trim().length > 0) && !sending;

  const submit = async () => {
    if (!canSubmit) return;
    if (projectRequired && !project.trim()) {
      setLoadError(t('team.projectRequired'));
      return;
    }
    await onSend({
      author: author.trim(),
      project: project.trim(),
      screen: screen.trim(),
      title: title.trim(),
    });
  };

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!sending) onOpenChange(next); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content" aria-describedby={undefined}>
          <div className="gallery-dialog-header">
            <Dialog.Title className="dialog-title">{t('team.sendDialogTitle')}</Dialog.Title>
            <Dialog.Close className="icon-button" aria-label={t('app.cancel')} disabled={sending}>
              <CloseIcon size={16} />
            </Dialog.Close>
          </div>
          <div className="settings-card-stack" style={{ gap: 12, marginTop: 12 }}>
            {loadError && <div className="settings-error-banner">{loadError}</div>}
            <label>
              <span className="dialog-title" style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>{t('team.yourName')}</span>
              <input className="note-textarea" style={{ minHeight: 0, height: 36 }} value={author} onChange={(e) => setAuthor(e.target.value)} disabled={sending} />
            </label>
            {projects.length > 0 && (
              <label>
                <span className="dialog-title" style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>{t('team.project')}</span>
                <select
                  className="note-textarea"
                  style={{ minHeight: 0, height: 36 }}
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                  disabled={sending}
                >
                  <option value="">{t('team.selectProject')}</option>
                  {projects.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name ? `${item.name} (${item.id})` : item.id}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              <span className="dialog-title" style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>{t('team.screen')}</span>
              <input
                className="note-textarea"
                style={{ minHeight: 0, height: 36 }}
                list="team-screen-suggestions"
                value={screen}
                onChange={(e) => setScreen(e.target.value)}
                placeholder={t('team.screenPlaceholder')}
                disabled={sending}
              />
              <datalist id="team-screen-suggestions">
                {screenSuggestions.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </label>
            <label>
              <span className="dialog-title" style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>{t('team.titleOptional')}</span>
              <input className="note-textarea" style={{ minHeight: 0, height: 36 }} value={title} onChange={(e) => setTitle(e.target.value)} disabled={sending} />
            </label>
          </div>
          <div className="gallery-dialog-actions" style={{ marginTop: 16 }}>
            <Dialog.Close className="button secondary" disabled={sending}>
              {t('app.cancel')}
            </Dialog.Close>
            <button className="button primary" disabled={!canSubmit} onClick={() => void submit()}>
              {sending ? t('team.sending') : t('team.send')}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}