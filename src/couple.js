import { useCallback, useEffect, useRef, useState } from 'react';

export async function coupleApi(body) {
  const res = await fetch('/.netlify/functions/couple', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  let data = {};
  try { data = await res.json(); } catch (e) { /* not json */ }
  if (!res.ok) throw new Error(data.error || 'Couldn’t reach your space. Check your connection.');
  return data;
}

// Keeps the shared feed fresh: loads on start, every 20 seconds, and when the app comes back on screen.
export function useCouple(state, update) {
  const [feed, setFeed] = useState(null);
  const [error, setError] = useState('');
  const code = state.couple?.code;
  const deviceId = state.deviceId;
  const call = useCallback(async (action, extra = {}) => {
    const data = await coupleApi({ action, code, deviceId, ...extra });
    if (data.posts) setFeed(data);
    return data;
  }, [code, deviceId]);
  const refresh = useCallback(() => {
    if (!code) return;
    call('feed').then(() => setError('')).catch((e) => {
      setError(e.message);
      if (/not in this space|doesn’t match/.test(e.message)) update(() => ({ couple: null }));
    });
  }, [code, call]);
  const timer = useRef();
  useEffect(() => {
    if (!code) { setFeed(null); return; }
    refresh();
    timer.current = setInterval(refresh, 20000);
    const onVis = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(timer.current); document.removeEventListener('visibilitychange', onVis); };
  }, [code, refresh]);
  const partner = feed?.members.find((m) => m.id !== deviceId) || null;
  const me = feed?.members.find((m) => m.id === deviceId) || null;
  const unseen = feed ? feed.posts.filter((p) => p.author !== deviceId && p.date > (state.lastSeen || 0)).length : 0;
  return { feed, error, call, refresh, partner, me, unseen, code };
}

const photoCache = {};
export function usePhoto(couple, post) {
  const [src, setSrc] = useState(photoCache[post.id] || '');
  useEffect(() => {
    if (!post.hasPhoto || photoCache[post.id]) return;
    couple.call('photo', { postId: post.id }).then((d) => { photoCache[post.id] = d.photo; setSrc(d.photo); }).catch(() => {});
  }, [post.id]);
  return src;
}

export const timeAgo = (t) => {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return m + 'm ago';
  const h = Math.round(m / 60);
  if (h < 24) return h + 'h ago';
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : d + 'd ago';
};
