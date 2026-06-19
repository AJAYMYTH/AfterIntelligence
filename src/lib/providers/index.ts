import { streamOpenAI } from './openai';
import { streamAnthropic } from './anthropic';
import { streamGoogle } from './google';
import { streamOpenRouter } from './openrouter';
import { streamNvidia } from './nvidia';

/**
 * Dispatches streaming chat requests to the appropriate provider module.
 */
export async function* dispatchStream(
  provider: string,
  model: string,
  apiKey: string,
  messages: { role: string; content: string }[]
): AsyncGenerator<string, void, unknown> {
  const p = provider.toLowerCase();

  switch (p) {
    case 'openai':
      yield* streamOpenAI(model, apiKey, messages);
      break;
    case 'anthropic':
      yield* streamAnthropic(model, apiKey, messages);
      break;
    case 'google':
      yield* streamGoogle(model, apiKey, messages);
      break;
    case 'openrouter':
      yield* streamOpenRouter(model, apiKey, messages);
      break;
    case 'nvidia':
      yield* streamNvidia(model, apiKey, messages);
      break;
    case 'mistral': {
      // Mistral has an OpenAI-compatible endpoint
      const OpenAI = (await import('openai')).default;
      const client = new OpenAI({ apiKey, baseURL: 'https://api.mistral.ai/v1' });
      const response = await client.chat.completions.create({
        model,
        messages: messages as any,
        stream: true,
      });
      for await (const chunk of response) {
        const text = chunk.choices[0]?.delta?.content || '';
        if (text) yield text;
      }
      break;
    }
    case 'cohere': {
      // Cohere has an OpenAI-compatible endpoint
      const OpenAI = (await import('openai')).default;
      const client = new OpenAI({ apiKey, baseURL: 'https://api.cohere.com/v1' });
      const response = await client.chat.completions.create({
        model,
        messages: messages as any,
        stream: true,
      });
      for await (const chunk of response) {
        const text = chunk.choices[0]?.delta?.content || '';
        if (text) yield text;
      }
      break;
    }
    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }
}
