/**
 * @param {object} options
 * @param {MediaStream} [options.stream]  Listens to this stream instead of the default microphone.
 * @param {(samples: Float32Array, sampleRate: number) => void} options.onSamples
 * @param {() => void} options.onEnd  Called if the sound ends by itself, for instance when a microphone is unplugged.
 * @returns {Promise<{ close: () => void }>}
 */
export function openMicrophone({ stream, onSamples, onEnd }: {
    stream?: MediaStream | undefined;
    onSamples: (samples: Float32Array, sampleRate: number) => void;
    onEnd: () => void;
}): Promise<{
    close: () => void;
}>;
