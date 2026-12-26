/** Tells which piano keys are struck in a stream of sound. */
export class Detector {
    /**
     * @param {DetectorOptions | 'standard' | 'small'} [options]  A model name is short for `{ model: name }`.
     * @returns {Promise<Detector>}
     */
    static create(options?: DetectorOptions | "standard" | "small"): Promise<Detector>;
    /**
     * Use `createDetector` instead: it loads the model.
     * @param {FrameStream} frames
     * @param {StrikePicker} picker
     */
    constructor(frames: FrameStream, picker: StrikePicker);
    frames: FrameStream;
    picker: StrikePicker;
    /** @type {{ [Event in keyof Listeners]: Set<Listeners[Event]> }} */
    listeners: { [Event in keyof Listeners]: Set<Listeners[Event]>; };
    /** @type {{ from: number, until: number, notes: Set<number> }[]} */
    expectations: {
        from: number;
        until: number;
        notes: Set<number>;
    }[];
    /** @type {{ close: () => void } | null} */
    microphone: {
        close: () => void;
    } | null;
    /** The last call to `listen`, finished or not. @type {Promise<void>} */
    opening: Promise<void>;
    stopping: boolean;
    now: number;
    stream: number;
    /**
     * Calls `listener` for every note struck ("note"), or when listening ends ("stop").
     * @template {keyof Listeners} Event
     * @param {Event} event
     * @param {Listeners[Event]} listener
     * @returns {() => void} Call it to stop being notified.
     */
    on<Event extends keyof Listeners>(event: Event, listener: Listeners[Event]): () => void;
    /**
     * Listens to the microphone. In a browser, call it from a click or a tap: sound cannot start otherwise.
     * Called again while the microphone is being opened, it waits for the same result.
     * @param {MediaStream} [stream]  Another source of sound than the default microphone.
     * @returns {Promise<void>}
     */
    listen(stream?: MediaStream): Promise<void>;
    /** @private @param {MediaStream | undefined} stream @param {{ close: () => void }} opening */
    private open;
    /**
     * Gives the next block of sound. Use it instead of `listen` when you already have the samples.
     * @param {Float32Array} samples  Mono, between -1 and 1, any length. Keep the recorded level: do not normalise.
     * @param {number} sampleRate  In Hz, the same for the whole stream.
     * @returns {Note[]} The notes recognised thanks to this block, also given to "note" listeners.
     */
    push(samples: Float32Array, sampleRate: number): Note[];
    /** @private @param {Float32Array} samples @param {number} sampleRate @returns {Note[]} */
    private pushPart;
    /**
     * Says which notes should come next, for instance from a score: they are then recognised more reliably. Everything
     * else is still reported, with `expected: false`.
     * @param {Iterable<number> | null} notes  Midi numbers, or null to go back to listening freely.
     */
    expect(notes: Iterable<number> | null): void;
    /**
     * Ends the stream: closes the microphone if it was open. The next sound starts again at time 0.
     * @returns {Note[]} Notes struck at the very end, also given to "note" listeners.
     */
    stop(): Note[];
    /** @private */
    private reset;
    /** @private @param {number} time  @param {number} midi */
    private isExpected;
}
/**
 * A piano key that was struck.
 */
export type Note = {
    /**
     * 21 (lowest key) to 108; 60 is middle C.
     */
    midi: number;
    /**
     * Such as "C4" or "F#3".
     */
    name: string;
    /**
     * Moment of the attack, in seconds from the start of the sound.
     */
    time: number;
    /**
     * From 0 to 1.
     */
    confidence: number;
    /**
     * Whether it was among the notes given to `expect`. Absent when listening freely.
     */
    expected?: boolean | undefined;
};
export type DetectorOptions = {
    /**
     * "standard" (default) or "small": about a quarter of the work, less accurate with chords.
     */
    model?: import("./model.js").Model | "standard" | "small" | undefined;
};
export type Listeners = {
    note: (note: Note) => void;
    stop: () => void;
};
import { FrameStream } from './frames.js';
import { StrikePicker } from './strikes.js';
