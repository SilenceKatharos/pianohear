import { readFileSync } from 'node:fs';

const { original, simulated, models } = JSON.parse(readFileSync(new URL('../comparison.json', import.meta.url)));
export const DETECTORS = Object.keys(models);

const WORDS = {
  en: {
    decimal: '.', live: 'Live', whole: 'Whole recording', score: 'F1 score', simulated: 'simulated rooms and mics', size: 'Weights', sizeNote: 'in MB, smallest is best', time: 'Computing time',
    timeNote: 'seconds, for 1 s of sound', browser: 'Runs in a browser', browserNote: 'as published', yes: 'yes', no: 'no', best: 'best of the row',
    title: 'The best of each row is marked.', and: 'and',
  },
  fr: {
    decimal: ',', live: 'En direct', whole: 'Enregistrement entier', score: 'score F1', simulated: 'pièces et micros simulés', size: 'Poids', sizeNote: 'en Mo, le plus petit gagne', time: 'Temps de calcul',
    timeNote: 'secondes, pour 1 s de son', browser: 'Dans un navigateur', browserNote: 'tel que publié', yes: 'oui', no: 'non', best: 'meilleur de la ligne',
    title: 'Le meilleur de chaque ligne est signalé.', and: 'et',
  },
};

/** The rows that have a winner, in words: `best` is true for every detector that shares the best value. */
export function rows(language) {
  const words = WORDS[language];
  const number = (value, digits) => value.toFixed(digits).replace('.', words.decimal);
  const row = (label, note, values, show, pick, compared = values) => {
    const best = pick(...compared.map(Number));
    return { label, note, cells: values.map((value, i) => ({ text: show(value), best: Number(compared[i]) === best })) };
  };
  const scores = (label, note, set) => row(label, note, DETECTORS.map((name) => set[name].f1), (value) => number(value, 1), Math.max);
  const facts = (label, note, key, show, pick, judge = key) => row(label, note, DETECTORS.map((name) => models[name][key]), show, pick, DETECTORS.map((name) => models[name][judge]));
  return [
    scores(words.live, words.score, original.live),
    scores(words.live, words.simulated, simulated.live),
    scores(words.whole, words.score, original.whole),
    scores(words.whole, words.simulated, simulated.whole),
    facts(words.size, words.sizeNote, 'weightsMegabytes', (value) => String(value).replace('.', words.decimal), Math.min),
    facts(words.time, words.timeNote, 'secondsPerSecond', (value) => number(value, value < 0.5 ? 2 : 1), Math.min, 'sideBySide') /* the times are rounded: runs side by side tell which is shorter */,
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
