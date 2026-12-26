#!/bin/sh
# Rebuilds src/kernel.wasm.js from kernel.c. Only needed when kernel.c changes: the result is committed.
# Any Clang with the wasm32 target works. The simplest one to install: pip install ziglang==0.13.0
#   CC="python3 -m ziglang cc" kernel/build.sh
set -eu
cd "$(dirname "$0")/.."
CC=${CC:-clang}
out=$(mktemp -d)
flags="-target wasm32-freestanding -O3 -fno-builtin -nostdlib -Wall -Wextra -Wl,--no-entry -Wl,--strip-all -Wl,-z,stack-size=16384"
$CC $flags -msimd128 -o "$out/simd.wasm" kernel/kernel.c
$CC $flags -o "$out/scalar.wasm" kernel/kernel.c
node kernel/embed.mjs "$out/simd.wasm" "$out/scalar.wasm" src/kernel.wasm.js
