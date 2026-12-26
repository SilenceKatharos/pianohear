/** @typedef {import('./kernel.js').Kernel} Kernel */
/** @typedef {import('./model.js').Model} Model */
/** Values the network gives for each key: struck (first, second, third look), then sounding. */
export const OUTPUTS: 4;
export const SOUNDING: 3;
/**
 * The neural network, one 20 ms frame at a time.
 *
 * It sees the same small picture around every key (its harmonics, see spectrum.js) and treats all 88 keys with the
 * same weights. A few residual blocks look at neighbouring keys and at the last frames, then a gated recurrent unit
 * gives each key a memory: what was already ringing before the strike.
 */
export class Network {
    /**
     * @param {Model} model
     * @returns {Promise<Network>}
     */
    static create(model: Model): Promise<Network>;
    /**
     * @param {Kernel} kernel
     * @param {Model} model
     */
    constructor(kernel: Kernel, model: Model);
    kernel: import("./kernel.js").Kernel;
    channels: number;
    units: number;
    /** What the network needs from Spectrum. */
    novelty: boolean;
    input: {
        inputs: number;
        outputs: number;
        packed: number;
        bias: number;
    };
    blocks: {
        filter: number;
        expand: {
            inputs: number;
            outputs: number;
            packed: number;
            bias: number;
        };
        project: {
            inputs: number;
            outputs: number;
            packed: number;
            bias: number;
        };
        past: number[];
        next: number;
        frames: number;
        keys: number;
        /**
         * Step between the frames it looks at.
         */
        dilation: number;
    }[];
    gruInput: {
        inputs: number;
        outputs: number;
        packed: number;
        bias: number;
    };
    gruState: {
        inputs: number;
        outputs: number;
        packed: number;
        bias: number;
    };
    output: {
        inputs: number;
        outputs: number;
        packed: number;
        bias: number;
    };
    features: number;
    hidden: number;
    filtered: number;
    expanded: number;
    projected: number;
    gates: number;
    stateGates: number;
    state: number;
    joined: number;
    scores: number;
    /** Forgets everything heard so far. */
    reset(): void;
    /**
     * @param {Float32Array} features  One frame from Spectrum: 88 keys x countFeatures(novelty).
     * @returns {Float32Array} 88 keys x 4 probabilities.
     */
    process(features: Float32Array): Float32Array;
    /**
     * Residual block: filter each channel (across keys or over time), then mix the channels.
     * @param {Network['blocks'][number]} block
     */
    processBlock(block: Network["blocks"][number]): void;
    /** @param {Network['blocks'][number]} block */
    filterOverTime(block: Network["blocks"][number]): void;
    joinHiddenAndState(): void;
    readScores(): Float32Array<ArrayBuffer>;
    /** @param {Float32Array} values  @returns {number} Their address in the kernel. */
    copy(values: Float32Array): number;
    /**
     * @param {Model} model
     * @param {string} name
     */
    prepareDense(model: Model, name: string): {
        inputs: number;
        outputs: number;
        packed: number;
        bias: number;
    };
    /**
     * @param {{ inputs: number, outputs: number, packed: number, bias: number }} layer
     * @param {number} from
     * @param {number} to
     */
    dense(layer: {
        inputs: number;
        outputs: number;
        packed: number;
        bias: number;
    }, from: number, to: number): void;
}
export type Kernel = import("./kernel.js").Kernel;
export type Model = import("./model.js").Model;
