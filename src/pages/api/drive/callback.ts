import type { APIRoute } from 'astro';
import { google } from 'googleapis';
import { supabase } from '../../../lib/supabase';
import { encryptAES } from '../../../lib/encryption';
import { createFolder } from '../../../lib/drive';

const clientId = import.meta.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
const clientSecret = import.meta.env.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
const redirectUri = import.meta.env.GOOGLE_REDIRECT_URI || process.env.GOOGLE_REDIRECT_URI;
const encryptionKey = import.meta.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY;

export const GET: APIRoute = async (context) => {
  const url = new URL(context.request.url);
  const code = url.searchParams.get('code');
  const stateBase64 = url.searchParams.get('state');

  if (!code || !stateBase64) {
    return new Response('Missing authorization code or state parameter.', { status: 400 });
  }

  try {
    // Decode state to get userId
    const stateData = JSON.parse(Buffer.from(stateBase64, 'base64').toString('utf8'));
    const userId = stateData.userId;

    if (!userId) {
      return new Response('Invalid state parameter: missing user ID.', { status: 400 });
    }

    const oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      redirectUri
    );

    // Exchange authorization code for access and refresh tokens
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Get connected Google email
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();
    const driveEmail = userInfo.data.email || '';

    const refreshToken = tokens.refresh_token;
    if (!refreshToken) {
      // Check if user already has a refresh token in the db (in case Google did not reissue it)
      const { data: existingUser } = await supabase
        .from('users')
        .select('drive_refresh_token')
        .eq('id', userId)
        .maybeSingle();

      if (!existingUser?.drive_refresh_token) {
        return new Response(
          'Google did not return a refresh token. Please go to your Google Account settings, remove access to AfterIntelligence, and try again.',
          { status: 400 }
        );
      }
      
      // Update drive connection status using existing refresh token
      await supabase
        .from('users')
        .update({
          drive_email: driveEmail,
          drive_connected: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);
    } else {
      // Encrypt the brand new refresh token
      const encryptedToken = encryptAES(refreshToken, encryptionKey);

      // Save to Supabase
      const { error: dbError } = await supabase
        .from('users')
        .update({
          drive_refresh_token: encryptedToken,
          drive_email: driveEmail,
          drive_connected: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);

      if (dbError) {
        return new Response(`Database Error: ${dbError.message}`, { status: 500 });
      }
    }

    // Pre-create Google Drive folder structure "AfterIntelligence/chats/"
    await createFolder(userId);

    // Redirect to settings page with connected status
    return context.redirect('/dashboard/settings?drive=connected');
  } catch (err: any) {
    return new Response(`OAuth Callback Error: ${err.message}`, { status: 500 });
  }
};
