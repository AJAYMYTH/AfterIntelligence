import OpenAI from 'openai';

/**
 * Streams chat responses from OpenAI.
 */
export async function* streamOpenAI(
  model: string,
  apiKey: string,
  messages: { role: string; content: string }[]
): AsyncGenerator<string, void, unknown> {
  const openai = new OpenAI({ apiKey });
  
  // Strip out invalid roles or format appropriately if needed
  const formattedMessages = messages.map(m => ({
    role: m.role as 'system' | 'user' | 'assistant',
    content: m.content
  }));

  const response = await openai.chat.completions.create({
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
