// Turns public/maps/bhaktapur-2-wards.geojson into the drawing data used by WardMap.
// It only projects and rounds the source coordinates. No boundary is simplified, moved or invented.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const geo = JSON.parse(fs.readFileSync(path.join(root, 'public/maps/bhaktapur-2-wards.geojson'), 'utf8'));
const ids = { 'Madhyapur Thimi': 'thimi', Suryabinayak: 'suryabinayak' };
const all = geo.features.flatMap((f) => f.geometry.coordinates.flat(f.geometry.type === 'MultiPolygon' ? 2 : 1));
const lat0 = (Math.min(...all.map((p) => p[1])) + Math.max(...all.map((p) => p[1]))) / 2;
const k = Math.cos((lat0 * Math.PI) / 180);
const x0 = Math.min(...all.map((p) => p[0] * k));
const y1 = Math.max(...all.map((p) => p[1]));
const scale = 2000 / (Math.max(...all.map((p) => p[0] * k)) - x0);
const project = ([lon, lat]) => [Math.round((lon * k - x0) * scale * 2) / 2, Math.round((y1 - lat) * scale * 2) / 2];

const inside = ([x, y], ring) => ring.reduce((c, [xi, yi], i) => {
  const [xj, yj] = ring[(i || ring.length) - 1];
  return yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi ? !c : c;
}, false);
const edgeDistance = ([x, y], ring) => Math.min(...ring.slice(1).map(([bx, by], i) => {
  const [ax, ay] = ring[i];
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
}));
// The label goes to the grid point that is farthest from the ward's own border.
const labelPoint = (ring) => {
  const xs = ring.map((p) => p[0]); const ys = ring.map((p) => p[1]);
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let best = { d: -1, p: ring[0] };
  for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) {
    const p = [l + ((r - l) * i) / 30, t + ((b - t) * j) / 30];
    if (!inside(p, ring)) continue;
    const d = edgeDistance(p, ring);
    if (d > best.d) best = { d, p };
  }
  return best.p.map(Math.round);
};

const wards = geo.features.map((f) => {
  const polygons = (f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates])
    .map((poly) => poly.map((ring) => ring.map(project).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1])));
  const outer = polygons.map((p) => p[0]).sort((a, b) => b.length - a.length)[0];
  const pts = polygons.flat(2);
  return {
    m: ids[f.properties.municipality], w: f.properties.ward, a: Math.round(f.properties.source_area_sqkm * 100) / 100, l: labelPoint(outer),
    b: [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))],
    d: polygons.flat().map((ring) => `M${ring.map((p) => p.join(' ')).join('L')}Z`).join(''),
  };
}).sort((a, b) => a.m.localeCompare(b.m) || a.w - b.w);
if (wards.filter((w) => w.m === 'thimi').length !== 9 || wards.filter((w) => w.m === 'suryabinayak').length !== 10) throw new Error('Unexpected ward count in the source file.');
fs.writeFileSync(path.join(root, 'src/lib/wards.json'), JSON.stringify(wards));
console.log(`${wards.length} wards written to src/lib/wards.json`);
