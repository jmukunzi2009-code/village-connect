import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { rows } = await query(`
    SELECT a.*, u.name as author_name FROM announcements a
    JOIN users u ON a.author_id = u.id
    WHERE a.status = 'published'
      AND (a.expires_at IS NULL OR a.expires_at > NOW())
      AND (
        a.audience = 'all'
        OR (a.audience = 'students' AND $1 = 'STUDENT')
        OR (a.audience = 'staff' AND $1 = 'STAFF')
        OR (
          a.audience = 'department'
          AND EXISTS (
            SELECT 1 FROM department_memberships dm
            WHERE dm.user_id = $2 AND dm.department_id = a.department_id
          )
        )
      )
    ORDER BY a.is_pinned DESC, a.published_at DESC LIMIT 20
  `, [session.user.accountType, session.user.id]);

  return Response.json({ success: true, data: rows });
}
