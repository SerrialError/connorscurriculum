#!/usr/bin/env node
// Prints the example Semester 1 final notecard (scripts/final-notecard.html) with headless Chrome:
// a two-page 5 × 3 in PDF in public/, and a PNG of each side for the final's review sheet.
//   npm run notecard                     (CHROME=/path/to/chrome to pick a browser)
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = join(import.meta.dirname, '..');
const page = pathToFileURL(join(import.meta.dirname, 'final-notecard.html')).href;
const lesson = join(ROOT, 'src/content/lessons/apchem/10-semester-1-final-review');
const pdf = join(ROOT, 'public/apchem/semester-1-final-notecard.pdf');

const findChrome = () => {
  if (process.env.CHROME) return process.env.CHROME;
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    try {
      return execFileSync('which', [name], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {}
  }
  throw new Error('No Chrome or Chromium found. Set CHROME=/path/to/chrome.');
};
const chrome = findChrome();
const run = (...args) => execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', ...args], { stdio: 'ignore' });

run('--no-pdf-header-footer', `--print-to-pdf=${pdf}`, page);
// 5 × 3 in is 480 × 288 CSS px; scale 4 gives a sharp 1920 × 1152 image. #back hides the front.
for (const side of ['front', 'back']) {
  run('--window-size=480,288', '--force-device-scale-factor=4', `--screenshot=${join(lesson, `notecard-${side}.png`)}`, `${page}#${side}`);
}
console.log(`Wrote ${pdf} and notecard-front.png, notecard-back.png in ${lesson}`);
