import { readFileSync } from 'node:fs';
import { drawPiano, rangeAround } from './piano.mjs';
import { Stage, curve, gradient, n, text } from './stage.mjs';
import { readWav } from './wav.mjs';

const NOTES = JSON.parse(readFileSync(new URL('heard.json', import.meta.url))).bach.notes;
const DELAYS = NOTES.map(({ time, reported }) => reported - time).sort((a, b) => a - b);
const DELAY = Math.round(100 * DELAYS[DELAYS.length >> 1]) / 100; // the usual one: the median
const SOUND = readWav(readFileSync(new URL('bach.wav', import.meta.url)));
/** The clearest attack among the notes that took that long. */
const NOTE = NOTES.filter(({ time, reported }) => Math.abs(reported - time - DELAY) < 0.005)
  .reduce((best, note) => (contrast(note) > contrast(best) ? note : best));

const SECONDS = 6.5;
const ATTACK = 0.6;
const SLOWNESS = 20; // times slower than life
const REPORT = ATTACK + DELAY * SLOWNESS;
const PATH = { from: 110, to: 752, y: 112 };
const START = 20; // the picture begins a little before the attack
const PLATE = { x: 382, width: 262 };

/** One note, slowed down: struck on the left, reported on the right. Distance is time, all along. */
export function drawDelay(theme) {
  const stage = new Stage({ width: 1000, height: 300, seconds: SECONDS, poster: REPORT + 0.3, theme, title: `Slowed down: a piano note enters pianohear and its key lights up ${DELAY.toFixed(2)} seconds after the attack.` });
  const piano = drawPiano(stage, {
    x: PATH.to, width: 246, height: 222, fallboard: 26, rail: 12, cheek: 10, range: rangeAround([NOTE.midi], 4), strikes: new Map([[NOTE.midi, [REPORT]]]),
    light: [[-0.02, 0], [0.05, 1], [2, 1], [2.8, 0]],
  });
  stage.define(gradient('brass', [[0, theme.brass[0]], [1, theme.brass[1]]]));
  stage.define(gradient('plate', [[0, theme.lacquer[0]], [0.2, theme.lacquer[1]], [1, theme.lacquer[2]]]));
  const length = PATH.to - PATH.from;
  const course = [[0, 0], [ATTACK, 0], [REPORT, length], [SECONDS - 0.6, length], [SECONDS - 0.59, 0]];
  const forward = stage.animate('x', course);
  const backward = stage.animate('x', course.map(([at, value]) => [at, -value]));
  const visible = stage.animate('opacity', [[ATTACK - 0.5, 0], [ATTACK - 0.1, 1], [SECONDS - 1.4, 1], [SECONDS - 0.7, 0]]);
  stage.define(`<clipPath id="done"><rect x="${PATH.from - length - 100}" width="${length + 100}" height="224"/></clipPath>`);

  // A window moves forward while its content moves back by as much: the content stays in place and is uncovered.
  const sound = `<path d="${wave(length)}" fill="none" stroke="${theme.ink}" stroke-width="2.4" stroke-linejoin="round"/>`;
  const result = `<path d="M${PLATE.x + PLATE.width} ${PATH.y}H${PATH.to}" stroke="${theme.note}" stroke-width="4"/>`;
  const uncovered = `<g ${forward}><g clip-path="url(#done)"><g ${backward}>${sound}${result}</g></g><circle cx="${PATH.from}" cy="${PATH.y}" r="8" fill="${theme.note}"/></g>`;

  return stage.render(`<path d="M${START} ${PATH.y}H${PATH.to}" stroke="${theme.faint}" stroke-width="2"/>
<g ${visible}>${uncovered}</g>
<rect x="${PLATE.x}" y="${PATH.y - 46}" width="${PLATE.width}" height="92" rx="12" fill="url(#plate)" stroke="${theme.rim}" stroke-width="1.5"/>
${text('pianohear', PLATE.x + PLATE.width / 2, PATH.y + 14, 50, { anchor: 0.5, font: 'wordmark', spacing: 2, attributes: 'fill="url(#brass)"' })}
${clock(stage).join('\n')}
${piano.markup}`);
}

/** A stopwatch, in hundredths of a second, that stops when the note is reported. */
function clock(stage) {
  const steps = Math.round(DELAY * 100);
  const tick = (REPORT - ATTACK) / steps;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const from = ATTACK + i * tick;
    const shown = i === steps
      ? [[from - 0.01, 0], [from, 1], [SECONDS - 0.6, 1], [SECONDS - 0.3, 0]]
      : [[from - 0.01, 0], [from, 1], [from + tick - 0.01, 1], [from + tick, 0]];
    if (i === 0) shown.splice(0, 4, [0, 1], ...shown.slice(2), [SECONDS - 0.3, 0], [SECONDS - 0.01, 1]);
    return text(`${(i / 100).toFixed(2)} s`, PLATE.x + PLATE.width / 2, 268, 48, { anchor: 0.5, attributes: `fill="${stage.theme.ink}" ${stage.animate('opacity', shown)}` });
  });
}

/** The recording around the attack, until it disappears behind the name. */
function wave(length) {
  const { samples, sampleRate } = SOUND;
  const perSample = length / (DELAY * sampleRate);
  const attack = attackOf(NOTE);
  const part = samples.subarray(attack - Math.round((PATH.from - START) / perSample), attack + Math.round((PLATE.x - PATH.from) / perSample));
  const highest = peak(part);
  const points = [];
  for (let i = 0; i < part.length; i += 4) points.push([START + i * perSample, PATH.y - 78 * part[i] / highest]);
  return curve(points);
}

/** The model gives the attack to about 0.02 s, which would show at this scale: this finds the exact place in the sound. */
function attackOf({ time }) {
  const { samples, sampleRate } = SOUND;
  const span = Math.round(0.004 * sampleRate);
  let best = [0, 0];
  for (let at = Math.round((time - 0.03) * sampleRate); at < (time + 0.03) * sampleRate; at += 20) {
    const rise = roughness(samples.subarray(at, at + span)) / roughness(samples.subarray(at - span, at));
    if (rise > best[0]) best = [rise, at];
  }
  return best[1];
}

function contrast(note) {
  const attack = attackOf(note);
  const span = Math.round(0.02 * SOUND.sampleRate);
  return peak(SOUND.samples.subarray(attack, attack + span)) / peak(SOUND.samples.subarray(attack - span, attack));
}

function peak(samples) {
  return samples.reduce((highest, sample) => Math.max(highest, Math.abs(sample)), 0);
}

/** Energy of the treble, which jumps when a hammer strikes. */
function roughness(samples) {
  let sum = 1e-9;
  for (let i = 1; i < samples.length; i++) sum += (samples[i] - samples[i - 1]) ** 2;
  return sum;
}
