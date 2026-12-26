import wave

import numpy as np
from huggingface_hub import snapshot_download
from pianohear import Detector

folder = snapshot_download("SilenceKatharos/pianohear")
detector = Detector(f"{folder}/standard")

with wave.open("recording.wav") as file:  # 16-bit; of several channels, the first is kept
    sample_rate = file.getframerate()
    samples = np.frombuffer(file.readframes(file.getnframes()), "<i2")[:: file.getnchannels()] / 32768

for note in detector.push(samples, sample_rate) + detector.stop():
    print(f"{note.name} {note.time:.2f}")
