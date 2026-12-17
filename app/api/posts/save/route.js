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
        `SELECT id FROM posts p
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
        'DELETE FROM saved_posts WHERE user_id = $1 AND post_id = $2 RETURNING id',
        [session.user.id, postId]
      );
      if (deleted.length > 0) return { status: 200, saved: false };

      const { rows: inserted } = await client.query(
        `INSERT INTO saved_posts (user_id, post_id) VALUES ($1, $2)
         ON CONFLICT (user_id, post_id) DO NOTHING
         RETURNING id`,
        [session.user.id, postId]
      );
      return { status: 200, saved: inserted.length > 0 };
    });

    if (result.status === 404) return Response.json({ error: 'Post not found' }, { status: 404 });
    return Response.json({ success: true, saved: result.saved });
  } catch (error) {
    console.error('Post save failed:', error);
    return Response.json({ error: 'Failed to update saved post' }, { status: 500 });
  }
}
