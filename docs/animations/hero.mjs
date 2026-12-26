import { drawPiano } from './piano.mjs';
import { Stage, curve, gradient, text } from './stage.mjs';

const NOTES = [{ midi: 60, name: 'C4', time: 0.95 }, { midi: 64, name: 'E4', time: 1.6 }, { midi: 67, name: 'G4', time: 2.25 }];
const SECONDS = 6.4;
const SPEED = 330; // of the wave, in units per second
const WAVE = { from: 48, to: 326, middle: 100 };
const SLOTS = [738, 826, 914];

/** The idea in one look: a sound enters on the left, its notes come out on the right, and the keys light up. */
export function drawHero(theme) {
  const stage = new Stage({ width: 1000, height: 480, seconds: SECONDS, poster: 2.5, theme, title: 'A sound wave enters pianohear, the notes C4, E4 and G4 come out, and the same keys light up on a piano.' });
  const piano = drawPiano(stage, {
    width: 1000, height: 480, fallboard: 196, range: [53, 76],
    strikes: new Map(NOTES.map(({ midi, time }) => [midi, [time]])),
    light: [[-0.02, 0], [0.05, 1], [1.2, 0.85], [2.8, 0]],
  });
  stage.define(gradient('brass', [[0, theme.brass[0]], [1, theme.brass[1]]]));
  stage.define(gradient('fade', [[0, '#000'], [0.18, '#fff'], [0.86, '#fff'], [1, '#000']], { horizontal: true }));
  stage.define(`<mask id="ear" maskUnits="userSpaceOnUse" x="${WAVE.from}" y="0" width="${WAVE.to - WAVE.from}" height="196"><rect x="${WAVE.from}" width="${WAVE.to - WAVE.from}" height="196" fill="url(#fade)"/></mask>`);

  const names = NOTES.map(({ name, time }, i) => {
    const gone = [[4.3, 1], [5, 0]];
    const appears = stage.animate('opacity', [[time - 0.02, 0], [time + 0.2, 1], ...gone]);
    const slides = stage.animate('x', [[time - 0.02, -26], [time + 0.12, -8], [time + 0.3, -2], [time + 0.45, 0], [5, 0], [5.1, -26]]);
    return `<g ${appears}><g ${slides}>${text(name, SLOTS[i], 115, 46, { anchor: 0.5, attributes: 'fill="#ff9a2e"' })}</g></g>`;
  });
  return stage.render(`${piano.markup}
<g mask="url(#ear)"><g ${stage.slide('x', SPEED * SECONDS)}><path d="${wave()}" fill="none" stroke="#efe6d6" stroke-width="3.2" stroke-linejoin="round"/></g></g>
${text('pianohear', 500, 121, 74, { anchor: 0.5, font: 'wordmark', spacing: 2, attributes: 'fill="url(#brass)"' })}
${names.join('\n')}`);
}

/** Each note sends one burst, whose front reaches the name when the note is heard. The higher the note, the shorter the waves. */
function wave() {
  const loop = SPEED * SECONDS;
  const height = (position) => NOTES.reduce((sum, { midi, time }) => {
    const front = WAVE.to - 20 - SPEED * time;
    const behind = (((front - position) % loop) + loop) % loop;
    const length = 30 * 2 ** ((60 - midi) / 12);
    return sum + 40 * Math.min(1, behind / 14) * Math.exp(-behind / 95) * Math.sin(2 * Math.PI * behind / length);
  }, 0);
  const points = [];
  for (let position = WAVE.from - loop - 5; position <= WAVE.to + 5; position += 3) points.push([position, WAVE.middle + height(position)]);
  return curve(points);
}
