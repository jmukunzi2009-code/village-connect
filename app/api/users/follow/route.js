import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { userId } = await request.json();
  if (!userId || userId === session.user.id) return Response.json({ error: 'Invalid' }, { status: 400 });

  try {
    const { rows } = await query(
      `SELECT id FROM follows WHERE follower_id = $1 AND following_id = $2`, [session.user.id, userId]
    );
    if (rows.length > 0) {
      await query(`DELETE FROM follows WHERE follower_id = $1 AND following_id = $2`, [session.user.id, userId]);
      return Response.json({ success: true, following: false });
    } else {
      await query(`INSERT INTO follows (follower_id, following_id) VALUES ($1, $2)`, [session.user.id, userId]);
      await query(
        `INSERT INTO notifications (user_id, actor_id, type, content, reference_type, reference_id)
         VALUES ($1, $2, 'follow', $3, 'user', $2)`,
        [userId, session.user.id, `${session.user.name} started following you`]
      );
      return Response.json({ success: true, following: true });
    }
  } catch (error) {
    return Response.json({ error: 'Failed' }, { status: 500 });
  }
}
