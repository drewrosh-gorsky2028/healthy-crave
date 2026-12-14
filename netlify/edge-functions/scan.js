// POST { image } -> { items }. Edge function so it can wait longer than 10s.
import { askClaude, reply } from '../edge-lib/claude.js';

export default async (req) => {
  if (req.method !== 'POST') return reply({ error: 'POST only' }, 405);
  try {
    const { image } = await req.json();
    const out = await askClaude([
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
      { type: 'text', text: 'This is a photo of someone\'s fridge or pantry. List the distinct food items you can see. Use short, plain grocery names with a capital first letter (like "Eggs", "Greek yogurt", "Chicken thighs"). For each, say whether it belongs in the "fridge" or the "pantry", and set "unsure": true if you are not confident what it is. Reply with JSON only: {"items":[{"name":"Eggs","place":"fridge","unsure":false}]}' },
    ]);
    return reply({ items: out.items || [] });
  } catch (e) {
    return reply({ error: String(e.message || e) }, 500);
  }
};

export const config = { path: '/api/scan' };
