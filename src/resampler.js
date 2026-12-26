import { SAMPLE_RATE } from './spectrum.js';

/** The network looks up to 8.7 kHz: everything below this frequency is kept intact. */
const PASS = 9000;
/** Sharpness of the filter: with a Kaiser window of this shape, what must be removed drops by about 80 dB. */
const KAISER_BETA = 8;

/** @param {number} a  @param {number} b  @returns {number} */
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** Bessel function I0, for the Kaiser window. @param {number} x */
function besselI0(x) {
  let sum = 1;
  let term = 1;
  for (let k = 1; k < 40; k++) {
    term *= (x / 2 / k) ** 2;
    sum += term;
  }
  return sum;
}

/**
 * Converts sound from any whole sample rate to 24 kHz, block by block. The filter is symmetrical, so it does not
 * shift the sound in time.
 */
export class Resampler {
  /** @param {number} sampleRate */
  constructor(sampleRate) {
    const common = gcd(SAMPLE_RATE, sampleRate);
    this.up = SAMPLE_RATE / common;
    this.down = sampleRate / common;

    // frequencies between `pass` and `stop` may fold back, but only above what the network looks at
    const pass = Math.min(PASS, sampleRate * 0.42);
    const stop = Math.min(SAMPLE_RATE, sampleRate) - pass;
    const cutoff = (pass + stop) / 2 / sampleRate;
    this.reach = Math.ceil((5 * sampleRate) / (stop - pass) / 2) + 1;
    this.filters = Array.from({ length: this.up }, (_, phase) => makeFilter(this.reach, cutoff, phase / this.up));

    this.pending = new Float32Array(this.reach - 1);
    this.position = 0; // of the next output, in input samples x `up`, from the start of `pending`
  }

  /**
   * @param {Float32Array} samples
   * @returns {Float32Array} The samples at 24 kHz that can be computed so far.
   */
  process(samples) {
    const { up, down, reach, filters } = this;
    const input = new Float32Array(this.pending.length + samples.length);
    input.set(this.pending);
    input.set(samples, this.pending.length);

    const last = (input.length - 2 * reach) * up + up - 1; // the filter must fit in the input
    const count = Math.max(0, Math.floor((last - this.position) / down) + 1);
    const output = new Float32Array(count);
    for (let i = 0; i < count; i++, this.position += down) {
      const start = Math.floor(this.position / up);
      const filter = filters[this.position % up];
      let sum = 0;
      for (let k = 0; k < filter.length; k++) sum += filter[k] * input[start + k];
      output[i] = sum;
    }

    const used = Math.min(Math.floor(this.position / up), input.length);
    this.pending = input.slice(used);
    this.position -= used * up;
    return output;
  }
}

/**
 * Low-pass filter for outputs that fall `offset` (0 to 1) of a sample after an input sample.
 * @param {number} reach  Samples used on each side.
 * @param {number} cutoff  Relative to the input sample rate.
 * @param {number} offset
 */
function makeFilter(reach, cutoff, offset) {
  const filter = Float64Array.from({ length: 2 * reach }, (_, i) => {
    const distance = i - (reach - 1) - offset;
    if (Math.abs(distance) >= reach) return 0;
    const angle = Math.PI * 2 * cutoff * distance;
    const sinc = angle === 0 ? 1 : Math.sin(angle) / angle;
    return sinc * besselI0(KAISER_BETA * Math.sqrt(1 - (distance / reach) ** 2));
  });
  const sum = filter.reduce((total, value) => total + value, 0);
  return filter.map((value) => value / sum);
}
