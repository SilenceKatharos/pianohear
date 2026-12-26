import { DETECTORS, describe, legend, rows } from './comparison-rows.mjs';
import { Stage, gradient, n, text, widthOf } from './stage.mjs';

const GOLD_INK = '#2b1c05';

/** The table of the comparison. The best of each row, whoever it is, sits on gold; everything else is neutral. */
export function drawTable(theme, language, { narrow = false } = {}) {
  const lines = rows(language);
  const look = narrow
    ? { width: 720, label: 34, note: 28, value: 39, best: 46, name: 32, head: 64, row: 138, pill: 60 }
    : { width: 1000, label: 33, note: 26, value: 34, best: 43, name: 33, head: 70, row: 86, pill: 58 };
  const start = narrow ? 0 : 312; // on a phone, the label goes above its row and the four columns take the whole width
  const column = (look.width - start) / DETECTORS.length;
  const center = (i) => start + (i + 0.5) * column;
  const height = look.head + lines.length * look.row + 74;
  const stage = new Stage({ width: look.width, height, seconds: 1, poster: 0, theme, title: describe(language) });
  stage.define(gradient('gold', [[0, theme.brass[0]], [1, '#d9ae5f']]));

  const pill = (x, y, width, tall) => `<rect x="${n(x - width / 2)}" y="${n(y - tall / 2)}" width="${n(width)}" height="${tall}" rx="${tall / 2}" fill="url(#gold)" stroke="${theme.brass[1]}" stroke-width="2"/>`;
  const cell = ({ text: content, best }, i, y) => {
    const size = best ? look.best : look.value;
    const [figure, unit = ''] = content.split(' ');
    const small = 0.68 * size; // units are written smaller than figures
    const gap = unit ? 0.2 * size : 0;
    const wide = widthOf(figure, size) + gap + widthOf(unit, small);
    if (wide + (best ? 22 : 8) > column) throw new Error(`"${content}" does not fit in its column`);
    const attributes = best ? `fill="${GOLD_INK}" stroke="${GOLD_INK}" stroke-width="4" stroke-linejoin="round"` : `fill="${theme.quiet}"`;
    const left = center(i) - wide / 2;
    const written = [text(figure, left, y + 0.35 * size, size, { attributes }), unit && text(unit, left + wide - widthOf(unit, small), y + 0.35 * size, small, { attributes })].join('');
    return best ? `${pill(center(i), y, Math.min(column - 6, Math.max(wide + 44, 104)), look.pill)}${written}` : written;
  };
  const body = lines.map(({ label, note, cells }, i) => {
    const top = look.head + i * look.row;
    const rule = `<path d="M0 ${top}H${look.width}" stroke="${theme.faint}" stroke-width="${i ? 1.5 : 3}"/>`;
    const words = narrow
      ? [text(label, 4, top + 42, look.label, { attributes: `fill="${theme.ink}"` }), text(note, 4 + widthOf(label, look.label) + 16, top + 42, look.note, { attributes: `fill="${theme.quiet}"` })]
      : [text(label, 4, top + 39, look.label, { attributes: `fill="${theme.ink}"` }), text(note, 4, top + 70, look.note, { attributes: `fill="${theme.quiet}"` })];
    const middle = top + (narrow ? 92 : look.row / 2);
    return [rule, ...words, ...cells.map((value, j) => cell(value, j, middle))].join('\n');
  });
  const names = DETECTORS.map((name, i) => text(name, center(i), look.head - 24, look.name, { anchor: 0.5, attributes: `fill="${theme.ink}"` }));
  const end = height - 74;
  const key = legend(language);
  return stage.render(`${names.join('\n')}
${body.join('\n')}
<path d="M0 ${end}H${look.width}" stroke="${theme.faint}" stroke-width="3"/>
${pill(38, end + 42, 68, 32)}
${text(key, 86, end + 52, narrow ? 30 : 28, { attributes: `fill="${theme.quiet}"` })}`);
}
