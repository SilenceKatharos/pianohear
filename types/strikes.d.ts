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
export const LOOKS: number[];
/** Decides, frame by frame, which keys were struck. Each strike is given once, at the first look that is sure. */
export class StrikePicker {
    /** @param {import('./model.js').Thresholds} thresholds */
    constructor(thresholds: import("./model.js").Thresholds);
    thresholds: import("./model.js").Thresholds;
    lowest: number[];
    /** Last strike of each key, in frames. @type {Map<number, number>} */
    last: Map<number, number>;
    /** Probabilities of the last frames, as far back as `hasSounded` needs. @type {Float32Array[]} */
    recent: Float32Array[];
    reset(): void;
    /**
     * @param {import('./frames.js').Frame} frame
     * @param {Context} [context]
     * @returns {Strike[]}
     */
    pick(frame: import("./frames.js").Frame, context?: Context): Strike[];
    /**
     * @param {{ midi: number, confidence: number, attack: number, look: number }} candidate
     * @param {Context} context
     * @returns {Strike | null}
     */
    judge({ midi, confidence, attack, look }: {
        midi: number;
        confidence: number;
        attack: number;
        look: number;
    }, { isExpected, isIgnored, reconsider }: Context): Strike | null;
    /**
     * The harmonics of a note can be taken for a higher key: next to a note just struck, an unexpected key needs more
     * evidence.
     * @param {boolean | undefined} expected
     * @param {number} midi
     * @param {number} attack
     * @param {number} look
     */
    threshold(expected: boolean | undefined, midi: number, attack: number, look: number): number;
    /**
     * A struck string sounds, if only for a moment; a knock or a voice does not. Looks back to the first look, because a
     * short note may be over by the next ones.
     * @param {number} midi
     * @param {number} look
     */
    hasSounded(midi: number, look: number): boolean;
    /** @param {number} midi  @param {number} attack */
    isRepeat(midi: number, attack: number): boolean;
}
/**
 * A key the network heard being struck.
 */
export type Strike = {
    midi: number;
    /**
     * Moment of the attack, in seconds from the start of the stream.
     */
    time: number;
    /**
     * Probability given by the network, from 0 to 1.
     */
    confidence: number;
    /**
     * Absent when nothing in particular was expected.
     */
    expected?: boolean | undefined;
    /**
     * Which look was sure enough: 0, 1 or 2.
     */
    look: number;
    /**
     * The key first heard, when `reconsider` changed it.
     */
    heardAs?: number | undefined;
};
/**
 * What is known besides the sound. Everything is optional.
 */
export type Context = {
    /**
     * Is this key expected at this time? Expected keys need less evidence, and others more. Return undefined when
     * nothing in particular is expected.
     */
    isExpected?: ((time: number, midi: number) => boolean | undefined) | undefined;
    /**
     * Should a strike be dropped, for instance because the application played that sound itself?
     */
    isIgnored?: ((time: number, midi: number) => boolean) | undefined;
    /**
     * Called for an unexpected strike. `recent` gives the last strike time of each key. Return null to keep the strike,
     * the midi number of the key it really was, or 'wait' to decide at the next look.
     */
    reconsider?: ((strike: Strike, recent: ReadonlyMap<number, number>) => "wait" | number | null) | undefined;
};
