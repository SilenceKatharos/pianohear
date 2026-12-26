"""Builds model.onnx from model.json and weights.bin, for Python and native applications.

    pip install onnx numpy
    python tools/export_onnx.py models/standard models/small

The graph contains everything between 24 kHz sound and probabilities: spectra, features, network and memory.

    audio          [480 x frames]    sound at 24 kHz, any number of whole frames of 20 ms
    state          [size]            what the network remembers; zeros at the start, then the last `next_state`
    probabilities  [frames, 88, 4]   see docs/onnx.md
    next_state     [size]

It follows src/spectrum.js and src/network.js step by step; tests compare the two.
"""

import json
import math
import sys
from pathlib import Path

import numpy as np
import onnx
from onnx import TensorProto, helper, numpy_helper

SAMPLE_RATE, FRAME, KEYS = 24000, 480, 88
BANDS, BANDS_PER_OCTAVE, LOWEST_FREQUENCY = 300, 36, 27.5
HARMONICS = (0.5, 1, 2, 3, 4, 5, 6, 7, 8)
WINDOWS = ((4096, 512, 0), (2048, 384, 0), (1024, 256, FRAME // 2), (1024, 256, 0))  # size, fall, delay
NOVELTY_WINDOWS = (1, 3)  # those whose novelty is measured too, for the models that use it
HISTORY = 4096
RANGE_DB, REFERENCE_FALL_DB, QUIETEST_REFERENCE_DB = 80.0, 0.16, -78.0
TO_THE_END = np.iinfo(np.int64).max


class Graph:
    """Collects nodes and constants. Every operation returns the name of its result."""

    def __init__(self):
        self.nodes, self.constants = [], []

    def constant(self, value, dtype=np.float32):
        name = f"constant_{len(self.constants)}"
        self.constants.append(numpy_helper.from_array(np.asarray(value, dtype), name))
        return name

    def ints(self, *values):
        return self.constant(values, np.int64)

    def add(self, operation, *inputs, name=None, **attributes):
        name = name or f"{operation.lower()}_{len(self.nodes)}"
        self.nodes.append(helper.make_node(operation, inputs, [name], **attributes))
        return name

    def slice(self, value, start, end, axis=0):
        return self.add("Slice", value, self.ints(start), self.ints(end), self.ints(axis))

    def reshape(self, value, *shape):
        return self.add("Reshape", value, self.ints(*shape))


class State:
    """Splits the `state` input into parts and joins the parts of `next_state`."""

    def __init__(self, graph):
        self.graph, self.size, self.updated = graph, 0, []

    def read(self, *shape):
        start, self.size = self.size, self.size + math.prod(shape)
        return self.graph.reshape(self.graph.slice("state", start, self.size), *shape)

    def write(self, value):
        """Call in the same order as `read`."""
        self.updated.append(self.graph.reshape(value, -1))

    def finish(self):
        self.graph.add("Concat", *self.updated, axis=0, name="next_state")


def window_values(size, fall):
    rise = size - fall
    values = np.concatenate([
        np.sin(np.pi / 2 * (np.arange(rise) + 0.5) / rise) ** 2,
        np.cos(np.pi / 2 * (np.arange(fall) + 0.5) / fall) ** 2,
    ])
    return values * 2 / values.sum()


def band_weights(graph, size):
    """Triangular bands [bins, bands]. Written as a formula: runtimes compute it once and the file stays small."""
    bin_width = SAMPLE_RATE / size
    centres = LOWEST_FREQUENCY * 2 ** (np.arange(BANDS) / BANDS_PER_OCTAVE)
    widths = np.maximum(centres * (2 ** (1 / BANDS_PER_OCTAVE) - 1), bin_width)
    bins = graph.constant(np.arange(size // 2 + 1)[:, None] * bin_width, np.float64)
    distance = graph.add("Abs", graph.add("Sub", bins, graph.constant(centres, np.float64)))
    slope = graph.add("Div", distance, graph.constant(widths, np.float64))
    height = graph.add("Sub", graph.constant(1, np.float64), slope)
    triangle = graph.add("Max", height, graph.constant(0, np.float64))
    total = graph.add("ReduceSum", triangle, graph.ints(0), keepdims=1)
    return graph.add("Cast", graph.add("Div", triangle, total), to=TensorProto.FLOAT)


def key_bands():
    """For each key, the bands around its harmonics. Those beyond the spectrum point to one extra band, always 0."""
    table = np.full((KEYS, len(HARMONICS) * 3), BANDS)
    for key in range(KEYS):
        for i, harmonic in enumerate(HARMONICS):
            for side in (-1, 0, 1):
                band = 3 * key + round(BANDS_PER_OCTAVE * math.log2(harmonic)) + side
                if 0 <= band < BANDS:
                    table[key, 3 * i + side + 1] = band
    return table


def add_novelty(graph, spectrum, magnitudes):
    """What the strings already ringing do not explain (see src/novelty.js): [frames, bins].

    `spectrum` [2 + frames, bins, 2] and `magnitudes` [2 + frames, bins] start two frames early.
    """
    def parts(value, start, end):
        frames = graph.slice(value, start, end)
        return [graph.add("Squeeze", graph.slice(frames, i, i + 1, axis=2), graph.ints(2)) for i in (0, 1)]

    def product(a, b, c, d, operation):
        return graph.add(operation, graph.add("Mul", a, b), graph.add("Mul", c, d))

    length = graph.add("Unsqueeze", graph.add("Add", magnitudes, graph.constant(1e-9)), graph.ints(2))
    direction = graph.add("Div", spectrum, length)
    now_re, now_im = parts(spectrum, 2, TO_THE_END)
    level = graph.slice(magnitudes, 1, -1)
    a_re, a_im = parts(direction, 1, -1)
    b_re, b_im = parts(direction, 0, -2)
    turn_re = product(a_re, b_re, a_im, b_im, "Add")
    turn_im = product(a_im, b_re, a_re, b_im, "Sub")
    re = graph.add("Sub", now_re, graph.add("Mul", level, product(a_re, turn_re, a_im, turn_im, "Sub")))
    im = graph.add("Sub", now_im, graph.add("Mul", level, product(a_re, turn_im, a_im, turn_re, "Add")))
    return graph.add("Sqrt", product(re, re, im, im, "Add"))


def add_levels(graph, state, novelty):
    """Short-time spectra in decibels, [frames, 4, bands], and their novelty, [frames, 2, bands], or None."""
    history = state.read(HISTORY)
    sound = graph.add("Concat", history, "audio", axis=0)
    state.write(graph.slice(sound, -HISTORY, TO_THE_END))
    signal = graph.reshape(sound, 1, -1, 1)
    levels, added = [], []

    def add_bands(values, size, to):
        bands = graph.add("MatMul", values, band_weights(graph, size))
        logarithm = graph.add("Log", graph.add("Add", bands, graph.constant(1e-6)))
        decibels = graph.add("Mul", logarithm, graph.constant(20 / math.log(10)))
        to.append(graph.add("Unsqueeze", decibels, graph.ints(1)))

    for i, (size, fall, delay) in enumerate(WINDOWS):
        early = 2 if novelty and i in NOVELTY_WINDOWS else 0  # frames already heard, to see the phases turn
        first = HISTORY + FRAME * (1 - early) - delay - size
        part = graph.slice(signal, first, -delay if delay else TO_THE_END, axis=1)
        window = graph.constant(window_values(size, fall))
        spectrum = graph.add("STFT", part, graph.constant(FRAME, np.int64), window, graph.constant(size, np.int64))
        spectrum = graph.reshape(spectrum, -1, size // 2 + 1, 2)
        magnitudes = graph.add("ReduceL2", spectrum, axes=[2], keepdims=0)
        if early:
            add_bands(add_novelty(graph, spectrum, magnitudes), size, added)
            magnitudes = graph.slice(magnitudes, early, TO_THE_END)
        add_bands(magnitudes, size, levels)
    return graph.add("Concat", *levels, axis=1), graph.add("Concat", *added, axis=1) if added else None


def add_reference(graph, state, loudest):
    """The loudest recent level, falling back slowly: [frames, 1]. Stored relative to its lowest value, so 0 at first."""
    previous = graph.add("Add", state.read(1, 1), graph.constant(QUIETEST_REFERENCE_DB))
    levels = graph.add("Concat", previous, loudest, axis=0)  # [1 + frames, 1]
    count = graph.add("Size", levels)
    index = graph.add("Range", graph.constant(0, np.int64), count, graph.constant(1, np.int64))
    index = graph.reshape(graph.add("Cast", index, to=TensorProto.FLOAT), -1, 1)
    age = graph.add("Sub", index, graph.add("Transpose", index, perm=[1, 0]))  # [now, past]
    fallen = graph.add("Sub", graph.add("Transpose", levels, perm=[1, 0]),
                       graph.add("Mul", age, graph.constant(REFERENCE_FALL_DB)))
    is_past = graph.add("GreaterOrEqual", age, graph.constant(0))
    candidates = graph.add("Where", is_past, fallen, graph.constant(-1e9))
    reference = graph.slice(graph.add("ReduceMax", candidates, axes=[1], keepdims=1), 1, TO_THE_END)
    last = graph.slice(reference, -1, TO_THE_END)
    state.write(graph.add("Sub", last, graph.constant(QUIETEST_REFERENCE_DB)))
    return reference


def add_features(graph, state, novelty):
    """What the network sees of each key: [frames, 88, 115], or 169 with novelty."""
    levels, added = add_levels(graph, state, novelty)
    loudest = graph.add("ReduceMax", levels, axes=[1, 2], keepdims=0)
    loudest = graph.add("Max", graph.reshape(loudest, -1, 1), graph.constant(QUIETEST_REFERENCE_DB))
    reference = add_reference(graph, state, loudest)

    def scale(levels):
        below = graph.add("Sub", levels, graph.add("Unsqueeze", reference, graph.ints(2)))
        scaled = graph.add("Add", graph.add("Div", below, graph.constant(RANGE_DB)), graph.constant(1))
        scaled = graph.add("Clip", scaled, graph.constant(0), graph.constant(1.2))
        return graph.add("Pad", scaled, graph.ints(0, 0, 0, 0, 0, 1))  # the extra band

    def look_around_keys(scaled, views):
        around_keys = graph.add("Gather", scaled, graph.constant(key_bands(), np.int64), axis=2)  # [frames, views, 88, 27]
        return graph.reshape(graph.add("Transpose", around_keys, perm=[0, 2, 1, 3]), -1, KEYS, views * 27)

    scaled = scale(levels)
    around_keys = look_around_keys(scaled, len(WINDOWS))

    means = graph.add("ReduceMean", scaled, axes=[2], keepdims=0)
    twice = graph.constant(2)
    twenty = graph.constant(20)
    loudness = graph.add(
        "Concat",
        graph.add("Div", graph.add("Add", reference, graph.constant(40)), twenty),
        graph.add("Div", graph.add("Sub", loudest, reference), twenty),
        graph.add("Mul", graph.slice(means, 3, 4, axis=1), twice),
        graph.add("Mul", graph.slice(means, 1, 2, axis=1), twice),
        axis=1,
    )
    loudness = graph.add("Expand", graph.add("Unsqueeze", loudness, graph.ints(1)), graph.ints(1, KEYS, 1))

    position = np.arange(KEYS) / 43.5 - 1
    position = graph.constant(np.stack([position, position**2, position**3], 1)[None])
    frames = graph.add("Shape", loudness, end=1)
    position = graph.add("Expand", position, graph.add("Concat", frames, graph.ints(1, 1), axis=0))
    features = [around_keys, loudness, position]
    if novelty:
        features.append(look_around_keys(scale(added), len(NOVELTY_WINDOWS)))
    return graph.add("Concat", *features, axis=2)


def add_network(graph, state, model, tensors):
    channels, units = model["architecture"]["channels"], model["architecture"]["units"]

    def dense(value, name):
        product = graph.add("MatMul", value, graph.constant(tensors[f"{name}.weight"]))
        return graph.add("Add", product, graph.constant(tensors[f"{name}.bias"]))

    def filter_keys(hidden, weight):
        by_channel = graph.add("Transpose", hidden, perm=[0, 2, 1])  # [frames, channels, keys]
        half = weight.shape[0] // 2
        filtered = graph.add("Conv", by_channel, graph.constant(weight.T[:, None]), group=channels, pads=[half, half])
        return graph.add("Transpose", filtered, perm=[0, 2, 1])

    def filter_time(hidden, weight, dilation):
        span = (weight.shape[0] - 1) * dilation
        extended = graph.add("Concat", state.read(span, KEYS, channels), hidden, axis=0)
        state.write(graph.slice(extended, -span, TO_THE_END))
        by_time = graph.add("Transpose", extended, perm=[1, 2, 0])  # [keys, channels, frames]
        filtered = graph.add("Conv", by_time, graph.constant(weight.T[:, None]), group=channels, dilations=[dilation])
        return graph.add("Transpose", filtered, perm=[2, 0, 1])

    novelty = model["architecture"].get("novelty", False)
    hidden = graph.add("Relu", dense(add_features(graph, state, novelty), "input"))
    for i, block in enumerate(model["architecture"]["blocks"]):
        weight = tensors[f"block{i}.filter.weight"]
        filtered = filter_keys(hidden, weight) if block["frames"] == 1 else filter_time(hidden, weight, block["dilation"])
        expanded = graph.add("Relu", dense(filtered, f"block{i}.expand"))
        hidden = graph.add("Add", hidden, dense(expanded, f"block{i}.project"))

    memory = state.read(1, KEYS, units)
    outputs, last = "gru_outputs", "gru_last"
    weights = [graph.constant(gru_weights(tensors, name, units)) for name in ("input.weight", "state.weight")]
    biases = np.concatenate([gru_weights(tensors, "input.bias", units), gru_weights(tensors, "state.bias", units)], 1)
    graph.nodes.append(helper.make_node(
        "GRU", [hidden, *weights, graph.constant(biases), "", memory], [outputs, last],
        hidden_size=units, linear_before_reset=1,
    ))
    state.write(last)
    remembered = graph.add("Squeeze", outputs, graph.ints(1))
    scores = dense(graph.add("Concat", hidden, remembered, axis=2), "output")
    graph.add("Sigmoid", scores, name="probabilities")


def gru_weights(tensors, name, units):
    """model.json stores the reset, update and candidate gates; ONNX wants update, reset, candidate, transposed."""
    values = tensors[f"gru.{name}"]
    reset, update, candidate = (values[..., i * units:(i + 1) * units] for i in range(3))
    return np.concatenate([update, reset, candidate], axis=-1).T[None]


def read_model(folder):
    model = json.loads((folder / "model.json").read_text())
    values, tensors, start = np.fromfile(folder / "weights.bin", "<f4"), {}, 0
    for tensor in model["tensors"]:
        count = math.prod(tensor["shape"])
        tensors[tensor["name"]] = values[start:start + count].reshape(tensor["shape"])
        start += count
    assert start == values.size, "weights.bin does not match model.json"
    return model, tensors


def export(folder):
    model, tensors = read_model(folder)
    graph = Graph()
    state = State(graph)
    add_network(graph, state, model, tensors)
    state.finish()

    def value(name, *shape):
        return helper.make_tensor_value_info(name, TensorProto.FLOAT, shape)

    onnx_model = helper.make_model(
        helper.make_graph(
            graph.nodes, f"pianohear-{model['name']}",
            [value("audio", "samples"), value("state", state.size)],
            [value("probabilities", "frames", KEYS, 4), value("next_state", state.size)],
            graph.constants,
        ),
        opset_imports=[helper.make_opsetid("", 17)], ir_version=8, producer_name="pianohear",
    )
    helper.set_model_props(onnx_model, {"name": model["name"], "version": model["version"], "license": "MIT"})
    onnx.checker.check_model(onnx_model)
    onnx.save(onnx_model, folder / "model.onnx")
    print(folder / "model.onnx", (folder / "model.onnx").stat().st_size, "bytes, state of", state.size, "values")


if __name__ == "__main__":
    for argument in sys.argv[1:]:
        export(Path(argument))
