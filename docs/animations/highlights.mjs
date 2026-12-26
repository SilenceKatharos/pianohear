import { readFileSync, statSync } from 'node:fs';
import { Stage, gradient, n, text, widthOf } from './stage.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const { original: { live: SCORES }, delay: DELAY } = read('../comparison.json');
const SINGLE = [5743, 5769]; // single notes found when listening freely: see "How well it works"
if (Object.values(SCORES).some(({ f1 }) => f1 > SCORES['pianohear standard'].f1)) throw new Error('pianohear is no longer ahead: write the captions again.');

const FIGURES = {
  score: SCORES['pianohear standard'].f1.toFixed(1),
  delay: DELAY.original.toFixed(2),
  size: (statSync(new URL('../../models/standard/weights.bin', import.meta.url)).size / 1e6).toFixed(1),
  single: (100 * SINGLE[0] / SINGLE[1]).toFixed(1),
};
const WORDS = {
  en: [
    [FIGURES.score, 'live F1 score, ahead', 'of ByteDance, Transkun', 'and Basic Pitch'],
    [`${FIGURES.delay} s`, 'usual delay', 'on real piano music,', 'good recordings'],
    [`${FIGURES.size} MB`, 'standard model, on', 'your device, no server'],
    [`${FIGURES.single}%`, 'of single notes found,', 'listening freely'],
  ],
  fr: [
    [FIGURES.score, 'en direct (F1), devant', 'ByteDance, Transkun', 'et Basic Pitch'],
    [`${FIGURES.delay} s`, 'de délai habituel', 'sur de la vraie musique,', 'bons enregistrements'],
    [`${FIGURES.size} Mo`, 'modèle standard, sur', "l'appareil, sans serveur"],
    [`${FIGURES.single} %`, 'des notes seules', 'en écoute libre'],
  ].map(([figure, ...rest]) => [figure.replace('.', ','), ...rest]),
};
const WIDTH = 1000;
const TILE = { width: WIDTH / 2, margin: 34 };
const ROWS = [292, 248]; // the first has one more line
const HEIGHT = ROWS[0] + ROWS[1];
const SECONDS = 12;
const LIGHT = 420; // width of the reflection that passes on the lacquer

/** The four figures to remember, two by two so that they stay readable on a phone. The figures never move. */
export function drawHighlights(theme, language) {
  const tiles = WORDS[language];
  const stage = new Stage({ width: WIDTH, height: HEIGHT, seconds: SECONDS, poster: SECONDS - 1, theme, title: tiles.map((lines) => lines.join(' ')).join('. ') });
  stage.define(gradient('case', [[0, theme.lacquer[0]], [0.16, theme.lacquer[1]], [1, theme.lacquer[2]]]));
  stage.define(gradient('sheen', [[0, '#fff', 0], [0.5, '#fff', 0.09], [1, '#fff', 0]], { horizontal: true }));
  stage.define(`<clipPath id="panel"><rect x="2" y="2" width="${WIDTH - 4}" height="${HEIGHT - 4}" rx="14"/></clipPath>`);
  const passes = stage.animate('x', [[0, -LIGHT - 150], [0.6, -LIGHT - 150], [3.4, WIDTH + 150], [SECONDS - 0.02, WIDTH + 150], [SECONDS - 0.01, -LIGHT - 150]]);
  const tile = ([figure, first, ...others], i) => {
    const x = (i % 2) * TILE.width + TILE.margin;
    const y = i < 2 ? 0 : ROWS[0];
    const line = (content, below, size, color) => {
      const room = TILE.width - 1.5 * TILE.margin;
      if (widthOf(content, size) > room) throw new Error(`"${content}" is too wide by ${n(widthOf(content, size) - room)}`);
      return text(content, x, y + below, size, { attributes: `fill="${color}"` });
    };
    return [line(figure, 114, 104, '#ff9a2e'), line(first, 176, 42, '#f7f4ec'), ...others.map((content, j) => line(content, 220 + 43 * j, 39, '#c4bbae'))].join('\n');
  };
  return stage.render(`<rect x="1" y="1" width="${WIDTH - 2}" height="${HEIGHT - 2}" rx="15" fill="url(#case)" stroke="${theme.rim}" stroke-width="2"/>
<g clip-path="url(#panel)"><g transform="skewX(-14)"><rect ${passes} width="${LIGHT}" height="${HEIGHT}" fill="url(#sheen)"/></g></g>
<path d="M${TILE.width} 34V${ROWS[0] - 22}M${TILE.width} ${ROWS[0] + 34}V${HEIGHT - 26}M${TILE.margin} ${ROWS[0] + 4}H${WIDTH - TILE.margin}" stroke="${theme.brass[1]}" stroke-opacity="0.45" stroke-width="2"/>
${tiles.map(tile).join('\n')}`);
}
