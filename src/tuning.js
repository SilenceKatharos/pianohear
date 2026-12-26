import { createFFT, createSpectrum } from './fft.js';
import { SAMPLE_RATE } from './spectrum.js';

/** Pitches tried around a key: up to 160 cents away, every 4 cents. */
const FARTHEST_CENTS = 160;
const STEP_CENTS = 4;
const STEPS = (2 * FARTHEST_CENTS) / STEP_CENTS + 1;

/** Shorter sounds do not separate neighbouring pitches. */
const SHORTEST_SECONDS = 0.09;
const FFT_SIZE = 32768;
const HIGHEST_PARTIAL_HZ = 9000;

/**
 * @typedef {object} Pitch
 * @property {number} cents  Distance from the key, tuned to A = 440 Hz.
 * @property {number} clarity  How much this pitch stands out from the others. Below about 1.5, do not trust it.
 */

/**
 * Measures how far a sound is from a piano key, by adding up the partials a string of that pitch would have.
 * @param {ArrayLike<number>} samples  Sound that follows the attack, 0.1 to 0.4 s of it.
 * @param {number} sampleRate
 * @param {number} midi
 * @returns {Pitch | null} null when the sound is too short.
 */
export function measurePitch(samples, sampleRate, midi) {
  if (samples.length < SHORTEST_SECONDS * sampleRate) return null;
  const { magnitudes, binWidth } = detailedSpectrum(samples, sampleRate);
  const sums = new Float64Array(STEPS);
  for (const partial of partials(midi)) {
    if (partial * 2 ** (FARTHEST_CENTS / 1200) > HIGHEST_PARTIAL_HZ) break;
    for (let step = 0; step < STEPS; step++) {
      const position = (partial * 2 ** (stepToCents(step) / 1200)) / binWidth;
      const bin = Math.floor(position);
      const between = position - bin;
      sums[step] += Math.sqrt(magnitudes[bin] * (1 - between) + magnitudes[bin + 1] * between);
    }
  }
  let best = 0;
  for (let step = 1; step < STEPS; step++) if (sums[step] > sums[best]) best = step;
  const median = Float64Array.from(sums).sort()[(STEPS - 1) / 2];
  return { cents: stepToCents(best), clarity: sums[best] / (median + 1e-12) };
}

/** @param {number} step */
const stepToCents = (step) => step * STEP_CENTS - FARTHEST_CENTS;

/** Frequencies of a piano string: stiffness pushes high partials a little sharp. @param {number} midi */
function partials(midi) {
  const fundamental = 440 * 2 ** ((midi - 69) / 12);
  const stiffness = Math.min(1.2e-3, 1.5e-4 * 2 ** (Math.max(0, midi - 60) / 12));
  const count = midi < 50 ? 8 : midi < 72 ? 5 : 3;
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    return fundamental * n * Math.sqrt(1 + stiffness * n * n);
  });
}

/** @type {Map<number, ReturnType<typeof createFFT>>} */
const transforms = new Map();

/** @param {ArrayLike<number>} samples  @param {number} sampleRate */
function detailedSpectrum(samples, sampleRate) {
  const size = 2 ** Math.ceil(Math.log2((FFT_SIZE * sampleRate) / SAMPLE_RATE) - 1e-9);
  const length = Math.min(samples.length, size);
  const padded = new Float32Array(size);
  const window = new Float64Array(size);
  for (let i = 0; i < length; i++) {
    padded[i] = samples[i];
    window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (length - 1));
  }
  const transform = transforms.get(size) ?? createFFT(size);
  transforms.set(size, transform);
  const spectrum = createSpectrum(size);
  transform(padded, 0, window, spectrum);
  return { magnitudes: spectrum.magnitudes, binWidth: sampleRate / size };
}

/** The estimate rests on the last strikes only. */
const REMEMBERED = 12;
const FEWEST_STRIKES = 3;
/** Strikes must agree: 1 when all give the same tuning, near 0 when they are spread out. */
const LEAST_AGREEMENT = 0.75;
/** Smaller changes are noise. */
const MIN_CHANGE_CENTS = 4;
/** When the last strikes agree on something this far from the estimate, it is another piano, or an estimate gone wrong. */
const CONTRADICTION_CENTS = 20;
/** Past this point, "very sharp" and "very flat" look alike. */
const AMBIGUOUS_CENTS = 38;
/** Two readings of the same pitches less than this apart in distance are equally likely. */
const EQUAL_CENTS = 10;
/** A network tuned farther than this would no longer hear a well-tuned piano, and could never find its way back. */
const MAX_CENTS = 50;

/** @typedef {{ cents: number, midi: number }} Measure */

/**
 * Learns how the whole piano is tuned from the pitch of single notes, and starts afresh when the last notes contradict
 * what it had learned.
 *
 * Only the distance to the nearest semitone counts, so a wrong key does not mislead it. A piano 45 cents flat and one
 * 55 cents sharp then look the same; notes known in advance (`intended`) settle the question.
 */
export class TuningEstimator {
  constructor() {
    /** Current estimate, or null as long as nothing is certain. @type {number | null} */
    this.cents = null;
    /** @type {Measure[]} */
    this.strikes = [];
    /** @type {Measure[]} */
    this.intended = [];
  }

  /**
   * @param {number} cents  From measurePitch, for a note struck alone. Give it even when it is a whole semitone away:
   *   that is how a wrong estimate gets noticed.
   * @param {number} midi  The key heard.
   * @param {number | null} [intended]  The key that was expected, when it is this one or a neighbour.
   */
  add(cents, midi, intended = null) {
    this.strikes = [...this.strikes, { cents, midi }].slice(-REMEMBERED);
    if (intended !== null) {
      this.intended = [...this.intended, { cents: cents + 100 * (midi - intended), midi: intended }].slice(-REMEMBERED);
    }
    if (this.isContradicted()) {
      this.strikes = this.strikes.slice(-FEWEST_STRIKES);
      this.intended = this.intended.slice(-FEWEST_STRIKES);
    }
    const mean = commonTuning(this.strikes);
    if (mean === null) return;
    const estimate = Math.max(-MAX_CENTS, Math.min(MAX_CENTS, this.settleDirection(mean)));
    if (this.cents === null || Math.abs(estimate - this.cents) > MIN_CHANGE_CENTS) this.cents = estimate;
  }

  isContradicted() {
    const latest = commonTuning(this.strikes.slice(-FEWEST_STRIKES));
    if (this.cents === null || latest === null) return false;
    return Math.abs(toNearestSemitone(latest - this.cents)) > CONTRADICTION_CENTS;
  }

  /**
   * The same pitches can mean a piano `cents` away or one on the other side of the semitone. Known notes decide; without
   * them, the smaller distance is more likely; when both are alike, nothing changes.
   * @param {number} cents
   */
  settleDirection(cents) {
    if (Math.abs(cents) <= AMBIGUOUS_CENTS) return cents;
    const opposite = cents > 0 ? cents - 100 : cents + 100;
    if (this.areIntended(opposite, cents)) return opposite;
    if (this.areIntended(cents, opposite)) return cents;
    const alike = Math.abs(opposite) - Math.abs(cents) < EQUAL_CENTS;
    return alike && this.cents !== null && Math.sign(this.cents) === Math.sign(opposite) ? opposite : cents;
  }

  /**
   * Do the known notes clearly say `cents` rather than `other`?
   * @param {number} cents
   * @param {number} other
   */
  areIntended(cents, other) {
    /** @param {number} value */
    const near = (value) => this.intended.filter((note) => Math.abs(note.cents - value) <= 16);
    const supporters = near(cents);
    const keys = new Set(supporters.map((note) => note.midi)).size;
    return supporters.length >= FEWEST_STRIKES && keys >= 2 && supporters.length > 2 * near(other).length;
  }
}

/**
 * The tuning on which several strikes of at least two keys agree, from -50 to 50, or null.
 * @param {Measure[]} strikes
 */
function commonTuning(strikes) {
  if (strikes.length < FEWEST_STRIKES || new Set(strikes.map((strike) => strike.midi)).size < 2) return null;
  // a mean of distances that wrap around every semitone
  let x = 0;
  let y = 0;
  for (const { cents } of strikes) {
    x += Math.cos((2 * Math.PI * cents) / 100);
    y += Math.sin((2 * Math.PI * cents) / 100);
  }
  const agreement = Math.hypot(x, y) / strikes.length;
  return agreement < LEAST_AGREEMENT ? null : (Math.atan2(y, x) / (2 * Math.PI)) * 100;
}

/** @param {number} cents */
const toNearestSemitone = (cents) => cents - 100 * Math.round(cents / 100);
