// POST { url } -> { recipe } : reads the TikTok's public title/caption and saves the creator's recipe as-is, linked to the video.
import { askClaude, reply } from '../lib/claude.mjs';

const CRAVINGS = 'pizza, burgers, chinese, american, mexican, italian, sushi, indian, thai, chicken, fries, mac, icecream, donuts, chips, soda';

export default async (req) => {
  // Open /.netlify/functions/tiktok in a browser to check the setup.
  if (req.method === 'GET') {
    if (!process.env.ANTHROPIC_API_KEY) return reply({ ok: false, problem: 'ANTHROPIC_API_KEY is not set on this deploy. Add it in Netlify, then Trigger deploy.' });
    try { await askClaude([{ type: 'text', text: 'Reply with JSON only: {"ok":true}' }], 50); return reply({ ok: true, message: 'AI is connected and working.' }); }
    catch (e) { return reply({ ok: false, problem: String(e.message || e).slice(0, 400) }); }
  }
  if (req.method !== 'POST') return reply({ error: 'POST only' }, 405);
  try {
    const { url } = await req.json();
    const isTikTok = /^https:\/\/([a-z]+\.)?tiktok\.com\//.test(url);
    const isInsta = /^https:\/\/(www\.)?instagram\.com\/(reel|reels|p|tv)\//.test(url);
    if (!isTikTok && !isInsta) return reply({ error: 'Paste a TikTok or Instagram link' }, 400);
    let caption = '', author = '';
    try {
      if (isTikTok) {
        const o = await (await fetch('https://www.tiktok.com/oembed?url=' + encodeURIComponent(url), { signal: AbortSignal.timeout(2500) })).json();
        caption = o.title || ''; author = o.author_name || '';
      } else {
        // Instagram: read the public page's description, which usually holds the caption.
        const html = await (await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; recipe-saver)' }, signal: AbortSignal.timeout(2500) })).text();
        const pick = (prop) => (html.match(new RegExp('<meta[^>]+property="' + prop + '"[^>]+content="([^"]*)"')) || [])[1] || '';
        caption = pick('og:description') || pick('og:title');
        caption = caption.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
      }
    } catch (e) { /* caption not available */ }
    const recipe = await askClaude([{ type: 'text', text:
      `A user saved this ${isTikTok ? 'TikTok' : 'Instagram'} recipe video.\nLink: ${url}\nCreator: ${author}\nCaption: ${caption || '(no caption available)'}\n\n` +
      `Write out the recipe exactly as the creator makes it. Do NOT make it healthier or change it. ` +
      `If the caption lists ingredients or steps, use those. If it doesn't, give the standard version of the dish the video shows. ` +
      `Reply with JSON only, in this shape: {"name":"Dish name","time":25,"servings":4,"craving":"one of: ${CRAVINGS}",` +
      `"ingredients":[{"amount":"1 cup","item":"Greek yogurt","aisle":"D"}],"steps":["..."]}. ` +
      `aisle is P produce, D dairy and eggs, M meat and fish, or A pantry. Use short plain ingredient names and include the seasonings. 4 to 8 short steps.` }], 900);
    return reply({ recipe });
  } catch (e) {
    return reply({ error: String(e.message || e) }, 500);
  }
};
