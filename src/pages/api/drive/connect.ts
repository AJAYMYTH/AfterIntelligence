import type { APIRoute } from 'astro';
import { google } from 'googleapis';

const clientId = import.meta.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
const clientSecret = import.meta.env.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
const redirectUri = import.meta.env.GOOGLE_REDIRECT_URI || process.env.GOOGLE_REDIRECT_URI;

export const GET: APIRoute = async (context) => {
  const auth = context.locals.auth();
  const userId = auth.userId;
  
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const oauth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret,
    redirectUri
  );

  // Scopes required: drive.file (only access files created by app) and userinfo.email
  const scopes = [
    'https://www.googleapis.com/auth/drive.file',
    'https://www.googleapis.com/auth/userinfo.email'
  ];

  // Pass userId in the state parameter to correlate the callback with the correct user
  const state = Buffer.from(JSON.stringify({ userId })).toString('base64');

  const authorizationUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    state,
    prompt: 'consent', // Ensures refresh token is always returned
  });

  return context.redirect(authorizationUrl);
};
