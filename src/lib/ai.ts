export async function streamAiCompletion(prompt: string): Promise<ReadableStream<Uint8Array>> {
  const encoder = new TextEncoder();
  const openrouterKey = process.env.OPENROUTER_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const model = process.env.AI_MODEL || (openrouterKey ? 'openrouter/free' : 'gpt-4o-mini');
  const maxTokens = Number(process.env.AI_MAX_TOKENS || 1024);

  const endpoint = openrouterKey
    ? 'https://openrouter.ai/api/v1/chat/completions'
    : openaiKey
      ? 'https://api.openai.com/v1/chat/completions'
      : null;
  const apiKey = openrouterKey || openaiKey;

  if (!endpoint || !apiKey) {
    const demoText = `[ShipPulse AI local dev preview — set OPENROUTER_API_KEY or OPENAI_API_KEY in .env.local for live LLM responses]\n\nPrompt received: "${prompt.slice(0, 240)}"\n\nReady for production streaming with automatic credit metering.`;
    const chunks = demoText.match(/.{1,24}/g) ?? [demoText];
    return new ReadableStream<Uint8Array>({
      async start(controller) {
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk));
          await new Promise((r) => setTimeout(r, 12));
        }
        controller.close();
      }
    });
  }

  const upstream = await fetch(endpoint, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${apiKey}`,
      'content-type': 'application/json',
      ...(openrouterKey ? { 'HTTP-Referer': 'https://okship-showcase.vercel.app', 'X-Title': 'ShipPulse AI' } : {})
    },
    body: JSON.stringify({
      model,
      stream: true,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: 'You are a concise, helpful assistant inside ShipPulse AI. Answer directly without lengthy preamble.' },
        { role: 'user', content: prompt }
      ]
    })
  });

  if (!upstream.ok || !upstream.body) {
    const errText = await upstream.text().catch(() => '');
    throw new Error(`AI provider returned HTTP ${upstream.status}${errText ? ': ' + errText.slice(0, 180) : ''}`);
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') {
            controller.close();
            return;
          }
          try {
            const parsed = JSON.parse(payload) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const text = parsed.choices?.[0]?.delta?.content;
            if (text) controller.enqueue(encoder.encode(text));
          } catch {
            // ignore malformed SSE fragment
          }
        }
      }
    }
  });
}
