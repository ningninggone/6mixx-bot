import { vietnameseDictionary } from '../../../data/vietnamese-dictionary.js';

export function getRandomWord() {
  const allKeys = Object.keys(vietnameseDictionary);
  const keyIndex = Math.floor(Math.random() * allKeys.length);
  const firstWord = allKeys[keyIndex];

  const values = vietnameseDictionary[firstWord];
  const lastWord = values[Math.floor(Math.random() * values.length)];

  return `${firstWord} ${lastWord}`;
}
