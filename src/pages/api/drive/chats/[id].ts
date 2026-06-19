import type { APIRoute } from 'astro';
import { google } from 'googleapis';
import { getUserAuthClient, getChatsFolder, getChat, saveChat, isDriveConnected, getLocalChat, saveLocalChat } from '../../../../lib/drive';

export const GET: APIRoute = async ({ params, locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;
  const { id } = params;

  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  if (!id) {
    return new Response(JSON.stringify({ error: 'Missing chat ID' }), { status: 400 });
  }

  try {
    if (!(await isDriveConnected(userId))) {
      const chatContent = await getLocalChat(id);
      if (!chatContent) {
        return new Response(JSON.stringify({ error: 'Chat not found' }), { status: 404 });
      }
      return new Response(JSON.stringify(chatContent), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const authClient = await getUserAuthClient(userId);
    const drive = google.drive({ version: 'v3', auth: authClient });
    const folderId = await getChatsFolder(drive);

    // Find the file by filename: {id}.json
    const listResponse = await drive.files.list({
      q: `'${folderId}' in parents and name = '${id}.json' and trashed = false`,
      spaces: 'drive',
      fields: 'files(id)',
    });

    const file = listResponse.data.files?.[0];
    if (!file || !file.id) {
      return new Response(JSON.stringify({ error: 'Chat not found' }), { status: 404 });
    }

    const chatContent = await getChat(userId, file.id);
    return new Response(JSON.stringify(chatContent), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

export const PUT: APIRoute = async ({ params, request, locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;
  const { id } = params;

  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  if (!id) {
    return new Response(JSON.stringify({ error: 'Missing chat ID' }), { status: 400 });
  }

  try {
    const body = await request.json();

    if (!(await isDriveConnected(userId))) {
      await saveLocalChat(id, body);
      return new Response(JSON.stringify({ success: true, fileId: id }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const authClient = await getUserAuthClient(userId);
    const drive = google.drive({ version: 'v3', auth: authClient });
    const folderId = await getChatsFolder(drive);

    // Find the file by filename: {id}.json
    const listResponse = await drive.files.list({
      q: `'${folderId}' in parents and name = '${id}.json' and trashed = false`,
      spaces: 'drive',
      fields: 'files(id)',
    });

    const file = listResponse.data.files?.[0];
    let fileId = file?.id;

    if (!fileId) {
      // If it doesn't exist, create it
      const fileMetadata = {
        name: `${id}.json`,
        parents: [folderId],
        mimeType: 'application/json',
      };

      const createResponse = await drive.files.create({
        requestBody: fileMetadata,
        media: {
          mimeType: 'application/json',
          body: JSON.stringify(body, null, 2),
        },
        fields: 'id',
      });
      fileId = createResponse.data.id!;
    } else {
      // If it exists, update it
      await saveChat(userId, fileId, body);
    }

    return new Response(JSON.stringify({ success: true, fileId }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

