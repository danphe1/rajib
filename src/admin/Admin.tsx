import { useEffect, useState } from 'react';
import { COLLECTIONS, SETTINGS } from '../../shared/schema';
import { api, setCsrf, type User } from './api';
import { Editor } from './Editor';
import { MediaLibrary, Pager } from './Media';
import './admin.css';

const readRoute = () => { const [section = 'messages', id = ''] = window.location.hash.slice(2).split('/'); return { section: section || 'messages', id }; };
const open = (section: string, id = '') => { window.location.hash = `/${section}${id ? `/${id}` : ''}`; };

export default function Admin() {
  const [user, setUser] = useState<User | null>();
  const [route, setRoute] = useState(readRoute);
  const [setup, setSetup] = useState(false);
  const [reset, setReset] = useState(false);
  const accept = (s: { user: User | null; csrf?: string; setup?: boolean; reset?: boolean }) => { setCsrf(s.csrf ?? ''); if (s.reset !== undefined) setReset(s.reset); setSetup(!!s.setup); setUser(s.user ?? null); };
  useEffect(() => {
    document.title = 'Admin · Rajib Khatry';
    document.documentElement.lang = 'en';
    api('GET', '/auth/me').then(accept, () => setUser(null));
    const out = () => setUser(null);
    let current = window.location.hash;
    const change = () => {
      if (window.location.hash === current) return;
      if ((window as any).adminDirty && !window.confirm('You have changes that are not saved. Leave this item?')) { window.history.replaceState(null, '', current); return; }
      (window as any).adminDirty = false;
      current = window.location.hash;
      setRoute(readRoute());
    };
    window.addEventListener('admin:signed-out', out);
    window.addEventListener('hashchange', change);
    return () => { window.removeEventListener('admin:signed-out', out); window.removeEventListener('hashchange', change); };
  }, []);
  if (user === undefined) return <p className="site-loading">Loading…</p>;
  if (!user) return setup ? <FirstAccount onDone={accept} /> : <Login onDone={accept} canReset={reset} />;

  const { section, id } = route;
  const collection = COLLECTIONS.find((c) => c.key === section);
  const setting = section === 'settings' ? SETTINGS.find((s) => s.key === id) : undefined;
  const link = (key: string, label: string, sub = '') => <a href={`#/${key}${sub ? `/${sub}` : ''}`} aria-current={section === key && (key !== 'settings' || id === sub) ? 'page' : undefined}>{label}</a>;
  return <div className="admin">
    <nav aria-label="Admin"><strong>Rajib Khatry · Admin</strong><p>{user.name}<br /><small>{user.role === 'admin' ? 'Administrator' : 'Editor'}</small></p>
      {link('messages', 'Messages')}<h2>Content</h2>{COLLECTIONS.map((c) => <span key={c.key}>{link(c.key, c.label)}</span>)}{link('media-library', 'Image library')}
      <h2>Settings</h2>{SETTINGS.map((s) => <span key={s.key}>{link('settings', s.label, s.key)}</span>)}
      <h2>Account</h2>{link('password', 'Change password')}{user.role === 'admin' && <>{link('protection', 'Site protection')}{link('users', 'Accounts')}{link('activity', 'Activity log')}</>}
      <a href="/" target="_blank" rel="noreferrer">View site ↗</a><button onClick={() => api('POST', '/auth/logout', {}).then(() => setUser(null), () => setUser(null))}>Sign out</button></nav>
    <main id="main">
      {section === 'messages' && <Messages user={user} />}
      {collection && (id ? <Editor key={collection.key} def={collection} id={id} user={user} onBack={() => open(collection.key)} onCreated={(made) => open(collection.key, made)} /> : <List key={collection.key} collection={collection} />)}
      {setting && <Editor key={setting.key} def={setting} id={setting.key} settings user={user} />}
      {section === 'media-library' && <><h1>Image library</h1><MediaLibrary user={user} /></>}
      {section === 'password' && <Password />}
      {section === 'protection' && user.role === 'admin' && <Protection />}
      {section === 'users' && user.role === 'admin' && <Users me={user} />}
      {section === 'activity' && user.role === 'admin' && <Activity />}
    </main>
  </div>;
}

function Login({ onDone, canReset }: { onDone: (s: any) => void; canReset: boolean }) {
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (forgot) return <Reset onDone={onDone} onBack={() => setForgot(false)} />;
  return <main className="a-login"><form onSubmit={async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try { onDone(await api('POST', '/auth/login', { email: f.get('email'), password: f.get('password') })); } catch (x) { setError((x as Error).message); } finally { setBusy(false); }
  }}><h1>Sign in</h1><p>Rajib Khatry website administration</p><label>Email<input name="email" type="email" autoComplete="username" required autoFocus /></label><label>Password<input name="password" type="password" autoComplete="current-password" required /></label>{error && <p className="a-error" role="alert">{error}</p>}<button className="a-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>{canReset && <button type="button" onClick={() => setForgot(true)}>Forgot password?</button>}</form></main>;
}

function Reset({ onDone, onBack }: { onDone: (s: any) => void; onBack: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(false);
  const run = async (work: () => Promise<void>) => { setBusy(true); setError(''); try { await work(); } catch (x) { setError((x as Error).message); } finally { setBusy(false); } };
  if (!made) return <main className="a-login"><form onSubmit={(e) => { e.preventDefault(); run(async () => { await api('POST', '/auth/reset-code', {}); setMade(true); }); }}><h1>Reset the password</h1><p>The site puts a reset code in a file on your hosting account. Only someone who can sign in to the hosting can read it.</p>{error && <p className="a-error" role="alert">{error}</p>}<button className="a-primary" disabled={busy}>Create reset code</button><button type="button" onClick={onBack}>Back to sign in</button></form></main>;
  return <main className="a-login"><form onSubmit={(e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    if (f.password !== f.again) return setError('The two passwords are different.');
    run(async () => onDone(await api('POST', '/auth/reset', f)));
  }}><h1>Reset the password</h1><p>The code is ready for one hour. In the hosting File Manager, open the folder rajib-khatry-data, next to public_html, and then the file reset-code.txt.</p><label>Reset code<input name="code" autoComplete="off" required autoFocus /></label><label>Administrator email<input name="email" type="email" autoComplete="username" required /></label><label>New password, at least 12 characters<input name="password" type="password" autoComplete="new-password" minLength={12} required /></label><label>New password again<input name="again" type="password" autoComplete="new-password" required /></label>{error && <p className="a-error" role="alert">{error}</p>}<button className="a-primary" disabled={busy}>{busy ? 'Saving…' : 'Save and sign in'}</button><button type="button" onClick={onBack}>Back to sign in</button></form></main>;
}

function FirstAccount({ onDone }: { onDone: (s: any) => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return <main className="a-login"><form onSubmit={async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    if (f.password !== f.again) return setError('The two passwords are different.');
    setBusy(true); setError('');
    try { onDone(await api('POST', '/auth/first-account', f)); } catch (x) { setError((x as Error).message); } finally { setBusy(false); }
  }}><h1>Create the administrator</h1><p>This site has no account yet. The setup code is in the file setup-code.txt on the server, next to the database.</p><label>Setup code<input name="code" autoComplete="off" required autoFocus /></label><label>Name<input name="name" autoComplete="name" required /></label><label>Email<input name="email" type="email" autoComplete="username" required /></label><label>Password, at least 12 characters<input name="password" type="password" autoComplete="new-password" minLength={12} required /></label><label>Password again<input name="again" type="password" autoComplete="new-password" required /></label>{error && <p className="a-error" role="alert">{error}</p>}<button className="a-primary" disabled={busy}>{busy ? 'Creating…' : 'Create administrator'}</button></form></main>;
}

function List({ collection: c }: { collection: (typeof COLLECTIONS)[number] }) {
  const [data, setData] = useState<any>();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const filter = c.fields.find((f) => f.name === c.filterField);
  const load = () => api('GET', `/admin/entries?${new URLSearchParams({ collection: c.key, q, status, category, page: String(page) })}`).then((d) => { setData(d); setError(''); }, (e) => setError(e.message));
  useEffect(() => { const timer = setTimeout(load, q ? 250 : 0); return () => clearTimeout(timer); }, [q, status, category, page]);
  // Moving an item only makes sense when every neighbour is visible.
  const sortable = !q && !status && !category;
  const title = (x: any) => { const v = x.draft[c.titleField]; return typeof v === 'string' ? v : v?.en || v?.ne || 'Untitled'; };
  return <><header className="a-head"><h1>{c.label}</h1><a className="a-button a-primary" href={`#/${c.key}/new`}>Add {c.singular}</a></header>
    <div className="a-toolbar"><input type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search" aria-label="Search" /><select value={status} aria-label="Status" onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">Published and drafts</option><option value="published">Published</option><option value="draft">Drafts</option><option value="archived">Archived</option></select>
      {filter && <select value={category} aria-label={filter.label} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="">All {filter.label.toLowerCase()}s</option>{filter.options!.map((o) => <option key={o.value} value={o.value}>{o.en}</option>)}</select>}</div>
    {error && <p className="a-error" role="alert">{error}</p>}{data && !data.items.length && <p className="a-empty">Nothing matches.</p>}
    <ol className="a-list">{data?.items.map((x: any, i: number) => <li key={x.id}><a href={`#/${c.key}/${x.id}`}>{title(x)}</a><b className={`a-tag ${x.status}`}>{x.status}</b>{x.changed && <b className="a-tag draft">unpublished changes</b>}
      {sortable && <span className="a-order">{([-1, 1] as const).map((d) => <button key={d} aria-label={`Move ${title(x)} ${d < 0 ? 'up' : 'down'}`} disabled={d < 0 ? page === 1 && i === 0 : (page - 1) * data.size + i === data.total - 1} onClick={() => api('POST', '/admin/reorder', { collection: c.key, id: x.id, direction: d }).then(load, (e) => setError(e.message))}>{d < 0 ? '↑' : '↓'}</button>)}</span>}</li>)}</ol>
    {data && <Pager {...data} onPage={setPage} />}</>;
}

const PLACES: Record<string, string> = { thimi: 'Madhyapur Thimi', suryabinayak: 'Suryabinayak', other: 'Other place' };
const TOPICS: Record<string, string> = { development: 'Development and projects', land: 'Land and settlement', parliament: 'Question for Parliament', 'education-health': 'Education and health', appointment: 'Appointment request', other: 'Other topic' };
const MESSAGE_STATUS: Record<string, string> = { new: 'New', in_progress: 'In progress', resolved: 'Resolved', spam: 'Spam' };
function Messages({ user }: { user: User }) {
  const [data, setData] = useState<any>();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const load = () => api('GET', `/admin/messages?${new URLSearchParams({ status, q, page: String(page) })}`).then(setData, (e) => setError(e.message));
  useEffect(() => { const timer = setTimeout(load, q ? 250 : 0); return () => clearTimeout(timer); }, [status, q, page]);
  const save = (m: any, change: object) => api('PATCH', `/admin/messages/${m.id}`, { status: m.status, note: m.note, ...change }).then(() => { setError(''); return load(); }, (e) => setError(e.message));
  return <><header className="a-head"><h1>Messages</h1>{data && <span>{data.unread} new</span>}</header>
    <p className="a-note">Messages are stored here only. The site does not send email or SMS, so check this page regularly.</p>
    <div className="a-toolbar"><input type="search" placeholder="Search name, phone, text or reference" aria-label="Search messages" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /><select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All</option>{Object.entries(MESSAGE_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
    {error && <p className="a-error" role="alert">{error}</p>}{data && !data.items.length && <p className="a-empty">No messages.</p>}
    {data?.items.map((m: any) => <article className="a-message" key={m.id}><header><strong>{m.name}</strong><b className={`a-tag ${m.status}`}>{MESSAGE_STATUS[m.status]}</b><small>{m.id.slice(0, 8).toUpperCase()} · {new Date(m.created_at).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu' })} (Nepal time)</small></header>
      <p><a href={`tel:${m.phone.replace(/[^+0-9]/g, '')}`}>{m.phone}</a>{m.email && <> · <a href={`mailto:${m.email}`}>{m.email}</a></>} · {PLACES[m.municipality]}{m.ward && `, ward ${m.ward}`} · {TOPICS[m.topic]}</p><p className="a-body" lang={m.language}>{m.body}</p>
      <div className="a-two"><label>Status<select value={m.status} onChange={(e) => save(m, { status: e.target.value })}>{Object.entries(MESSAGE_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label><label>Internal note<input defaultValue={m.note} onBlur={(e) => { if (e.target.value !== m.note) save(m, { note: e.target.value }); }} /></label></div>
      {user.role === 'admin' && <button className="a-danger" onClick={() => { if (window.confirm('Delete this message for good?')) api('DELETE', `/admin/messages/${m.id}`).then(load, (e) => setError(e.message)); }}>Delete</button>}</article>)}
    {data && <Pager {...data} onPage={setPage} />}</>;
}

function Password() {
  const [note, setNote] = useState<{ text: string; bad?: boolean }>();
  return <form className="a-narrow" onSubmit={async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get('next') !== f.get('again')) return setNote({ text: 'The two new passwords are different.', bad: true });
    try { await api('POST', '/auth/password', { current: f.get('current'), next: f.get('next') }); form.reset(); setNote({ text: 'Password changed. Other devices were signed out.' }); } catch (x) { setNote({ text: (x as Error).message, bad: true }); }
  }}><h1>Change password</h1><label>Current password<input name="current" type="password" autoComplete="current-password" required /></label><label>New password, at least 12 characters<input name="next" type="password" autoComplete="new-password" minLength={12} required /></label><label>New password again<input name="again" type="password" autoComplete="new-password" required /></label>{note && <p className={note.bad ? 'a-error' : 'a-note'} role="status">{note.text}</p>}<button className="a-primary">Change password</button></form>;
}

function Protection() {
  const [state, setState] = useState<{ enabled: boolean; hasPassword: boolean }>();
  const [note, setNote] = useState<{ text: string; bad?: boolean }>();
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('GET', '/admin/site-access').then(setState, (e) => setNote({ text: e.message, bad: true })); }, []);
  const save = async (enabled: boolean, password?: string) => {
    setBusy(true); setNote(undefined);
    try {
      setState(await api('PUT', '/admin/site-access', { enabled, password }));
      setNote({ text: password ? `Password saved. Earlier trial visitors must enter the new one. Protection is ${enabled ? 'on' : 'off'}.` : enabled ? 'Protection is on. Only the home page is open without the password.' : 'Protection is off. Everyone can see the site.' });
      return true;
    } catch (x) { setNote({ text: (x as Error).message, bad: true }); return false; } finally { setBusy(false); }
  };
  return <><h1>Site protection</h1><p>When this is on, everyone can see the home page and send a message from it. Every other page and the chat ask for the trial password. After entering it, a person sees the whole site for 7 days. Signed-in staff always see everything.</p>
    {note && <p className={note.bad ? 'a-error' : 'a-note'} role={note.bad ? 'alert' : 'status'}>{note.text}</p>}
    {state && <><div className="a-field"><p>Now: <b className={`a-tag ${state.enabled ? 'draft' : 'published'}`}>{state.enabled ? 'On, only the home page is open' : 'Off, site is public'}</b></p>
      <div className="a-actions"><button className="a-primary" disabled={busy || (!state.enabled && !state.hasPassword)} onClick={() => save(!state.enabled)}>{state.enabled ? 'Turn protection off' : 'Turn protection on'}</button></div>{!state.hasPassword && <small>Set a trial password first.</small>}</div>
    <form className="a-narrow" onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; const on = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'on'; if (await save(on || state.enabled, String(new FormData(form).get('password')))) form.reset(); }}><h2>{state.hasPassword ? 'Change the trial password' : 'Set the trial password'}</h2><label>Trial password, at least 8 characters<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={200} required /></label><small>Do not use your own admin password. You will share this one.</small>
      <div className="a-actions">{!state.enabled && <button className="a-primary" value="on" disabled={busy}>Save and turn on</button>}<button value="save" disabled={busy}>Save password</button></div></form></>}</>;
}

function Users({ me }: { me: User }) {
  const [items, setItems] = useState<any[]>([]);
  const [note, setNote] = useState<{ text: string; bad?: boolean }>();
  const load = () => api('GET', '/admin/users').then((d) => setItems(d.items), (e) => setNote({ text: e.message, bad: true }));
  useEffect(() => { load(); }, []);
  const change = (id: string, body: object, done: string) => api('PATCH', `/admin/users/${id}`, body).then(() => { setNote({ text: done }); return load(); }, (e) => { setNote({ text: e.message, bad: true }); return load(); });
  return <><h1>Accounts</h1><p>Editors manage content, images and messages. Administrators also manage accounts, delete items and read the activity log.</p>{note && <p className={note.bad ? 'a-error' : 'a-note'} role="status">{note.text}</p>}
    <ul className="a-list">{items.map((u) => <li key={u.id}><span>{u.name}<br /><small>{u.email}</small></span><select aria-label={`Role of ${u.email}`} value={u.role} onChange={(e) => change(u.id, { role: e.target.value }, 'Role changed.')}><option value="editor">Editor</option><option value="admin">Administrator</option></select>
      <button onClick={() => change(u.id, { active: !u.active }, u.active ? 'Account turned off.' : 'Account turned on.')} disabled={u.id === me.id}>{u.active ? 'Turn off' : 'Turn on'}</button>{!u.active && <b className="a-tag archived">off</b>}
      <form className="a-inline" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; const password = new FormData(form).get('password'); form.reset(); change(u.id, { password }, 'Password reset. The person must sign in again.'); }}><input name="password" type="password" autoComplete="new-password" minLength={12} required placeholder="New password" aria-label={`New password for ${u.email}`} /><button>Reset</button></form></li>)}</ul>
    <form className="a-narrow" onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; try { await api('POST', '/admin/users', Object.fromEntries(new FormData(form))); form.reset(); setNote({ text: 'Account created. Give the person the password in private and ask them to change it.' }); load(); } catch (x) { setNote({ text: (x as Error).message, bad: true }); } }}><h2>Add an account</h2><label>Name<input name="name" required /></label><label>Email<input name="email" type="email" autoComplete="off" required /></label><label>Role<select name="role"><option value="editor">Editor</option><option value="admin">Administrator</option></select></label><label>First password, at least 12 characters<input name="password" type="password" autoComplete="new-password" minLength={12} required /></label><button className="a-primary">Create account</button></form></>;
}

function Activity() {
  const [data, setData] = useState<any>();
  const [page, setPage] = useState(1);
  useEffect(() => { api('GET', `/admin/audit?page=${page}`).then(setData, () => {}); }, [page]);
  return <><h1>Activity log</h1><div className="a-scroll"><table><thead><tr><th>Nepal time</th><th>Account</th><th>Action</th><th>Item</th><th>Detail</th></tr></thead><tbody>{data?.items.map((x: any) => <tr key={x.id}><td>{new Date(x.at).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu' })}</td><td>{x.user_email}</td><td>{x.action}</td><td>{x.target}</td><td>{x.detail}</td></tr>)}</tbody></table></div>{data && <Pager {...data} onPage={setPage} />}</>;
}
