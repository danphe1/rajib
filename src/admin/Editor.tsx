import { useEffect, useRef, useState } from 'react';
import { findDef, type CollectionDef, type FieldError } from '../../shared/schema';
import { pagePath, type PageView } from '../../shared/types';
import { api, ApiError, type User } from './api';
import { emptyData, FieldInput } from './Fields';

type Row = { id: string; collection: string; slug: string; status: string; draft: any; version: number; changed: boolean; published_at: string | null };
/** Edits one item. `id` is an entry id, "new", or a settings key when `settings` is true. */
export function Editor({ def, id, settings, user, onBack, onCreated }: { def: CollectionDef; id: string; settings?: boolean; user: User; onBack?: () => void; onCreated?: (id: string) => void }) {
  const [row, setRow] = useState<Row | null>(null);
  const [data, setData] = useState<any>(null);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [note, setNote] = useState<{ text: string; bad?: boolean }>();
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const load = () => {
    setErrors([]); setDirty(false);
    if (id === 'new') { setRow(null); setData({ ...emptyData(def.fields), verifiedOn: '' }); return Promise.resolve(); }
    return api<Row>('GET', settings ? `/admin/settings/${id}` : `/admin/entries/${id}`).then((r) => { setRow(r); setData(r.draft); }, (e) => setNote({ text: e.message, bad: true }));
  };
  useEffect(() => {
    // A new item gets its address right after the first save. It is already loaded, with its messages.
    if (row?.id === id) return;
    setNote(undefined);
    load();
  }, [id, settings]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    (window as any).adminDirty = dirty;
    return () => { window.removeEventListener('beforeunload', warn); (window as any).adminDirty = false; };
  }, [dirty]);

  const run = async (work: () => Promise<string>) => {
    if (busy) return;
    setBusy(true); setErrors([]); setNote(undefined);
    try { setNote({ text: await work() }); } catch (e) {
      const err = e as ApiError;
      setErrors(err.errors ?? []);
      setNote({ text: err.message, bad: true });
      const first = err.errors?.[0]?.path.split('.')[0];
      if (first) requestAnimationFrame(() => form.current?.querySelector(`[data-field="${first}"]`)?.scrollIntoView({ block: 'center' }));
    } finally { setBusy(false); }
  };
  const save = async (): Promise<Row> => {
    if (row && !dirty) return row;
    const next = row ? await api<Row>('PUT', `/admin/entries/${row.id}`, { data, version: row.version }) : await api<Row>('POST', '/admin/entries', { collection: def.key, data });
    setRow(next); setData(next.draft); setDirty(false);
    return next;
  };
  const act = (action: string, done: string, saveFirst = false) => run(async () => {
    const current = saveFirst ? await save() : row!;
    try {
      const next = await api<Row>('POST', `/admin/entries/${current.id}/${action}`, { version: current.version });
      setRow(next); setData(next.draft); setDirty(false);
    } finally { if (!row) onCreated?.(current.id); }
    return done;
  });

  if (!data) return <p className="a-note" role="status">{note?.text ?? 'Loading…'}</p>;
  const title = data[def.titleField];
  const status = row?.status ?? 'new';
  const archived = status === 'archived';
  const preview = `${pagePath((def.page ?? 'home') as PageView)}?preview=1`;
  return <form ref={form} className="a-editor" noValidate onSubmit={(e) => { e.preventDefault(); run(async () => { const made = await save(); if (!row) onCreated?.(made.id); return 'Draft saved. Visitors do not see it until you publish.'; }); }}>
    <header>{onBack && <button type="button" onClick={onBack}>← Back</button>}<h1>{row || settings ? (typeof title === 'object' && title && typeof title.en === 'string' && !settings ? title.en || title.ne : def.label) : `New ${def.singular}`}</h1>
      <b className={`a-tag ${status}`}>{status === 'new' ? 'not saved' : status}</b>{row?.changed && <b className="a-tag draft">unpublished changes</b>}</header>
    <fieldset disabled={archived || busy} className="a-plain">{def.fields.map((f) => <FieldInput key={f.name} field={f} value={data[f.name]} path={f.name} errors={errors} user={user} onChange={(v) => { setData((d: any) => ({ ...d, [f.name]: v })); setDirty(true); }} />)}</fieldset>
    <div className="a-sticky">
      {note && <p className={note.bad ? 'a-error a-banner' : 'a-note'} role={note.bad ? 'alert' : 'status'}>{note.text}</p>}
      <div className="a-actions">
      {!archived && <><button type="submit" disabled={busy || (!dirty && !!row)}>Save draft</button>
        <button type="button" disabled={busy} onClick={() => { const tab = window.open('about:blank'); run(async () => { try { const made = await save(); if (tab) tab.location.href = preview; if (!row) onCreated?.(made.id); } catch (e) { tab?.close(); throw e; } return 'Draft saved. The preview opens in a new tab; only signed-in staff can see it.'; }); }}>Preview</button>
        <button type="button" className="a-primary" disabled={busy || (status === 'published' && !dirty && !row?.changed)} onClick={() => act('publish', 'Published. Visitors see it now.', true)}>{status === 'published' ? 'Publish changes' : 'Publish'}</button></>}
      {row?.changed && <button type="button" disabled={busy} onClick={() => { if (window.confirm('Drop the unpublished changes and return to the published version?')) act('discard', 'Returned to the published version.'); }}>Discard changes</button>}
      {!settings && status === 'published' && <button type="button" disabled={busy} onClick={() => act('unpublish', 'Unpublished. It is a draft again.')}>Unpublish</button>}
      {!settings && row && !archived && <button type="button" disabled={busy} onClick={() => act('archive', 'Archived. You can restore it at any time.')}>Archive</button>}
      {archived && <button type="button" className="a-primary" disabled={busy} onClick={() => act('restore', 'Restored as a draft.')}>Restore</button>}
      {archived && user.role === 'admin' && <button type="button" className="a-danger" disabled={busy} onClick={() => { if (window.confirm('Delete this item for good? This cannot be undone.')) run(async () => { await api('DELETE', `/admin/entries/${row!.id}`); onBack?.(); return ''; }); }}>Delete for good</button>}
      </div>
    </div>
  </form>;
}
