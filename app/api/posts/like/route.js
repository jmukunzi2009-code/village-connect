import { withTransaction } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { postId } = await request.json();
  if (typeof postId !== 'string' || !postId) return Response.json({ error: 'Post ID required' }, { status: 400 });

  try {
    const result = await withTransaction(async (client) => {
      const { rows: posts } = await client.query(
        `SELECT author_id FROM posts p
         WHERE p.id = $1 AND p.status = 'active'
           AND (
             p.author_id = $2 OR p.visibility = 'public' OR $3::boolean
             OR (p.visibility = 'selected' AND EXISTS (
               SELECT 1 FROM post_audience pa WHERE pa.post_id = p.id AND pa.user_id = $2
             ))
             OR (p.visibility = 'department' AND (
               EXISTS (
                 SELECT 1 FROM department_memberships dm
                 WHERE dm.user_id = $2 AND dm.department_id = p.department_id
               )
               OR EXISTS (
                 SELECT 1 FROM departments public_department
                 WHERE public_department.id = p.department_id
                   AND public_department.visibility = 'public'
               )
             ))
           )
         FOR UPDATE`,
        [postId, session.user.id, isAdmin(session)]
      );
      if (posts.length === 0) return { status: 404 };

      const { rows: deleted } = await client.query(
        `DELETE FROM likes
         WHERE user_id = $1 AND likeable_type = 'post' AND likeable_id = $2
         RETURNING id`,
        [session.user.id, postId]
      );

      let liked = false;
      if (deleted.length > 0) {
        await client.query(
          `UPDATE posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = $1`,
          [postId]
        );
      } else {
        const { rows: inserted } = await client.query(
          `INSERT INTO likes (user_id, likeable_type, likeable_id)
           VALUES ($1, 'post', $2)
           ON CONFLICT (user_id, likeable_type, likeable_id) DO NOTHING
           RETURNING id`,
          [session.user.id, postId]
        );
        liked = inserted.length > 0;
        if (liked) {
          await client.query(
            `UPDATE posts SET likes_count = likes_count + 1 WHERE id = $1`,
            [postId]
          );
          if (posts[0].author_id !== session.user.id) {
            await client.query(
              `INSERT INTO notifications (user_id, actor_id, type, content, reference_type, reference_id)
               VALUES ($1, $2, 'like', $3, 'post', $4)`,
              [posts[0].author_id, session.user.id, `${session.user.name} liked your post`, postId]
            );
          }
        }
      }

      const { rows: updatedPost } = await client.query(
        'SELECT likes_count FROM posts WHERE id = $1',
        [postId]
      );
      return { status: 200, liked, likesCount: updatedPost[0].likes_count };
    });

    if (result.status === 404) return Response.json({ error: 'Post not found' }, { status: 404 });
    return Response.json({ success: true, liked: result.liked, likesCount: result.likesCount });
  } catch (error) {
    console.error('Post like failed:', error);
    return Response.json({ error: 'Failed to update like' }, { status: 500 });
  }
}
