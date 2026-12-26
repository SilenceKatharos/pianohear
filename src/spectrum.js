import { createFFT, createSpectrum } from './fft.js';
import { Novelty } from './novelty.js';

export const SAMPLE_RATE = 24000;
/** Samples in one frame: 20 ms. */
export const FRAME = 480;
export const KEYS = 88;
/** Midi number of the lowest key. */
export const LOWEST_KEY = 21;

/** Bands per octave and number of bands: a third of a semitone each, from the lowest key (27.5 Hz) to 8.7 kHz. */
const BANDS_PER_OCTAVE = 36;
const BANDS = 300;
const LOWEST_FREQUENCY = 27.5;

/** What the network sees around each key: its own pitch, the octave below (0.5), and harmonics 2 to 8. */
const HARMONICS = [0.5, 1, 2, 3, 4, 5, 6, 7, 8];
/** For each harmonic, the band itself and the one on each side. */
const BANDS_PER_KEY = HARMONICS.length * 3;

/**
 * Long windows separate low notes, short ones date the attack. Each window rises slowly and falls fast, so that the
 * newest sound weighs as much as possible. The short one is taken twice per frame.
 */
const WINDOWS = [
  { size: 4096, fall: 512 },
  { size: 2048, fall: 384 },
  { size: 1024, fall: 256 },
];
const VIEWS = [
  { window: 0, delay: 0 },
  { window: 1, delay: 0 },
  { window: 2, delay: FRAME / 2 },
  { window: 2, delay: 0 },
];
const HISTORY = WINDOWS[0].size;
/** Views whose novelty is measured too, for the models that use it (see novelty.js). */
const NOVELTY_VIEWS = [1, 3];

const GLOBAL_FEATURES = 7;

/**
 * Numbers describing one key in one frame.
 * @param {boolean} novelty
 */
export const countFeatures = (novelty) =>
  (VIEWS.length + (novelty ? NOVELTY_VIEWS.length : 0)) * BANDS_PER_KEY + GLOBAL_FEATURES;

/** Levels are measured below the loudest recent band, over this range. */
const RANGE_DB = 80;
/** That reference falls back slowly (8 dB per second), and never below the noise of a silent room. */
const REFERENCE_FALL_DB = 0.16;
const QUIETEST_REFERENCE_DB = -78;

/** @typedef {import('./fft.js').ComplexSpectrum} ComplexSpectrum */

/** @typedef {{ bin: number, weight: number }[]} Band */

/** @param {{ size: number, fall: number }} window */
function makeWindow({ size, fall }) {
  const rise = size - fall;
  const values = Float64Array.from({ length: size }, (_, i) => (i < rise
    ? Math.sin((Math.PI / 2) * (i + 0.5) / rise) ** 2
    : Math.cos((Math.PI / 2) * (i - rise + 0.5) / fall) ** 2));
  const sum = values.reduce((total, value) => total + value, 0);
  return values.map((value) => (value * 2) / sum); // a sine of amplitude 1 measures 1
}

/**
 * Triangular bands, never narrower than one FFT bin.
 * @param {number} size  Window size.
 * @param {number} cents  Tuning of the piano: moves every band.
 * @returns {Band[]}
 */
function makeBands(size, cents) {
  const binWidth = SAMPLE_RATE / size;
  const lowest = LOWEST_FREQUENCY * 2 ** (cents / 1200);
  return Array.from({ length: BANDS }, (_, i) => {
    const centre = lowest * 2 ** (i / BANDS_PER_OCTAVE);
    const width = Math.max(centre * (2 ** (1 / BANDS_PER_OCTAVE) - 1), binWidth);
    const first = Math.max(0, Math.floor((centre - width) / binWidth));
    const last = Math.min(size / 2, Math.ceil((centre + width) / binWidth));
    const band = [];
    for (let bin = first; bin <= last; bin++) {
      const weight = 1 - Math.abs(bin * binWidth - centre) / width;
      if (weight > 0) band.push({ bin, weight });
    }
    const sum = band.reduce((total, { weight }) => total + weight, 0);
    return band.map(({ bin, weight }) => ({ bin, weight: weight / Math.max(sum, 1e-9) }));
  });
}

/**
 * Fills `levels` with the decibels of each band.
 * @param {Float64Array} magnitudes
 * @param {Band[]} bands
 * @param {Float32Array} levels
 * @returns {number} The loudest one.
 */
function measureBands(magnitudes, bands, levels) {
  let loudest = -Infinity;
  bands.forEach((band, i) => {
    let sum = 0;
    for (let j = 0; j < band.length; j++) sum += magnitudes[band[j].bin] * band[j].weight;
    const level = 20 * Math.log10(sum + 1e-6);
    levels[i] = level;
    if (level > loudest) loudest = level;
  });
  return loudest;
}

/** For each key, the bands to look at. Bands beyond the spectrum point to one extra band, always 0. */
const KEY_BANDS = Int32Array.from({ length: KEYS * BANDS_PER_KEY }, (_, i) => {
  const key = Math.floor(i / BANDS_PER_KEY);
  const harmonic = HARMONICS[Math.floor((i % BANDS_PER_KEY) / 3)];
  const side = (i % 3) - 1;
  const band = 3 * key + Math.round(BANDS_PER_OCTAVE * Math.log2(harmonic)) + side;
  return band >= 0 && band < BANDS ? band : BANDS;
});

/** Turns sound into what the network sees: for each key, the level of its harmonics in four short-time spectra. */
export class Spectrum {
  /** @param {{ novelty?: boolean }} [options]  novelty: adds what the strings already ringing do not explain. */
  constructor({ novelty = false } = {}) {
    this.windows = WINDOWS.map((window) => ({
      size: window.size,
      values: makeWindow(window),
      transform: createFFT(window.size),
      spectrum: createSpectrum(window.size),
    }));
    this.levels = VIEWS.map(() => new Float32Array(BANDS + 1));
    this.novelties = (novelty ? NOVELTY_VIEWS : []).map((view) => ({
      view,
      novelty: new Novelty(WINDOWS[VIEWS[view].window].size),
      levels: new Float32Array(BANDS + 1),
    }));
    this.features = new Float32Array(KEYS * countFeatures(novelty));
    this.history = new Float32Array(HISTORY + FRAME);
    this.reference = -Infinity;
    this.bands = WINDOWS.map(({ size }) => makeBands(size, 0));
  }

  /** @param {number} cents  How far the piano is from A = 440 Hz. */
  tune(cents) {
    this.bands = WINDOWS.map(({ size }) => makeBands(size, cents));
  }

  reset() {
    this.history.fill(0);
    this.reference = -Infinity;
    for (const { novelty } of this.novelties) novelty.reset();
  }

  /**
   * @param {ArrayLike<number>} frame  FRAME samples at SAMPLE_RATE.
   * @returns {Float32Array} 88 keys x countFeatures(). Reused by the next call.
   */
  process(frame) {
    this.history.copyWithin(0, FRAME);
    this.history.set(frame, HISTORY);

    const loudest = this.measureLevels();
    this.reference = Math.max(this.reference - REFERENCE_FALL_DB, loudest);
    for (const levels of this.levels) this.normalise(levels);
    for (const { levels } of this.novelties) this.normalise(levels);
    return this.arrangeByKey(loudest);
  }

  /** Fills every `levels` with decibels and returns the loudest one, novelty left aside. */
  measureLevels() {
    let loudest = QUIETEST_REFERENCE_DB;
    VIEWS.forEach(({ window: index, delay }, view) => {
      const { size, values, transform, spectrum } = this.windows[index];
      transform(this.history, HISTORY + FRAME - delay - size, values, spectrum);
      loudest = Math.max(loudest, measureBands(spectrum.magnitudes, this.bands[index], this.levels[view]));
      const added = this.novelties.find((novelty) => novelty.view === view);
      if (added) measureBands(added.novelty.measure(spectrum), this.bands[index], added.levels);
    });
    return loudest;
  }

  /**
   * Decibels become 1 at the reference and 0 at the bottom of the range.
   * @param {Float32Array} levels
   */
  normalise(levels) {
    for (let i = 0; i < BANDS; i++) {
      levels[i] = Math.min(1.2, Math.max(0, (levels[i] - this.reference) / RANGE_DB + 1));
    }
    levels[BANDS] = 0;
  }

  /** @param {number} loudest */
  arrangeByKey(loudest) {
    const { features, levels, novelties, reference } = this;
    /** @param {Float32Array} view */
    const mean = (view) => view.reduce((sum, level) => sum + level, 0) / (BANDS + 1);
    const loudness = [
      (reference + 40) / 20,
      (loudest - reference) / 20,
      mean(levels[3]) * 2,
      mean(levels[1]) * 2,
    ];
    let next = 0;
    /** @param {Float32Array} view  @param {number} key */
    const addBands = (view, key) => {
      for (let i = 0; i < BANDS_PER_KEY; i++) features[next++] = view[KEY_BANDS[key * BANDS_PER_KEY + i]];
    };
    for (let key = 0; key < KEYS; key++) {
      for (const view of levels) addBands(view, key);
      for (const value of loudness) features[next++] = value;
      const position = key / 43.5 - 1; // -1 for the lowest key, 1 for the highest
      features[next++] = position;
      features[next++] = position ** 2;
      features[next++] = position ** 3;
      for (const added of novelties) addBands(added.levels, key);
    }
    return features;
  }
}
