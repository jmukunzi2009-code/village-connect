import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

export async function PATCH(request, { params }) {
  const session = await getSession();
  if (!session?.user?.roles?.includes('SUPER_ADMIN') && !session?.user?.roles?.includes('PLATFORM_ADMIN') && !session?.user?.roles?.includes('MODERATOR')) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const { status, assignedTo, resolution, notes, actionType } = await request.json();
  const validStatuses = ['pending', 'under_review', 'action_taken', 'dismissed', 'escalated'];
  const validActions = ['warning', 'content_removed', 'content_hidden', 'account_suspended', 'account_reactivated', 'escalated', 'dismissed', 'note_added'];
  if (status && !validStatuses.includes(status)) return Response.json({ error: 'Report status is invalid' }, { status: 400 });
  if (actionType && !validActions.includes(actionType)) return Response.json({ error: 'Moderation action is invalid' }, { status: 400 });

  if (status) await query(`UPDATE reports SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
  if (assignedTo) await query(`UPDATE reports SET assigned_to = $1, updated_at = NOW() WHERE id = $2`, [assignedTo, id]);
  if (resolution) await query(`UPDATE reports SET resolution = $1, updated_at = NOW() WHERE id = $2`, [resolution, id]);
  if (notes) await query(`UPDATE reports SET notes = COALESCE(notes, '') || E'\\n' || $1, updated_at = NOW() WHERE id = $2`, [notes, id]);

  if (actionType) {
    const { rows: report } = await query('SELECT reported_user_id FROM reports WHERE id = $1', [id]);
    if (!report.length) return Response.json({ error: 'Report not found' }, { status: 404 });
    if (actionType === 'account_suspended' && report[0].reported_user_id) {
      await query(`UPDATE users SET status = 'suspended', updated_at = NOW() WHERE id = $1`, [report[0].reported_user_id]);
    }
    if (actionType === 'account_reactivated' && report[0].reported_user_id) {
      await query(`
        UPDATE users SET status = 'active', updated_at = NOW()
        WHERE id = $1
          AND EXISTS (
            SELECT 1 FROM authorized_emails ae
            WHERE LOWER(ae.email) = LOWER(users.email)
              AND ae.status IN ('active', 'used')
          )
      `, [report[0].reported_user_id]);
    }
    await query(
      `INSERT INTO moderation_actions (report_id, moderator_id, target_user_id, action_type, reason)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, session.user.id, report[0]?.reported_user_id, actionType, resolution || notes || '']
    );
  }

  await query(`INSERT INTO audit_logs (user_id, action, resource, resource_id, details) VALUES ($1, 'report_updated', 'reports', $2, $3)`,
    [session.user.id, id, JSON.stringify({ status, actionType })]);

  return Response.json({ success: true });
}
