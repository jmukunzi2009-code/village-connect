import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

export async function GET(request, { params }) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const { rows } = await query(`
    SELECT u.id, u.name, u.username, u.image, u.bio, u.account_type, u.position,
           u.class_or_grade, u.created_at,
           (SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
           (SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count,
           (SELECT COUNT(*) FROM posts WHERE author_id = u.id AND status = 'active') as posts_count,
           EXISTS(SELECT 1 FROM follows WHERE follower_id = $2 AND following_id = u.id) as is_following
    FROM users u WHERE u.id = $1 AND u.status = 'active'
  `, [id, session.user.id]);

  if (rows.length === 0) return Response.json({ error: 'User not found' }, { status: 404 });

  const { rows: departments } = await query(`
    SELECT d.name, d.slug, dm.role FROM department_memberships dm
    JOIN departments d ON dm.department_id = d.id WHERE dm.user_id = $1
  `, [id]);

  return Response.json({ success: true, data: { ...rows[0], departments } });
}

export async function PATCH(request, { params }) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  if (id !== session.user.id) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const body = await request.json();
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Profile details are required' }, { status: 400 });
  }

  const updates = [];
  const values = [];
  let idx = 1;

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 120) {
      return Response.json({ error: 'Name must be between 1 and 120 characters' }, { status: 400 });
    }
    updates.push(`name = $${idx++}`);
    values.push(body.name.trim());
  }

  if (body.username !== undefined) {
    if (typeof body.username !== 'string' || (body.username.trim() && !/^[a-zA-Z0-9._]{3,30}$/.test(body.username.trim()))) {
      return Response.json({ error: 'Username must be 3–30 characters and use letters, numbers, dots, or underscores' }, { status: 400 });
    }
    const username = body.username.trim() || null;
    if (username) {
      const { rows: existing } = await query(
        `SELECT id FROM users WHERE LOWER(username) = LOWER($1) AND id != $2`,
        [username, id]
      );
      if (existing.length) return Response.json({ error: 'That username is already in use' }, { status: 409 });
    }
    updates.push(`username = $${idx++}`);
    values.push(username);
  }

  if (body.bio !== undefined) {
    if (body.bio !== null && typeof body.bio !== 'string') {
      return Response.json({ error: 'Bio must be text' }, { status: 400 });
    }
    const bio = typeof body.bio === 'string' ? body.bio.trim() : null;
    if (bio && bio.length > 500) return Response.json({ error: 'Bio must be 500 characters or fewer' }, { status: 400 });
    updates.push(`bio = $${idx++}`);
    values.push(bio || null);
  }

  if (updates.length === 0) return Response.json({ error: 'No fields to update' }, { status: 400 });

  values.push(id);
  await query(`UPDATE users SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${idx}`, values);

  return Response.json({ success: true });
}
