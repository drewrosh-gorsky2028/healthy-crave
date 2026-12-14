// POST { url } -> { recipe } : reads the TikTok's public title/caption and writes a healthier version.
import { askClaude, reply } from '../lib/claude.mjs';

const CRAVINGS = 'pizza, burgers, chinese, american, mexican, italian, sushi, indian, thai, chicken, fries, mac, icecream, donuts, chips, soda';

export default async (req) => {
  if (req.method !== 'POST') return reply({ error: 'POST only' }, 405);
  try {
    const { url } = await req.json();
    if (!/^https:\/\/([a-z]+\.)?tiktok\.com\//.test(url)) return reply({ error: 'Not a TikTok link' }, 400);
    let caption = '', author = '';
    try {
      const o = await (await fetch('https://www.tiktok.com/oembed?url=' + encodeURIComponent(url))).json();
      caption = o.title || ''; author = o.author_name || '';
    } catch (e) { /* caption not available */ }
    const recipe = await askClaude([{ type: 'text', text:
      `A user saved this TikTok recipe video.\nLink: ${url}\nCreator: ${author}\nCaption: ${caption || '(no caption available)'}\n\n` +
      `Work out the dish it most likely shows, then write a healthier version that keeps the flavor. ` +
      `Reply with JSON only, in this shape: {"name":"Healthier ...","time":25,"servings":4,"level":2,"craving":"one of: ${CRAVINGS}",` +
      `"swapNote":"One sentence on what you made healthier.","ingredients":[{"amount":"1 cup","item":"Greek yogurt","aisle":"D"}],"steps":["..."]}. ` +
      `level is 1 (lighter), 2 (balanced) or 3 (super healthy). aisle is P produce, D dairy and eggs, M meat and fish, or A pantry. ` +
      `Use short plain ingredient names and 4 to 6 short steps.` }]);
    return reply({ recipe });
  } catch (e) {
    return reply({ error: String(e.message || e) }, 500);
  }
};
