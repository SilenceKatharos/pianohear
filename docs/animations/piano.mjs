import { gradient, n, react, text, widthOf } from './stage.mjs';

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** Black keys are not centred on the gap: these are the usual offsets, in widths of a white key. */
const BLACK_OFFSETS = { 1: -0.1, 3: 0.1, 6: -0.145, 8: 0, 10: 0.145 };
const BLACK_WIDTH = 0.583; // 13.7 mm next to 23.5 mm
const BLACK_LENGTH = 0.63;

export const isBlack = (midi) => midi % 12 in BLACK_OFFSETS;
export const noteName = (midi) => NAMES[midi % 12] + (Math.floor(midi / 12) - 1);

/** The model gives attacks, not lengths: every key goes down, lights up and fades in the same way. */
const PRESS = [[-0.07, 0], [0, 1], [0.2, 1], [0.42, 0]];
const NAME = { anchor: 0.5, attributes: 'fill="#2b1500"' };
/** In units of a picture 1000 wide: 12.5 pixels on a phone 390 wide, the least that reads well. */
const NAME_SIZE = 35;
const LIGHT = [[-0.02, 0], [0.03, 1], [0.2, 0.8], [0.75, 0]];

/** White keys around `notes`, at least `count` of them, always ending on white keys. */
export function rangeAround(notes, count) {
  let [low, high] = [Math.min(...notes), Math.max(...notes)];
  while (isBlack(low)) low--;
  while (isBlack(high)) high++;
  const whites = () => { let sum = 0; for (let midi = low; midi <= high; midi++) sum += !isBlack(midi); return sum; };
  for (let down = true; whites() < count; down = !down) {
    if (down) do low--; while (isBlack(low)); else do high++; while (isBlack(high));
  }
  return [low, high];
}

/**
 * A piano seen from the player's seat: lacquered fallboard, red felt, keys, and the wooden rail in front of them.
 * `strikes` maps midi numbers to the times when the key is struck; `surprises` does the same in the second colour.
 */
export function drawPiano(stage, { id = 'p', x = 0, y = 0, width, height, fallboard, rail = 20, cheek = 26, range, strikes = new Map(), surprises = new Map(), light = LIGHT, mark = () => '' }) {
  const { theme } = stage;
  const [low, high] = range;
  const keys = [];
  for (let midi = low, whites = 0; midi <= high; midi++) keys.push({ midi, black: isBlack(midi), place: isBlack(midi) ? whites : whites++ });
  const white = (width - 2 * cheek) / keys.filter(({ black }) => !black).length;
  const top = fallboard + 5;
  const length = height - rail - top;
  const lip = white * 0.24;
  const nameBottom = length - lip - white * 0.2;
  const travel = white * 0.11;
  const centre = ({ midi, black, place }) => cheek + white * (black ? place + BLACK_OFFSETS[midi % 12] : place + 0.5);

  definePaint(stage, id, { width, height, white, length, lip, top, cheek, rail });

  const drawn = (key) => {
    const times = [...strikes.get(key.midi) ?? [], ...surprises.get(key.midi) ?? []];
    const down = times.length && stage.animate('y', react(times, PRESS, stage.seconds).map(([at, value]) => [at, value * travel]));
    const face = key.black ? `${id}b` : `${id}w`;
    const label = key.black ? nameOnBlack(key.midi, length * BLACK_LENGTH - white * 0.16) : text(noteName(key.midi), 0, nameBottom, NAME_SIZE, NAME);
    const lit = [[strikes, 'l'], [surprises, 'o']].filter(([map]) => map.has(key.midi)).map(([map, paint]) =>
      `<g ${stage.animate('opacity', react(map.get(key.midi), light, stage.seconds))}><use href="#${face}${paint}"/>${label}</g>`).join('');
    const body = `<use href="#${face}"/>${lit}${mark(key, { white, length, nameTop: nameBottom - NAME_SIZE * 0.72 })}`;
    return `<g transform="translate(${n(centre(key))} ${top})">${times.length ? `<g ${down}>${body}</g>` : body}</g>`;
  };
  const reflections = [[strikes, 'r'], [surprises, 'q']].flatMap(([map, paint]) => [...map].map(([midi, times]) => {
    const middle = centre(keys.find((key) => key.midi === midi));
    return `<g ${stage.animate('opacity', react(times, light, stage.seconds))}><rect x="${n(middle - white / 2)}" y="${n(fallboard - white)}" width="${n(white)}" height="${n(white)}" fill="url(#${id}${paint})"/></g>`;
  }));

  const mirror = (key) => (key.black
    ? `<rect x="${n(centre(key) - white * BLACK_WIDTH / 2)}" width="${n(white * BLACK_WIDTH)}" height="${fallboard}" fill="#000"/>`
    : `<rect x="${n(centre(key) - white / 2 + 1)}" width="${n(white - 2)}" height="${fallboard}" fill="${theme.ivory[1]}"/>`);

  return {
    centre: (midi) => x + centre(keys.find((key) => key.midi === midi)),
    /** Where two white keys touch without a black one between them: the landmarks of the eye on a keyboard. */
    edges: keys.filter((key) => [0, 5].includes(key.midi % 12) && key.midi > low).map((key) => x + centre(key) - white / 2),
    markup: `<g transform="translate(${n(x)} ${n(y)})">
<rect x=".75" y=".75" width="${n(width - 1.5)}" height="${n(height - 1.5)}" rx="12" fill="url(#${id}k)" stroke="${theme.rim}" stroke-width="1.5"/>
<g clip-path="url(#${id}c)"><rect x="${cheek}" y="${top}" width="${n(width - 2 * cheek)}" height="${n(length)}" fill="#0a0807"/>
${keys.filter(({ black }) => !black).map(drawn).join('\n')}
<rect x="${cheek}" y="${top}" width="${n(width - 2 * cheek)}" height="${n(white * 0.3)}" fill="url(#${id}s)"/>
${keys.filter(({ black }) => black).map(drawn).join('\n')}</g>
<g clip-path="url(#${id}f)"><g opacity=".22" mask="url(#${id}m)">${[...keys].sort((a, b) => a.black - b.black).map(mirror).join('')}</g>${reflections.join('')}</g>
<rect x="${cheek}" y="${fallboard}" width="${n(width - 2 * cheek)}" height="5" fill="#8c1c28"/><rect x="${cheek}" y="${fallboard + 3}" width="${n(width - 2 * cheek)}" height="2" fill="#4f0c14"/>
<rect x="${cheek}" y="${n(height - rail)}" width="${n(width - 2 * cheek)}" height="1.5" fill="${theme.rim}"/>
</g>`,
  };
}

/** A black key is too narrow for the whole name: small sharp, and the octave below. */
function nameOnBlack(midi, bottom) {
  const [letter, , octave] = noteName(midi);
  const sharp = NAME_SIZE * 0.66;
  const start = -(widthOf(letter, NAME_SIZE) + widthOf('#', sharp)) / 2;
  const line = bottom - NAME_SIZE * 0.86;
  return text(letter, start, line, NAME_SIZE, { ...NAME, anchor: 0 })
    + text('#', start + widthOf(letter, NAME_SIZE), line - NAME_SIZE * 0.24, sharp, { ...NAME, anchor: 0 })
    + text(octave, 0, bottom, NAME_SIZE, NAME);
}

/** Shapes shared by all the keys of one piano, drawn around x = 0 from the felt down. */
function definePaint(stage, id, { width, height, white, length, lip, top, cheek, rail }) {
  const { theme } = stage;
  const half = white / 2 - 0.9;
  const blackHalf = white * BLACK_WIDTH / 2;
  const blackLength = length * BLACK_LENGTH;
  const slope = white * 0.16;
  const r = white * 0.07;
  // The key is longer than what shows, so that no gap opens behind the felt when it goes down.
  const whiteFace = `M${n(-half)} -12H${n(half)}V${n(length - lip - r)}q0 ${n(r)} ${n(-r)} ${n(r)}H${n(-half + r)}q${n(-r)} 0 ${n(-r)} ${n(-r)}Z`;
  const blackShape = (inset, bottom) => `M${n(-blackHalf + inset)} -12H${n(blackHalf - inset)}V${n(bottom - r)}q0 ${n(r)} ${n(-r)} ${n(r)}H${n(-blackHalf + inset + r)}q${n(-r)} 0 ${n(-r)} ${n(-r)}Z`;
  stage.define([
    gradient(`${id}k`, [[0, theme.lacquer[0]], [0.1, theme.lacquer[1]], [1, theme.lacquer[2]]]),
    gradient(`${id}i`, [[0, theme.ivory[0]], [0.35, theme.ivory[1]], [1, theme.ivory[2]]]),
    gradient(`${id}p`, [[0, theme.lip[0]], [1, theme.lip[1]]]),
    gradient(`${id}s`, [[0, '#000', 0.5], [1, '#000', 0]]),
    gradient(`${id}a`, [[0, '#ffc067'], [0.45, '#ff9d33'], [1, '#f58200']]),
    gradient(`${id}u`, [[0, '#a9d6ea'], [0.45, '#7cbbd8'], [1, '#5ba5c8']]),
    gradient(`${id}e`, [[0, '#5a2300', 0.5], [0.12, '#5a2300', 0], [0.88, '#5a2300', 0], [1, '#5a2300', 0.5]], { horizontal: true }),
    gradient(`${id}r`, [[0, '#ff9a2e', 0], [1, '#ff9a2e', 0.5]]),
    gradient(`${id}q`, [[0, '#7cbbd8', 0], [1, '#7cbbd8', 0.5]]),
    gradient(`${id}h`, [[0, '#171412'], [0.7, '#2b2623'], [1, '#47403b']]),
    gradient(`${id}g`, [[0, '#000'], [0.55, '#000'], [0.85, '#555'], [1, '#fff']]),
    `<mask id="${id}m"><rect width="${n(width)}" height="${top - 5}" fill="url(#${id}g)"/></mask>`,
    `<clipPath id="${id}c"><rect x="${cheek}" y="${top}" width="${n(width - 2 * cheek)}" height="${n(height - rail - top)}"/></clipPath>`,
    `<clipPath id="${id}f"><rect x="${cheek}" y="1.5" width="${n(width - 2 * cheek)}" height="${top - 5}"/></clipPath>`,
    `<g id="${id}w"><rect x="${n(-half)}" y="${n(length - lip * 2)}" width="${n(2 * half)}" height="${n(lip * 2)}" fill="url(#${id}p)"/><path d="${whiteFace}" fill="url(#${id}i)"/><path d="M${n(-half + 0.8)} 0V${n(length - lip - r)}" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"/></g>`,
    `<g id="${id}wl"><rect x="${n(-half)}" y="${n(length - lip * 2)}" width="${n(2 * half)}" height="${n(lip * 2)}" fill="#b85a00"/><path d="${whiteFace}" fill="url(#${id}a)"/><path d="${whiteFace}" fill="url(#${id}e)"/></g>`,
    `<g id="${id}wo"><rect x="${n(-half)}" y="${n(length - lip * 2)}" width="${n(2 * half)}" height="${n(lip * 2)}" fill="#2d6480"/><path d="${whiteFace}" fill="url(#${id}u)"/></g>`,
    `<g id="${id}bo"><path d="${blackShape(0, blackLength)}" fill="#1f4a60"/><path d="${blackShape(white * 0.075, blackLength - slope)}" fill="url(#${id}u)"/></g>`,
    `<g id="${id}b"><path d="${blackShape(0, blackLength)}" transform="translate(${n(white * 0.09)} ${n(white * 0.09)})" fill="#000" opacity=".28"/><path d="${blackShape(0, blackLength)}" fill="#0b0908"/><path d="${blackShape(white * 0.075, blackLength - slope)}" fill="url(#${id}h)"/><path d="M${n(-blackHalf + white * 0.1)} 0V${n(blackLength - slope - r)}" stroke="#fff" stroke-opacity=".22" stroke-width="1.6"/></g>`,
    `<g id="${id}bl"><path d="${blackShape(0, blackLength)}" fill="#9a4a00"/><path d="${blackShape(white * 0.075, blackLength - slope)}" fill="url(#${id}a)"/></g>`,
  ].join('\n'));
}
