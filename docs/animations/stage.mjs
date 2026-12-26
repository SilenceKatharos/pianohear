import { readFileSync } from 'node:fs';

const GLYPHS = JSON.parse(readFileSync(new URL('glyphs.json', import.meta.url)));

export const THEMES = {
  light: {
    ink: '#26211d', quiet: '#756d65', faint: '#c9c2b9', note: '#e07000', other: '#9c9389', track: '#efebe4',
    lacquer: ['#3b3531', '#1d1917', '#100e0d'], rim: '#5c544d', brass: ['#f3dca6', '#c79a4e'],
    ivory: ['#cfc8ba', '#f7f4ec', '#fffefa'], lip: ['#dcd5c6', '#aea695'],
  },
  dark: {
    ink: '#ece5da', quiet: '#9a938a', faint: '#4d4a48', note: '#ff9a2e', other: '#79726b', track: '#23272e',
    lacquer: ['#403a36', '#211d1b', '#141211'], rim: '#7a7068', brass: ['#f3dca6', '#c79a4e'],
    ivory: ['#b3ac9f', '#e4dfd4', '#efebe1'], lip: ['#c3bcad', '#8f8878'],
  },
};

/** At most two decimals: enough for the eye, light for the file. */
export const n = (value) => String(Math.round(value * 100) / 100);

/**
 * One looping picture. Every movement lasts the whole loop, so that nothing can drift. The state shown at `poster`
 * seconds is also what remains when animations are off (reduced motion, or a viewer that does not play them).
 */
export class Stage {
  constructor({ width, height, seconds, poster, title, theme }) {
    Object.assign(this, { width, height, seconds, poster, title, theme });
    this.keyframes = new Map();
    this.definitions = [];
  }

  define(markup) {
    this.definitions.push(markup);
  }

  /**
   * Attributes for an element that follows `points`, a list of [seconds, value]. Values change linearly between
   * points, and from the last one to the first across the loop.
   * @param {'opacity' | 'x' | 'y'} property
   * @param {[number, number][]} points
   */
  animate(property, points) {
    const css = (value) => (property === 'opacity' ? `opacity:${n(value)}` : `transform:translate${property.toUpperCase()}(${n(value)}px)`);
    const steps = [[0, valueAt(points, 0, this.seconds)], ...points.filter(([time]) => time > 0 && time < this.seconds),
      [this.seconds, valueAt(points, this.seconds, this.seconds)]];
    const frames = steps.map(([time, value]) => `${Math.round(1e4 * time / this.seconds) / 100}%{${css(value)}}`).join('');
    if (!this.keyframes.has(frames)) this.keyframes.set(frames, `k${this.keyframes.size}`);
    // The still picture uses plain attributes, not styles: some sites forbid styles in images they host.
    const still = valueAt(points, this.poster, this.seconds);
    const attribute = { opacity: `opacity="${n(still)}"`, x: `transform="translate(${n(still)})"`, y: `transform="translate(0 ${n(still)})"` }[property];
    return `class="a ${this.keyframes.get(frames)}" ${attribute}`;
  }

  /** A steady slide by `distance`, which must bring the picture back to itself. */
  slide(axis, distance) {
    return this.animate(axis, [[0, 0], [this.seconds, distance]]);
  }

  /** @returns {{ moving: string, still: string }} The still picture is for readers who asked for less motion. */
  render(body) {
    const rules = [...this.keyframes].map(([frames, name]) => `.${name}{animation-name:${name}}@keyframes ${name}{${frames}}`);
    const document = (style) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.width} ${this.height}" width="${this.width}" height="${this.height}" role="img">
<title>${this.title}</title>
${style}<defs>${this.definitions.join('\n')}</defs>
${body}
</svg>
`;
    return {
      moving: document(`<style>.a{animation:${n(this.seconds)}s linear infinite}${rules.join('')}@media(prefers-reduced-motion:reduce){.a{animation:none}}</style>\n`),
      still: document('').replace(/class="a k\d+" /g, ''),
    };
  }
}

function valueAt(points, time, period) {
  const last = points.at(-1);
  const around = [[last[0] - period, last[1]], ...points, [points[0][0] + period, points[0][1]]];
  const next = Math.max(1, around.findIndex(([at]) => at >= time));
  const [from, to] = [around[next - 1], around[next]];
  return to[0] === from[0] ? to[1] : from[1] + (to[1] - from[1]) * (time - from[0]) / (to[0] - from[0]);
}

/**
 * The course of a value that reacts to each of the `times` in the same way.
 * @param {number[]} times
 * @param {[number, number][]} shape  [seconds from the event, value]. Starts and ends with the value at rest.
 */
export function react(times, shape, period) {
  const sorted = times.map((time) => ((time % period) + period) % period).sort((a, b) => a - b);
  const points = sorted.flatMap((time, i) => {
    const next = (sorted[i + 1] ?? sorted[0] + period) + shape[0][0];
    return shape.map(([after, value]) => [time + after, value]).filter(([at]) => at < next);
  });
  return points.map(([at, value]) => [((at % period) + period) % period, value]).sort((a, b) => a[0] - b[0]);
}

/** Text drawn as outlines. `anchor` is the part of the text placed at x: 0 start, 0.5 middle, 1 end. */
export function text(content, x, y, size, { anchor = 0, font = 'label', spacing = 0, attributes = '' } = {}) {
  const scale = size / 100;
  const letters = [...content].map((character) => GLYPHS[font][character] ?? missing(character));
  let pen = 0;
  const outlines = letters.map(([advance, outline]) => {
    const placed = outline && `<path transform="translate(${n(pen)})" d="${outline}"/>`;
    pen += advance + spacing;
    return placed;
  });
  const start = x - anchor * (pen - spacing) * scale;
  return `<g ${attributes}><g transform="translate(${n(start)} ${n(y)}) scale(${n(scale * 100) / 100})">${outlines.join('')}</g></g>`;
}

export function widthOf(content, size, font = 'label') {
  return [...content].reduce((sum, character) => sum + (GLYPHS[font][character] ?? missing(character))[0], 0) * size / 100;
}

function missing(character) {
  throw new Error(`No outline for "${character}": add it to glyphs.py.`);
}

export const gradient = (id, stops, { horizontal = false } = {}) =>
  `<linearGradient id="${id}" ${horizontal ? '' : 'x2="0" y2="1"'}>${stops.map(([offset, color, opacity = 1]) =>
    `<stop offset="${offset}" stop-color="${color}"${opacity === 1 ? '' : ` stop-opacity="${opacity}"`}/>`).join('')}</linearGradient>`;

/** A smooth line through the middles of successive points: fit for a sampled wave. */
export function curve(points) {
  const round = (value) => Math.round(value * 10) / 10;
  const [[x, y], ...rest] = points;
  const bends = rest.slice(0, -1).map(([cx, cy], i) => {
    const [nx, ny] = rest[i + 1];
    return `Q${round(cx)} ${round(cy)} ${round((cx + nx) / 2)} ${round((cy + ny) / 2)}`;
  });
  return `M${round(x)} ${round(y)}${bends.join('')}`;
}
