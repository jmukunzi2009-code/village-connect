import { query } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = isAdmin(session);
  const { rows } = await query(`
    SELECT d.*, u.name as head_name, u.image as head_image,
           (SELECT COUNT(*) FROM department_memberships WHERE department_id = d.id)::int as member_count,
           (
             $2::boolean OR d.head_id = $1 OR EXISTS (
               SELECT 1 FROM department_memberships dm
               WHERE dm.department_id = d.id AND dm.user_id = $1
                 AND dm.role IN ('head', 'contributor')
             )
           ) AS can_post
    FROM departments d LEFT JOIN users u ON d.head_id = u.id
    WHERE d.status = 'active'
      AND (
        $2::boolean
        OR d.visibility = 'public'
        OR (d.visibility = 'members_only' AND EXISTS (
          SELECT 1 FROM department_memberships dm
          WHERE dm.department_id = d.id AND dm.user_id = $1
        ))
        OR (d.visibility = 'private' AND (
          d.head_id = $1 OR EXISTS (
            SELECT 1 FROM department_memberships dm
            WHERE dm.department_id = d.id AND dm.user_id = $1
          )
        ))
      )
    ORDER BY d.name ASC
  `, [session.user.id, admin]);

  return Response.json({ success: true, data: rows });
}
