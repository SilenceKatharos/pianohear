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

test('the comparison says the same in every document, in its pictures and in its data file', async () => {
  const { describe, rows } = await import('../docs/animations/comparison-rows.mjs');
  const section = (file, title) => read(file).split(title)[1].split('\n## ')[0];
  const english = section('README.md', '## Compared with other detectors');
  assert.equal(section('MODEL_CARD.md', '## Compared with other detectors'), english);
  const french = section('README.fr.md', "## Comparé à d'autres détecteurs");
  for (const [language, document, picture] of [['en', english, 'comparison-table'], ['fr', french, 'comparison-table-fr']]) {
    const lines = rows(language);
    for (const { label, cells } of lines.slice(0, -1)) {
      assert.ok(cells.some(({ best }) => best), label);
      const row = cells.map(({ text, best }) => (best ? `**${text}**` : text)).join(' | ');
      assert.ok(document.includes(`| ${row} |`), row);
    }
    // The last row says yes or no; the table in words lists where each detector runs.
    const places = document.match(/^\| (?:Runs in|Tourne dans) \|(.*)\|$/m)[1].split(' | ').map((cell) => cell.trim());
    assert.deepEqual(places.map((cell) => cell.startsWith('**')), lines.at(-1).cells.map(({ best }) => best));
    assert.deepEqual(places.map((cell) => /browser|navigateur/.test(cell)), lines.at(-1).cells.map(({ best }) => best));
    assert.ok(document.includes(`alt="${describe(language)}"`), `${language}: alternative text`);
    for (const version of ['light', 'dark', 'narrow-light', 'narrow-dark']) {
      const file = `docs/images/${picture}-${version}.svg`;
      assert.ok(document.includes(file), file);
      assert.ok(read(file).includes(`<title>${describe(language)}</title>`), `${file}: run docs/animations/build.mjs`);
      assert.equal(read(file).match(/fill="url\(#gold\)"/g).length, 1 + lines.flatMap(({ cells }) => cells).filter(({ best }) => best).length, `${file}: winners and legend`);
    }
  }
});

test('notes and chords: the same figures in every document, in the pictures and in the data files', async () => {
  const { chordRows, describeChords } = await import('../docs/animations/comparison-rows.mjs');
  const { describeKinds, kinds } = await import('../docs/animations/kinds.mjs');
  const section = (file, title) => read(file).split(`\n${title}\n`)[1].split('\n## ')[0];
  const own = section('README.md', '## What each model gets right');
  assert.equal(section('MODEL_CARD.md', '## What each model gets right').trim(), own.trim());
  const documents = {
    en: [own, section('README.md', '## Compared with other detectors'), ''],
    fr: [section('README.fr.md', '## Ce que chaque modèle réussit'), section('README.fr.md', "## Comparé à d'autres détecteurs"), '-fr'],
  };
  const thousands = { en: (count) => count.toLocaleString('en-US'), fr: (count) => String(count).replace(/\B(?=(\d{3})+$)/g, '\u00a0') };
  for (const [language, [kindsText, chordsText, suffix]] of Object.entries(documents)) {
    for (const { label, cells } of kinds(language)) {
      const row = cells.map(({ text, times, of }) => `${text}<br>${thousands[language](times)} ${language === 'fr' ? 'sur' : 'of'} ${thousands[language](of)}`).join(' | ');
      assert.ok(kindsText.includes(`| ${row} |`), `${label}: ${row}`);
    }
    const lines = chordRows(language).filter(({ cells }) => cells);
    for (const { label, cells } of lines) {
      assert.equal(cells.filter(({ best }) => best).length, 1, label);
      const row = cells.map(({ text, best, close }) => (best ? `**${text}**` : close ? `${text} ≈` : text)).join(' | ');
      assert.ok(chordsText.includes(`| ${row} |`), `${label}: ${row}`);
    }
    for (const [text, picture, title] of [[kindsText, `kinds${suffix}`, describeKinds(language)], [chordsText, `comparison-chords${suffix}`, describeChords(language)]]) {
      assert.ok(text.includes(`alt="${title}"`), `${picture}: alternative text`);
      for (const version of ['light', 'dark', 'narrow-light', 'narrow-dark']) {
        const file = `docs/images/${picture}-${version}.svg`;
        assert.ok(text.includes(file), file);
        assert.ok(read(file).includes(`<title>${title}</title>`), `${file}: run docs/animations/build.mjs`);
      }
    }
  }
  // Every chord is in one row only, and the totals are those of the model card.
  const { free, known } = JSON.parse(read('docs/results-by-kind.json'));
  for (const counts of [free.standard, free.small, known.standard, known.small]) {
    const sum = ['chord of 2', 'chord of 3', 'chord of 4', 'two hands'].reduce(([a, b], kind) => [a + counts[kind][0], b + counts[kind][1]], [0, 0]);
    assert.deepEqual(sum, counts['chords and two hands']);
    for (const kind of ['one note', 'chords and two hands', 'wrong note noticed', 'right step with a wrong note reported']) {
      if (kind.startsWith('wrong') || kind.startsWith('right')) { if (!Object.values(known).includes(counts)) continue; }
      assert.ok(section('MODEL_CARD.md', '## Results').includes(`(${counts[kind].map(thousands.en).join(' of ')})`), kind);
    }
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
