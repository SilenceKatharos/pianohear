import { createKernel } from './kernel.js';
import { KEYS, countFeatures } from './spectrum.js';

/** @typedef {import('./kernel.js').Kernel} Kernel */
/** @typedef {import('./model.js').Model} Model */

/** Values the network gives for each key: struck (first, second, third look), then sounding. */
export const OUTPUTS = 4;
export const SOUNDING = 3;

/** dense() writes rows of 8 values at least. */
const PADDED_OUTPUTS = 8;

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
  static async create(model) {
    return new Network(await createKernel(), model);
  }

  /**
   * @param {Kernel} kernel
   * @param {Model} model
   */
  constructor(kernel, model) {
    const { channels, units, blocks, novelty = false } = model.architecture;
    this.kernel = kernel;
    this.channels = channels;
    this.units = units;
    /** What the network needs from Spectrum. */
    this.novelty = novelty;

    /** @param {string} name */
    const weights = (name) => this.copy(model.tensors[name].values);
    /** @param {string} name */
    const dense = (name) => this.prepareDense(model, name);

    this.input = dense('input');
    if (this.input.inputs !== countFeatures(novelty)) {
      throw new Error(`The network expects ${this.input.inputs} numbers for each key, not ${countFeatures(novelty)}.`);
    }
    this.blocks = blocks.map((block, i) => ({
      ...block,
      filter: weights(`block${i}.filter.weight`),
      expand: dense(`block${i}.expand`),
      project: dense(`block${i}.project`),
      // the frames a filter over time looks back at, used as a ring
      past: Array.from({ length: (block.frames - 1) * block.dilation }, () => kernel.allocate(KEYS * channels)),
      next: 0,
    }));
    this.gruInput = dense('gru.input');
    this.gruState = dense('gru.state');
    this.output = dense('output');

    this.features = kernel.allocate(KEYS * this.input.inputs);
    this.hidden = kernel.allocate(KEYS * channels);
    this.filtered = kernel.allocate(KEYS * channels);
    this.expanded = kernel.allocate(KEYS * 2 * channels);
    this.projected = kernel.allocate(KEYS * channels);
    this.gates = kernel.allocate(KEYS * 3 * units);
    this.stateGates = kernel.allocate(KEYS * 3 * units);
    this.state = kernel.allocate(KEYS * units);
    this.joined = kernel.allocate(KEYS * (channels + units));
    this.scores = kernel.allocate(KEYS * PADDED_OUTPUTS);
  }

  /** Forgets everything heard so far. */
  reset() {
    const { kernel, channels, units } = this;
    for (const block of this.blocks) {
      for (const frame of block.past) kernel.view(frame, KEYS * channels).fill(0);
    }
    kernel.view(this.state, KEYS * units).fill(0);
  }

  /**
   * @param {Float32Array} features  One frame from Spectrum: 88 keys x countFeatures(novelty).
   * @returns {Float32Array} 88 keys x 4 probabilities.
   */
  process(features) {
    const { kernel, channels, units, hidden } = this;
    kernel.view(this.features, features.length).set(features);

    this.dense(this.input, this.features, hidden);
    kernel.relu(hidden, KEYS * channels);
    for (const block of this.blocks) this.processBlock(block);

    this.dense(this.gruInput, hidden, this.gates);
    this.dense(this.gruState, this.state, this.stateGates);
    kernel.gru_step(this.gates, this.stateGates, KEYS, units, this.state);

    this.joinHiddenAndState();
    this.dense(this.output, this.joined, this.scores);
    kernel.sigmoid_all(this.scores, KEYS * PADDED_OUTPUTS);
    return this.readScores();
  }

  /**
   * Residual block: filter each channel (across keys or over time), then mix the channels.
   * @param {Network['blocks'][number]} block
   */
  processBlock(block) {
    const { kernel, channels, hidden, filtered, expanded, projected } = this;
    if (block.frames === 1) kernel.convolve_rows(hidden, KEYS, channels, block.filter, block.keys, filtered);
    else this.filterOverTime(block);
    this.dense(block.expand, filtered, expanded);
    kernel.relu(expanded, KEYS * 2 * channels);
    this.dense(block.project, expanded, projected);
    const sum = kernel.view(hidden, KEYS * channels);
    const added = kernel.view(projected, KEYS * channels);
    for (let i = 0; i < sum.length; i++) sum[i] += added[i];
  }

  /** @param {Network['blocks'][number]} block */
  filterOverTime(block) {
    const { kernel, channels, hidden, filtered } = this;
    const { past, frames, dilation, filter } = block;
    const size = KEYS * channels;
    kernel.view(filtered, size).fill(0);
    // the ring holds exactly the frames needed: `next` is the oldest one, about to be replaced by this frame
    for (let i = 0; i < frames - 1; i++) {
      const frame = past[(block.next + i * dilation) % past.length];
      kernel.accumulate(frame, KEYS, channels, filter + 4 * i * channels, filtered);
    }
    kernel.accumulate(hidden, KEYS, channels, filter + 4 * (frames - 1) * channels, filtered);
    kernel.view(past[block.next], size).set(kernel.view(hidden, size));
    block.next = (block.next + 1) % past.length;
  }

  joinHiddenAndState() {
    const { kernel, channels, units } = this;
    const width = channels + units;
    const joined = kernel.view(this.joined, KEYS * width);
    const hidden = kernel.view(this.hidden, KEYS * channels);
    const state = kernel.view(this.state, KEYS * units);
    for (let key = 0; key < KEYS; key++) {
      joined.set(hidden.subarray(key * channels, (key + 1) * channels), key * width);
      joined.set(state.subarray(key * units, (key + 1) * units), key * width + channels);
    }
  }

  readScores() {
    const scores = this.kernel.view(this.scores, KEYS * PADDED_OUTPUTS);
    const probabilities = new Float32Array(KEYS * OUTPUTS);
    for (let key = 0; key < KEYS; key++) {
      for (let i = 0; i < OUTPUTS; i++) probabilities[key * OUTPUTS + i] = scores[key * PADDED_OUTPUTS + i];
    }
    return probabilities;
  }

  /** @param {Float32Array} values  @returns {number} Their address in the kernel. */
  copy(values) {
    const address = this.kernel.allocate(values.length);
    this.kernel.view(address, values.length).set(values);
    return address;
  }

  /**
   * @param {Model} model
   * @param {string} name
   */
  prepareDense(model, name) {
    const { shape: [inputs, outputs], values } = model.tensors[`${name}.weight`];
    const padded = Math.ceil(outputs / 8) * 8;
    const bias = this.kernel.allocate(padded);
    this.kernel.view(bias, outputs).set(model.tensors[`${name}.bias`].values);
    const packed = this.kernel.allocate(inputs * padded);
    this.kernel.pack_dense(this.copy(values), inputs, outputs, packed);
    return { inputs, outputs, packed, bias };
  }

  /**
   * @param {{ inputs: number, outputs: number, packed: number, bias: number }} layer
   * @param {number} from
   * @param {number} to
   */
  dense(layer, from, to) {
    this.kernel.dense(from, KEYS, layer.inputs, layer.packed, layer.bias, layer.outputs, to);
  }
}
