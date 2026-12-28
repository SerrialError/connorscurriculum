// Drawing primitives shared by the AP Physics C: Mechanics figure generators
// (scripts/kinematics-figures.mjs, scripts/dynamics-figures.mjs, scripts/energy-figures.mjs): one
// palette, one font, white backgrounds, and plain SVG with no scripts, so every unit's figures look
// alike.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const LESSONS = join(ROOT, 'src/content/lessons/apphysc-mech');
export const QUESTION_IMAGES = join(ROOT, 'src/content/questions/apphysc-mech/images');

export const INK = '#1d2321';
export const BLUE = '#1f6f8b';
export const RED = '#b5452f';
export const GREEN = '#3f8f5a';
export const GREY = '#5b6460';
export const GRID = '#dfe3e1';
export const AXIS = '#9aa29e';
export const COLORS = { [INK]: 'k', [BLUE]: 'b', [RED]: 'r', [GREEN]: 'g', [GREY]: 'm' };

export const r1 = (n) => Math.round(n * 10) / 10;
export const rad = (deg) => (deg * Math.PI) / 180;
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------------------------------------------------------------------------------------------
// Drawing primitives
// ---------------------------------------------------------------------------------------------

export function svg(width, height, body) {
  const markers = Object.entries(COLORS)
    .map(
      ([color, id]) =>
        `<marker id="a${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${color}"/></marker>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Helvetica, Arial, sans-serif">
<rect width="${width}" height="${height}" fill="#fff"/>
<defs>${markers}</defs>${body.join('')}</svg>
`;
}

/**
 * Text. `s` may contain *italic* runs (for variables) and _subscript_ runs written as x_{0}.
 * Options: size, anchor (start, middle, end), fill, weight.
 */
export function text(x, y, s, { size = 15, anchor = 'start', fill = INK, weight = 'normal' } = {}) {
  const parts = [];
  // Tokens: *italic*, _{sub}, ^{sup}, plain text.
  const re = /\*([^*]+)\*|_\{([^}]+)\}|\^\{([^}]+)\}|([^*_^]+|[_^*])/g;
  let m;
  let shift = 0; // current baseline shift, restored after a sub/superscript
  while ((m = re.exec(s))) {
    const prev = shift;
    const reset = prev ? ` dy="${-prev}"` : '';
    shift = 0;
    if (m[1]) parts.push(`<tspan font-style="italic"${reset}>${esc(m[1])}</tspan>`);
    else if (m[2] || m[3]) {
      // A sub/superscript right after another one moves straight from the old shift to the new
      // one in a single dy (browsers ignore dy on an empty tspan, so a separate reset is lost).
      shift = m[2] ? size * 0.3 : -size * 0.38;
      parts.push(`<tspan font-size="${r1(size * 0.72)}" dy="${r1(shift - prev)}">${esc(m[2] || m[3])}</tspan>`);
    } else parts.push(`<tspan${reset}>${esc(m[4])}</tspan>`);
  }
  const w = weight === 'normal' ? '' : ` font-weight="${weight}"`;
  return `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}"${w}>${parts.join('')}</text>`;
}

export const title = (width, s) => text(width / 2, 26, s, { size: 16, anchor: 'middle', weight: 'bold' });

export function line(x1, y1, x2, y2, { stroke = INK, width = 2, dash = '', cap = '' } = {}) {
  const d = dash ? ` stroke-dasharray="${dash}"` : '';
  const c = cap ? ` stroke-linecap="${cap}"` : '';
  return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${stroke}" stroke-width="${width}"${d}${c}/>`;
}

export function arrow(x1, y1, x2, y2, { color = INK, width = 2.5, dash = '', both = false } = {}) {
  const id = COLORS[color];
  const d = dash ? ` stroke-dasharray="${dash}"` : '';
  const start = both ? ` marker-start="url(#a${id})"` : '';
  return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${color}" stroke-width="${width}"${d} marker-end="url(#a${id})"${start}/>`;
}

export const dot = (x, y, { r = 5, fill = INK, stroke = '' } = {}) =>
  `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="2"` : ''}/>`;

export const path = (d, { stroke = INK, width = 2.5, fill = 'none', dash = '', opacity = 1 } = {}) =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}"${dash ? ` stroke-dasharray="${dash}"` : ''}${opacity < 1 ? ` fill-opacity="${opacity}"` : ''}/>`;

/** An arc for marking an angle at (cx, cy), from angle a1 to a2 in degrees (0 = right, counterclockwise). */
export function angleArc(cx, cy, radius, a1, a2, color = GREY) {
  const p = (a) => [cx + radius * Math.cos(rad(a)), cy - radius * Math.sin(rad(a))];
  const [x1, y1] = p(a1);
  const [x2, y2] = p(a2);
  const large = Math.abs(a2 - a1) > 180 ? 1 : 0;
  return path(`M${r1(x1)},${r1(y1)} A${radius},${radius} 0 ${large} 0 ${r1(x2)},${r1(y2)}`, { stroke: color, width: 1.5 });
}

// ---------------------------------------------------------------------------------------------
// Pieces for force diagrams
// ---------------------------------------------------------------------------------------------

export const FILL = '#e8efec';
export const SHADE = '#c9d6d1';

/** A rectangle with an optional centered label. */
export function box(x, y, w, h, label = '', { fill = FILL, stroke = INK, size = 16 } = {}) {
  const out = [`<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`];
  if (label) out.push(text(x + w / 2, y + h / 2 + size * 0.35, label, { size, anchor: 'middle' }));
  return out.join('');
}

/** A rectangle of width w and height h sitting on a surface tilted `deg` up to the right, its bottom-center at (x, y). */
export function tiltedBox(x, y, w, h, deg, label = '') {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  const pts = [
    [-w / 2, 0],
    [w / 2, 0],
    [w / 2, h],
    [-w / 2, h],
  ].map(([u, v]) => [x + u * c - v * s, y - u * s - v * c]);
  const out = [`<polygon points="${pts.map(([a, b]) => `${r1(a)},${r1(b)}`).join(' ')}" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`];
  if (label) out.push(text(x - (h / 2) * s, y - (h / 2) * c + 5, label, { size: 15, anchor: 'middle' }));
  return out.join('');
}

/** A surface from (x1, y) to (x2, y) with hatching underneath. */
export function ground(x1, x2, y, { step = 14 } = {}) {
  const out = [line(x1, y, x2, y, { stroke: INK, width: 2 })];
  for (let x = x1 + 4; x < x2; x += step) out.push(line(x, y + 1, x - 8, y + 9, { stroke: GREY, width: 1.2 }));
  return out.join('');
}

/** A ceiling from (x1, y) to (x2, y) with hatching above. */
export function ceiling(x1, x2, y, { step = 14 } = {}) {
  const out = [line(x1, y, x2, y, { stroke: INK, width: 2 })];
  for (let x = x1 + 4; x < x2; x += step) out.push(line(x, y - 1, x + 8, y - 9, { stroke: GREY, width: 1.2 }));
  return out.join('');
}

/** A vertical wall at x from y1 to y2, hatched on the left. */
export function wall(x, y1, y2, { step = 14 } = {}) {
  const out = [line(x, y1, x, y2, { stroke: INK, width: 2 })];
  for (let y = y1 + 4; y < y2; y += step) out.push(line(x - 1, y, x - 9, y + 8, { stroke: GREY, width: 1.2 }));
  return out.join('');
}

/** A zigzag spring from (x1, y1) to (x2, y2) with straight leads at each end. */
export function spring(x1, y1, x2, y2, { coils = 8, amp = 9, lead = 12, color = INK } = {}) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const px = -uy;
  const py = ux;
  const pts = [[x1, y1], [x1 + ux * lead, y1 + uy * lead]];
  const body = len - 2 * lead;
  const n = coils * 2;
  for (let i = 1; i < n; i++) {
    const t = lead + (body * i) / n;
    const side = i % 2 ? 1 : -1;
    pts.push([x1 + ux * t + px * amp * side, y1 + uy * t + py * amp * side]);
  }
  pts.push([x2 - ux * lead, y2 - uy * lead], [x2, y2]);
  return path(`M${pts.map(([a, b]) => `${r1(a)},${r1(b)}`).join(' L')}`, { stroke: color, width: 2 });
}

/** A pulley wheel at (cx, cy). */
export const pulley = (cx, cy, r = 18) =>
  `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2"/>` + dot(cx, cy, { r: 3 });

/** The center-of-mass symbol: a circle with alternate quarters filled. */
export function cmMark(cx, cy, r = 9, color = RED) {
  const q = (a1, a2) => {
    const p = (a) => `${r1(cx + r * Math.cos(rad(a)))},${r1(cy - r * Math.sin(rad(a)))}`;
    return `<path d="M${r1(cx)},${r1(cy)} L${p(a1)} A${r},${r} 0 0 0 ${p(a2)} Z" fill="${color}"/>`;
  };
  return `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="#fff" stroke="${color}" stroke-width="2"/>` + q(0, 90) + q(180, 270);
}

/**
 * A free-body diagram: a dot at (cx, cy) with one arrow per force. Each force is
 * { angle (degrees, 0 = right, counterclockwise), len (px), label, color, shift (px sideways, to
 * draw two same-direction forces side by side), lx, ly (label nudge) }.
 */
export function fbd(cx, cy, forces, { size = 15 } = {}) {
  const out = [];
  for (const f of forces) {
    const c = Math.cos(rad(f.angle));
    const s = Math.sin(rad(f.angle));
    const sx = (f.shift ?? 0) * -s;
    const sy = (f.shift ?? 0) * -c;
    const x0 = cx + sx;
    const y0 = cy + sy;
    const x1 = x0 + f.len * c;
    const y1 = y0 - f.len * s;
    out.push(arrow(x0, y0, x1, y1, { color: f.color ?? BLUE, width: 2.8, dash: f.dash ?? '' }));
    if (f.label) {
      const anchor = c > 0.35 ? 'start' : c < -0.35 ? 'end' : 'middle';
      const lx = x1 + 10 * c + (f.lx ?? 0);
      const ly = y1 - 10 * s + (s < -0.35 ? 14 : s > 0.35 ? -2 : 5) + (f.ly ?? 0);
      out.push(text(lx, ly, f.label, { size, anchor, fill: f.color ?? BLUE }));
    }
  }
  out.push(dot(cx, cy, { r: 6 }));
  return out.join('');
}

/** A panel heading centered at x. */
export const heading = (x, y, s, opts = {}) => text(x, y, s, { size: 15, anchor: 'middle', weight: 'bold', ...opts });
/** A thin vertical divider between panels. */
export const divider = (x, y1, y2) => line(x, y1, x, y2, { stroke: GRID, width: 1.5 });

// ---------------------------------------------------------------------------------------------
// Graphs
// ---------------------------------------------------------------------------------------------

/**
 * A set of axes in the box (x, y, w, h) for data ranges [x0, x1] × [y0, y1]. Returns the drawing
 * functions bound to its scale. The horizontal axis is drawn at value 0 when 0 is in range.
 * `labelsAbove` lists x ticks whose labels go above the axis, for example where a shaded area lies below it.
 */
export function axes({ x, y, w, h, xr, yr, xlabel, ylabel, xticks = [], yticks = [], grid = true, tickLabels = true, labelsAbove = [] }) {
  const [x0, x1] = xr;
  const [y0, y1] = yr;
  const X = (v) => x + ((v - x0) / (x1 - x0)) * w;
  const Y = (v) => y + h - ((v - y0) / (y1 - y0)) * h;
  const out = [];
  if (grid) {
    for (const t of xticks) out.push(line(X(t), y, X(t), y + h, { stroke: GRID, width: 1 }));
    for (const t of yticks) out.push(line(x, Y(t), x + w, Y(t), { stroke: GRID, width: 1 }));
  }
  const zeroY = y0 <= 0 && y1 >= 0 ? Y(0) : y + h;
  out.push(arrow(x, y + h, x, y - 10, { color: INK, width: 1.6 }));
  out.push(arrow(x, zeroY, x + w + 12, zeroY, { color: INK, width: 1.6 }));
  if (y0 < 0) out.push(line(x, Y(y0), x, y + h, { stroke: INK, width: 1.6 }));
  if (tickLabels) {
    for (const t of xticks) {
      if (t === 0) continue;
      out.push(line(X(t), zeroY - 4, X(t), zeroY + 4, { stroke: INK, width: 1.2 }));
      out.push(text(X(t), labelsAbove.includes(t) ? zeroY - 9 : zeroY + 18, fmt(t), { size: 13, anchor: 'middle', fill: GREY }));
    }
    for (const t of yticks) {
      out.push(line(x - 4, Y(t), x + 4, Y(t), { stroke: INK, width: 1.2 }));
      out.push(text(x - 8, Y(t) + 4.5, fmt(t), { size: 13, anchor: 'end', fill: GREY }));
    }
  }
  if (xlabel) out.push(text(x + w + 16, zeroY + 5, xlabel, { size: 14 }));
  if (ylabel) out.push(text(x, y - 16, ylabel, { size: 14, anchor: 'middle' }));
  const curve = (f, a = x0, b = x1, opts = {}) => {
    const n = 160;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = a + ((b - a) * i) / n;
      pts.push(`${r1(X(t))},${r1(Y(f(t)))}`);
    }
    return path(`M${pts.join(' L')}`, { stroke: BLUE, ...opts });
  };
  const poly = (points, opts = {}) => path(`M${points.map(([a, b]) => `${r1(X(a))},${r1(Y(b))}`).join(' L')}`, { stroke: BLUE, ...opts });
  /** Shaded region between f and the axis from a to b. */
  const area = (f, a, b, fill) => {
    const n = 80;
    const pts = [`${r1(X(a))},${r1(Y(0))}`];
    for (let i = 0; i <= n; i++) {
      const t = a + ((b - a) * i) / n;
      pts.push(`${r1(X(t))},${r1(Y(f(t)))}`);
    }
    pts.push(`${r1(X(b))},${r1(Y(0))}`);
    return `<path d="M${pts.join(' L')} Z" fill="${fill}" fill-opacity="0.22" stroke="none"/>`;
  };
  return { out, X, Y, curve, poly, area };
}

export const fmt = (n) => String(n).replace('-', '−');
export const range = (a, b, step = 1) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => r1(a + i * step));

export function write(dir, name, content) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, name), content);
}
