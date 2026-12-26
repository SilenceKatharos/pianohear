/**
 * @typedef {object} ComplexSpectrum  Values for size / 2 + 1 frequencies.
 * @property {Float64Array} re
 * @property {Float64Array} im
 * @property {Float64Array} magnitudes
 */

/** @param {number} size  Size of the transform.  @returns {ComplexSpectrum} */
export function createSpectrum(size) {
  const count = size / 2 + 1;
  return { re: new Float64Array(count), im: new Float64Array(count), magnitudes: new Float64Array(count) };
}

/**
 * Fourier transform of a real signal, computed with a complex transform of half the size: even
 * samples go to the real part, odd samples to the imaginary part, and the two halves are untangled at the end.
 *
 * @param {number} size  A power of two.
 * @returns {(signal: ArrayLike<number>, start: number, window: ArrayLike<number>, spectrum: ComplexSpectrum) => void}
 *   Fills `spectrum` from `size` samples of `signal`, read from `start` and windowed.
 */
export function createFFT(size) {
  const half = size / 2;
  const cos = Float64Array.from({ length: half }, (_, i) => Math.cos((2 * Math.PI * i) / size));
  const sin = Float64Array.from({ length: half }, (_, i) => -Math.sin((2 * Math.PI * i) / size));
  const order = bitReversedOrder(half);
  const re = new Float64Array(half);
  const im = new Float64Array(half);

  return (signal, start, window, spectrum) => {
    for (let i = 0; i < half; i++) {
      re[order[i]] = signal[start + 2 * i] * window[2 * i];
      im[order[i]] = signal[start + 2 * i + 1] * window[2 * i + 1];
    }
    transform(re, im, cos, sin);
    for (let k = 0; k <= half; k++) {
      const a = k % half;
      const b = (half - k) % half;
      const evenRe = (re[a] + re[b]) / 2;
      const evenIm = (im[a] - im[b]) / 2;
      const oddRe = (im[a] + im[b]) / 2;
      const oddIm = (re[b] - re[a]) / 2;
      const c = k === half ? -1 : cos[k];
      const s = k === half ? 0 : sin[k];
      const x = evenRe + oddRe * c - oddIm * s;
      const y = evenIm + oddRe * s + oddIm * c;
      spectrum.re[k] = x;
      spectrum.im[k] = y;
      spectrum.magnitudes[k] = Math.sqrt(x * x + y * y);
    }
  };
}

/** @param {number} length  A power of two. */
function bitReversedOrder(length) {
  const bits = Math.log2(length);
  return Uint32Array.from({ length }, (_, i) => {
    let reversed = 0;
    for (let bit = 0; bit < bits; bit++) if ((i >> bit) & 1) reversed |= 1 << (bits - 1 - bit);
    return reversed;
  });
}

/**
 * In-place complex transform of values already in bit-reversed order. The tables hold half a turn in steps of
 * 1 / (2 x length).
 * @param {Float64Array} re
 * @param {Float64Array} im
 * @param {Float64Array} cos
 * @param {Float64Array} sin
 */
function transform(re, im, cos, sin) {
  const length = re.length;
  for (let span = 1; span < length; span *= 2) {
    const step = length / span;
    for (let start = 0; start < length; start += 2 * span) {
      for (let k = 0; k < span; k++) {
        const c = cos[k * step];
        const s = sin[k * step];
        const a = start + k;
        const b = a + span;
        const x = re[b] * c - im[b] * s;
        const y = re[b] * s + im[b] * c;
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
    }
  }
}
