import { readFileSync } from 'node:fs';
import { drawPiano, isBlack, rangeAround } from './piano.mjs';
import { PIECES } from './pieces.mjs';
import { Stage, gradient, n } from './stage.mjs';
import { readWav } from './wav.mjs';

const HEARD = JSON.parse(readFileSync(new URL('heard.json', import.meta.url)));
/** The loop begins just before the first note. */
export const startOf = (piece) => HEARD[piece].notes[0].time - 0.03;
const SPEED = 130; // units per second, for the sound and for the notes alike
const NOW = 500; // where the sound is being heard
const TAPE = { middle: 62, height: 52, step: 5 };
const FALL = { top: 132, bottom: 420 };
const NOTE = { white: 50, black: 38, height: 24 };

/**
 * The recording runs past a needle; the notes reach their keys at the time the model gave for them. Those it missed are
 * hollow, and leave their key at rest.
 * @param {keyof PIECES} name
 */
export function drawDemo(name, theme) {
  const { seconds, whites, poster, title } = PIECES[name];
  const { notes, missed } = HEARD[name];
  const start = startOf(name);
  const stage = new Stage({ width: 1000, height: 640, seconds, poster, theme, title });
  const strikes = new Map();
  for (const { midi, time } of notes) strikes.set(midi, [...strikes.get(midi) ?? [], time - start]);
  const piano = drawPiano(stage, {
    y: FALL.bottom, width: 1000, height: 640 - FALL.bottom, fallboard: 22, rail: 14, strikes,
    range: rangeAround([...notes, ...missed].map(({ midi }) => midi), whites),
  });
  const loop = SPEED * seconds;
  const place = ({ midi, time }, inset) => {
    const width = isBlack(midi) ? NOTE.black : NOTE.white;
    return `<rect x="${n(piano.centre(midi) - width / 2 + inset)}" y="${n(FALL.bottom - NOTE.height - SPEED * (time - start) + inset)}" width="${width - 2 * inset}" height="${NOTE.height - 2 * inset}" rx="${NOTE.height / 2 - inset}"/>`;
  };
  const hollow = missed.length ? `<g fill="none" stroke="${theme.quiet}" stroke-width="3">${missed.map((note) => place(note, 1.5)).join('')}</g>` : '';

  stage.define(`<path id="tape" d="${tape(name, start, seconds)}"/>`);
  stage.define(`<clipPath id="past"><rect width="${NOW}" height="130"/></clipPath><clipPath id="next"><rect x="${NOW}" width="${1000 - NOW}" height="130"/></clipPath>`);
  stage.define(gradient('edge', [[0, '#000'], [0.12, '#fff'], [0.88, '#fff'], [1, '#000']], { horizontal: true }));
  stage.define(gradient('sky', [[0, '#000'], [0.3, '#fff']]));
  stage.define(`<mask id="edges" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="130"><rect width="1000" height="130" fill="url(#edge)"/></mask>`);
  stage.define(`<mask id="veil" maskUnits="userSpaceOnUse" x="0" y="${FALL.top}" width="1000" height="${FALL.bottom - FALL.top}"><rect y="${FALL.top}" width="1000" height="${FALL.bottom - FALL.top}" fill="url(#sky)"/></mask>`);
  stage.define(`<g id="notes">${hollow}<g fill="${theme.note}">${notes.map((note) => place(note, 0)).join('')}</g></g>`);

  const guides = piano.edges.map((x) => `M${n(x)} ${FALL.top}V${FALL.bottom}`).join('');

  const sound = (color) => `<g ${stage.slide('x', -loop)} stroke="${color}">${[0, 1, 2].map((turn) => `<use href="#tape" x="${n(NOW + (turn - 1) * loop)}"/>`).join('')}</g>`;
  return stage.render(`<g mask="url(#edges)" fill="none" stroke-width="2.8" stroke-linecap="round"><g clip-path="url(#past)">${sound(theme.ink)}</g><g clip-path="url(#next)">${sound(theme.faint)}</g></g>
<path d="M${NOW} 4V120" stroke="${theme.note}" stroke-width="3" stroke-linecap="round"/>
<g mask="url(#veil)"><path d="${guides}" stroke="${theme.faint}" stroke-opacity=".55"/><g ${stage.slide('y', loop)}><use href="#notes"/><use href="#notes" y="${n(-loop)}"/></g></g>
${piano.markup}`);
}

/**
 * The recording: the highest peak of every short slice. The treble is brought forward, as attacks are bright and the
 * strings that keep ringing are not: otherwise the resonance of the piano hides the beginning of the notes.
 */
function tape(name, begin, seconds) {
  const { samples: raw, sampleRate } = readWav(readFileSync(new URL(`${name}.wav`, import.meta.url)));
  const samples = raw.map((sample, i) => sample - (raw[i - 1] ?? 0));
  const count = Math.round(SPEED * seconds / TAPE.step);
  const slice = seconds / count * sampleRate;
  const peaks = Array.from({ length: count }, (_, i) => {
    const start = Math.round(begin * sampleRate + i * slice);
    return samples.subarray(start, start + Math.round(slice)).reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0);
  });
  const highest = Math.max(...peaks);
  return peaks.map((peak, i) => {
    const half = Math.max(0.5, TAPE.height * peak / highest);
    return `M${n((i + 0.5) * SPEED * seconds / count)} ${n(TAPE.middle - half)}v${n(2 * half)}`;
  }).join('');
}
