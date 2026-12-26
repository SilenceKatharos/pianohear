import { noteName } from './piano.mjs';

/** Notes closer than this belong to the same moment: pianists often play the melody a little after the chord. */
const TOGETHER = 0.2;

/**
 * Lays the notes heard along the score and says which are missing, which are too many, and when each moment came. Only the order counts, as a
 * pianist is free with time: a missed note takes the time of the notes heard with it.
 * @param {{ midi: number, name: string, time: number }[]} notes
 * @param {number[][]} score
 */
export function compare(notes, score) {
  const groups = [];
  for (const note of notes) {
    if (groups.length && note.time - groups.at(-1)[0].time < TOGETHER) groups.at(-1).push(note);
    else groups.push([note]);
  }
  const pairs = align(groups.map((group) => group.map(({ midi }) => midi)), score);
  const times = score.map((_, i) => (pairs.has(i) ? middle(groups[pairs.get(i)].map(({ time }) => time)) : null));
  const untimed = times.filter((time) => time === null).length;
  times.forEach((time, i) => { if (time === null) times[i] = guess(times, i); });

  const missed = [];
  const right = new Set();
  score.forEach((chord, i) => {
    const group = pairs.has(i) ? groups[pairs.get(i)] : [];
    for (const midi of chord) {
      const note = group.find((other) => other.midi === midi && !right.has(other));
      if (note) right.add(note);
      else missed.push({ midi, name: noteName(midi), time: times[i] });
    }
  });
  return { times, missed, invented: notes.filter((note) => !right.has(note)), untimed };
}

/** Pairs groups with chords, in order, so as to agree on as many notes as possible. Returns chord index -> group index. */
function align(groups, score) {
  const common = (group, chord) => chord.filter((midi) => group.includes(midi)).length;
  const best = Array.from({ length: groups.length + 1 }, () => new Array(score.length + 1).fill(0));
  for (let g = groups.length - 1; g >= 0; g--) {
    for (let s = score.length - 1; s >= 0; s--) {
      const both = common(groups[g], score[s]);
      best[g][s] = Math.max(best[g + 1][s], best[g][s + 1], both ? both + best[g + 1][s + 1] : 0);
    }
  }
  const pairs = new Map();
  for (let g = 0, s = 0; g < groups.length && s < score.length;) {
    const both = common(groups[g], score[s]);
    if (both && best[g][s] === both + best[g + 1][s + 1]) pairs.set(s++, g++);
    else if (best[g][s] === best[g + 1][s]) g++;
    else s++;
  }
  return pairs;
}

function middle(times) {
  return [...times].sort((a, b) => a - b)[times.length >> 1];
}

function guess(times, i) {
  const before = times.slice(0, i).findLast((time) => time !== null) ?? 0;
  const after = times.slice(i + 1).find((time) => time !== null) ?? before;
  return Math.round(500 * (before + after)) / 1000;
}
