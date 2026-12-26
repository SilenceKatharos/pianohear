import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { createDetector } from '../src/index.js';

// A browser made of stubs: it counts what is opened and what is closed.
let contexts, tracks, requests, failure;

class FakeAudioContext {
  constructor(options) {
    this.options = options;
    this.state = 'suspended';
    this.sampleRate = options?.sampleRate ?? 48000;
    this.audioWorklet = { addModule: async () => {} };
    contexts.push(this);
  }
  async resume() { this.state = 'running'; }
  async close() { this.state = 'closed'; }
  createMediaStreamSource() {
    if (failure === 'source') throw new Error('cannot connect');
    return { connect() {} };
  }
}

class FakeWorkletNode { constructor() { this.port = {}; } }

function fakeStream(settings = {}, audio = true) {
  const track = { live: true, stop() { this.live = false; }, addEventListener() {}, getSettings: () => settings };
  tracks.push(track);
  return { getTracks: () => [track], getAudioTracks: () => (audio ? [track] : []) };
}

const saved = {};
beforeEach(() => {
  contexts = []; tracks = []; requests = 0; failure = null;
  for (const name of ['AudioContext', 'AudioWorkletNode', 'navigator']) saved[name] = Object.getOwnPropertyDescriptor(globalThis, name);
  const define = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  define('AudioContext', FakeAudioContext);
  define('AudioWorkletNode', FakeWorkletNode);
  define('navigator', { mediaDevices: { getUserMedia: async () => { requests++; await null; return fakeStream(); } } });
});
afterEach(() => {
  for (const [name, descriptor] of Object.entries(saved)) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else delete globalThis[name];
  }
});

test('the microphone and the audio context are closed when the connection fails after the permission', async () => {
  failure = 'source';
  const detector = await createDetector({ model: 'small' });
  await assert.rejects(detector.listen(), /cannot connect/);
  assert.ok(tracks.every((track) => !track.live), 'microphone still live');
  assert.ok(contexts.every((context) => context.state === 'closed'), 'audio context still open');
  assert.equal(detector.microphone, null);
});

test('a stream without audio is refused at once, and nothing stays open', async () => {
  const detector = await createDetector({ model: 'small' });
  await assert.rejects(detector.listen(fakeStream({}, false)), /no audio track/);
  assert.equal(contexts.length, 0);
});

test('a stream we were given is not stopped, the microphone we asked for is', async () => {
  const detector = await createDetector({ model: 'small' });
  const given = fakeStream();
  await detector.listen(given);
  detector.stop();
  assert.ok(given.getTracks()[0].live);
  assert.equal(contexts[0].state, 'closed');
  await detector.listen();
  detector.stop();
  assert.ok(tracks.at(-1).live === false);
});


test('listen() called again while the microphone opens waits for the same opening', async () => {
  const detector = await createDetector({ model: 'small' });
  const first = detector.listen();
  const second = detector.listen();
  await Promise.all([first, second]);
  assert.equal(requests, 1);
  assert.notEqual(detector.microphone, null);
  detector.stop();
  assert.ok(tracks.every((track) => !track.live));

  failure = 'source'; // a refusal reaches everyone who asked
  const results = await Promise.allSettled([detector.listen(), detector.listen()]);
  assert.deepEqual(results.map(({ status }) => status), ['rejected', 'rejected']);
});
