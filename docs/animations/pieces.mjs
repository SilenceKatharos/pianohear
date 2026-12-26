/**
 * The two recordings of the demonstration, with their scores: one list of midi numbers for each moment.
 * `seconds` is the length of the loop, from the first note to where the music comes back to it.
 */
const twice = (figure) => [...figure, ...figure];
const alone = (midi) => [midi];

/** Bach, Prelude in C major BWV 846, bars 1 to 4. */
const BACH = [[60, 64, 67, 72, 76], [60, 62, 69, 74, 77], [59, 62, 67, 74, 77], [60, 64, 67, 72, 76]]
  .flatMap(([a, b, c, d, e]) => twice([a, b, c, d, e, c, d, e])).map(alone);

/** Chopin, Prelude in E minor op. 28 no. 4, upbeat and bars 1 to 4: eight chords a bar, the melody on the 1st and 7th. */
const CHORDS = [
  [[55, 59, 64], 8],
  [[54, 57, 64], 4], [[54, 57, 63], 4],
  [[53, 57, 63], 4], [[53, 57, 62], 2], [[53, 56, 62], 2],
  [[52, 56, 62], 4], [[52, 55, 62], 2], [[52, 55, 61], 2],
].flatMap(([chord, times]) => new Array(times).fill(chord));
const MELODY = { 0: 71, 6: 72, 8: 71, 14: 72, 16: 71, 22: 72, 24: 71, 30: 70 };
const CHOPIN = [[59], [71], ...CHORDS.map((chord, i) => (i in MELODY ? [...chord, MELODY[i]] : chord))];

export const PIECES = {
  bach: {
    score: BACH, seconds: 17.16, whites: 14, poster: 6.35,
    title: 'The sound of a Bach prelude runs past a needle while the notes found by pianohear fall onto a piano keyboard, whose keys light up.',
  },
  chopin: {
    score: CHOPIN, seconds: 17.3, whites: 13, poster: 7.55,
    title: 'The sound of a Chopin prelude runs past a needle while chords fall onto a piano keyboard. The notes found by pianohear are solid and light up their keys, the notes it missed are hollow.',
  },
};
