import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

async function checkAdmin() {
  const session = await getSession();
  if (!session?.user?.roles?.includes('SUPER_ADMIN') && !session?.user?.roles?.includes('PLATFORM_ADMIN')) return null;
  return session;
}

export async function PATCH(request, { params }) {
  const session = await checkAdmin();
  if (!session) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await params;
  const { action, name, position, role } = await request.json();

  if (action === 'suspend') {
    await query(`UPDATE users SET status = 'suspended', updated_at = NOW() WHERE id = $1`, [id]);
    await query(`INSERT INTO audit_logs (user_id, action, resource, resource_id, details) VALUES ($1, 'user_suspended', 'users', $2, $3)`,
      [session.user.id, id, JSON.stringify({ by: session.user.email })]);
  } else if (action === 'reactivate') {
    await query(`UPDATE users SET status = 'active', updated_at = NOW() WHERE id = $1`, [id]);
    await query(`INSERT INTO audit_logs (user_id, action, resource, resource_id, details) VALUES ($1, 'user_reactivated', 'users', $2, $3)`,
      [session.user.id, id, JSON.stringify({ by: session.user.email })]);
  } else if (action === 'deactivate') {
    await query(`UPDATE users SET status = 'deactivated', updated_at = NOW() WHERE id = $1`, [id]);
    await query(`INSERT INTO audit_logs (user_id, action, resource, resource_id, details) VALUES ($1, 'user_deactivated', 'users', $2, $3)`,
      [session.user.id, id, JSON.stringify({ by: session.user.email })]);
  } else if (action === 'update') {
    if (name) await query(`UPDATE users SET name = $1, updated_at = NOW() WHERE id = $2`, [name, id]);
    if (position) await query(`UPDATE users SET position = $1, updated_at = NOW() WHERE id = $2`, [position, id]);
  } else if (action === 'assign_role') {
    if (!session.user.roles.includes('SUPER_ADMIN')) return Response.json({ error: 'Only Super Admin can assign roles' }, { status: 403 });
    await query(`INSERT INTO user_roles (user_id, role_id, assigned_by) SELECT $1, id, $2 FROM roles WHERE name = $3 ON CONFLICT DO NOTHING`, [id, session.user.id, role]);
    await query(`INSERT INTO audit_logs (user_id, action, resource, resource_id, details) VALUES ($1, 'role_assigned', 'users', $2, $3)`,
      [session.user.id, id, JSON.stringify({ role })]);
  } else if (action === 'revoke') {
    await query(`UPDATE authorized_emails SET status = 'revoked', updated_at = NOW() WHERE email = (SELECT email FROM users WHERE id = $1)`, [id]);
    await query(`UPDATE users SET status = 'deactivated', updated_at = NOW() WHERE id = $1`, [id]);
    await query(`INSERT INTO audit_logs (user_id, action, resource, resource_id, details) VALUES ($1, 'access_revoked', 'users', $2, $3)`,
      [session.user.id, id, JSON.stringify({ by: session.user.email })]);
  }

  return Response.json({ success: true });
}

export async function DELETE(request, { params }) {
  const session = await checkAdmin();
  if (!session) return Response.json({ error: 'Forbidden' }, { status: 403 });
  if (!session.user.roles.includes('SUPER_ADMIN')) return Response.json({ error: 'Only Super Admin' }, { status: 403 });

  const { id } = await params;
  await query(`DELETE FROM users WHERE id = $1`, [id]);
  await query(`INSERT INTO audit_logs (user_id, action, resource, resource_id, details) VALUES ($1, 'user_deleted', 'users', $2, '{}')`, [session.user.id, id]);

  return Response.json({ success: true });
}
