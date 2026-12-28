# AP Physics C: Mechanics: course notes

What anyone writing for `apphysc-mech` needs to know beyond [CONTRIBUTING.md](../../CONTRIBUTING.md).

## Who it's for

Connor self-studies this class. His school doesn't offer it, so there's no teacher, no class tests, and no
classmates' notes. He takes **AP Physics 1** in school, so this site shouldn't repeat algebra-based
practice: **pretty much every question and worked example should need calculus** (derivatives and integrals
of motion, variable forces, mass distributions, separable differential equations, slopes and areas read as
derivatives and integrals). Keep calculus-free questions to the few topics with no calculus angle.

Count calculus strictly: a question counts only if solving it needs a derivative, an integral, or a
differential equation. These don't count: constant acceleration or a constant force written in calculus
notation ($x = 3t^2$, $v = 6 - 3t$), triangle and rectangle areas read off a piecewise-linear graph, a force
linear in time integrated from rest for a speed (that's the triangle under the $F$–$t$ graph, Physics 1
impulse), a linear density (a trapezoid), uniform circular motion with $\omega$ given, a linear rate ($F = kx$
with $dx/dt$ constant), plugging into a given solution, and a small change estimated with a derivative. Use
quadratic and higher forces, cubics, exponentials, sinusoids, $a(x)$ and $a(v)$, speeds that change around a
circle, and curved graphs with their equation given. Units 1, 2 and 3 follow this rule: 89 of 96 (93%), 150
of 173 (87%) and 154 of 165 (93%, every topic at least 87%). The rest are free-body diagrams, third-law pairs, the shell theorem, the equivalence principle,
conical pendulums and circular orbits, and the like. Aim for at least 85–90% in each
new unit, and keep plenty of honest `difficulty: 3` questions (multi-step calculus, not long algebra).

## Scope

- **The CED alone:** *AP Physics C: Mechanics Course and Exam Description, Effective Fall 2024*
  ([PDF](https://apcentral.collegeboard.org/media/pdf/ap-physics-c-mechanics-course-and-exam-description.pdf)).
  Every question and lesson section has real `cedTopics`; nothing is "class only". Anything outside the CED
  is left out, not marked "not on AP".
- **Units, not chapters.** `chapters.json` lists the CED's 7 units as chapters 1–7 with their topics as
  both `sections` and `cedTopics`. `"chapterWord": "Unit"` and `"selfStudy": true` in `subjects.json` set the
  page wording. `progress.json` `current` is the unit Connor is on. Only write units he asks for.
- **Boundary statements** go in each unit's `notOnAP`. Read them before writing. Unit 1: inertial frames
  only, quantitative motion in two dimensions only. Unit 2: forces on a free-body diagram are single arrows
  from the dot (no components), no proof of the shell theorem, springs only all-series or all-parallel, no
  Kepler's first or second laws. Unit 3: only transfers of mechanical energy are assessed; students should
  know that friction and other nonconservative forces turn mechanical energy into thermal energy or sound and
  calculate how much is lost, but they don't analyze thermal energy or sound themselves. Escape speed is
  CED topic 6.6, so Unit 3 questions on it carry `cedTopics` 6.6 alongside 3.4.
- **Exam format** (CED, updated summer 2026): 42 MCQ in 85 minutes, then 4 FRQs in 95 minutes: Mathematical
  Routines (10 points), Translation Between Representations (12), Experimental Design and Analysis (10), and
  Qualitative/Quantitative Translation (8). The 2025 FRQ booklet still says 1 hour 40 minutes; trust the
  CED. Each unit's FRQs follow these four types.

## Equation sheet

College Board's "Exam Reference Information"
([PDF](https://apcentral.collegeboard.org/media/pdf/ap-physics-c-mechanics-equations-sheet.pdf)), also in
the CED appendix. The site's copy is `src/data/apphysc-mech/reference.json` (with its two figures in
`reference-figures/`), shown in the Reference panel and at `/apphysc-mech/reference/`. The PDF's text
layer is garbled: render the pages with `pdftoppm` and read them. Don't tell students to memorize anything
on it, and derive anything a lesson uses that isn't on it.

- Not on the sheet, so lessons teach them: v = dx/dt, a = dv/dt, g = GM/r², series/parallel spring rules,
  terminal speed, Kepler's third law, P = F·v, the derivation of the work–energy theorem from Newton's
  second law (via v dv/dx), conservation of mechanical energy, and escape speed. v = 2πr/T isn't printed,
  but it's one step from the sheet's v = rω and T = 2π/ω.
- On the sheet (easy to forget): the three constant-acceleration equations, Δx = ∫v dt, Δv = ∫a dt,
  derivative and integral rules including
  ∫dx/(x + a), vector identities, a trig table with 37° and 53°, a_sys = ΣF/m, Newton's gravitation,
  |F_f| ≤ |μF_N|, F_s = −kΔx, a_c = v²/r, T = 1/f, the center-of-mass and λ equations, and for Unit 3:
  K = ½mv², W = ∫F·dr, ΔK = ΣW_i, ΔU = −∫F·dr, F_x = −dU/dx, U_s = ½kΔx², U_G = −Gm₁m₂/r, ΔU_g = mgΔy,
  P_avg = W/Δt = ΔE/Δt, P_inst = dW/dt, and the dot product.
- Drag uses the CED's F_r = −kv (a different k from a spring's).
- **g:** the CED uses 10 m/s² (9.8 and 9.81 aren't penalized) while the sheet prints 9.8. Prompts say
  "Use g = 10 m/s²". Angles of 37° and 53° give 3-4-5 triangles.
- Don't teach memorizing a projectile range formula; derive it from kinematics.

## Textbook and resources

OpenStax *University Physics Volume 1*, free online. It doesn't follow the units (kinematics is its
Chapters 2–4), so each lesson names its OpenStax sections in `bookSections` and links them under
`resources`. Fetch every URL to check its slug and title; a made-up slug returns 404. No YouTube videos so
far, since captions can't be checked.

## Past FRQs

2025 and 2026, the exams written for this CED. AP Central also hosts 2024 (old framework, two sets of three
15-point questions), which isn't listed: the FRQ pages key exams by year, so two sets in one year would need
a code change. College Board publishes no
science-practice labels for these, so the skills are ours (`skillsSource: "unofficial"`).

## Figures

One generator per unit draws every figure for its lessons and questions: `scripts/kinematics-figures.mjs`
(Unit 1), `scripts/dynamics-figures.mjs` (Unit 2) and `scripts/energy-figures.mjs` (Unit 3), all built on the shared primitives in
`scripts/figure-kit.mjs`. A new unit gets its own generator on the same kit. Rerun the generator after
editing a figure in it; regenerating an unchanged unit gives no diff. A change to the kit can redraw
other units' figures: rerun every generator and check any SVG that changes.
