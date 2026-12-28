import { useEffect, useRef, useState } from 'react';
import { Dialog } from '../components/Dialog';
import { api, upload, type User } from './api';

export type MediaRow = {
  id: string; filename: string; bytes: number; width: number; height: number; kind: 'photo' | 'illustration';
  alt: { ne: string; en: string }; caption: { ne: string; en: string }; credit: string; license: string; source_url: string;
  illustration_of: string | null; illustration_status: string; illustration_error: string; used: boolean; created_at: string;
};
type Job = { name: string; percent: number; state: 'uploading' | 'done' | 'failed'; message?: string };
const size = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.ceil(n / 1e3)} KB`);

export function MediaLibrary({ user, onPick, multiple }: { user: User; onPick?: (rows: MediaRow[]) => void; multiple?: boolean }) {
  const [data, setData] = useState<{ items: MediaRow[]; total: number; page: number; size: number; maxUploadMb: number; illustrationService: boolean }>();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [picked, setPicked] = useState<MediaRow[]>([]);
  const [editing, setEditing] = useState<MediaRow | null>(null);
  const [message, setMessage] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const load = () => api('GET', `/admin/media?${new URLSearchParams({ q, page: String(page), ...(kind === 'review' ? { review: '1' } : { kind }) })}`).then(setData, (e) => setMessage(e.message));
  useEffect(() => { const timer = setTimeout(load, q ? 250 : 0); return () => clearTimeout(timer); }, [q, kind, page]);

  const send = async (files: File[]) => {
    const start = files.map((f): Job => ({ name: f.name, percent: 0, state: 'uploading' }));
    setJobs(start);
    const update = (i: number, change: Partial<Job>) => setJobs((list) => list.map((j, n) => (n === i ? { ...j, ...change } : j)));
    const done: MediaRow[] = [];
    for (const [i, file] of files.entries()) {
      if (data && file.size > data.maxUploadMb * 1e6) { update(i, { state: 'failed', message: `Larger than the ${data.maxUploadMb} MB limit.` }); continue; }
      try {
        done.push(await upload('/admin/media', file, (percent) => update(i, { percent })));
        update(i, { state: 'done', percent: 100 });
      } catch (e) { update(i, { state: 'failed', message: (e as Error).message }); }
    }
    if (onPick) setPicked((p) => (multiple ? [...p, ...done] : done.slice(-1)));
    await load();
  };
  const toggle = (row: MediaRow) => setPicked((p) => (p.some((x) => x.id === row.id) ? p.filter((x) => x.id !== row.id) : multiple ? [...p, row] : [row]));

  const cleanup = async () => {
    try {
      const { items } = await api('POST', '/admin/media/cleanup', {});
      if (!items.length) return setMessage('No unused images older than one day.');
      if (!window.confirm(`Delete ${items.length} unused images for good?\n\n${items.slice(0, 12).map((x: MediaRow) => x.filename).join('\n')}${items.length > 12 ? '\n…' : ''}`)) return;
      const { deleted } = await api('POST', '/admin/media/cleanup', { confirm: true, ids: items.map((x: MediaRow) => x.id) });
      setMessage(`${deleted} unused images deleted.`);
      await load();
    } catch (e) { setMessage((e as Error).message); }
  };

  return <div>
    <div className="a-toolbar">
      <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name, caption or credit" aria-label="Search images" />
      <select value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }} aria-label="Filter images"><option value="">All images</option><option value="photo">Photographs</option><option value="illustration">Illustrations</option><option value="review">Waiting for review</option></select>
      <button className="a-primary" onClick={() => input.current?.click()}>Upload images</button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple={!onPick || multiple} hidden data-testid="upload" onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; if (files.length) send(files); }} />
      {!onPick && user.role === 'admin' && <button onClick={cleanup}>Find unused images</button>}
    </div>
    {message && <p className="a-note" role="status">{message}</p>}
    {jobs.length > 0 && <ul className="a-jobs" aria-live="polite">{jobs.map((j, i) => <li key={i} className={j.state}><span>{j.name}</span>{j.state === 'uploading' ? <progress max={100} value={j.percent}>{j.percent}%</progress> : <strong>{j.state === 'done' ? 'Uploaded' : `Failed: ${j.message}`}</strong>}</li>)}</ul>}
    {data && !data.items.length && <p className="a-empty">No images here yet.</p>}
    <div className="a-media">{data?.items.map((row) => <figure key={row.id} className={picked.some((p) => p.id === row.id) ? 'picked' : ''}>
      <button type="button" onClick={() => (onPick ? toggle(row) : setEditing(row))} aria-pressed={onPick ? picked.some((p) => p.id === row.id) : undefined} aria-label={`${onPick ? 'Choose' : 'Edit'} ${row.filename}`}><img src={`/uploads/${row.id}?w=400`} alt="" loading="lazy" /></button>
      <figcaption><span title={row.filename}>{row.filename}</span><small>{row.width}×{row.height} · {size(row.bytes)} · {row.used ? 'in use' : 'not used'}</small>
        {row.illustration_status === 'review' && <b className="a-tag draft">Needs review</b>}{row.illustration_status === 'processing' && <b className="a-tag">Converting…</b>}{row.illustration_status === 'failed' && <b className="a-tag bad">Conversion failed</b>}</figcaption>
    </figure>)}</div>
    {data && <Pager {...data} onPage={setPage} />}
    {onPick && <div className="a-sticky"><button className="a-primary" disabled={!picked.length} onClick={() => onPick(picked)}>{multiple ? `Add ${picked.length || ''} image${picked.length === 1 ? '' : 's'}` : 'Use this image'}</button></div>}
    {editing && <MediaEditor row={editing} service={!!data?.illustrationService} onClose={() => { setEditing(null); load(); }} />}
  </div>;
}

export function Pager({ page, size: per, total, onPage }: { page: number; size: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / per));
  if (pages === 1) return null;
  return <nav className="a-pager" aria-label="Pages"><button disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button><span>Page {page} of {pages} · {total} items</span><button disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button></nav>;
}

function MediaEditor({ row, service, onClose }: { row: MediaRow; service: boolean; onClose: () => void }) {
  const [form, setForm] = useState(row);
  const [state, setState] = useState('');
  const [busy, setBusy] = useState(false);
  const [derived, setDerived] = useState<MediaRow | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const run = async (label: string, work: () => Promise<string>) => {
    setBusy(true); setState(label);
    try { setState(await work()); } catch (e) { setState((e as Error).message); } finally { setBusy(false); }
  };
  const bi = (key: 'alt' | 'caption', label: string) => <fieldset><legend>{label}</legend><div className="a-two">{(['ne', 'en'] as const).map((l) => <label key={l}>{l === 'ne' ? 'Nepali' : 'English'}<input lang={l} value={form[key][l]} onChange={(e) => setForm({ ...form, [key]: { ...form[key], [l]: e.target.value } })} /></label>)}</div></fieldset>;
  return <Dialog label={`Image: ${row.filename}`} onClose={onClose} className="a-dialog">
    <h2>{row.filename}</h2>
    <div className="a-compare"><figure><img src={`/uploads/${row.id}?w=800`} alt="" /><figcaption>{row.illustration_of ? 'Illustrated version' : 'Original'}</figcaption></figure>
      {row.illustration_of && <figure><img src={`/uploads/${row.illustration_of}?w=800`} alt="" /><figcaption>Original</figcaption></figure>}
      {derived && <figure><img src={`/uploads/${derived.id}?w=800`} alt="" /><figcaption>New illustrated version, not approved yet</figcaption></figure>}</div>
    {bi('caption', 'Default caption')}{bi('alt', 'Description for blind visitors')}
    <div className="a-two"><label>Credit<input value={form.credit} onChange={(e) => setForm({ ...form, credit: e.target.value })} /></label><label>Licence or permission<input value={form.license} onChange={(e) => setForm({ ...form, license: e.target.value })} /></label></div>
    <div className="a-two"><label>Source URL<input type="url" value={form.source_url} onChange={(e) => setForm({ ...form, source_url: e.target.value })} /></label>{!row.illustration_of && <label>This is a<select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as MediaRow['kind'] })}><option value="photo">Photograph</option><option value="illustration">Illustration</option></select></label>}</div>
    {!row.illustration_of && <fieldset><legend>Blue ink illustration (optional)</legend>
      <p>{service ? 'An illustration service is connected. The photograph is sent to it. The original is kept, and you review the result before anyone sees it.' : 'Automatic conversion is off because no illustration service is connected. You can upload an illustrated version made elsewhere.'}</p>
      {row.illustration_status === 'failed' && <p className="a-error">Last attempt: {row.illustration_error}</p>}
      <div className="a-actions">{service && <button disabled={busy} onClick={() => run('Converting. This can take up to a minute…', async () => { setDerived(await api('POST', `/admin/media/${row.id}/illustrate`, {})); return 'Converted. Compare both pictures, then approve or delete the new one.'; })}>Convert this photograph</button>}
        <button disabled={busy} onClick={() => input.current?.click()}>Upload an illustrated version</button><input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(e) => { const file = e.target.files?.[0]; if (file) run('Uploading…', async () => { setDerived(await upload(`/admin/media/${row.id}/illustration`, file, (p) => setState(`Uploading ${p}%`))); return 'Uploaded. Compare both pictures, then approve or delete the new one.'; }); }} />
        {derived && <><button className="a-primary" disabled={busy} onClick={() => run('Approving…', async () => { await api('POST', `/admin/media/${derived.id}/approve`, {}); setDerived(null); return 'Approved. The illustrated version can now be used in content.'; })}>Approve</button><button disabled={busy} onClick={() => run('Deleting…', async () => { await api('DELETE', `/admin/media/${derived.id}`); setDerived(null); return 'The illustrated version was deleted.'; })}>Delete new version</button></>}</div></fieldset>}
    <p role="status" className="a-note">{state}</p>
    <div className="a-actions"><button className="a-primary" disabled={busy} onClick={() => run('Saving…', async () => { await api('PATCH', `/admin/media/${row.id}`, form); return 'Saved.'; })}>Save details</button>
      {row.illustration_status === 'review' && <button disabled={busy} onClick={() => run('Approving…', async () => { await api('POST', `/admin/media/${row.id}/approve`, {}); return 'Approved. It can now be used in content.'; })}>Approve illustration</button>}
      <a className="a-button" href={`/api/admin/media/${row.id}/original`}>Download original</a>
      <button className="a-danger" disabled={busy || row.used} title={row.used ? 'Used in content' : undefined} onClick={() => { if (window.confirm('Delete this image for good?')) run('Deleting…', async () => { await api('DELETE', `/admin/media/${row.id}`); onClose(); return ''; }); }}>Delete</button>
      <button onClick={onClose}>Close</button></div>
  </Dialog>;
}
