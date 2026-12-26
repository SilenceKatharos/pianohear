import { FRAME_SECONDS } from './frames.js';
import { OUTPUTS, SOUNDING } from './network.js';
import { KEYS, LOWEST_KEY } from './spectrum.js';

/**
 * @typedef {object} Strike  A key the network heard being struck.
 * @property {number} midi
 * @property {number} time  Moment of the attack, in seconds from the start of the stream.
 * @property {number} confidence  Probability given by the network, from 0 to 1.
 * @property {boolean} [expected]  Absent when nothing in particular was expected.
 * @property {number} look  Which look was sure enough: 0, 1 or 2.
 * @property {number} [heardAs]  The key first heard, when `reconsider` changed it.
 *
 * @typedef {object} Context  What is known besides the sound. Everything is optional.
 * @property {(time: number, midi: number) => boolean | undefined} [isExpected]
 *   Is this key expected at this time? Expected keys need less evidence, and others more. Return undefined when
 *   nothing in particular is expected.
 * @property {(time: number, midi: number) => boolean} [isIgnored]
 *   Should a strike be dropped, for instance because the application played that sound itself?
 * @property {(strike: Strike, recent: ReadonlyMap<number, number>) => 'wait' | number | null} [reconsider]
 *   Called for an unexpected strike. `recent` gives the last strike time of each key. Return null to keep the strike,
 *   the midi number of the key it really was, or 'wait' to decide at the next look.
 */

/** The network looks at each strike three times, this many frames after the attack. */
export const LOOKS = [4, 7, 12];

/** Two strikes of the same key closer than this are one strike seen twice. */
const REPEAT_FRAMES = 5;
/** Strikes this close together form a chord. */
const CHORD_FRAMES = 4;
/** Distances, in semitones, between notes that share many harmonics. */
const HARMONIC_INTERVALS = new Set([12, 19, 24, 28, 31, 36]);

/** Decides, frame by frame, which keys were struck. Each strike is given once, at the first look that is sure. */
export class StrikePicker {
  /** @param {import('./model.js').Thresholds} thresholds */
  constructor(thresholds) {
    this.thresholds = thresholds;
    const { free, expected, unexpected } = thresholds;
    this.lowest = LOOKS.map((_, look) => Math.min(free[look], expected[look], unexpected[look]));
    /** Last strike of each key, in frames. @type {Map<number, number>} */
    this.last = new Map();
    /** Probabilities of the last frames, as far back as `hasSounded` needs. @type {Float32Array[]} */
    this.recent = [];
  }

  reset() {
    this.last.clear();
    this.recent = [];
  }

  /**
   * @param {import('./frames.js').Frame} frame
   * @param {Context} [context]
   * @returns {Strike[]}
   */
  pick(frame, context = {}) {
    /** @type {Map<number, Strike>} */
    const strikes = new Map();
    this.recent = [...this.recent, frame.probabilities].slice(-(LOOKS[2] - LOOKS[0] + 1));
    LOOKS.forEach((delay, look) => {
      const attack = frame.index - delay + 0.5; // in frames
      if (attack < 0) return;
      for (let key = 0; key < KEYS; key++) {
        const confidence = frame.probabilities[key * OUTPUTS + look];
        if (confidence <= this.lowest[look]) continue; // most keys, most of the time
        const strike = this.judge({ midi: key + LOWEST_KEY, confidence, attack, look }, context);
        if (strike) strikes.set(strike.midi, strike);
      }
    });
    return [...strikes.values()];
  }

  /**
   * @param {{ midi: number, confidence: number, attack: number, look: number }} candidate
   * @param {Context} context
   * @returns {Strike | null}
   */
  judge({ midi, confidence, attack, look }, { isExpected, isIgnored, reconsider }) {
    const time = attack * FRAME_SECONDS;
    const expected = isExpected?.(time, midi);
    if (confidence <= this.threshold(expected, midi, attack, look) || this.isRepeat(midi, attack)) return null;
    if (expected === undefined && !this.hasSounded(midi, look)) return null;

    /** @type {Strike} */
    const strike = { midi, time, confidence, expected, look };
    if (isIgnored?.(time, midi)) {
      this.last.set(midi, attack);
      return null;
    }
    if (!expected && reconsider) {
      const answer = reconsider(strike, new Map([...this.last].map(([key, frames]) => [key, frames * FRAME_SECONDS])));
      if (answer === 'wait') return null;
      if (answer !== null) {
        this.last.set(midi, attack).set(answer, attack);
        return { ...strike, midi: answer, expected: true, heardAs: midi };
      }
    }
    this.last.set(midi, attack);
    return strike;
  }

  /**
   * The harmonics of a note can be taken for a higher key: next to a note just struck, an unexpected key needs more
   * evidence.
   * @param {boolean | undefined} expected
   * @param {number} midi
   * @param {number} attack
   * @param {number} look
   */
  threshold(expected, midi, attack, look) {
    const thresholds = this.thresholds;
    if (expected === undefined) return thresholds.free[look];
    if (expected) return thresholds.expected[look];
    const base = thresholds.unexpected[look];
    for (const [key, last] of this.last) {
      const together = Math.abs(last - attack) <= CHORD_FRAMES;
      if (together && HARMONIC_INTERVALS.has(Math.abs(midi - key))) return base + (1 - base) * thresholds.harmonic;
    }
    return base;
  }

  /**
   * A struck string sounds, if only for a moment; a knock or a voice does not. Looks back to the first look, because a
   * short note may be over by the next ones.
   * @param {number} midi
   * @param {number} look
   */
  hasSounded(midi, look) {
    const frames = this.recent.slice(-(LOOKS[look] - LOOKS[0] + 1));
    const index = (midi - LOWEST_KEY) * OUTPUTS + SOUNDING;
    return frames.some((probabilities) => probabilities[index] >= this.thresholds.sounding);
  }

  /** @param {number} midi  @param {number} attack */
  isRepeat(midi, attack) {
    const last = this.last.get(midi);
    return last !== undefined && attack - last < REPEAT_FRAMES;
  }
}
