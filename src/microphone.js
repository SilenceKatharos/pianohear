/** The browser must not "improve" the sound: these filters are made for voice and damage piano notes. */
const RAW_SOUND = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };

/**
 * @param {object} options
 * @param {MediaStream} [options.stream]  Listens to this stream instead of the default microphone.
 * @param {(samples: Float32Array, sampleRate: number) => void} options.onSamples
 * @param {() => void} options.onEnd  Called if the sound ends by itself, for instance when a microphone is unplugged.
 * @returns {Promise<{ close: () => void }>}
 */
export async function openMicrophone({ stream, onSamples, onEnd }) {
  const source = stream ?? await askForMicrophone();
  /** @type {AudioContext | undefined} */
  let context;
  let open = true;
  const close = () => {
    open = false;
    if (!stream) source.getTracks().forEach((track) => track.stop()); // a stream we were given is not ours to stop
    if (context && context.state !== 'closed') context.close();
  };
  try { // whatever fails from here on, the microphone and the audio context must not stay open
    const [track] = source.getAudioTracks();
    if (!track) throw new Error('This stream has no audio track.');
    context = new AudioContext();
    await context.audioWorklet.addModule(new URL('./microphone-worklet.js', import.meta.url));
    await context.resume();
    const capture = new AudioWorkletNode(context, 'pianohear-capture', { numberOfOutputs: 0 });
    const { sampleRate } = context;
    capture.port.onmessage = ({ data }) => {
      if (open) onSamples(data, sampleRate);
    };
    context.createMediaStreamSource(source).connect(capture);
    track.addEventListener('ended', () => {
      if (open) onEnd();
    });
  } catch (error) {
    close();
    throw error;
  }
  return { close };
}

function askForMicrophone() {
  if (!globalThis.navigator?.mediaDevices) {
    throw new Error('No microphone access here. Browsers only allow it on https:// pages and on localhost.');
  }
  return navigator.mediaDevices.getUserMedia({ audio: RAW_SOUND });
}
