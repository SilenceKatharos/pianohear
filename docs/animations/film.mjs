// Films a demonstration with its sound, as pictures in a README are silent: node docs/animations/film.mjs bach|chopin
// Needs ffmpeg, Google Chrome and playwright-core (npm install --no-save playwright-core).
// Another picture, without sound: node docs/animations/film.mjs hero-dark hero.mp4
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { startOf } from './demo.mjs';
import { PIECES } from './pieces.mjs';

const FRAMES_PER_SECOND = 30;
const path = (name) => fileURLToPath(new URL(name, import.meta.url));

const [name, output = path(`../images/${name}.mp4`)] = process.argv.slice(2);
const piece = PIECES[name];
const picture = piece ? `${name}-light` : name;
const svg = readFileSync(path(`../images/${picture}.svg`), 'utf8');
const [, width, height] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
const seconds = Number(svg.match(/animation:([\d.]+)s/)[1]);
const sound = piece
  ? ['-ss', String(startOf(name)), '-i', path(`${name}.wav`), '-af', `apad,afade=t=out:st=${piece.seconds - 0.4}:d=0.4`, '-c:a', 'aac', '-b:a', '96k'] : [];

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
await page.setContent(`<body style="margin:0;background:${picture.endsWith('dark') ? '#0d1117' : '#fff'}">${svg}`);
const encoder = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FRAMES_PER_SECOND), '-i', '-', ...sound,
  '-t', String(seconds), '-c:v', 'libx264', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output],
{ stdio: ['pipe', 'inherit', 'inherit'] });
for (let frame = 0; frame < seconds * FRAMES_PER_SECOND; frame++) {
  await page.evaluate((time) => document.getAnimations().forEach((animation) => { animation.pause(); animation.currentTime = time; }), 1000 * frame / FRAMES_PER_SECOND);
  if (!encoder.stdin.write(await page.screenshot({ type: 'jpeg', quality: 95 }))) await once(encoder.stdin, 'drain');
}
encoder.stdin.end();
await once(encoder, 'exit');
await browser.close();
