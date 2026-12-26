/**
 * @typedef {object} ComplexSpectrum  Values for size / 2 + 1 frequencies.
 * @property {Float64Array} re
 * @property {Float64Array} im
 * @property {Float64Array} magnitudes
 */
/** @param {number} size  Size of the transform.  @returns {ComplexSpectrum} */
export function createSpectrum(size: number): ComplexSpectrum;
/**
 * Fourier transform of a real signal, computed with a complex transform of half the size: even
 * samples go to the real part, odd samples to the imaginary part, and the two halves are untangled at the end.
 *
 * @param {number} size  A power of two.
 * @returns {(signal: ArrayLike<number>, start: number, window: ArrayLike<number>, spectrum: ComplexSpectrum) => void}
 *   Fills `spectrum` from `size` samples of `signal`, read from `start` and windowed.
 */
export function createFFT(size: number): (signal: ArrayLike<number>, start: number, window: ArrayLike<number>, spectrum: ComplexSpectrum) => void;
/**
 * Values for size / 2 + 1 frequencies.
 */
export type ComplexSpectrum = {
    re: Float64Array;
    im: Float64Array;
    magnitudes: Float64Array;
};
