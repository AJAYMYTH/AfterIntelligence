import type { APIRoute } from 'astro';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { supabase } from '../../../lib/supabase';
import { decryptAES } from '../../../lib/encryption';

const encryptionKey = import.meta.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY;

export const POST: APIRoute = async ({ request, locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    const body = await request.json();
    let { provider, key, id } = body;

    // If an ID is provided, retrieve and decrypt the saved key
    if (id) {
      const { data, error } = await supabase
        .from('api_keys')
        .select('key_encrypted, provider')
        .eq('id', id)
        .eq('user_id', userId)
        .single();
      
      if (error || !data) {
        return new Response(JSON.stringify({ error: 'Key not found in database' }), { status: 404 });
      }
      provider = data.provider;
      key = decryptAES(data.key_encrypted, encryptionKey);
    }

    if (!provider || !key) {
      return new Response(JSON.stringify({ error: 'Missing provider or key' }), { status: 400 });
    }

    let isValid = false;
    let errorMessage = '';

    const p = provider.toLowerCase();

    try {
      if (p === 'openai') {
        const openai = new OpenAI({ apiKey: key });
        try {
          await openai.models.list();
          isValid = true;
        } catch (err: any) {
          const msg = err.message || '';
          if (msg.includes('Incorrect API key') || msg.includes('invalid_api_key') || msg.includes('401') || msg.includes('403')) {
            isValid = false;
            errorMessage = 'Invalid OpenAI API Key.';
          } else {
            isValid = true; // Key accepted, failed on list/quota
          }
        }
      } else if (p === 'anthropic') {
        const anthropic = new Anthropic({ apiKey: key });
        try {
          await anthropic.models.list({ limit: 1 });
          isValid = true;
        } catch (err: any) {
          const msg = err.message || '';
          if (msg.includes('invalid-api-key') || msg.includes('401') || msg.includes('403')) {
            isValid = false;
            errorMessage = 'Invalid Anthropic API Key.';
          } else {
            isValid = true;
          }
        }
      } else if (p === 'google') {
        const genAI = new GoogleGenerativeAI(key);
        // Test with the latest Gemini 2.0 Flash model
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        try {
          await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
            generationConfig: { maxOutputTokens: 5 }
          });
          isValid = true;
        } catch (err: any) {
          const msg = err.message || '';
          // If the key is invalid, Google returns a 400 with API_KEY_INVALID or 403 Forbidden.
          // Deprecated model/404/quota errors imply the key itself is authorized.
          if (msg.includes('API_KEY_INVALID') || msg.includes('API key not valid') || msg.includes('403') || msg.includes('unauthorized') || msg.includes('401')) {
            isValid = false;
            errorMessage = 'Invalid Google API Key.';
          } else {
            isValid = true; // Key authenticated successfully
          }
        }
      } else if (p === 'openrouter') {
        const client = new OpenAI({
          apiKey: key,
          baseURL: 'https://openrouter.ai/api/v1',
        });
        try {
          await client.models.list();
          isValid = true;
        } catch (err: any) {
          const msg = err.message || '';
          if (msg.includes('401') || msg.includes('403') || msg.includes('Invalid API key')) {
            isValid = false;
            errorMessage = 'Invalid OpenRouter API Key.';
          } else {
            isValid = true;
          }
        }
      } else if (p === 'nvidia') {
        const client = new OpenAI({
          apiKey: key,
          baseURL: 'https://integrate.api.nvidia.com/v1',
        });
        try {
          await client.models.list();
          isValid = true;
        } catch (err: any) {
          const msg = err.message || '';
          if (msg.includes('401') || msg.includes('403') || msg.includes('Invalid API key')) {
            isValid = false;
            errorMessage = 'Invalid NVIDIA API Key.';
          } else {
            isValid = true;
          }
        }
      } else if (p === 'mistral') {
        const client = new OpenAI({
          apiKey: key,
          baseURL: 'https://api.mistral.ai/v1',
        });
        try {
          await client.models.list();
          isValid = true;
        } catch (err: any) {
          const msg = err.message || '';
          if (msg.includes('401') || msg.includes('403') || msg.includes('Invalid API key')) {
            isValid = false;
            errorMessage = 'Invalid Mistral API Key.';
          } else {
            isValid = true;
          }
        }
      } else if (p === 'cohere') {
        const client = new OpenAI({
          apiKey: key,
          baseURL: 'https://api.cohere.com/v1',
        });
        try {
          await client.models.list();
          isValid = true;
        } catch (err: any) {
          const msg = err.message || '';
          if (msg.includes('401') || msg.includes('403') || msg.includes('Invalid API key')) {
            isValid = false;
            errorMessage = 'Invalid Cohere API Key.';
          } else {
            isValid = true;
          }
        }
      } else {
        errorMessage = `Unsupported provider: ${provider}`;
      }
    } catch (err: any) {
      errorMessage = err.message || 'Validation process failed';
    }

    if (isValid) {
      return new Response(JSON.stringify({ valid: true }), { status: 200 });
    } else {
      return new Response(JSON.stringify({ valid: false, error: errorMessage || 'Validation failed' }), { status: 200 });
    }
  } catch (err: any) {
    return new Response(JSON.stringify({ valid: false, error: err.message || 'Validation request failed' }), { status: 200 });
  }
};
