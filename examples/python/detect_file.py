"""Prints the notes played in a 16-bit WAV file: python detect_file.py recording.wav"""

import sys
import wave

import numpy as np

from pianohear import detect

if len(sys.argv) != 2:
    sys.exit("Usage: python detect_file.py recording.wav")

with wave.open(sys.argv[1]) as file:
    assert file.getsampwidth() == 2, "Only 16-bit WAV files are supported."
    sample_rate = file.getframerate()
    samples = np.frombuffer(file.readframes(file.getnframes()), "<i2")[:: file.getnchannels()] / 32768

for note in detect(samples, sample_rate):
    print(f"{note.time:.2f} s  {note.name:3}  {note.confidence:.2f}")
