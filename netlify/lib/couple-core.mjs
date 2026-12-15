// Couples space logic. `store` needs get(key) -> object|null and put(key, object).
// One record per couple: { code, members: [{ id, name }], posts: [...] }. Photos are stored on their own key.
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 8 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clean = (s, n) => String(s || '').trim().slice(0, n);
const MAX_POSTS = 300;

export async function handle(store, body) {
  const { action, code, deviceId } = body;
  const fail = (msg, status = 400) => ({ status, body: { error: msg } });
  if (!deviceId || !/^[a-z0-9-]{6,40}$/i.test(deviceId)) return fail('Missing device');

  if (action === 'create') {
    const name = clean(body.name, 30); if (!name) return fail('Add your name');
    let c; do { c = newCode(); } while (await store.get('couple/' + c));
    const couple = { code: c, created: Date.now(), members: [{ id: deviceId, name }], posts: [] };
    await store.put('couple/' + c, couple);
    return { status: 200, body: view(couple) };
  }

  const key = 'couple/' + String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  const couple = await store.get(key);
  if (!couple) return fail('That code doesn’t match a space', 404);
  const isMember = couple.members.some((m) => m.id === deviceId);

  if (action === 'join') {
    const name = clean(body.name, 30); if (!name) return fail('Add your name');
    if (!isMember) {
      // Rejoining on a new phone or after being logged out: same name takes back your old spot, posts included.
      const old = couple.members.find((m) => m.name.trim().toLowerCase() === name.toLowerCase());
      if (old) moveMember(couple, old.id, deviceId);
      else if (couple.members.length >= 2) {
        const names = couple.members.map((m) => m.name).join(' and ');
        return fail(`This space already has two people (${names}). If one of them is you, type that exact name. Or ask the other person to tap Disconnect in Us.`, 403);
      } else couple.members.push({ id: deviceId, name });
      await store.put(key, couple);
    }
    return { status: 200, body: view(couple) };
  }
  if (!isMember) return fail('You’re not in this space', 403);

  if (action === 'feed') return { status: 200, body: view(couple) };

  if (action === 'post') {
    const p = body.post || {};
    const post = {
      id: newId(), author: deviceId, type: p.type === 'invite' ? 'invite' : 'cooked', date: Date.now(),
      recipeId: clean(p.recipeId, 40), recipeName: clean(p.recipeName, 90), icon: clean(p.icon, 20),
      stars: Math.max(0, Math.min(5, +p.stars || 0)), again: p.again === true ? true : p.again === false ? false : null,
      notes: clean(p.notes, 400), message: clean(p.message, 200), hasPhoto: false, reactions: {}, comments: [],
    };
    if (typeof p.photo === 'string' && p.photo.startsWith('data:image/') && p.photo.length < 900000) {
      await store.put('photo/' + post.id, { data: p.photo });
      post.hasPhoto = true;
    }
    couple.posts.unshift(post);
    couple.posts = couple.posts.slice(0, MAX_POSTS);
    await store.put(key, couple);
    return { status: 200, body: view(couple) };
  }

  const post = couple.posts.find((x) => x.id === body.postId);
  if (action === 'react') {
    if (!post) return fail('Post not found', 404);
    const e = clean(body.emoji, 8); if (!['❤️', '😋', '🔥', '👏'].includes(e)) return fail('Unknown reaction');
    const who = post.reactions[e] || [];
    post.reactions[e] = who.includes(deviceId) ? who.filter((x) => x !== deviceId) : [...who, deviceId];
    await store.put(key, couple);
    return { status: 200, body: view(couple) };
  }
  if (action === 'comment') {
    if (!post) return fail('Post not found', 404);
    const text = clean(body.text, 300); if (!text) return fail('Empty comment');
    post.comments.push({ id: newId(), author: deviceId, text, date: Date.now() });
    await store.put(key, couple);
    return { status: 200, body: view(couple) };
  }
  if (action === 'photo') {
    const ph = post && post.hasPhoto ? await store.get('photo/' + post.id) : null;
    return ph ? { status: 200, body: { photo: ph.data } } : fail('No photo', 404);
  }
  if (action === 'rename') {
    const name = clean(body.name, 30); if (!name) return fail('Add your name');
    couple.members.find((m) => m.id === deviceId).name = name;
    await store.put(key, couple);
    return { status: 200, body: view(couple) };
  }
  if (action === 'remove') {
    // Disconnect the other person. Their phone is logged out of the space and the spot opens up again.
    couple.members = couple.members.filter((m) => m.id === deviceId);
    await store.put(key, couple);
    return { status: 200, body: view(couple) };
  }
  if (action === 'leave') {
    couple.members = couple.members.filter((m) => m.id !== deviceId);
    await store.put(key, couple);
    return { status: 200, body: { left: true } };
  }
  return fail('Unknown action');
}

function moveMember(c, from, to) {
  const m = c.members.find((x) => x.id === from); m.id = to;
  for (const p of c.posts) {
    if (p.author === from) p.author = to;
    for (const cm of p.comments || []) if (cm.author === from) cm.author = to;
    for (const e of Object.keys(p.reactions || {})) p.reactions[e] = p.reactions[e].map((x) => (x === from ? to : x));
  }
}

const view = (c) => ({ code: c.code, members: c.members, posts: c.posts });
