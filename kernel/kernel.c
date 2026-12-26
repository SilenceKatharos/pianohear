/*
 * The arithmetic of the network, compiled to WebAssembly (see build.sh).
 *
 * Only six operations are needed (dense, convolve_rows, accumulate, relu, sigmoid_all, gru_step). src/network.js
 * calls them in order, so the shape of the network stays readable there and nothing here depends on a particular
 * model.
 *
 * Conventions
 *   - Activations are arrays of `rows` x `channels` floats, one row per piano key.
 *   - Channel counts are multiples of 8, so every loop over channels works on whole vectors.
 *   - `vec` is a GCC/Clang vector of four floats: SIMD instructions when available, plain scalar code
 *     otherwise. The same source therefore gives both builds.
 */

typedef float vec __attribute__((vector_size(16)));
typedef int ivec __attribute__((vector_size(16)));

#define EXPORT(name) __attribute__((export_name(#name))) name
#define LANES 4
#define PANEL 8 /* outputs computed together by dense(): two vectors */

static inline vec load(const float *p) { return *(const vec *)p; }
static inline void store(float *p, vec v) { *(vec *)p = v; }
static inline vec splat(float x) { return (vec){x, x, x, x}; }

/* ---- memory: everything is allocated once, when a model is loaded, and lives as long as the instance ---- */

extern unsigned char __heap_base;
static unsigned long heap_top = 0;

/* Room for `count` floats, aligned for vectors and set to zero (fresh WebAssembly memory is). 0 on failure. */
float *EXPORT(allocate)(int count) {
  const unsigned long page = 65536;
  if (!heap_top) heap_top = ((unsigned long)&__heap_base + 15) & ~15ul;
  unsigned long start = heap_top;
  unsigned long end = (start + 4ul * (unsigned long)count + 15) & ~15ul;
  unsigned long available = __builtin_wasm_memory_size(0) * page;
  if (end > available) {
    unsigned long pages = (end - available + page - 1) / page;
    if (__builtin_wasm_memory_grow(0, pages) == (unsigned long)-1) return 0;
  }
  heap_top = end;
  return (float *)start;
}

/* ---- dense layer: output = input x weights + bias, for every row ---- */

/*
 * Reorders a weight matrix [inputs][outputs] into panels of 8 outputs: [outputs / 8][inputs][8].
 * dense() then reads its weights strictly in order, which is what makes it fast.
 * `outputs` may be any number; the last panel is padded with zeros.
 */
void EXPORT(pack_dense)(const float *weights, int inputs, int outputs, float *packed) {
  for (int first = 0; first < outputs; first += PANEL)
    for (int i = 0; i < inputs; i++)
      for (int o = first; o < first + PANEL; o++) *packed++ = o < outputs ? weights[i * outputs + o] : 0;
}

/* `bias` and each row of `output` hold `outputs` rounded up to a multiple of 8. Four rows go together. */
void EXPORT(dense)(const float *input, int rows, int inputs, const float *packed, const float *bias, int outputs,
                   float *output) {
  const int stride = (outputs + PANEL - 1) / PANEL * PANEL;
  for (int first = 0; first < stride; first += PANEL, packed += PANEL * inputs) {
    const vec bias0 = load(bias + first), bias1 = load(bias + first + LANES);
    for (int row = 0; row < rows; row += 4) {
      const float *a = input + row * inputs, *b = a + inputs, *c = b + inputs, *d = c + inputs;
      vec a0 = bias0, a1 = bias1, b0 = bias0, b1 = bias1, c0 = bias0, c1 = bias1, d0 = bias0, d1 = bias1;
      for (int i = 0; i < inputs; i++) {
        const vec w0 = load(packed + PANEL * i), w1 = load(packed + PANEL * i + LANES);
        const vec ai = splat(a[i]), bi = splat(b[i]), ci = splat(c[i]), di = splat(d[i]);
        a0 += ai * w0, a1 += ai * w1;
        b0 += bi * w0, b1 += bi * w1;
        c0 += ci * w0, c1 += ci * w1;
        d0 += di * w0, d1 += di * w1;
      }
      float *out = output + row * stride + first;
      store(out, a0), store(out + LANES, a1), out += stride;
      store(out, b0), store(out + LANES, b1), out += stride;
      store(out, c0), store(out + LANES, c1), out += stride;
      store(out, d0), store(out + LANES, d1);
    }
  }
}

/* ---- depthwise convolutions: each channel is filtered on its own ---- */

/* Across neighbouring rows (keys). `size` is odd; rows outside the keyboard count as zero. weights: [size][channels] */
void EXPORT(convolve_rows)(const float *input, int rows, int channels, const float *weights, int size, float *output) {
  const int half = size / 2;
  for (int row = 0; row < rows; row++) {
    const int from = row < half ? half - row : 0;
    const int to = row + half >= rows ? rows - row + half : size;
    for (int c = 0; c < channels; c += 2 * LANES) {
      vec sum0 = splat(0), sum1 = splat(0);
      for (int j = from; j < to; j++) {
        const float *in = input + (row + j - half) * channels + c, *w = weights + j * channels + c;
        sum0 += load(in) * load(w);
        sum1 += load(in + LANES) * load(w + LANES);
      }
      store(output + row * channels + c, sum0);
      store(output + row * channels + c + LANES, sum1);
    }
  }
}

/* One term of a convolution over time: output += input x weights, the same `channels` weights for every row. */
void EXPORT(accumulate)(const float *input, int rows, int channels, const float *weights, float *output) {
  for (int row = 0; row < rows; row++)
    for (int c = 0; c < channels; c += LANES) {
      float *out = output + row * channels + c;
      store(out, load(out) + load(input + row * channels + c) * load(weights + c));
    }
}

/* ---- activations ---- */

void EXPORT(relu)(float *x, int count) {
  for (int i = 0; i < count; i += LANES) {
    const vec v = load(x + i);
    store(x + i, (vec)((ivec)v & (v > splat(0))));
  }
}

/* e^x, relative error about 1e-7: x = n ln 2 + r, a polynomial for e^r, then n added to the exponent. */
static inline vec exponential(vec x) {
  const vec low = splat(-87), high = splat(87);
  ivec below = x < low, above = x > high;
  x = (vec)(((ivec)low & below) | ((ivec)high & above) | ((ivec)x & ~(below | above)));
  const vec scaled = x * splat(1.44269504f);
  const vec half = (vec)(((ivec)scaled & (ivec)splat(-0.0f)) | (ivec)splat(0.5f)); /* 0.5 with the sign of x */
  const ivec n = __builtin_convertvector(scaled + half, ivec);                    /* rounds to nearest */
  const vec whole = __builtin_convertvector(n, vec);
  const vec r = x - whole * splat(0.693359375f) - whole * splat(-2.12194440e-4f);
  vec p = splat(1.9875691500e-4f);
  p = p * r + splat(1.3981999507e-3f);
  p = p * r + splat(8.3334519073e-3f);
  p = p * r + splat(4.1665795894e-2f);
  p = p * r + splat(1.6666665459e-1f);
  p = p * r + splat(5.0000001201e-1f);
  p = p * r * r + r + splat(1);
  return p * (vec)((n + 127) << 23);
}

static inline vec sigmoid(vec x) { return splat(1) / (splat(1) + exponential(-x)); }
static inline vec hyperbolic_tangent(vec x) { return splat(1) - splat(2) / (splat(1) + exponential(x + x)); }

void EXPORT(sigmoid_all)(float *x, int count) {
  for (int i = 0; i < count; i += LANES) store(x + i, sigmoid(load(x + i)));
}

/*
 * One step of a gated recurrent unit, the memory each key keeps from frame to frame.
 * from_input and from_state are the two dense layers of the unit: per row, `units` values for the reset gate,
 * then for the update gate, then for the candidate. `state` is updated in place.
 */
void EXPORT(gru_step)(const float *from_input, const float *from_state, int rows, int units, float *state) {
  for (int row = 0; row < rows; row++) {
    const float *x = from_input + 3 * units * row, *h = from_state + 3 * units * row;
    float *s = state + units * row;
    for (int u = 0; u < units; u += LANES) {
      const vec reset = sigmoid(load(x + u) + load(h + u));
      const vec update = sigmoid(load(x + units + u) + load(h + units + u));
      const vec candidate = hyperbolic_tangent(load(x + 2 * units + u) + reset * load(h + 2 * units + u));
      store(s + u, candidate + update * (load(s + u) - candidate));
    }
  }
}
