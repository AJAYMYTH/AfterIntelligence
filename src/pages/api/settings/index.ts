import type { APIRoute } from 'astro';
import { supabase } from '../../../lib/supabase';
import { deleteUser, updateUser } from '../../../lib/clerk';
import { deleteAllChats } from '../../../lib/drive';

export const GET: APIRoute = async ({ locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  // Fetch user profile
  const { data: user, error: userError } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  // Fetch settings
  const { data: settings, error: settingsError } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  const defaultUser = {
    id: userId,
    email: '',
    display_name: 'Explorer',
    drive_connected: false,
    drive_email: null,
    monthly_cap_usd: 10.00
  };

  const defaultSettings = {
    theme: 'space',
    font_size: 'medium',
    billing_alert_pct: 80
  };

  return new Response(
    JSON.stringify({
      user: user || defaultUser,
      settings: settings || defaultSettings
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};

export const POST: APIRoute = async ({ request, locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    const body = await request.json();
    const { displayName, monthlyCap, billingAlertPct, disconnectDrive } = body;

    // Handle Google Drive disconnection trigger
    if (disconnectDrive) {
      const { error } = await supabase
        .from('users')
        .update({
          drive_connected: false,
          drive_refresh_token: null,
          drive_email: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
      }

      return new Response(JSON.stringify({ success: true, message: 'Drive disconnected' }), { status: 200 });
    }

    // Otherwise handle normal settings update
    // Update user display name and cap
    const { error: userError } = await supabase
      .from('users')
      .update({
        display_name: displayName,
        monthly_cap_usd: monthlyCap,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId);

    // Update settings table
    const { error: settingsError } = await supabase
      .from('user_settings')
      .update({
        monthly_cap_usd: monthlyCap,
        billing_alert_pct: billingAlertPct
      })
      .eq('user_id', userId);

    if (userError || settingsError) {
      return new Response(
        JSON.stringify({ error: userError?.message || settingsError?.message }),
        { status: 500 }
      );
    }

    // Sync display name with Clerk as well for profile consistency
    if (displayName) {
      const parts = displayName.trim().split(/\s+/);
      const firstName = parts[0] || '';
      const lastName = parts.slice(1).join(' ') || '';
      await updateUser(userId, { firstName, lastName });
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
    const action = url.searchParams.get('action');

    if (action === 'delete_files') {
      // Delete all AfterIntelligence files from Google Drive
      await deleteAllChats(userId);
      
      // Also reset connection status in DB so they connect clean next time
      await supabase
        .from('users')
        .update({
          drive_connected: false,
          drive_refresh_token: null,
          drive_email: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);

      return new Response(JSON.stringify({ success: true, message: 'All chats deleted from Google Drive' }), { status: 200 });
    } 
    
    if (action === 'delete_account') {
      // 1. Delete all Google Drive files
      try {
        await deleteAllChats(userId);
      } catch (err) {
        // Non-blocking fallback if Drive fails or wasn't connected
      }

      // 2. Delete Supabase user entry (cascades API keys, settings, and logs)
      const { error: dbError } = await supabase
        .from('users')
        .delete()
        .eq('id', userId);

      if (dbError) {
        return new Response(JSON.stringify({ error: dbError.message }), { status: 500 });
      }

      // 3. Delete Clerk user account
      await deleteUser(userId);

      return new Response(JSON.stringify({ success: true, message: 'Account permanently terminated' }), { status: 200 });
    }

    return new Response(JSON.stringify({ error: 'Invalid settings deletion action' }), { status: 400 });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
