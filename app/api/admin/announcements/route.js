import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.roles?.includes('SUPER_ADMIN') && !session?.user?.roles?.includes('PLATFORM_ADMIN')) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { title, content, departmentId, audience, isPinned } = await request.json();
  if (!title || !content) return Response.json({ error: 'Title and content required' }, { status: 400 });

  const { rows } = await query(
    `INSERT INTO announcements (title, content, author_id, department_id, audience, is_pinned, status, published_at)
     VALUES ($1, $2, $3, $4, $5, $6, 'published', NOW()) RETURNING *`,
    [title, content, session.user.id, departmentId || null, audience || 'all', isPinned || false]
  );

  return Response.json({ success: true, data: rows[0] });
}
