import { Detector } from '../src/detector.js';
import { StrikePicker } from '../src/strikes.js';

/** The thresholds of the models that come with the library. */
export const THRESHOLDS = {
  free: [0.8, 0.6, 0.45], sounding: 0.75, expected: [0.3, 0.2, 0.3], unexpected: [0.8, 0.6, 0.85], harmonic: 0.6,
};

const LOOKS = [4, 7, 12]; // frames after the attack
const SAMPLE_RATE = 24000; // one frame is 480 samples
const FRAME_SECONDS = 0.02;

/**
 * A detector without a network: what the network "says" is written down. `strikes` are
 * `{ midi, frame, looks: [p, p, p], sounding: boolean }`: the key struck at the start of `frame`, and how sure the
 * network is at each of its three looks.
 */
export function scriptedDetector(strikes) {
  const frames = {
    sampleRate: 0,
    received: 0, // samples
    count: 0, // frames given
    longest: 0, // longest block given to the network, in samples
    reset() { this.sampleRate = 0; this.received = 0; this.count = 0; },
    push(samples, sampleRate) {
      this.sampleRate = sampleRate;
      this.received += samples.length;
      this.longest = Math.max(this.longest, samples.length);
      const done = [];
      while ((this.count + 1) * 480 <= this.received) done.push(this.frame(this.count++));
      return done;
    },
    frame(index) {
      const probabilities = new Float32Array(88 * 4);
      for (const { midi, frame, looks, sounding } of strikes) {
        const key = midi - 21;
        LOOKS.forEach((delay, look) => {
          if (index === frame + delay) probabilities[key * 4 + look] = looks[look];
        });
        if (sounding && index >= frame + LOOKS[0] && index <= frame + LOOKS[2]) probabilities[key * 4 + 3] = 1;
      }
      return { index, time: (index + 1) * FRAME_SECONDS, probabilities };
    },
  };
  return new Detector(frames, new StrikePicker(THRESHOLDS));
}

/** Sound for `frames` frames: only its length matters to a scripted detector. */
export const sound = (frames) => new Float32Array(frames * 480);
export { SAMPLE_RATE };
