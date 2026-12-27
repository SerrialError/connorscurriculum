# CLAUDE.md

A free AP study site, https://connorscurriculum.com/: lessons, practice questions, practice exams, and past
FRQs for **AP Chemistry** (Connor's class, with classmates' notes) and **AP Physics C: Mechanics** (Connor
self-studies it). Connor (GitHub `SerrialError`) owns it, asks for most changes, and reviews every PR.

Read what applies to the task: [CONTRIBUTING.md](CONTRIBUTING.md) for lesson and question formats,
[docs/data.md](docs/data.md) for course data, the class's notes before any content work
([AP Chemistry](docs/classes/apchem.md), [AP Physics C: Mechanics](docs/classes/apphysc-mech.md)), and
[docs/hosting.md](docs/hosting.md) for deploys, DNS, and the Worker.

Work every number. Don't guess what a source says: open it. If a later session should know something, add
it here or to the class notes, never to Claude's memory folder.

## Commands

Node comes from devenv and isn't on the plain PATH. Run through direnv (`direnv allow` once per worktree):
`direnv exec . npm run check`.

```sh
npm run check            # astro check + vitest
npm run build            # build + Pagefind; checkTags (lib/validate.ts) checks every tag against src/data/
npm run perf -- --check  # page-speed budgets after a build (what CI runs)
npx vitest run <file>    # one test file
npx astro dev --port 4321 --host localhost   # dev server, in the background
```

Run check and build before every commit that touches content or code. Run perf before and after adding
client JS, page data, or a page; CI fails on size, ready-time ratio, or layout shift. Compare with main via
`PERF_DIST=<main's dist> npm run perf`, and add heavy new pages to `perf-budgets.json`.

The dev server doesn't survive a session restart. `curl -sI` it before giving Connor a link, always as
`http://localhost:4321/...` (never `127.0.0.1`). Restart it after adding images or when a page looks stale
(old figures, a blank 3D viewer).

## Working

- Work in a `git worktree` off an up-to-date `origin/main`. Connor's main checkout may have uncommitted
  edits; leave them alone. Commit only your files.
- One PR per change, based on `main`. **Avoid stacked PRs**; they've gone wrong three times. If one truly
  depends on another, tell Connor the merge order, ask for **Create a merge commit**, confirm the next PR
  targets `main` after each merge, and never delete branches by hand (the repo auto-deletes them).
- `main` needs the `build` check, and only a push to `main` deploys. PRs get no hosted preview, so give
  localhost links. After a merge, confirm the deploy before saying the site is updated.
- PR descriptions follow the recent ones (#43, #44): what changed and why, **before/after screenshots
  with the changed parts boxed in red**, review grades with reasoning, checks run, and local test steps.
  Screenshots go on the `pr-assets` branch under `prNN/`, linked with `raw.githubusercontent.com` URLs.
- Review loop: each round, a fresh subagent (never the one that did the work) grades it out of 10, without
  being told a target. For
  substantial UX work, loop until 9/10. For content, a few rounds.
- Check UI changes in the T3 preview browser (headless `chromium` if it's broken) at 390 px, 1280 px, and
  **2560×1440** (Connor's monitor; layouts have looked squished there), light and dark. Before screenshots,
  set every `img.loading = "eager"` (lesson figures lazy-load blank) and wait for page scripts.
- UX first, then UI, then code quality, all judged. Reuse existing modules; no dead code or one-off hacks.

## Code

- **Multi-class.** Nothing may assume AP Chemistry or one class. `lib/features.ts` decides a class's pages
  from its data (tested against the two-class fixture in `lib/fixtures/`). `/` is a dashboard of classes
  even with one class; don't redirect it. Never hard-code "Chapter", "Ch.", or "in class": take them from
  `data.terms` (`lib/terms.ts`; the practice island gets them as `course.terms`).
- Content schemas are in `src/content.config.ts`; the questions loader rejects duplicate ids.
- Build internal links with `url()` from `lib/content.ts` (base path, trailing slashes).
- Practice ships no Markdown or KaTeX: question HTML is pre-rendered (`lib/practice/build.ts`) and fetched
  per chapter from `pages/[subject]/practice/questions/[chapter].json.ts`; the page carries only metadata,
  as one JSON string. Filters live in the URL (`lib/practice/url.ts`) and must never start a set by
  themselves. "Find a question" (`lib/practice/search.ts`) fetches every question's plain text from
  `pages/[subject]/practice/search.json.ts` the first time a student types, never with the page.
- 3D viewers (`components/molecule/`, three.js) release their WebGL context off screen; pages with many
  shapes use flat SVGs (`lib/svg-model.ts`). New client libraries go in `vite.optimizeDeps`.
- A new MDX component goes in `pages/[subject]/lessons/[slug].astro`, the editor preview
  (`lib/lesson-preview.ts`), the CMS body hint (`lib/cms.ts`), and CONTRIBUTING's components table.
- Tests sit next to their modules. Add or update one with any logic change.
- `text-joins` fails the build when template text runs together ("yet.See"); put `{' '}` between.
- Whatever a browser `<script>` imports ships to the client: importing a helper that pulls in KaTeX once
  added 260 kB to every page. Keep build-only code out of client imports.
- **Site-wide scripts** (header, reference panel) stay small and self-contained. A dynamic `import()` in one
  pulled in a 228 kB chunk, and a shared module became a late chunk (~100 ms on a phone).

## Content

- Scope is the class's CED, plus AP Chemistry's class tests. Delete anything on neither; never keep it with
  a "not on AP" note.
- Never state what a textbook says from memory. Ask Connor for a photo, or say it's unverified.
- Copies of official documents (equation sheets, periodic table) match the original exactly, with nothing
  added, not even a legend. Where the layout differs, link the original.
- Verify every outside link and every claim in its `why` by fetching it. Khan Academy and PhET
  `/simulations/` pages need `chromium --headless=new --dump-dom URL`. Video titles, lengths, and timestamps
  come from the watch page; captions are blocked, so don't describe a video beyond those and its description.
- Credit only creators you can verify. Material with no findable creator stays off the site.
- Questions: many per topic, four choices, distractors as long as the answer (`choice-balance.test.ts`
  fails otherwise), explanations that name each distractor's mistake, honest `difficulty` with plenty of
  3s, a shared `group` when one question gives another away, and no repeats of a lesson's worked example.
  Recompute the key after any edit. Physics C questions nearly all need calculus (see its notes).
- Edit YAML with Edit or careful splicing. A JS `replace()` whose replacement held `$'` or `$&` once
  duplicated half a file. After scripted edits, check the question count and build.
- Lessons are as visual as possible: diagrams, and charts over dense tables. Figure files go in the lesson
  folder. If a script in `scripts/` makes a figure, keep the script current (rerunning a stale one once
  overwrote a fixed figure). Escape `<` in SVG text.
- Writing (site, lessons, PRs): plain, specific, calm. No AI tells ("Let's dive in", "Mistakes that cost
  points", cheerful filler, em-dash rhythm). Use the site's names: "AP topics", "Class only", "practice exam".
