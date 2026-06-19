import type { APIRoute } from 'astro';
import { supabase } from '../../../lib/supabase';
import { decryptAES } from '../../../lib/encryption';
import { dispatchStream } from '../../../lib/providers';
import { calculateCost } from '../../../lib/pricing';

const encryptionKey = import.meta.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY;

export const POST: APIRoute = async ({ request, locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;

  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    const body = await request.json();
    const { messages, model, provider, chatId } = body;

    if (!messages || !model || !provider) {
      return new Response(JSON.stringify({ error: 'Missing required parameters: messages, model, provider' }), { status: 400 });
    }

    // 1. Fetch user cap information to enforce billing limits
    const { data: userProfile } = await supabase
      .from('users')
      .select('monthly_cap_usd')
      .eq('id', userId)
      .maybeSingle();

    const monthlyCap = userProfile?.monthly_cap_usd || 10.00;

    // Check spending this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const { data: logs } = await supabase
      .from('usage_logs')
      .select('cost_usd')
      .eq('user_id', userId)
      .gte('created_at', startOfMonth.toISOString());

    const currentUsage = logs?.reduce((acc, log) => acc + Number(log.cost_usd || 0), 0) || 0;

    if (currentUsage >= monthlyCap) {
      return new Response(
        JSON.stringify({ error: `Monthly spending cap of $${monthlyCap.toFixed(2)} reached. Please increase your cap in settings.` }),
        { status: 403 }
      );
    }

    // 2. Fetch the active key for this provider
    const { data: apiKeyData, error: keyError } = await supabase
      .from('api_keys')
      .select('key_encrypted, is_active')
      .eq('user_id', userId)
      .eq('provider', provider)
      .eq('is_active', true)
      .maybeSingle();

    if (keyError || !apiKeyData) {
      return new Response(
        JSON.stringify({ error: `No active API key found for provider "${provider}". Please add one in Keys.` }),
        { status: 400 }
      );
    }

    const decryptedKey = decryptAES(apiKeyData.key_encrypted, encryptionKey);

    // 3. Estimate prompt tokens (heuristic: ~4 characters per token)
    const promptText = messages.map((m: any) => m.content).join('\n');
    const promptTokens = Math.max(1, Math.round(promptText.length / 4));

    // 4. Set up ReadableStream for streaming response
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let completionText = '';

        try {
          const tokenStream = dispatchStream(provider, model, decryptedKey, messages);

          for await (const token of tokenStream) {
            completionText += token;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token })}\n\n`));
          }

          // Yield final statistics
          const completionTokens = Math.max(1, Math.round(completionText.length / 4));
          const costUsd = calculateCost(model, promptTokens, completionTokens);

          // Insert usage log
          const { error: insertError } = await supabase
            .from('usage_logs')
            .insert({
              user_id: userId,
              provider,
              model,
              prompt_tokens: promptTokens,
              completion_tokens: completionTokens,
              cost_usd: costUsd
            });

          if (insertError) {
            // Non-blocking log insert fail
          }

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                done: true,
                usage: {
                  prompt_tokens: promptTokens,
                  completion_tokens: completionTokens,
                  cost_usd: costUsd
                }
              })}\n\n`
            )
          );
        } catch (err: any) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: err.message || 'Error streaming from provider.' })}\n\n`)
          );
        } finally {
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
