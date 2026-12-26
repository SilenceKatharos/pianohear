import { readFileSync } from 'node:fs';

const { original, simulated, models } = JSON.parse(readFileSync(new URL('../comparison.json', import.meta.url)));
export const DETECTORS = Object.keys(models);

const WORDS = {
  en: {
    decimal: '.', live: 'Live', whole: 'Whole recording', score: 'F1 score', simulated: 'simulated rooms and mics', size: 'Model file', sizeNote: 'smallest is best', time: 'Computing time',
    timeNote: 'for 1 s of sound', browser: 'Runs in a browser', browserNote: 'as published', megabytes: 'MB', yes: 'yes', no: 'no', best: 'best of the row',
    title: 'The best of each row is marked.', and: 'and',
  },
  fr: {
    decimal: ',', live: 'En direct', whole: 'Enregistrement entier', score: 'score F1', simulated: 'pièces et micros simulés', size: 'Fichier du modèle', sizeNote: 'le plus petit gagne', time: 'Temps de calcul',
    timeNote: 'pour 1 s de son', browser: 'Dans un navigateur', browserNote: 'tel que publié', megabytes: 'Mo', yes: 'oui', no: 'non', best: 'meilleur de la ligne',
    title: 'Le meilleur de chaque ligne est signalé.', and: 'et',
  },
};

/** The rows that have a winner, in words: `best` is true for every detector that shares the best value. */
export function rows(language) {
  const words = WORDS[language];
  const number = (value, digits) => value.toFixed(digits).replace('.', words.decimal);
  const row = (label, note, values, show, pick) => {
    const best = pick(...values.map(Number));
    return { label, note, cells: values.map((value) => ({ text: show(value), best: Number(value) === best })) };
  };
  const scores = (label, note, set) => row(label, note, DETECTORS.map((name) => set[name].f1), (value) => number(value, 1), Math.max);
  const facts = (label, note, key, show, pick) => row(label, note, DETECTORS.map((name) => models[name][key]), show, pick);
  return [
    scores(words.live, words.score, original.live),
    scores(words.live, words.simulated, simulated.live),
    scores(words.whole, words.score, original.whole),
    scores(words.whole, words.simulated, simulated.whole),
    facts(words.size, words.sizeNote, 'megabytes', (value) => `${String(value).replace('.', words.decimal)} ${words.megabytes}`, Math.min),
    facts(words.time, words.timeNote, 'secondsPerSecond', (value) => `${number(value, value < 0.5 ? 2 : 1)} s`, Math.min),
    facts(words.browser, words.browserNote, 'browser', (value) => (value ? words.yes : words.no), Math.max),
  ];
}

/** The whole table in one text, for the title of the picture and its alternative text. */
export function describe(language) {
  const words = WORDS[language];
  const colon = language === 'fr' ? ' : ' : ': ';
  const lines = rows(language).map(({ label, note, cells }) => {
    const winners = DETECTORS.filter((_, i) => cells[i].best).join(` ${words.and} `);
    return `${label} (${note})${colon}${cells.map(({ text }, i) => `${DETECTORS[i]} ${text}`).join(', ')}${language === 'fr' ? ' ; ' : '; '}${words.best}${colon}${winners}.`;
  });
  return [words.title, ...lines].join(' ');
}

export const legend = (language) => WORDS[language].best;
