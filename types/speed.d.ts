/**
 * Measures how fast this device runs a model. Takes a few tens of milliseconds.
 * @param {import('./model.js').Model} model
 * @returns {Promise<number>} Share of real time: 0.1 means that a second of sound takes 0.1 s to compute. To keep up
 *   on a busy device, stay under 0.5.
 */
export function measureSpeed(model: import("./model.js").Model): Promise<number>;
