import { query, withTransaction } from '@/lib/db/db';
import { getSession } from '@/lib/auth';
import { deleteMedia, uploadImage } from '@/lib/cloudinary';

export async function GET(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get('conversationId');
  if (!conversationId) return Response.json({ error: 'Conversation ID required' }, { status: 400 });

  const { rows: member } = await query(
    `SELECT id FROM conversation_members WHERE conversation_id = $1 AND user_id = $2`,
    [conversationId, session.user.id]
  );
  if (member.length === 0) return Response.json({ error: 'Not a member' }, { status: 403 });

  const { rows } = await query(`
    SELECT m.*, u.name as sender_name, u.image as sender_image
    FROM messages m JOIN users u ON m.sender_id = u.id
    WHERE m.conversation_id = $1 ORDER BY m.created_at ASC
  `, [conversationId]);

  await query(
    `UPDATE conversation_members SET last_read_at = NOW() WHERE conversation_id = $1 AND user_id = $2`,
    [conversationId, session.user.id]
  );

  return Response.json({ success: true, data: rows });
}

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const isMultipart = request.headers.get('content-type')?.includes('multipart/form-data');
  let conversationId;
  let content = '';
  let messageType = 'text';
  let mediaUrl = null;
  let file = null;

  try {
    if (isMultipart) {
      const formData = await request.formData();
      const rawConversationId = formData.get('conversationId');
      const rawContent = formData.get('content');
      file = formData.get('media');
      if (typeof rawConversationId !== 'string' || (rawContent !== null && typeof rawContent !== 'string')) {
        return Response.json({ error: 'Message details are invalid' }, { status: 400 });
      }
      if (file !== null && (typeof file === 'string' || typeof file?.arrayBuffer !== 'function')) {
        return Response.json({ error: 'Choose a valid image file' }, { status: 400 });
      }
      conversationId = rawConversationId;
      content = typeof rawContent === 'string' ? rawContent.trim() : '';
      if (file) messageType = 'image';
    } else {
      const body = await request.json();
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return Response.json({ error: 'Message details are required' }, { status: 400 });
      }
      ({ conversationId, content = '', messageType = 'text', mediaUrl = null } = body);
      if (typeof content !== 'string') {
        return Response.json({ error: 'Message text must be a string' }, { status: 400 });
      }
      content = content.trim();
    }
  } catch {
    return Response.json({ error: 'Message details are invalid' }, { status: 400 });
  }

  const allowedTypes = ['text', 'image', 'video', 'document'];
  if (typeof conversationId !== 'string' || !conversationId || !allowedTypes.includes(messageType)) {
    return Response.json({ error: 'Conversation and message type are required' }, { status: 400 });
  }
  if (content.length > 2000) {
    return Response.json({ error: 'Message must be 2,000 characters or fewer' }, { status: 400 });
  }
  if (file && (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type) || file.size <= 0 || file.size > 8 * 1024 * 1024)) {
    return Response.json({ error: 'Choose a JPG, PNG, GIF, or WebP image up to 8 MB' }, { status: 400 });
  }
  if (messageType !== 'text' && !file && (typeof mediaUrl !== 'string' || !mediaUrl.trim())) {
    return Response.json({ error: 'Attach media to send a non-text message' }, { status: 400 });
  }
  if (!content && !file && !mediaUrl) {
    return Response.json({ error: 'Write a message or attach a photo' }, { status: 400 });
  }

  const { rows: member } = await query(
    `SELECT id FROM conversation_members WHERE conversation_id = $1 AND user_id = $2`,
    [conversationId, session.user.id]
  );
  if (member.length === 0) return Response.json({ error: 'Not a member' }, { status: 403 });

  let uploadedMedia = null;
  if (file) {
    try {
      const bytes = await file.arrayBuffer();
      const dataUrl = `data:${file.type};base64,${Buffer.from(bytes).toString('base64')}`;
      const upload = await uploadImage(dataUrl, { folder: 'villageconnect/messages' });
      uploadedMedia = { url: upload.secure_url, publicId: upload.public_id };
      mediaUrl = upload.secure_url;
    } catch (error) {
      console.error('Message image upload failed:', error);
      return Response.json({ error: 'Could not upload this image' }, { status: 500 });
    }
  }

  try {
    const message = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO messages (conversation_id, sender_id, content, message_type, media_url, cloudinary_id)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [conversationId, session.user.id, content || null, messageType, mediaUrl || null, uploadedMedia?.publicId || null]
      );

      await client.query(`UPDATE conversations SET last_message_at = NOW() WHERE id = $1`, [conversationId]);
      await client.query(
        `UPDATE conversation_members SET last_read_at = NOW() WHERE conversation_id = $1 AND user_id = $2`,
        [conversationId, session.user.id]
      );

      const { rows: members } = await client.query(
        `SELECT user_id FROM conversation_members WHERE conversation_id = $1 AND user_id != $2`,
        [conversationId, session.user.id]
      );
      for (const recipient of members) {
        await client.query(
          `INSERT INTO notifications (user_id, actor_id, type, content, reference_type, reference_id)
           VALUES ($1, $2, 'message', $3, 'conversation', $4)`,
          [recipient.user_id, session.user.id, `${session.user.name} sent you a message`, conversationId]
        );
      }

      return rows[0];
    });

    return Response.json({ success: true, data: message });
  } catch (error) {
    if (uploadedMedia) {
      try {
        await deleteMedia(uploadedMedia.publicId);
      } catch (cleanupError) {
        console.error('Message image cleanup failed:', cleanupError);
      }
    }
    console.error('Message send failed:', error);
    return Response.json({ error: 'Could not send this message' }, { status: 500 });
  }
}
