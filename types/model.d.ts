/**
 * Loads one of the two models that come with the library. Each is read once and can serve several detectors.
 * @param {'standard' | 'small'} [name]
 * @returns {Promise<Model>}
 */
export function loadModel(name?: "standard" | "small"): Promise<Model>;
/**
 * Builds a model from the content of its two files, wherever they come from.
 * @param {any} description  Content of model.json, as text or already parsed.
 * @param {ArrayBuffer} weights  Content of weights.bin: little-endian floats.
 * @returns {Model}
 */
export function parseModel(description: any, weights: ArrayBuffer): Model;
/**
 * One residual block. It filters either across keys or over time.
 */
export type Block = {
    frames: number;
    keys: number;
    /**
     * Step between the frames it looks at.
     */
    dilation: number;
};
export type Tensor = {
    shape: number[];
    values: Float32Array;
};
/**
 * How sure the network must be, for its first, second and third look at a strike.
 */
export type Thresholds = {
    /**
     * When listening freely.
     */
    free: number[];
    /**
     * When listening freely, a key must also have been heard sounding, with this
     * probability.
     */
    sounding: number;
    /**
     * For the notes given to `expect`.
     */
    expected: number[];
    /**
     * For the others: a wrong note is worth being sure of.
     */
    unexpected: number[];
    /**
     * From 0 to 1: extra caution for an unexpected note that shares harmonics with one just
     * struck.
     */
    harmonic: number;
};
export type Model = {
    name: string;
    version: string;
    /**
     * novelty: the network
     * also sees what the strings already ringing do not explain (see novelty.js).
     */
    architecture: {
        channels: number;
        units: number;
        blocks: Block[];
        novelty?: boolean;
    };
    thresholds: Thresholds;
    tensors: Record<string, Tensor>;
};
