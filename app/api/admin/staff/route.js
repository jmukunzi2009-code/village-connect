import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

async function checkAdmin() {
  const session = await getSession();
  if (!session?.user?.roles?.includes('SUPER_ADMIN') && !session?.user?.roles?.includes('PLATFORM_ADMIN')) return null;
  return session;
}

export async function GET() {
  const session = await checkAdmin();
  if (!session) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const { rows } = await query(`
    SELECT ae.*, u.id as user_id, u.image as user_image, u.last_login, u.status as user_status
    FROM authorized_emails ae LEFT JOIN users u ON ae.email = u.email
    WHERE ae.account_type = 'STAFF' ORDER BY ae.created_at DESC
  `);

  return Response.json({ success: true, data: rows });
}

export async function POST(request) {
  const session = await checkAdmin();
  if (!session) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const { email, name, position, departmentId } = await request.json();
  if (!email) return Response.json({ error: 'Email required' }, { status: 400 });

  const normalizedEmail = email.toLowerCase().trim();
  const { rows: existing } = await query('SELECT id FROM authorized_emails WHERE email = $1', [normalizedEmail]);
  if (existing.length > 0) return Response.json({ error: 'Email already authorized' }, { status: 409 });

  const { rows } = await query(
    `INSERT INTO authorized_emails (email, name, account_type, position, department_id, invited_by)
     VALUES ($1, $2, 'STAFF', $3, $4, $5) RETURNING *`,
    [normalizedEmail, name || null, position || null, departmentId || null, session.user.id]
  );

  await query(
    `INSERT INTO audit_logs (user_id, action, resource, resource_id, details)
     VALUES ($1, 'staff_authorized', 'authorized_emails', $2, $3)`,
    [session.user.id, rows[0].id, JSON.stringify({ email: normalizedEmail })]
  );

  return Response.json({ success: true, data: rows[0] });
}
