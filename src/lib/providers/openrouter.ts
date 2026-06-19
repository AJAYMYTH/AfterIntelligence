import OpenAI from 'openai';

/**
 * Streams chat responses from OpenRouter.
 */
export async function* streamOpenRouter(
  model: string,
  apiKey: string,
  messages: { role: string; content: string }[]
): AsyncGenerator<string, void, unknown> {
  const openrouter = new OpenAI({
    apiKey,
    baseURL: 'https://openrouter.ai/api/v1',
    defaultHeaders: {
      'HTTP-Referer': 'https://afterintelligence.app',
      'X-Title': 'AfterIntelligence',
    }
  });

  const formattedMessages = messages.map(m => ({
    role: m.role as 'system' | 'user' | 'assistant',
    content: m.content
  }));

  const response = await openrouter.chat.completions.create({
    model,
    messages: formattedMessages,
    stream: true,
  });

  for await (const chunk of response) {
    const content = chunk.choices[0]?.delta?.content || '';
    if (content) {
      yield content;
    }
  }
}
