# Course data

The course structure lives in `src/data/`: one `subjects.json`, and a folder per subject with its
chapters, AP topics, tests, class progress, and past FRQs. Pages are generated from these files, so
updating them updates the site. The build stops on anything that doesn't fit, such as an unknown
topic id or a chapter in two lists, and says which file and field is wrong.

For lessons and questions, see [CONTRIBUTING.md](../CONTRIBUTING.md).

| File | What it holds |
|---|---|
| `subjects.json` | Every class: `id`, `name`, `textbook` (and `textbookUrl` if it's free online), for an AP class `standardsUrl` (the CED PDF), and optionally `chapterWord` and `selfStudy` (see [Adding a subject](#adding-a-subject)) |
| `<subject>/chapters.json` | Textbook chapters, their sections, the CED topics each one teaches, and "not on AP" notes |
| `<subject>/ced.json` | AP units, topics, exam weights, and science practices |
| `<subject>/progress.json` | Chapters the class has finished or is on now, topics it skipped, last year's course |
| `<subject>/tests.json` | Class tests, their handouts, and practice-exam formats |
| `<subject>/textbook-gaps.json` | AP topics the textbook covers thinly, and what to learn elsewhere |
| `<subject>/past-frqs.json` | Released AP FRQs (links only), each part tagged by CED topic and skill |
| `<subject>/reference.json` | The official reference sheet, for the Reference panel and the class's reference page (see [Reference sheet](#reference-sheet)) |
| `<subject>/periodic-table.json` | Elements 1–118 as on the official periodic table (optional; AP Chemistry has one) |

## Class progress

When the class finishes a chapter, add its number to `chapters` in `progress.json`. List the
chapters the class is on now in `current` (optional; a chapter can't be in both):

```json
{ "chapters": [1, 2, 3, 4, 5, 6, 7], "current": [8, 9] }
```

`current` chapters show as "Now in class" on the class home and chapters page. Without `current`,
the first unfinished chapter after the last finished one shows as "Up next". Chapters the class
hasn't reached are left off the home page, and their questions are left out of practice unless a
student picks that chapter.

The AP topic marks follow on their own, because each chapter in `chapters.json` lists the CED
topics it teaches:

```json
{ "number": 6, "title": "Electronic Structure of Atoms", "cedTopics": ["1.5", "1.6", "3.11", "3.12"] }
```

A topic gets a ✓ once every chapter that lists it is finished, and a ◐ (with a note such as
"Started in Ch. 2; continues in Ch. 6.") when only some are.

**Last year's course.** Topics seen in an earlier course go in an optional `lastYear` block:

```json
"lastYear": {
  "course": "Scholars Chemistry",
  "covered": ["3.4", "8.2"],
  "partial": ["3.5"],
  "notes": { "3.5": "kinetic molecular theory, but not Maxwell-Boltzmann distributions." }
}
```

`covered` topics get a ↺ ("seen last year") and `partial` ones a ◐, with the note shown as "Partly
covered in Scholars Chemistry: …". A ✓ replaces either once the topic is finished this year.

**Topics the class skipped.** If the class finished a chapter but skipped one of its AP topics,
list it in `notCovered` with a short note. It then shows "! Skipped in class" instead of a ✓:

```json
"notCovered": { "1.6": "the class skipped photoelectron spectroscopy in Ch. 6–7, so learn it on your own." }
```

The build fails if the topic doesn't exist or none of its chapters is finished yet.

**A mark looks wrong?** Fix the mapping in `chapters.json`, not `progress.json`. For example, if
half-reactions are taught in Ch. 4, remove `"4.9"` from Chapter 20's `cedTopics`. Every CED topic
must be listed by at least one chapter (a unit test checks this), and a chapter's AP unit badges
come from the same list.

## Class tests

Add an entry to `tests.json`:

```json
{ "id": "ch15-test", "title": "Chapter 15 Test", "date": "2026-12-03", "chapters": [15], "sections": [] }
```

Empty `sections` means the whole chapters, and `date` is optional. A `kind: review` lesson in one of
the test's chapters is featured on the test page and the class home, newest chapter first, so a
final's own review sheet comes before those of the chapter tests it covers.

`exclude` (optional) lists question ids in the test's chapters and sections that the test doesn't
cover, such as AP-only material the teacher left out. They're left out of the test page, the "Class
test" practice filter, and the practice exam. The Chapters 8–9 test and the Semester 1 final
exclude the lattice-energy questions this way, and a unit test fails if one of their remaining
questions asks about lattice energy.

`handouts` (optional) lists what students get with the test, such as an equation sheet:

```json
"handouts": [{ "title": "AP Chemistry equation sheet", "url": "https://apcentral.collegeboard.org/media/pdf/ap-chemistry-equations-sheet.pdf" }]
```

`exam` (optional) describes the test's format, so students can take a practice exam drawn fresh
from the question bank. The test page, the class home, and Practice then offer "Take a practice
exam":

```json
"exam": {
  "mcqPoints": 2.8,
  "sections": [
    { "id": "light", "label": "Energy, wavelength, and frequency", "count": 8,
      "match": { "chapters": [6], "sections": ["6.1", "6.2", "6.3", "6.4"] }, "maxCalculations": 3 },
    { "id": "trends", "label": "Periodic trends", "count": 14, "match": { "chapters": [7] } }
  ],
  "extra": 1,
  "frq": { "count": 1, "points": 7.2 }
}
```

- Each section draws `count` multiple-choice questions that `match`: from one of `chapters`, and if
  `sections` is given, tagged with one of those sections. A question counts toward the first
  section it matches.
- `maxCalculations` caps how many of a section's questions can have `calculation: true`, and
  `minCalculations` sets how many must, so a test with "about 20 math questions" can be drawn that
  way. The Chapters 1–3 test uses both.
- `extra` adds that many more multiple-choice questions from any section.
- `frq.count` free-response questions come from the test's chapters, self-scored and scaled to
  `frq.points`.
- Questions sharing a `group` are never drawn together.
- `tentative: true` marks a stand-in format, for a test whose format the teacher hasn't announced.
  The test page and Practice say so. Remove it once the real format is in.

The build stops if a section has fewer matching questions than it draws. For a real test, aim for
at least twice as many, so that two practice exams don't repeat each other. A unit test checks this
for each class test that has an exam.

## Textbook sections

`sections` in `chapters.json` starts empty. Filling it in turns on section checking for that
chapter's lessons and questions:

```json
"sections": [{ "id": "14.1", "title": "Factors That Affect Reaction Rates" }]
```

Copy section numbers and titles from the book itself, not from memory or another edition.
Chapters 1–10 have lists so far. Chapters 1–3 were copied from the 15th edition's table of
contents in Pearson's preview (ISBN 9780137493609). Chapters 4–5 were copied from the table of
contents in the preview of the 15th edition in SI Units (Global Edition, ISBN 9781292407623), whose
Chapter 3 numbering matches the US edition. Chapter 10 was copied from Pearson's table-of-contents PDF
for the 15th edition in SI Units, Expanded Edition (ISBN 9781292408767,
https://pearson.com/en-au/media/vwnd02wq/9781292408767-toc.pdf), whose Chapter 9 list matches the one
here exactly. Check their titles against the US edition when a copy is available.

## Topics the textbook covers thinly

`textbook-gaps.json` (optional) lists AP topics the textbook teaches only briefly (`"thin"`) or not
at all (`"missing"`), and what students should learn elsewhere:

```json
{
  "topics": [
    { "id": "3.13", "coverage": "thin", "book": "A short treatment in Ch. 14.", "learn": "A = εbc and calibration curves." }
  ],
  "other": [
    { "title": "Lab skills", "coverage": "thin", "book": "…", "learn": "…" }
  ]
}
```

These show on the AP topics page, on each listed topic's page, and next to the topic on chapter
pages.

## Past AP FRQs

`past-frqs.json` **links** to College Board's PDFs and never copies question text. Each part is
tagged with the CED topics it tests:

```json
{
  "number": 2,
  "title": "Ascorbic acid (vitamin C)",
  "page": 6,
  "samplesUrl": "https://apcentral.collegeboard.org/media/pdf/ap25-apc-chemistry-q2.pdf",
  "parts": [
    { "label": "A(i)", "points": 1, "cedTopics": ["1.1"], "skills": ["5.F"] },
    { "label": "B(iii)", "points": 1, "cedTopics": ["8.9"], "skills": ["5.F"] }
  ]
}
```

- `page` is where the question starts in the questions PDF, so the link opens on it.
- Take point values from the scoring guidelines. A unit test (`src/lib/frqs.test.ts`) checks each
  exam's question totals against the class's format: 10, 10, 10, 4, 4, 4, 4 for AP Chemistry and
  10, 12, 10, 8 for AP Physics C: Mechanics. Add a class's format there when it gets past FRQs.
- `kind` names the question's type as the exam does ("Long answer", "Mathematical Routines"),
  shown on its card.
- `skills` are CED science-practice codes (listed in `ced.json` under `sciencePractices`). College
  Board publishes them in the scoring commentary or the Chief Reader Report, usually in the fall
  after the exam. Copy theirs and set the exam's `"skillsSource"` to `"official"`; until then, tag
  them yourself and use `"unofficial"`.
- Tag a part with every topic it needs, not every topic it mentions. These tags drive the "pts
  ready" badges and the FRQ lists on topic and practice pages.

When a new exam is released (usually in the summer), add it at the top of `exams`.

## Reference sheet

`reference.json` copies the reference sheet students get on tests or the AP exam. With it, the class
gets a Reference button in the header (and the R shortcut), the side panel, and a `/reference/` page.
Copy the official sheet exactly: every equation, constant, key, and table on it, and nothing that
isn't, not even a helpful legend. Say how the site's layout differs in `differences`, which is shown
under the copy next to a link to the original.

```json
{
  "title": "AP Physics C: Mechanics table of information",
  "givenOn": "the AP exam",
  "official": { "label": "Official exam reference information", "url": "https://…pdf", "differences": "Laid out for screens: …" },
  "sections": [
    { "title": "Constants and conversion factors", "constants": [["Universal gravitational constant", "G = …"]] },
    { "title": "Mechanics", "groups": [{ "equations": ["v_x = v_{x0} + a_x t"], "key": [["a", "acceleration"]] }] },
    { "title": "Geometry and trigonometry", "groups": [{ "label": "Circle", "equations": ["A = \\pi r^2"], "figure": { "file": "circle-arc.svg", "alt": "…" } }] },
    { "title": "Prefixes", "tables": [{ "columns": ["Factor", "Prefix", "Symbol"], "rows": [["$10^{12}$", "tera", "T"]] }] },
    { "intro": "The following conventions are used in this exam.", "notes": ["…"] }
  ]
}
```

- Each section is one box of the official sheet, in the order the site shows them. Leave out `title`
  only where the original box has no heading.
- A section can hold, in display order: `intro` and `notes` (a sentence and bullets), `groups`
  (labelled formulas such as "Circle", or columns that each have their own symbol `key`), `equations`
  with a `key` (and `keyTitle`) and `constants`, then `tables`.
- `"shareRow": true` marks a narrow box (a short list of equations, one small table). Neighbouring
  shareRow boxes sit side by side when they fit, as Vectors, Calculus, and Identities do on the
  physics sheet.
- `givenOn` finishes "What you're given on …" and "On … you get the official one".
- Math is TeX, checked when the site builds. Table cells and headers can hold inline math in `$…$`.
  Leave out `columns` for a table with no header row.
- A group's `figure` is an SVG in `<subject>/reference-figures/`, inlined into the page so it follows
  light and dark mode: draw it in `currentColor` and mark it `aria-hidden`; `alt` describes it.
- A `periodic-table.json` adds a periodic-table tab. `periodicTable` then says where its values come
  from, with its own `differences`.

## Adding a subject

1. Add an entry to `src/data/subjects.json`.
2. Create `src/data/<id>/chapters.json`. The other files are optional. Without a `ced.json`, pages
   don't mention AP topics, AP units, or "not on the AP exam".
3. Add content under `src/content/lessons/<id>/` and `src/content/questions/<id>/`.

Two optional fields in `subjects.json` change the wording (`src/lib/terms.ts`):

- `chapterWord`: what the class calls its chapters, if not "Chapter". AP Physics C: Mechanics uses
  `"Unit"`, because its `chapters.json` lists the CED's seven units rather than textbook chapters.
  Pages then say "Unit 1: Kinematics" and "Unit 1" where AP Chemistry says "Chapter 7: …" and "Ch. 7".
- `selfStudy`: `true` for a class studied on one's own. Progress labels drop "in class" ("Studying
  now" instead of "Now in class", "Covered" instead of "Covered in class").

No code changes are needed. The home page (`/`) lists every class with what it's on now, and each
class has its own home at `/<id>/`. A class gets a Tests, AP topics, or Past FRQs page only when it
has that data (`src/lib/features.ts`), and search inside a class finds only its pages.
`src/lib/features.test.ts` builds a site with a second, minimal class to keep it that way.

## Where the AP Chemistry data came from

**`ced.json`** was checked on 2026-10-08 against the *AP Chemistry Course and Exam Description,
Effective Fall 2024* ([PDF](https://apcentral.collegeboard.org/media/pdf/ap-chemistry-course-and-exam-description.pdf),
file revised June 2026). Unit and topic titles come from the Course at a Glance, exam weights from
the exam weighting table, and the six science practices and 28 skills from the Science Practices
table (pp. 12–13). `"verified"` is still `false`, so the AP topics page says the list hasn't been
checked; set it to `true` once someone has confirmed it.

The current CED differs from the older (2020) topic list:

- Unit titles: Unit 2 is "Compound Structure and Properties", Unit 3 is "Properties of Substances
  and Mixtures", Unit 6 is "Thermochemistry", and Unit 9 is "Thermodynamics and Electrochemistry".
  (The exam weighting table calls Unit 7 "Principles of Equilibrium"; the Course at a Glance says
  "Equilibrium", which is used here.)
- Renamed topics: 1.2 Mass Spectra of Elements, 2.7 VSEPR and Hybridization, 3.1 Intermolecular and
  Interparticle Forces, 3.9 Separation of Solutions and Mixtures, 3.12 Properties of Photons,
  5.9 Pre-Equilibrium Approximation.
- Moved topics: "pH and Solubility" is now 8.11 (was 7.13), and "Free Energy of Dissolution" is now
  9.6 (was 7.14). That leaves Unit 7 with 12 topics and Units 8 and 9 with 11 each, 91 in total.

**`chapters.json`** chapter titles come from Pearson's listing for the 15th edition. Two differ from
older editions: Chapter 3 is "Chemical Reactions and Reaction Stoichiometry" and Chapter 17 is
"Aqueous Equilibria: Buffers, Titrations, and Solubility". The `notOnAP` notes follow the CED's
exclusion statements (for example phase diagrams, colligative properties, Arrhenius-equation
calculations, Kc/Kp conversion, and Lewis acid-base concepts).

**Chapter-to-topic mapping.** Each chapter lists the CED topics it teaches, from comparing each
topic's learning objectives with the chapter contents. Topics taught across several chapters are
listed under each: 1.5 (Ch. 2 and 6), 1.7 (Ch. 7, and Ch. 8 for electronegativity), 1.8 (Ch. 2, 7,
8), 3.7 (Ch. 4 and 13), 3.9 (Ch. 1 and 13), 4.8 (Ch. 4 and 16), and 4.9 (Ch. 4 and 20).
Beer–Lambert (3.13) is under Ch. 14, where the book uses absorbance to measure reaction rates.
Photoelectron spectroscopy (1.6) couldn't be placed with certainty in the 15th edition, so it's
under both Ch. 6 and 7. The class skipped it, so `progress.json` lists it under `notCovered`.

**`textbook-gaps.json`** lists 1.4, 1.6, 3.9, 3.11, 3.13, 4.4, 6.3, 9.4, 9.7, and lab skills.

**`progress.json`**'s `lastYear` block records what the class covered in Scholars Chemistry, from
the owner's answers on 2026-10-09: fully 3.4, 4.8, 8.1, 8.2, 9.1, 9.2, and 9.3, and partly 1.5,
3.5, 8.3, and 8.5.

**`past-frqs.json`** links the released FRQs for 2023–2026, the years AP Central currently hosts
(older URLs redirect to a general page). Each of the 169 parts was tagged on 2026-10-09 by reading
the questions and scoring guidelines against the CED, with point values from the scoring
guidelines. Sample responses exist for 2023–2025, and the posted 2026 exam is Version J for
questions 2, 3, and 6. The topic tags are judgment calls, so spot-check the ones you use.

The skills are College Board's own for 2023 and 2024 (scoring commentaries) and 2025 (Chief Reader
Report). The 2026 skills are our own, modeled on how earlier years label similar parts, and the site
shows them as "our labels". Replace them when the 2026 Chief Reader Report is published.

## Where the AP Physics C: Mechanics data came from

**`ced.json`** was read on 2026-12-22 from the *AP Physics C: Mechanics Course and Exam Description,
Effective Fall 2024* ([PDF](https://apcentral.collegeboard.org/media/pdf/ap-physics-c-mechanics-course-and-exam-description.pdf),
updated summer 2026). Unit and topic titles come from the Course at a Glance and the topic pages, the
exam weights from the multiple-choice Exam Weighting table, and the three science practices and ten
skills from the Science Practices table. There are 7 units and 41 topics. `"verified"` is `false`.

**`chapters.json`** has one entry per AP unit (chapters 1–7 are Units 1–7), with that unit's topics as
both its `sections` and its `cedTopics`, so every topic maps to exactly one chapter. The OpenStax
textbook's chapters don't line up with the units (kinematics is spread over its Chapters 2–4), so each
lesson lists its OpenStax sections in `bookSections` (shown as "Textbook §5.3, §6.1" on the lesson and
in lesson lists) and links them under `resources`. Unit 1's `notOnAP` note comes
from the 1.5 boundary statement: Mechanics analyzes motion quantitatively in two dimensions only. Unit
2's notes come from the boundary statements for 2.2 (no force components on free-body diagrams), 2.6
(no proof of the shell theorem), 2.8 (springs only in series or only in parallel), and 2.10 (no Kepler's
first or second law). Unit 3's note combines the boundary statements for 3.2 and 3.4: only transfers of
mechanical energy are assessed, though students should know that nonconservative forces dissipate it as
thermal energy or sound.

**`progress.json`** lists Unit 1 as finished and Units 2 and 3 as `current`. The course is self-studied (`selfStudy` in
`subjects.json`), so "current" is what the site's owner is working through. There's no `tests.json`
(no class tests).

**`reference.json`** was copied on 2026-12-27 from College Board's *AP Physics C: Mechanics Exam
Reference Information* ([PDF](https://apcentral.collegeboard.org/media/pdf/ap-physics-c-mechanics-equations-sheet.pdf),
the sheet for the 2027 exam, last revised September 2026), checked against the "Table of Information:
Equations" in the CED appendix, which matches it. Its boxes are in the site's order, not the sheet's:
the constants, Mechanics, geometry, vectors, calculus, and identities come first, and the trig, prefix,
and unit tables and the exam conventions from the sheet's first page come last, so the equations are
near the top of the narrow panel. The circle and right-triangle diagrams are redrawn as
`reference-figures/*.svg`. There's no periodic table.

**`past-frqs.json`** links the 2025 and 2026 exams, the two written for the current course framework
(four questions: Mathematical Routines, Translation Between Representations, Experimental Design and
Analysis, and Qualitative/Quantitative Translation, worth 10, 12, 10, and 8). AP Central also hosts the
2024 exam, in two sets with three 15-point questions each, written for the earlier framework; it isn't
listed, partly because the past-FRQ pages key exams by year alone. Point values come from the scoring
guidelines' point labels. Topic tags were assigned on 2026-12-22 by reading each part against the CED,
using the 2025 Chief Reader Report's topic references as a check. College Board hasn't published
science-practice labels for these exams, so the skills are our own (`"skillsSource": "unofficial"`).
