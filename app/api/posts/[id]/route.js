import { withTransaction } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';

async function findManageablePost(client, postId, userId, admin) {
  const { rows } = await client.query(`
    SELECT p.id,
           (
             p.author_id = $2
             OR $3::boolean
             OR d.head_id = $2
             OR EXISTS (
               SELECT 1 FROM department_memberships dm
               WHERE dm.department_id = p.department_id
                 AND dm.user_id = $2
                 AND dm.role IN ('head', 'contributor')
             )
           ) AS can_manage
    FROM posts p
    LEFT JOIN departments d ON d.id = p.department_id
    WHERE p.id = $1 AND p.status = 'active'
    FOR UPDATE OF p
  `, [postId, userId, admin]);
  return rows[0] || null;
}

export async function PATCH(request, { params }) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.content !== 'string') {
    return Response.json({ error: 'Post content must be text' }, { status: 400 });
  }
  const content = body.content.trim();
  if (content.length > 5000) return Response.json({ error: 'Post content must be 5,000 characters or fewer' }, { status: 400 });

  const { id } = await params;
  try {
    const result = await withTransaction(async (client) => {
      const post = await findManageablePost(client, id, session.user.id, isAdmin(session));
      if (!post) return { status: 404 };
      if (!post.can_manage) return { status: 403 };

      const { rows } = await client.query(
        `UPDATE posts SET content = $1, updated_at = NOW()
         WHERE id = $2 AND status = 'active'
         RETURNING id, content, updated_at`,
        [content || null, id]
      );
      return { status: 200, post: rows[0] };
    });

    if (result.status === 404) return Response.json({ error: 'Post not found' }, { status: 404 });
    if (result.status === 403) return Response.json({ error: 'You do not have permission to edit this post' }, { status: 403 });
    return Response.json({ success: true, data: result.post });
  } catch (error) {
    console.error('Post update failed:', error);
    return Response.json({ error: 'Could not update this post' }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  try {
    const result = await withTransaction(async (client) => {
      const post = await findManageablePost(client, id, session.user.id, isAdmin(session));
      if (!post) return { status: 404 };
      if (!post.can_manage) return { status: 403 };

      await client.query(
        `UPDATE posts SET status = 'removed', updated_at = NOW()
         WHERE id = $1 AND status = 'active'`,
        [id]
      );
      return { status: 200 };
    });

    if (result.status === 404) return Response.json({ error: 'Post not found' }, { status: 404 });
    if (result.status === 403) return Response.json({ error: 'You do not have permission to delete this post' }, { status: 403 });
    return Response.json({ success: true });
  } catch (error) {
    console.error('Post deletion failed:', error);
    return Response.json({ error: 'Could not delete this post' }, { status: 500 });
  }
}
