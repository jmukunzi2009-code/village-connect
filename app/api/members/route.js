import { getSession } from '@/lib/auth';
import { query } from '@/lib/db/db';

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { rows } = await query(`
      SELECT ae.id AS invitation_id, u.id AS user_id,
             COALESCE(NULLIF(u.name, ''), NULLIF(ae.name, ''), 'New member') AS name,
             u.image, u.username,
             COALESCE(u.account_type, ae.account_type) AS account_type,
             COALESCE(u.position, ae.position) AS position,
             (u.id IS NOT NULL AND u.status = 'active') AS can_message
      FROM authorized_emails ae
      LEFT JOIN users u ON LOWER(u.email) = LOWER(ae.email)
      WHERE ae.account_type IN ('STUDENT', 'STAFF')
        AND ae.status IN ('active', 'used')
        AND (u.id IS NULL OR u.status = 'active')
        AND (u.id IS NULL OR u.id <> $1)
      ORDER BY (u.id IS NULL), COALESCE(NULLIF(u.name, ''), NULLIF(ae.name, ''), 'New member')
    `, [session.user.id]);

    return Response.json({
      success: true,
      data: rows.map((member) => ({
        ...member,
        id: member.user_id || member.invitation_id,
        pending_invitation: !member.user_id,
      })),
    });
  } catch (error) {
    console.error('Member directory failed:', error);
    return Response.json({ error: 'Could not load community members' }, { status: 500 });
  }
}
