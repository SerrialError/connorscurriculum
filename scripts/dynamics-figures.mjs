// Draws the figures for AP Physics C: Mechanics Unit 2 (Force and Translational Dynamics): the
// lesson diagrams in src/content/lessons/apphysc-mech/02-*/ and the practice-question figures in
// src/content/questions/apphysc-mech/images/unit-2/. Run with `node scripts/dynamics-figures.mjs`.
// Edit a figure here, not in its .svg, or the next run will undo the change. Every number drawn
// here matches the lesson text or question that uses it, so change both together.
import { join } from 'node:path';
import {
  AXIS, BLUE, GREEN, GREY, GRID, INK, LESSONS, QUESTION_IMAGES, RED,
  angleArc, arrow, axes, dot, line, path, r1, rad, svg, text, title, write,
} from './figure-kit.mjs';

const QUESTIONS = join(QUESTION_IMAGES, 'unit-2');
const FILL = '#e8efec';
const SHADE = '#c9d6d1';

// ---------------------------------------------------------------------------------------------
// Pieces for force diagrams
// ---------------------------------------------------------------------------------------------

/** A rectangle with an optional centered label. */
function box(x, y, w, h, label = '', { fill = FILL, stroke = INK, size = 16 } = {}) {
  const out = [`<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`];
  if (label) out.push(text(x + w / 2, y + h / 2 + size * 0.35, label, { size, anchor: 'middle' }));
  return out.join('');
}

/** A rectangle of width w and height h sitting on a surface tilted `deg` up to the right, its bottom-center at (x, y). */
function tiltedBox(x, y, w, h, deg, label = '') {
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
function ground(x1, x2, y, { step = 14 } = {}) {
  const out = [line(x1, y, x2, y, { stroke: INK, width: 2 })];
  for (let x = x1 + 4; x < x2; x += step) out.push(line(x, y + 1, x - 8, y + 9, { stroke: GREY, width: 1.2 }));
  return out.join('');
}

/** A ceiling from (x1, y) to (x2, y) with hatching above. */
function ceiling(x1, x2, y, { step = 14 } = {}) {
  const out = [line(x1, y, x2, y, { stroke: INK, width: 2 })];
  for (let x = x1 + 4; x < x2; x += step) out.push(line(x, y - 1, x + 8, y - 9, { stroke: GREY, width: 1.2 }));
  return out.join('');
}

/** A vertical wall at x from y1 to y2, hatched on the left. */
function wall(x, y1, y2, { step = 14 } = {}) {
  const out = [line(x, y1, x, y2, { stroke: INK, width: 2 })];
  for (let y = y1 + 4; y < y2; y += step) out.push(line(x - 1, y, x - 9, y + 8, { stroke: GREY, width: 1.2 }));
  return out.join('');
}

/** A zigzag spring from (x1, y1) to (x2, y2) with straight leads at each end. */
function spring(x1, y1, x2, y2, { coils = 8, amp = 9, lead = 12, color = INK } = {}) {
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
const pulley = (cx, cy, r = 18) =>
  `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2"/>` + dot(cx, cy, { r: 3 });

/** The center-of-mass symbol: a circle with alternate quarters filled. */
function cmMark(cx, cy, r = 9, color = RED) {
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
function fbd(cx, cy, forces, { size = 15 } = {}) {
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
const heading = (x, y, s, opts = {}) => text(x, y, s, { size: 15, anchor: 'middle', weight: 'bold', ...opts });
/** A thin vertical divider between panels. */
const divider = (x, y1, y2) => line(x, y1, x, y2, { stroke: GRID, width: 1.5 });

// ---------------------------------------------------------------------------------------------
// 2.1 Systems and center of mass
// ---------------------------------------------------------------------------------------------

const L1 = join(LESSONS, '02-systems-and-center-of-mass');

// Two blocks joined by a string, pulled by a hand. With A + B as the system, the string's pulls are internal.
{
  const W = 660;
  const H = 330;
  const b = [title(W, 'Choosing a system: A and B together')];
  b.push(ground(30, 630, 210));
  b.push(box(110, 150, 80, 60, 'A', { size: 18 }));
  b.push(box(330, 150, 80, 60, 'B', { size: 18 }));
  b.push(line(190, 180, 330, 180, { stroke: INK, width: 2 }));
  b.push(arrow(190, 172, 246, 172, { color: GREY, width: 2.5 }));
  b.push(arrow(330, 172, 274, 172, { color: GREY, width: 2.5 }));
  b.push(text(218, 162, '*T*', { size: 15, anchor: 'middle', fill: GREY }));
  b.push(text(302, 162, '*T*', { size: 15, anchor: 'middle', fill: GREY }));
  b.push(arrow(410, 180, 520, 180, { color: RED, width: 3 }));
  b.push(text(528, 185, '*F* (hand on B)', { size: 15, fill: RED }));
  b.push(`<rect x="88" y="110" width="346" height="118" rx="14" fill="none" stroke="${BLUE}" stroke-width="2" stroke-dasharray="8 6"/>`);
  b.push(text(98, 102, 'system boundary', { size: 14, fill: BLUE }));
  b.push(text(40, 262, 'Internal: the string pulls A forward and B backward with equal force *T*. These cancel for the system.', { size: 14, fill: GREY }));
  b.push(text(40, 284, 'External: *F* from the hand, plus gravity and the floor’s normal force on each block.', { size: 14, fill: RED }));
  b.push(text(40, 306, 'Only external forces change the motion of the system’s center of mass: *a*_{cm} = *F* / (*m*_{A} + *m*_{B}).', { size: 14 }));
  write(L1, 'system-boundary.svg', svg(W, H, b));
}

// Three masses on a line: 2 kg at 0, 3 kg at 2 m, 5 kg at 6 m. x_cm = 36/10 = 3.6 m.
{
  const W = 640;
  const H = 250;
  const ox = 60;
  const s = 75;
  const ay = 140;
  const b = [title(W, 'Center of mass of three objects on a line')];
  b.push(arrow(ox - 20, ay, ox + 7.2 * s, ay, { color: INK, width: 1.6 }));
  b.push(text(ox + 7.2 * s + 8, ay + 5, '*x* (m)', { size: 14 }));
  for (let i = 0; i <= 7; i++) {
    b.push(line(ox + i * s, ay - 4, ox + i * s, ay + 4, { stroke: INK, width: 1.2 }));
    b.push(text(ox + i * s, ay + 22, String(i), { size: 13, anchor: 'middle', fill: GREY }));
  }
  for (const [m, x] of [[2, 0], [3, 2], [5, 6]]) {
    const r = 9 * Math.sqrt(m);
    b.push(`<circle cx="${ox + x * s}" cy="${r1(ay - r)}" r="${r1(r)}" fill="${SHADE}" stroke="${INK}" stroke-width="2"/>`);
    b.push(text(ox + x * s, ay - 2 * r - 10, `${m} kg`, { size: 15, anchor: 'middle' }));
  }
  const xc = ox + 3.6 * s;
  b.push(line(xc, ay - 50, xc, ay + 30, { stroke: RED, width: 1.5, dash: '5 4' }));
  b.push(cmMark(xc, ay - 60));
  b.push(text(xc, ay + 48, '*x*_{cm} = 3.6 m', { size: 15, anchor: 'middle', fill: RED, weight: 'bold' }));
  b.push(text(W / 2, 226, '*x*_{cm} = (2 kg · 0 + 3 kg · 2 m + 5 kg · 6 m) / (2 kg + 3 kg + 5 kg) = 36 kg·m / 10 kg = 3.6 m', { size: 14, anchor: 'middle' }));
  write(L1, 'center-of-mass-line.svg', svg(W, H, b));
}

// A uniform L-shaped plate: a 4 m × 1 m piece (4 kg) and a 1 m × 3 m piece (3 kg). CM at (19/14, 19/14).
{
  const W = 660;
  const H = 400;
  const s = 70;
  const ox = 70;
  const oy = 350;
  const X = (v) => ox + v * s;
  const Y = (v) => oy - v * s;
  const b = [title(W, 'Center of mass of an L-shaped plate')];
  for (let i = 0; i <= 4; i++) {
    b.push(line(X(i), Y(0), X(i), Y(4.3), { stroke: GRID, width: 1 }));
    b.push(line(X(0), Y(i), X(4.3), Y(i), { stroke: GRID, width: 1 }));
    b.push(text(X(i), oy + 20, String(i), { size: 13, anchor: 'middle', fill: GREY }));
    if (i) b.push(text(ox - 10, Y(i) + 5, String(i), { size: 13, anchor: 'end', fill: GREY }));
  }
  b.push(text(X(4.3) + 6, oy + 5, '*x* (m)', { size: 14 }));
  b.push(text(ox, Y(4.3) - 10, '*y* (m)', { size: 14, anchor: 'middle' }));
  b.push(`<rect x="${X(0)}" y="${Y(1)}" width="${4 * s}" height="${s}" fill="${SHADE}" stroke="${INK}" stroke-width="2"/>`);
  b.push(`<rect x="${X(0)}" y="${Y(4)}" width="${s}" height="${3 * s}" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`);
  b.push(line(X(0), Y(0), X(4.2), Y(4.2), { stroke: AXIS, width: 1.5, dash: '6 5' }));
  b.push(text(X(2.55), Y(2.3), 'line of symmetry', { size: 13, fill: GREY }));
  b.push(dot(X(2), Y(0.5), { r: 5 }));
  b.push(text(X(2.95), Y(0.5) + 5, '4 kg piece', { size: 13, anchor: 'middle', fill: INK }));
  b.push(dot(X(0.5), Y(2.5), { r: 5 }));
  b.push(text(X(0.5), Y(2.5) - 14, '3 kg', { size: 13, anchor: 'middle' }));
  b.push(line(X(2), Y(0.5), X(0.5), Y(2.5), { stroke: GREY, width: 1.5, dash: '4 4' }));
  const c = 19 / 14;
  b.push(cmMark(X(c), Y(c)));
  b.push(text(X(c) + 14, Y(c) - 8, '(1.36 m, 1.36 m)', { size: 14, fill: RED, weight: 'bold' }));
  const tx = 400;
  b.push(text(tx, 110, 'Treat each rectangle as a point', { size: 14 }));
  b.push(text(tx, 130, 'mass at its own center:', { size: 14 }));
  b.push(text(tx, 162, '*x*_{cm} = (4 · 2 + 3 · 0.5) / 7 = 1.36 m', { size: 14 }));
  b.push(text(tx, 186, '*y*_{cm} = (4 · 0.5 + 3 · 2.5) / 7 = 1.36 m', { size: 14 }));
  b.push(text(tx, 222, 'The center of mass is on the', { size: 14, fill: GREY }));
  b.push(text(tx, 242, 'line of symmetry and on the line', { size: 14, fill: GREY }));
  b.push(text(tx, 262, 'joining the two centers, but it', { size: 14, fill: GREY }));
  b.push(text(tx, 282, 'isn’t on the plate at all.', { size: 14, fill: GREY }));
  write(L1, 'l-shaped-plate.svg', svg(W, H, b));
}

// A 2 m rod with λ = 3x kg/m: M = 6 kg, x_cm = 4/3 m, compared with the midpoint at 1 m.
{
  const W = 660;
  const H = 290;
  const ox = 80;
  const s = 240;
  const top = 92;
  const h = 34;
  const b = [title(W, 'A rod that gets denser toward one end: λ = 3x')];
  const n = 40;
  for (let i = 0; i < n; i++) {
    const x = (2 * (i + 0.5)) / n;
    b.push(`<rect x="${r1(ox + (2 * i * s) / n)}" y="${top}" width="${r1((2 * s) / n + 0.5)}" height="${h}" fill="${BLUE}" fill-opacity="${r1(0.06 + 0.42 * (x / 2) * 100) / 100}"/>`);
  }
  b.push(`<rect x="${ox}" y="${top}" width="${2 * s}" height="${h}" fill="none" stroke="${INK}" stroke-width="2"/>`);
  const xs = ox + 1.55 * s;
  b.push(`<rect x="${r1(xs)}" y="${top - 6}" width="14" height="${h + 12}" fill="none" stroke="${RED}" stroke-width="2"/>`);
  b.push(text(xs + 7, top - 14, '*dm* = λ *dx*', { size: 15, anchor: 'middle', fill: RED }));
  b.push(arrow(ox, top + h + 34, ox + 2 * s + 20, top + h + 34, { color: INK, width: 1.6 }));
  b.push(text(ox + 2 * s + 26, top + h + 39, '*x* (m)', { size: 14 }));
  for (const t of [0, 0.5, 1, 1.5, 2]) {
    b.push(line(ox + t * s, top + h + 30, ox + t * s, top + h + 38, { stroke: INK, width: 1.2 }));
    b.push(text(ox + t * s, top + h + 56, String(t), { size: 13, anchor: 'middle', fill: GREY }));
  }
  b.push(line(ox + s, top - 4, ox + s, top + h + 30, { stroke: GREY, width: 1.5, dash: '5 4' }));
  b.push(text(ox + s, top + h + 76, 'midpoint', { size: 13, anchor: 'middle', fill: GREY }));
  const xc = ox + (4 / 3) * s;
  b.push(line(xc, top - 4, xc, top + h + 30, { stroke: RED, width: 1.5, dash: '5 4' }));
  b.push(cmMark(xc, top + h / 2));
  b.push(text(xc + 6, top + h + 76, '*x*_{cm} = 4/3 m', { size: 13, anchor: 'start', fill: RED, weight: 'bold' }));
  b.push(text(40, 248, '*M* = ∫₀² 3*x* *dx* = 6 kg', { size: 15 }));
  b.push(text(330, 248, '*x*_{cm} = (1/*M*) ∫₀² *x* (3*x*) *dx* = (1/6)(8) = 1.33 m', { size: 15 }));
  write(L1, 'rod-density.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 2.2 Forces and free-body diagrams
// ---------------------------------------------------------------------------------------------

const L2 = join(LESSONS, '02-forces-and-free-body-diagrams');

// Three situations and their free-body diagrams. Crate: F_g 70, F_T 50 at 37°, F_N 40, friction 35 (px).
{
  const W = 750;
  const H = 400;
  const b = [];
  const cols = [125, 375, 625];
  b.push(divider(250, 20, 380), divider(500, 20, 380));
  b.push(heading(cols[0], 30, 'A book resting on a table'));
  b.push(heading(cols[1], 30, 'A crate pulled across a rough floor'));
  b.push(heading(cols[2], 30, 'A ball in flight'));
  // Book
  b.push(box(55, 130, 140, 14, '', { fill: SHADE }));
  b.push(line(70, 144, 70, 175, { stroke: INK, width: 3 }), line(180, 144, 180, 175, { stroke: INK, width: 3 }));
  b.push(box(95, 112, 60, 18, '', { fill: FILL }));
  b.push(fbd(cols[0], 262, [
    { angle: 90, len: 62, label: '*F*_{N} (table on book)' },
    { angle: -90, len: 62, label: '*F*_{g} (Earth on book)', color: RED },
  ], { size: 14 }));
  // Crate
  b.push(ground(270, 480, 150));
  b.push(box(320, 106, 64, 44, 'crate', { size: 13 }));
  b.push(line(384, 118, 384 + 60 * 0.8, 118 - 60 * 0.6, { stroke: INK, width: 2 }));
  b.push(arrow(330, 84, 380, 84, { color: GREEN, width: 2.5 }));
  b.push(text(388, 89, '*v*', { size: 15, fill: GREEN }));
  b.push(fbd(cols[1] - 10, 240, [
    { angle: 37, len: 72, label: '*F*_{T}' },
    { angle: 90, len: 48, label: '*F*_{N}' },
    { angle: -90, len: 84, label: '*F*_{g}', color: RED },
    { angle: 180, len: 50, label: '*F*_{f}', color: GREY },
  ]));
  // Ball
  b.push(path('M520,165 Q625,20 730,165', { stroke: GREY, width: 1.5, dash: '5 5' }));
  b.push(`<circle cx="580" cy="106" r="9" fill="${SHADE}" stroke="${INK}" stroke-width="2"/>`);
  b.push(ground(520, 730, 170));
  b.push(fbd(cols[2], 230, [{ angle: -90, len: 62, label: '*F*_{g}', color: RED }]));
  b.push(text(cols[2], 350, 'Only gravity. The velocity isn’t', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(cols[2], 368, 'a force, so it isn’t drawn.', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(cols[1], 368, 'The rope’s pull is one arrow at 37°.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L2, 'fbd-examples.svg', svg(W, H, b));
}

// What the AP exam accepts on a free-body diagram, and three common ways to lose the point.
{
  const W = 820;
  const H = 340;
  const b = [];
  const note = (x, lines) => lines.forEach((l, i) => b.push(text(x, 286 + i * 18, l, { size: 13, anchor: 'middle', fill: GREY })));
  b.push(divider(280, 20, 320));
  b.push(heading(140, 32, 'Accepted', { fill: GREEN }));
  b.push(text(140, 54, 'A sled pushed and pulled forward', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(fbd(110, 165, [
    { angle: 0, len: 80, label: '*F*_{push}', shift: 9 },
    { angle: 0, len: 60, label: '*F*_{T}', shift: -9 },
    { angle: 90, len: 70, label: '*F*_{N}' },
    { angle: -90, len: 70, label: '*F*_{g}', color: RED },
  ]));
  note(140, ['Each force is one straight arrow', 'starting on the dot. Same-direction', 'arrows sit side by side.']);
  const cols = [380, 560, 730];
  b.push(heading(cols[0], 32, '✗ Components', { fill: RED }));
  b.push(heading(cols[1], 32, '✗ Overlapping', { fill: RED }));
  b.push(heading(cols[2], 32, '✗ Made-up force', { fill: RED }));
  b.push(fbd(cols[0] - 30, 165, [
    { angle: 37, len: 80, label: '*F*_{T}' },
    { angle: 0, len: 64, label: '', color: GREY, dash: '5 4' },
    { angle: 90, len: 48, label: '', color: GREY, dash: '5 4' },
    { angle: -90, len: 70, label: '*F*_{g}', color: RED },
  ]));
  note(cols[0], ['Work out components', 'beside the diagram,', 'not on it.']);
  b.push(fbd(cols[1] - 40, 165, [
    { angle: 0, len: 80, label: '' },
    { angle: 0, len: 56, label: '*F*_{T} and *F*_{push}', ly: -16, lx: -20 },
    { angle: 90, len: 70, label: '*F*_{N}' },
    { angle: -90, len: 70, label: '*F*_{g}', color: RED },
  ], { size: 13 }));
  note(cols[1], ['One arrow hides the', 'other, so a reader', 'sees one force.']);
  b.push(fbd(cols[2] - 40, 165, [
    { angle: 0, len: 60, label: '*ma*', color: GREY, dash: '5 4' },
    { angle: 90, len: 70, label: '*F*_{N}' },
    { angle: -90, len: 70, label: '*F*_{g}', color: RED },
  ]));
  note(cols[2], ['*ma* is the result of', 'the forces, not a', 'force on the object.']);
  write(L2, 'fbd-rules.svg', svg(W, H, b));
}

// A block on a frictionless 37° incline: FBD, tilted axes, and the components used in the equations.
{
  const W = 820;
  const H = 360;
  const th = 37;
  const b = [];
  const x0 = 40;
  const y0 = 300;
  const base = 320;
  const ht = base * Math.tan(rad(th));
  b.push(`<polygon points="${x0},${y0} ${x0 + base},${y0} ${x0},${r1(y0 - ht)}" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`);
  b.push(angleArc(x0 + base, y0, 44, 180 - th, 180));
  b.push(text(x0 + base - 58, y0 - 10, '37°', { size: 14, fill: GREY }));
  // Block on the slope, its bottom-center 45% of the way down.
  const t = 0.45;
  const bx = x0 + base * t;
  const by = y0 - ht * (1 - t);
  b.push(tiltedBox(bx, by, 70, 44, -th));
  // Tilted axes from the block's center.
  const c = Math.cos(rad(th));
  const s = Math.sin(rad(th));
  const cx = bx + 22 * s;
  const cy = by - 22 * c;
  b.push(arrow(cx, cy, cx + 105 * c, cy + 105 * s, { color: GREY, width: 1.6, dash: '5 4' }));
  b.push(text(cx + 112 * c, cy + 112 * s + 14, '+*x*', { size: 14, fill: GREY }));
  b.push(arrow(cx, cy, cx + 95 * s, cy - 95 * c, { color: GREY, width: 1.6, dash: '5 4' }));
  b.push(text(cx + 100 * s - 14, cy - 100 * c + 4, '+*y*', { size: 14, anchor: 'end', fill: GREY }));
  b.push(heading(200, 36, 'Free-body diagram with tilted axes'));
  b.push(divider(400, 20, 340));
  b.push(heading(610, 36, 'Components, for the equations only'));
  const fx = 590;
  const fy = 130;
  b.push(arrow(fx, fy, fx + 88 * s, fy - 88 * c, { color: BLUE, width: 2.8 }));
  b.push(text(fx + 88 * s + 8, fy - 88 * c + 10, '*F*_{N} = *mg* cos θ', { size: 15, fill: BLUE }));
  b.push(arrow(fx, fy, fx, fy + 110, { color: RED, width: 2.8 }));
  b.push(text(fx, fy + 132, '*F*_{g} = *mg*', { size: 15, anchor: 'middle', fill: RED }));
  b.push(arrow(fx, fy, fx + 110 * s * c, fy + 110 * s * s, { color: RED, width: 2, dash: '5 4' }));
  b.push(text(fx + 110 * s * c + 8, fy + 110 * s * s + 4, '*mg* sin θ', { size: 14, fill: RED }));
  b.push(text(fx + 110 * s * c + 8, fy + 110 * s * s + 22, '(down the slope)', { size: 13, fill: RED }));
  b.push(arrow(fx, fy, fx - 110 * c * s, fy + 110 * c * c, { color: RED, width: 2, dash: '5 4' }));
  b.push(text(fx - 110 * c * s - 8, fy + 110 * c * c - 4, '*mg* cos θ', { size: 14, anchor: 'end', fill: RED }));
  b.push(text(fx - 110 * c * s - 8, fy + 110 * c * c + 14, '(into the surface)', { size: 13, anchor: 'end', fill: RED }));
  b.push(angleArc(fx, fy, 34, -90 - th, -90, GREY));
  b.push(text(fx - 14, fy + 50, 'θ', { size: 14, fill: GREY }));
  b.push(dot(fx, fy, { r: 6 }));
  b.push(text(420, 300, 'Along the slope: *mg* sin θ = *ma*, so *a* = *g* sin θ = 6 m/s²', { size: 14 }));
  b.push(text(420, 322, 'Across the slope: *F*_{N} − *mg* cos θ = 0, so *F*_{N} = *mg* cos θ', { size: 14 }));
  b.push(fbd(cx, cy, [
    { angle: 90 - th, len: 62, label: '*F*_{N}', lx: 4, ly: 8 },
    { angle: -90, len: 76, label: '*F*_{g}', color: RED },
  ]));
  write(L2, 'incline-axes.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 2.3 Newton's third law
// ---------------------------------------------------------------------------------------------

const L3 = join(LESSONS, '02-newtons-third-law');

// Book on a table: the two forces on the book and their third-law partners.
{
  const W = 720;
  const H = 380;
  const b = [];
  const cols = [120, 360, 600];
  b.push(divider(240, 20, 290), divider(480, 20, 290));
  b.push(heading(cols[0], 32, 'Forces on the book'));
  b.push(heading(cols[1], 32, 'Force on the table'));
  b.push(heading(cols[2], 32, 'Force on Earth'));
  b.push(box(cols[0] - 40, 150, 80, 26));
  b.push(text(cols[0] - 48, 168, 'book', { size: 13, anchor: 'end', fill: GREY }));
  b.push(fbd(cols[0], 163, [
    { angle: 90, len: 70, label: '*F*_{table on book}', color: BLUE },
    { angle: -90, len: 70, label: '*F*_{Earth on book}', color: GREEN },
  ], { size: 14 }));
  b.push(box(cols[1] - 70, 150, 140, 16, '', { fill: SHADE }));
  b.push(line(cols[1] - 58, 166, cols[1] - 58, 236, { stroke: INK, width: 3 }), line(cols[1] + 58, 166, cols[1] + 58, 236, { stroke: INK, width: 3 }));
  b.push(arrow(cols[1], 150, cols[1], 220, { color: BLUE, width: 2.8 }));
  b.push(text(cols[1], 140, '*F*_{book on table}', { size: 14, anchor: 'middle', fill: BLUE }));
  b.push(path(`M${cols[2] - 110},250 Q${cols[2]},170 ${cols[2] + 110},250`, { stroke: INK, width: 2, fill: FILL }));
  b.push(text(cols[2], 245, 'Earth', { size: 14, anchor: 'middle' }));
  b.push(arrow(cols[2], 212, cols[2], 142, { color: GREEN, width: 2.8 }));
  b.push(text(cols[2], 130, '*F*_{book on Earth}', { size: 14, anchor: 'middle', fill: GREEN }));
  b.push(text(20, 316, 'Blue pair: the table and the book push on each other (normal forces).', { size: 14, fill: BLUE }));
  b.push(text(20, 338, 'Green pair: Earth and the book pull on each other (gravity).', { size: 14, fill: GREEN }));
  b.push(text(20, 360, 'The two forces on the book balance, but they aren’t a pair: they act on the same object and are different kinds of force.', { size: 13, fill: GREY }));
  write(L3, 'third-law-pairs.svg', svg(W, H, b));
}

// A hand pushes A (3 kg) into B (2 kg) with 10 N on a frictionless floor: a = 2 m/s², contact force 4 N.
{
  const W = 700;
  const H = 330;
  const b = [title(W, 'Pushing two blocks: the contact forces are a third-law pair')];
  b.push(ground(80, 620, 150));
  b.push(box(210, 90, 80, 60, '3 kg', { size: 15 }));
  b.push(box(290, 104, 60, 46, '2 kg', { size: 14 }));
  b.push(text(250, 80, 'A', { size: 15, anchor: 'middle', weight: 'bold' }));
  b.push(text(320, 94, 'B', { size: 15, anchor: 'middle', weight: 'bold' }));
  b.push(arrow(120, 120, 206, 120, { color: RED, width: 3 }));
  b.push(text(160, 110, '10 N', { size: 15, anchor: 'middle', fill: RED }));
  b.push(text(470, 116, 'frictionless floor', { size: 13, fill: GREY }));
  b.push(heading(210, 200, 'A (horizontal forces)'));
  b.push(fbd(210, 246, [
    { angle: 0, len: 100, label: '10 N (hand)', color: RED },
    { angle: 180, len: 40, label: '4 N (B on A)' },
  ], { size: 14 }));
  b.push(heading(500, 200, 'B (horizontal forces)'));
  b.push(fbd(470, 246, [{ angle: 0, len: 40, label: '4 N (A on B)' }], { size: 14 }));
  b.push(text(40, 298, 'Both blocks: *a* = 10 N / 5 kg = 2 m/s². B alone needs 2 kg × 2 m/s² = 4 N.', { size: 14 }));
  b.push(text(40, 320, 'Check A: 10 N − 4 N = 6 N = 3 kg × 2 m/s².', { size: 14 }));
  write(L3, 'pushing-blocks.svg', svg(W, H, b));
}

// A rope of mass M and length L hanging from a ceiling: the tension a height y above the bottom is Mgy/L.
{
  const W = 680;
  const H = 360;
  const b = [title(W, 'Tension in a hanging rope with mass')];
  const rx = 120;
  const top = 70;
  const bot = 300;
  b.push(ceiling(60, 180, top));
  b.push(line(rx, top, rx, bot, { stroke: '#8a6d3b', width: 6, cap: 'round' }));
  const yy = 210;
  b.push(line(rx, yy, rx, bot, { stroke: RED, width: 6, cap: 'round' }));
  b.push(line(rx - 26, yy, rx + 26, yy, { stroke: INK, width: 1.5, dash: '4 3' }));
  b.push(arrow(rx + 40, bot, rx + 40, yy + 3, { color: GREY, width: 1.5, both: true }));
  b.push(text(rx + 48, (yy + bot) / 2 + 5, '*y*', { size: 15, fill: GREY }));
  b.push(arrow(rx - 40, bot, rx - 40, top + 3, { color: GREY, width: 1.5, both: true }));
  b.push(text(rx - 48, (top + bot) / 2, '*L*', { size: 15, anchor: 'end', fill: GREY }));
  b.push(text(rx + 18, bot + 26, 'bottom piece: mass *My*/*L*', { size: 13, anchor: 'middle', fill: RED }));
  b.push(fbd(270, 200, [
    { angle: 90, len: 60, label: '*T*(*y*)' },
    { angle: -90, len: 60, label: '(*My*/*L*)*g*', color: RED },
  ]));
  b.push(text(270, 310, 'At rest: *T*(*y*) = *Mgy*/*L*', { size: 14, anchor: 'middle' }));
  const g = axes({ x: 410, y: 80, w: 220, h: 200, xr: [0, 1], yr: [0, 1], xlabel: '*y*', ylabel: '*T*', xticks: [], yticks: [] });
  b.push(...g.out);
  b.push(g.poly([[0, 0], [1, 1]]));
  b.push(line(g.X(1), g.Y(0), g.X(1), g.Y(1), { stroke: GRID, width: 1.5, dash: '4 3' }));
  b.push(text(g.X(1), g.Y(0) + 18, '*L*', { size: 14, anchor: 'middle', fill: GREY }));
  b.push(text(g.X(0) - 8, g.Y(1) + 5, '*Mg*', { size: 14, anchor: 'end', fill: GREY }));
  b.push(line(g.X(0), g.Y(1), g.X(1), g.Y(1), { stroke: GRID, width: 1.5, dash: '4 3' }));
  b.push(text(g.X(0.5), 320, 'Zero at the free end, *Mg* at the ceiling', { size: 13, anchor: 'middle', fill: GREY }));
  write(L3, 'hanging-rope.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 2.4 Newton's first law
// ---------------------------------------------------------------------------------------------

const L4 = join(LESSONS, '02-newtons-first-law');

// A 100 N sign hung from two cables at 37° and 53° above horizontal: T1 = 60 N, T2 = 80 N.
{
  const W = 740;
  const H = 360;
  const b = [];
  const kx = 190;
  const ky = 170;
  b.push(ceiling(20, 340, 50));
  b.push(line(kx, ky, kx - 160, 50, { stroke: INK, width: 2 }));
  b.push(line(kx, ky, kx + 90, 50, { stroke: INK, width: 2 }));
  b.push(line(kx, ky, kx, 220, { stroke: INK, width: 2 }));
  b.push(box(kx - 60, 220, 120, 50, 'OPEN', { size: 16 }));
  b.push(text(kx, 292, 'weight 100 N', { size: 14, anchor: 'middle', fill: GREY }));
  b.push(angleArc(kx - 160, 50, 40, -37, 0));
  b.push(text(kx - 110, 78, '37°', { size: 13, fill: GREY }));
  b.push(angleArc(kx + 90, 50, 34, 180, 180 + 53));
  b.push(text(kx + 50, 80, '53°', { size: 13, fill: GREY }));
  b.push(dot(kx, ky, { r: 4 }));
  b.push(text(kx - 52, 132, 'cable 1', { size: 13, anchor: 'end', fill: GREY }));
  b.push(text(kx + 52, 118, 'cable 2', { size: 13, fill: GREY }));
  b.push(divider(370, 20, 340));
  b.push(heading(470, 32, 'Forces on the knot'));
  b.push(fbd(470, 150, [
    { angle: 143, len: 66, label: '*T*_{1} = 60 N' },
    { angle: 53, len: 88, label: '*T*_{2} = 80 N' },
    { angle: -90, len: 110, label: '100 N', color: RED },
  ], { size: 14 }));
  b.push(heading(650, 32, 'Tip to tail'));
  const p0 = [620, 80];
  const p1 = [620, 200];
  const p2 = [620 + 57.6, 200 - 76.8];
  b.push(arrow(...p0, ...p1, { color: RED, width: 2.8 }));
  b.push(arrow(...p1, ...p2, { color: BLUE, width: 2.8 }));
  b.push(arrow(...p2, ...p0, { color: BLUE, width: 2.8 }));
  b.push(text(612, 145, '100 N', { size: 13, anchor: 'end', fill: RED }));
  b.push(text(p2[0] - 2, p2[1] + 50, '80 N', { size: 13, fill: BLUE }));
  b.push(text(p2[0] - 6, p0[1] + 12, '60 N', { size: 13, fill: BLUE }));
  b.push(text(650, 240, 'The arrows close into a', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(650, 258, '3-4-5 triangle: net force 0.', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(390, 310, '*x*: *T*_{1} cos 37° = *T*_{2} cos 53°', { size: 14 }));
  b.push(text(390, 332, '*y*: *T*_{1} sin 37° + *T*_{2} sin 53° = 100 N', { size: 14 }));
  write(L4, 'hanging-sign.svg', svg(W, H, b));
}

// Three systems with zero net force: at rest, and moving at constant velocity horizontally and vertically.
{
  const W = 750;
  const H = 340;
  const b = [];
  const cols = [125, 375, 625];
  b.push(divider(250, 20, 320), divider(500, 20, 320));
  b.push(heading(cols[0], 32, 'A lamp hanging at rest'));
  b.push(heading(cols[1], 32, 'A car at a steady 25 m/s'));
  b.push(heading(cols[2], 32, 'A skydiver at terminal speed'));
  b.push(fbd(cols[0], 175, [
    { angle: 90, len: 70, label: '*F*_{T}' },
    { angle: -90, len: 70, label: '*F*_{g}', color: RED },
  ]));
  b.push(text(cols[0], 300, '*v* = 0', { size: 14, anchor: 'middle', fill: GREEN }));
  b.push(fbd(cols[1] - 10, 175, [
    { angle: 0, len: 60, label: '*F*_{road}' },
    { angle: 180, len: 60, label: '*F*_{air}', color: GREY },
    { angle: 90, len: 70, label: '*F*_{N}' },
    { angle: -90, len: 70, label: '*F*_{g}', color: RED },
  ]));
  b.push(arrow(cols[1] - 40, 290, cols[1] + 30, 290, { color: GREEN, width: 2.5 }));
  b.push(text(cols[1] + 38, 295, '*v* constant', { size: 14, fill: GREEN }));
  b.push(fbd(cols[2] - 20, 175, [
    { angle: 90, len: 70, label: '*F*_{air}', color: GREY },
    { angle: -90, len: 70, label: '*F*_{g}', color: RED },
  ]));
  b.push(arrow(cols[2] + 50, 140, cols[2] + 50, 220, { color: GREEN, width: 2.5 }));
  b.push(text(cols[2] + 58, 185, '*v*', { size: 14, fill: GREEN }));
  b.push(text(cols[2], 300, '*v* constant', { size: 14, anchor: 'middle', fill: GREEN }));
  write(L4, 'zero-net-force.svg', svg(W, H, b));
}

// A ball on the floor of an accelerating van, seen from the ground and from inside the van.
{
  const W = 740;
  const H = 300;
  const b = [];
  const van = (x, y, opacity = 1) =>
    `<g opacity="${opacity}">${box(x, y, 150, 70, '', { fill: '#fff' })}<circle cx="${x + 32}" cy="${y + 74}" r="12" fill="${INK}"/><circle cx="${x + 118}" cy="${y + 74}" r="12" fill="${INK}"/></g>`;
  const ball = (x, y, fill = RED) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="9" fill="${fill}"/>`;
  b.push(heading(185, 32, 'From the ground: an inertial frame'));
  b.push(ground(20, 350, 190));
  b.push(van(40, 108, 0.35), van(150, 108));
  b.push(ball(150, 169));
  b.push(line(150, 140, 150, 200, { stroke: GREY, width: 1, dash: '3 3' }));
  b.push(arrow(210, 92, 280, 92, { color: GREY, width: 2.5 }));
  b.push(text(286, 97, '*a* (van)', { size: 14, fill: GREY }));
  b.push(text(185, 232, 'No horizontal force acts on the ball, so it', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(185, 250, 'stays put. The van speeds up underneath it.', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(185, 268, 'Newton’s first law holds.', { size: 13, anchor: 'middle', fill: GREEN }));
  b.push(divider(370, 20, 280));
  b.push(heading(555, 32, 'From inside the van: not inertial'));
  b.push(van(480, 108));
  b.push(ball(600, 169, '#e8b8ad'));
  b.push(ball(520, 169));
  b.push(arrow(592, 150, 532, 150, { color: RED, width: 2.5 }));
  b.push(text(555, 232, 'The ball speeds up backward with no force', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(555, 250, 'pushing it. Newton’s first law fails here, so', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(555, 268, 'this frame is not inertial.', { size: 13, anchor: 'middle', fill: RED }));
  write(L4, 'inertial-frames.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 2.5 Newton's second law
// ---------------------------------------------------------------------------------------------

const L5 = join(LESSONS, '02-newtons-second-law');

// 4 kg and 2 kg joined by a string, 18 N pulling the 2 kg block: a = 3 m/s², T = 12 N.
{
  const W = 700;
  const H = 320;
  const b = [title(W, 'The whole system first, then one block')];
  b.push(ground(60, 640, 130));
  b.push(box(150, 76, 80, 54, '4 kg', { size: 15 }));
  b.push(box(330, 88, 60, 42, '2 kg', { size: 14 }));
  b.push(line(230, 109, 330, 109, { stroke: INK, width: 2 }));
  b.push(arrow(390, 109, 480, 109, { color: RED, width: 3 }));
  b.push(text(488, 114, '18 N', { size: 15, fill: RED }));
  b.push(`<rect x="132" y="58" width="276" height="90" rx="12" fill="none" stroke="${BLUE}" stroke-width="2" stroke-dasharray="8 6"/>`);
  b.push(text(560, 70, 'System: both blocks', { size: 14, anchor: 'middle', fill: BLUE }));
  b.push(text(560, 92, '*a* = 18 N / 6 kg = 3 m/s²', { size: 14, anchor: 'middle', fill: BLUE }));
  b.push(heading(190, 190, '4 kg block alone'));
  b.push(fbd(170, 236, [{ angle: 0, len: 60, label: '*T*' }]));
  b.push(text(190, 290, '*T* = (4 kg)(3 m/s²) = 12 N', { size: 14, anchor: 'middle' }));
  b.push(heading(470, 190, '2 kg block alone'));
  b.push(fbd(450, 236, [
    { angle: 0, len: 90, label: '18 N', color: RED },
    { angle: 180, len: 60, label: '*T*' },
  ]));
  b.push(text(470, 290, 'Check: 18 N − 12 N = (2 kg)(3 m/s²)', { size: 14, anchor: 'middle' }));
  write(L5, 'two-blocks-string.svg', svg(W, H, b));
}

// 3 kg on a frictionless table tied over a pulley to a hanging 2 kg block: a = 4 m/s², T = 12 N.
{
  const W = 720;
  const H = 380;
  const b = [title(W, 'A block on a table pulled by a hanging block')];
  const tx2 = 320;
  const ty = 140;
  b.push(box(40, ty, tx2 - 40, 16, '', { fill: SHADE }));
  b.push(line(60, ty + 16, 60, 330, { stroke: INK, width: 3 }));
  b.push(line(tx2 - 20, ty + 16, tx2 - 20, 330, { stroke: INK, width: 3 }));
  b.push(box(110, ty - 50, 80, 50, '3 kg', { size: 15 }));
  b.push(text(150, ty - 58, 'A', { size: 15, anchor: 'middle', weight: 'bold' }));
  b.push(line(tx2, ty - 4, tx2 + 14, ty - 4, { stroke: INK, width: 3 }));
  b.push(pulley(tx2 + 14, ty - 22));
  b.push(line(190, ty - 40, tx2 + 14, ty - 40, { stroke: INK, width: 2 }));
  b.push(line(tx2 + 32, ty - 22, tx2 + 32, 220, { stroke: INK, width: 2 }));
  b.push(box(tx2 + 8, 220, 48, 48, '2 kg', { size: 14 }));
  b.push(text(tx2 - 2, 250, 'B', { size: 15, anchor: 'end', weight: 'bold' }));
  b.push(arrow(120, ty - 74, 180, ty - 74, { color: GREEN, width: 2.5 }));
  b.push(text(188, ty - 69, '*a*', { size: 14, fill: GREEN }));
  b.push(arrow(tx2 + 76, 210, tx2 + 76, 270, { color: GREEN, width: 2.5 }));
  b.push(text(tx2 + 84, 225, '*a*', { size: 14, fill: GREEN }));
  b.push(divider(440, 40, 360));
  b.push(heading(520, 60, 'A'));
  b.push(fbd(510, 150, [
    { angle: 0, len: 24, label: '*T* = 12 N' },
    { angle: 90, len: 60, label: '*F*_{N}' },
    { angle: -90, len: 60, label: '30 N', color: RED },
  ], { size: 14 }));
  b.push(heading(650, 60, 'B'));
  b.push(fbd(650, 150, [
    { angle: 90, len: 24, label: '*T* = 12 N' },
    { angle: -90, len: 40, label: '20 N', color: RED },
  ], { size: 14 }));
  b.push(text(460, 270, 'System: 20 N = (5 kg)*a*, so *a* = 4 m/s²', { size: 14 }));
  b.push(text(460, 294, 'A: *T* = (3 kg)(4 m/s²) = 12 N', { size: 14 }));
  b.push(text(460, 318, 'B: 20 N − 12 N = (2 kg)(4 m/s²) ✓', { size: 14 }));
  write(L5, 'block-and-hanging-mass.svg', svg(W, H, b));
}

// Atwood machine, 3 kg and 5 kg: a = 2.5 m/s², T = 37.5 N.
{
  const W = 700;
  const H = 380;
  const b = [title(W, 'An Atwood machine')];
  const px = 170;
  const py = 90;
  b.push(ceiling(110, 230, 46));
  b.push(line(px, 46, px, py, { stroke: INK, width: 2 }));
  b.push(pulley(px, py, 34));
  b.push(line(px - 34, py, px - 34, 220, { stroke: INK, width: 2 }));
  b.push(line(px + 34, py, px + 34, 270, { stroke: INK, width: 2 }));
  b.push(box(px - 60, 220, 52, 44, '3 kg', { size: 14 }));
  b.push(box(px + 6, 270, 60, 56, '5 kg', { size: 15 }));
  b.push(arrow(px - 80, 270, px - 80, 220, { color: GREEN, width: 2.5 }));
  b.push(text(px - 88, 250, '*a*', { size: 14, anchor: 'end', fill: GREEN }));
  b.push(arrow(px + 86, 270, px + 86, 320, { color: GREEN, width: 2.5 }));
  b.push(text(px + 94, 300, '*a*', { size: 14, fill: GREEN }));
  b.push(divider(320, 40, 360));
  b.push(heading(400, 60, '3 kg'));
  b.push(fbd(400, 168, [
    { angle: 90, len: 75, label: '*T*' },
    { angle: -90, len: 60, label: '30 N', color: RED },
  ], { size: 14 }));
  b.push(heading(560, 60, '5 kg'));
  b.push(fbd(560, 168, [
    { angle: 90, len: 75, label: '*T*' },
    { angle: -90, len: 100, label: '50 N', color: RED },
  ], { size: 14 }));
  b.push(text(340, 322, 'System: 50 N − 30 N = (8 kg)*a*, so *a* = 2.5 m/s²', { size: 14 }));
  b.push(text(340, 346, '3 kg: *T* − 30 N = (3 kg)(2.5 m/s²), so *T* = 37.5 N', { size: 14 }));
  write(L5, 'atwood.svg', svg(W, H, b));
}

// F(t) = 6t N on a 2 kg object from rest: a = 3t, v = 1.5t², v(2 s) = 6 m/s.
{
  const W = 700;
  const H = 320;
  const b = [title(W, 'A force that grows with time: F = 6t on a 2 kg object')];
  const f = axes({ x: 70, y: 70, w: 220, h: 180, xr: [0, 2.2], yr: [0, 14], xlabel: '*t* (s)', ylabel: '*F* (N)', xticks: [0.5, 1, 1.5, 2], yticks: [4, 8, 12] });
  b.push(...f.out);
  b.push(f.area((t) => 6 * t, 0, 2, BLUE));
  b.push(f.curve((t) => 6 * t, 0, 2.2));
  b.push(text(f.X(1.3), f.Y(3), 'area = 12 N·s', { size: 14, anchor: 'middle', fill: BLUE }));
  const v = axes({ x: 420, y: 70, w: 220, h: 180, xr: [0, 2.2], yr: [0, 7], xlabel: '*t* (s)', ylabel: '*v* (m/s)', xticks: [0.5, 1, 1.5, 2], yticks: [2, 4, 6] });
  b.push(...v.out);
  b.push(v.curve((t) => 1.5 * t * t, 0, 2.15));
  b.push(dot(v.X(2), v.Y(6), { r: 4.5, fill: RED }));
  b.push(text(v.X(2) - 8, v.Y(6) - 10, '6 m/s at 2 s', { size: 14, anchor: 'end', fill: RED }));
  b.push(text(70, 300, '*a* = *F*/*m* = 3*t*, so *v* = ∫₀ᵗ 3*t*′ *dt*′ = 1.5*t*². The area under *F*–*t* divided by *m* gives the same 6 m/s.', { size: 14 }));
  write(L5, 'force-time.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 2.6 Gravitational force
// ---------------------------------------------------------------------------------------------

const L6 = join(LESSONS, '02-gravitational-force');

// Field vectors around a planet, lengths proportional to 1/r².
{
  const W = 560;
  const H = 480;
  const cx = 280;
  const cy = 250;
  const R = 60;
  const b = [title(W, 'The gravitational field of a planet points toward its center')];
  for (const k of [1.5, 2, 3]) b.push(`<circle cx="${cx}" cy="${cy}" r="${k * R}" fill="none" stroke="${GRID}" stroke-width="1.2" stroke-dasharray="4 4"/>`);
  b.push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="${SHADE}" stroke="${INK}" stroke-width="2"/>`);
  b.push(text(cx, cy + 5, '*M*', { size: 16, anchor: 'middle' }));
  for (let i = 0; i < 8; i++) {
    for (const k of [1.5, 2, 3]) {
      const a = rad((k === 2 ? 0 : 22.5) + 45 * i);
      const len = 130 / (k * k);
      const rr = k * R + len;
      const sx = cx + rr * Math.cos(a);
      const sy = cy - rr * Math.sin(a);
      b.push(arrow(sx, sy, cx + k * R * Math.cos(a), cy - k * R * Math.sin(a), { color: BLUE, width: 2.2 }));
    }
  }
  b.push(text(W / 2, 450, 'Dashed circles at 1.5*R*, 2*R*, and 3*R*. Each arrow is *g* = *GM*/*r*² at its tip.', { size: 14, anchor: 'middle' }));
  b.push(text(W / 2, 470, 'Doubling *r* cuts *g* to a quarter.', { size: 14, anchor: 'middle' }));
  write(L6, 'gravitational-field.svg', svg(W, H, b));
}

// g(r)/g_surface for a uniform planet: r/R inside, (R/r)² outside.
{
  const W = 660;
  const H = 364;
  const b = [title(W, 'Field strength inside and outside a uniform planet')];
  const g = axes({ x: 80, y: 60, w: 500, h: 220, xr: [0, 4], yr: [0, 1.15], xlabel: '*r*', ylabel: '*g* / *g*_{surface}', xticks: [1, 2, 3, 4], yticks: [0.25, 0.5, 0.75, 1], tickLabels: false });
  b.push(...g.out);
  for (const t of [1, 2, 3, 4]) b.push(text(g.X(t), g.Y(0) + 20, `${t === 1 ? '' : t}*R*`, { size: 13, anchor: 'middle', fill: GREY }));
  for (const t of [0.25, 0.5, 0.75, 1]) b.push(text(g.X(0) - 8, g.Y(t) + 5, String(t), { size: 13, anchor: 'end', fill: GREY }));
  b.push(`<rect x="${g.X(0)}" y="${g.Y(1.15)}" width="${r1(g.X(1) - g.X(0))}" height="${r1(g.Y(0) - g.Y(1.15))}" fill="${SHADE}" fill-opacity="0.35"/>`);
  b.push(g.curve((r) => r, 0, 1, { stroke: RED }));
  b.push(g.curve((r) => 1 / (r * r), 1, 4));
  for (const [r, lab] of [[2, '1/4 at 2*R*'], [3, '1/9 at 3*R*']]) {
    b.push(dot(g.X(r), g.Y(1 / (r * r)), { r: 4.5 }));
    b.push(text(g.X(r) + 6, g.Y(1 / (r * r)) - 10, lab, { size: 13, fill: BLUE }));
  }
  b.push(text(g.X(0.5), g.Y(1.08), 'inside', { size: 13, anchor: 'middle', fill: RED }));
  b.push(text(g.X(0.5), g.Y(0.2), '*g* ∝ *r*', { size: 14, anchor: 'middle', fill: RED }));
  b.push(text(g.X(1.6), g.Y(0.9), 'outside: *g* ∝ 1/*r*²', { size: 14, fill: BLUE }));
  b.push(text(80, 326, 'Outside, the planet acts like a point mass at its center.', { size: 13, fill: GREY }));
  b.push(text(80, 346, 'Inside, only the mass closer to the center than you pulls.', { size: 13, fill: GREY }));
  write(L6, 'field-inside-outside.svg', svg(W, H, b));
}

// A 60 kg person on a scale in an elevator: N = 600, 720, 480, 0 N.
{
  const W = 760;
  const H = 360;
  const b = [];
  const cases = [
    ['At rest or constant velocity', 'a = 0', 600, 0],
    ['Accelerating upward', 'a = 2 m/s² up', 720, 1],
    ['Accelerating downward', 'a = 2 m/s² down', 480, -1],
    ['Free fall (cable cut)', 'a = 10 m/s² down', 0, -1],
  ];
  cases.forEach(([head, acc, n, dir], i) => {
    const cx = 95 + i * 190;
    if (i) b.push(divider(cx - 95, 20, 340));
    b.push(heading(cx, 32, head, { size: 14 }));
    b.push(text(cx, 52, acc, { size: 13, anchor: 'middle', fill: GREEN }));
    b.push(fbd(cx, 196, [
      ...(n ? [{ angle: 90, len: n * 0.15, label: `*F*_{N} = ${n} N` }] : []),
      { angle: -90, len: 90, label: '*F*_{g} = 600 N', color: RED },
    ], { size: 14 }));
    const alen = acc.startsWith('a = 10') ? 100 : 20;
    if (dir) b.push(arrow(cx + 62, dir > 0 ? 200 : 140, cx + 62, dir > 0 ? 200 - alen : 140 + alen, { color: GREEN, width: 2.5 }));
    b.push(text(cx, 342, `scale reads ${n} N`, { size: 14, anchor: 'middle', weight: 'bold' }));
  });
  write(L6, 'elevator.svg', svg(W, H, b));
}

// Shell theorem: inside a thin shell the pulls cancel; inside a solid sphere only the inner mass counts.
{
  const W = 720;
  const H = 380;
  const b = [];
  const c1 = [180, 180];
  const R = 110;
  b.push(heading(180, 32, 'Inside a thin shell: no net force'));
  b.push(`<circle cx="${c1[0]}" cy="${c1[1]}" r="${R}" fill="none" stroke="${INK}" stroke-width="3"/>`);
  const P = [c1[0] - 50, c1[1] + 10];
  // Two lines through P at ±12° about the direction 165°, extended to the shell on both sides.
  const hit = (ang) => {
    const dx = Math.cos(rad(ang));
    const dy = -Math.sin(rad(ang));
    const fx = P[0] - c1[0];
    const fy = P[1] - c1[1];
    const bq = fx * dx + fy * dy;
    const cq = fx * fx + fy * fy - R * R;
    const t = -bq + Math.sqrt(bq * bq - cq);
    return [P[0] + t * dx, P[1] + t * dy];
  };
  const arcBetween = (a, z, color) => {
    const ang = (p) => (Math.atan2(-(p[1] - c1[1]), p[0] - c1[0]) * 180) / Math.PI;
    let a1 = ang(a);
    let a2 = ang(z);
    if (a2 < a1) [a1, a2] = [a2, a1];
    if (a2 - a1 > 180) [a1, a2] = [a2, a1 + 360];
    const pt = (q) => `${r1(c1[0] + R * Math.cos(rad(q)))},${r1(c1[1] - R * Math.sin(rad(q)))}`;
    return path(`M${pt(a1)} A${R},${R} 0 0 0 ${pt(a2)}`, { stroke: color, width: 8 });
  };
  const near = [hit(165 + 12), hit(165 - 12)];
  const far = [hit(-15 + 12), hit(-15 - 12)];
  b.push(arcBetween(near[0], near[1], RED), arcBetween(far[0], far[1], BLUE));
  for (const [p, q] of [[near[0], far[0]], [near[1], far[1]]]) b.push(line(p[0], p[1], q[0], q[1], { stroke: GREY, width: 1.2, dash: '4 3' }));
  b.push(dot(P[0], P[1], { r: 5 }));
  b.push(text(P[0] + 4, P[1] + 24, '*m*', { size: 15 }));
  b.push(text(c1[0] - 90, c1[1] - 84, 'small, close', { size: 13, anchor: 'end', fill: RED }));
  b.push(text(c1[0] + 96, c1[1] + 96, 'large, far', { size: 13, fill: BLUE }));
  b.push(text(180, 340, 'The near patch has less mass but is closer;', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(180, 358, 'the two pulls cancel exactly.', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(divider(360, 20, 360));
  const c2 = [540, 180];
  b.push(heading(540, 32, 'Inside a uniform solid sphere'));
  b.push(`<circle cx="${c2[0]}" cy="${c2[1]}" r="${R}" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`);
  const r = 66;
  b.push(`<circle cx="${c2[0]}" cy="${c2[1]}" r="${r}" fill="${SHADE}" stroke="${RED}" stroke-width="2" stroke-dasharray="5 4"/>`);
  b.push(dot(c2[0], c2[1], { r: 3 }));
  b.push(dot(c2[0] + r, c2[1], { r: 6 }));
  b.push(line(c2[0], c2[1], c2[0] + r, c2[1], { stroke: INK, width: 1.5 }));
  b.push(text(c2[0] + r / 2, c2[1] - 8, '*r*', { size: 15, anchor: 'middle' }));
  b.push(line(c2[0], c2[1], c2[0] - R * 0.6, c2[1] + R * 0.8, { stroke: GREY, width: 1.5 }));
  b.push(text(c2[0] - R * 0.36, c2[1] + R * 0.5 + 4, '*R*', { size: 15, anchor: 'end', fill: GREY }));
  b.push(text(c2[0] + r + 10, c2[1] + 22, '*m*', { size: 15 }));
  b.push(text(c2[0], c2[1] - r + 22, 'pulls', { size: 13, anchor: 'middle', fill: RED }));
  b.push(text(c2[0], c2[1] + R + 22, 'outer shell: no net pull', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(540, 340, '*M*_{inside} = *M r*³/*R*³, so *F* = *GMm r* / *R*³', { size: 14, anchor: 'middle' }));
  b.push(text(540, 358, 'The force grows in proportion to *r*.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L6, 'shell-theorem.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 2.7 Kinetic and static friction
// ---------------------------------------------------------------------------------------------

const L7 = join(LESSONS, '02-friction');

// Friction on a 5 kg box vs the applied push: μs = 0.5 (max 25 N), μk = 0.4 (20 N).
{
  const W = 640;
  const H = 360;
  const b = [title(W, 'Friction on a 5 kg box as the push increases')];
  const g = axes({ x: 80, y: 60, w: 460, h: 220, xr: [0, 40], yr: [0, 30], xlabel: 'push (N)', ylabel: 'friction (N)', xticks: [10, 20, 25, 30, 40], yticks: [10, 20, 25] });
  b.push(...g.out);
  b.push(g.poly([[0, 0], [25, 25]]));
  b.push(line(g.X(25), g.Y(25), g.X(25), g.Y(20), { stroke: BLUE, width: 1.5, dash: '4 3' }));
  b.push(g.poly([[25, 20], [40, 20]], { stroke: RED }));
  b.push(dot(g.X(25), g.Y(25), { r: 5, fill: BLUE }));
  b.push(text(g.X(2), g.Y(24), 'static: friction', { size: 14, fill: BLUE }));
  b.push(text(g.X(2), g.Y(24) + 18, 'matches the push', { size: 14, fill: BLUE }));
  b.push(text(g.X(25) + 8, g.Y(25) - 10, 'maximum: μ_{s}*F*_{N} = 25 N', { size: 14, fill: BLUE }));
  b.push(text(g.X(33), g.Y(20) + 22, 'kinetic: μ_{k}*F*_{N} = 20 N', { size: 14, anchor: 'middle', fill: RED }));
  b.push(text(80, 330, '*F*_{N} = 50 N, μ_{s} = 0.5, μ_{k} = 0.4. Once it slides, a 30 N push gives *a* = (30 − 20)/5 = 2 m/s².', { size: 14 }));
  write(L7, 'friction-vs-push.svg', svg(W, H, b));
}

// A block sliding down and sliding up a rough 37° incline, μk = 0.25: a = 4 and 8 m/s² down the slope.
{
  const W = 740;
  const H = 360;
  const th = 37;
  const c = Math.cos(rad(th));
  const s = Math.sin(rad(th));
  const b = [];
  const panel = (ox, head, up) => {
    b.push(heading(ox + 175, 32, head));
    b.push(text(ox + 175, 52, 'μ_{k} = 0.25', { size: 13, anchor: 'middle', fill: GREY }));
    const x0 = ox + 20;
    const y0 = 290;
    const base = 300;
    const ht = base * Math.tan(rad(th));
    b.push(`<polygon points="${x0},${y0} ${x0 + base},${y0} ${x0},${r1(y0 - ht)}" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`);
    b.push(angleArc(x0 + base, y0, 40, 180 - th, 180));
    b.push(text(x0 + base - 54, y0 - 8, '37°', { size: 13, fill: GREY }));
    const t = 0.42;
    const bx = x0 + base * t;
    const by = y0 - ht * (1 - t);
    b.push(tiltedBox(bx, by, 60, 38, -th));
    const cx = bx + 19 * s;
    const cy = by - 19 * c;
    const vdir = up ? -1 : 1;
    const vx = cx - 75 * s;
    const vy = cy + 75 * c;
    b.push(arrow(vx - vdir * 30 * c, vy - vdir * 30 * s, vx + vdir * 30 * c, vy + vdir * 30 * s, { color: GREEN, width: 2.5 }));
    b.push(text(vx + vdir * 30 * c - 16 * s, vy + vdir * 30 * s + 16 * c + 5, '*v*', { size: 14, anchor: 'middle', fill: GREEN }));
    b.push(fbd(cx, cy, [
      { angle: 90 - th, len: 56, label: '*F*_{N}', color: BLUE },
      { angle: -90, len: 70, label: '*F*_{g}', color: RED },
      { angle: up ? -th : 180 - th, len: 38, label: '*F*_{f}', color: GREY, ly: up ? 0 : -6 },
    ], { size: 14 }));
    b.push(text(ox + 200, 316, up ? 'Friction points down the slope:' : 'Friction points up the slope:', { size: 13, anchor: 'middle', fill: GREY }));
    b.push(text(ox + 200, 336, up ? '*a* = *g*(sin θ + μ_{k} cos θ) = 8 m/s² down the slope' : '*a* = *g*(sin θ − μ_{k} cos θ) = 4 m/s² down the slope', { size: 13, anchor: 'middle' }));
  };
  panel(0, 'Sliding down', false);
  b.push(divider(370, 20, 340));
  panel(370, 'Sliding up (after a push)', true);

  write(L7, 'incline-friction.svg', svg(W, H, b));
}

// A 10 kg crate pulled with 50 N at 37° above horizontal, μk = 0.5: F_N = 70 N, friction 35 N, a = 0.5 m/s².
{
  const W = 700;
  const H = 340;
  const b = [title(W, 'Pulling at an angle lowers the normal force')];
  b.push(ground(30, 330, 220));
  b.push(box(110, 160, 90, 60, '10 kg', { size: 15 }));
  b.push(line(200, 176, 200 + 90 * 0.8, 176 - 90 * 0.6, { stroke: INK, width: 2 }));
  b.push(text(290, 116, '50 N', { size: 14, fill: BLUE }));
  b.push(angleArc(200, 176, 34, 0, 37));
  b.push(line(200, 176, 250, 176, { stroke: GREY, width: 1, dash: '3 3' }));
  b.push(text(240, 170, '37°', { size: 13, fill: GREY }));
  b.push(fbd(470, 140, [
    { angle: 37, len: 50, label: '*F*_{T} = 50 N' },
    { angle: 90, len: 70, label: '*F*_{N} = 70 N' },
    { angle: -90, len: 100, label: '*F*_{g} = 100 N', color: RED },
    { angle: 180, len: 35, label: '*F*_{f} = 35 N', color: GREY },
  ], { size: 14 }));
  b.push(text(30, 290, 'Vertical: *F*_{N} + 50 sin 37° = 100, so *F*_{N} = 100 − 30 = 70 N, not 100 N.', { size: 14 }));
  b.push(text(30, 314, 'Horizontal: 50 cos 37° − μ_{k}*F*_{N} = 40 − 35 = 5 N = (10 kg)*a*, so *a* = 0.5 m/s².', { size: 14 }));
  write(L7, 'pull-at-angle.svg', svg(W, H, b));
}

// A 2 kg block on a 4 kg block, force on the bottom block, frictionless floor, μs = 0.3 between them.
{
  const W = 720;
  const H = 340;
  const b = [title(W, 'Static friction drags the top block along')];
  b.push(ground(30, 400, 200));
  b.push(box(110, 150, 170, 50, '4 kg', { size: 15 }));
  b.push(box(150, 110, 80, 40, '2 kg', { size: 14 }));
  b.push(arrow(280, 175, 360, 175, { color: RED, width: 3 }));
  b.push(text(366, 180, '*F*', { size: 15, fill: RED }));
  b.push(text(215, 230, 'frictionless floor; μ_{s} = 0.3 between the blocks', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(divider(430, 40, 320));
  b.push(heading(570, 60, 'Horizontal forces'));
  b.push(text(470, 100, 'top (2 kg)', { size: 14 }));
  b.push(fbd(500, 130, [{ angle: 0, len: 50, label: '*f*_{s}', color: GREY }]));
  b.push(text(470, 180, 'bottom (4 kg)', { size: 14 }));
  b.push(fbd(560, 210, [
    { angle: 0, len: 100, label: '*F*', color: RED },
    { angle: 180, len: 50, label: '*f*_{s}', color: GREY },
  ]));
  b.push(text(30, 280, 'Top block: *f*_{s} = (2 kg)*a* ≤ 0.3(20 N) = 6 N, so *a* ≤ 3 m/s².', { size: 14 }));
  b.push(text(30, 304, 'Both together: *F* = (6 kg)*a* ≤ (6 kg)(3 m/s²) = 18 N. Above 18 N the top block slips.', { size: 14 }));
  write(L7, 'block-on-block.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 2.8 Spring forces
// ---------------------------------------------------------------------------------------------

const L8 = join(LESSONS, '02-spring-forces');

// A block on a spring: relaxed, stretched, and compressed, with the spring force toward equilibrium.
{
  const W = 760;
  const H = 380;
  const b = [title(W, 'Hooke’s law: F = −kΔx, always back toward the relaxed length')];
  const wx = 60;
  const eq = 300;
  const rows = [
    [100, 0, 'relaxed: Δ*x* = 0, no force'],
    [210, 90, 'stretched: Δ*x* > 0, force left'],
    [320, -90, 'compressed: Δ*x* < 0, force right'],
  ];
  b.push(line(eq, 60, eq, 350, { stroke: GREY, width: 1.5, dash: '6 5' }));
  b.push(text(eq, 52, 'relaxed length', { size: 13, anchor: 'middle', fill: GREY }));
  for (const [y, dx, label] of rows) {
    b.push(wall(wx, y - 40, y + 20));
    b.push(ground(wx, 720, y + 20));
    b.push(spring(wx, y - 6, eq + dx, y - 6, { coils: 9 }));
    b.push(box(eq + dx, y - 30, 56, 50, '', { fill: FILL }));
    b.push(text(470, y - 24, label, { size: 14, fill: GREY }));
    if (dx) {
      const x0 = eq + dx + 28;
      const len = (Math.abs(dx) / 90) * 70;
      b.push(arrow(x0, y - 6, dx > 0 ? x0 - len : x0 + len, y - 6, { color: RED, width: 3 }));
      b.push(arrow(eq, y + 12, eq + dx, y + 12, { color: GREY, width: 1.5 }));
      b.push(text(eq + dx / 2, y + 36, 'Δ*x*', { size: 13, anchor: 'middle', fill: GREY }));
    }
  }
  write(L8, 'hookes-law.svg', svg(W, H, b));
}

// Force vs stretch data for a spring, with the least-squares line: slope 51 N/m.
{
  const W = 620;
  const H = 360;
  const data = [[0.02, 0.9], [0.04, 2.1], [0.06, 2.9], [0.08, 4.1], [0.1, 5.0]];
  const b = [title(W, 'Finding k from data: the slope of F vs. Δx')];
  const g = axes({ x: 80, y: 60, w: 440, h: 220, xr: [0, 0.12], yr: [0, 6], xlabel: 'Δ*x* (m)', ylabel: '*F* (N)', xticks: [0.02, 0.04, 0.06, 0.08, 0.1, 0.12], yticks: [1, 2, 3, 4, 5, 6] });
  b.push(...g.out);
  b.push(g.curve((x) => 51 * x - 0.06, 0.005, 0.115, { stroke: BLUE, width: 2 }));
  for (const [x, y] of data) b.push(dot(g.X(x), g.Y(y), { r: 5, fill: RED }));
  b.push(text(g.X(0.03), g.Y(4.6), 'best-fit slope ≈ 51 N/m', { size: 14, fill: BLUE }));
  b.push(text(g.X(0.03), g.Y(4.6) + 20, 'so *k* ≈ 51 N/m', { size: 14, fill: BLUE }));
  b.push(text(80, 330, 'Use the line, not one data point: the line averages out the scatter in each measurement.', { size: 13, fill: GREY }));
  write(L8, 'spring-data.svg', svg(W, H, b));
}

// Springs in series and in parallel holding a weight.
{
  const W = 700;
  const H = 400;
  const b = [];
  b.push(heading(175, 32, 'Series'));
  b.push(ceiling(115, 235, 60));
  b.push(spring(175, 60, 175, 150, { coils: 6 }));
  b.push(text(195, 110, '*k*_{1}', { size: 15 }));
  b.push(dot(175, 152, { r: 3 }));
  b.push(spring(175, 152, 175, 242, { coils: 6 }));
  b.push(text(195, 202, '*k*_{2}', { size: 15 }));
  b.push(box(145, 242, 60, 46, '*m*'));
  b.push(text(175, 316, 'Same force *F* in each spring;', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(175, 334, 'the stretches add: *x* = *F*/*k*_{1} + *F*/*k*_{2}', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(175, 366, '1/*k*_{eq} = 1/*k*_{1} + 1/*k*_{2}', { size: 15, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  b.push(divider(350, 20, 380));
  b.push(heading(525, 32, 'Parallel'));
  b.push(ceiling(445, 605, 60));
  b.push(spring(485, 60, 485, 190, { coils: 7 }));
  b.push(spring(565, 60, 565, 190, { coils: 7 }));
  b.push(text(465, 130, '*k*_{1}', { size: 15, anchor: 'end' }));
  b.push(text(585, 130, '*k*_{2}', { size: 15 }));
  b.push(line(465, 190, 585, 190, { stroke: INK, width: 5 }));
  b.push(line(525, 190, 525, 214, { stroke: INK, width: 2 }));
  b.push(box(495, 214, 60, 46, '*m*'));
  b.push(text(525, 316, 'Same stretch *x* in each spring;', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(525, 334, 'the forces add: *F* = *k*_{1}*x* + *k*_{2}*x*', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(525, 366, '*k*_{eq} = *k*_{1} + *k*_{2}', { size: 15, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  write(L8, 'series-parallel.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 2.9 Resistive forces
// ---------------------------------------------------------------------------------------------

const L9 = join(LESSONS, '02-resistive-forces');

// A ball dropped from rest with drag kv: three moments, ending at terminal speed.
{
  const W = 720;
  const H = 350;
  const b = [];
  const cases = [
    ['Just released', 'v = 0', 0],
    ['Speeding up', 'v = ½ v_{T}', 0.5],
    ['Terminal speed', 'v = v_{T}', 1],
  ];
  cases.forEach(([head, v, frac], i) => {
    const cx = 120 + i * 240;
    if (i) b.push(divider(cx - 120, 20, 310));
    b.push(heading(cx, 32, head));
    b.push(text(cx, 54, v.replace(/v/g, '*v*').replace('*v*_{T}', '*v*_{T}'), { size: 14, anchor: 'middle', fill: GREEN }));
    b.push(fbd(cx - 10, 190, [
      ...(frac ? [{ angle: 90, len: 90 * frac, label: '*kv*', color: GREY }] : []),
      { angle: -90, len: 90, label: '*mg*', color: RED },
    ]));
    if (frac) b.push(arrow(cx + 60, 150, cx + 60, 150 + 60 * frac, { color: GREEN, width: 2.5 }));
    const a = ['*a* = *g*', '*a* = *g*/2', '*a* = 0'][i];
    b.push(text(cx, 334, a, { size: 15, anchor: 'middle', weight: 'bold' }));
  });
  write(L9, 'drag-sequence.svg', svg(W, H, b));
}

// A 2 kg ball with k = 4 kg/s dropped from rest: v = 5(1 − e^(−2t)), a = 10 e^(−2t).
{
  const W = 720;
  const H = 340;
  const b = [title(W, 'Falling from rest with F = −kv: m = 2 kg, k = 4 kg/s')];
  const v = axes({ x: 70, y: 70, w: 250, h: 190, xr: [0, 2.5], yr: [0, 6], xlabel: '*t* (s)', ylabel: '*v* (m/s)', xticks: [0.5, 1, 1.5, 2, 2.5], yticks: [1, 2, 3, 4, 5, 6] });
  b.push(...v.out);
  b.push(line(v.X(0), v.Y(5), v.X(2.5), v.Y(5), { stroke: RED, width: 1.5, dash: '6 4' }));
  b.push(text(v.X(2.5), v.Y(5) - 8, '*v*_{T} = 5 m/s', { size: 13, anchor: 'end', fill: RED }));
  b.push(line(v.X(0), v.Y(0), v.X(0.5), v.Y(5), { stroke: GREY, width: 1.5, dash: '4 3' }));
  b.push(text(v.X(0.52), v.Y(5.5), 'initial slope *g*', { size: 13, fill: GREY }));
  b.push(v.curve((t) => 5 * (1 - Math.exp(-2 * t))));
  b.push(dot(v.X(0.5), v.Y(5 * (1 - Math.exp(-1))), { r: 4.5 }));
  b.push(text(v.X(0.5) + 8, v.Y(3.16) + 18, '3.2 m/s at *t* = *m*/*k* = 0.5 s', { size: 13, fill: BLUE }));
  const a = axes({ x: 430, y: 70, w: 250, h: 190, xr: [0, 2.5], yr: [0, 12], xlabel: '*t* (s)', ylabel: '*a* (m/s²)', xticks: [0.5, 1, 1.5, 2, 2.5], yticks: [2, 4, 6, 8, 10, 12] });
  b.push(...a.out);
  b.push(a.curve((t) => 10 * Math.exp(-2 * t)));
  b.push(text(a.X(0.15), a.Y(10) - 6, '*g* at release', { size: 13, fill: BLUE }));
  b.push(text(a.X(1.4), a.Y(3), 'decays toward 0', { size: 13, fill: BLUE }));
  b.push(text(70, 310, '*v*(*t*) = (*mg*/*k*)(1 − *e*^{−kt/m})        *a*(*t*) = *g* *e*^{−kt/m}', { size: 15 }));
  write(L9, 'terminal-velocity-graphs.svg', svg(W, H, b));
}

// A 500 kg boat coasting from 10 m/s with k = 100 kg/s: v = 10e^(−t/5), x = 50(1 − e^(−t/5)).
{
  const W = 720;
  const H = 340;
  const b = [title(W, 'Coasting with only drag: m = 500 kg, k = 100 kg/s, v₀ = 10 m/s')];
  const v = axes({ x: 70, y: 70, w: 250, h: 190, xr: [0, 20], yr: [0, 12], xlabel: '*t* (s)', ylabel: '*v* (m/s)', xticks: [5, 10, 15, 20], yticks: [2, 4, 6, 8, 10, 12] });
  b.push(...v.out);
  b.push(v.curve((t) => 10 * Math.exp(-t / 5)));
  b.push(dot(v.X(5), v.Y(10 / Math.E), { r: 4.5 }));
  b.push(text(v.X(5) + 8, v.Y(3.68) - 8, '3.7 m/s at *t* = 5 s', { size: 13, fill: BLUE }));
  const x = axes({ x: 430, y: 70, w: 250, h: 190, xr: [0, 20], yr: [0, 60], xlabel: '*t* (s)', ylabel: '*x* (m)', xticks: [5, 10, 15, 20], yticks: [10, 20, 30, 40, 50, 60] });
  b.push(...x.out);
  b.push(line(x.X(0), x.Y(50), x.X(20), x.Y(50), { stroke: RED, width: 1.5, dash: '6 4' }));
  b.push(text(x.X(20), x.Y(50) - 8, '*mv*_{0}/*k* = 50 m', { size: 13, anchor: 'end', fill: RED }));
  b.push(x.curve((t) => 50 * (1 - Math.exp(-t / 5))));
  b.push(text(70, 310, '*v*(*t*) = *v*_{0} *e*^{−kt/m}        *x*(*t*) = (*mv*_{0}/*k*)(1 − *e*^{−kt/m})', { size: 15 }));
  write(L9, 'coasting-graphs.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 2.10 Circular motion
// ---------------------------------------------------------------------------------------------

const L10 = join(LESSONS, '02-circular-motion');

// Uniform circular motion: velocity tangent, acceleration toward the center, at three points.
{
  const W = 560;
  const H = 400;
  const cx = 230;
  const cy = 210;
  const R = 130;
  const b = [title(W, 'Uniform circular motion')];
  b.push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${GREY}" stroke-width="1.5" stroke-dasharray="6 5"/>`);
  b.push(dot(cx, cy, { r: 3 }));
  b.push(line(cx, cy, cx + R * Math.cos(rad(260)), cy - R * Math.sin(rad(260)), { stroke: GREY, width: 1.2 }));
  b.push(text(cx - 20, cy + 70, '*r*', { size: 15, fill: GREY }));
  for (const deg of [90, 200, 330]) {
    const px = cx + R * Math.cos(rad(deg));
    const py = cy - R * Math.sin(rad(deg));
    const tx = -Math.sin(rad(deg));
    const ty = -Math.cos(rad(deg));
    b.push(arrow(px, py, px + 70 * tx, py + 70 * ty, { color: GREEN, width: 2.8 }));
    b.push(arrow(px, py, px + 52 * (cx - px) / R, py + 52 * (cy - py) / R, { color: RED, width: 2.8 }));
    b.push(`<circle cx="${r1(px)}" cy="${r1(py)}" r="9" fill="${SHADE}" stroke="${INK}" stroke-width="2"/>`);
  }
  b.push(text(cx - 80, cy - R - 14, '*v*', { size: 15, fill: GREEN }));
  b.push(text(cx + 12, cy - R + 50, '*a*_{c}', { size: 15, fill: RED }));
  b.push(text(400, 150, '*v*: tangent to the circle', { size: 14, fill: GREEN }));
  b.push(text(400, 175, '*a*_{c} = *v*²/*r*, toward', { size: 14, fill: RED }));
  b.push(text(400, 195, 'the center', { size: 14, fill: RED }));
  b.push(text(400, 235, 'One lap of length 2π*r*', { size: 14 }));
  b.push(text(400, 255, 'takes one period *T*:', { size: 14 }));
  b.push(text(400, 280, '*v* = 2π*r*/*T*', { size: 15, weight: 'bold' }));
  write(L10, 'uniform-circular-motion.svg', svg(W, H, b));
}

// Flat and banked curves, seen from behind the car, with the center of the circle to the left.
{
  const W = 740;
  const H = 360;
  const b = [];
  b.push(heading(180, 32, 'Flat curve: friction turns the car'));
  b.push(ground(30, 330, 210));
  b.push(box(130, 160, 100, 50, '', { fill: FILL }));
  b.push(arrow(120, 120, 40, 120, { color: GREY, width: 1.5, dash: '5 4' }));
  b.push(text(40, 110, 'to center', { size: 13, fill: GREY }));
  b.push(fbd(180, 185, [
    { angle: 90, len: 62, label: '*F*_{N}', lx: 4 },
    { angle: -90, len: 62, label: '*mg*', color: RED },
    { angle: 180, len: 50, label: '*f*_{s}', color: GREY },
  ]));
  b.push(text(180, 300, '*f*_{s} = *mv*²/*r* ≤ μ_{s}*mg*', { size: 14, anchor: 'middle' }));
  b.push(text(180, 322, 'so *v*_{max} = √(μ_{s}*gr*)', { size: 14, anchor: 'middle' }));
  b.push(divider(370, 20, 340));
  b.push(heading(555, 32, 'Banked curve, no friction needed'));
  const th = 20;
  const x0 = 400;
  const y0 = 250;
  const len = 300;
  b.push(`<polygon points="${x0},${y0} ${x0 + len},${y0} ${x0 + len},${r1(y0 - len * Math.tan(rad(th)))}" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`);
  b.push(angleArc(x0, y0, 50, 0, th));
  b.push(text(x0 + 56, y0 - 6, 'θ', { size: 14, fill: GREY }));
  const bx = x0 + 160;
  const by = y0 - 160 * Math.tan(rad(th));
  b.push(tiltedBox(bx, by, 80, 40, th));
  const c = Math.cos(rad(th));
  const s = Math.sin(rad(th));
  const cx = bx - 20 * s;
  const cy = by - 20 * c;
  b.push(fbd(cx, cy, [
    { angle: 90 + th, len: 90, label: '*F*_{N}', ly: -2 },
    { angle: -90, len: 70, label: '*mg*', color: RED, lx: -22, ly: -34 },
  ]));
  b.push(arrow(x0 + 20, 90, x0 - 20, 90, { color: GREY, width: 1.5, dash: '5 4' }));
  b.push(text(x0 + 26, 95, 'to center', { size: 13, fill: GREY }));
  b.push(text(555, 300, '*F*_{N} cos θ = *mg* and *F*_{N} sin θ = *mv*²/*r*', { size: 14, anchor: 'middle' }));
  b.push(text(555, 324, 'Divide: tan θ = *v*²/(*rg*)', { size: 14, anchor: 'middle' }));
  write(L10, 'curves.svg', svg(W, H, b));
}

// A cart on the inside of a vertical loop, at the top and the bottom.
{
  const W = 700;
  const H = 400;
  const cx = 200;
  const cy = 200;
  const R = 140;
  const b = [title(W, 'A vertical loop: the top and the bottom')];
  b.push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${INK}" stroke-width="3"/>`);
  b.push(dot(cx, cy, { r: 3 }));
  b.push(fbd(cx, cy - R + 14, [
    { angle: -90, len: 46, label: '*F*_{N}', lx: -10 },
    { angle: -90, len: 56, label: '*mg*', color: RED, shift: 12, lx: 12 },
  ]));
  b.push(fbd(cx, cy + R - 14, [
    { angle: 90, len: 84, label: '*F*_{N}', lx: 14, ly: 18 },
    { angle: -90, len: 40, label: '*mg*', color: RED },
  ]));
  b.push(text(cx + 40, cy - R - 8, 'top', { size: 13, fill: GREY }));
  b.push(text(cx + 40, cy + R + 16, 'bottom', { size: 13, fill: GREY }));
  const tx = 380;
  b.push(text(tx, 90, 'Top: both forces point to the center', { size: 14, weight: 'bold' }));
  b.push(text(tx, 114, '*F*_{N} + *mg* = *mv*²/*r*', { size: 14 }));
  b.push(text(tx, 138, 'Slowest possible: *F*_{N} = 0, so *v*_{min} = √(*gr*)', { size: 14 }));
  b.push(text(tx, 220, 'Bottom: *F*_{N} up, *mg* down', { size: 14, weight: 'bold' }));
  b.push(text(tx, 244, '*F*_{N} − *mg* = *mv*²/*r*', { size: 14 }));
  b.push(text(tx, 268, 'so *F*_{N} = *mg* + *mv*²/*r*, more than *mg*', { size: 14 }));
  write(L10, 'vertical-loop.svg', svg(W, H, b));
}

// A conical pendulum: string of length L at angle θ from vertical, radius r = L sin θ.
{
  const W = 700;
  const H = 380;
  const b = [title(W, 'A conical pendulum')];
  const sx = 200;
  const sy = 60;
  const L = 230;
  const th = 37;
  const bx = sx + L * Math.sin(rad(th));
  const by = sy + L * Math.cos(rad(th));
  b.push(ceiling(150, 250, sy));
  b.push(`<ellipse cx="${sx}" cy="${r1(by)}" rx="${r1(L * Math.sin(rad(th)))}" ry="26" fill="none" stroke="${GREY}" stroke-width="1.5" stroke-dasharray="6 5"/>`);
  b.push(line(sx, sy, sx, by + 10, { stroke: GREY, width: 1.2, dash: '4 3' }));
  b.push(line(sx, sy, bx, by, { stroke: INK, width: 2 }));
  b.push(line(sx, by, bx, by, { stroke: GREY, width: 1.2 }));
  b.push(text((sx + bx) / 2, by + 18, '*r* = *L* sin θ', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(sx + 0.5 * L * Math.sin(rad(th)) + 10, sy + 0.5 * L * Math.cos(rad(th)), '*L*', { size: 15 }));
  b.push(angleArc(sx, sy, 40, -90, -90 + th));
  b.push(text(sx + 8, sy + 58, 'θ', { size: 14, fill: GREY }));
  b.push(`<circle cx="${r1(bx)}" cy="${r1(by)}" r="10" fill="${SHADE}" stroke="${INK}" stroke-width="2"/>`);
  b.push(divider(400, 40, 360));
  b.push(fbd(540, 160, [
    { angle: 90 + th, len: 100, label: '*F*_{T}' },
    { angle: -90, len: 80, label: '*mg*', color: RED },
  ]));
  b.push(text(420, 310, 'Vertical: *F*_{T} cos θ = *mg*', { size: 14 }));
  b.push(text(420, 334, 'Toward the center: *F*_{T} sin θ = *mv*²/*r*', { size: 14 }));
  b.push(text(420, 358, 'Divide: tan θ = *v*²/(*rg*)', { size: 14 }));
  write(L10, 'conical-pendulum.svg', svg(W, H, b));
}

// Speeding up on a circle: a_c = 8 m/s² inward, a_t = 6 m/s² forward, a = 10 m/s².
{
  const W = 640;
  const H = 380;
  const cx = 160;
  const cy = 330;
  const R = 240;
  const b = [title(W, 'Speeding up on a circle: two parts of the acceleration')];
  b.push(path(`M${cx + R},${cy} A${R},${R} 0 0 0 ${cx},${cy - R}`, { stroke: GREY, width: 1.5, dash: '6 5' }));
  const deg = 45;
  const px = cx + R * Math.cos(rad(deg));
  const py = cy - R * Math.sin(rad(deg));
  const s = 9;
  const ux = -Math.cos(rad(deg));
  const uy = Math.sin(rad(deg));
  const tx = -Math.sin(rad(deg));
  const ty = -Math.cos(rad(deg));
  b.push(dot(cx, cy, { r: 3 }));
  b.push(text(cx + 6, cy - 8, 'center', { size: 12, fill: GREY }));
  b.push(arrow(px, py, px + 8 * s * ux, py + 8 * s * uy, { color: RED, width: 2.8 }));
  b.push(arrow(px, py, px + 6 * s * tx, py + 6 * s * ty, { color: BLUE, width: 2.8 }));
  b.push(line(px + 8 * s * ux, py + 8 * s * uy, px + 8 * s * ux + 6 * s * tx, py + 8 * s * uy + 6 * s * ty, { stroke: GREY, width: 1, dash: '3 3' }));
  b.push(line(px + 6 * s * tx, py + 6 * s * ty, px + 8 * s * ux + 6 * s * tx, py + 8 * s * uy + 6 * s * ty, { stroke: GREY, width: 1, dash: '3 3' }));
  b.push(arrow(px, py, px + 8 * s * ux + 6 * s * tx, py + 8 * s * uy + 6 * s * ty, { color: INK, width: 3 }));
  b.push(`<circle cx="${r1(px)}" cy="${r1(py)}" r="9" fill="${SHADE}" stroke="${INK}" stroke-width="2"/>`);
  const vx0 = px - 22 * ux;
  const vy0 = py - 22 * uy;
  b.push(arrow(vx0, vy0, vx0 + 40 * tx, vy0 + 40 * ty, { color: GREEN, width: 2.5 }));
  b.push(text(vx0 + 40 * tx + 4, vy0 + 40 * ty - 10, '*v* = 4 m/s', { size: 14, fill: GREEN }));
  b.push(text(px + 4 * s * ux + 8, py + 4 * s * uy + 22, '*a*_{c} = 8 m/s²', { size: 14, fill: RED }));
  b.push(text(px + 6 * s * tx - 10, py + 6 * s * ty - 6, '*a*_{t} = 6 m/s²', { size: 14, anchor: 'end', fill: BLUE }));
  b.push(text(px + 8 * s * ux + 6 * s * tx - 8, py + 8 * s * uy + 6 * s * ty - 8, '*a* = 10 m/s²', { size: 14, anchor: 'end', weight: 'bold' }));
  b.push(text(430, 230, '*v* = 4 m/s, *r* = 2 m:', { size: 14 }));
  b.push(text(430, 254, '*a*_{c} = *v*²/*r* = 8 m/s²', { size: 14, fill: RED }));
  b.push(text(430, 278, '*a*_{t} = *dv*/*dt* = 6 m/s²', { size: 14, fill: BLUE }));
  b.push(text(430, 302, '*a* = √(8² + 6²) = 10 m/s²', { size: 14, weight: 'bold' }));
  write(L10, 'tangential-acceleration.svg', svg(W, H, b));
}

// Kepler's third law for the inner planets, from the NASA Planetary Fact Sheet.
{
  // [name, distance from Sun (10⁶ km), orbital period (days)]
  const planets = [['Mercury', 57.9, 88.0], ['Venus', 108.2, 224.7], ['Earth', 149.6, 365.2], ['Mars', 228.0, 687.0]];
  const W = 640;
  const H = 380;
  const b = [title(W, 'Kepler’s third law for the inner planets')];
  const g = axes({ x: 90, y: 60, w: 440, h: 230, xr: [0, 4], yr: [0, 4], xlabel: '*r*³ (AU³)', ylabel: '*T*² (yr²)', xticks: [1, 2, 3, 4], yticks: [1, 2, 3, 4] });
  b.push(...g.out);
  b.push(g.poly([[0, 0], [3.9, 3.9]], { stroke: GREY, width: 1.5, dash: '6 4' }));
  for (const [name, d, days] of planets) {
    const r3 = (d / 149.6) ** 3;
    const T2 = (days / 365.2) ** 2;
    b.push(dot(g.X(r3), g.Y(T2), { r: 5, fill: RED }));
    if (name === 'Mercury') {
      b.push(line(g.X(r3), g.Y(T2) - 6, g.X(r3) + 6, g.Y(T2) - 34, { stroke: GREY, width: 1 }));
      b.push(text(g.X(r3) + 8, g.Y(T2) - 38, name, { size: 13, fill: INK }));
    } else b.push(text(g.X(r3) + 10, g.Y(T2) + 18, name, { size: 13, fill: INK }));
  }
  b.push(text(g.X(2.3), g.Y(1.2), 'slope = 1 yr²/AU³', { size: 14, fill: GREY }));
  b.push(text(90, 330, '*T*² = (4π²/*GM*_{Sun}) *r*³: one straight line through the origin for every planet.', { size: 14 }));
  b.push(text(90, 352, 'Data: NASA Planetary Fact Sheet (distance from the Sun and orbital period).', { size: 12, fill: GREY }));
  write(L10, 'kepler-third-law.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// Practice-question figures
// ---------------------------------------------------------------------------------------------

// Net force on a 2 kg object from rest: F = 6t − t² (N) for 0 ≤ t ≤ 6 s (peak 9 N at 3 s), then 0 to 7 s.
{
  const W = 560;
  const H = 300;
  const b = [];
  const g = axes({ x: 70, y: 40, w: 420, h: 200, xr: [0, 7], yr: [0, 10], xlabel: '*t* (s)', ylabel: '*F*_{net} (N)', xticks: [1, 2, 3, 4, 5, 6, 7], yticks: [2, 4, 6, 8, 10] });
  b.push(...g.out);
  b.push(g.curve((t) => 6 * t - t * t, 0, 6));
  b.push(g.poly([[6, 0], [7, 0]]));
  b.push(text(g.X(4.3), g.Y(8.6), '*F* = 6*t* − *t*²', { size: 14, fill: BLUE }));
  write(QUESTIONS, 'force-time-graph.svg', svg(W, H, b));
}

// Velocity of a 0.5 kg object falling from rest with drag, v = 20(1 − e^(−t/2)); points P, Q, R.
{
  const W = 560;
  const H = 300;
  const b = [];
  const g = axes({ x: 70, y: 40, w: 420, h: 200, xr: [0, 10], yr: [0, 25], xlabel: '*t* (s)', ylabel: '*v* (m/s)', xticks: [2, 4, 6, 8, 10], yticks: [5, 10, 15, 20, 25] });
  b.push(...g.out);
  b.push(line(g.X(0), g.Y(20), g.X(10), g.Y(20), { stroke: GREY, width: 1.5, dash: '6 4' }));
  const f = (t) => 20 * (1 - Math.exp(-t / 2));
  b.push(g.curve(f, 0, 10));
  for (const [t, lab] of [[0, 'P'], [2, 'Q'], [8, 'R']]) {
    b.push(dot(g.X(t), g.Y(f(t)), { r: 5, fill: RED }));
    b.push(text(g.X(t) + (t ? 8 : 12), g.Y(f(t)) + (t ? 20 : -12), lab, { size: 15, weight: 'bold', fill: RED }));
  }
  write(QUESTIONS, 'drag-velocity-graph.svg', svg(W, H, b));
}

// Force vs stretch for springs A (40 N/m) and B (10 N/m).
{
  const W = 520;
  const H = 300;
  const b = [];
  const g = axes({ x: 70, y: 40, w: 380, h: 200, xr: [0, 0.5], yr: [0, 20], xlabel: 'Δ*x* (m)', ylabel: '*F* (N)', xticks: [0.1, 0.2, 0.3, 0.4, 0.5], yticks: [4, 8, 12, 16, 20] });
  b.push(...g.out);
  b.push(g.poly([[0, 0], [0.5, 20]]));
  b.push(g.poly([[0, 0], [0.5, 5]], { stroke: RED }));
  b.push(text(g.X(0.36), g.Y(16), 'A', { size: 16, weight: 'bold', fill: BLUE }));
  b.push(text(g.X(0.42), g.Y(3), 'B', { size: 16, weight: 'bold', fill: RED }));
  b.push(dot(g.X(0.5), g.Y(5), { r: 4, fill: RED }));
  b.push(text(g.X(0.5) - 6, g.Y(5) - 10, '5 N', { size: 13, anchor: 'end', fill: RED }));
  write(QUESTIONS, 'spring-graphs-ab.svg', svg(W, H, b));
}

// An incline rising to the right at 37°, with a block resting on it a fraction t of the way up.
function inclineScene(b, { x0, y0, base, t, w = 60, h = 40, label = '' }) {
  const th = 37;
  const ht = base * Math.tan(rad(th));
  b.push(`<polygon points="${x0},${y0} ${x0 + base},${y0} ${x0 + base},${r1(y0 - ht)}" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`);
  b.push(angleArc(x0, y0, 50, 0, th));
  b.push(text(x0 + 56, y0 - 8, '37°', { size: 14, fill: GREY }));
  const bx = x0 + base * t;
  const by = y0 - ht * t;
  b.push(tiltedBox(bx, by, w, h, th, label));
  const c = Math.cos(rad(th));
  const s = Math.sin(rad(th));
  return { bx, by, c, s, topX: x0 + base, topY: y0 - ht };
}

// Block A on a 37° incline tied over a pulley at the top to a hanging block B.
{
  const W = 420;
  const H = 290;
  const b = [];
  const { bx, by, c, s, topX, topY } = inclineScene(b, { x0: 40, y0: 260, base: 260, t: 0.45, label: 'A' });
  const r = 14;
  // The string leaves A's uphill face 20 px above the slope and runs parallel to it.
  const qx = bx + 30 * c - 20 * s;
  const qy = by - 30 * s - 20 * c;
  const lam = (topX - 4 - qx) / c;
  const px = qx + lam * c + r * s;
  const py = qy - lam * s + r * c;
  b.push(line(topX, topY, px, py, { stroke: INK, width: 3 }));
  b.push(line(qx, qy, px - r * s, py - r * c, { stroke: INK, width: 2 }));
  b.push(pulley(px, py, r));
  b.push(line(px + r, py, px + r, 170, { stroke: INK, width: 2 }));
  b.push(box(px + r - 22, 170, 44, 44, 'B'));
  write(QUESTIONS, 'incline-pulley.svg', svg(W, H, b));
}

// A block sliding up a rough 37° incline, for the picture-choice question below.
{
  const W = 400;
  const H = 260;
  const b = [];
  const { bx, by, c, s } = inclineScene(b, { x0: 40, y0: 230, base: 300, t: 0.4 });
  const vx = bx - 60 * s;
  const vy = by - 60 * c;
  b.push(arrow(vx - 10 * c, vy + 10 * s, vx + 60 * c, vy - 60 * s, { color: GREEN, width: 2.8 }));
  b.push(text(vx + 66 * c - 4, vy - 66 * s - 6, '*v*', { size: 15, anchor: 'end', fill: GREEN }));
  write(QUESTIONS, 'incline-up-scene.svg', svg(W, H, b));
}

// Picture choices: free-body diagrams for that block (incline rising to the right).
{
  const W = 220;
  const H = 230;
  const cx = 110;
  const cy = 112;
  const N = { angle: 127, len: 62, label: '*F*_{N}' };
  const Nvert = { angle: 90, len: 62, label: '*F*_{N}' };
  const G = { angle: -90, len: 76, label: '*F*_{g}', color: RED };
  const fDown = { angle: 217, len: 40, label: '*F*_{f}', color: GREY };
  const fUp = { angle: 37, len: 40, label: '*F*_{f}', color: GREY };
  const push = { angle: 37, len: 56, label: '*F*_{motion}', color: GREEN };
  const choices = {
    'incline-up-fbd-a': [N, G, fDown],
    'incline-up-fbd-b': [N, G, fUp],
    'incline-up-fbd-c': [N, G, fDown, push],
    'incline-up-fbd-d': [Nvert, G, fDown],
  };
  for (const [name, forces] of Object.entries(choices)) write(QUESTIONS, `${name}.svg`, svg(W, H, [fbd(cx, cy, forces, { size: 14 })]));
}

// Picture choices: a car at the top of a rounded hilltop at constant speed (vertical forces).
{
  const W = 200;
  const H = 240;
  const cx = 100;
  const cy = 125;
  const G = { angle: -90, len: 76, label: '*F*_{g}', color: RED };
  const choices = {
    'hilltop-fbd-a': [{ angle: 90, len: 76, label: '*F*_{N}' }, G],
    'hilltop-fbd-b': [{ angle: 90, len: 44, label: '*F*_{N}' }, G],
    'hilltop-fbd-c': [{ angle: 90, len: 96, label: '*F*_{N}' }, G],
    'hilltop-fbd-d': [G],
  };
  for (const [name, forces] of Object.entries(choices)) write(QUESTIONS, `${name}.svg`, svg(W, H, [fbd(cx, cy, forces, { size: 14 })]));
}

console.log('Wrote the Unit 2 dynamics figures.');
