import { google } from 'googleapis';
import type { OAuth2Client } from 'google-auth-library';
import { supabase } from './supabase';
import { decryptAES } from './encryption';

const clientId = import.meta.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
const clientSecret = import.meta.env.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
const redirectUri = import.meta.env.GOOGLE_REDIRECT_URI || process.env.GOOGLE_REDIRECT_URI;
const encryptionKey = import.meta.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY;

/**
 * Returns a configured Google OAuth2 Client.
 */
export function getAuthClient(refreshToken: string): OAuth2Client {
  const oauth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret,
    redirectUri
  );
  oauth2Client.setCredentials({
    refresh_token: refreshToken,
  });
  return oauth2Client;
}

/**
 * Retrieves the user's decrypted Google refresh token from Supabase and instantiates a Google OAuth client.
 */
export async function getUserAuthClient(userId: string): Promise<OAuth2Client> {
  const { data: user, error } = await supabase
    .from('users')
    .select('drive_refresh_token')
    .eq('id', userId)
    .single();

  if (error || !user || !user.drive_refresh_token) {
    throw new Error('Google Drive integration not connected or user profile missing.');
  }

  const decryptedToken = decryptAES(user.drive_refresh_token, encryptionKey);
  return getAuthClient(decryptedToken);
}

/**
 * Helper to get a folder ID by name, creating it if it doesn't exist.
 */
async function getOrCreateFolder(drive: any, folderName: string, parentId?: string): Promise<string> {
  let query = `mimeType = 'application/vnd.google-apps.folder' and name = '${folderName}' and trashed = false`;
  if (parentId) {
    query += ` and '${parentId}' in parents`;
  }

  const listResponse = await drive.files.list({
    q: query,
    spaces: 'drive',
    fields: 'files(id, name)',
  });

  if (listResponse.data.files && listResponse.data.files.length > 0) {
    return listResponse.data.files[0].id!;
  }

  const fileMetadata: any = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) {
    fileMetadata.parents = [parentId];
  }

  const folderResponse = await drive.files.create({
    requestBody: fileMetadata,
    fields: 'id',
  });

  if (!folderResponse.data.id) {
    throw new Error(`Failed to create Google Drive folder: ${folderName}`);
  }

  return folderResponse.data.id;
}

/**
 * Ensures the AfterIntelligence/chats/ folder hierarchy exists and returns the ID of the chats/ folder.
 */
export async function getChatsFolder(drive: any): Promise<string> {
  const parentFolderId = await getOrCreateFolder(drive, 'AfterIntelligence');
  const chatsFolderId = await getOrCreateFolder(drive, 'chats', parentFolderId);
  return chatsFolderId;
}

import fs from 'fs';
import path from 'path';

const MOCK_CHATS_DIR = path.join(process.cwd(), '.mock_chats');

export function ensureMockChatsDir() {
  try {
    if (!fs.existsSync(MOCK_CHATS_DIR)) {
      fs.mkdirSync(MOCK_CHATS_DIR, { recursive: true });
    }
  } catch (e) {
    // Ignore
  }
}

export async function isDriveConnected(userId: string): Promise<boolean> {
  try {
    const { data: user } = await supabase
      .from('users')
      .select('drive_connected, drive_refresh_token')
      .eq('id', userId)
      .maybeSingle();
    
    // Check if connected and client ID is set to a real value
    const isGoogleConfigured = clientId && !clientId.includes('your-google-client-id');
    return !!(user?.drive_connected && user?.drive_refresh_token && isGoogleConfigured);
  } catch (e) {
    return false;
  }
}

export async function listLocalChats(): Promise<any[]> {
  ensureMockChatsDir();
  try {
    const files = fs.readdirSync(MOCK_CHATS_DIR);
    const chats = files
      .filter(f => f.endsWith('.json'))
      .map(filename => {
        try {
          const filePath = path.join(MOCK_CHATS_DIR, filename);
          const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          const stat = fs.statSync(filePath);
          const chatId = filename.replace('.json', '');
          return {
            id: chatId,
            googleFileId: chatId,
            name: filename,
            modifiedTime: stat.mtime.toISOString(),
            description: JSON.stringify({
              title: content.title || 'Untitled Chat',
              model: content.model || 'unknown',
              provider: content.provider || 'unknown',
              preview: content.messages && content.messages.length > 0
                ? content.messages[content.messages.length - 1].content.substring(0, 100)
                : ''
            })
          };
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean);
    
    // Sort descending by modifiedTime
    return chats.sort((a: any, b: any) => new Date(b.modifiedTime).getTime() - new Date(a.modifiedTime).getTime());
  } catch (e) {
    return [];
  }
}

export async function getLocalChat(chatId: string): Promise<any | null> {
  ensureMockChatsDir();
  try {
    const filePath = path.join(MOCK_CHATS_DIR, `${chatId}.json`);
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch (e) {
    // Ignore
  }
  return null;
}

export async function saveLocalChat(chatId: string, data: any): Promise<void> {
  ensureMockChatsDir();
  try {
    const filePath = path.join(MOCK_CHATS_DIR, `${chatId}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    // Ignore
  }
}

/**
 * Lists all chat JSON files in the AfterIntelligence/chats/ folder.
 */
export async function listChats(userId: string) {
  if (!(await isDriveConnected(userId))) {
    return await listLocalChats();
  }

  const auth = await getUserAuthClient(userId);
  const drive = google.drive({ version: 'v3', auth });
  const folderId = await getChatsFolder(drive);

  const response = await drive.files.list({
    q: `'${folderId}' in parents and mimeType = 'application/json' and trashed = false`,
    spaces: 'drive',
    fields: 'files(id, name, modifiedTime, description)',
    orderBy: 'modifiedTime desc',
  });

  return response.data.files || [];
}

/**
 * Fetches and parses a single chat JSON from Google Drive.
 */
export async function getChat(userId: string, fileId: string) {
  if (!(await isDriveConnected(userId))) {
    return await getLocalChat(fileId);
  }

  const auth = await getUserAuthClient(userId);
  const drive = google.drive({ version: 'v3', auth });

  const response = await drive.files.get({
    fileId,
    alt: 'media',
  });

  return response.data;
}

/**
 * Updates a chat JSON file in Google Drive.
 */
export async function saveChat(userId: string, fileId: string, data: any) {
  if (!(await isDriveConnected(userId))) {
    await saveLocalChat(data.id || fileId, data);
    return { id: fileId };
  }

  const auth = await getUserAuthClient(userId);
  const drive = google.drive({ version: 'v3', auth });

  const response = await drive.files.update({
    fileId,
    requestBody: {
      description: JSON.stringify({
        title: data.title,
        model: data.model,
        provider: data.provider,
        preview: data.messages && data.messages.length > 0
          ? data.messages[data.messages.length - 1].content.substring(0, 100)
          : ''
      })
    },
    media: {
      mimeType: 'application/json',
      body: JSON.stringify(data, null, 2),
    },
    fields: 'id, name, modifiedTime',
  });

  return response.data;
}

/**
 * Creates a new chat JSON file in the AfterIntelligence/chats/ folder and returns the file ID.
 */
export async function createChat(userId: string, data: any): Promise<string> {
  if (!(await isDriveConnected(userId))) {
    await saveLocalChat(data.id, data);
    return data.id;
  }

  const auth = await getUserAuthClient(userId);
  const drive = google.drive({ version: 'v3', auth });
  const folderId = await getChatsFolder(drive);

  const fileMetadata = {
    name: `${data.id}.json`,
    parents: [folderId],
    mimeType: 'application/json',
    description: JSON.stringify({
      title: data.title,
      model: data.model,
      provider: data.provider,
      preview: data.messages && data.messages.length > 0
        ? data.messages[data.messages.length - 1].content.substring(0, 100)
        : ''
    })
  };

  const response = await drive.files.create({
    requestBody: fileMetadata,
    media: {
      mimeType: 'application/json',
      body: JSON.stringify(data, null, 2),
    },
    fields: 'id',
  });

  if (!response.data.id) {
    throw new Error('Failed to create chat file in Google Drive');
  }

  return response.data.id;
}

/**
 * Creates the folder structure if not exists (used for initializing connection).
 */
export async function createFolder(userId: string): Promise<string> {
  if (!(await isDriveConnected(userId))) {
    return 'local';
  }
  const auth = await getUserAuthClient(userId);
  const drive = google.drive({ version: 'v3', auth });
  return await getChatsFolder(drive);
}

/**
 * Deletes all chats and folders created by AfterIntelligence.
 */
export async function deleteAllChats(userId: string): Promise<void> {
  if (!(await isDriveConnected(userId))) {
    ensureMockChatsDir();
    try {
      const files = fs.readdirSync(MOCK_CHATS_DIR);
      files.forEach(file => {
        if (file.endsWith('.json')) {
          fs.unlinkSync(path.join(MOCK_CHATS_DIR, file));
        }
      });
    } catch (e) {
      // Ignore
    }
    return;
  }

  const auth = await getUserAuthClient(userId);
  const drive = google.drive({ version: 'v3', auth });

  // Try to find the root folder AfterIntelligence
  const rootResponse = await drive.files.list({
    q: "mimeType = 'application/vnd.google-apps.folder' and name = 'AfterIntelligence' and trashed = false",
    spaces: 'drive',
    fields: 'files(id)',
  });

  const rootFiles = rootResponse.data.files || [];
  for (const folder of rootFiles) {
    if (folder.id) {
      await drive.files.delete({ fileId: folder.id });
    }
  }
}

