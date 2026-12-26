const LOWEST_KEY = 21;
const HIGHEST_KEY = 108;
const BLACK = new Set([1, 3, 6, 8, 10]);

/** Draws 88 keys in `container`. `light` flashes one of them. */
export function drawKeyboard(container) {
  const keys = new Map();
  for (let midi = LOWEST_KEY; midi <= HIGHEST_KEY; midi++) {
    const key = document.createElement('i');
    key.className = BLACK.has(midi % 12) ? 'black' : 'white';
    keys.set(midi, key);
    container.append(key);
  }
  return {
    light(midi) {
      const key = keys.get(midi);
      key.getAnimations().forEach((animation) => animation.cancel());
      key.animate([{ backgroundColor: '#ff8a00' }, {}], { duration: 900, easing: 'ease-in' });
    },
  };
}
