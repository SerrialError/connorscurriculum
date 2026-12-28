// Draws the figures for AP Physics C: Mechanics Unit 3 (Work, Energy, and Power): the lesson diagrams
// in src/content/lessons/apphysc-mech/03-*/ and the practice-question figures in
// src/content/questions/apphysc-mech/images/unit-3/. Run with `node scripts/energy-figures.mjs`.
// Edit a figure here, not in its .svg, or the next run will undo the change. Every number drawn
// here matches the lesson text or question that uses it, so change both together.
import { join } from 'node:path';
import {
  BLUE, FILL, GREEN, GREY, GRID, INK, LESSONS, QUESTION_IMAGES, RED, SHADE,
  angleArc, arrow, axes, box, divider, dot, ground, heading, line, path, r1, rad, svg, text,
  title, wall, write,
} from './figure-kit.mjs';

const QUESTIONS = join(QUESTION_IMAGES, 'unit-3');
const AMBER = '#b7791f';

/**
 * An energy bar chart: one bar per entry, drawn up from a baseline at y (negative values go down).
 * `bars` is [{ label, value, color }], `scale` is pixels per unit.
 */
function barChart(x, y, bars, { scale, width = 34, gap = 16, caption = '', unit = 'J', values = true, top = 120 } = {}) {
  const out = [];
  const w = bars.length * (width + gap) + gap;
  out.push(line(x, y, x + w, y, { stroke: INK, width: 1.6 }));
  out.push(line(x, y - top, x, y + 4, { stroke: INK, width: 1.6 }));
  bars.forEach((bar, i) => {
    const bx = x + gap + i * (width + gap);
    const h = bar.value * scale;
    if (h) {
      const yTop = h > 0 ? y - h : y;
      out.push(`<rect x="${r1(bx)}" y="${r1(yTop)}" width="${width}" height="${r1(Math.abs(h))}" fill="${bar.color}" fill-opacity="0.85"/>`);
    }
    out.push(text(bx + width / 2, y + 18, bar.label, { size: 14, anchor: 'middle' }));
    if (values) out.push(text(bx + width / 2, (h >= 0 ? y - h : y - h + 14) - 6, `${bar.value}${unit ? ` ${unit}` : ''}`, { size: 12, anchor: 'middle', fill: GREY }));
  });
  if (caption) out.push(text(x + w / 2, y + 40, caption, { size: 13, anchor: 'middle', fill: GREY }));
  return out.join('');
}

/** A ball (filled circle with an outline). */
const ball = (x, y, r = 11, fill = FILL) =>
  `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="2"/>`;

/** A dimension line with end ticks and a centered label, for distances along a horizontal or vertical. */
function dimension(x1, y1, x2, y2, label, { color = GREY, size = 13, side = 1 } = {}) {
  const out = [arrow(x1, y1, x2, y2, { color, width: 1.5, both: true })];
  const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  if (vertical) out.push(text(mx + 8 * side, my + 5, label, { size, anchor: side > 0 ? 'start' : 'end', fill: color }));
  else out.push(text(mx, my - 8 * side + (side < 0 ? 12 : 0), label, { size, anchor: 'middle', fill: color }));
  return out.join('');
}

// ---------------------------------------------------------------------------------------------
// 3.1 Translational kinetic energy
// ---------------------------------------------------------------------------------------------

const L1 = join(LESSONS, '03-translational-kinetic-energy');

// K = ½(2 kg)v² = v²: 9 J at 3 m/s, 36 J at 6 m/s.
{
  const W = 560;
  const H = 330;
  const b = [title(W, 'Kinetic energy of a 2 kg object')];
  const g = axes({ x: 80, y: 60, w: 380, h: 210, xr: [0, 7], yr: [0, 45], xlabel: '*v* (m/s)', ylabel: '*K* (J)', xticks: [1, 2, 3, 4, 5, 6, 7], yticks: [9, 18, 27, 36, 45] });
  b.push(...g.out);
  b.push(g.curve((v) => v * v, 0, 6.7));
  for (const [v, k] of [[3, 9], [6, 36]]) {
    b.push(line(g.X(v), g.Y(0), g.X(v), g.Y(k), { stroke: GREY, width: 1.2, dash: '4 3' }));
    b.push(line(g.X(0), g.Y(k), g.X(v), g.Y(k), { stroke: GREY, width: 1.2, dash: '4 3' }));
    b.push(dot(g.X(v), g.Y(k), { r: 5, fill: RED }));
  }
  b.push(text(g.X(3) + 12, g.Y(9) + 20, '3 m/s → 9 J', { size: 14, fill: RED }));
  b.push(text(g.X(6) - 12, g.Y(36) - 4, '6 m/s → 36 J', { size: 14, anchor: 'end', fill: RED }));
  b.push(text(g.X(5.1), g.Y(15), '*K* = ½*mv*^{2}', { size: 15, fill: BLUE }));
  b.push(text(W / 2, 318, 'Twice the speed, four times the kinetic energy.', { size: 14, anchor: 'middle', fill: GREY }));
  write(L1, 'ke-vs-speed.svg', svg(W, H, b));
}

// Three 2 kg balls at 5 m/s in different directions; the first split into 3 and 4 m/s components.
{
  const W = 700;
  const H = 300;
  const b = [title(W, 'Same mass, same speed, same kinetic energy')];
  const s = 22; // px per m/s
  // Ball 1: (3, 4) m/s.
  const x1 = 90;
  const y1 = 220;
  b.push(arrow(x1, y1, x1 + 3 * s, y1, { color: GREY, width: 2, dash: '5 4' }));
  b.push(arrow(x1 + 3 * s, y1, x1 + 3 * s, y1 - 4 * s, { color: GREY, width: 2, dash: '5 4' }));
  b.push(arrow(x1, y1, x1 + 3 * s, y1 - 4 * s, { color: BLUE, width: 3 }));
  b.push(ball(x1, y1));
  b.push(text(x1 + 1.5 * s, y1 + 20, '3 m/s', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(x1 + 3 * s + 8, y1 - 2 * s + 4, '4 m/s', { size: 13, fill: GREY }));
  b.push(text(x1 + 0.5 * s, y1 - 3 * s, '5 m/s', { size: 14, anchor: 'end', fill: BLUE }));
  b.push(text(x1 + 40, 278, '*K* = ½(2)(3^{2} + 4^{2}) = 25 J', { size: 14, anchor: 'middle' }));
  // Ball 2: 5 m/s left.
  b.push(divider(260, 50, 285));
  const x2 = 450;
  const y2 = 160;
  b.push(arrow(x2, y2, x2 - 5 * s, y2, { color: BLUE, width: 3 }));
  b.push(ball(x2, y2));
  b.push(text(x2 - 2.5 * s, y2 - 12, '5 m/s', { size: 14, anchor: 'middle', fill: BLUE }));
  b.push(text(x2 - 50, 278, '*K* = ½(2)(5^{2}) = 25 J', { size: 14, anchor: 'middle' }));
  // Ball 3: 5 m/s down.
  b.push(divider(510, 50, 285));
  const x3 = 600;
  const y3 = 80;
  b.push(arrow(x3, y3, x3, y3 + 5 * s, { color: BLUE, width: 3 }));
  b.push(ball(x3, y3));
  b.push(text(x3 + 12, y3 + 2.5 * s + 5, '5 m/s', { size: 14, fill: BLUE }));
  b.push(text(x3, 278, '*K* = 25 J', { size: 14, anchor: 'middle' }));
  write(L1, 'ke-components.svg', svg(W, H, b));
}

// x(t) = t³ − 6t² + 9t for a 0.50 kg cart: v(t) and K(t) = 0.25 v².
{
  const W = 560;
  const H = 520;
  const b = [title(W, 'A 0.50 kg cart with x(t) = t³ − 6t² + 9t')];
  const v = (t) => 3 * t * t - 12 * t + 9;
  const gv = axes({ x: 90, y: 60, w: 380, h: 170, xr: [0, 4], yr: [-4, 10], xlabel: '*t* (s)', ylabel: '*v* (m/s)', xticks: [1, 2, 3, 4], yticks: [-3, 3, 6, 9] });
  b.push(...gv.out);
  b.push(gv.curve(v));
  b.push(dot(gv.X(2), gv.Y(-3), { r: 4.5, fill: RED }));
  b.push(text(gv.X(2), gv.Y(-3) + 20, '−3 m/s at *t* = 2 s', { size: 13, anchor: 'middle', fill: RED }));
  b.push(text(gv.X(0.55), gv.Y(8.6), '*v* = 3*t*^{2} − 12*t* + 9', { size: 14, fill: BLUE }));
  const gk = axes({ x: 90, y: 300, w: 380, h: 170, xr: [0, 4], yr: [0, 22], xlabel: '*t* (s)', ylabel: '*K* (J)', xticks: [1, 2, 3, 4], yticks: [5, 10, 15, 20] });
  b.push(...gk.out);
  b.push(gk.curve((t) => 0.25 * v(t) ** 2));
  b.push(dot(gk.X(2), gk.Y(2.25), { r: 4.5, fill: RED }));
  b.push(text(gk.X(2), gk.Y(2.25) - 12, '2.25 J', { size: 13, anchor: 'middle', fill: RED }));
  b.push(text(gk.X(0.15), gk.Y(20.25) - 8, '20.25 J', { size: 13, fill: BLUE }));
  b.push(text(gk.X(2.55), gk.Y(14), '*K* = ½*mv*^{2} ≥ 0', { size: 14, fill: BLUE }));
  for (const t of [1, 3]) {
    b.push(line(gv.X(t), gv.Y(0), gk.X(t), gk.Y(0), { stroke: GREY, width: 1, dash: '3 4' }));
  }
  b.push(text(W / 2, 510, 'At *t* = 1 s and 3 s the cart is at rest, so *K* = 0.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L1, 'ke-from-position.svg', svg(W, H, b));
}

// Projectile: 0.50 kg at 20 m/s, 53°: vx = 12, vy0 = 16, g = 10. K(t) = 0.25(144 + (16 − 10t)²).
{
  const W = 760;
  const H = 340;
  const b = [title(W, 'Kinetic energy of a 0.50 kg ball launched at 20 m/s, 53°')];
  // Left: path. x = 12t, y = 16t − 5t²; range 38.4 m, max height 12.8 m.
  const sx = 7;
  const sy = 10;
  const ox = 55;
  const oy = 270;
  b.push(ground(30, 355, oy));
  const pts = [];
  for (let i = 0; i <= 64; i++) {
    const t = (3.2 * i) / 64;
    pts.push(`${r1(ox + sx * 12 * t)},${r1(oy - sy * (16 * t - 5 * t * t))}`);
  }
  b.push(path(`M${pts.join(' L')}`, { stroke: GREY, width: 1.6, dash: '5 4' }));
  const spots = [
    [0, 100, 'launch'],
    [1.6, 36, 'top'],
    [3.2, 100, 'landing'],
  ];
  for (const [t, k, name] of spots) {
    const px = ox + sx * 12 * t;
    const py = oy - sy * (16 * t - 5 * t * t);
    b.push(ball(px, py, 7));
    const bh = k * 0.9;
    const bx = name === 'top' ? px - 11 : name === 'launch' ? px - 34 : px + 12;
    const by = name === 'top' ? py - 16 : py - 4;
    b.push(`<rect x="${r1(bx)}" y="${r1(by - bh)}" width="22" height="${r1(bh)}" fill="${BLUE}" fill-opacity="0.85"/>`);
    b.push(text(bx + 11, by - bh - 6, `${k} J`, { size: 13, anchor: 'middle', fill: BLUE }));
  }
  b.push(text(195, oy + 26, 'Bars: kinetic energy at each point', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(divider(375, 50, 320));
  const g = axes({ x: 440, y: 70, w: 270, h: 200, xr: [0, 3.2], yr: [0, 110], xlabel: '*t* (s)', ylabel: '*K* (J)', xticks: [0.8, 1.6, 2.4, 3.2], yticks: [20, 36, 60, 80, 100] });
  b.push(...g.out);
  b.push(g.curve((t) => 0.25 * (144 + (16 - 10 * t) ** 2)));
  b.push(line(g.X(0), g.Y(36), g.X(3.2), g.Y(36), { stroke: RED, width: 1.4, dash: '6 4' }));
  b.push(text(g.X(1.6), g.Y(36) + 18, 'minimum ½*mv*_{x}^{2} = 36 J', { size: 13, anchor: 'middle', fill: RED }));
  write(L1, 'projectile-ke.svg', svg(W, H, b));
}

// Sketches of K for an object dropped from rest: against t, d, and v.
{
  const W = 720;
  const H = 260;
  const b = [];
  const panels = [
    ['*t*', (u) => u * u, '*K* = ½*mg*^{2}*t*^{2}'],
    ['*d*', (u) => u, '*K* = *mgd*'],
    ['*v*', (u) => u * u, '*K* = ½*mv*^{2}'],
  ];
  panels.forEach(([xl, f, eq], i) => {
    const x0 = 50 + i * 240;
    const g = axes({ x: x0, y: 50, w: 160, h: 140, xr: [0, 1], yr: [0, 1.1], xlabel: xl, ylabel: '*K*', grid: false, tickLabels: false });
    b.push(...g.out);
    b.push(g.curve(f));
    b.push(text(x0 + 80, 232, eq, { size: 14, anchor: 'middle', fill: BLUE }));
    if (i) b.push(divider(x0 - 40, 30, 245));
  });
  write(L1, 'ke-sketches.svg', svg(W, H, b));
}

// Frames: passenger 60 kg walking 1.5 m/s on a train moving 20 m/s.
{
  const W = 720;
  const H = 300;
  const b = [title(W, 'One passenger, two frames')];
  b.push(ground(20, 700, 200));
  // Train car.
  b.push(`<rect x="150" y="90" width="380" height="90" rx="8" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`);
  for (const wx of [200, 480]) b.push(`<circle cx="${wx}" cy="190" r="10" fill="#fff" stroke="${INK}" stroke-width="2"/>`);
  // Passenger: stick figure.
  const px = 240;
  b.push(`<circle cx="${px}" cy="112" r="8" fill="#fff" stroke="${INK}" stroke-width="2"/>`);
  b.push(line(px, 120, px, 150, { stroke: INK, width: 2 }));
  b.push(line(px, 150, px - 9, 176, { stroke: INK, width: 2 }));
  b.push(line(px, 150, px + 11, 174, { stroke: INK, width: 2 }));
  b.push(line(px, 130, px + 12, 142, { stroke: INK, width: 2 }));
  b.push(line(px, 130, px - 12, 142, { stroke: INK, width: 2 }));
  b.push(arrow(px + 18, 120, px + 70, 120, { color: GREEN, width: 2.6 }));
  b.push(text(px + 18, 106, '1.5 m/s relative to the train', { size: 13, fill: GREEN }));
  b.push(arrow(540, 135, 640, 135, { color: BLUE, width: 3 }));
  b.push(text(590, 117, 'train: 20 m/s', { size: 13, anchor: 'middle', fill: BLUE }));
  b.push(text(190, 238, 'Train frame', { size: 15, anchor: 'middle', weight: 'bold' }));
  b.push(text(190, 260, '*v* = 1.5 m/s', { size: 14, anchor: 'middle' }));
  b.push(text(190, 282, '*K* = ½(60)(1.5)^{2} = 67.5 J', { size: 14, anchor: 'middle' }));
  b.push(text(530, 238, 'Ground frame', { size: 15, anchor: 'middle', weight: 'bold' }));
  b.push(text(530, 260, '*v* = 21.5 m/s', { size: 14, anchor: 'middle' }));
  b.push(text(530, 282, '*K* = ½(60)(21.5)^{2} ≈ 13,900 J', { size: 14, anchor: 'middle' }));
  write(L1, 'frames-ke.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 3.2 Work
// ---------------------------------------------------------------------------------------------

const L2 = join(LESSONS, '03-work');

// Sign of work: force along, perpendicular to, and against the displacement.
{
  const W = 660;
  const H = 250;
  const b = [];
  const cases = [
    ['*θ* = 0', '*W* = *Fd* > 0', 0],
    ['*θ* = 90°', '*W* = 0', 90],
    ['*θ* = 180°', '*W* = −*Fd* < 0', 180],
  ];
  cases.forEach(([head, w, ang], i) => {
    const cx = 110 + i * 220;
    if (i) b.push(divider(cx - 110, 20, 235));
    b.push(heading(cx, 32, head, { size: 17 }));
    b.push(ground(cx - 98, cx + 98, 160));
    b.push(box(cx - 80, 114, 50, 46));
    b.push(`<rect x="${cx + 30}" y="114" width="50" height="46" fill="none" stroke="${GREY}" stroke-width="1.5" stroke-dasharray="4 3"/>`);
    b.push(dimension(cx - 55, 186, cx + 55, 186, '*d*', { color: GREEN, side: -1, size: 15 }));
    const fy = 137;
    const L = 54;
    const [x0, y0, x1, y1] = ang === 0 ? [cx - 30, fy, cx - 30 + L, fy] : ang === 90 ? [cx - 55, 114, cx - 55, 114 - L] : [cx - 30 + L, fy, cx - 30, fy];
    b.push(arrow(x0, y0, x1, y1, { color: RED, width: 3.2 }));
    b.push(ang === 90 ? text(x1 + 10, y1 + 14, '*F*', { size: 17, fill: RED }) : text((x0 + x1) / 2, fy - 12, '*F*', { size: 17, anchor: 'middle', fill: RED }));
    b.push(text(cx, 228, w, { size: 17, anchor: 'middle', weight: 'bold' }));
  });
  write(L2, 'work-sign.svg', svg(W, H, b));
}

// Sled: 40 N at 37°, 5.0 m: components 32 N and 24 N, W = 160 J.
{
  const W = 640;
  const H = 300;
  const b = [title(W, 'Only the component along the motion does work')];
  b.push(ground(30, 610, 200));
  // Sled.
  b.push(path('M120,180 L250,180 L262,192 L262,200 L110,200 Z', { stroke: INK, width: 2, fill: FILL }));
  b.push(box(140, 140, 90, 40));
  const ax = 262;
  const ay = 185;
  const L = 150;
  const c = 0.8;
  const s = 0.6;
  b.push(line(ax, ay, ax + L * c, ay - L * s, { stroke: INK, width: 1.5 }));
  b.push(arrow(ax, ay, ax + L * c, ay - L * s, { color: RED, width: 3 }));
  b.push(text(ax + L * c + 6, ay - L * s - 6, '*T* = 40 N', { size: 15, fill: RED }));
  b.push(arrow(ax, ay, ax + L * c, ay, { color: BLUE, width: 2.5, dash: '6 4' }));
  b.push(text(ax + (L * c) / 2, ay + 38, '32 N (does work)', { size: 13, anchor: 'middle', fill: BLUE }));
  b.push(arrow(ax + L * c, ay, ax + L * c, ay - L * s + 15, { color: GREY, width: 2.5, dash: '6 4' }));
  b.push(text(ax + L * c + 8, ay - (L * s) / 2 + 5, '24 N (does none)', { size: 13, fill: GREY }));
  b.push(angleArc(ax, ay, 40, 0, 37));
  b.push(text(ax + 46, ay - 10, '37°', { size: 13, fill: GREY }));
  b.push(dimension(110, 250, 490, 250, '*d* = 5.0 m to the right', { color: GREEN, side: -1 }));
  b.push(text(W / 2, 290, '*W* = *Td* cos 37° = (40)(5.0)(0.8) = 160 J', { size: 15, anchor: 'middle', weight: 'bold' }));
  write(L2, 'dot-product.svg', svg(W, H, b));
}

// Riemann sum for F = 3x² from 0 to 2: W = 8 J.
{
  const W = 560;
  const H = 340;
  const b = [title(W, 'Work as a sum of F Δx: F(x) = 3x²')];
  const g = axes({ x: 80, y: 60, w: 380, h: 210, xr: [0, 2.4], yr: [0, 13], xlabel: '*x* (m)', ylabel: '*F* (N)', xticks: [0.5, 1, 1.5, 2], yticks: [3, 6, 9, 12] });
  b.push(...g.out);
  const n = 8;
  const dx = 2 / n;
  for (let i = 0; i < n; i++) {
    const xm = (i + 0.5) * dx;
    const f = 3 * xm * xm;
    b.push(`<rect x="${r1(g.X(i * dx))}" y="${r1(g.Y(f))}" width="${r1(g.X(dx) - g.X(0))}" height="${r1(g.Y(0) - g.Y(f))}" fill="${BLUE}" fill-opacity="0.18" stroke="${BLUE}" stroke-width="1"/>`);
  }
  b.push(g.curve((x) => 3 * x * x, 0, 2.08));
  const i = 6;
  b.push(dimension(g.X(i * dx), g.Y(0) + 26, g.X((i + 1) * dx), g.Y(0) + 26, 'Δ*x*', { color: GREY, side: -1 }));
  b.push(text(g.X(0.15), g.Y(10.5), 'each strip: Δ*W* ≈ *F*Δ*x*', { size: 14, fill: GREY }));
  b.push(text(g.X(0.15), g.Y(8.8), '*W* = ∫_{0}^{2} 3*x*^{2} *dx* = 8 J', { size: 15, fill: BLUE }));
  write(L2, 'work-riemann.svg', svg(W, H, b));
}

// F = 6 − 2x from 0 to 5 m: +9 J and −4 J.
{
  const W = 560;
  const H = 330;
  const b = [title(W, 'Signed area: F(x) = 6 − 2x')];
  const g = axes({ x: 80, y: 60, w: 380, h: 220, xr: [0, 5.5], yr: [-5, 7], xlabel: '*x* (m)', ylabel: '*F* (N)', xticks: [1, 2, 3, 4, 5], yticks: [-4, -2, 2, 4, 6], labelsAbove: [4, 5] });
  b.push(...g.out);
  const f = (x) => 6 - 2 * x;
  b.push(g.area(f, 0, 3, BLUE));
  b.push(g.area(f, 3, 5, RED));
  b.push(g.curve(f, 0, 5));
  b.push(text(g.X(1), g.Y(1.6), '+9 J', { size: 16, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  b.push(text(g.X(4.3), g.Y(-1.6), '−4 J', { size: 16, anchor: 'middle', fill: RED, weight: 'bold' }));
  b.push(text(g.X(2.2), g.Y(5.4), '*W* = 9 − 4 = 5 J', { size: 15, fill: INK }));
  write(L2, 'work-area.svg', svg(W, H, b));
}

// Spring: F = 200x; 1 J from 0 to 0.10 m, 8 J from 0.10 to 0.30 m.
{
  const W = 560;
  const H = 340;
  const b = [title(W, 'Stretching a spring: F = kx with k = 200 N/m')];
  const g = axes({ x: 80, y: 60, w: 380, h: 210, xr: [0, 0.35], yr: [0, 70], xlabel: '*x* (m)', ylabel: '*F* (N)', xticks: [0.1, 0.2, 0.3], yticks: [20, 40, 60] });
  b.push(...g.out);
  const f = (x) => 200 * x;
  b.push(g.area(f, 0, 0.1, GREY));
  b.push(g.area(f, 0.1, 0.3, BLUE));
  b.push(g.curve(f, 0, 0.33));
  b.push(text(g.X(0.072), g.Y(4), '1 J', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(g.X(0.22), g.Y(18), '8 J', { size: 17, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  b.push(text(g.X(0.02), g.Y(62), '*W* = ½*k*(*x*_{2}^{2} − *x*_{1}^{2})', { size: 14 }));
  b.push(text(g.X(0.02), g.Y(52), '= ½(200)(0.30^{2} − 0.10^{2}) = 8 J', { size: 14 }));
  write(L2, 'spring-work.svg', svg(W, H, b));
}

// Gravity's pull GMm/r² from R to 2R: area mgR/2, vs the rectangle mgR.
{
  const W = 580;
  const H = 340;
  const b = [title(W, 'Lifting from r = R to r = 2R')];
  const g = axes({ x: 80, y: 60, w: 400, h: 210, xr: [0, 3.2], yr: [0, 1.25], xlabel: '*r*', ylabel: '|*F*_{g}|', xticks: [1, 2, 3], yticks: [], tickLabels: false });
  b.push(...g.out);
  for (const [t, l] of [[1, '*R*'], [2, '2*R*'], [3, '3*R*']]) {
    b.push(line(g.X(t), g.Y(0) - 4, g.X(t), g.Y(0) + 4, { stroke: INK, width: 1.2 }));
    b.push(text(g.X(t), g.Y(0) + 20, l, { size: 13, anchor: 'middle', fill: GREY }));
  }
  b.push(text(g.X(0) - 8, g.Y(1) + 5, '*mg*', { size: 13, anchor: 'end', fill: GREY }));
  const f = (r) => 1 / (r * r);
  b.push(g.area(f, 1, 2, BLUE));
  b.push(line(g.X(1), g.Y(1), g.X(2), g.Y(1), { stroke: RED, width: 1.6, dash: '6 4' }));
  b.push(line(g.X(2), g.Y(1), g.X(2), g.Y(0), { stroke: RED, width: 1.6, dash: '6 4' }));
  b.push(g.curve(f, 1, 3.1));
  b.push(text(g.X(2.08), g.Y(1.06), 'constant *mg* would give *mgR*', { size: 13, fill: RED }));
  b.push(text(g.X(1.4), g.Y(0.22), '*GMm*/2*R*', { size: 14, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  b.push(text(g.X(1.4), g.Y(0.1), '= ½*mgR*', { size: 14, anchor: 'middle', fill: BLUE }));
  b.push(text(g.X(2.4), g.Y(0.55), '|*F*_{g}| = *GMm*/*r*^{2}', { size: 14, fill: BLUE }));
  write(L2, 'gravity-work.svg', svg(W, H, b));
}

// Path dependence: stairs vs ramp (gravity), straight vs dogleg (friction).
{
  const W = 760;
  const H = 330;
  const b = [];
  b.push(heading(185, 30, 'Conservative: gravity'));
  b.push(heading(570, 30, 'Nonconservative: friction'));
  b.push(divider(380, 20, 315));
  // Left: stairs and ramp from (40, 230) up 1.5 m (90 px) to a landing.
  const base = 230;
  b.push(ground(30, 350, base));
  const top = base - 90;
  // Stairs on the left side.
  let sx = 60;
  const steps = 5;
  const stepW = 18;
  const stepH = 90 / steps;
  const st = [`M${sx},${base}`];
  for (let i = 0; i < steps; i++) {
    st.push(`L${sx},${base - stepH * (i + 1)}`);
    sx += stepW;
    st.push(`L${sx},${base - stepH * (i + 1)}`);
  }
  b.push(path(st.join(' ') + ` L${sx + 60},${top} L${sx + 60},${base} Z`, { stroke: INK, width: 2, fill: FILL }));
  // Ramp on the right side.
  b.push(path(`M${sx + 60},${top} L${sx + 60 + 150},${base}`, { stroke: INK, width: 2 }));
  b.push(path(`M${sx + 60},${top} L${sx + 210},${base} L${sx + 60},${base} Z`, { stroke: 'none', width: 0, fill: FILL }));
  b.push(box(sx + 12, top - 32, 32, 32, '', {}));
  b.push(text(sx + 28, top - 40, '10 kg', { size: 13, anchor: 'middle' }));
  b.push(dimension(sx + 74, top, sx + 74, base, '1.5 m', { side: 1 }));
  b.push(text(90, 262, 'stairs', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(sx + 150, 262, 'ramp', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(185, 296, '*W*_{g} = −*mg*Δ*y* = −150 J on either path', { size: 14, anchor: 'middle', weight: 'bold' }));
  // Right: floor seen from above, A to B straight 5 m, or 4 m then 3 m.
  const s = 40;
  const Ax = 450;
  const Ay = 240;
  const Bx = Ax + 4 * s;
  const By = Ay - 3 * s;
  b.push(`<rect x="420" y="70" width="300" height="200" fill="#f6f8f7" stroke="${GRID}"/>`);
  b.push(text(430, 88, 'floor, seen from above', { size: 12, fill: GREY }));
  b.push(arrow(Ax, Ay, Bx, By, { color: BLUE, width: 2.6 }));
  b.push(arrow(Ax, Ay, Bx, Ay, { color: RED, width: 2.2, dash: '6 4' }));
  b.push(arrow(Bx, Ay, Bx, By, { color: RED, width: 2.2, dash: '6 4' }));
  b.push(dot(Ax, Ay, { r: 5 }));
  b.push(dot(Bx, By, { r: 5 }));
  b.push(text(Ax - 10, Ay + 5, 'A', { size: 15, anchor: 'end', weight: 'bold' }));
  b.push(text(Bx + 10, By, 'B', { size: 15, weight: 'bold' }));
  b.push(text(Ax + 2 * s - 14, Ay - 1.5 * s - 10, '5 m', { size: 13, anchor: 'end', fill: BLUE }));
  b.push(text(Ax + 2 * s, Ay + 18, '4 m', { size: 13, anchor: 'middle', fill: RED }));
  b.push(text(Bx + 10, Ay - 1.5 * s + 5, '3 m', { size: 13, fill: RED }));
  b.push(text(570, 290, '2 kg box, *μ*_{k} = 0.25:', { size: 13, anchor: 'middle', fill: GREY }));
  b.push(text(570, 310, 'straight: −25 J;   dogleg: −35 J', { size: 14, anchor: 'middle', weight: 'bold' }));
  write(L2, 'path-dependence.svg', svg(W, H, b));
}

// Derivation chain for the work–energy theorem.
{
  const W = 760;
  const H = 150;
  const b = [];
  const steps = [
    ['Newton’s second law', '*F*_{net} = *m* *dv*/*dt*'],
    ['Chain rule', '= *m* (*dv*/*dx*)(*dx*/*dt*) = *mv* *dv*/*dx*'],
    ['Integrate over *x*', '∫*F*_{net} *dx* = ∫*mv* *dv*'],
    ['Work–energy theorem', '*W*_{net} = ½*mv*_{2}^{2} − ½*mv*_{1}^{2}'],
  ];
  const bw = 170;
  steps.forEach(([head, eq], i) => {
    const x = 15 + i * (bw + 20);
    b.push(`<rect x="${x}" y="30" width="${bw}" height="90" rx="8" fill="${i === 3 ? '#e3eef3' : FILL}" stroke="${i === 3 ? BLUE : INK}" stroke-width="1.6"/>`);
    b.push(text(x + bw / 2, 58, head, { size: 13, anchor: 'middle', weight: 'bold' }));
    const parts = eq.split(' = ');
    if (eq.length > 26 && parts.length > 1) {
      b.push(text(x + bw / 2, 84, parts.slice(0, -1).join(' = '), { size: 13, anchor: 'middle' }));
      b.push(text(x + bw / 2, 104, `= ${parts[parts.length - 1]}`, { size: 13, anchor: 'middle' }));
    } else b.push(text(x + bw / 2, 92, eq, { size: 13, anchor: 'middle' }));
    if (i < 3) b.push(arrow(x + bw + 2, 75, x + bw + 18, 75, { color: GREY, width: 2 }));
  });
  write(L2, 'work-energy-derivation.svg', svg(W, H, b));
}

// F(x) = 8 − 2x on a 2.0 kg block from rest; K(x) = 8x − x².
{
  const W = 560;
  const H = 520;
  const b = [title(W, 'A 2.0 kg block pushed by F(x) = 8 − 2x from rest')];
  const gf = axes({ x: 90, y: 60, w: 380, h: 170, xr: [0, 7], yr: [-7, 9], xlabel: '*x* (m)', ylabel: '*F* (N)', xticks: [1, 2, 3, 4, 5, 6, 7], yticks: [-6, -3, 3, 6], labelsAbove: [5, 6, 7] });
  b.push(...gf.out);
  b.push(gf.area((x) => 8 - 2 * x, 0, 4, BLUE));
  b.push(gf.area((x) => 8 - 2 * x, 4, 7, RED));
  b.push(gf.curve((x) => 8 - 2 * x, 0, 7));
  b.push(text(gf.X(1.4), gf.Y(2), '16 J', { size: 14, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  b.push(text(gf.X(5.2), gf.Y(8), '*F* = 8 − 2*x*', { size: 14, fill: BLUE }));
  const gk = axes({ x: 90, y: 300, w: 380, h: 170, xr: [0, 7], yr: [0, 18], xlabel: '*x* (m)', ylabel: '*K* (J)', xticks: [1, 2, 3, 4, 5, 6, 7], yticks: [4, 8, 12, 16] });
  b.push(...gk.out);
  b.push(gk.curve((x) => 8 * x - x * x, 0, 7));
  b.push(dot(gk.X(4), gk.Y(16), { r: 5, fill: RED }));
  b.push(text(gk.X(4) + 10, gk.Y(16) - 10, 'max 16 J at *x* = 4 m (*v* = 4.0 m/s)', { size: 13, fill: RED }));
  b.push(text(gk.X(0.3), gk.Y(15.4), '*K* = 8*x* − *x*^{2}', { size: 14, fill: BLUE }));
  b.push(line(gf.X(4), gf.Y(0), gk.X(4), gk.Y(16), { stroke: GREY, width: 1, dash: '3 4' }));
  b.push(text(W / 2, 510, 'The slope of *K*(*x*) is *F*_{net}: zero where *K* peaks.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L2, 'work-energy-variable.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 3.3 Potential energy
// ---------------------------------------------------------------------------------------------

const L3 = join(LESSONS, '03-potential-energy');

// Spring with k = 100 N/m: F = −100x and U = 50x².
{
  const W = 560;
  const H = 520;
  const b = [title(W, 'A spring with k = 100 N/m')];
  const gf = axes({ x: 90, y: 60, w: 380, h: 170, xr: [-0.25, 0.25], yr: [-28, 28], xlabel: '*x* (m)', ylabel: '*F* (N)', xticks: [-0.2, -0.1, 0.1, 0.2], yticks: [-20, -10, 10, 20] });
  b.push(...gf.out);
  b.push(gf.curve((x) => -100 * x, -0.25, 0.25));
  b.push(text(gf.X(-0.21), gf.Y(-14), '*F* = −*kx*', { size: 14, fill: BLUE }));
  b.push(dot(gf.X(0.2), gf.Y(-20), { r: 4.5, fill: RED }));
  b.push(text(gf.X(0.19), gf.Y(-20) + 20, '−20 N', { size: 13, anchor: 'end', fill: RED }));
  const gu = axes({ x: 90, y: 300, w: 380, h: 170, xr: [-0.25, 0.25], yr: [0, 3.2], xlabel: '*x* (m)', ylabel: '*U* (J)', xticks: [-0.2, -0.1, 0.1, 0.2], yticks: [1, 2, 3] });
  b.push(...gu.out);
  b.push(gu.curve((x) => 50 * x * x, -0.25, 0.25));
  // Tangent at x = 0.2: slope 20 J/m.
  b.push(line(gu.X(0.14), gu.Y(2 - 20 * 0.06), gu.X(0.25), gu.Y(2 + 20 * 0.05), { stroke: RED, width: 1.6, dash: '6 4' }));
  b.push(dot(gu.X(0.2), gu.Y(2), { r: 4.5, fill: RED }));
  b.push(text(gu.X(0.13), gu.Y(2.6), 'slope +20 J/m', { size: 13, anchor: 'end', fill: RED }));
  b.push(text(gu.X(-0.22), gu.Y(2.7), '*U* = ½*kx*^{2}', { size: 14, fill: BLUE }));
  b.push(text(W / 2, 510, '*F* = −*dU*/*dx*: positive slope, negative force (toward *x* = 0).', { size: 13, anchor: 'middle', fill: GREY }));
  write(L3, 'spring-potential.svg', svg(W, H, b));
}

// Choice of zero: 2 kg ball on a shelf 2 m above a table 1 m above the floor.
{
  const W = 720;
  const H = 330;
  const b = [title(W, 'Where U = 0 goes is a choice; ΔU is not')];
  const floor = 280;
  const px = 60; // px per meter
  b.push(ground(30, 300, floor));
  // Table at 1 m.
  const tableY = floor - px;
  b.push(`<rect x="120" y="${tableY}" width="120" height="8" fill="${SHADE}" stroke="${INK}" stroke-width="1.5"/>`);
  b.push(line(130, tableY + 8, 130, floor, { stroke: INK, width: 2 }));
  b.push(line(230, tableY + 8, 230, floor, { stroke: INK, width: 2 }));
  // Shelf at 3 m on a wall.
  const shelfY = floor - 3 * px;
  b.push(wall(60, shelfY - 30, floor));
  b.push(`<rect x="60" y="${shelfY}" width="80" height="6" fill="${SHADE}" stroke="${INK}" stroke-width="1.5"/>`);
  b.push(ball(100, shelfY - 11));
  b.push(text(100, shelfY - 28, '2 kg', { size: 13, anchor: 'middle' }));
  b.push(arrow(150, shelfY + 10, 175, tableY - 14, { color: GREEN, width: 2, dash: '5 4' }));
  b.push(dimension(270, shelfY, 270, tableY, '2 m', { side: 1 }));
  b.push(dimension(270, tableY, 270, floor, '1 m', { side: 1 }));
  // Table of values.
  const cols = [
    ['Zero at floor', '60 J', '20 J'],
    ['Zero at table', '40 J', '0 J'],
    ['Zero at shelf', '0 J', '−40 J'],
  ];
  const tx = 340;
  b.push(text(tx, 110, '*U* on shelf', { size: 13, fill: GREY }));
  b.push(text(tx, 150, '*U* on table', { size: 13, fill: GREY }));
  b.push(text(tx, 190, 'Δ*U*', { size: 13, fill: GREY }));
  cols.forEach(([h, a, c], i) => {
    const x = 470 + i * 95;
    b.push(text(x, 76, h, { size: 13, anchor: 'middle', weight: 'bold' }));
    b.push(text(x, 110, a, { size: 14, anchor: 'middle' }));
    b.push(text(x, 150, c, { size: 14, anchor: 'middle' }));
    b.push(text(x, 190, '−40 J', { size: 14, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  });
  b.push(line(tx, 165, 705, 165, { stroke: GRID, width: 1.5 }));
  write(L3, 'choice-of-zero.svg', svg(W, H, b));
}

// U_G = −GMm/r with the tangent line (mgΔy) at r = R.
{
  const W = 580;
  const H = 340;
  const b = [title(W, 'Gravitational potential energy, U = 0 at infinity')];
  const g = axes({ x: 80, y: 60, w: 410, h: 230, xr: [0, 5], yr: [-1.15, 0.25], xlabel: '*r*', ylabel: '*U*', xticks: [], yticks: [], tickLabels: false });
  b.push(...g.out);
  for (const [t, l] of [[1, '*R*'], [2, '2*R*'], [3, '3*R*'], [4, '4*R*']]) {
    b.push(line(g.X(t), g.Y(0) - 4, g.X(t), g.Y(0) + 4, { stroke: INK, width: 1.2 }));
    b.push(text(g.X(t), g.Y(0) - 10, l, { size: 13, anchor: 'middle', fill: GREY }));
  }
  b.push(line(g.X(0) - 4, g.Y(-1), g.X(0) + 4, g.Y(-1), { stroke: INK, width: 1.2 }));
  b.push(text(g.X(0) - 8, g.Y(-1) + 5, '−*GMm*/*R*', { size: 13, anchor: 'end', fill: GREY }));
  b.push(`<rect x="${r1(g.X(0))}" y="${r1(g.Y(0.25))}" width="${r1(g.X(1) - g.X(0))}" height="${r1(g.Y(-1.15) - g.Y(0.25))}" fill="${SHADE}" fill-opacity="0.35"/>`);
  b.push(text(g.X(0.5), g.Y(-0.5), 'inside', { size: 12, anchor: 'middle', fill: GREY }));
  b.push(text(g.X(0.5), g.Y(-0.5) + 15, 'planet', { size: 12, anchor: 'middle', fill: GREY }));
  // Tangent at R: U ≈ −1 + (r − 1).
  b.push(line(g.X(1), g.Y(-1), g.X(1.95), g.Y(-0.05), { stroke: RED, width: 1.6, dash: '6 4' }));
  b.push(text(g.X(1.72) + 8, g.Y(-0.3), '*mg*Δ*y* (tangent)', { size: 13, fill: RED }));
  b.push(g.curve((r) => -1 / r, 1, 5));
  b.push(dot(g.X(1), g.Y(-1), { r: 4.5 }));
  b.push(text(g.X(3.1), g.Y(-0.5), '*U* = −*GMm*/*r*', { size: 15, fill: BLUE }));
  write(L3, 'gravitational-potential.svg', svg(W, H, b));
}

// U(x) = 2x³ − 6x and F(x) = 6 − 6x².
{
  const W = 560;
  const H = 520;
  const b = [title(W, 'U(x) = 2x³ − 6x and F = −dU/dx')];
  const gu = axes({ x: 90, y: 60, w: 380, h: 170, xr: [-2, 2], yr: [-6, 6], xlabel: '*x* (m)', ylabel: '*U* (J)', xticks: [-1, 1, 2], yticks: [-4, 4] });
  b.push(...gu.out);
  b.push(gu.curve((x) => 2 * x ** 3 - 6 * x, -2, 2));
  b.push(dot(gu.X(-1), gu.Y(4), { r: 4.5, fill: RED }));
  b.push(dot(gu.X(1), gu.Y(-4), { r: 4.5, fill: GREEN }));
  b.push(text(gu.X(-1), gu.Y(4) - 12, 'max (unstable)', { size: 13, anchor: 'middle', fill: RED }));
  b.push(text(gu.X(1) + 8, gu.Y(-4) + 22, 'min (stable)', { size: 13, fill: GREEN }));
  const gf = axes({ x: 90, y: 300, w: 380, h: 170, xr: [-2, 2], yr: [-19, 8], xlabel: '*x* (m)', ylabel: '*F* (N)', xticks: [-1, 1, 2], yticks: [-18, -12, -6, 6] });
  b.push(...gf.out);
  b.push(gf.curve((x) => 6 - 6 * x * x, -2, 2));
  b.push(dot(gf.X(-1), gf.Y(0), { r: 4.5, fill: RED }));
  b.push(dot(gf.X(1), gf.Y(0), { r: 4.5, fill: GREEN }));
  b.push(text(gf.X(0.1), gf.Y(6) - 8, '+6 N', { size: 13, fill: BLUE }));
  b.push(text(gf.X(1.35), gf.Y(-14), '*F* = 6 − 6*x*^{2}', { size: 14, anchor: 'end', fill: BLUE }));
  // Guides from each extremum down to F = 0, with a gap where they would cross the U axis's tick label.
  const guide = { stroke: GREY, width: 1, dash: '3 4' };
  b.push(line(gu.X(-1), gu.Y(4), gu.X(-1), gu.Y(0) + 4, guide));
  b.push(line(gu.X(-1), gu.Y(0) + 24, gf.X(-1), gf.Y(0), guide));
  b.push(line(gu.X(1), gu.Y(-4), gf.X(1), gf.Y(0), guide));
  b.push(text(W / 2, 510, 'Where *U* slopes down, *F* > 0; where *U* slopes up, *F* < 0.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L3, 'force-from-potential.svg', svg(W, H, b));
}

// Stable and unstable equilibrium on a U(x) curve drawn like a track.
{
  const W = 640;
  const H = 340;
  const b = [title(W, 'Equilibrium on a potential energy curve')];
  const g = axes({ x: 60, y: 90, w: 520, h: 200, xr: [0, 10], yr: [0, 13], xlabel: '*x*', ylabel: '*U*', grid: false, tickLabels: false });
  b.push(...g.out);
  // Smooth curve with a valley at x = 3 and a hill at x = 7.
  const U = (x) => 9 - 3 * Math.cos(((x - 3) * Math.PI) / 4);
  b.push(g.curve(U, 0.3, 9.7));
  const valley = [3, U(3)];
  const hill = [7, U(7)];
  b.push(ball(g.X(valley[0]), g.Y(valley[1]) - 10, 9, '#d7e7ee'));
  b.push(ball(g.X(hill[0]), g.Y(hill[1]) - 10, 9, '#f3ddd6'));
  // Force arrows near the valley (pointing back) and near the hill (pointing away).
  const arrowsAt = (x, dir, color) => {
    const y = g.Y(U(x)) - 24;
    b.push(arrow(g.X(x), y, g.X(x) + 30 * dir, y, { color, width: 2.4 }));
  };
  arrowsAt(1.9, 1, GREEN);
  arrowsAt(4.1, -1, GREEN);
  arrowsAt(6.2, -1, RED);
  arrowsAt(7.8, 1, RED);
  b.push(text(g.X(3), g.Y(valley[1]) + 26, 'stable: local minimum', { size: 14, anchor: 'middle', fill: GREEN, weight: 'bold' }));
  b.push(text(g.X(3), g.Y(valley[1]) + 44, 'force points back', { size: 13, anchor: 'middle', fill: GREEN }));
  b.push(text(g.X(7), g.Y(hill[1]) - 58, 'unstable: local maximum', { size: 14, anchor: 'middle', fill: RED, weight: 'bold' }));
  b.push(text(g.X(7), g.Y(hill[1]) - 41, 'force points away', { size: 13, anchor: 'middle', fill: RED }));
  b.push(text(W / 2, 328, 'Arrows: *F* = −*dU*/*dx*, always toward lower *U*.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L3, 'equilibrium-stability.svg', svg(W, H, b));
}

// Three 2.0 kg masses on an equilateral triangle with 1.0 m sides.
{
  const W = 520;
  const H = 330;
  const b = [title(W, 'Potential energy of three masses: add the pairs')];
  const side = 200;
  const A = [160, 270];
  const B = [160 + side, 270];
  const C = [160 + side / 2, 270 - side * Math.sin(rad(60))];
  for (const [p, q] of [[A, B], [B, C], [C, A]]) b.push(line(p[0], p[1], q[0], q[1], { stroke: GREY, width: 1.8, dash: '6 4' }));
  for (const p of [A, B, C]) {
    b.push(ball(p[0], p[1], 22, '#d7e7ee'));
    b.push(text(p[0], p[1] + 4, '2.0 kg', { size: 11, anchor: 'middle' }));
  }
  b.push(text((A[0] + B[0]) / 2, 300, '1.0 m:  *U* = −4*G*', { size: 14, anchor: 'middle', fill: BLUE }));
  b.push(text((B[0] + C[0]) / 2 + 18, (B[1] + C[1]) / 2, '−4*G*', { size: 14, fill: BLUE }));
  b.push(text((A[0] + C[0]) / 2 - 18, (A[1] + C[1]) / 2, '−4*G*', { size: 14, anchor: 'end', fill: BLUE }));
  b.push(text(W / 2, 324, '*U*_{total} = 3(−4*G*) = −12*G* (*G* in SI units) = −8.0 × 10^{−10} J', { size: 13, anchor: 'middle' }));
  write(L3, 'three-masses.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 3.4 Conservation of energy
// ---------------------------------------------------------------------------------------------

const L4 = join(LESSONS, '03-conservation-of-energy');

// Choosing a system: ball alone vs ball + Earth.
{
  const W = 740;
  const H = 330;
  const b = [];
  b.push(heading(185, 30, 'System: the ball'));
  b.push(heading(555, 30, 'System: ball + Earth'));
  b.push(divider(370, 20, 315));
  for (const [cx, inside] of [[185, false], [555, true]]) {
    b.push(`<path d="M${cx - 150},250 Q${cx},228 ${cx + 150},250 L${cx + 150},270 L${cx - 150},270 Z" fill="#dfe9e2" stroke="${INK}" stroke-width="1.5"/>`);
    b.push(text(cx + 110, 266, 'Earth', { size: 12, anchor: 'middle', fill: GREY }));
    b.push(ball(cx - 60, 80, 10));
    b.push(`<circle cx="${cx - 60}" cy="220" r="10" fill="none" stroke="${GREY}" stroke-width="1.5" stroke-dasharray="3 3"/>`);
    b.push(arrow(cx - 18, 92, cx - 18, 206, { color: GREEN, width: 2, dash: '5 4' }));
    b.push(text(cx - 12, 155, '5 m', { size: 13, fill: GREEN }));
    if (!inside) {
      b.push(`<ellipse cx="${cx - 60}" cy="150" rx="26" ry="96" fill="none" stroke="${BLUE}" stroke-width="2" stroke-dasharray="7 5"/>`);
      b.push(text(cx + 10, 90, 'Earth is outside:', { size: 13 }));
      b.push(text(cx + 10, 108, 'gravity does work', { size: 13 }));
      b.push(text(cx + 10, 126, '*W*_{g} = *mgh* on the ball', { size: 13 }));
      b.push(text(cx, 300, '*W*_{g} = Δ*K*', { size: 15, anchor: 'middle', weight: 'bold' }));
    } else {
      b.push(`<path d="M${cx - 160},40 L${cx + 160},40 L${cx + 160},282 L${cx - 160},282 Z" fill="none" stroke="${BLUE}" stroke-width="2" stroke-dasharray="7 5"/>`);
      b.push(text(cx + 10, 90, 'Gravity is internal:', { size: 13 }));
      b.push(text(cx + 10, 108, 'the system has *U*_{g},', { size: 13 }));
      b.push(text(cx + 10, 126, 'so no outside work', { size: 13 }));
      b.push(text(cx, 308, 'Δ*K* + Δ*U*_{g} = 0', { size: 15, anchor: 'middle', weight: 'bold' }));
    }
  }
  write(L4, 'choosing-a-system.svg', svg(W, H, b));
}

// Bar charts for a 2.0 kg ball dropped from 5.0 m.
{
  const W = 700;
  const H = 300;
  const b = [title(W, 'Energy bar charts: 2.0 kg ball dropped from 5.0 m')];
  const states = [
    ['At release', 0, 100],
    ['Halfway (2.5 m)', 50, 50],
    ['Just before landing', 100, 0],
  ];
  states.forEach(([head, k, u], i) => {
    const x = 60 + i * 220;
    b.push(text(x + 62, 52, head, { size: 14, anchor: 'middle', weight: 'bold' }));
    b.push(barChart(x, 240, [
      { label: '*K*', value: k, color: BLUE },
      { label: '*U*_{g}', value: u, color: GREEN },
    ], { scale: 1.5, width: 44, gap: 18, top: 165 }));
    b.push(text(x + 62, 280, `total = 100 J`, { size: 13, anchor: 'middle', fill: GREY }));
  });
  write(L4, 'bar-charts.svg', svg(W, H, b));
}

// Bar charts with friction: 2.0 kg block down a 5.0 m ramp at 37°, μk = 0.25 (friction 4.0 N).
{
  const W = 760;
  const H = 300;
  const b = [title(W, 'With friction: 2.0 kg block down a rough 5.0 m ramp')];
  const states = [
    ['At the top', 0, 60, 0],
    ['Halfway (2.5 m)', 20, 30, 10],
    ['At the bottom', 40, 0, 20],
  ];
  states.forEach(([head, k, u, th], i) => {
    const x = 40 + i * 245;
    b.push(text(x + 92, 52, head, { size: 14, anchor: 'middle', weight: 'bold' }));
    b.push(barChart(x, 240, [
      { label: '*K*', value: k, color: BLUE },
      { label: '*U*_{g}', value: u, color: GREEN },
      { label: 'Δ*E*_{th}', value: th, color: AMBER },
    ], { scale: 2.2, width: 44, gap: 18, top: 165 }));
    b.push(text(x + 92, 280, 'total = 60 J', { size: 13, anchor: 'middle', fill: GREY }));
  });
  write(L4, 'friction-bars.svg', svg(W, H, b));
}

// Block on a vertical spring, released from rest at the unstretched length: m = 0.50 kg, k = 50 N/m.
{
  const W = 560;
  const H = 360;
  const b = [title(W, 'Block on a spring: m = 0.50 kg, k = 50 N/m, from rest')];
  const g = axes({ x: 90, y: 60, w: 380, h: 230, xr: [0, 0.22], yr: [-1.2, 1.2], xlabel: '*y* (m)', ylabel: '*E* (J)', xticks: [0.05, 0.1, 0.15, 0.2], yticks: [-1, -0.5, 0.25, 0.5, 1] });
  b.push(...g.out);
  b.push(g.curve((y) => -5 * y, 0, 0.2, { stroke: GREEN }));
  b.push(g.curve((y) => 25 * y * y, 0, 0.2, { stroke: AMBER }));
  b.push(g.curve((y) => 5 * y - 25 * y * y, 0, 0.2, { stroke: BLUE }));
  b.push(text(g.X(0.2) + 12, g.Y(-1) + 5, '*U*_{g} = −*mgy*', { size: 13, fill: GREEN }));
  b.push(text(g.X(0.2) + 6, g.Y(1) + 4, '*U*_{s} = ½*ky*^{2}', { size: 13, fill: AMBER }));
  b.push(text(g.X(0.03), g.Y(0.55), '*K*: max 0.25 J at 0.10 m', { size: 13, fill: BLUE }));
  b.push(dot(g.X(0.1), g.Y(0.25), { r: 4.5, fill: BLUE }));
  b.push(text(W / 2, 344, '*y* measured down from the release point; *K* + *U*_{g} + *U*_{s} = 0 throughout.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L4, 'spring-gravity-energy.svg', svg(W, H, b));
}

// U(x) = x⁴ − 4x² with energy lines E = −2 J and E = +2 J.
{
  const W = 600;
  const H = 380;
  const b = [title(W, 'Turning points: U(x) = x⁴ − 4x²')];
  const g = axes({ x: 80, y: 60, w: 440, h: 260, xr: [-2.4, 2.4], yr: [-5, 4], xlabel: '*x* (m)', ylabel: '*U* (J)', xticks: [-1, 1], yticks: [-4, -2, 2, 4] });
  b.push(...g.out);
  const U = (x) => x ** 4 - 4 * x * x;
  b.push(g.curve(U, -2.19, 2.19));
  const lo = [Math.sqrt(2 - Math.SQRT2), Math.sqrt(2 + Math.SQRT2)];
  b.push(line(g.X(lo[0]), g.Y(-2), g.X(lo[1]), g.Y(-2), { stroke: RED, width: 2 }));
  b.push(text(g.X(0), g.Y(-2) + 22, '*E* = −2 J', { size: 13, anchor: 'middle', fill: RED }));
  for (const x of lo) b.push(dot(g.X(x), g.Y(-2), { r: 4.5, fill: RED }));
  b.push(text(g.X(lo[0]) - 6, g.Y(-2) + 18, '0.77', { size: 12, anchor: 'end', fill: RED }));
  b.push(text(g.X(lo[1]) + 6, g.Y(-2) + 18, '1.85', { size: 12, fill: RED }));
  // K gap at x = √2.
  b.push(arrow(g.X(Math.SQRT2), g.Y(-4), g.X(Math.SQRT2), g.Y(-2), { color: BLUE, width: 2, both: true }));
  b.push(text(g.X(Math.SQRT2), g.Y(-4) + 22, '*K* = 2 J at the bottom', { size: 13, anchor: 'middle', fill: BLUE }));
  const hi = Math.sqrt(2 + Math.sqrt(6));
  b.push(line(g.X(-hi), g.Y(2), g.X(hi), g.Y(2), { stroke: GREEN, width: 2 }));
  for (const x of [-hi, hi]) b.push(dot(g.X(x), g.Y(2), { r: 4.5, fill: GREEN }));
  b.push(text(g.X(0), g.Y(2) - 8, '*E* = +2 J: over the hill', { size: 13, anchor: 'middle', fill: GREEN }));
  b.push(text(g.X(hi) - 4, g.Y(2) - 8, '2.11', { size: 12, anchor: 'end', fill: GREEN }));
  b.push(text(g.X(-hi) + 4, g.Y(2) - 8, '−2.11', { size: 12, fill: GREEN }));
  b.push(text(W / 2, 364, 'Turning points (dots) are where *U* = *E*; the object stays where *U* ≤ *E*.', { size: 13, anchor: 'middle', fill: GREY }));
  write(L4, 'turning-points.svg', svg(W, H, b));
}

// Mechanical energy vs distance: constant μ = 0.30 vs μ = 0.10x, 1.0 kg at 6.0 m/s.
{
  const W = 560;
  const H = 340;
  const b = [title(W, 'Friction removing 18 J: 1.0 kg block at 6.0 m/s')];
  const g = axes({ x: 80, y: 60, w: 380, h: 210, xr: [0, 6.5], yr: [0, 20], xlabel: '*x* (m)', ylabel: '*E*_{mech} (J)', xticks: [1, 2, 3, 4, 5, 6], yticks: [6, 12, 18] });
  b.push(...g.out);
  b.push(g.curve((x) => 18 - 3 * x, 0, 6, { stroke: RED }));
  b.push(g.curve((x) => 18 - 0.5 * x * x, 0, 6, { stroke: BLUE }));
  b.push(text(g.X(1.1), g.Y(10.2), '*μ*_{k} = 0.30', { size: 14, fill: RED }));
  b.push(text(g.X(1.1), g.Y(10.2) + 18, '18 − 3*x*', { size: 13, fill: RED }));
  b.push(text(g.X(3.6), g.Y(15), '*μ*_{k} = 0.10*x*', { size: 14, fill: BLUE }));
  b.push(text(g.X(3.6), g.Y(15) + 18, '18 − 0.5*x*^{2}', { size: 13, fill: BLUE }));
  b.push(dot(g.X(6), g.Y(0), { r: 5 }));
  b.push(text(g.X(2.8), g.Y(1), 'both stop at 6.0 m', { size: 13, fill: GREY }));
  write(L4, 'friction-energy.svg', svg(W, H, b));
}

// Falling with drag: m = 2.0 kg, k = 4.0 kg/s, from 30 m. v = 5(1 − e^(−2t)), fall = 5t − 2.5(1 − e^(−2t)).
{
  const W = 580;
  const H = 360;
  const b = [title(W, 'Falling with drag: 2.0 kg from 30 m, k = 4.0 kg/s')];
  const g = axes({ x: 80, y: 60, w: 400, h: 230, xr: [0, 6], yr: [0, 650], xlabel: '*t* (s)', ylabel: '*E* (J)', xticks: [1, 2, 3, 4, 5, 6], yticks: [100, 200, 300, 400, 500, 600] });
  b.push(...g.out);
  const fall = (t) => 5 * t - 2.5 * (1 - Math.exp(-2 * t));
  const K = (t) => 25 * (1 - Math.exp(-2 * t)) ** 2;
  const U = (t) => 20 * (30 - fall(t));
  b.push(g.curve(U, 0, 6, { stroke: GREEN }));
  b.push(g.curve(K, 0, 6, { stroke: BLUE }));
  b.push(g.curve((t) => K(t) + U(t), 0, 6, { stroke: INK, width: 2.5, dash: '7 4' }));
  b.push(text(g.X(4.2), g.Y(U(4.2)) + 22, '*U*_{g}', { size: 14, fill: GREEN }));
  b.push(text(g.X(3.5), g.Y(25) - 10, '*K* → 25 J', { size: 13, anchor: 'middle', fill: BLUE }));
  b.push(text(g.X(2.2), g.Y(K(2.2) + U(2.2)) - 14, '*E*_{mech} = *K* + *U*_{g}', { size: 14 }));
  b.push(text(g.X(2.2), g.Y(K(2.2) + U(2.2)) - 32, 'slope → −*mgv*_{T} = −100 W', { size: 13, fill: GREY }));
  write(L4, 'drag-energy.svg', svg(W, H, b));
}

// Escape: U = −GMm/r with E = 0 and E = −GMm/(2R).
{
  const W = 580;
  const H = 340;
  const b = [title(W, 'Escaping or falling back')];
  const g = axes({ x: 80, y: 60, w: 410, h: 230, xr: [0, 5], yr: [-1.15, 0.25], xlabel: '*r*', ylabel: '*E*', xticks: [], yticks: [], tickLabels: false });
  b.push(...g.out);
  for (const [t, l] of [[1, '*R*'], [2, '2*R*'], [3, '3*R*'], [4, '4*R*']]) {
    b.push(line(g.X(t), g.Y(0) - 4, g.X(t), g.Y(0) + 4, { stroke: INK, width: 1.2 }));
    b.push(text(g.X(t), g.Y(0) + 20, l, { size: 13, anchor: 'middle', fill: GREY }));
  }
  b.push(g.curve((r) => -1 / r, 1, 5));
  b.push(text(g.X(1.06), g.Y(-1), '*U* = −*GMm*/*r*', { size: 14, fill: BLUE }));
  b.push(line(g.X(1), g.Y(0.005), g.X(5), g.Y(0.005), { stroke: GREEN, width: 2.4 }));
  b.push(text(g.X(3.6), g.Y(0.08), '*E* = 0: escapes', { size: 13, anchor: 'middle', fill: GREEN }));
  b.push(line(g.X(1), g.Y(-0.5), g.X(2), g.Y(-0.5), { stroke: RED, width: 2.4 }));
  b.push(dot(g.X(2), g.Y(-0.5), { r: 5, fill: RED }));
  b.push(text(g.X(2.1), g.Y(-0.5) + 5, '*E* = −*GMm*/2*R*: turns back at 2*R*', { size: 13, fill: RED }));
  b.push(arrow(g.X(1.25), g.Y(-0.8), g.X(1.25), g.Y(-0.5), { color: GREY, width: 1.6, both: true }));
  b.push(text(g.X(1.25) + 6, g.Y(-0.65) + 5, '*K*', { size: 13, fill: GREY }));
  write(L4, 'escape-energy.svg', svg(W, H, b));
}

// Launcher range data: m = 0.050 kg, H = 0.80 m; least-squares line through the origin, D = 20.1x.
{
  const W = 560;
  const H = 340;
  const b = [title(W, 'Range vs compression: 0.050 kg ball, launched from 0.80 m')];
  const g = axes({ x: 80, y: 60, w: 380, h: 210, xr: [0, 6], yr: [0, 1.2], xlabel: '*x* (cm)', ylabel: '*D* (m)', xticks: [1, 2, 3, 4, 5, 6], yticks: [0.2, 0.4, 0.6, 0.8, 1, 1.2] });
  b.push(...g.out);
  b.push(g.curve((x) => 0.201 * x, 0, 5.8, { stroke: GREY, width: 1.8, dash: '6 4' }));
  for (const [x, d] of [[1, 0.21], [2, 0.39], [3, 0.61], [4, 0.79], [5, 1.02]]) b.push(dot(g.X(x), g.Y(d), { r: 5, fill: BLUE }));
  b.push(text(g.X(3.2), g.Y(0.3), 'best fit: slope = 0.201 m/cm', { size: 14, fill: GREY }));
  b.push(text(g.X(3.2), g.Y(0.3) + 20, '= 20.1 m of range per m of compression', { size: 12, fill: GREY }));
  write(L4, 'launcher-data.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// 3.5 Power
// ---------------------------------------------------------------------------------------------

const L5 = join(LESSONS, '03-power');

// W(t) with a secant (average power) and a tangent (instantaneous power).
{
  const W = 560;
  const H = 330;
  const b = [title(W, 'Power is the slope of work against time')];
  const g = axes({ x: 80, y: 60, w: 380, h: 210, xr: [0, 5], yr: [0, 30], xlabel: '*t* (s)', ylabel: '*W* (J)', xticks: [1, 2, 3, 4, 5], yticks: [], grid: true });
  b.push(...g.out);
  const f = (t) => t * t;
  b.push(g.curve(f, 0, 5));
  b.push(line(g.X(0), g.Y(0), g.X(4), g.Y(16), { stroke: GREY, width: 1.8, dash: '6 4' }));
  b.push(dot(g.X(4), g.Y(16), { r: 4, fill: GREY }));
  b.push(text(g.X(3.9), g.Y(19), 'secant: *P*_{avg} = *W*/Δ*t*', { size: 13, anchor: 'end', fill: GREY }));
  // Tangent at t = 3: slope 6.
  b.push(line(g.X(1.8), g.Y(9 - 6 * 1.2), g.X(4.4), g.Y(9 + 6 * 1.4), { stroke: RED, width: 2 }));
  b.push(dot(g.X(3), g.Y(9), { r: 4.5, fill: RED }));
  b.push(text(g.X(2.9), g.Y(13.5), 'tangent: *P*_{inst} = *dW*/*dt*', { size: 13, anchor: 'end', fill: RED }));
  write(L5, 'work-time.svg', svg(W, H, b));
}

// P(t) for a 1000 kg car: ramp to 40 kW over 10 s, then constant to 20 s.
{
  const W = 560;
  const H = 330;
  const b = [title(W, 'Work is the area under a power–time graph')];
  const g = axes({ x: 80, y: 60, w: 380, h: 210, xr: [0, 22], yr: [0, 50], xlabel: '*t* (s)', ylabel: '*P* (kW)', xticks: [5, 10, 15, 20], yticks: [10, 20, 30, 40, 50] });
  b.push(...g.out);
  const P = (t) => (t < 10 ? 4 * t : 40);
  b.push(g.area(P, 0, 10, GREEN));
  b.push(g.area(P, 10, 20, BLUE));
  b.push(g.poly([[0, 0], [10, 40], [20, 40]]));
  b.push(text(g.X(6.8), g.Y(12), '200 kJ', { size: 15, anchor: 'middle', fill: GREEN, weight: 'bold' }));
  b.push(text(g.X(15), g.Y(20), '400 kJ', { size: 15, anchor: 'middle', fill: BLUE, weight: 'bold' }));
  b.push(text(g.X(1), g.Y(46), 'total *W* = 600 kJ by *t* = 20 s', { size: 14 }));
  write(L5, 'power-area.svg', svg(W, H, b));
}

// Constant 4.0 N on 2.0 kg from rest: v = 2t, P = 8t, K = 4t².
{
  const W = 800;
  const H = 300;
  const b = [title(W, 'Constant 4.0 N net force on 2.0 kg, from rest')];
  const panels = [
    ['*v* (m/s)', (t) => 2 * t, [0, 7], [2, 4, 6], '*v* = 2*t*'],
    ['*P* (W)', (t) => 8 * t, [0, 28], [8, 16, 24], '*P* = *Fv* = 8*t*'],
    ['*K* (J)', (t) => 4 * t * t, [0, 40], [12, 24, 36], '*K* = 4*t*^{2}'],
  ];
  panels.forEach(([yl, f, yr, yt, eq], i) => {
    const x0 = 70 + i * 250;
    const g = axes({ x: x0, y: 70, w: 170, h: 160, xr: [0, 3.4], yr, xlabel: '*t* (s)', ylabel: yl, xticks: [1, 2, 3], yticks: yt });
    b.push(...g.out);
    if (i === 1) b.push(g.area(f, 0, 3, BLUE));
    b.push(g.curve(f, 0, 3.2));
    b.push(text(x0 + 85, 278, eq, { size: 14, anchor: 'middle', fill: BLUE }));
    if (i === 1) b.push(text(g.X(2.2), g.Y(5), 'area 36 J', { size: 12, anchor: 'middle', fill: BLUE }));
    if (i === 2) b.push(text(g.X(3) - 4, g.Y(36) - 8, '36 J', { size: 12, anchor: 'end', fill: BLUE }));
  });
  write(L5, 'constant-force-power.svg', svg(W, H, b));
}

// Constant 50 kW on a 1000 kg car from rest: v = 10√t, F = P/v.
{
  const W = 800;
  const H = 320;
  const b = [title(W, 'Constant power from rest: P = 50 kW, m = 1000 kg')];
  const gv = axes({ x: 70, y: 70, w: 260, h: 180, xr: [0, 10], yr: [0, 35], xlabel: '*t* (s)', ylabel: '*v* (m/s)', xticks: [2, 4, 6, 8, 10], yticks: [10, 20, 30] });
  b.push(...gv.out);
  b.push(gv.curve((t) => 10 * Math.sqrt(t), 0, 10));
  for (const [t, v] of [[4, 20], [9, 30]]) b.push(dot(gv.X(t), gv.Y(v), { r: 4.5, fill: RED }));
  b.push(text(gv.X(4) + 6, gv.Y(20) + 18, '20 m/s at 4 s', { size: 12, fill: RED }));
  b.push(text(gv.X(9), gv.Y(30) - 10, '30 m/s at 9 s', { size: 12, anchor: 'end', fill: RED }));
  b.push(text(200, 300, '*v* = √(2*Pt*/*m*) = 10√*t*', { size: 14, anchor: 'middle', fill: BLUE }));
  const gf = axes({ x: 450, y: 70, w: 260, h: 180, xr: [0, 35], yr: [0, 10000], xlabel: '*v* (m/s)', ylabel: '*F* (N)', xticks: [10, 20, 30], yticks: [2500, 5000, 7500, 10000] });
  b.push(...gf.out);
  b.push(gf.curve((v) => 50000 / v, 5, 35));
  b.push(dot(gf.X(20), gf.Y(2500), { r: 4.5, fill: RED }));
  b.push(text(gf.X(20) + 6, gf.Y(2500) - 10, '2500 N at 20 m/s', { size: 12, fill: RED }));
  b.push(text(580, 300, '*F* = *P*/*v*', { size: 14, anchor: 'middle', fill: BLUE }));
  write(L5, 'constant-power.svg', svg(W, H, b));
}

// Car up a slope (sin θ = 0.10) at constant 20 m/s with 500 N resistance.
{
  const W = 640;
  const H = 320;
  const b = [title(W, 'Constant speed uphill: the drive force balances the rest')];
  const deg = 14; // drawn steeper than sin θ = 0.10 so the forces are readable
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  const x0 = 40;
  const y0 = 270;
  const L = 560;
  b.push(path(`M${x0},${y0} L${x0 + L * c},${y0 - L * s} L${x0 + L * c},${y0} Z`, { stroke: INK, width: 2, fill: '#f1f4f2' }));
  b.push(angleArc(x0, y0, 60, 0, deg));
  b.push(text(x0 + 68, y0 - 4, '*θ*', { size: 14, fill: GREY }));
  // Car body as a tilted box halfway along. Unit vectors: along the slope (c, −s), away from it (−s, −c).
  const t = 0.5 * L;
  const bx = x0 + t * c;
  const by = y0 - t * s;
  const at = (u, v) => [bx + u * c - v * s, by - u * s - v * c];
  const body = [at(-55, 0), at(55, 0), at(55, 40), at(-55, 40)];
  b.push(`<polygon points="${body.map(([a, q]) => `${r1(a)},${r1(q)}`).join(' ')}" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`);
  const [fx, fy] = at(55, 20);
  const [gx, gy] = at(175, 20);
  b.push(arrow(fx, fy, gx, gy, { color: GREEN, width: 3 }));
  b.push(text(gx - 10, gy - 16, 'drive 1700 N', { size: 14, anchor: 'end', fill: GREEN }));
  const [rx, ry] = at(-55, 28);
  const [rx2, ry2] = at(-147, 28);
  b.push(arrow(rx, ry, rx2, ry2, { color: RED, width: 3 }));
  b.push(text(rx2 - 6, ry2 - 8, '*mg* sin *θ* = 1200 N', { size: 13, anchor: 'end', fill: RED }));
  const [qx, qy] = at(-55, 12);
  const [qx2, qy2] = at(-93, 12);
  b.push(arrow(qx, qy, qx2, qy2, { color: GREY, width: 3 }));
  const [lx, ly] = at(-52, -42);
  b.push(text(lx, ly, 'resistance 500 N', { size: 13, anchor: 'end', fill: GREY }));
  b.push(text(470, 300, '*v* = 20 m/s,  *P* = (1700 N)(20 m/s) = 34 kW', { size: 14, anchor: 'middle', weight: 'bold' }));
  b.push(text(470, 230, 'slope drawn steeper than', { size: 12, anchor: 'middle', fill: GREY }));
  b.push(text(470, 246, 'sin *θ* = 0.10 for clarity', { size: 12, anchor: 'middle', fill: GREY }));
  write(L5, 'incline-power.svg', svg(W, H, b));
}

// ---------------------------------------------------------------------------------------------
// Practice-question figures
// ---------------------------------------------------------------------------------------------

// Net force against position: F = 6√x − 3x from 0 to 6 m (peak 3 N at 1 m, zero at 4 m).
{
  const W = 560;
  const H = 320;
  const b = [];
  const g = axes({ x: 70, y: 40, w: 400, h: 230, xr: [0, 6.5], yr: [-4, 4], xlabel: '*x* (m)', ylabel: '*F* (N)', xticks: [1, 2, 3, 4, 5, 6], yticks: [-4, -3, -2, -1, 1, 2, 3, 4] });
  b.push(...g.out);
  b.push(g.curve((x) => 6 * Math.sqrt(x) - 3 * x, 0, 6, { width: 3 }));
  b.push(text(g.X(2.2), g.Y(3.4), '*F* = 6√*x* − 3*x*', { size: 15, fill: BLUE }));
  write(QUESTIONS, 'force-graph.svg', svg(W, H, b));
}

// U(x) = x³ − 6x² + 9x from 0 to 4 m.
{
  const W = 520;
  const H = 320;
  const b = [];
  const g = axes({ x: 70, y: 40, w: 380, h: 230, xr: [0, 4.3], yr: [0, 5], xlabel: '*x* (m)', ylabel: '*U* (J)', xticks: [1, 2, 3, 4], yticks: [1, 2, 3, 4, 5] });
  b.push(...g.out);
  b.push(g.curve((x) => x ** 3 - 6 * x * x + 9 * x, 0, 4, { width: 3 }));
  b.push(text(g.X(1.5), g.Y(4.6), '*U* = *x*^{3} − 6*x*^{2} + 9*x*', { size: 15, fill: BLUE }));
  write(QUESTIONS, 'potential-graph.svg', svg(W, H, b));
}

// U(x) = 3x − x³ from −2 to 2 m, and picture choices for F(x).
{
  const W = 460;
  const H = 300;
  const b = [];
  const g = axes({ x: 60, y: 30, w: 340, h: 230, xr: [-2.2, 2.2], yr: [-3, 3], xlabel: '*x* (m)', ylabel: '*U* (J)', xticks: [-2, -1, 1, 2], yticks: [-2, 2] });
  b.push(...g.out);
  b.push(g.curve((x) => 3 * x - x ** 3, -2, 2, { width: 3 }));
  write(QUESTIONS, 'potential-cubic.svg', svg(W, H, b));
  const choices = {
    'force-from-u-a': (x) => 3 * x * x - 3,
    'force-from-u-b': (x) => 3 - 3 * x * x,
    'force-from-u-c': (x) => 3 * x - x ** 3,
    'force-from-u-d': (x) => -2 * x,
  };
  for (const [name, f] of Object.entries(choices)) {
    const c = [];
    // The F-axis sits at the left edge, so x = 0 gets a dashed line. The x tick labels go below
    // the plot, clear of the curves that cross the axis at x = ±1.
    const top = 36;
    const gc = axes({ x: 50, y: top, w: 190, h: 170, xr: [-2.2, 2.2], yr: [-4.5, 4.5], xlabel: '*x* (m)', ylabel: '*F* (N)', yticks: [-3, 3] });
    c.push(...gc.out);
    c.push(line(gc.X(0), top, gc.X(0), top + 170, { stroke: GREY, width: 1.2, dash: '4 3' }));
    for (const t of [-1, 0, 1]) {
      if (t !== 0) c.push(line(gc.X(t), gc.Y(0) - 4, gc.X(t), gc.Y(0) + 4, { stroke: INK, width: 1.2 }));
      c.push(text(gc.X(t), top + 170 + 18, t === 0 ? '0' : t < 0 ? '−1' : '1', { size: 13, anchor: 'middle', fill: GREY }));
    }
    c.push(gc.curve(f, -1.55, 1.55, { width: 3 }));
    write(QUESTIONS, `${name}.svg`, svg(320, 236, c));
  }
}

// Power delivered to an 800 kg car: P = 12t − t² kW from 0 to 12 s (peak 36 kW at 6 s).
{
  const W = 560;
  const H = 320;
  const b = [];
  const g = axes({ x: 70, y: 40, w: 400, h: 230, xr: [0, 13], yr: [0, 40], xlabel: '*t* (s)', ylabel: '*P* (kW)', xticks: [2, 4, 6, 8, 10, 12], yticks: [10, 20, 30, 40] });
  b.push(...g.out);
  b.push(g.curve((t) => 12 * t - t * t, 0, 12, { width: 3 }));
  b.push(text(g.X(8.6), g.Y(33), '*P* = 12*t* − *t*^{2}', { size: 15, fill: BLUE }));
  write(QUESTIONS, 'power-graph.svg', svg(W, H, b));
}

// Picture choices: dK/dt against t over one period for a block on a spring, x = A cos ωt.
{
  const choices = {
    'ke-rate-time-a': (t) => 0.9 * Math.sin(2 * Math.PI * t),
    'ke-rate-time-b': (t) => 0.9 * Math.sin(2 * Math.PI * t) ** 2,
    'ke-rate-time-c': (t) => 0.9 * Math.sin(4 * Math.PI * t),
    'ke-rate-time-d': (t) => -0.9 * Math.sin(4 * Math.PI * t),
  };
  for (const [name, f] of Object.entries(choices)) {
    const c = [];
    const gc = axes({ x: 40, y: 36, w: 190, h: 150, xr: [0, 1], yr: [-1.1, 1.1], xlabel: '*t*', ylabel: '*dK*/*dt*', grid: false, tickLabels: false });
    c.push(...gc.out);
    c.push(gc.curve(f, 0, 1, { width: 3 }));
    write(QUESTIONS, `${name}.svg`, svg(260, 210, c));
  }
}

// μk against position for a rough strip: μk = 0.10x² from 0 to 2 m (0.40 at the end), zero after it.
{
  const W = 520;
  const H = 300;
  const b = [];
  const g = axes({ x: 70, y: 40, w: 380, h: 210, xr: [0, 3.5], yr: [0, 0.5], xlabel: '*x* (m)', ylabel: '*μ*_{k}', xticks: [1, 2, 3], yticks: [0.1, 0.2, 0.3, 0.4, 0.5] });
  b.push(...g.out);
  b.push(g.curve((x) => 0.1 * x * x, 0, 2, { width: 3 }));
  b.push(text(g.X(0.15), g.Y(0.3), '*μ*_{k} = 0.10*x*^{2}', { size: 15, fill: BLUE }));
  b.push(line(g.X(2), g.Y(0.4), g.X(2), g.Y(0), { stroke: BLUE, width: 1.6, dash: '4 3' }));
  b.push(g.poly([[2, 0], [3.5, 0]], { width: 3 }));
  b.push(text(g.X(0), g.Y(0) + 18, '0', { size: 13, anchor: 'middle', fill: GREY }));
  write(QUESTIONS, 'mu-graph.svg', svg(W, H, b));
}

// Energy bar charts for a 4.0 kg block sliding down a rough 2.5 m ramp at 53° (μk = 0.50).
{
  const chart = (k, u, th) => {
    const c = [];
    c.push(barChart(20, 190, [
      { label: '*K*', value: k, color: BLUE },
      { label: '*U*_{g}', value: u, color: GREEN },
      { label: 'Δ*E*_{th}', value: th, color: AMBER },
    ], { scale: 1.8, width: 40, gap: 22, top: 160 }));
    return svg(230, 220, c);
  };
  write(QUESTIONS, 'incline-bars-start.svg', chart(0, 80, 0));
  write(QUESTIONS, 'incline-bars-a.svg', chart(50, 0, 30));
  write(QUESTIONS, 'incline-bars-b.svg', chart(80, 0, 0));
  write(QUESTIONS, 'incline-bars-c.svg', chart(50, 30, 0));
  write(QUESTIONS, 'incline-bars-d.svg', chart(30, 0, 50));
}

// FRQ: block released at height H on a frictionless curved ramp onto a floor with μk = μ0(1 + x/L).
{
  const W = 640;
  const H = 280;
  const b = [];
  const floor = 220;
  b.push(ground(20, 620, floor));
  // Ramp: a quadratic Bézier from (60, 50) down to (270, floor), tangent to the floor at the bottom.
  const P = [[60, 50], [130, floor], [270, floor]];
  b.push(path(`M60,${floor} L60,50 Q130,${floor} 270,${floor} Z`, { stroke: INK, width: 2, fill: '#f1f4f2' }));
  b.push(`<rect x="270" y="${floor - 6}" width="340" height="6" fill="${SHADE}"/>`);
  // The block sits on the curve at t = 0.2, turned to match the slope.
  const t = 0.2;
  const bez = (i) => (1 - t) ** 2 * P[0][i] + 2 * (1 - t) * t * P[1][i] + t * t * P[2][i];
  const dx = 2 * (1 - t) * (P[1][0] - P[0][0]) + 2 * t * (P[2][0] - P[1][0]);
  const dy = 2 * (1 - t) * (P[1][1] - P[0][1]) + 2 * t * (P[2][1] - P[1][1]);
  const len = Math.hypot(dx, dy);
  const [nx, ny] = [dy / len, -dx / len];
  const [cx, cy] = [bez(0) + nx * 11, bez(1) + ny * 11];
  b.push(`<rect x="-14" y="-11" width="28" height="22" fill="${FILL}" stroke="${INK}" stroke-width="2" transform="translate(${r1(cx)} ${r1(cy)}) rotate(${r1((Math.atan2(dy, dx) * 180) / Math.PI)})"/>`);
  b.push(line(30, cy, cx - 16, cy, { stroke: GREY, width: 1.2, dash: '3 3' }));
  b.push(dimension(36, cy, 36, floor, '*H*', { side: -1, size: 16 }));
  b.push(text(170, 150, 'frictionless ramp', { size: 15, fill: GREY }));
  b.push(line(270, floor, 270, floor + 26, { stroke: GREY, width: 1.2, dash: '3 3' }));
  b.push(text(270, floor + 42, '*x* = 0', { size: 15, anchor: 'middle' }));
  b.push(text(410, floor - 16, 'rough floor: *μ*_{k} = *μ*_{0}(1 + *x*/*L*)', { size: 15, anchor: 'middle', fill: GREY }));
  b.push(`<rect x="530" y="${floor - 22}" width="26" height="16" fill="none" stroke="${GREY}" stroke-width="1.5" stroke-dasharray="4 3"/>`);
  b.push(line(543, floor, 543, floor + 26, { stroke: GREY, width: 1.2, dash: '3 3' }));
  b.push(text(543, floor + 42, '*x* = *d*', { size: 15, anchor: 'middle' }));
  write(QUESTIONS, 'frq-ramp-floor.svg', svg(W, H, b));
}

console.log('Wrote the Unit 3 energy figures.');
