"""Converts sound from any whole sample rate to 24 kHz, block by block. Same filter as src/resampler.js."""

from math import ceil, gcd

import numpy as np

TARGET_RATE = 24000
PASS = 9000  # the network looks up to 8.7 kHz: everything below this frequency is kept intact
KAISER_BETA = 8


class Resampler:
    def __init__(self, sample_rate: int):
        common = gcd(TARGET_RATE, sample_rate)
        self.up, self.down = TARGET_RATE // common, sample_rate // common

        # frequencies between `low` and `high` may fold back, but only above what the network looks at
        low = min(PASS, sample_rate * 0.42)
        high = min(TARGET_RATE, sample_rate) - low
        cutoff = (low + high) / 2 / sample_rate
        self.reach = ceil(5 * sample_rate / (high - low) / 2) + 1
        self.filters = np.stack([_filter(self.reach, cutoff, phase / self.up) for phase in range(self.up)])

        self.pending = np.zeros(self.reach - 1, np.float32)
        self.position = 0  # of the next output, in input samples x `up`, from the start of `pending`

    def process(self, samples: np.ndarray) -> np.ndarray:
        """Returns the samples at 24 kHz that can be computed so far."""
        sound = np.concatenate([self.pending, samples])
        last = (len(sound) - 2 * self.reach) * self.up + self.up - 1  # the filter must fit in the sound
        positions = np.arange(self.position, last + 1, self.down)
        starts, phases = np.divmod(positions, self.up)
        neighbours = sound[starts[:, None] + np.arange(2 * self.reach)]
        output = np.einsum("ij,ij->i", neighbours, self.filters[phases]).astype(np.float32)

        self.position += len(positions) * self.down
        used = min(self.position // self.up, len(sound))
        self.pending = sound[used:]
        self.position -= used * self.up
        return output


def _filter(reach: int, cutoff: float, offset: float) -> np.ndarray:
    """Low-pass filter for outputs that fall `offset` (0 to 1) of a sample after an input sample."""
    distance = np.arange(2 * reach) - (reach - 1) - offset
    window = np.i0(KAISER_BETA * np.sqrt(np.maximum(0, 1 - (distance / reach) ** 2))) * (np.abs(distance) < reach)
    values = np.sinc(2 * cutoff * distance) * window
    return values / values.sum()
