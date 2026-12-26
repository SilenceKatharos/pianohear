"""Decides, frame by frame, which keys were struck. Same rules as src/strikes.js."""

from typing import Callable, NamedTuple, Optional

import numpy as np

FRAME_SECONDS = 0.02
LOWEST_KEY = 21
SOUNDING = 3  # index of the probability that a key is still sounding
LOOKS = (4, 7, 12)  # the network looks at each strike three times, this many frames after the attack
REPEAT_FRAMES = 5  # two strikes of the same key closer than this are one strike seen twice
CHORD_FRAMES = 4  # strikes this close together form a chord
HARMONIC_INTERVALS = {12, 19, 24, 28, 31, 36}  # semitones between notes that share many harmonics


class Strike(NamedTuple):
    midi: int
    time: float
    confidence: float
    expected: Optional[bool]  # None when nothing in particular was expected


class StrikePicker:
    def __init__(self, thresholds: dict):
        self.thresholds = thresholds
        self.lowest = np.min([thresholds[name] for name in ("free", "expected", "unexpected")], axis=0)
        self.reset()

    def reset(self) -> None:
        self.last: dict[int, float] = {}  # last strike of each key, in frames
        self.recent: list[np.ndarray] = []  # probabilities of the last frames

    def pick(
        self, index: int, probabilities: np.ndarray, is_expected: Callable[[float, int], Optional[bool]]
    ) -> list[Strike]:
        """`probabilities` is what the network says of frame `index`: 88 keys x 4."""
        strikes = {}
        self.recent = [*self.recent, probabilities][-(LOOKS[2] - LOOKS[0] + 1) :]
        for look, delay in enumerate(LOOKS):
            attack = index - delay + 0.5  # in frames
            if attack < 0:
                continue
            for key in np.flatnonzero(probabilities[:, look] > self.lowest[look]):
                midi, confidence = int(key) + LOWEST_KEY, float(probabilities[key, look])
                expected = is_expected(attack * FRAME_SECONDS, midi)
                if confidence <= self._threshold(expected, midi, attack, look) or self._is_repeat(midi, attack):
                    continue
                if expected is None and not self._has_sounded(key, look):
                    continue
                self.last[midi] = attack
                strikes[midi] = Strike(midi, attack * FRAME_SECONDS, confidence, expected)
        return list(strikes.values())

    def _has_sounded(self, key: int, look: int) -> bool:
        """A struck string sounds, if only for a moment; a knock or a voice does not.

        Looks back to the first look, because a short note may be over by the next ones.
        """
        frames = self.recent[-(LOOKS[look] - LOOKS[0] + 1) :]
        return any(frame[key, SOUNDING] >= self.thresholds["sounding"] for frame in frames)

    def _is_repeat(self, midi: int, attack: float) -> bool:
        return midi in self.last and attack - self.last[midi] < REPEAT_FRAMES

    def _threshold(self, expected: Optional[bool], midi: int, attack: float, look: int) -> float:
        if expected is None:
            return self.thresholds["free"][look]
        if expected:
            return self.thresholds["expected"][look]
        # the harmonics of a note can be taken for a higher key: next to a note just struck, ask for more evidence
        base = self.thresholds["unexpected"][look]
        for key, last in self.last.items():
            if abs(last - attack) <= CHORD_FRAMES and abs(midi - key) in HARMONIC_INTERVALS:
                return base + (1 - base) * self.thresholds["harmonic"]
        return base
