import type { APIRoute } from 'astro';
import { supabase } from '../../../lib/supabase';
import { encryptAES } from '../../../lib/encryption';
import { getUser } from '../../../lib/clerk';

const encryptionKey = import.meta.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY;

// Helper to guarantee user entry exists in Supabase
async function ensureDbUser(userId: string) {
  const { data, error } = await supabase
    .from('users')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) {
    try {
      const clerkUser = await getUser(userId);
      const email = clerkUser.emailAddresses[0]?.emailAddress || '';
      const displayName = clerkUser.firstName 
        ? `${clerkUser.firstName} ${clerkUser.lastName || ''}`.trim()
        : '';
        
      // Create user row
      await supabase.from('users').insert({
        id: userId,
        email,
        display_name: displayName,
        drive_connected: false,
        monthly_cap_usd: 10.00
      });

      // Create settings row
      await supabase.from('user_settings').insert({
        user_id: userId,
        theme: 'space',
        font_size: 'medium',
        monthly_cap_usd: 10.00,
        billing_alert_pct: 80
      });
    } catch (err) {
      // Log or handle error if Clerk fetching fails
    }
  }
}

export const GET: APIRoute = async ({ locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  await ensureDbUser(userId);

  const { data: keys, error } = await supabase
    .from('api_keys')
    .select('id, provider, key_hint, is_active, created_at')
    .eq('user_id', userId);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  return new Response(JSON.stringify(keys), { status: 200 });
};

export const POST: APIRoute = async ({ request, locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  await ensureDbUser(userId);

  try {
    const body = await request.json();
    const { provider, key, is_active } = body;

    if (!provider || !key) {
      return new Response(JSON.stringify({ error: 'Missing provider or key' }), { status: 400 });
    }

    const key_hint = `sk-••••${key.slice(-6)}`;
    const key_encrypted = encryptAES(key, encryptionKey);

    // Upsert key for this provider (each user can have one active/inactive key per provider)
    const { data: existing } = await supabase
      .from('api_keys')
      .select('id')
      .eq('user_id', userId)
      .eq('provider', provider)
      .maybeSingle();

    let result;
    if (existing) {
      result = await supabase
        .from('api_keys')
        .update({
          key_encrypted,
          key_hint,
          is_active: is_active ?? true
        })
        .eq('id', existing.id);
    } else {
      result = await supabase
        .from('api_keys')
        .insert({
          user_id: userId,
          provider,
          key_encrypted,
          key_hint,
          is_active: is_active ?? true
        });
    }

    if (result.error) {
      return new Response(JSON.stringify({ error: result.error.message }), { status: 500 });
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 400 });
  }
};

export const DELETE: APIRoute = async ({ request, locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    const url = new URL(request.url);
    let id = url.searchParams.get('id');

    if (!id) {
      const body = await request.json().catch(() => ({}));
      id = body.id;
    }

    if (!id) {
      return new Response(JSON.stringify({ error: 'Missing key ID' }), { status: 400 });
    }

    const { error } = await supabase
      .from('api_keys')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 400 });
  }
};

// Add patch/put support for toggling active/inactive status
export const PATCH: APIRoute = async ({ request, locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    const { id, is_active } = await request.json();
    if (!id || is_active === undefined) {
      return new Response(JSON.stringify({ error: 'Missing id or is_active' }), { status: 400 });
    }

    const { error } = await supabase
      .from('api_keys')
      .update({ is_active })
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 400 });
  }
};
