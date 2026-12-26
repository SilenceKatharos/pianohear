"""python -m unittest discover test"""

import json
import sys
import unittest
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "python"))

from pianohear import Detector, detect  # noqa: E402
from pianohear.resampler import Resampler  # noqa: E402

FRAMES_BEFORE_SOUND = 25


def read(name):
    with wave.open(str(HERE / "sounds" / name)) as file:
        return np.frombuffer(file.readframes(file.getnframes()), "<i2") / 32768, file.getframerate()


def summary(notes):
    return [(note.midi, round(note.time, 2)) for note in notes]


class DetectTest(unittest.TestCase):
    def test_finds_the_notes_played(self):
        for recording in json.loads((HERE / "sounds" / "notes.json").read_text()):
            notes = detect(*read(recording["file"]))
            played = sorted((note["time"], note["midi"]) for note in recording["notes"])
            found = sorted((min(played, key=lambda p: (abs(p[1] - n.midi), abs(p[0] - n.time)))[0], n.midi) for n in notes)
            self.assertEqual(found, played, recording["file"])

    def test_model_gives_the_probabilities_of_the_training_code(self):
        samples, sample_rate = read("chords.wav")
        audio = Resampler(sample_rate).process(samples)[: 60 * 480]
        for model in ("standard", "small"):
            detector = Detector(model)
            computed = detector._run(audio)
            reference = np.fromfile(HERE / "reference" / f"{model}.bin", "<f4").reshape(60, 88, 4)
            self.assertLess(np.abs(computed - reference).max(), 2e-5)

    def test_block_size_does_not_matter(self):
        samples, sample_rate = read("melody.wav")
        detector = Detector("small")
        notes = [note for i in range(0, len(samples), 1000) for note in detector.push(samples[i : i + 1000], sample_rate)]
        self.assertEqual(summary(notes + detector.stop()), summary(detect(samples, sample_rate, "small")))

    def test_silence_has_no_notes(self):
        self.assertEqual(detect(np.zeros(48000), 48000), [])


class ExpectTest(unittest.TestCase):
    def test_tells_whether_notes_were_expected(self):
        samples, sample_rate = read("melody.wav")
        detector = Detector()
        detector.expect([60, 64])
        notes = detector.push(samples, sample_rate) + detector.stop()
        self.assertEqual({note.midi for note in notes if note.expected}, {60, 64})
        self.assertIsNone(detect(samples, sample_rate)[0].expected)

    def test_refuses_notes_outside_the_keyboard(self):
        with self.assertRaisesRegex(ValueError, "21 to 108"):
            Detector("small").expect([12])


class MistakesTest(unittest.TestCase):
    def test_wrong_sound_is_refused(self):
        detector = Detector("small")
        for samples, message in (
            (np.zeros((100, 2)), "one channel"),
            (np.zeros(100, np.int16), "Divide int16"),
            (np.full(100, 5000.0), "between -1 and 1"),
            (np.full(100, np.nan), "between -1 and 1"),
        ):
            with self.assertRaisesRegex(ValueError, message):
                detector.push(samples, 48000)
        with self.assertRaisesRegex(ValueError, "sample rate"):
            detector.push(np.zeros(100), 4000)
        with self.assertRaisesRegex(ValueError, "not '48000'"):
            detector.push(np.zeros(100), "48000")

    def test_a_whole_rate_given_as_a_float_is_accepted(self):
        samples, sample_rate = read("melody.wav")
        notes = Detector("small").push(samples[:20000], float(sample_rate))
        self.assertEqual(summary(notes), summary(Detector("small").push(samples[:20000], sample_rate)))

    def test_unknown_model_is_named(self):
        with self.assertRaisesRegex(ValueError, 'Unknown model "huge". Use "standard", "small"'):
            Detector("huge")


class DocumentsTest(unittest.TestCase):
    def test_final_test_figures_in_the_documents_come_from_the_json_file(self):
        sys.path.insert(0, str(HERE.parent / "tools"))
        import final_exam

        for path, language in (("README.md", "en"), ("MODEL_CARD.md", "en"), ("README.fr.md", "fr")):
            self.assertIn(final_exam.table(language), (HERE.parent / path).read_text(), path)
        self.assertIn(final_exam.cell(), (HERE.parent / "CHANGELOG.md").read_text())


if __name__ == "__main__":
    unittest.main()
