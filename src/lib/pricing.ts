// Pricing per 1K tokens in USD
export const PRICING: Record<string, { input: number; output: number }> = {
  // OpenAI
  'gpt-4o': { input: 0.005, output: 0.015 },
  'gpt-4o-mini': { input: 0.00015, output: 0.0006 },
  'o3-mini': { input: 0.0011, output: 0.0044 },
  
  // Anthropic
  'claude-3-7-sonnet': { input: 0.003, output: 0.015 },
  'claude-3-5-sonnet': { input: 0.003, output: 0.015 },
  'claude-3-5-sonnet-20241022': { input: 0.003, output: 0.015 },
  'claude-3-opus-20240229': { input: 0.015, output: 0.075 },
  'claude-opus-4': { input: 0.015, output: 0.075 }, // alias

  // Google
  'gemini-2.0-flash': { input: 0.000075, output: 0.0003 },
  'gemini-1.5-flash': { input: 0.000075, output: 0.0003 },
  'gemini-2.0-pro': { input: 0.00125, output: 0.005 },
  'gemini-1.5-pro': { input: 0.00125, output: 0.005 },
  
  // NVIDIA NIM
  'nvidia/llama-3.1-nemotron-70b': { input: 0.0007, output: 0.0009 },
  
  // Mistral
  'mistral-large': { input: 0.002, output: 0.006 },
  
  // Cohere / Command R+
  'command-r-plus': { input: 0.0025, output: 0.010 },

  // OpenRouter
  'openrouter/auto': { input: 0.0, output: 0.0 } // Treated as free fallback
};

/**
 * Calculates estimated cost of a request/response in USD.
 * @param model Model name
 * @param promptTokens Number of tokens in the prompt
 * @param completionTokens Number of tokens in the completion response
 * @returns Cost in USD
 */
export function calculateCost(model: string, promptTokens: number, completionTokens: number): number {
  const modelKey = Object.keys(PRICING).find(key => model.includes(key)) || 'gpt-4o-mini';
  const pricing = PRICING[modelKey];
  
  const inputCost = (promptTokens / 1000) * pricing.input;
  const outputCost = (completionTokens / 1000) * pricing.output;
  
  return Number((inputCost + outputCost).toFixed(6));
}
