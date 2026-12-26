/**
 * @typedef {object} Block  One residual block. It filters either across keys or over time.
 * @property {number} frames
 * @property {number} keys
 * @property {number} dilation  Step between the frames it looks at.
 *
 * @typedef {object} Tensor
 * @property {number[]} shape
 * @property {Float32Array} values
 *
 * @typedef {object} Thresholds  How sure the network must be, for its first, second and third look at a strike.
 * @property {number[]} free  When listening freely.
 * @property {number} sounding  When listening freely, a key must also have been heard sounding, with this
 *   probability.
 * @property {number[]} expected  For the notes given to `expect`.
 * @property {number[]} unexpected  For the others: a wrong note is worth being sure of.
 * @property {number} harmonic  From 0 to 1: extra caution for an unexpected note that shares harmonics with one just
 *   struck.
 *
 * @typedef {object} Model
 * @property {string} name
 * @property {string} version
 * @property {{ channels: number, units: number, blocks: Block[], novelty?: boolean }} architecture  novelty: the network
 *   also sees what the strings already ringing do not explain (see novelty.js).
 * @property {Thresholds} thresholds
 * @property {Record<string, Tensor>} tensors
 */

/**
 * The formats this code reads. The number changes when a model needs new code, not when weights change.
 * 2: `architecture` may contain `novelty`.
 */
const FORMATS = [1, 2];

const FILES = {
  standard: {
    description: new URL('../models/standard/model.json', import.meta.url),
    weights: new URL('../models/standard/weights.bin', import.meta.url),
  },
  small: {
    description: new URL('../models/small/model.json', import.meta.url),
    weights: new URL('../models/small/weights.bin', import.meta.url),
  },
};

/** @type {Map<string, Promise<Model>>} */
const loaded = new Map();

/**
 * Loads one of the two models that come with the library. Each is read once and can serve several detectors.
 * @param {'standard' | 'small'} [name]
 * @returns {Promise<Model>}
 */
export function loadModel(name = 'standard') {
  const files = FILES[name];
  if (!files) return Promise.reject(new TypeError(`Unknown model "${name}". Use "standard" or "small".`));
  let model = loaded.get(name);
  if (!model) {
    model = Promise.all([read(files.description), read(files.weights)])
      .then(([description, weights]) => parseModel(new TextDecoder().decode(description), weights));
    model.catch(() => loaded.delete(name)); // a failed download can be tried again
    loaded.set(name, model);
  }
  return model;
}

/**
 * Builds a model from the content of its two files, wherever they come from.
 * @param {any} description  Content of model.json, as text or already parsed.
 * @param {ArrayBuffer} weights  Content of weights.bin: little-endian floats.
 * @returns {Model}
 */
export function parseModel(description, weights) {
  if (typeof description === 'string') description = parseJson(description);
  if (!FORMATS.includes(description.format)) {
    throw new Error(`This version of the library reads models of formats ${FORMATS.join(' and ')}, not ${description.format}.`);
  }
  const { channels, units } = description.architecture ?? {};
  if (channels % 8 || units % 8) { // the kernel works on whole vectors, and would write outside its memory
    throw new Error(`The numbers of channels and units must be multiples of 8, not ${channels} and ${units}.`);
  }
  /** @type {Record<string, Tensor>} */
  const tensors = {};
  let offset = 0;
  for (const { name, shape } of description.tensors) {
    const count = shape.reduce((/** @type {number} */ product, /** @type {number} */ size) => product * size, 1);
    if (offset + 4 * count > weights.byteLength) throw new Error('weights.bin does not match model.json: too short.');
    tensors[name] = { shape, values: new Float32Array(weights, offset, count) };
    offset += 4 * count;
  }
  if (offset !== weights.byteLength) throw new Error('weights.bin does not match model.json: too long.');
  return { ...description, tensors };
}

/** @param {string} text */
function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `model.json is not JSON: it starts with "${text.slice(0, 20)}". A development server may answer with a web page ` +
      'instead of the file: see "Bundlers" in the README.',
    );
  }
}

/** @param {URL} url  @returns {Promise<ArrayBuffer>} */
async function read(url) {
  if (url.protocol === 'file:') {
    // Node only: bundlers must leave this import alone
    const { readFile } = await import(/* webpackIgnore: true */ /* @vite-ignore */ 'node:fs/promises');
    const { buffer, byteOffset, byteLength } = await readFile(url);
    return /** @type {ArrayBuffer} */ (buffer.slice(byteOffset, byteOffset + byteLength));
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Cannot load the pianohear model: ${response.status} for ${url}`);
  return response.arrayBuffer();
}
