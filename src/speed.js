import { FRAME_SECONDS, FrameStream } from './frames.js';
import { FRAME, SAMPLE_RATE } from './spectrum.js';

const WARM_UP = 16;
const MEASURED = 50;

/**
 * Measures how fast this device runs a model. Takes a few tens of milliseconds.
 * @param {import('./model.js').Model} model
 * @returns {Promise<number>} Share of real time: 0.1 means that a second of sound takes 0.1 s to compute. To keep up
 *   on a busy device, stay under 0.5.
 */
export async function measureSpeed(model) {
  const stream = await FrameStream.create(model);
  const tone = Float32Array.from({ length: FRAME }, (_, i) => 0.05 * Math.sin(i / 8));
  for (let i = 0; i < WARM_UP; i++) stream.push(tone, SAMPLE_RATE);
  // The total of many frames: a clock that gives whole milliseconds (WebKit) would round each frame to 0 or 1.
  const start = performance.now();
  for (let i = 0; i < MEASURED; i++) stream.push(tone, SAMPLE_RATE);
  const perFrame = (performance.now() - start) / MEASURED;
  return perFrame / 1000 / FRAME_SECONDS;
}
