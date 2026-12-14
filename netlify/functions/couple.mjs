// POST { action, code, deviceId, ... } -> couples space. Data lives in Netlify Blobs (free, built into Netlify).
import { getStore } from '@netlify/blobs';
import { handle } from '../lib/couple-core.mjs';

export default async (req) => {
  if (req.method !== 'POST') return new Response('POST only', { status: 405 });
  const blobs = getStore({ name: 'couples', consistency: 'strong' });
  const store = {
    get: (k) => blobs.get(k, { type: 'json' }),
    put: (k, v) => blobs.setJSON(k, v),
  };
  let body;
  try { body = await req.json(); } catch (e) { return Response.json({ error: 'Bad request' }, { status: 400 }); }
  try {
    const out = await handle(store, body);
    return Response.json(out.body, { status: out.status });
  } catch (e) {
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
};
