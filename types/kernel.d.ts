/**
 * A fresh kernel with its own memory: detectors never share state.
 * @returns {Promise<Kernel>}
 */
export function createKernel(): Promise<Kernel>;
/**
 * The compiled arithmetic (see kernel/kernel.c) and its memory.
 */
export type Kernel = {
    /**
     * Reserves `count` zeroed floats and returns their address.
     */
    allocate: (count: number) => number;
    /**
     * The floats at an address. Do not keep it
     * across a call to `allocate`, which may move the memory.
     */
    view: (address: number, count: number) => Float32Array;
    pack_dense: (weights: number, inputs: number, outputs: number, packed: number) => void;
    dense: (input: number, rows: number, inputs: number, packed: number, bias: number, outputs: number, output: number) => void;
    convolve_rows: (input: number, rows: number, channels: number, weights: number, size: number, output: number) => void;
    accumulate: (input: number, rows: number, channels: number, weights: number, output: number) => void;
    relu: (x: number, count: number) => void;
    sigmoid_all: (x: number, count: number) => void;
    gru_step: (fromInput: number, fromState: number, rows: number, units: number, state: number) => void;
};
