// Shared helper for edge functions. Edge functions can wait on the AI for up to ~40s
// (regular Netlify functions stop at 10s, which was cutting the AI off).
export async function askClaude(content, maxTokens = 1500) {
  const key = Netlify.env.get('ANTHROPIC_API_KEY');
  if (!key) throw new Error('ANTHROPIC_API_KEY is not set in Netlify');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    signal: AbortSignal.timeout(35000),
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: Netlify.env.get('CLAUDE_MODEL') || 'claude-haiku-5-5', max_tokens: maxTokens, messages: [{ role: 'user', content }] }),
  });
  if (!res.ok) { let m = ''; try { m = (await res.json()).error?.message || ''; } catch (_) { /* not json */ } throw new Error('AI error ' + res.status + (m ? ': ' + m : '')); }
  const data = await res.json();
  const text = data.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  const start = text.indexOf('{'), end = text.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('AI did not send back a recipe');
  return JSON.parse(text.slice(start, end + 1));
}
export const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
