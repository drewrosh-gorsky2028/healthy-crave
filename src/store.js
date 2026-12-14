import { useEffect, useState } from 'react';
import { HEALTHY, COMFORT_NEW, GF_SWAPS, LEVELS, COMFORT_LEVELS, STARTER_KITCHEN, STARTER_TIKTOKS } from './data.js';

const gfItem = (name) => { for (const [re, to] of GF_SWAPS) if (re.test(name)) return name.replace(re, to); return name; };
const toGF = (r) => ({ ...r, gf: true, ingredients: r.ingredients.map((i) => ({ ...i, item: gfItem(i.item) })), steps: r.steps.map((t) => t.replace(/soy sauce/g, 'tamari')) });
const cache = {};
// The recipe list for the chosen style, with gluten-free swaps when that switch is on.
export function recipesFor(state) {
  const key = state.style + (state.gf ? '-gf' : '');
  if (!cache[key]) {
    const base = state.style === 'comfort' ? [...COMFORT_NEW, ...HEALTHY.filter((r) => r.level === 1).map((r) => ({ ...r, level: 3 }))] : HEALTHY;
    cache[key] = state.gf ? base.map(toGF) : base;
  }
  return cache[key];
}
export const levelName = (state, lvl) => (state.style === 'comfort' ? COMFORT_LEVELS : LEVELS)[lvl] || 'From TikTok';


const KEY = 'healthy-cravings-v1';
let n = Date.now();
export const uid = () => (n++).toString(36);

const initial = () => ({
  kitchen: STARTER_KITCHEN.map((k) => ({ ...k, id: uid() })),
  meals: [],
  grocery: [],
  saved: ['pizza-1', 'burgers-3', 'chinese-2'],
  cooked: { 'pizza-1': 2 },
  tiktoks: STARTER_TIKTOKS,
  level: 2,
  craving: 'pizza',
  style: 'healthy',
  gf: true,
  log: [],
  deviceId: 'd-' + Math.random().toString(36).slice(2, 12),
  myName: '',
  couple: null,
  lastSeen: 0,
});

export function useStore() {
  const [state, setState] = useState(() => {
    let st = initial();
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.kitchen) st = { ...st, ...s }; } catch (e) { /* first visit */ }
    // A shared link like /?style=comfort&gf=0 sets up that version of the app.
    const q = new URLSearchParams(location.search);
    if (q.get('style') === 'comfort' || q.get('style') === 'healthy') st.style = q.get('style');
    if (q.get('gf') === '0' || q.get('gf') === '1') st.gf = q.get('gf') === '1';
    if (q.get('join')) st.pendingJoin = q.get('join').toUpperCase().slice(0, 12);
    if (q.has('style') || q.has('gf') || q.has('join')) history.replaceState(null, '', '/');
    return st;
  });
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)); }, [state]);
  const update = (fn) => setState((s) => ({ ...s, ...fn(s) }));
  return [state, update];
}

// Loose name matching: "Chicken thighs" matches "chicken thighs", "Eggs" matches "eggs", "Carrots" matches "carrot".
export const norm = (s) => s.toLowerCase().replace(/[^a-z ]/g, '').replace(/(es|s)\b/g, '').trim();
export const sameFood = (a, b) => {
  const x = norm(a), y = norm(b);
  if (!x || !y) return false;
  return x === y || (x.length > 3 && y.includes(x)) || (y.length > 3 && x.includes(y));
};

export const getRecipe = (state, id) => recipesFor(state).find((r) => r.id === id) || recipesFor({ ...state, style: state.style === 'comfort' ? 'healthy' : 'comfort' }).find((r) => r.id === id) || state.tiktoks.find((t) => t.recipe && t.recipe.id === id)?.recipe;

export const haveIt = (kitchen, item) => kitchen.some((k) => sameFood(k.name, item));

export const matchInfo = (kitchen, recipe) => {
  const have = recipe.ingredients.filter((i) => haveIt(kitchen, i.item));
  return { have: have.length, total: recipe.ingredients.length, missing: recipe.ingredients.filter((i) => !haveIt(kitchen, i.item)) };
};

const PANTRY_WORDS = ['rice', 'bean', 'oil', 'garlic', 'sauce', 'flour', 'pasta', 'spaghetti', 'noodle', 'oat', 'sugar', 'salt', 'spice', 'powder', 'honey', 'syrup', 'chip', 'can', 'peanut', 'quinoa', 'chickpea', 'tortilla', 'bread', 'bun', 'cereal', 'nut', 'vinegar', 'salsa', 'seasoning', 'cumin', 'paprika', 'cinnamon', 'vanilla'];
const DAIRY_WORDS = ['milk', 'egg', 'cheese', 'yogurt', 'butter', 'cream', 'mozzarella', 'parmesan', 'cheddar', 'feta'];
const MEAT_WORDS = ['chicken', 'beef', 'turkey', 'pork', 'salmon', 'shrimp', 'fish', 'tuna', 'bacon', 'sausage', 'steak'];
export const guessAisle = (name) => {
  const s = name.toLowerCase();
  if (DAIRY_WORDS.some((w) => s.includes(w))) return 'D';
  if (MEAT_WORDS.some((w) => s.includes(w))) return 'M';
  if (PANTRY_WORDS.some((w) => s.includes(w))) return 'A';
  return 'P';
};
export const guessPlace = (name) => (guessAisle(name) === 'A' ? 'pantry' : 'fridge');

export const eatByLabel = (ts) => {
  const days = Math.round((ts - Date.now()) / 86400000);
  if (days < 0) return 'Past eat-by';
  if (days === 0) return 'Eat today';
  if (days === 1) return 'Eat by tomorrow';
  return 'Eat by ' + new Date(ts).toLocaleDateString(undefined, { weekday: 'short' });
};
