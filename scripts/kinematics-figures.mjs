// Draws the figures for AP Physics C: Mechanics Unit 1 (Kinematics): the lesson diagrams in
// src/content/lessons/apphysc-mech/01-*/ and the practice-question graphs in
// src/content/questions/apphysc-mech/images/unit-1/. Run with `node scripts/kinematics-figures.mjs`.
// Edit a figure here, not in its .svg, or the next run will undo the change. Every number drawn
// here matches the lesson text or question that uses it, so change both together.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LESSONS = join(ROOT, 'src/content/lessons/apphysc-mech');
const QUESTIONS = join(ROOT, 'src/content/questions/apphysc-mech/images/unit-1');

const INK = '#1d2321';
const BLUE = '#1f6f8b';
const RED = '#b5452f';
const GREEN = '#3f8f5a';
const GREY = '#5b6460';
const GRID = '#dfe3e1';
const AXIS = '#9aa29e';
const COLORS = { [INK]: 'k', [BLUE]: 'b', [RED]: 'r', [GREEN]: 'g', [GREY]: 'm' };

const r1 = (n) => Math.round(n * 10) / 10;
const rad = (deg) => (deg * Math.PI) / 180;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------------------------------------------------------------------------------------------
// Drawing primitives
// ---------------------------------------------------------------------------------------------

function svg(width, height, body) {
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
function text(x, y, s, { size = 15, anchor = 'start', fill = INK, weight = 'normal' } = {}) {
  const parts = [];
  // Tokens: *italic*, _{sub}, ^{sup}, plain text.
  const re = /\*([^*]+)\*|_\{([^}]+)\}|\^\{([^}]+)\}|([^*_^]+|[_^*])/g;
  let m;
  let shift = 0; // current baseline shift, restored after a sub/superscript
  while ((m = re.exec(s))) {
    const reset = shift ? ` dy="${-shift}"` : '';
    shift = 0;
    if (m[1]) parts.push(`<tspan font-style="italic"${reset}>${esc(m[1])}</tspan>`);
    else if (m[2]) {
      shift = size * 0.3;
      parts.push(`<tspan font-size="${r1(size * 0.72)}" dy="${r1(shift)}">${esc(m[2])}</tspan>`);
      if (reset) parts.splice(parts.length - 1, 0, `<tspan${reset}></tspan>`);
    } else if (m[3]) {
      shift = -size * 0.38;
      parts.push(`<tspan font-size="${r1(size * 0.72)}" dy="${r1(shift)}">${esc(m[3])}</tspan>`);
      if (reset) parts.splice(parts.length - 1, 0, `<tspan${reset}></tspan>`);
    } else parts.push(`<tspan${reset}>${esc(m[4])}</tspan>`);
  }
  const w = weight === 'normal' ? '' : ` font-weight="${weight}"`;
  return `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}"${w}>${parts.join('')}</text>`;
}

const title = (width, s) => text(width / 2, 26, s, { size: 16, anchor: 'middle', weight: 'bold' });

function line(x1, y1, x2, y2, { stroke = INK, width = 2, dash = '', cap = '' } = {}) {
  const d = dash ? ` stroke-dasharray="${dash}"` : '';
  const c = cap ? ` stroke-linecap="${cap}"` : '';
  return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${stroke}" stroke-width="${width}"${d}${c}/>`;
}

function arrow(x1, y1, x2, y2, { color = INK, width = 2.5, dash = '', both = false } = {}) {
  const id = COLORS[color];
  const d = dash ? ` stroke-dasharray="${dash}"` : '';
  const start = both ? ` marker-start="url(#a${id})"` : '';
  return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${color}" stroke-width="${width}"${d} marker-end="url(#a${id})"${start}/>`;
}

const dot = (x, y, { r = 5, fill = INK, stroke = '' } = {}) =>
  `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="2"` : ''}/>`;

const path = (d, { stroke = INK, width = 2.5, fill = 'none', dash = '', opacity = 1 } = {}) =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}"${dash ? ` stroke-dasharray="${dash}"` : ''}${opacity < 1 ? ` fill-opacity="${opacity}"` : ''}/>`;

/** An arc for marking an angle at (cx, cy), from angle a1 to a2 in degrees (0 = right, counterclockwise). */
function angleArc(cx, cy, radius, a1, a2, color = GREY) {
  const p = (a) => [cx + radius * Math.cos(rad(a)), cy - radius * Math.sin(rad(a))];
  const [x1, y1] = p(a1);
  const [x2, y2] = p(a2);
  const large = Math.abs(a2 - a1) > 180 ? 1 : 0;
  return path(`M${r1(x1)},${r1(y1)} A${radius},${radius} 0 ${large} 0 ${r1(x2)},${r1(y2)}`, { stroke: color, width: 1.5 });
}

// ---------------------------------------------------------------------------------------------
// Graphs
// ---------------------------------------------------------------------------------------------

/**
 * A set of axes in the box (x, y, w, h) for data ranges [x0, x1] × [y0, y1]. Returns the drawing
 * functions bound to its scale. The horizontal axis is drawn at value 0 when 0 is in range.
 */
function axes({ x, y, w, h, xr, yr, xlabel, ylabel, xticks = [], yticks = [], grid = true, tickLabels = true }) {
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
      out.push(text(X(t), zeroY + 18, fmt(t), { size: 13, anchor: 'middle', fill: GREY }));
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

const fmt = (n) => String(n).replace('-', '−');
const range = (a, b, step = 1) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => r1(a + i * step));

function write(dir, name, content) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, name), content);
}

// ---------------------------------------------------------------------------------------------
// 1.1 Scalars and vectors
// ---------------------------------------------------------------------------------------------

const L1 = join(LESSONS, '01-scalars-and-vectors');

// Walk 4 m east, then 3 m north: distance 7 m, displacement 5 m at 37° north of east.
{
  const W = 620;
  const H = 330;
  const s = 60; // px per meter
  const ox = 70;
  const oy = 270;
  const b = [title(W, 'Distance and displacement for the same walk')];
  for (let i = 0; i <= 5; i++) b.push(line(ox + i * s, oy - 3.6 * s, ox + i * s, oy + 0.2 * s, { stroke: GRID, width: 1 }));
  for (let j = 0; j <= 3; j++) b.push(line(ox - 0.2 * s, oy - j * s, ox + 5 * s, oy - j * s, { stroke: GRID, width: 1 }));
  b.push(arrow(ox, oy, ox + 4 * s - 4, oy, { color: GREY, width: 2.5, dash: '7 5' }));
  b.push(arrow(ox + 4 * s, oy, ox + 4 * s, oy - 3 * s + 4, { color: GREY, width: 2.5, dash: '7 5' }));
  b.push(arrow(ox, oy, ox + 4 * s, oy - 3 * s, { color: BLUE, width: 3.5 }));
  b.push(dot(ox, oy, { fill: INK }));
  b.push(text(ox - 10, oy + 22, 'Start', { size: 14, anchor: 'middle' }));
  b.push(text(ox + 4 * s + 12, oy - 3 * s + 4, 'End', { size: 14 }));
  b.push(text(ox + 2 * s, oy + 24, '4 m east', { size: 14, anchor: 'middle', fill: GREY }));
  b.push(text(ox + 4 * s + 12, oy - 1.4 * s, '3 m north', { size: 14, fill: GREY }));
  b.push(text(ox + 2 * s - 16, oy - 1.5 * s - 22, 'displacement: 5 m', { size: 15, anchor: 'end', fill: BLUE, weight: 'bold' }));
  b.push(text(ox + 2 * s - 16, oy - 1.5 * s - 4, 'at 37° north of east', { size: 14, anchor: 'end', fill: BLUE }));
  b.push(angleArc(ox, oy, 46, 0, 36.87));
  b.push(text(ox + 54, oy - 10, '37°', { size: 13, fill: GREY }));
  b.push(text(W - 16, oy - 0.55 * s, 'distance: 4 m + 3 m = 7 m', { size: 14, anchor: 'end', fill: GREY }));
  b.push(text(W - 16, oy - 0.55 * s + 20, 'displacement: √(4² + 3²) = 5 m', { size: 14, anchor: 'end', fill: BLUE }));
  write(L1, 'distance-vs-displacement.svg', svg(W, H, b));
}

// A = 10 m at 37° above +x: Ax = 8, Ay = 6.
{
  const W = 640;
  const H = 360;
  const s = 24;
  const ox = 215;
  const oy = 300;
  const b = [title(W, 'Breaking a vector into components')];
  b.push(arrow(ox - 20, oy, ox + 10.5 * s, oy, { color: INK, width: 1.5 }));
  b.push(arrow(ox, oy + 20, ox, oy - 8 * s, { color: INK, width: 1.5 }));
  b.push(text(ox + 10.5 * s + 6, oy + 5, '*x*', { size: 15 }));
  b.push(text(ox - 6, oy - 8 * s - 6, '*y*', { size: 15, anchor: 'end' }));
  b.push(line(ox + 8 * s, oy, ox + 8 * s, oy - 6 * s, { stroke: GREY, width: 1.5, dash: '5 4' }));
  b.push(arrow(ox, oy, ox + 8 * s - 2, oy, { color: RED, width: 3 }));
  b.push(arrow(ox, oy, ox, oy - 6 * s + 2, { color: GREEN, width: 3 }));
  b.push(line(ox, oy - 6 * s, ox + 8 * s, oy - 6 * s, { stroke: GREY, width: 1.5, dash: '5 4' }));
  b.push(arrow(ox, oy, ox + 8 * s, oy - 6 * s, { color: BLUE, width: 3.5 }));
  b.push(angleArc(ox, oy, 52, 0, 36.87));
  b.push(text(ox + 60, oy - 12, '*θ* = 37°', { size: 14, fill: GREY }));
  b.push(text(ox + 4 * s, oy + 24, '*A*_{x} = *A* cos *θ* = 8 m', { size: 15, anchor: 'middle', fill: RED }));
  b.push(text(ox - 12, oy - 3 * s, '*A*_{y} = *A* sin *θ* = 6 m', { size: 15, anchor: 'end', fill: GREEN }));
  b.push(text(ox + 3.4 * s, oy - 3.9 * s, '*A* = 10 m', { size: 15, anchor: 'end', fill: BLUE, weight: 'bold' }));
  const tx = 440;
  b.push(text(tx, 150, 'Unit-vector form:', { size: 14, fill: GREY }));
  b.push(text(tx, 172, 'A = (8 m) î + (6 m) ĵ', { size: 15 }));
  b.push(text(tx, 206, 'Back to magnitude', { size: 14, fill: GREY }));
  b.push(text(tx, 224, 'and direction:', { size: 14, fill: GREY }));
  b.push(text(tx, 246, '*A* = √(8² + 6²) = 10 m', { size: 15 }));
  b.push(text(tx, 268, '*θ* = tan⁻¹(6/8) = 37°', { size: 15 }));
  write(L1, 'vector-components.svg', svg(W, H, b));
}

// A = 4î + 1ĵ, B = 1î + 3ĵ, C = A + B = 5î + 4ĵ.
{
  const W = 620;
  const H = 340;
  const s = 50;
  const ox = 70;
  const oy = 290;
  const b = [title(W, 'Adding vectors tip to tail, and by components')];
  for (let i = 0; i <= 6; i++) b.push(line(ox + i * s, oy - 4.6 * s, ox + i * s, oy, { stroke: GRID, width: 1 }));
  for (let j = 0; j <= 4; j++) b.push(line(ox, oy - j * s, ox + 6 * s, oy - j * s, { stroke: GRID, width: 1 }));
  b.push(arrow(ox, oy, ox + 4 * s, oy - 1 * s, { color: RED, width: 3 }));
  b.push(arrow(ox + 4 * s, oy - 1 * s, ox + 5 * s, oy - 4 * s, { color: GREEN, width: 3 }));
  b.push(arrow(ox, oy, ox + 5 * s, oy - 4 * s, { color: BLUE, width: 3.5 }));
  b.push(text(ox + 2.2 * s, oy - 0.2 * s + 16, 'A', { size: 16, fill: RED, weight: 'bold' }));
  b.push(text(ox + 4.75 * s, oy - 2.4 * s, 'B', { size: 16, fill: GREEN, weight: 'bold' }));
  b.push(text(ox + 2.1 * s, oy - 2.3 * s, 'C = A + B', { size: 16, fill: BLUE, weight: 'bold', anchor: 'end' }));
  b.push(text(ox + 6 * s + 10, oy + 4, '1 square = 1 m', { size: 12, fill: GREY }));
  const tx = 400;
  b.push(text(tx, 80, 'Add the î parts and the ĵ parts:', { size: 14, fill: GREY }));
  b.push(text(tx, 110, 'A = 4î + 1ĵ', { size: 15, fill: RED }));
  b.push(text(tx, 135, 'B = 1î + 3ĵ', { size: 15, fill: GREEN }));
  b.push(line(tx, 146, tx + 150, 146, { stroke: GREY, width: 1.2 }));
  b.push(text(tx, 170, 'C = 5î + 4ĵ', { size: 15, fill: BLUE, weight: 'bold' }));
  b.push(text(tx, 210, '|C| = √(5² + 4²) = 6.4 m', { size: 15 }));
  b.push(text(tx, 234, 'angle = tan⁻¹(4/5) = 39°', { size: 15 }));
  b.push(text(tx, 258, 'above the +*x*-axis', { size: 15 }));
  write(L1, 'vector-addition.svg', svg(W, H, b));
}

// Unit vectors and a position vector r = 3î + 4ĵ + 2k̂ (drawn in oblique projection).
{
  const W = 520;
  const H = 360;
  const s = 42;
  const ox = 200;
  const oy = 250;
  // Oblique projection: x toward lower left, y right, z up.
  const P = (x, y, z) => [ox + y * s - x * s * 0.55, oy - z * s + x * s * 0.42];
  const b = [title(W, 'Unit vectors î, ĵ, k̂ and a position vector')];
  const ax = (to, label) => {
    const [x2, y2] = P(...to);
    b.push(arrow(ox, oy, x2, y2, { color: INK, width: 1.5 }));
    b.push(text(x2 + (to[0] ? -14 : 8), y2 + (to[2] ? -6 : 16), label, { size: 15 }));
  };
  ax([4.6, 0, 0], '*x*');
  ax([0, 6.2, 0], '*y*');
  ax([0, 0, 4.6], '*z*');
  const [ix, iy] = P(1, 0, 0);
  const [jx, jy] = P(0, 1, 0);
  const [kx, ky] = P(0, 0, 1);
  b.push(arrow(ox, oy, ix, iy, { color: RED, width: 3.5 }));
  b.push(arrow(ox, oy, jx, jy, { color: RED, width: 3.5 }));
  b.push(arrow(ox, oy, kx, ky, { color: RED, width: 3.5 }));
  b.push(text(ix - 20, iy + 2, 'î', { size: 17, fill: RED, weight: 'bold' }));
  b.push(text(jx + 2, jy - 10, 'ĵ', { size: 17, fill: RED, weight: 'bold' }));
  b.push(text(kx - 16, ky + 4, 'k̂', { size: 17, fill: RED, weight: 'bold' }));
  // Box edges to the point (3, 4, 2).
  const [p30x, p30y] = P(3, 0, 0);
  const [p34x, p34y] = P(3, 4, 0);
  const [p04x, p04y] = P(0, 4, 0);
  const [tx, ty] = P(3, 4, 2);
  b.push(line(p30x, p30y, p34x, p34y, { stroke: GREY, width: 1.4, dash: '5 4' }));
  b.push(line(p04x, p04y, p34x, p34y, { stroke: GREY, width: 1.4, dash: '5 4' }));
  b.push(line(p34x, p34y, tx, ty, { stroke: GREY, width: 1.4, dash: '5 4' }));
  b.push(arrow(ox, oy, tx, ty, { color: BLUE, width: 3.5 }));
  b.push(dot(tx, ty, { r: 4.5, fill: BLUE }));
  b.push(text(tx + 10, ty - 8, 'r = 3î + 4ĵ + 2k̂ (m)', { size: 15, fill: BLUE, weight: 'bold' }));
  b.push(text(W - 20, H - 40, 'Each unit vector has length 1 and points', { size: 13, anchor: 'end', fill: GREY }));
  b.push(text(W - 20, H - 22, 'along +*x*, +*y*, or +*z*. Here |r| = √29 ≈ 5.4 m.', { size: 13, anchor: 'end', fill: GREY }));
  write(L1, 'unit-vectors.svg', svg(W, H, b));
}

// One dimension: the sign is the direction.
{
  const W = 560;
  const H = 200;
  const ox = 280;
  const y = 120;
  const s = 30;
  const b = [title(W, 'In one dimension, the sign gives the direction')];
  b.push(arrow(40, y, W - 30, y, { color: INK, width: 1.6, both: true }));
  for (let i = -7; i <= 7; i++) {
    b.push(line(ox + i * s, y - 5, ox + i * s, y + 5, { stroke: INK, width: 1.2 }));
    if (i % 2 === 0) b.push(text(ox + i * s, y + 22, fmt(i), { size: 12, anchor: 'middle', fill: GREY }));
  }
  b.push(text(W - 30, y + 22, '*x* (m)', { size: 13, anchor: 'end' }));
  b.push(arrow(ox, y - 30, ox + 4 * s, y - 30, { color: BLUE, width: 3.5 }));
  b.push(text(ox + 2 * s, y - 42, '*v* = +4 m/s', { size: 15, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  b.push(arrow(ox, y - 30, ox - 4 * s, y - 30, { color: RED, width: 3.5 }));
  b.push(text(ox - 2 * s, y - 42, '*v* = −4 m/s', { size: 15, anchor: 'middle', fill: RED, weight: 'bold' }));
  b.push(text(W / 2, y + 56, 'Same speed (4 m/s), opposite velocities. Pick a positive direction and keep it.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L1, 'one-dimension-signs.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 1.2 Displacement, velocity, and acceleration
// ---------------------------------------------------------------------------------------------

const L2 = join(LESSONS, '01-displacement-velocity-and-acceleration');

// Secant lines on x(t) = t² approaching the tangent at t = 1 s (slope 2 m/s).
{
  const W = 680;
  const H = 400;
  const b = [title(W, 'Average velocity becomes instantaneous velocity')];
  const g = axes({ x: 70, y: 60, w: 330, h: 280, xr: [0, 3.2], yr: [0, 9.6], xlabel: '*t* (s)', ylabel: '*x* (m)', xticks: [0, 1, 2, 3], yticks: [0, 2, 4, 6, 8] });
  b.push(...g.out);
  const f = (t) => t * t;
  b.push(g.curve(f, 0, 3.1, { stroke: INK, width: 2.5 }));
  const secant = (t2, color, dash) => {
    const m = (f(t2) - f(1)) / (t2 - 1);
    const L = (t) => f(1) + m * (t - 1);
    b.push(line(g.X(0.35), g.Y(L(0.35)), g.X(Math.min(3.15, t2 + 0.15)), g.Y(L(Math.min(3.15, t2 + 0.15))), { stroke: color, width: 2, dash }));
    b.push(dot(g.X(t2), g.Y(f(t2)), { r: 4, fill: color }));
    return m;
  };
  secant(3, GREY, '6 4');
  secant(2, GREEN, '6 4');
  secant(1.5, RED, '6 4');
  const T = (t) => 1 + 2 * (t - 1);
  b.push(line(g.X(0.3), g.Y(T(0.3)), g.X(2.6), g.Y(T(2.6)), { stroke: BLUE, width: 3 }));
  b.push(dot(g.X(1), g.Y(1), { r: 5, fill: BLUE }));
  const tx = 465;
  b.push(text(tx, 92, '*x*(*t*) = *t*² (m)', { size: 15 }));
  b.push(text(tx, 124, 'Average velocity from 1 s to:', { size: 13, fill: GREY }));
  b.push(text(tx, 148, '3 s: (9 − 1)/2 = 4 m/s', { size: 14, fill: GREY }));
  b.push(text(tx, 172, '2 s: (4 − 1)/1 = 3 m/s', { size: 14, fill: GREEN }));
  b.push(text(tx, 196, '1.5 s: (2.25 − 1)/0.5 = 2.5 m/s', { size: 14, fill: RED }));
  b.push(text(tx, 220, '1.1 s: 2.1 m/s', { size: 14, fill: INK }));
  b.push(text(tx, 252, 'Tangent at 1 s:', { size: 14, fill: BLUE, weight: 'bold' }));
  b.push(text(tx, 274, '*v* = d*x*/d*t* = 2*t* = 2 m/s', { size: 14, fill: BLUE }));
  b.push(text(tx, 312, 'Each secant is an average', { size: 13, fill: GREY }));
  b.push(text(tx, 330, 'velocity. As Δ*t* → 0 they', { size: 13, fill: GREY }));
  b.push(text(tx, 348, 'approach the tangent.', { size: 13, fill: GREY }));
  write(L2, 'secant-to-tangent.svg', svg(W, H, b));
}

// x = t³ − 6t² + 9t, v = 3t² − 12t + 9, a = 6t − 12, for 0 ≤ t ≤ 4 s.
{
  const W = 620;
  const H = 640;
  const b = [title(W, 'Differentiate down, integrate up')];
  const xs = (t) => t ** 3 - 6 * t ** 2 + 9 * t;
  const vs = (t) => 3 * t ** 2 - 12 * t + 9;
  const as = (t) => 6 * t - 12;
  const left = 80;
  const w = 340;
  const ticks = [0, 1, 2, 3, 4];
  const gx = axes({ x: left, y: 60, w, h: 130, xr: [0, 4.3], yr: [0, 4.5], xlabel: '*t* (s)', ylabel: '*x* (m)', xticks: ticks, yticks: [0, 2, 4] });
  const gv = axes({ x: left, y: 250, w, h: 150, xr: [0, 4.3], yr: [-3.5, 9.5], xlabel: '*t* (s)', ylabel: '*v* (m/s)', xticks: ticks, yticks: [-3, 0, 3, 6, 9] });
  const ga = axes({ x: left, y: 460, w, h: 140, xr: [0, 4.3], yr: [-13, 13], xlabel: '*t* (s)', ylabel: '*a* (m/s²)', xticks: ticks, yticks: [-12, -6, 0, 6, 12] });
  b.push(...gx.out, ...gv.out, ...ga.out);
  for (const t of [1, 3]) {
    b.push(line(gx.X(t), 60, gx.X(t), 400, { stroke: GREEN, width: 1.3, dash: '4 4' }));
  }
  b.push(line(gx.X(2), 60, gx.X(2), 600, { stroke: RED, width: 1.3, dash: '4 4' }));
  b.push(gx.curve(xs, 0, 4, { stroke: INK, width: 2.8 }));
  b.push(gv.curve(vs, 0, 4, { stroke: BLUE, width: 2.8 }));
  b.push(ga.curve(as, 0, 4, { stroke: RED, width: 2.8 }));
  b.push(dot(gx.X(1), gx.Y(4), { r: 4.5, fill: GREEN }));
  b.push(dot(gx.X(3), gx.Y(0), { r: 4.5, fill: GREEN }));
  b.push(dot(gv.X(1), gv.Y(0), { r: 4.5, fill: GREEN }));
  b.push(dot(gv.X(3), gv.Y(0), { r: 4.5, fill: GREEN }));
  b.push(dot(gv.X(2), gv.Y(-3), { r: 4.5, fill: RED }));
  b.push(dot(ga.X(2), ga.Y(0), { r: 4.5, fill: RED }));
  const tx = 478;
  b.push(text(tx, 100, '*x* = *t*³ − 6*t*² + 9*t*', { size: 14 }));
  b.push(text(tx, 124, 'turns around at', { size: 13, fill: GREY }));
  b.push(text(tx, 142, '*t* = 1 s and 3 s', { size: 13, fill: GREEN }));
  b.push(text(tx, 290, '*v* = d*x*/d*t*', { size: 14, fill: BLUE }));
  b.push(text(tx, 310, '= 3*t*² − 12*t* + 9', { size: 14, fill: BLUE }));
  b.push(text(tx, 334, '*v* = 0 where *x* has', { size: 13, fill: GREY }));
  b.push(text(tx, 352, 'a peak or a valley', { size: 13, fill: GREY }));
  b.push(text(tx, 500, '*a* = d*v*/d*t*', { size: 14, fill: RED }));
  b.push(text(tx, 520, '= 6*t* − 12', { size: 14, fill: RED }));
  b.push(text(tx, 544, '*a* = 0 where *v* is', { size: 13, fill: GREY }));
  b.push(text(tx, 562, 'smallest (*t* = 2 s)', { size: 13, fill: GREY }));
  write(L2, 'derivative-chain.svg', svg(W, H, b));
}

// Speeding up or slowing down: compare the directions of v and a.
{
  const W = 620;
  const H = 300;
  const b = [title(W, 'Speeding up or slowing down?')];
  const cases = [
    { v: 1, a: 1, label: 'Speeding up', note: '*v* > 0, *a* > 0' },
    { v: -1, a: -1, label: 'Speeding up', note: '*v* < 0, *a* < 0' },
    { v: 1, a: -1, label: 'Slowing down', note: '*v* > 0, *a* < 0' },
    { v: -1, a: 1, label: 'Slowing down', note: '*v* < 0, *a* > 0' },
  ];
  cases.forEach((c, i) => {
    const cx = 85 + i * 150;
    const y = 120;
    b.push(`<rect x="${cx - 30}" y="${y - 14}" width="60" height="28" rx="6" fill="#eef3f1" stroke="${GREY}" stroke-width="1.5"/>`);
    b.push(arrow(cx, y - 36, cx + c.v * 60, y - 36, { color: BLUE, width: 3.5 }));
    b.push(text(cx + c.v * 30, y - 46, '*v*', { size: 15, anchor: 'middle', fill: BLUE, weight: 'bold' }));
    b.push(arrow(cx, y + 36, cx + c.a * 45, y + 36, { color: RED, width: 3.5 }));
    b.push(text(cx + c.a * 22, y + 62, '*a*', { size: 15, anchor: 'middle', fill: RED, weight: 'bold' }));
    b.push(text(cx, y + 100, c.label, { size: 15, anchor: 'middle', weight: 'bold', fill: c.label.startsWith('Speed') ? GREEN : INK }));
    b.push(text(cx, y + 122, c.note, { size: 13, anchor: 'middle', fill: GREY }));
  });
  b.push(text(W / 2, H - 34, 'Same direction: speed increases. Opposite directions: speed decreases.', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(W / 2, H - 14, 'The sign of *a* alone does not tell you.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L2, 'speeding-up-slowing-down.svg', svg(W, H, b));
}

// v(t) = 4 − 2t integrates to x = 4t − t² + C. Three choices of C; x(0) = 1 m picks one.
{
  const W = 580;
  const H = 360;
  const b = [title(W, 'Integrating needs a starting value')];
  const g = axes({ x: 70, y: 60, w: 300, h: 250, xr: [0, 4.4], yr: [-2, 7], xlabel: '*t* (s)', ylabel: '*x* (m)', xticks: [0, 1, 2, 3, 4], yticks: [-2, 0, 2, 4, 6] });
  b.push(...g.out);
  for (const C of [-1, 3]) b.push(g.curve((t) => 4 * t - t * t + C, 0, 4.2, { stroke: AXIS, width: 2, dash: '6 4' }));
  b.push(g.curve((t) => 4 * t - t * t + 1, 0, 4.2, { stroke: BLUE, width: 3 }));
  b.push(dot(g.X(0), g.Y(1), { r: 5, fill: BLUE }));
  b.push(text(g.X(2), g.Y(4 + 3) - 8, '*C* = 3 m', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(g.X(2), g.Y(4 + 1) - 8, '*C* = 1 m', { size: 13, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  b.push(text(g.X(2), g.Y(4 - 1) + 20, '*C* = −1 m', { size: 13, anchor: 'middle', fill: GREY }));
  const tx = 430;
  b.push(text(tx, 92, '*v*(*t*) = 4 − 2*t* (m/s)', { size: 14 }));
  b.push(text(tx, 122, '*x*(*t*) = ∫*v* d*t*', { size: 14 }));
  b.push(text(tx, 144, '= 4*t* − *t*² + *C*', { size: 14 }));
  b.push(text(tx, 180, 'Every curve has the', { size: 13, fill: GREY }));
  b.push(text(tx, 198, 'same slope at each *t*,', { size: 13, fill: GREY }));
  b.push(text(tx, 216, 'so *v*(*t*) alone can’t', { size: 13, fill: GREY }));
  b.push(text(tx, 234, 'tell them apart.', { size: 13, fill: GREY }));
  b.push(text(tx, 266, '*x*(0) = 1 m picks', { size: 13, fill: BLUE }));
  b.push(text(tx, 284, '*C* = 1 m.', { size: 13, fill: BLUE }));
  write(L2, 'initial-conditions.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 1.3 Representing motion
// ---------------------------------------------------------------------------------------------

const L3 = join(LESSONS, '01-representing-motion');

// Motion diagrams: positions at equal time intervals.
{
  const W = 620;
  const H = 300;
  const b = [title(W, 'Motion diagrams: a dot every 0.5 s')];
  const rows = [
    { label: 'Constant velocity', xs: [0, 1, 2, 3, 4, 5], note: 'equal spacing' },
    { label: 'Speeding up', xs: [0, 2, 6, 12, 20, 30].map((x) => x / 6), note: 'spacing grows' },
    { label: 'Slowing down', xs: [0, 10, 18, 24, 28, 30].map((x) => x / 6), note: 'spacing shrinks' },
  ];
  rows.forEach((row, i) => {
    const y = 80 + i * 75;
    const x0 = 190;
    const s = 70;
    b.push(text(20, y + 5, row.label, { size: 14, weight: 'bold' }));
    b.push(text(20, y + 23, row.note, { size: 12, fill: GREY }));
    b.push(line(x0 - 10, y, x0 + 5.3 * s, y, { stroke: GRID, width: 1.5 }));
    row.xs.forEach((x, k) => {
      b.push(dot(x0 + x * s, y, { r: 6, fill: INK }));
      if (k < row.xs.length - 1) {
        const dx = (row.xs[k + 1] - x) * s;
        if (dx > 14) b.push(arrow(x0 + x * s + 4, y - 16, x0 + x * s + dx * 0.85, y - 16, { color: BLUE, width: 2 }));
      }
    });
  });
  b.push(text(W / 2, H - 16, 'Blue arrows show the velocity during each interval; longer arrow, faster motion.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L3, 'motion-diagrams.svg', svg(W, H, b));
}

// A cart rolled up a ramp: x = 6t − t², v = 6 − 2t, a = −2 (SI units), 0 ≤ t ≤ 6 s.
{
  const W = 620;
  const H = 600;
  const b = [title(W, 'One motion, three graphs: a cart rolled up a ramp')];
  const left = 80;
  const w = 340;
  const ticks = [0, 1, 2, 3, 4, 5, 6];
  const gx = axes({ x: left, y: 60, w, h: 140, xr: [0, 6.4], yr: [0, 10], xlabel: '*t* (s)', ylabel: '*x* (m)', xticks: ticks, yticks: [0, 3, 6, 9] });
  const gv = axes({ x: left, y: 260, w, h: 150, xr: [0, 6.4], yr: [-7, 7], xlabel: '*t* (s)', ylabel: '*v* (m/s)', xticks: ticks, yticks: [-6, -3, 0, 3, 6] });
  const ga = axes({ x: left, y: 470, w, h: 90, xr: [0, 6.4], yr: [-3, 3], xlabel: '*t* (s)', ylabel: '*a* (m/s²)', xticks: ticks, yticks: [-2, 0, 2] });
  b.push(...gx.out, ...gv.out, ...ga.out);
  b.push(line(gx.X(3), 60, gx.X(3), 560, { stroke: GREEN, width: 1.3, dash: '4 4' }));
  b.push(gv.area((t) => 6 - 2 * t, 0, 3, GREEN));
  b.push(gv.area((t) => 6 - 2 * t, 3, 6, RED));
  b.push(gx.curve((t) => 6 * t - t * t, 0, 6, { stroke: INK, width: 2.8 }));
  b.push(gv.curve((t) => 6 - 2 * t, 0, 6, { stroke: BLUE, width: 2.8 }));
  b.push(ga.poly([[0, -2], [6, -2]], { stroke: RED, width: 2.8 }));
  b.push(dot(gx.X(3), gx.Y(9), { r: 4.5, fill: GREEN }));
  const tx = 490;
  b.push(text(tx, 96, '*x* = 6*t* − *t*²', { size: 14 }));
  b.push(text(tx, 118, 'peak at *t* = 3 s:', { size: 13, fill: GREY }));
  b.push(text(tx, 136, 'highest point, 9 m', { size: 13, fill: GREEN }));
  b.push(text(tx, 300, '*v* = 6 − 2*t*', { size: 14, fill: BLUE }));
  b.push(text(tx, 322, 'area 0–3 s: +9 m', { size: 13, fill: GREEN }));
  b.push(text(tx, 340, 'area 3–6 s: −9 m', { size: 13, fill: RED }));
  b.push(text(tx, 362, 'back where it started', { size: 13, fill: GREY }));
  b.push(text(tx, 380, 'at 6 s (Δ*x* = 0)', { size: 13, fill: GREY }));
  b.push(text(tx, 500, '*a* = −2 m/s²', { size: 14, fill: RED }));
  b.push(text(tx, 520, 'the whole time, even', { size: 13, fill: GREY }));
  b.push(text(tx, 538, 'at the top', { size: 13, fill: GREY }));
  write(L3, 'graphs-constant-acceleration.svg', svg(W, H, b));
}

// Area under a v–t graph: 0–2 s ramp to 4 m/s, 2–5 s constant, 5–8 s down to −2 m/s.
{
  const W = 680;
  const H = 380;
  const b = [title(W, 'Displacement is the area under the velocity graph')];
  const g = axes({ x: 70, y: 60, w: 400, h: 260, xr: [0, 8.6], yr: [-3, 5], xlabel: '*t* (s)', ylabel: '*v* (m/s)', xticks: range(0, 8), yticks: [-2, 0, 2, 4] });
  const v = (t) => (t <= 2 ? 2 * t : t <= 5 ? 4 : 4 - 2 * (t - 5));
  b.push(g.area(v, 0, 2, GREEN));
  b.push(g.area(v, 2, 5, BLUE));
  b.push(g.area(v, 5, 7, GREEN));
  b.push(g.area(v, 7, 8, RED));
  b.push(...g.out);
  b.push(g.poly([[0, 0], [2, 4], [5, 4], [8, -2]], { stroke: INK, width: 3 }));
  b.push(text(g.X(1.35), g.Y(1.2), '+4', { size: 15, anchor: 'middle', fill: GREEN, weight: 'bold' }));
  b.push(text(g.X(3.5), g.Y(2), '+12', { size: 15, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  b.push(text(g.X(5.7), g.Y(1.2), '+4', { size: 15, anchor: 'middle', fill: GREEN, weight: 'bold' }));
  b.push(text(g.X(7.5), g.Y(-1.5), '−1', { size: 15, anchor: 'middle', fill: RED, weight: 'bold' }));
  const tx = 530;
  b.push(text(tx, 100, 'Areas in m:', { size: 13, fill: GREY }));
  b.push(text(tx, 124, 'Δ*x* = 4 + 12 + 4 − 1', { size: 14 }));
  b.push(text(tx, 146, '= 19 m', { size: 14, weight: 'bold' }));
  b.push(text(tx, 182, 'distance = 4 + 12', { size: 14 }));
  b.push(text(tx, 204, '+ 4 + 1 = 21 m', { size: 14, weight: 'bold' }));
  b.push(text(tx, 240, 'Below the axis', { size: 13, fill: RED }));
  b.push(text(tx, 258, 'counts as negative', { size: 13, fill: RED }));
  b.push(text(tx, 276, 'displacement.', { size: 13, fill: RED }));
  write(L3, 'area-under-velocity.svg', svg(W, H, b));
}

// Non-constant acceleration a = 2t from 0 to 3 s: Δv = 9 m/s.
{
  const W = 560;
  const H = 330;
  const b = [title(W, 'Change in velocity is the area under the acceleration graph')];
  const g = axes({ x: 70, y: 60, w: 300, h: 220, xr: [0, 3.6], yr: [0, 7.5], xlabel: '*t* (s)', ylabel: '*a* (m/s²)', xticks: [0, 1, 2, 3], yticks: [0, 2, 4, 6] });
  b.push(g.area((t) => 2 * t, 0, 3, BLUE));
  b.push(...g.out);
  b.push(g.curve((t) => 2 * t, 0, 3.4, { stroke: RED, width: 3 }));
  b.push(text(g.X(2.1), g.Y(1.4), 'area = 9 m/s', { size: 14, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  const tx = 395;
  b.push(text(tx, 100, '*a*(*t*) = 2*t* (m/s²)', { size: 14 }));
  b.push(text(tx, 132, 'Δ*v* = ∫_{0}^{3} 2*t* d*t*', { size: 14 }));
  b.push(text(tx, 156, '= [*t*²] from 0 to 3', { size: 14 }));
  b.push(text(tx, 180, '= 9 m/s', { size: 14, weight: 'bold' }));
  b.push(text(tx, 216, 'Same as the triangle:', { size: 13, fill: GREY }));
  b.push(text(tx, 234, '½ (3 s)(6 m/s²) = 9 m/s', { size: 13, fill: GREY }));
  write(L3, 'area-under-acceleration.svg', svg(W, H, b));
}

// Ball thrown straight up at 20 m/s with g = 10 m/s².
{
  const W = 620;
  const H = 400;
  const b = [title(W, 'A ball thrown straight up at 20 m/s (g = 10 m/s²)')];
  const gy = axes({ x: 70, y: 60, w: 210, h: 260, xr: [0, 4.3], yr: [0, 22], xlabel: '*t* (s)', ylabel: '*y* (m)', xticks: [0, 1, 2, 3, 4], yticks: [0, 5, 10, 15, 20] });
  const gv = axes({ x: 360, y: 60, w: 210, h: 260, xr: [0, 4.3], yr: [-22, 22], xlabel: '*t* (s)', ylabel: '*v* (m/s)', xticks: [0, 1, 2, 3, 4], yticks: [-20, -10, 0, 10, 20] });
  b.push(...gy.out, ...gv.out);
  b.push(gy.curve((t) => 20 * t - 5 * t * t, 0, 4, { stroke: INK, width: 2.8 }));
  b.push(gv.curve((t) => 20 - 10 * t, 0, 4, { stroke: BLUE, width: 2.8 }));
  b.push(dot(gy.X(2), gy.Y(20), { r: 4.5, fill: GREEN }));
  b.push(dot(gv.X(2), gv.Y(0), { r: 4.5, fill: GREEN }));
  b.push(text(gy.X(2), gy.Y(20) - 12, 'top: 20 m at 2 s', { size: 13, anchor: 'middle', fill: GREEN }));
  b.push(text(gv.X(2) + 8, gv.Y(0) - 10, '*v* = 0 at the top', { size: 13, fill: GREEN }));
  b.push(text(gv.X(3.2), gv.Y(14), 'slope = −10 m/s²', { size: 13, anchor: 'middle', fill: BLUE }));
  b.push(text(175, H - 34, '*y* = 20*t* − 5*t*²', { size: 14, anchor: 'middle' }));
  b.push(text(465, H - 34, '*v* = 20 − 10*t*', { size: 14, anchor: 'middle', fill: BLUE }));
  b.push(text(W / 2, H - 12, 'Up is positive, so *a* = −10 m/s² the whole time, including at the top.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L3, 'free-fall.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 1.4 Reference frames and relative motion
// ---------------------------------------------------------------------------------------------

const L4 = join(LESSONS, '01-reference-frames-and-relative-motion');

// A ball dropped in a train moving at constant velocity, seen from the train and from the ground.
{
  const W = 640;
  const H = 330;
  const b = [title(W, 'One dropped ball, two reference frames')];
  const panel = (x0, label, ground) => {
    b.push(text(x0 + 135, 62, label, { size: 15, anchor: 'middle', weight: 'bold' }));
    b.push(`<rect x="${x0}" y="80" width="270" height="200" rx="8" fill="none" stroke="${GRID}" stroke-width="2"/>`);
    const n = 5;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const x = x0 + 50 + (ground ? 170 * t : 0);
      const y = 100 + 160 * t * t;
      b.push(dot(x, y, { r: 7, fill: k === 0 ? BLUE : '#7fb2c4' }));
    }
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const t = k / 40;
      pts.push(`${r1(x0 + 50 + (ground ? 170 * t : 0))},${r1(100 + 160 * t * t)}`);
    }
    b.push(path(`M${pts.join(' L')}`, { stroke: BLUE, width: 1.6, dash: '5 4' }));
  };
  panel(30, 'Seen from inside the train', false);
  panel(340, 'Seen from the ground', true);
  b.push(arrow(380, 300, 470, 300, { color: GREY, width: 2.5 }));
  b.push(text(480, 305, 'train moves at constant *v*', { size: 13, fill: GREY }));
  b.push(text(165, 305, 'straight down', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(W / 2, H - 6, 'The paths differ, but both observers measure the same acceleration: g, straight down.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L4, 'train-frames.svg', svg(W, H + 10, b));
}

// Relative velocity in one dimension.
{
  const W = 620;
  const H = 280;
  const b = [title(W, 'Relative velocity in one dimension (east is +)')];
  const car = (x, y, color, v, label) => {
    b.push(`<rect x="${x - 34}" y="${y - 14}" width="68" height="28" rx="7" fill="${color}" fill-opacity="0.15" stroke="${color}" stroke-width="2"/>`);
    b.push(text(x, y + 5, label, { size: 14, anchor: 'middle', fill: color, weight: 'bold' }));
    b.push(arrow(x + Math.sign(v) * 40, y, x + Math.sign(v) * (40 + Math.abs(v) * 3.2), y, { color, width: 3 }));
    b.push(text(x + Math.sign(v) * (48 + Math.abs(v) * 1.6), y - 12, `${v > 0 ? '+' : '−'}${Math.abs(v)} m/s`, { size: 13, anchor: 'middle', fill: color }));
  };
  b.push(text(20, 75, 'Same direction', { size: 14, weight: 'bold' }));
  car(150, 110, BLUE, 25, 'A');
  car(400, 110, RED, 15, 'B');
  b.push(text(20, 160, '*v*_{A rel B} = (+25) − (+15) = +10 m/s: from B, A creeps ahead at 10 m/s', { size: 14 }));
  b.push(text(20, 200, 'Opposite directions', { size: 14, weight: 'bold' }));
  car(150, 232, BLUE, 25, 'A');
  car(470, 232, RED, -15, 'B');
  b.push(text(20, 272, '*v*_{A rel B} = (+25) − (−15) = +40 m/s: from B, A rushes toward it at 40 m/s', { size: 14 }));
  write(L4, 'relative-velocity-1d.svg', svg(W, H + 14, b));
}

// River crossing: boat 4 m/s relative to water, current 3 m/s.
{
  const W = 640;
  const H = 360;
  const s = 38;
  const b = [title(W, 'Crossing a river: boat 4 m/s relative to the water, current 3 m/s')];
  const bank = (x0, w) => {
    b.push(`<rect x="${x0}" y="60" width="${w}" height="24" fill="#d9cdb4"/>`);
    b.push(`<rect x="${x0}" y="84" width="${w}" height="200" fill="#e3f0f5"/>`);
    b.push(`<rect x="${x0}" y="284" width="${w}" height="24" fill="#d9cdb4"/>`);
    for (let k = 0; k < 3; k++) b.push(arrow(x0 + 16, 120 + k * 60, x0 + 56, 120 + k * 60, { color: '#7fb2c4', width: 1.8 }));
  };
  bank(20, 290);
  bank(330, 290);
  // Left: aim straight across.
  {
    const ox = 90;
    const oy = 280;
    b.push(arrow(ox, oy, ox, oy - 4 * s, { color: BLUE, width: 3 }));
    b.push(arrow(ox, oy - 4 * s, ox + 3 * s, oy - 4 * s, { color: GREEN, width: 3 }));
    b.push(arrow(ox, oy, ox + 3 * s, oy - 4 * s, { color: RED, width: 3.5 }));
    b.push(text(ox - 6, oy - 2 * s, '4', { size: 14, anchor: 'end', fill: BLUE, weight: 'bold' }));
    b.push(text(ox + 1.5 * s, oy - 4 * s - 8, '3', { size: 14, anchor: 'middle', fill: GREEN, weight: 'bold' }));
    b.push(text(ox + 2.1 * s, oy - 1.6 * s, '5 m/s', { size: 14, fill: RED, weight: 'bold' }));
    b.push(text(165, 330, 'Aim straight across:', { size: 13, anchor: 'middle', weight: 'bold' }));
    b.push(text(165, 348, 'drifts downstream, 5 m/s at 37° from straight', { size: 13, anchor: 'middle', fill: GREY }));
  }
  // Right: aim upstream to go straight across. Speed across = √(4² − 3²) = √7 ≈ 2.6 m/s.
  {
    const ox = 520;
    const oy = 280;
    const across = Math.sqrt(7);
    b.push(arrow(ox, oy, ox - 3 * s, oy - across * s, { color: BLUE, width: 3 }));
    b.push(arrow(ox - 3 * s, oy - across * s, ox, oy - across * s, { color: GREEN, width: 3 }));
    b.push(arrow(ox, oy, ox, oy - across * s, { color: RED, width: 3.5 }));
    b.push(text(ox - 1.9 * s, oy - 0.6 * s, '4', { size: 14, anchor: 'end', fill: BLUE, weight: 'bold' }));
    b.push(text(ox - 1.5 * s, oy - across * s - 8, '3', { size: 14, anchor: 'middle', fill: GREEN, weight: 'bold' }));
    b.push(text(ox + 8, oy - 1.2 * s, '√7 ≈ 2.6 m/s', { size: 14, fill: RED, weight: 'bold' }));
    b.push(text(475, 330, 'Aim upstream:', { size: 13, anchor: 'middle', weight: 'bold' }));
    b.push(text(475, 348, 'goes straight across, but more slowly', { size: 13, anchor: 'middle', fill: GREY }));
  }
  b.push(text(W / 2, 50, 'blue: boat relative to water · green: water relative to ground · red: boat relative to ground', { size: 12, anchor: 'middle', fill: GREY }));
  write(L4, 'river-crossing.svg', svg(W, H + 10, b));
}

// ---------------------------------------------------------------------------------------------
// 1.5 Motion in two dimensions
// ---------------------------------------------------------------------------------------------

const L5 = join(LESSONS, '01-motion-in-two-dimensions');

// Projectile: v0 = 25 m/s at 53°, so vx = 15 m/s and vy0 = 20 m/s; g = 10 m/s².
{
  const W = 660;
  const H = 470;
  const b = [title(W, 'Projectile: 25 m/s at 53° above horizontal (g = 10 m/s²)')];
  const sx = 8.5;
  const sy = 12;
  const ox = 60;
  const oy = 360;
  const X = (x) => ox + x * sx;
  const Y = (y) => oy - y * sy;
  b.push(arrow(ox - 10, oy, ox + 64 * sx, oy, { color: INK, width: 1.5 }));
  b.push(arrow(ox, oy + 10, ox, oy - 23 * sy, { color: INK, width: 1.5 }));
  b.push(text(ox + 64 * sx + 6, oy + 5, '*x*', { size: 15 }));
  b.push(text(ox - 6, oy - 23 * sy, '*y*', { size: 15, anchor: 'end' }));
  const pts = [];
  for (let k = 0; k <= 80; k++) {
    const t = (4 * k) / 80;
    pts.push(`${r1(X(15 * t))},${r1(Y(20 * t - 5 * t * t))}`);
  }
  b.push(path(`M${pts.join(' L')}`, { stroke: GREY, width: 2, dash: '6 4' }));
  const vs = 2.2; // px per m/s for velocity arrows
  for (const t of [0, 1, 2, 3, 4]) {
    const x = X(15 * t);
    const y = Y(20 * t - 5 * t * t);
    const vy = 20 - 10 * t;
    b.push(arrow(x, y, x + 15 * vs, y, { color: RED, width: 2.5 }));
    if (vy !== 0) b.push(arrow(x, y, x, y - vy * vs, { color: GREEN, width: 2.5 }));
    b.push(arrow(x, y, x + 15 * vs, y - vy * vs, { color: BLUE, width: 3 }));
    b.push(dot(x, y, { r: 4.5 }));
    b.push(text(x - 10, y + 20, `*t* = ${t} s`, { size: 12, anchor: 'end', fill: GREY }));
  }
  b.push(text(X(30) - 10, Y(20) - 14, 'top: *v*_{y} = 0, *v* = 15 m/s', { size: 13, anchor: 'end', fill: INK }));
  b.push(text(40, 425, '*v*_{x} = 15 m/s the whole flight', { size: 13, fill: RED }));
  b.push(text(40, 447, '*v*_{y} = 20 − 10*t* (m/s)', { size: 13, fill: GREEN }));
  b.push(text(300, 425, 'top at *t* = 2 s, *y* = 20 m', { size: 13 }));
  b.push(text(300, 447, 'lands at *t* = 4 s, *x* = 60 m', { size: 13 }));
  b.push(text(W - 20, 425, 'blue: v = *v*_{x} î + *v*_{y} ĵ', { size: 13, anchor: 'end', fill: BLUE }));
  write(L5, 'projectile-components.svg', svg(W, H, b));
}

// Component graphs for the same projectile.
{
  const W = 620;
  const H = 520;
  const b = [title(W, 'The same projectile, one component at a time')];
  const ticks = [0, 1, 2, 3, 4];
  const g1 = axes({ x: 70, y: 70, w: 200, h: 150, xr: [0, 4.4], yr: [0, 66], xlabel: '*t* (s)', ylabel: '*x* (m)', xticks: ticks, yticks: [0, 20, 40, 60] });
  const g2 = axes({ x: 370, y: 70, w: 200, h: 150, xr: [0, 4.4], yr: [0, 22], xlabel: '*t* (s)', ylabel: '*y* (m)', xticks: ticks, yticks: [0, 10, 20] });
  const g3 = axes({ x: 70, y: 310, w: 200, h: 160, xr: [0, 4.4], yr: [-22, 22], xlabel: '*t* (s)', ylabel: '*v*_{x} (m/s)', xticks: ticks, yticks: [-20, -10, 0, 10, 20] });
  const g4 = axes({ x: 370, y: 310, w: 200, h: 160, xr: [0, 4.4], yr: [-22, 22], xlabel: '*t* (s)', ylabel: '*v*_{y} (m/s)', xticks: ticks, yticks: [-20, -10, 0, 10, 20] });
  b.push(...g1.out, ...g2.out, ...g3.out, ...g4.out);
  b.push(g1.curve((t) => 15 * t, 0, 4, { stroke: RED, width: 2.8 }));
  b.push(g2.curve((t) => 20 * t - 5 * t * t, 0, 4, { stroke: GREEN, width: 2.8 }));
  b.push(g3.poly([[0, 15], [4, 15]], { stroke: RED, width: 2.8 }));
  b.push(g4.curve((t) => 20 - 10 * t, 0, 4, { stroke: GREEN, width: 2.8 }));
  b.push(text(170, 250, 'straight line: no horizontal acceleration', { size: 12, anchor: 'middle', fill: GREY }));
  b.push(text(470, 250, 'parabola: constant downward acceleration', { size: 12, anchor: 'middle', fill: GREY }));
  b.push(text(170, 505, '*a*_{x} = 0', { size: 13, anchor: 'middle', fill: RED }));
  b.push(text(470, 505, 'slope *a*_{y} = −10 m/s²', { size: 13, anchor: 'middle', fill: GREEN }));
  write(L5, 'projectile-component-graphs.svg', svg(W, H, b));
}

// Launch angles at 20 m/s: R = 40 sin 2θ (m), H = 20 sin²θ (m).
{
  const W = 620;
  const H = 340;
  const b = [title(W, 'Same launch speed (20 m/s), three angles (g = 10 m/s²)')];
  const sx = 11;
  const sy = 13;
  const ox = 60;
  const oy = 290;
  b.push(arrow(ox - 10, oy, ox + 44 * sx, oy, { color: INK, width: 1.5 }));
  b.push(arrow(ox, oy + 10, ox, oy - 17 * sy, { color: INK, width: 1.5 }));
  b.push(text(ox + 44 * sx + 6, oy + 5, '*x* (m)', { size: 13 }));
  b.push(text(ox - 6, oy - 17 * sy, '*y* (m)', { size: 13, anchor: 'end' }));
  for (const x of [10, 20, 30, 40]) {
    b.push(line(ox + x * sx, oy - 4, ox + x * sx, oy + 4, { stroke: INK, width: 1.2 }));
    b.push(text(ox + x * sx, oy + 18, String(x), { size: 12, anchor: 'middle', fill: GREY }));
  }
  for (const y of [5, 10, 15]) {
    b.push(line(ox - 4, oy - y * sy, ox + 4, oy - y * sy, { stroke: INK, width: 1.2 }));
    b.push(text(ox - 8, oy - y * sy + 4, String(y), { size: 12, anchor: 'end', fill: GREY }));
  }
  const shots = [
    [30, RED],
    [45, BLUE],
    [60, GREEN],
  ];
  for (const [deg, color] of shots) {
    const vx = 20 * Math.cos(rad(deg));
    const vy = 20 * Math.sin(rad(deg));
    const T = (2 * vy) / 10;
    const pts = [];
    for (let k = 0; k <= 80; k++) {
      const t = (T * k) / 80;
      pts.push(`${r1(ox + vx * t * sx)},${r1(oy - (vy * t - 5 * t * t) * sy)}`);
    }
    b.push(path(`M${pts.join(' L')}`, { stroke: color, width: 2.8 }));
    const Hm = (vy * vy) / 20;
    b.push(text(ox + vx * (T / 2) * sx, oy - Hm * sy - 8, `${deg}°`, { size: 13, anchor: 'middle', fill: color, weight: 'bold' }));
  }
  const tx = 400;
  b.push(text(tx, 70, '30°: range 34.6 m, peak 5 m', { size: 13, fill: RED }));
  b.push(text(tx, 90, '45°: range 40.0 m, peak 10 m', { size: 13, fill: BLUE }));
  b.push(text(tx, 110, '60°: range 34.6 m, peak 15 m', { size: 13, fill: GREEN }));
  b.push(text(tx, 140, 'Angles that add to 90° give', { size: 12, fill: GREY }));
  b.push(text(tx, 156, 'the same range on level ground.', { size: 12, fill: GREY }));
  write(L5, 'launch-angles.svg', svg(W, H, b));
}

// Curved path r(t) = (2t) î + (t²) ĵ: velocity is tangent, acceleration (2ĵ) points to the inside.
{
  const W = 620;
  const H = 400;
  const b = [title(W, 'On a curved path: velocity along it, acceleration toward the inside')];
  const s = 30;
  const ox = 60;
  const oy = 350;
  const X = (x) => ox + x * s;
  const Y = (y) => oy - y * s;
  b.push(arrow(ox - 10, oy, X(13), oy, { color: INK, width: 1.5 }));
  b.push(arrow(ox, oy + 10, ox, Y(10.3), { color: INK, width: 1.5 }));
  b.push(text(X(13) + 6, oy + 5, '*x* (m)', { size: 13 }));
  b.push(text(ox - 6, Y(10.3), '*y* (m)', { size: 13, anchor: 'end' }));
  const pts = [];
  for (let k = 0; k <= 80; k++) {
    const t = (3.1 * k) / 80;
    pts.push(`${r1(X(2 * t))},${r1(Y(t * t))}`);
  }
  b.push(path(`M${pts.join(' L')}`, { stroke: INK, width: 2.5 }));
  const vs = 0.9;
  for (const t of [1, 2]) {
    const x = X(2 * t);
    const y = Y(t * t);
    b.push(arrow(x, y, x + 2 * vs * s, y - 2 * t * vs * s, { color: BLUE, width: 3 }));
    b.push(arrow(x, y, x, y - 2 * vs * s, { color: RED, width: 3 }));
    b.push(dot(x, y, { r: 5 }));
    b.push(text(x + 2 * vs * s + 6, y - 2 * t * vs * s, `v(${t}) = 2î + ${2 * t}ĵ`, { size: 13, fill: BLUE }));
    b.push(text(x - 8, y - 2 * vs * s + 8, 'a = 2ĵ', { size: 13, anchor: 'end', fill: RED }));
    b.push(text(x + 10, y + 18, `*t* = ${t} s`, { size: 12, fill: GREY }));
  }
  const tx = 390;
  b.push(text(tx, 250, 'r(*t*) = (2*t*) î + (*t*²) ĵ (m)', { size: 14 }));
  b.push(text(tx, 272, 'v = dr/d*t* = 2î + 2*t* ĵ (m/s)', { size: 14, fill: BLUE }));
  b.push(text(tx, 294, 'a = dv/d*t* = 2ĵ (m/s²)', { size: 14, fill: RED }));
  write(L5, 'curved-path.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// Practice-question graphs
// ---------------------------------------------------------------------------------------------

// v–t graph: 0 → 8 m/s over 0–4 s, constant 8 m/s for 4–6 s, then down to −4 m/s at 10 s.
{
  const W = 520;
  const H = 320;
  const b = [];
  const g = axes({ x: 70, y: 30, w: 380, h: 250, xr: [0, 10.6], yr: [-6, 10], xlabel: '*t* (s)', ylabel: '*v* (m/s)', xticks: range(0, 10), yticks: [-4, 0, 4, 8] });
  b.push(...g.out);
  b.push(g.poly([[0, 0], [4, 8], [6, 8], [10, -4]], { stroke: BLUE, width: 3 }));
  write(QUESTIONS, 'velocity-graph-a.svg', svg(W, H, b));
}

// x–t graph with labeled points P, Q, R, S: x = t³ − 9t² + 24t (m), 0 ≤ t ≤ 5 s.
// Turning points at t = 2 s (x = 20 m) and t = 4 s (x = 16 m); inflection at t = 3 s.
{
  const W = 520;
  const H = 320;
  const b = [];
  const f = (t) => t ** 3 - 9 * t ** 2 + 24 * t;
  const g = axes({ x: 70, y: 30, w: 380, h: 250, xr: [0, 5.4], yr: [0, 24], xlabel: '*t* (s)', ylabel: '*x* (m)', xticks: [0, 1, 2, 3, 4, 5], yticks: [0, 4, 8, 12, 16, 20] });
  b.push(...g.out);
  b.push(g.curve(f, 0, 5, { stroke: BLUE, width: 3 }));
  for (const [t, label, dy] of [
    [1, 'P', 16],
    [2, 'Q', -12],
    [3, 'R', -12],
    [4, 'S', 22],
  ]) {
    b.push(dot(g.X(t), g.Y(f(t)), { r: 5, fill: INK }));
    b.push(text(g.X(t) + (label === 'P' ? -14 : 0), g.Y(f(t)) + dy, label, { size: 15, anchor: 'middle', weight: 'bold' }));
  }
  write(QUESTIONS, 'position-graph-pqrs.svg', svg(W, H, b));
}

// a–t graph: 3 m/s² for 0–2 s, 0 for 2–4 s, −2 m/s² for 4–7 s.
{
  const W = 520;
  const H = 300;
  const b = [];
  const g = axes({ x: 70, y: 30, w: 380, h: 230, xr: [0, 7.6], yr: [-3, 4], xlabel: '*t* (s)', ylabel: '*a* (m/s²)', xticks: range(0, 7), yticks: [-2, 0, 2, 3] });
  b.push(...g.out);
  b.push(g.poly([[0, 3], [2, 3]], { stroke: RED, width: 3 }));
  b.push(g.poly([[2, 0], [4, 0]], { stroke: RED, width: 3 }));
  b.push(g.poly([[4, -2], [7, -2]], { stroke: RED, width: 3 }));
  b.push(line(g.X(2), g.Y(3), g.X(2), g.Y(0), { stroke: RED, width: 1.2, dash: '3 3' }));
  b.push(line(g.X(4), g.Y(0), g.X(4), g.Y(-2), { stroke: RED, width: 1.2, dash: '3 3' }));
  write(QUESTIONS, 'acceleration-graph-a.svg', svg(W, H, b));
}

console.log('Wrote the Unit 1 kinematics figures.');
