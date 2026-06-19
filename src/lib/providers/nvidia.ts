import OpenAI from 'openai';

/**
 * Streams chat responses from NVIDIA NIM.
 */
export async function* streamNvidia(
  model: string,
  apiKey: string,
  messages: { role: string; content: string }[]
): AsyncGenerator<string, void, unknown> {
  const nvidia = new OpenAI({
    apiKey,
    baseURL: 'https://integrate.api.nvidia.com/v1',
  });

  const formattedMessages = messages.map(m => ({
    role: m.role as 'system' | 'user' | 'assistant',
    content: m.content
  }));

  const response = await nvidia.chat.completions.create({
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
