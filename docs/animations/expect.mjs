import { readFileSync } from 'node:fs';
import { drawPiano, rangeAround } from './piano.mjs';
import { Stage, n, text } from './stage.mjs';

const { score, played, notes: heard } = JSON.parse(readFileSync(new URL('heard.json', import.meta.url))).chords;
const EACH = 2.5; // seconds given to each chord: slower than the sound, to leave time to look
const STRIKE = 0.8; // when the chord falls within that time
const LIGHT = [[-0.02, 0], [0.04, 1], [1, 0.9], [1.4, 0]];

/** The application says which notes should come (rings); each note heard says whether it was one of them. */
export function drawExpect(theme) {
  const stage = new Stage({ width: 1000, height: 330, seconds: EACH * score.length, poster: 2 * EACH + STRIKE + 0.3, theme, title: 'Rings mark the notes given to expect. Four chords are played. Expected notes light up in orange; in the third chord an unexpected F4 lights up in blue and the ring of G4 stays empty.' });
  const when = (time) => {
    const chord = score.findIndex((part) => Math.abs(part.time - time) < 0.1);
    if (chord < 0) throw new Error(`Nothing was played at ${time} s: show this note rather than hide it.`);
    return chord * EACH + STRIKE;
  };
  const timesOf = (notes) => {
    const times = new Map();
    for (const { midi, time } of notes) times.set(midi, [...times.get(midi) ?? [], when(time)]);
    return times;
  };
  const rings = timesOf(score.flatMap(({ time, notes }) => notes.map((midi) => ({ midi, time }))));
  const ring = ({ midi, black }, { white, length, nameTop }) => {
    if (!rings.has(midi)) return '';
    const shown = stage.animate('opacity', rings.get(midi).flatMap((time) => [[-0.7, 0], [-0.5, 1], [1.4, 1], [1.6, 0]].map(([after, value]) => [time + after, value])));
    const radius = white * 0.21;
    const y = black ? length * 0.42 : nameTop - radius - 7;
    return `<circle ${shown} cy="${n(y)}" r="${n(radius)}" fill="#fffdf6" stroke="#7a3200" stroke-width="5"/>`;
  };
  const piano = drawPiano(stage, {
    y: 56, width: 1000, height: 274, fallboard: 18, rail: 12, light: LIGHT, mark: ring,
    strikes: timesOf(heard.filter(({ expected }) => expected)),
    surprises: timesOf(heard.filter(({ expected }) => !expected)),
    range: rangeAround([...played, ...heard].map(({ midi }) => midi), 16),
  });
  const calls = score.map(({ notes }, i) => text(`expect([${notes.join(', ')}])`, 2, 34, 36, {
    attributes: `fill="${theme.ink}" ${stage.animate('opacity', [[i * EACH + 0.02, 0], [i * EACH + 0.25, 1], [(i + 1) * EACH - 0.2, 1], [(i + 1) * EACH - 0.02, 0]])}`,
  }));
  return stage.render(`${calls.join('\n')}\n${piano.markup}`);
}
