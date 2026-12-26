import { readFileSync } from 'node:fs';
import { Stage, gradient, n, text } from './stage.mjs';

const { live, whole } = JSON.parse(readFileSync(new URL('../comparison.json', import.meta.url))).original;
const WORDS = {
  en: {
    live: 'Live, 0.25 s after each note', liveNote: 'only the sound already past', whole: 'Whole recording', wholeNote: 'the sound that follows is allowed', decimal: '.',
    title: (l, w) => `F1 scores of pianohear, in two sizes, and of three other detectors on an upright piano, from 0 to 100. Live: ${l}. Whole recording: ${w}.`,
  },
  fr: {
    live: 'En direct, 0,25 s après la note', liveNote: 'seulement le son déjà passé', whole: 'Enregistrement entier', wholeNote: 'la suite du son est permise', decimal: ',',
    title: (l, w) => `Scores F1 de pianohear, en deux tailles, et de trois autres détecteurs sur un piano droit, de 0 à 100. En direct : ${l}. Enregistrement entier : ${w}.`,
  },
};
const SECONDS = 14;
const BAR = { from: 374, to: 850, thickness: 24 };
const GLINT = 150; // width of the light that passes along the bars: the figures themselves never move
const ROW = 62;
const HEAD = 116;
const PANEL = HEAD + Object.keys(live).length * ROW + 34;

/** Two rankings on the same scale, which starts at 0: live, then with the whole recording. */
export function drawComparison(theme, language) {
  const words = WORDS[language];
  const number = (value) => value.toFixed(1).replace('.', words.decimal);
  const ranked = (scores) => Object.entries(scores).sort(([, a], [, b]) => b.f1 - a.f1);
  const list = (scores) => ranked(scores).map(([name, { f1 }]) => `${name} ${number(f1)}`).join(', ');
  const height = 2 * PANEL + 10;
  const stage = new Stage({ width: 1000, height, seconds: SECONDS, poster: 6, theme, title: words.title(list(live), list(whole)) });
  stage.define(gradient('glint', [[0, '#fff', 0], [0.5, '#fff', 0.4], [1, '#fff', 0]], { horizontal: true }));
  const at = (score) => BAR.from + (BAR.to - BAR.from) * score / 100;

  const panel = (scores, title, note, top, start) => {
    const rows = ranked(scores).map(([name, { f1, low, high }], i) => {
      const y = top + HEAD + i * ROW;
      const own = name.startsWith('pianohear'); // both sizes share the color of the family
      const length = at(f1) - BAR.from;
      const id = `b${n(top)}-${i}`;
      stage.define(`<clipPath id="${id}"><rect x="${BAR.from}" y="${y}" width="${n(length)}" height="${BAR.thickness}"/></clipPath>`);
      const begins = start + 0.15 * i;
      const passes = stage.animate('x', [[0, -GLINT], [begins, -GLINT], [begins + 1.6, length], [SECONDS - 0.02, length], [SECONDS - 0.01, -GLINT]]);
      const middle = y + BAR.thickness / 2;
      const range = `<path d="M${n(at(low))} ${middle}H${n(at(high))}M${n(at(low))} ${middle - 9}V${middle + 9}M${n(at(high))} ${middle - 9}V${middle + 9}" stroke="${theme.ink}" stroke-width="3" fill="none"/>`;
      return `<rect x="${BAR.from}" y="${y}" width="${BAR.to - BAR.from}" height="${BAR.thickness}" fill="${theme.track}"/>
<g clip-path="url(#${id})"><rect x="${BAR.from - 10}" y="${y}" width="${n(length + 10)}" height="${BAR.thickness}" rx="5" fill="${own ? theme.note : theme.other}"/><rect ${passes} x="${BAR.from}" y="${y}" width="${GLINT}" height="${BAR.thickness}" fill="url(#glint)"/></g>
${range}
${text(name, BAR.from - 20, y + 24, own ? 38 : 37, { anchor: 1, attributes: `fill="${own ? theme.ink : theme.quiet}"` })}
${text(number(f1), 996, y + 26, own ? 46 : 40, { anchor: 1, attributes: `fill="${own ? theme.ink : theme.quiet}"` })}`;
    });
    const bottom = top + HEAD + rows.length * ROW - 8;
    return `${text(title, 2, top + 40, 42, { attributes: `fill="${theme.ink}"` })}
${text(note, 2, top + 80, 33, { attributes: `fill="${theme.quiet}"` })}
${rows.join('\n')}
${text('0', BAR.from, bottom + 22, 30, { attributes: `fill="${theme.quiet}"` })}
${text('100', BAR.to, bottom + 22, 30, { anchor: 1, attributes: `fill="${theme.quiet}"` })}`;
  };
  return stage.render(`${panel(live, words.live, words.liveNote, 0, 0.3)}
${panel(whole, words.whole, words.wholeNote, PANEL + 10, 1)}`);
}
