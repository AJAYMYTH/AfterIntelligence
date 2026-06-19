import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Streams chat responses from Google Gemini.
 */
export async function* streamGoogle(
  model: string,
  apiKey: string,
  messages: { role: string; content: string }[]
): AsyncGenerator<string, void, unknown> {
  const genAI = new GoogleGenerativeAI(apiKey);

  const systemInstruction = messages.find(m => m.role === 'system')?.content;
  const contents = messages
    .filter(m => m.role !== 'system')
    .map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));

  let resolvedModel = model;
  if (resolvedModel === 'gemini-1.5-flash' || resolvedModel.includes('gemini-1.5-flash')) {
    resolvedModel = 'gemini-2.0-flash';
  } else if (resolvedModel === 'gemini-1.5-pro' || resolvedModel.includes('gemini-1.5-pro')) {
    resolvedModel = 'gemini-2.0-pro';
  }

  const modelInstance = genAI.getGenerativeModel({
    model: resolvedModel,
    systemInstruction
  });

  const responseStream = await modelInstance.generateContentStream({
    contents
  });

  for await (const chunk of responseStream.stream) {
    const text = chunk.text();
    if (text) {
      yield text;
    }
  }
}
