import { query } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';

export async function GET(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim() || '';
  const type = searchParams.get('type') || 'all';
  if (!['all', 'users', 'posts'].includes(type)) {
    return Response.json({ error: 'Search filter is invalid' }, { status: 400 });
  }
  if (q.length > 100) return Response.json({ error: 'Search must be 100 characters or fewer' }, { status: 400 });

  if (q.length < 2) return Response.json({ success: true, data: { users: [], posts: [] } });

  const searchTerm = `%${q}%`;
  let users = [], posts = [];

  if (type === 'all' || type === 'users') {
    const { rows } = await query(`
      SELECT id, name, username, image, account_type, position FROM users
      WHERE status = 'active' AND (name ILIKE $1 OR username ILIKE $1 OR email ILIKE $1)
      ORDER BY name ASC
      LIMIT 25
    `, [searchTerm]);
    users = rows;
  }

  if (type === 'all' || type === 'posts') {
    const { rows } = await query(`
      SELECT p.id, p.content, p.created_at, u.name as author_name, u.image as author_image
      FROM posts p JOIN users u ON p.author_id = u.id
      WHERE p.status = 'active' AND u.status = 'active' AND p.content ILIKE $1
        AND (
          p.author_id = $2
          OR p.visibility = 'public'
            OR $3::boolean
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
      ORDER BY p.created_at DESC LIMIT 10
    `, [searchTerm, session.user.id, isAdmin(session)]);
    posts = rows;
  }

  return Response.json({ success: true, data: { users, posts } });
}
