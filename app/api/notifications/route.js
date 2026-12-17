import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

export async function GET(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { rows } = await query(`
    SELECT n.*, u.name as actor_name, u.image as actor_image
    FROM notifications n
    LEFT JOIN users u ON n.actor_id = u.id
    WHERE n.user_id = $1
    ORDER BY n.created_at DESC LIMIT 50
  `, [session.user.id]);

  const { rows: unread } = await query(
    `SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND read = false`,
    [session.user.id]
  );

  return Response.json({ success: true, data: rows, unreadCount: parseInt(unread[0].count) });
}

export async function PATCH(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { notificationId, markAll } = await request.json();

  if (markAll) {
    await query(`UPDATE notifications SET read = true WHERE user_id = $1`, [session.user.id]);
  } else if (notificationId) {
    await query(`UPDATE notifications SET read = true WHERE id = $1 AND user_id = $2`, [notificationId, session.user.id]);
  }

  return Response.json({ success: true });
}
