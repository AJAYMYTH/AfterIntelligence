import Anthropic from '@anthropic-ai/sdk';

/**
 * Streams chat responses from Anthropic.
 */
export async function* streamAnthropic(
  model: string,
  apiKey: string,
  messages: { role: string; content: string }[]
): AsyncGenerator<string, void, unknown> {
  const anthropic = new Anthropic({ apiKey });

  // Anthropic requires system prompt to be in a separate parameter
  const systemMessage = messages.find(m => m.role === 'system')?.content;
  const chatMessages = messages
    .filter(m => m.role !== 'system')
    .map(m => ({
      role: (m.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
      content: m.content
    }));

  const response = await anthropic.messages.create({
    model,
    max_tokens: 4096,
    system: systemMessage,
    messages: chatMessages,
    stream: true,
  });

  for await (const chunk of response) {
    if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
      yield chunk.delta.text;
    }
  }
}
