// Backup reader for a pasted caption when the AI can't be reached.
// Finds an ingredient list (lines with amounts or bullets) and steps (numbered lines or sentences after "Instructions").
import { guessAisle } from './store.js';

const AMT = /^\s*((?:\d+[\d\s./½¼¾⅓⅔⅛-]*|a|an|one|two|three|half|pinch of|dash of)\s*(?:cups?|c\.|tbsps?|tablespoons?|tsps?|teaspoons?|lbs?|pounds?|oz|ounces?|grams?|g|kg|ml|l|cans?|cloves?|slices?|bunch(?:es)?|heads?|sticks?|pinch|dash|handfuls?|large|medium|small|whole)?\.?)\s+(?:of\s+)?(.+)$/i;
const STEP_HEAD = /^(instructions|directions|method|steps|how to make( it)?)\s*:?\s*$/i;
const ING_HEAD = /^(ingredients|you need|you('|’)ll need|what you need)\s*:?\s*$/i;
const BULLET = /^\s*(?:[-•*▪︎◦✔️✅🔸🔹👉]+|\d+[.)]|step\s*\d+\s*:?)\s*/iu;

const clean = (s) => s.replace(/#\w+/g, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s+/g, ' ').trim();

export function parseCaption(text) {
  const lines = text
    .replace(/\s*\b(ingredients|you need|you('|’)ll need|instructions|directions|method)\s*:\s*/gi, '\n$1:\n')
    .split(/\r?\n/).map(clean).filter(Boolean)
    .map((l) => l.replace(/^you need:$/i, 'Ingredients:'));
  const ingredients = [];
  const steps = [];
  let mode = '';
  let name = '';
  for (const raw of lines) {
    if (ING_HEAD.test(raw)) { mode = 'ing'; continue; }
    if (STEP_HEAD.test(raw)) { mode = 'step'; continue; }
    const numbered = /^\s*(?:\d+[.)]|step\s*\d+)/i.test(raw);
    const line = raw.replace(BULLET, '').trim();
    if (!line) continue;
    const m = line.match(AMT);
    if (mode !== 'step' && m && line.length < 70) {
      const item = m[2].replace(/[,(].*$/, '').trim();
      ingredients.push({ amount: m[1].trim(), item: item[0].toUpperCase() + item.slice(1), aisle: guessAisle(item) });
      if (!mode) mode = 'ing';
    } else if (mode === 'ing' && !numbered && line.length < 50 && !/[.!?]$/.test(line)) {
      ingredients.push({ amount: '', item: line[0].toUpperCase() + line.slice(1), aisle: guessAisle(line) });
    } else if (mode === 'step' || numbered || (ingredients.length && line.length > 25)) {
      mode = 'step';
      steps.push(...line.split(/(?<=[.!])\s+(?=[A-Z])/).map((s) => s.trim()).filter((s) => s.length > 3));
    } else if (!name && line.length < 60) {
      name = line.replace(/[:!.]+$/, '');
    }
  }
  return { name, ingredients, steps };
}
