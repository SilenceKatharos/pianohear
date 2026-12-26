import { readFileSync } from 'node:fs';
import { Stage, n, text, widthOf } from './stage.mjs';

const RESULTS = JSON.parse(readFileSync(new URL('../results-by-kind.json', import.meta.url)));
const COLUMNS = [['free', 'standard'], ['free', 'small'], ['known', 'standard'], ['known', 'small']];
const KINDS = ['one note', 'chord of 2', 'chord of 3', 'chord of 4', 'two hands', 'wrong note noticed', 'right step with a wrong note reported'];
const WORDS = {
  en: {
    modes: ['Listening freely', 'Score known'], number: (value) => `${value}%`, colon: ': ', then: '; ',
    rows: [['One note', ''], ['Chord of 2 notes', ''], ['Chord of 3 notes', ''], ['Chord of 4 notes', ''], ['Two hands', ''], ['Wrong notes', 'noticed'], ['False alarms', 'lowest is best']],
    title: 'What each model gets right, in % of the times it was played. A chord counts only when every note is found.', legend: 'A chord counts only when all its notes are found.',
  },
  fr: {
    modes: ['En écoute libre', 'Partition connue'], number: (value) => `${value.replace('.', ',')} %`, colon: ' : ', then: ' ; ',
    rows: [['Une note', ''], ['Accord de 2 notes', ''], ['Accord de 3 notes', ''], ['Accord de 4 notes', ''], ['Deux mains', ''], ['Fausses notes', 'repérées'], ['Fausses alertes', 'le plus bas gagne']],
    title: "Ce que chaque modèle réussit, en % des fois où c'était joué. Un accord ne compte que si toutes ses notes sont trouvées.", legend: 'Un accord compte si toutes ses notes sont trouvées.',
  },
};

/** One line for each kind of playing: `cells` follows the four columns, with the share in % and the counts behind it. */
export function kinds(language) {
  return KINDS.map((kind, i) => {
    const [label, note] = WORDS[language].rows[i];
    const cells = COLUMNS.map(([mode, model]) => {
      const [times, of] = RESULTS[mode][model][kind];
      return { share: times / of, times, of, text: WORDS[language].number(times === of ? '100' : (100 * times / of).toFixed(1)) };
    });
    return { label, note, cells };
  });
}

export function describeKinds(language) {
  const { title, modes, colon, then } = WORDS[language];
  const lines = kinds(language).map(({ label, note, cells: [a, b, c, d] }) =>
    `${label}${note && ` (${note})`}${colon}${modes[0].toLowerCase()}, standard ${a.text}, small ${b.text}${then}${modes[1].toLowerCase()}, standard ${c.text}, small ${d.text}.`);
  return [title, ...lines].join(' ');
}

/** What the two models get right: a figure and a bar from 0 to 100% for each kind of playing. */
export function drawKinds(theme, language, { narrow = false } = {}) {
  const words = WORDS[language];
  const lines = kinds(language);
  const look = narrow
    ? { width: 720, label: 34, note: 28, value: 41, head: 112, row: 134, legend: 28 }
    : { width: 1060, label: 34, note: 27, value: 38, head: 112, row: 86, legend: 28 };
  const start = narrow ? 0 : 325;
  const gap = 26; // between the two ways of listening
  const column = (look.width - start - gap) / COLUMNS.length;
  const left = (i) => start + i * column + (i > 1 ? gap : 0) + 8;
  const bar = { width: column - 16, height: 14 };
  const end = look.head + lines.length * look.row;
  const stage = new Stage({ width: look.width, height: end + 58, seconds: 1, poster: 0, theme, title: describeKinds(language) });
  if (widthOf(words.legend, look.legend) > look.width - 8) throw new Error('The legend is too long');
  const ink = `fill="${theme.ink}"`;
  const quiet = `fill="${theme.quiet}"`;

  const body = lines.map(({ label, note, cells }, i) => {
    const top = look.head + i * look.row;
    const strong = i === 0 || i === 5; // below: the mistakes
    const words = narrow
      ? [text(label, 4, top + 40, look.label, { attributes: ink }), note && text(note, 20 + widthOf(label, look.label), top + 40, look.note, { attributes: quiet })]
      : [text(label, 4, top + (note ? 39 : 54), look.label, { attributes: ink }), note && text(note, 4, top + 70, look.note, { attributes: quiet })];
    const drawn = cells.map((cell, j) => {
      const base = top + (narrow ? 86 : 48);
      const y = base + 14;
      if (widthOf(cell.text, look.value) > bar.width) throw new Error(`"${cell.text}" does not fit in its column`);
      const length = Math.max(3, cell.share * bar.width);
      return `${text(cell.text, left(j), base, look.value, { attributes: ink })}
<rect x="${n(left(j))}" y="${y}" width="${n(bar.width)}" height="${bar.height}" fill="${theme.track}"/>
<path d="${tipped(left(j), y, length, bar.height)}" fill="${theme.note}"${j % 2 ? ' fill-opacity="0.6"' : ''}/>`;
    });
    return [`<path d="M0 ${top}H${look.width}" stroke="${theme.faint}" stroke-width="${strong ? 3 : 1.5}"/>`, ...words.filter(Boolean), ...drawn].join('\n');
  });
  const heads = words.modes.map((mode, i) => `${text(mode, left(2 * i), 36, 32, { attributes: ink })}
<path d="M${n(left(2 * i))} 52H${n(left(2 * i + 1) + bar.width)}" stroke="${theme.note}" stroke-width="4" stroke-linecap="round"/>`);
  const names = COLUMNS.map(([, model], i) => text(model, left(i), 92, 28, { attributes: quiet }));
  return stage.render(`${[...heads, ...names, ...body].join('\n')}
<path d="M0 ${end}H${look.width}" stroke="${theme.faint}" stroke-width="3"/>
${text(words.legend, 4, end + 42, look.legend, { attributes: quiet })}`);
}

/** A bar with a square foot and a rounded tip. */
function tipped(x, y, length, height) {
  const r = Math.min(4, length / 2);
  return `M${n(x)} ${y}h${n(length - r)}q${r} 0 ${r} ${r}v${height - 2 * r}q0 ${r} -${r} ${r}h-${n(length - r)}z`;
}
