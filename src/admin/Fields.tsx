import { useId, useState } from 'react';
import type { Field, FieldError } from '../../shared/schema';
import { imageSources } from '../../shared/images';
import { Dialog } from '../components/Dialog';
import type { User } from './api';
import { MediaLibrary } from './Media';

type Props = { field: Field; value: any; onChange: (value: any) => void; path: string; errors: FieldError[]; user: User };
export const emptyValue = (f: Field): any => {
  switch (f.type) {
    case 'bi': case 'biText': return { ne: '', en: '' };
    case 'biList': return { ne: [], en: [] };
    case 'number': return '';
    case 'bool': return false;
    case 'images': case 'rows': case 'tags': return [];
    default: return '';
  }
};
export const emptyData = (fields: Field[]) => Object.fromEntries(fields.map((f) => [f.name, emptyValue(f)]));
const move = <T,>(list: T[], from: number, step: number) => { const next = [...list]; const [x] = next.splice(from, 1); next.splice(from + step, 0, x); return next; };

function Order({ index, count, label, onMove, onRemove }: { index: number; count: number; label: string; onMove: (step: number) => void; onRemove: () => void }) {
  return <div className="a-order"><button type="button" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${label} up`}>↑</button><button type="button" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${label} down`}>↓</button><button type="button" className="a-danger" onClick={onRemove} aria-label={`Remove ${label}`}>Remove</button></div>;
}

export function FieldInput({ field: f, value, onChange, path, errors, user }: Props) {
  const id = useId();
  const [picking, setPicking] = useState(false);
  const v = value ?? emptyValue(f);
  const mine = errors.filter((e) => e.path === path || e.path === `${path}.ne` || e.path === `${path}.en`);
  const problem = mine.map((e, i) => <p key={i} className="a-error" id={i ? undefined : `${id}-error`}>{e.message}</p>);
  const help = f.help && <small>{f.help}</small>;
  const aria = { 'aria-invalid': mine.length ? true : undefined, 'aria-describedby': mine.length ? `${id}-error` : undefined } as const;
  const label = <>{f.label}{f.required && <i title="Needed to publish"> *</i>}</>;

  if (f.type === 'bi' || f.type === 'biText' || f.type === 'biList') {
    const area = f.type !== 'bi';
    const text = (l: 'ne' | 'en') => (f.type === 'biList' ? v[l].join('\n') : v[l]);
    const set = (l: 'ne' | 'en', s: string) => onChange({ ...v, [l]: f.type === 'biList' ? s.split('\n') : s });
    return <fieldset data-field={path}><legend>{label}</legend>{help}<div className="a-two">{(['ne', 'en'] as const).map((l) => <label key={l}>{l === 'ne' ? 'नेपाली' : 'English'}
      {area ? <textarea lang={l} rows={f.max && f.max > 5000 ? 10 : 4} value={text(l)} onChange={(e) => set(l, e.target.value)} {...aria} /> : <input lang={l} value={text(l)} onChange={(e) => set(l, e.target.value)} {...aria} />}</label>)}</div>{problem}</fieldset>;
  }
  if (f.type === 'image') {
    return <fieldset data-field={path}><legend>{label}</legend>{help}<div className="a-image">{v ? <img src={imageSources(v).src} alt="" /> : <span>No image</span>}<button type="button" onClick={() => setPicking(true)}>{v ? 'Change image' : 'Choose image'}</button></div>{problem}
      {picking && <Dialog label="Choose an image" onClose={() => setPicking(false)} className="a-dialog"><h2>Choose an image</h2><MediaLibrary user={user} onPick={([row]) => { onChange(`/uploads/${row.id}`); setPicking(false); }} /><button type="button" onClick={() => setPicking(false)}>Cancel</button></Dialog>}</fieldset>;
  }
  if (f.type === 'images') {
    const set = (i: number, change: object) => onChange(v.map((x: any, n: number) => (n === i ? { ...x, ...change } : x)));
    const list = errors.filter((e) => e.path.startsWith(`${path}.`));
    return <fieldset data-field={path}><legend>{label}</legend>{help}
      {v.map((img: any, i: number) => <div className="a-row a-gallery-row" key={img.src + i}><img src={imageSources(img.src).src} alt="" /><div>
        <div className="a-two">{(['ne', 'en'] as const).map((l) => <label key={l}>Caption, {l === 'ne' ? 'नेपाली' : 'English'}<input lang={l} value={img.caption[l]} onChange={(e) => set(i, { caption: { ...img.caption, [l]: e.target.value } })} /></label>)}</div>
        <div className="a-two"><label>Credit<input value={img.credit} onChange={(e) => set(i, { credit: e.target.value })} /></label><label>This is a<select value={img.kind} onChange={(e) => set(i, { kind: e.target.value })}><option value="photo">Photograph</option><option value="illustration">Illustration</option></select></label></div>
        <label className="a-check"><input type="radio" name={`${id}-main`} checked={!!img.main} onChange={() => onChange(v.map((x: any, n: number) => ({ ...x, main: n === i })))} />Main thumbnail</label>
        <Order index={i} count={v.length} label={`image ${i + 1}`} onMove={(s) => onChange(move(v, i, s))} onRemove={() => onChange(v.filter((_: any, n: number) => n !== i))} />
        {list.filter((e) => e.path === `${path}.${i}`).map((e, n) => <p key={n} className="a-error">{e.message}</p>)}</div></div>)}
      <button type="button" onClick={() => setPicking(true)}>Add images</button>{problem}
      {picking && <Dialog label="Add images" onClose={() => setPicking(false)} className="a-dialog"><h2>Add images</h2><MediaLibrary user={user} multiple onPick={(rows) => { onChange([...v, ...rows.map((r, i) => ({ src: `/uploads/${r.id}`, caption: r.caption, credit: r.credit, kind: r.kind, main: !v.length && !i }))]); setPicking(false); }} /><button type="button" onClick={() => setPicking(false)}>Cancel</button></Dialog>}</fieldset>;
  }
  if (f.type === 'rows') {
    return <fieldset data-field={path}><legend>{label}</legend>{help}{v.map((row: any, i: number) => <div className="a-row" key={i}>{f.fields!.map((sub) => <FieldInput key={sub.name} field={sub} value={row[sub.name]} path={`${path}.${i}.${sub.name}`} errors={errors} user={user} onChange={(x) => onChange(v.map((r: any, n: number) => (n === i ? { ...r, [sub.name]: x } : r)))} />)}
      <Order index={i} count={v.length} label={`row ${i + 1}`} onMove={(s) => onChange(move(v, i, s))} onRemove={() => onChange(v.filter((_: any, n: number) => n !== i))} /></div>)}<button type="button" onClick={() => onChange([...v, emptyData(f.fields!)])}>Add row</button>{problem}</fieldset>;
  }
  if (f.type === 'bool') return <div className="a-field" data-field={path}><label className="a-check"><input type="checkbox" checked={v} onChange={(e) => onChange(e.target.checked)} />{f.label}</label>{help}</div>;
  const common = { id, ...aria };
  return <div className="a-field" data-field={path}><label htmlFor={id}>{label}</label>{help}
    {f.type === 'select' ? <select {...common} value={v} onChange={(e) => onChange(e.target.value)}><option value="">Choose…</option>{f.options!.map((x) => <option key={x.value} value={x.value}>{x.en} · {x.ne}</option>)}</select>
      : f.type === 'tags' ? <input {...common} value={v.join(', ')} onChange={(e) => onChange(e.target.value.split(/,\s?/))} />
        : <input {...common} type={{ date: 'date', number: 'number', url: 'url' }[f.type as string] ?? 'text'} step="any" min={f.type === 'number' ? 0 : undefined} value={v} onChange={(e) => onChange(e.target.value)} />}
    {problem}</div>;
}
