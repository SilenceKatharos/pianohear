import { DETECTORS, chordRows, closeLegend, describe, describeChords, legend, rows } from './comparison-rows.mjs';
import { Stage, gradient, n, text, widthOf } from './stage.mjs';

const GOLD_INK = '#2b1c05';
const FAMILY = 'pianohear ';

/** The table of the comparison. */
export const drawTable = (theme, language, options) => draw(theme, language, { lines: rows(language), title: describe(language), ...options });

/** Notes alone and whole chords, live. */
export const drawChords = (theme, language, options) => draw(theme, language, { lines: chordRows(language), title: describeChords(language), close: closeLegend(language), ...options });

/** The best of each row, whoever it is, sits on gold; those too close to it to call have a gold outline; everything else is neutral. */
function draw(theme, language, { lines, title, close, narrow = false }) {
  const look = narrow
    ? { width: 720, label: 34, note: 28, value: 38, best: 45, name: 27, head: 96, row: 138, plain: 128, section: 72, pill: 60 }
    : { width: 1060, label: 34, note: 27, value: 35, best: 44, name: 28, head: 104, row: 88, plain: 72, section: 64, pill: 60 };
  const start = narrow ? 0 : 325; // on a phone, the label goes above its row and the four columns take the whole width
  const column = (look.width - start) / DETECTORS.length;
  const center = (i) => start + (i + 0.5) * column;
  const tall = ({ section, note }) => (section ? look.section : note ? look.row : look.plain);
  const tops = lines.map((_, i) => look.head + lines.slice(0, i).reduce((sum, line) => sum + tall(line), 0));
  const end = tops.at(-1) + tall(lines.at(-1));
  const foot = close && narrow ? 118 : 74;
  const height = end + foot;
  const stage = new Stage({ width: look.width, height, seconds: 1, poster: 0, theme, title });
  stage.define(gradient('gold', [[0, theme.brass[0]], [1, '#d9ae5f']]));

  const pill = (x, y, width, tall) => `<rect x="${n(x - width / 2)}" y="${n(y - tall / 2)}" width="${n(width)}" height="${tall}" rx="${tall / 2}" fill="url(#gold)" stroke="${theme.brass[1]}" stroke-width="2"/>`;
  const outline = (x, y, width, tall) => `<rect x="${n(x - width / 2)}" y="${n(y - tall / 2)}" width="${n(width)}" height="${tall}" rx="${tall / 2}" fill="none" stroke="${theme.brass[1]}" stroke-width="3"/>`;
  const cell = ({ text: content, best, close: near }, i, y) => {
    const size = best ? look.best : look.value;
    const wide = widthOf(content, size);
    if (wide + (best ? 22 : 8) > column) throw new Error(`"${content}" does not fit in its column`);
    const attributes = best ? `fill="${GOLD_INK}" stroke="${GOLD_INK}" stroke-width="4" stroke-linejoin="round"` : `fill="${theme.quiet}"`;
    const written = text(content, center(i), y + 0.35 * size, size, { anchor: 0.5, attributes });
    const width = Math.min(column - 6, Math.max(wide + 44, 104));
    return best ? `${pill(center(i), y, width, look.pill)}${written}` : near ? `${outline(center(i), y, width, look.pill - 6)}${written}` : written;
  };
  const body = lines.map(({ section, label, note, cells }, i) => {
    const top = tops[i];
    if (section) return `<path d="M0 ${top}H${look.width}" stroke="${theme.faint}" stroke-width="3"/>\n${text(section, 4, top + look.section - 20, 34, { attributes: `fill="${theme.quiet}"` })}`;
    const rule = `<path d="M0 ${top}H${look.width}" stroke="${theme.faint}" stroke-width="${i ? 1.5 : 3}"/>`;
    if (!narrow && Math.max(widthOf(label, look.label), widthOf(note, look.note)) > start) throw new Error(`"${label}" is too wide`);
    const words = narrow
      ? [text(label, 4, top + 42, look.label, { attributes: `fill="${theme.ink}"` }), note && text(note, 4 + widthOf(label, look.label) + 16, top + 42, look.note, { attributes: `fill="${theme.quiet}"` })]
      : [text(label, 4, top + (note ? 39 : 48), look.label, { attributes: `fill="${theme.ink}"` }), note && text(note, 4, top + 70, look.note, { attributes: `fill="${theme.quiet}"` })];
    const middle = top + (narrow ? 92 : tall(lines[i]) / 2);
    return [rule, ...words.filter(Boolean), ...cells.map((value, j) => cell(value, j, middle))].join('\n');
  });
  // The sizes of pianohear stand side by side under one name, joined by a line of its color.
  const own = DETECTORS.filter((name) => name.startsWith(FAMILY));
  const names = DETECTORS.map((name, i) => text(name.replace(FAMILY, ''), center(i), look.head - 20, look.name, { anchor: 0.5, attributes: `fill="${theme.ink}"` }));
  names.push(text(FAMILY.trim(), start + own.length * column / 2, look.head - 64, look.name + 5, { anchor: 0.5, attributes: `fill="${theme.ink}"` }),
    `<path d="M${n(start + 10)} ${look.head - 51}H${n(start + own.length * column - 10)}" stroke="${theme.note}" stroke-width="4" stroke-linecap="round"/>`);
  const key = legend(language);
  const [beside, below] = narrow ? [38, end + 86] : [86 + widthOf(key, 28) + 74, end + 42]; // where the second mark goes
  return stage.render(`${names.join('\n')}
${body.join('\n')}
<path d="M0 ${end}H${look.width}" stroke="${theme.faint}" stroke-width="3"/>
${pill(38, end + 42, 68, 32)}
${text(key, 86, end + 52, narrow ? 30 : 28, { attributes: `fill="${theme.quiet}"` })}${close ? `\n${outline(beside, below, 68, 30)}\n${text(close, beside + 48, below + 10, narrow ? 30 : 28, { attributes: `fill="${theme.quiet}"` })}` : ''}`);
}
