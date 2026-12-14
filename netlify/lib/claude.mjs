// Shared helper: calls Claude with the ANTHROPIC_API_KEY set in Netlify's environment variables.
export async function askClaude(content, maxTokens = 1500, model) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('ANTHROPIC_API_KEY is not set');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    signal: AbortSignal.timeout(6500),
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: model || process.env.CLAUDE_MODEL || 'claude-haiku-5-5', max_tokens: maxTokens, messages: [{ role: 'user', content }] }),
  });
  if (!res.ok) { let m = ''; try { m = (await res.json()).error?.message || ''; } catch (e) { /* not json */ } throw new Error('AI error ' + res.status + (m ? ': ' + m : '')); }
  const data = await res.json();
  const text = data.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  return JSON.parse(json);
}
export const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
