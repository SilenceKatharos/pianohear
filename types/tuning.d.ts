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
export function measurePitch(samples: ArrayLike<number>, sampleRate: number, midi: number): Pitch | null;
/** @typedef {{ cents: number, midi: number }} Measure */
/**
 * Learns how the whole piano is tuned from the pitch of single notes, and starts afresh when the last notes contradict
 * what it had learned.
 *
 * Only the distance to the nearest semitone counts, so a wrong key does not mislead it. A piano 45 cents flat and one
 * 55 cents sharp then look the same; notes known in advance (`intended`) settle the question.
 */
export class TuningEstimator {
    /** Current estimate, or null as long as nothing is certain. @type {number | null} */
    cents: number | null;
    /** @type {Measure[]} */
    strikes: Measure[];
    /** @type {Measure[]} */
    intended: Measure[];
    /**
     * @param {number} cents  From measurePitch, for a note struck alone. Give it even when it is a whole semitone away:
     *   that is how a wrong estimate gets noticed.
     * @param {number} midi  The key heard.
     * @param {number | null} [intended]  The key that was expected, when it is this one or a neighbour.
     */
    add(cents: number, midi: number, intended?: number | null): void;
    isContradicted(): boolean;
    /**
     * The same pitches can mean a piano `cents` away or one on the other side of the semitone. Known notes decide; without
     * them, the smaller distance is more likely; when both are alike, nothing changes.
     * @param {number} cents
     */
    settleDirection(cents: number): number;
    /**
     * Do the known notes clearly say `cents` rather than `other`?
     * @param {number} cents
     * @param {number} other
     */
    areIntended(cents: number, other: number): boolean;
}
export type Pitch = {
    /**
     * Distance from the key, tuned to A = 440 Hz.
     */
    cents: number;
    /**
     * How much this pitch stands out from the others. Below about 1.5, do not trust it.
     */
    clarity: number;
};
export type Measure = {
    cents: number;
    midi: number;
};
