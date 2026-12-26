"""The public interface: the Detector class for live sound, detect() for a complete recording."""

from __future__ import annotations

import json
import math
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, Optional

import numpy as np
import onnxruntime

from .resampler import Resampler
from .strikes import LOWEST_KEY, Strike, StrikePicker

FRAME = 480  # samples of one network frame, at 24 kHz: 20 ms
HIGHEST_KEY = LOWEST_KEY + 87
NAMES = ("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")

SILENT_FRAMES = 25  # half a second heard before every stream: without it, notes struck at once are missed
LONGEST_BLOCK_SECONDS = 2  # longer blocks are cut, to bound memory
FINAL_SILENCE_SECONDS = 0.4  # added at the end of a stream, so that the last strikes get their last look
REACTION_SECONDS = 0.3  # expected notes also apply to strikes that came just before the call to expect()


@dataclass(frozen=True)
class Note:
    """A piano key that was struck."""

    midi: int  # 21 (lowest key) to 108; 60 is middle C
    name: str  # such as "C4" or "F#3"
    time: float  # moment of the attack, in seconds from the start of the sound
    confidence: float  # from 0 to 1
    expected: Optional[bool] = None  # whether it was among the notes given to expect(); None when listening freely


@dataclass
class _Expectation:
    start: float
    end: float
    notes: frozenset


class Detector:
    """Tells which piano keys are struck in a stream of sound.

    model: "standard", or "small" for two to four times less work and less accuracy with chords; or the path
    of a folder that contains model.onnx and model.json.
    """

    def __init__(self, model: str | Path = "standard"):
        folder = _model_folder(model)
        self._session = _open_session(folder / "model.onnx")
        self._picker = StrikePicker(json.loads((folder / "model.json").read_text())["thresholds"])
        self._expectations: list[_Expectation] = []
        self._state = np.zeros(self._session.get_inputs()[1].shape, np.float32)
        self._run(np.zeros(SILENT_FRAMES * FRAME, np.float32))
        self._initial_state = self._state
        self._reset()

    def push(self, samples: np.ndarray, sample_rate: int) -> list[Note]:
        """Gives the next block of sound and returns the notes recognised thanks to it.

        samples: one channel, values between -1 and 1, any length. Keep the recorded level: do not normalise.
        """
        samples, sample_rate = _checked(samples, sample_rate)
        if self._resampler is None:
            self._resampler, self._sample_rate = Resampler(sample_rate), sample_rate
        elif sample_rate != self._sample_rate:
            raise ValueError(f"The sample rate changed from {self._sample_rate} to {sample_rate} Hz during a stream.")
        size = LONGEST_BLOCK_SECONDS * sample_rate
        return [note for i in range(0, len(samples), size) for note in self._push_block(samples[i : i + size])]

    def expect(self, notes: Optional[Iterable[int]]) -> None:
        """Says which notes should come next, for instance from a score: they are then recognised more reliably.

        Everything else is still reported, with expected=False. None goes back to listening freely.
        """
        expected = None if notes is None else frozenset(notes)
        for midi in expected or ():
            if midi not in range(LOWEST_KEY, HIGHEST_KEY + 1):
                raise ValueError(f"expect() takes midi numbers from {LOWEST_KEY} to {HIGHEST_KEY}, not {midi}.")

        if self._expectations:
            self._expectations[-1].end = min(self._expectations[-1].end, self._now)
        self._expectations = [e for e in self._expectations if e.end > self._now - 2 * REACTION_SECONDS]
        if expected is not None:
            self._expectations.append(_Expectation(self._now - REACTION_SECONDS, math.inf, expected))

    def stop(self) -> list[Note]:
        """Ends the stream and returns the notes struck at the very end. The next sound starts again at time 0."""
        notes = []
        if self._resampler is not None:
            silence = np.zeros(math.ceil(FINAL_SILENCE_SECONDS * self._sample_rate), np.float32)
            notes = self.push(silence, self._sample_rate)
        self._reset()
        return notes

    def _reset(self) -> None:
        self._resampler = None
        self._waiting = np.zeros(0, np.float32)
        self._state = self._initial_state
        self._frames = 0
        self._now = 0.0  # seconds of sound received
        self._picker.reset()
        current = [e for e in self._expectations if e.end == math.inf]
        self._expectations = [_Expectation(0, math.inf, e.notes) for e in current]

    def _push_block(self, samples: np.ndarray) -> list[Note]:
        sound = np.concatenate([self._waiting, self._resampler.process(samples)])
        self._now += len(samples) / self._sample_rate
        whole = len(sound) // FRAME * FRAME
        self._waiting = sound[whole:]
        if not whole:
            return []
        strikes = []
        for frame in self._run(sound[:whole]):
            strikes += self._picker.pick(self._frames, frame, self._is_expected)
            self._frames += 1
        return [_to_note(strike) for strike in strikes]

    def _run(self, audio: np.ndarray) -> np.ndarray:
        inputs = {"audio": audio, "state": self._state}
        probabilities, self._state = self._session.run(["probabilities", "next_state"], inputs)
        return probabilities

    def _is_expected(self, time: float, midi: int) -> Optional[bool]:
        current = [e for e in self._expectations if e.start <= time < e.end]
        return any(midi in e.notes for e in current) if current else None


def detect(samples: np.ndarray, sample_rate: int, model: str | Path = "standard") -> list[Note]:
    """Finds every note in a complete recording, in the order they were played."""
    detector = Detector(model)
    notes = detector.push(samples, sample_rate) + detector.stop()
    return sorted(notes, key=lambda note: (note.time, note.midi))


def _to_note(strike: Strike) -> Note:
    name = f"{NAMES[strike.midi % 12]}{strike.midi // 12 - 1}"
    return Note(strike.midi, name, strike.time, strike.confidence, strike.expected)


def _model_folder(model: str | Path) -> Path:
    if model not in ("standard", "small"):
        if not (Path(model) / "model.onnx").exists():
            raise ValueError(f'Unknown model "{model}". Use "standard", "small", or the folder of a model (model.onnx and model.json).')
        return Path(model)
    installed = Path(__file__).parent / "models" / model
    in_repository = Path(__file__).parents[2] / "models" / model
    return installed if installed.exists() else in_repository


def _open_session(path: Path) -> onnxruntime.InferenceSession:
    options = onnxruntime.SessionOptions()
    options.intra_op_num_threads = 1  # the network is too small to gain from more
    return onnxruntime.InferenceSession(str(path), options, providers=["CPUExecutionProvider"])


def _checked(samples: np.ndarray, sample_rate: int) -> tuple[np.ndarray, int]:
    """Catches the usual mistakes, which would otherwise only show as missing notes. Rate 48000.0 is 48000."""
    samples = np.asarray(samples)
    if samples.ndim != 1:
        raise ValueError(f"Samples must have one dimension (one channel), not the shape {samples.shape}.")
    if samples.dtype.kind != "f":
        raise ValueError(f"Samples must be floats between -1 and 1, not {samples.dtype}. Divide int16 by 32768.")
    if not _is_valid_rate(sample_rate):
        raise ValueError(f"The sample rate must be a whole number of Hz from 8000 to 384000, not {sample_rate!r}.")
    if len(samples) and not np.abs(samples).max() <= 100:
        raise ValueError("Samples must be between -1 and 1.")
    return samples.astype(np.float32, copy=False), int(sample_rate)


def _is_valid_rate(sample_rate: object) -> bool:
    return (
        isinstance(sample_rate, (int, float, np.integer, np.floating))
        and 8000 <= sample_rate <= 384000  # False for NaN
        and sample_rate == int(sample_rate)
    )
