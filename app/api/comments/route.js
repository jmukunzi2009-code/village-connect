import { query, withTransaction } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { postId, content, parentId } = await request.json();
  if (typeof postId !== 'string' || !postId || typeof content !== 'string' || !content.trim()) {
    return Response.json({ error: 'Post ID and comment are required' }, { status: 400 });
  }
  if (content.trim().length > 2000) return Response.json({ error: 'Comment is too long' }, { status: 400 });
  if (parentId && typeof parentId !== 'string') return Response.json({ error: 'Invalid parent comment' }, { status: 400 });

  try {
    const result = await withTransaction(async (client) => {
      const { rows: posts } = await client.query(
        `SELECT p.author_id FROM posts p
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

      if (parentId) {
        const { rows: parents } = await client.query(
          `SELECT id FROM comments
           WHERE id = $1 AND post_id = $2 AND status = 'active'`,
          [parentId, postId]
        );
        if (parents.length === 0) return { status: 400 };
      }

      const { rows } = await client.query(
        `INSERT INTO comments (user_id, post_id, parent_id, content)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [session.user.id, postId, parentId || null, content.trim()]
      );
      await client.query(
        `UPDATE posts SET comments_count = comments_count + 1 WHERE id = $1`,
        [postId]
      );

      if (posts[0].author_id !== session.user.id) {
        await client.query(
          `INSERT INTO notifications (user_id, actor_id, type, content, reference_type, reference_id)
           VALUES ($1, $2, 'comment', $3, 'post', $4)`,
          [posts[0].author_id, session.user.id, `${session.user.name} commented on your post`, postId]
        );
      }

      return { status: 200, comment: rows[0] };
    });

    if (result.status === 404) return Response.json({ error: 'Post not found' }, { status: 404 });
    if (result.status === 400) return Response.json({ error: 'Parent comment not found' }, { status: 400 });
    return Response.json({ success: true, data: result.comment });
  } catch (error) {
    return Response.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function GET(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const postId = searchParams.get('postId');
  if (!postId) return Response.json({ error: 'Post ID required' }, { status: 400 });

  const { rows } = await query(`
    SELECT c.*, u.name as user_name, u.image as user_image, u.username
    FROM comments c JOIN users u ON c.user_id = u.id
    WHERE c.post_id = $1 AND c.status = 'active'
      AND EXISTS (
        SELECT 1 FROM posts p WHERE p.id = c.post_id AND p.status = 'active'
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
      )
    ORDER BY c.created_at ASC
  `, [postId, session.user.id, isAdmin(session)]);

  return Response.json({ success: true, data: rows });
}
