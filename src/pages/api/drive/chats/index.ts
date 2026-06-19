import type { APIRoute } from 'astro';
import { listChats, createChat } from '../../../../lib/drive';

export const GET: APIRoute = async ({ locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;

  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    const files = await listChats(userId);
    // Return array of { id, name, modifiedTime }
    const formattedFiles = files.map((file: any) => {
      let meta = { title: 'Untitled Chat', model: '', provider: '', preview: '' };
      try {
        if (file.description) {
          meta = JSON.parse(file.description);
        }
      } catch (e) {
        // Fallback
      }
      
      const chatId = file.name.replace('.json', '');
      return {
        id: chatId,
        googleFileId: file.id,
        title: meta.title || 'Untitled Chat',
        model: meta.model || 'unknown',
        provider: meta.provider || 'unknown',
        preview: meta.preview || '',
        modifiedTime: file.modifiedTime
      };
    });

    return new Response(JSON.stringify(formattedFiles), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (err: any) {
    // Return empty list on failure (e.g. Google Drive not connected yet)
    return new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const POST: APIRoute = async ({ request, locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;

  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    const chatData = await request.json();
    if (!chatData.id) {
      chatData.id = crypto.randomUUID();
    }
    
    // Create new chat file on Google Drive
    const googleFileId = await createChat(userId, chatData);
    
    return new Response(JSON.stringify({ id: chatData.id, googleFileId }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
