/**
 * The parts behind the detector, for applications that need more than notes. See docs/advanced.md.
 */
export { Detector } from './detector.js';
export { FRAME_SECONDS, FrameStream } from './frames.js';
export { loadModel, parseModel } from './model.js';
export { measureSpeed } from './speed.js';
export { LOOKS, StrikePicker } from './strikes.js';
export { TuningEstimator, measurePitch } from './tuning.js';

/** @typedef {import('./frames.js').Frame} Frame */
/** @typedef {import('./model.js').Model} Model */
/** @typedef {import('./model.js').Thresholds} Thresholds */
/** @typedef {import('./strikes.js').Context} Context */
/** @typedef {import('./strikes.js').Strike} Strike */
/** @typedef {import('./tuning.js').Pitch} Pitch */
