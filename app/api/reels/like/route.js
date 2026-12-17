import { withTransaction } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { reelId } = await request.json();
  if (typeof reelId !== 'string' || !reelId) return Response.json({ error: 'Reel ID required' }, { status: 400 });

  try {
    const result = await withTransaction(async (client) => {
      const { rows: reels } = await client.query(
        `SELECT user_id FROM reels WHERE id = $1 AND status = 'active' FOR UPDATE`,
        [reelId]
      );
      if (reels.length === 0) return { status: 404 };

      const { rows: deleted } = await client.query(
        `DELETE FROM likes
         WHERE user_id = $1 AND likeable_type = 'reel' AND likeable_id = $2
         RETURNING id`,
        [session.user.id, reelId]
      );

      let liked = false;
      if (deleted.length > 0) {
        await client.query(
          `UPDATE reels SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = $1`,
          [reelId]
        );
      } else {
        const { rows: inserted } = await client.query(
          `INSERT INTO likes (user_id, likeable_type, likeable_id)
           VALUES ($1, 'reel', $2)
           ON CONFLICT (user_id, likeable_type, likeable_id) DO NOTHING
           RETURNING id`,
          [session.user.id, reelId]
        );
        liked = inserted.length > 0;
        if (liked) {
          await client.query(
            `UPDATE reels SET likes_count = likes_count + 1 WHERE id = $1`,
            [reelId]
          );
          if (reels[0].user_id !== session.user.id) {
            await client.query(
              `INSERT INTO notifications (user_id, actor_id, type, content, reference_type, reference_id)
               VALUES ($1, $2, 'like', $3, 'reel', $4)`,
              [reels[0].user_id, session.user.id, `${session.user.name} liked your reel`, reelId]
            );
          }
        }
      }

      const { rows: updated } = await client.query('SELECT likes_count FROM reels WHERE id = $1', [reelId]);
      return { status: 200, liked, likesCount: updated[0].likes_count };
    });

    if (result.status === 404) return Response.json({ error: 'Reel not found' }, { status: 404 });
    return Response.json({ success: true, liked: result.liked, likesCount: result.likesCount });
  } catch (error) {
    console.error('Reel like failed:', error);
    return Response.json({ error: 'Failed to update like' }, { status: 500 });
  }
}
