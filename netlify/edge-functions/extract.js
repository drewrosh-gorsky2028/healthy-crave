// POST { images, text, url } -> { recipe }. Edge function so it can wait longer than 10s.
import { askClaude, reply } from '../edge-lib/claude.js';

const CRAVINGS = 'pizza, burgers, chinese, american, mexican, italian, sushi, indian, salad, thai, chicken, fries, mac, icecream, donuts, chips, soda';

export default async (req) => {
  if (req.method !== 'POST') return reply({ error: 'POST only' }, 405);
  try {
    const { images = [], text = '', url = '' } = await req.json();
    if (!images.length && !text.trim()) return reply({ error: 'Add a screenshot or paste some text' }, 400);
    const content = images.slice(0, 4).map((data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }));
    content.push({ type: 'text', text:
      `These are screenshots and/or copied text from a recipe video${url ? ' (' + url + ')' : ''}.\n` +
      (text.trim() ? `Copied text:\n${text.slice(0, 6000)}\n\n` : '') +
      `Write out the recipe exactly as the creator makes it. Do not make it healthier or change it. Read ingredients and steps from the caption, on-screen text or comments. ` +
      `If amounts are missing, give sensible ones. Reply with JSON only: {"name":"Dish name","time":25,"servings":4,"craving":"one of: ${CRAVINGS}",` +
      `"ingredients":[{"amount":"1 cup","item":"Greek yogurt","aisle":"D"}],"steps":["..."]}. aisle is P produce, D dairy and eggs, M meat and fish, or A pantry. ` +
      `Short plain ingredient names, include seasonings, 4 to 10 short steps.` });
    const recipe = await askClaude(content, 1000);
    return reply({ recipe });
  } catch (e) {
    return reply({ error: String(e.message || e).slice(0, 200) }, 500);
  }
};

export const config = { path: '/api/extract' };
