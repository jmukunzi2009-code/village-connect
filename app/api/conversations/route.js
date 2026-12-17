import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { rows } = await query(`
    SELECT c.*, cm.last_read_at,
      (SELECT COALESCE(content, CASE message_type
        WHEN 'image' THEN 'Photo'
        WHEN 'video' THEN 'Video'
        WHEN 'document' THEN 'Attachment'
        ELSE 'Message'
      END) FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message,
      (SELECT sender_id FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_sender_id,
      (SELECT name FROM users WHERE id = (SELECT sender_id FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1)) as last_sender_name,
      (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.created_at > COALESCE(cm.last_read_at, '1970-01-01') AND m.sender_id != $1) as unread_count,
      CASE WHEN c.type = 'direct' THEN
        (SELECT json_build_object('id', u.id, 'name', u.name, 'image', u.image, 'username', u.username)
         FROM conversation_members cm2 JOIN users u ON cm2.user_id = u.id
         WHERE cm2.conversation_id = c.id AND cm2.user_id != $1 LIMIT 1)
      END as other_user
    FROM conversations c
    JOIN conversation_members cm ON c.id = cm.conversation_id AND cm.user_id = $1
    ORDER BY COALESCE(c.last_message_at, c.created_at) DESC
  `, [session.user.id]);

  return Response.json({ success: true, data: rows });
}

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Conversation details are required' }, { status: 400 });
  }
  const { userId, type = 'direct', name } = body;
  if (!['direct', 'group'].includes(type)) {
    return Response.json({ error: 'Conversation type is invalid' }, { status: 400 });
  }
  if (type === 'direct' && (typeof userId !== 'string' || !userId || userId === session.user.id)) {
    return Response.json({ error: 'Choose another community member' }, { status: 400 });
  }
  if (type === 'group' && (typeof name !== 'string' || !name.trim() || name.trim().length > 100)) {
    return Response.json({ error: 'A group name of 1–100 characters is required' }, { status: 400 });
  }

  if (userId) {
    const { rows: users } = await query(
      `SELECT u.id
       FROM users u
       JOIN authorized_emails ae ON LOWER(ae.email) = LOWER(u.email)
       WHERE u.id = $1 AND u.status = 'active'
         AND ae.status IN ('active', 'used')`,
      [userId]
    );
    if (!users.length) return Response.json({ error: 'Community member not found' }, { status: 404 });
  }

  if (type === 'direct' && userId) {
    const { rows: existing } = await query(`
      SELECT c.id FROM conversations c
      JOIN conversation_members cm1 ON c.id = cm1.conversation_id AND cm1.user_id = $1
      JOIN conversation_members cm2 ON c.id = cm2.conversation_id AND cm2.user_id = $2
      WHERE c.type = 'direct'
    `, [session.user.id, userId]);

    if (existing.length > 0) return Response.json({ success: true, data: { id: existing[0].id } });
  }

  const { rows } = await query(
    `INSERT INTO conversations (type, name, created_by) VALUES ($1, $2, $3) RETURNING id`,
    [type, type === 'group' ? name.trim() : null, session.user.id]
  );
  const convId = rows[0].id;

  await query(`INSERT INTO conversation_members (conversation_id, user_id, role) VALUES ($1, $2, 'admin')`, [convId, session.user.id]);
  if (userId) {
    await query(`INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2)`, [convId, userId]);
  }

  return Response.json({ success: true, data: { id: convId } });
}
