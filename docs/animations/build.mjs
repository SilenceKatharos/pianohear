// Draws every picture of the README, for light and dark pages: node docs/animations/build.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { drawComparison } from './comparison.mjs';
import { drawDelay } from './delay.mjs';
import { drawDemo } from './demo.mjs';
import { drawExpect } from './expect.mjs';
import { drawHero } from './hero.mjs';
import { drawHighlights } from './highlights.mjs';
import { drawKinds } from './kinds.mjs';
import { THEMES } from './stage.mjs';
import { drawChords, drawTable } from './table.mjs';

const PICTURES = { hero: drawHero, bach: (theme) => drawDemo('bach', theme), chopin: (theme) => drawDemo('chopin', theme), delay: drawDelay, expect: drawExpect,
  highlights: (theme) => drawHighlights(theme, 'en'), 'highlights-fr': (theme) => drawHighlights(theme, 'fr'),
  comparison: (theme) => drawComparison(theme, 'en'), 'comparison-fr': (theme) => drawComparison(theme, 'fr') };
const STILL_PICTURES = { // nothing moves in them: one file each
  'comparison-table': (theme) => drawTable(theme, 'en'), 'comparison-table-narrow': (theme) => drawTable(theme, 'en', { narrow: true }),
  'comparison-table-fr': (theme) => drawTable(theme, 'fr'), 'comparison-table-fr-narrow': (theme) => drawTable(theme, 'fr', { narrow: true }),
  'comparison-chords': (theme) => drawChords(theme, 'en'), 'comparison-chords-narrow': (theme) => drawChords(theme, 'en', { narrow: true }),
  'comparison-chords-fr': (theme) => drawChords(theme, 'fr'), 'comparison-chords-fr-narrow': (theme) => drawChords(theme, 'fr', { narrow: true }),
  kinds: (theme) => drawKinds(theme, 'en'), 'kinds-narrow': (theme) => drawKinds(theme, 'en', { narrow: true }),
  'kinds-fr': (theme) => drawKinds(theme, 'fr'), 'kinds-fr-narrow': (theme) => drawKinds(theme, 'fr', { narrow: true }) };
const LIMIT = 300_000; // bytes

const folder = new URL('../images/', import.meta.url);
mkdirSync(folder, { recursive: true });
for (const [name, draw] of Object.entries(PICTURES)) {
  for (const [mode, theme] of Object.entries(THEMES)) {
    const { moving, still } = draw(theme);
    write(`${name}-${mode}.svg`, moving);
    write(`${name}-${mode}-still.svg`, still);
  }
}
for (const [name, draw] of Object.entries(STILL_PICTURES)) {
  for (const [mode, theme] of Object.entries(THEMES)) write(`${name}-${mode}.svg`, draw(theme).still);
}

function write(file, picture) {
  if (picture.length > LIMIT) throw new Error(`${file} is too heavy: ${picture.length} bytes`);
  writeFileSync(new URL(file, folder), picture);
  console.log(`${file}  ${Math.ceil(picture.length / 1000)} kB`);
}
