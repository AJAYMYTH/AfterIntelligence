import type { APIRoute } from 'astro';
import { supabase } from '../../../lib/supabase';
import { decryptAES } from '../../../lib/encryption';

const encryptionKey = import.meta.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY;

const DEFAULT_MODELS = {
  free: [
    {
      id: 'gemini-2.0-flash',
      name: 'Gemini 2.0 Flash',
      provider: 'google',
      badge: 'FREE' as const,
      description: "Google's next-generation fast multimodal model"
    },
    {
      id: 'gpt-4o-mini',
      name: 'GPT-4o Mini',
      provider: 'openai',
      badge: 'FREE' as const,
      description: 'Cost-efficient high-speed reasoning model'
    },
    {
      id: 'openrouter/auto',
      name: 'OpenRouter Auto',
      provider: 'openrouter',
      badge: 'FREE' as const,
      description: 'Automatically routes to the best free model'
    }
  ],
  paid: [
    {
      id: 'claude-3-7-sonnet',
      name: 'Claude 3.7 Sonnet',
      provider: 'anthropic',
      badge: 'PAID' as const,
      description: "Anthropic's flagship hybrid reasoning model"
    },
    {
      id: 'o3-mini',
      name: 'OpenAI o3-mini',
      provider: 'openai',
      badge: 'PAID' as const,
      description: 'Advanced reasoning model for coding and STEM'
    },
    {
      id: 'gpt-4o',
      name: 'GPT-4o',
      provider: 'openai',
      badge: 'PAID' as const,
      description: 'Flagship multimodal reasoning model'
    },
    {
      id: 'claude-3-5-sonnet',
      name: 'Claude 3.5 Sonnet',
      provider: 'anthropic',
      badge: 'PAID' as const,
      description: 'Most intelligent Claude 3.5 model'
    },
    {
      id: 'gemini-2.0-pro',
      name: 'Gemini 2.0 Pro',
      provider: 'google',
      badge: 'PAID' as const,
      description: "Google's latest intelligence-heavy model"
    },
    {
      id: 'nvidia/llama-3.1-nemotron-70b',
      name: 'Llama 3.1 Nemotron 70B',
      provider: 'nvidia',
      badge: 'PAID' as const,
      description: 'Highly customized open model hosted by NVIDIA NIM'
    },
    {
      id: 'mistral-large',
      name: 'Mistral Large',
      provider: 'mistral',
      badge: 'PAID' as const,
      description: 'Top-tier reasoning and multilingual support'
    },
    {
      id: 'command-r-plus',
      name: 'Command R+',
      provider: 'cohere',
      badge: 'PAID' as const,
      description: 'Optimized for retrieval-augmented generation'
    }
  ]
};

async function fetchModelsForProvider(provider: string, apiKey: string): Promise<any[]> {
  const p = provider.toLowerCase();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2000); // 2s timeout for fast response

  try {
    if (p === 'openai') {
      const res = await fetch('https://api.openai.com/v1/models', {
        headers: { 'Authorization': `Bearer ${apiKey}` },
        signal: controller.signal
      });
      if (res.ok) {
        const data = await res.json();
        return (data.data || [])
          .filter((m: any) => m.id.startsWith('gpt-4') || m.id.startsWith('o1') || m.id.startsWith('o3') || m.id.startsWith('gpt-3.5') || m.id === 'gpt-4o' || m.id === 'gpt-4o-mini')
          .map((m: any) => ({
            id: m.id,
            name: m.id.toUpperCase(),
            provider: 'openai',
            badge: m.id.includes('mini') || m.id.includes('3.5') ? 'FREE' : 'PAID',
            description: `Dynamic model fetched from OpenAI: ${m.id}`
          }));
      }
    } else if (p === 'google') {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`, {
        signal: controller.signal
      });
      if (res.ok) {
        const data = await res.json();
        return (data.models || [])
          .filter((m: any) => 
            m.name.includes('gemini-') && 
            !m.name.includes('vision') && 
            !m.name.includes('tuning') &&
            !m.name.includes('gemini-1.5') &&
            !m.name.includes('gemini-1.0')
          )
          .map((m: any) => {
            const id = m.name.replace('models/', '');
            return {
              id,
              name: m.displayName || id,
              provider: 'google',
              badge: id.includes('flash') || id.includes('lite') ? 'FREE' : 'PAID',
              description: m.description || `Dynamic model fetched from Google Studio`
            };
          });
      }
    } else if (p === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/models', {
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        signal: controller.signal
      });
      if (res.ok) {
        const data = await res.json();
        return (data.data || [])
          .map((m: any) => ({
            id: m.id,
            name: m.display_name || m.id,
            provider: 'anthropic',
            badge: 'PAID',
            description: `Dynamic model fetched from Anthropic: ${m.id}`
          }));
      }
    } else if (p === 'openrouter') {
      const res = await fetch('https://openrouter.ai/api/v1/models', {
        headers: { 'Authorization': `Bearer ${apiKey}` },
        signal: controller.signal
      });
      if (res.ok) {
        const data = await res.json();
        return (data.data || []).slice(0, 15).map((m: any) => ({
          id: m.id,
          name: m.name,
          provider: 'openrouter',
          badge: m.pricing?.prompt === '0' ? 'FREE' : 'PAID',
          description: m.description || `Dynamic model from OpenRouter`
        }));
      }
    } else if (p === 'mistral') {
      const res = await fetch('https://api.mistral.ai/v1/models', {
        headers: { 'Authorization': `Bearer ${apiKey}` },
        signal: controller.signal
      });
      if (res.ok) {
        const data = await res.json();
        return (data.data || [])
          .filter((m: any) => m.id.includes('large') || m.id.includes('small') || m.id.includes('nemo') || m.id.includes('codestral'))
          .map((m: any) => ({
            id: m.id,
            name: m.id,
            provider: 'mistral',
            badge: 'PAID',
            description: `Dynamic model fetched from Mistral: ${m.id}`
          }));
      }
    } else if (p === 'nvidia') {
      const res = await fetch('https://integrate.api.nvidia.com/v1/models', {
        headers: { 'Authorization': `Bearer ${apiKey}` },
        signal: controller.signal
      });
      if (res.ok) {
        const data = await res.json();
        return (data.data || []).slice(0, 10).map((m: any) => ({
          id: m.id,
          name: m.id.split('/').pop() || m.id,
          provider: 'nvidia',
          badge: 'PAID',
          description: `Dynamic model fetched from NVIDIA: ${m.id}`
        }));
      }
    } else if (p === 'cohere') {
      const res = await fetch('https://api.cohere.com/v1/models', {
        headers: { 'Authorization': `Bearer ${apiKey}` },
        signal: controller.signal
      });
      if (res.ok) {
        const data = await res.json();
        return (data.models || [])
          .filter((m: any) => m.name.includes('command'))
          .map((m: any) => ({
            id: m.name,
            name: m.name,
            provider: 'cohere',
            badge: 'PAID',
            description: `Dynamic model fetched from Cohere: ${m.name}`
          }));
      }
    }
  } catch (err) {
    // Ignore error
  } finally {
    clearTimeout(timeoutId);
  }

  return [];
}

export const GET: APIRoute = async ({ locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;

  let freeModels = [...DEFAULT_MODELS.free];
  let paidModels = [...DEFAULT_MODELS.paid];

  if (userId) {
    try {
      const { data: apiKeys } = await supabase
        .from('api_keys')
        .select('provider, key_encrypted')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (apiKeys && apiKeys.length > 0) {
        const fetchedProviders = new Set<string>();
        const allFetched: any[] = [];

        // Fetch provider models in parallel
        const fetchPromises = apiKeys.map(async (keyEntry: any) => {
          const provider = keyEntry.provider;
          try {
            const decryptedKey = decryptAES(keyEntry.key_encrypted, encryptionKey);
            const providerModels = await fetchModelsForProvider(provider, decryptedKey);
            if (providerModels && providerModels.length > 0) {
              fetchedProviders.add(provider);
              allFetched.push(...providerModels);
            }
          } catch (e) {
            // Decryption or fetch error
          }
        });

        await Promise.all(fetchPromises);

        if (fetchedProviders.size > 0) {
          // Replace defaults for providers that were successfully fetched
          freeModels = freeModels.filter(m => !fetchedProviders.has(m.provider));
          paidModels = paidModels.filter(m => !fetchedProviders.has(m.provider));

          // Split new models into free/paid based on badge
          allFetched.forEach((m: any) => {
            if (m.badge === 'FREE') {
              freeModels.push(m);
            } else {
              paidModels.push(m);
            }
          });
        }
      }
    } catch (err) {
      // Supabase or auth failure, default models list is kept
    }
  }

  return new Response(JSON.stringify({ free: freeModels, paid: paidModels }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache'
    }
  });
};


