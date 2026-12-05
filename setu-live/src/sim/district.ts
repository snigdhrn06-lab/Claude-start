// The synthetic district: an organic outline (not a real map), 120 villages,
// 4 blocks, branches, 40 agents, 30 SHGs, rivers and roads.
import { Delaunay } from 'd3-delaunay';
import { Rng, stream, normal } from './prng';

export const WORLD_W = 1000;
export const WORLD_H = 640;

export type Pt = [number, number];

export interface Village { id: number; code: string; x: number; y: number; block: number; agent: number; shgs: number[]; weight: number; name: string }
export interface Branch { id: number; block: number; bank: 'PSB' | 'RRB'; name: string; x: number; y: number }
export interface Agent { id: number; code: string; name: string; x: number; y: number; radius: number; block: number; goneMonth: number | null; gaming: boolean }
export interface Shg { id: number; name: string; x: number; y: number; villages: number[]; sakhis: number }
export interface District {
  outline: Pt[];
  villages: Village[];
  blocks: { id: number; name: string; cx: number; cy: number; cell: Pt[] }[];
  branches: Branch[];
  agents: Agent[];
  shgs: Shg[];
  rivers: Pt[][];
  roads: [Pt, Pt][];
}

export function pointInPoly(x: number, y: number, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function makeOutline(r: Rng): Pt[] {
  const n = 200;
  const harmonics = Array.from({ length: 6 }, (_, k) => ({ k: k + 2, a: (0.11 / (k + 1.2)) * (0.6 + r()), ph: r() * Math.PI * 2 }));
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const th = (i / n) * Math.PI * 2;
    let f = 1;
    for (const h of harmonics) f += h.a * Math.sin(h.k * th + h.ph);
    f += 0.012 * Math.sin(17 * th + harmonics[0].ph) + 0.008 * Math.sin(29 * th);
    pts.push([500 + 430 * f * Math.cos(th), 320 + 270 * f * Math.sin(th)]);
  }
  // smooth twice
  let out = pts;
  for (let pass = 0; pass < 2; pass++) {
    out = out.map((p, i) => {
      const a = out[(i - 1 + n) % n];
      const b = out[(i + 1) % n];
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4] as Pt;
    });
  }
  return out;
}

function poissonDisc(r: Rng, radius: number, inside: (x: number, y: number) => boolean): Pt[] {
  const cell = radius / Math.SQRT2;
  const gw = Math.ceil(WORLD_W / cell);
  const gh = Math.ceil(WORLD_H / cell);
  const grid = new Int32Array(gw * gh).fill(-1);
  const pts: Pt[] = [];
  const active: number[] = [];
  const add = (p: Pt) => {
    pts.push(p);
    active.push(pts.length - 1);
    grid[Math.floor(p[1] / cell) * gw + Math.floor(p[0] / cell)] = pts.length - 1;
  };
  add([500 + (r() - 0.5) * 40, 320 + (r() - 0.5) * 40]);
  while (active.length) {
    const ai = Math.floor(r() * active.length);
    const p = pts[active[ai]];
    let found = false;
    for (let k = 0; k < 30; k++) {
      const a = r() * Math.PI * 2;
      const d = radius * (1 + r());
      const x = p[0] + Math.cos(a) * d;
      const y = p[1] + Math.sin(a) * d;
      if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H || !inside(x, y)) continue;
      const gx = Math.floor(x / cell);
      const gy = Math.floor(y / cell);
      let ok = true;
      for (let yy = Math.max(0, gy - 2); yy <= Math.min(gh - 1, gy + 2) && ok; yy++)
        for (let xx = Math.max(0, gx - 2); xx <= Math.min(gw - 1, gx + 2); xx++) {
          const q = grid[yy * gw + xx];
          if (q >= 0 && (pts[q][0] - x) ** 2 + (pts[q][1] - y) ** 2 < radius * radius) {
            ok = false;
            break;
          }
        }
      if (ok) {
        add([x, y]);
        found = true;
        break;
      }
    }
    if (!found) active.splice(ai, 1);
  }
  return pts;
}

function kmeans(r: Rng, pts: Pt[], k: number, iters = 25, init?: Pt[]): { centers: Pt[]; assign: number[] } {
  let centers: Pt[] = init ? init.map((c) => [...c] as Pt) : [];
  if (!init) {
    // k-means++ style seeding
    centers.push(pts[Math.floor(r() * pts.length)]);
    while (centers.length < k) {
      const d = pts.map((p) => Math.min(...centers.map((c) => (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2)));
      const tot = d.reduce((a, b) => a + b, 0);
      let x = r() * tot;
      let idx = 0;
      for (; idx < d.length - 1; idx++) {
        x -= d[idx];
        if (x <= 0) break;
      }
      centers.push([...pts[idx]] as Pt);
    }
  }
  let assign = new Array(pts.length).fill(0);
  for (let it = 0; it < iters; it++) {
    assign = pts.map((p) => {
      let best = 0;
      let bd = Infinity;
      centers.forEach((c, i) => {
        const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2;
        if (d < bd) { bd = d; best = i; }
      });
      return best;
    });
    centers = centers.map((c, i) => {
      let sx = 0, sy = 0, n = 0;
      pts.forEach((p, j) => { if (assign[j] === i) { sx += p[0]; sy += p[1]; n++; } });
      return n ? ([sx / n, sy / n] as Pt) : c;
    });
  }
  return { centers, assign };
}

function noisyLine(r: Rng, a: Pt, b: Pt, depth: number, amp: number): Pt[] {
  let pts: Pt[] = [a, b];
  let s = amp;
  for (let d = 0; d < depth; d++) {
    const next: Pt[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      const dx = q[0] - p[0], dy = q[1] - p[1];
      const len = Math.hypot(dx, dy) || 1;
      const off = normal(r) * s;
      next.push(p, [mx - (dy / len) * off, my + (dx / len) * off]);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
    s *= 0.55;
  }
  return pts;
}

const VILLAGE_SYL = ['Ram', 'Sita', 'Bel', 'Dhar', 'Kus', 'Mad', 'Har', 'Bar', 'Sar', 'Pip', 'Mah', 'Nau', 'Ach', 'Bish', 'Chan', 'Gok', 'Jag', 'Kal', 'Lak', 'Man', 'Pur', 'Rup', 'Shiv', 'Tar'];
const VILLAGE_END = ['pur', 'ganj', 'garh', 'nagar', 'tola', 'wa', 'auli', 'hi', 'ra', 'pura', 'bari', 'dih'];
const BLOCK_NAMES = ['North block', 'East block', 'South block', 'West block'];
const AGENT_NAMES = ['Rekha', 'Manoj', 'Anita', 'Suresh', 'Pooja', 'Rajesh', 'Kiran', 'Dinesh', 'Savita', 'Amit', 'Geeta', 'Vikas', 'Neelam', 'Sanjay', 'Usha', 'Ravi', 'Meena', 'Ashok', 'Lalita', 'Pankaj'];
const SHG_NAMES = ['Jeevika', 'Ujala', 'Pragati', 'Sakhi', 'Asha', 'Disha', 'Kiran', 'Laxmi', 'Saraswati', 'Durga', 'Ganga', 'Kamla', 'Nari Shakti', 'Roshni', 'Savera'];

export function buildDistrict(seed: number): District {
  const r = stream(seed, 'district');
  const outline = makeOutline(r);
  // inset test so villages keep off the edge
  const inside = (x: number, y: number) => {
    if (!pointInPoly(x, y, outline)) return false;
    for (let i = 0; i < outline.length; i += 4) if (Math.hypot(outline[i][0] - x, outline[i][1] - y) < 22) return false;
    return true;
  };
  let radius = 60;
  let pts: Pt[] = [];
  for (let tries = 0; tries < 20; tries++) {
    pts = poissonDisc(stream(seed, 'pd' + tries), radius, inside);
    if (pts.length >= 120) break;
    radius -= 3;
  }
  // keep 120, dropping at random
  while (pts.length > 120) pts.splice(Math.floor(r() * pts.length), 1);

  const blockInit: Pt[] = [[500, 170], [740, 330], [500, 480], [260, 320]];
  const blk = kmeans(r, pts, 4, 30, blockInit);
  const ag = kmeans(r, pts, 40, 25);

  const villages: Village[] = pts.map((p, i) => ({
    id: i,
    code: 'V' + String(i + 1).padStart(3, '0'),
    x: p[0],
    y: p[1],
    block: blk.assign[i],
    agent: ag.assign[i],
    shgs: [],
    weight: Math.exp(normal(r) * 0.55),
    name: VILLAGE_SYL[Math.floor(r() * VILLAGE_SYL.length)] + VILLAGE_END[Math.floor(r() * VILLAGE_END.length)],
  }));

  const delaunay = Delaunay.from(blk.centers);
  const vor = delaunay.voronoi([-50, -50, WORLD_W + 50, WORLD_H + 50]);
  const blocks = blk.centers.map((c, i) => ({ id: i, name: BLOCK_NAMES[i], cx: c[0], cy: c[1], cell: (vor.cellPolygon(i) as Pt[]) ?? [] }));

  const branches: Branch[] = blocks.map((b, i) => {
    let best = villages[0];
    let bd = Infinity;
    for (const v of villages) {
      if (v.block !== i) continue;
      const d = (v.x - b.cx) ** 2 + (v.y - b.cy) ** 2;
      if (d < bd) { bd = d; best = v; }
    }
    const bank = i % 2 === 0 ? 'PSB' : 'RRB';
    return { id: i, block: i, bank, name: `${bank === 'PSB' ? 'Public sector bank' : 'Regional rural bank'} · ${b.name}`, x: best.x + 10, y: best.y - 8 };
  });

  const gone = new Set<number>();
  while (gone.size < 5) gone.add(Math.floor(r() * 40));
  const goneMonths = [-6, 4, 11, 19, 30];
  const goneArr = [...gone];
  const agents: Agent[] = ag.centers.map((c, i) => {
    const vs = villages.filter((v) => v.agent === i);
    const radius = Math.max(30, ...vs.map((v) => Math.hypot(v.x - c[0], v.y - c[1]))) * 1.15;
    const gi = goneArr.indexOf(i);
    return {
      id: i,
      code: 'BC' + String(i + 1).padStart(2, '0'),
      name: AGENT_NAMES[i % AGENT_NAMES.length],
      x: c[0] + (r() - 0.5) * 14,
      y: c[1] + (r() - 0.5) * 14,
      radius,
      block: vs[0]?.block ?? 0,
      goneMonth: gi >= 0 ? goneMonths[gi] : null,
      gaming: false,
    };
  });
  // two agents who will try to game the bonus (never one that has gone)
  let g = 0;
  for (let i = 7; g < 2 && i < 40; i += 13) if (agents[i].goneMonth === null) { agents[i].gaming = true; g++; }

  const shgCenters = [...villages].sort(() => 0).filter((_, i) => i % 4 === 0).slice(0, 30);
  const shgs: Shg[] = shgCenters.map((c, i) => {
    const count = 2 + Math.floor(r() * 5);
    const near = [...villages].sort((a, b) => (a.x - c.x) ** 2 + (a.y - c.y) ** 2 - ((b.x - c.x) ** 2 + (b.y - c.y) ** 2)).slice(0, count);
    near.forEach((v) => v.shgs.push(i));
    return { id: i, name: `${SHG_NAMES[i % SHG_NAMES.length]} SHG ${Math.floor(i / SHG_NAMES.length) + 1}`, x: c.x + 6, y: c.y + 6, villages: near.map((v) => v.id), sakhis: 1 + Math.floor(r() * 2) };
  });

  // rivers cross the district
  const rivers: Pt[][] = [
    noisyLine(r, [40, 140 + r() * 80], [960, 420 + r() * 120], 7, 70),
    noisyLine(r, [380 + r() * 80, -20], [560 + r() * 120, 660], 7, 60),
  ];

  // roads: minimum spanning tree over villages + branches (Prim)
  const nodes: Pt[] = [...villages.map((v) => [v.x, v.y] as Pt), ...branches.map((b) => [b.x, b.y] as Pt)];
  const inTree = new Uint8Array(nodes.length);
  const dist = new Float64Array(nodes.length).fill(Infinity);
  const from = new Int32Array(nodes.length).fill(-1);
  dist[0] = 0;
  const roads: [Pt, Pt][] = [];
  for (let it = 0; it < nodes.length; it++) {
    let u = -1;
    for (let i = 0; i < nodes.length; i++) if (!inTree[i] && (u < 0 || dist[i] < dist[u])) u = i;
    inTree[u] = 1;
    if (from[u] >= 0) roads.push([nodes[from[u]], nodes[u]]);
    for (let i = 0; i < nodes.length; i++) {
      if (inTree[i]) continue;
      const d = Math.hypot(nodes[i][0] - nodes[u][0], nodes[i][1] - nodes[u][1]);
      if (d < dist[i]) { dist[i] = d; from[i] = u; }
    }
  }

  return { outline, villages, blocks, branches, agents, shgs, rivers, roads };
}
