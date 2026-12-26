import { SCALAR_KERNEL, SIMD_KERNEL } from './kernel.wasm.js';

/**
 * @typedef {object} Kernel  The compiled arithmetic (see kernel/kernel.c) and its memory.
 * @property {(count: number) => number} allocate  Reserves `count` zeroed floats and returns their address.
 * @property {(address: number, count: number) => Float32Array} view  The floats at an address. Do not keep it
 *   across a call to `allocate`, which may move the memory.
 * @property {(weights: number, inputs: number, outputs: number, packed: number) => void} pack_dense
 * @property {(input: number, rows: number, inputs: number, packed: number, bias: number, outputs: number, output: number) => void} dense
 * @property {(input: number, rows: number, channels: number, weights: number, size: number, output: number) => void} convolve_rows
 * @property {(input: number, rows: number, channels: number, weights: number, output: number) => void} accumulate
 * @property {(x: number, count: number) => void} relu
 * @property {(x: number, count: number) => void} sigmoid_all
 * @property {(fromInput: number, fromState: number, rows: number, units: number, state: number) => void} gru_step
 */

/** @type {Promise<WebAssembly.Module> | null} */
let compiled = null;

/** @param {string} base64 */
const decode = (base64) => Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

/** Browsers without WebAssembly SIMD (Safari before 16.4) reject the first build and get the slower one. */
function compile() {
  const simd = decode(SIMD_KERNEL);
  return WebAssembly.compile(WebAssembly.validate(simd) ? simd : decode(SCALAR_KERNEL));
}

/**
 * A fresh kernel with its own memory: detectors never share state.
 * @returns {Promise<Kernel>}
 */
export async function createKernel() {
  compiled ??= compile();
  const { exports } = await WebAssembly.instantiate(await compiled, {});
  const memory = /** @type {WebAssembly.Memory} */ (exports.memory);
  const functions = /** @type {any} */ (exports);
  return {
    ...functions,
    allocate(count) {
      const address = functions.allocate(count);
      if (!address) throw new Error('Not enough memory for pianohear.');
      return address;
    },
    view: (address, count) => new Float32Array(memory.buffer, address, count),
  };
}
