import { createSpectrum } from './fft.js';

/** @typedef {import('./fft.js').ComplexSpectrum} ComplexSpectrum */

/** Keeps divisions possible in silence. In quiet passages it counts a little: the training code does exactly the same. */
const ALMOST_NOTHING = 1e-9;

/**
 * What the strings already ringing do not explain.
 *
 * From one frame to the next, the partial of a ringing string keeps its level, and its phase turns by the same angle as
 * the time before. This prediction is compared with the sound received: what is left is new. A key struck again while
 * it rings breaks the phase of its partials, even when their level hardly rises.
 */
export class Novelty {
  /** @param {number} size  Window size. */
  constructor(size) {
    this.last = createSpectrum(size); // one frame ago
    this.beforeLast = createSpectrum(size); // two frames ago
    this.values = new Float64Array(size / 2 + 1);
  }

  reset() {
    for (const { re, im, magnitudes } of [this.last, this.beforeLast]) {
      re.fill(0);
      im.fill(0);
      magnitudes.fill(0);
    }
  }

  /**
   * @param {ComplexSpectrum} now  Spectrum of the newest frame. Copied: it can be used again.
   * @returns {Float64Array} For each frequency, the size of what was not predicted. Reused by the next call.
   */
  measure(now) {
    const { last, beforeLast, values } = this;
    for (let k = 0; k < values.length; k++) {
      const level = last.magnitudes[k];
      const scale = 1 / ((level + ALMOST_NOTHING) * (beforeLast.magnitudes[k] + ALMOST_NOTHING));
      // the angle turned from one frame to the next, as a complex number of length 1
      const turnRe = (last.re[k] * beforeLast.re[k] + last.im[k] * beforeLast.im[k]) * scale;
      const turnIm = (last.im[k] * beforeLast.re[k] - last.re[k] * beforeLast.im[k]) * scale;
      const kept = level / (level + ALMOST_NOTHING);
      const re = now.re[k] - kept * (last.re[k] * turnRe - last.im[k] * turnIm);
      const im = now.im[k] - kept * (last.re[k] * turnIm + last.im[k] * turnRe);
      values[k] = Math.sqrt(re * re + im * im);
    }
    this.beforeLast = last;
    this.last = beforeLast; // the oldest one is overwritten
    this.last.re.set(now.re);
    this.last.im.set(now.im);
    this.last.magnitudes.set(now.magnitudes);
    return values;
  }
}
