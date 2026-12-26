import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('every package carries the file that names the authors of the noises', () => {
  const credits = 'docs/noise-credits.txt';
  assert.ok(read('CREDITS.md').includes(credits), 'CREDITS.md points to it');
  assert.ok(JSON.parse(read('package.json')).files.includes(credits), 'npm package');
  const python = read('pyproject.toml');
  assert.ok(python.includes(`"${credits}" = "pianohear/${credits}"`), 'Python wheel');
  assert.match(python, /sdist\][^[]*include = \[[^\]]*"docs\/noise-credits.txt"/, 'Python sdist');
});

test('the model files and the worklet can be reached by a bundler, which the exports must allow', async () => {
  const { createRequire } = await import('node:module');
  const resolve = createRequire(import.meta.url).resolve;
  for (const name of ['models/standard/model.json', 'models/small/weights.bin', 'microphone-worklet.js']) {
    assert.ok(resolve(`pianohear/${name}`), name);
  }
});

test('a model whose channels are not multiples of 8 is refused, as the kernel would write outside its memory', async () => {
  const { parseModel } = await import('../src/advanced.js');
  assert.throws(() => parseModel({ format: 1, architecture: { channels: 12, units: 16 }, tensors: [] }, new ArrayBuffer(0)), /multiples of 8/);
});

test('the types in the repository are those of the code, as people install from it', async (t) => {
  const { execFileSync } = await import('node:child_process');
  const { existsSync, mkdtempSync, readdirSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const tsc = `${root}node_modules/typescript/bin/tsc`;
  if (!existsSync(tsc)) return t.skip('needs npm install');
  const folder = mkdtempSync(`${(await import('node:os')).tmpdir()}/types-`);
  execFileSync(process.execPath, [tsc, '--noEmit', 'false', '--emitDeclarationOnly', '--outDir', folder], { cwd: root });
  execFileSync(process.execPath, [tsc, '--noEmit', '--strict', '--module', 'nodenext', '--target', 'es2022', '--lib', 'es2022,dom', `${folder}/index.d.ts`, `${folder}/advanced.d.ts`]); // as in a project that checks its libraries
  const names = readdirSync(folder).sort();
  assert.deepEqual(readdirSync(`${root}types`).sort(), names);
  for (const name of names) assert.equal(read(`types/${name}`), readFileSync(`${folder}/${name}`, 'utf8'), name);
});

test('the install commands and the CDN address name the version of the package', () => {
  const { version } = JSON.parse(read('package.json'));
  assert.ok(read('pyproject.toml').includes(`version = "${version}"`), 'pyproject.toml');
  for (const file of ['README.md', 'README.fr.md', 'python/README.md', 'tools/build_huggingface.py']) {
    const versions = [...read(file).matchAll(/SilenceKatharos\/pianohear(?:#|@)v([\d.]+\d)/g)].map((match) => match[1]);
    assert.ok(versions.length > 0, file);
    for (const found of versions) assert.equal(found, version, file);
  }
});

test('the comparison says the same in every document, and what its data file says', () => {
  const { original, simulated } = JSON.parse(read('docs/comparison.json'));
  const section = (file, title) => read(file).split(title)[1].split('\n## ')[0];
  const english = section('README.md', '## Compared with other detectors');
  assert.equal(section('MODEL_CARD.md', '## Compared with other detectors'), english);
  const french = section('README.fr.md', "## Comparé à d'autres détecteurs");
  const rows = [original.live, simulated.live, original.whole, simulated.whole].map((scores) => {
    const best = Math.max(...Object.values(scores).map(({ f1 }) => f1));
    return Object.values(scores).map(({ f1 }) => (f1 === best ? `**${f1.toFixed(1)}**` : f1.toFixed(1))).join(' | ');
  });
  for (const row of rows) {
    assert.ok(english.includes(`| ${row} |`), row);
    assert.ok(french.includes(`| ${row.replaceAll('.', ',')} |`), row);
  }
});

test('the four figures of the banner are those of the sections below it', () => {
  const banner = (name) => read(`docs/images/${name}-light.svg`).match(/<title>(.*?)<\/title>/)[1].match(/\d+[.,]\d+/g);
  assert.equal(banner('highlights').length, 4);
  assert.deepEqual(banner('highlights-fr'), banner('highlights').map((figure) => figure.replace('.', ',')));
  for (const [file, name] of [['README.md', 'highlights'], ['MODEL_CARD.md', 'highlights'], ['README.fr.md', 'highlights-fr']]) {
    const [before, after] = read(file).split(new RegExp(`<p><picture>(?:(?!</picture>)[^])*${name}-light\\.svg[^]*?</picture></p>`));
    assert.ok(before && after, file);
    for (const figure of banner(name)) assert.ok(after.includes(figure), `${file}: ${figure}`);
  }
});

test('the files that the documents of the package point to are in the package', () => {
  const { files } = JSON.parse(read('package.json'));
  for (const name of ['CHANGELOG.md', 'CREDITS.md', 'MODEL_CARD.md', 'README.fr.md']) assert.ok(files.includes(name), name);
});
