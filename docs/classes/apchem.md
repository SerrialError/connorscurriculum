# AP Chemistry: course notes

What anyone writing AP Chemistry lessons or questions needs to know beyond
[CONTRIBUTING.md](../../CONTRIBUTING.md). Most of it comes from Connor's teacher or his corrections,
and breaking it has meant redoing work.

## Sources

- **Textbook:** Brown, LeMay et al., *Chemistry: The Central Science*, **15th edition**. There's no
  copy in the repo. Never state a section number, figure, or what the book says from memory. Ask
  Connor for a photo of the page or table of contents, or say plainly that it's unverified.
- **AP scope:** the *AP Chemistry Course and Exam Description, Effective Fall 2024*
  ([PDF](https://apcentral.collegeboard.org/media/pdf/ap-chemistry-course-and-exam-description.pdf)).
  When something depends on what's assessed, read the CED's exclusion statements instead of guessing:
  `nix-shell -p poppler-utils --run "pdftotext ced.pdf ced.txt"`.
- **Where the class is:** `src/data/apchem/progress.json` (`chapters` finished, `current` in class).
  Only write content for the chapters Connor asks for.
- Classmates contribute notes. Connor usually uploads photos and asks for them to be typed up.

## What's in scope

- AP vs class follows the CED exclusions only. **Not assessed:** assigning quantum numbers,
  aufbau-exception configurations, deriving or drawing hybrid orbitals, d-orbital hybridization (shape
  only for 5–6 domains), and MO theory. **Assessed:** σ/π bonds, sp/sp²/sp³ names, resonance.
  Class-only questions get `cedTopics: []`.
- If something is on neither the AP exam nor a class test, delete it. Don't keep it with a "not on AP"
  note. For Chapters 1–3 that removed Fahrenheit, R_f values, calories, mass spectra of molecules, and
  organic naming (2.9). The atom-history experiments (Dalton, Thomson, Millikan, Rutherford) were on the
  class test, so they stay.
- Class-only content that stays: ΔE = q + w with work signs, w = −PΔV, H = E + PV and ΔH = ΔE + PΔV,
  state functions, the longer solubility-rules table, and HClO₃ as a strong acid.
- Lattice energy is on neither the Chapters 8–9 test nor the Semester 1 final (its questions are in both
  tests' `exclude`), but the class learns it second semester and it's on the AP exam (CED 2.2.A.3), so it
  stays. Born–Haber cycles are on neither and were removed.
- MO theory in class covered only homonuclear diatomics from s orbitals (H₂, He₂, Li₂, Be₂). No MOs from p
  orbitals and no para/diamagnetism; neither is on the AP exam, so those lessons and questions were
  deleted (the study guide's B₂ question is practiced as Li₂⁺). The two Chapter 6 questions on
  para/diamagnetic atoms stay but are in the final's `exclude`; a unit test keeps magnetism and 2p MOs out
  of the final.
- The CED lists no polyatomic ions, but AP questions name compounds and expect formulas. The site teaches
  the common 16 plus hydronium.

## How the teacher teaches and grades

- Every test comes with the
  [AP equation sheet](https://apcentral.collegeboard.org/media/pdf/ap-chemistry-equations-sheet.pdf) and a
  periodic table. Don't tell students to memorize anything on them. Fair to expect, since it's not on the
  sheet: the Bohr constant 2.18 × 10⁻¹⁸ J. The class never covered Å or λ = h/mv and neither is in the CED:
  λ = h/mv was removed, and Å isn't on any memorize list (it still appears as a plain unit on given bond
  lengths).
- Theory over math. Don't ask for facts the class doesn't teach and can't be reasoned out ("which halogen
  is a liquid?"). Give the facts in the prompt and ask for reasoning.
- A single hydrogen level Eₙ is graded on magnitude, not sign. The sign matters for ΔE.
- Students don't memorize the EM spectrum's order by wavelength.
- Dipole moments are compared qualitatively only (larger ΔEN or longer bond → larger μ). No μ = Qr,
  debyes, or partial-charge math.
- Review sheets list only what to memorize, never what the equation sheet gives (not even as a "Given on
  the sheet" list).

## Tests

Formats are encoded in `src/data/apchem/tests.json`. Ask Connor for the format of any new test rather
than guessing.

- Chapters 1–3: 45 MCQ, about 20 of them math (including empirical formulas and limiting/excess reactants).
- Chapters 6–7: 36 MCQ × 2.8 + one 7.2-point FRQ.
- Chapters 8–9: 36 MCQ × 3, no FRQ, no MO. Some questions ask for two answers at once, and most of
  Chapter 9 depends on drawing the right Lewis structure.
- **Semester 1 final** (Tue Dec 15, 2026): Chapters 1–10 (the teacher crossed 11–12 off). 60 MCQ × 1.5
  plus FRQs worth 14 (count not given), with approximate per-topic counts that add to 61; the practice exam
  draws 8 basic-chemistry questions instead of 9 to make 60. The teacher's 38 review questions are
  reworded as `apchem-NN-sg-*` questions (two matched existing ones), linked from the review sheet in
  study-guide order.
- **Final notecard:** one 3 × 5 in card. The example is `scripts/final-notecard.html`, printed to the PDF
  and PNGs beside the review sheet by `npm run notecard`. It leaves out anything on the equation sheet or
  periodic table, anything one step from them (M₁V₁ = M₂V₂, 𝓜 = DRT/P, λ = hc/E, Graham's law from equal
  KE), and basics the class knows by then (sig figs, percent yield, ion charges, history experiments).
  Connor asked to keep short reminders anyway: the three bond types, naming ionic and molecular compounds
  and acids, Aufbau/Pauli/Hund, and the empirical formula steps. Ask whether both sides are allowed before
  relying on the back.

## Notes pages

Type up the notes as written, mark fixes with **Correction:** callouts, and add `originals` (see
CONTRIBUTING). Check that each page is really by the named classmate; some uploads have been online sheets.
Strip metadata and resize photos first:

```sh
nix-shell -p imagemagick --run 'magick in.jpg -auto-orient -strip -resize "2000x2000>" -quality 80 out.jpg'
```
