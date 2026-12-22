import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Maximize2, Minus, Plus, RotateCcw, X } from 'lucide-react';
import wards from '../lib/wards.json';
import { useSite } from '../lib/content';
import { Dialog } from './Dialog';

type Box = { x: number; y: number; w: number; h: number };
type Props = { ids: string[]; names: Record<string, string>; title: string };
const FILLS: Record<string, string[]> = { thimi: ['#0098ce', '#2fb0dc', '#5cc3e6'], suryabinayak: ['#b9dcf3', '#cfe8f7', '#a3cfee'] };
const key = (w: { m: string; w: number }) => `${w.m}-${w.w}`;

function boundsOf(ids: string[]): Box {
  const b = wards.filter((w) => ids.includes(w.m)).map((w) => w.b);
  const [l, t, r, d] = [Math.min(...b.map((x) => x[0])), Math.min(...b.map((x) => x[1])), Math.max(...b.map((x) => x[2])), Math.max(...b.map((x) => x[3]))];
  const pad = (r - l) * 0.04;
  return { x: l - pad, y: t - pad, w: r - l + pad * 2, h: d - t + pad * 2 };
}

function Shapes({ ids, unit, selected, onSelect, numbers }: { ids: string[]; unit: number; selected?: string; onSelect?: (id: string) => void; numbers: (n: number) => string }) {
  const shown = wards.filter((w) => ids.includes(w.m));
  return <>
    <g fill="none" stroke="#073b62" strokeWidth={unit * 1.1} strokeLinejoin="round">{shown.map((w) => <path key={key(w)} d={w.d} />)}</g>
    <g strokeLinejoin="round">{shown.map((w) => <path key={key(w)} d={w.d} className={onSelect ? 'ward-shape' : undefined} fill={selected === key(w) ? '#073b62' : FILLS[w.m][w.w % 3]} stroke="#fff" strokeWidth={unit * 0.35} onClick={onSelect && (() => onSelect(key(w)))} />)}</g>
    <g aria-hidden="true" textAnchor="middle" fontWeight="700" fontSize={unit * (ids.length > 1 ? 3.4 : 4.6)} style={{ pointerEvents: 'none' }}>{shown.map((w) => <text key={key(w)} x={w.l[0]} y={w.l[1]} dy="0.35em" fill={selected === key(w) ? '#fff' : '#062b4a'} stroke={selected === key(w) ? '#073b62' : '#ffffffb0'} strokeWidth={unit * 0.5} paintOrder="stroke">{numbers(w.w)}</text>)}</g>
  </>;
}

export function Legend({ ids, names }: { ids: string[]; names: Record<string, string> }) {
  const { t } = useSite();
  return <ul className="map-legend">
    {ids.map((id) => <li key={id}><span style={{ background: FILLS[id][0] }} />{names[id]}</li>)}
    <li><span className="line municipal" />{t('नगरपालिका सीमाना', 'Municipal boundary')}</li>
    <li><span className="line ward" />{t('वडा सीमाना र नम्बर', 'Ward boundary and number')}</li>
  </ul>;
}

export function WardMap({ ids, names, title }: Props) {
  const { t, num } = useSite();
  const [open, setOpen] = useState(false);
  const box = useMemo(() => boundsOf(ids), [ids.join()]);
  return <>
    <button type="button" className="ward-map" onClick={() => setOpen(true)} aria-label={t(`${title}: नक्सा ठूलो पार्नुहोस्`, `${title}: enlarge the map`)}>
      <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} role="img" aria-label={title}><Shapes ids={ids} unit={Math.max(box.w, box.h) / 100} numbers={num} /></svg>
      <span className="ward-map-open"><Maximize2 size={15} aria-hidden="true" />{t('नक्सा ठूलो पार्नुहोस्', 'Enlarge map')}</span>
    </button>
    {open && <LargeMap ids={ids} names={names} title={title} home={box} onClose={() => setOpen(false)} />}
  </>;
}

function LargeMap({ ids, names, title, home, onClose }: Props & { home: Box; onClose: () => void }) {
  const { t, num, content, pick } = useSite();
  const [view, setView] = useState(home);
  const [selected, setSelected] = useState<string>();
  const svg = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);
  const ward = wards.find((w) => key(w) === selected);

  const clamp = (v: Box): Box => {
    const w = Math.min(home.w, Math.max(home.w / 8, v.w));
    const h = (w * home.h) / home.w;
    return { w, h, x: Math.min(home.x + home.w - w, Math.max(home.x, v.x)), y: Math.min(home.y + home.h - h, Math.max(home.y, v.y)) };
  };
  const zoom = (factor: number, cx = 0.5, cy = 0.5) => setView((v) => {
    const w = Math.min(home.w, Math.max(home.w / 8, v.w * factor));
    const h = (w * home.h) / home.w;
    return clamp({ w, h, x: v.x + (v.w - w) * cx, y: v.y + (v.h - h) * cy });
  });
  const pan = (dx: number, dy: number) => setView((v) => clamp({ ...v, x: v.x + v.w * dx, y: v.y + v.h * dy }));
  const share = (x: number, y: number) => {
    const r = svg.current!.getBoundingClientRect();
    return [(x - r.left) / r.width, (y - r.top) / r.height];
  };

  useEffect(() => {
    const el = svg.current!;
    const wheel = (e: WheelEvent) => { e.preventDefault(); const [cx, cy] = share(e.clientX, e.clientY); zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, cx, cy); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  const down = (e: PointerEvent) => { pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pointers.current.size === 1) moved.current = false; };
  const move = (e: PointerEvent) => {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    if (Math.hypot(now.x - last.x, now.y - last.y) > 3) { moved.current = true; svg.current!.setPointerCapture(e.pointerId); }
    if (!moved.current) return;
    if (other) {
      const [cx, cy] = share((now.x + other.x) / 2, (now.y + other.y) / 2);
      zoom(Math.hypot(last.x - other.x, last.y - other.y) / Math.max(1, Math.hypot(now.x - other.x, now.y - other.y)), cx, cy);
    } else {
      const r = svg.current!.getBoundingClientRect();
      pan((last.x - now.x) / r.width, (last.y - now.y) / r.height);
    }
    pointers.current.set(e.pointerId, now);
  };
  const up = (e: PointerEvent) => { pointers.current.delete(e.pointerId); };
  const keys: Record<string, () => void> = {
    ArrowLeft: () => pan(-0.12, 0), ArrowRight: () => pan(0.12, 0), ArrowUp: () => pan(0, -0.12), ArrowDown: () => pan(0, 0.12),
    '+': () => zoom(0.75), '=': () => zoom(0.75), '-': () => zoom(1.33), '0': () => setView(home),
  };
  const info = content.settings.constituency;

  return <Dialog label={title} onClose={onClose} className="map-dialog">
    <header><h3>{title}</h3><button type="button" onClick={onClose} aria-label={t('बन्द गर्नुहोस्', 'Close')}><X size={20} /></button></header>
    <div className="map-dialog-grid">
      <div className="map-stage">
        <svg ref={svg} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} tabIndex={0} role="application"
          aria-label={t('नक्सा: तीर कुञ्जीले सार्नुहोस्, + र - ले जुम गर्नुहोस्, ० ले पूरा नक्सा देखाउनुहोस्', 'Map: arrow keys move, + and - zoom, 0 shows the whole map')}
          onKeyDown={(e) => { if (keys[e.key]) { e.preventDefault(); keys[e.key](); } }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>
          <Shapes ids={ids} unit={view.w / 100} selected={selected} onSelect={(id) => { if (!moved.current) setSelected(id); }} numbers={num} />
        </svg>
        <div className="map-zoom"><button type="button" onClick={() => zoom(0.75)} aria-label={t('ठूलो', 'Zoom in')}><Plus size={18} /></button><button type="button" onClick={() => zoom(1.33)} aria-label={t('सानो', 'Zoom out')}><Minus size={18} /></button><button type="button" onClick={() => setView(home)} aria-label={t('पूरा नक्सा', 'Whole map')}><RotateCcw size={16} /></button></div>
      </div>
      <aside>
        <p className="map-selected" role="status">{ward ? <><strong>{names[ward.m]} · {t(`वडा ${num(ward.w)}`, `Ward ${ward.w}`)}</strong>{t(`क्षेत्रफल करिब ${num(ward.a)} वर्ग किमी (स्रोत नक्साअनुसार)`, `About ${ward.a} sq km (from the source map)`)}</> : t('वडा छान्नुहोस्।', 'Choose a ward.')}</p>
        {ids.map((id) => <div key={id} className="map-wards"><h4>{names[id]}</h4><div>{wards.filter((w) => w.m === id).map((w) => <button type="button" key={key(w)} aria-pressed={selected === key(w)} aria-label={t(`${names[id]} वडा ${num(w.w)}`, `${names[id]} ward ${w.w}`)} onClick={() => setSelected(key(w))}>{num(w.w)}</button>)}</div></div>)}
        <Legend ids={ids} names={names} />
        <small>{pick(info.mapNote)}</small>
        <small>{pick(info.mapCredit)}</small>
      </aside>
    </div>
  </Dialog>;
}
