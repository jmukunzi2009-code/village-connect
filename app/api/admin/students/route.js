import { query, withTransaction } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

async function checkAdmin() {
  const session = await getSession();
  if (!session?.user?.roles?.includes('SUPER_ADMIN') && !session?.user?.roles?.includes('PLATFORM_ADMIN')) {
    return null;
  }
  return session;
}

export async function GET() {
  const session = await checkAdmin();
  if (!session) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const { rows: students } = await query(`
    SELECT ae.*, u.id as user_id, u.image as user_image, u.last_login, u.status as user_status,
           (SELECT COUNT(*)::int FROM reports r
            WHERE r.reported_user_id = u.id
              AND r.status IN ('pending', 'under_review', 'escalated')) AS pending_reports
    FROM authorized_emails ae
    LEFT JOIN users u ON LOWER(ae.email) = LOWER(u.email)
    WHERE ae.account_type = 'STUDENT'
    ORDER BY ae.created_at DESC
  `);

  return Response.json({ success: true, data: students });
}

export async function POST(request) {
  const session = await checkAdmin();
  if (!session) return Response.json({ error: 'Forbidden' }, { status: 403 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const { email, name, classOrGrade, studentId, departmentId } = body;
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return Response.json({ error: 'A valid email address is required' }, { status: 400 });
  }
  if (name != null && (typeof name !== 'string' || name.length > 255)) {
    return Response.json({ error: 'Name must be 255 characters or fewer' }, { status: 400 });
  }
  if (classOrGrade != null && (typeof classOrGrade !== 'string' || classOrGrade.length > 100)) {
    return Response.json({ error: 'Class or grade must be 100 characters or fewer' }, { status: 400 });
  }
  if (studentId != null && (typeof studentId !== 'string' || studentId.length > 100)) {
    return Response.json({ error: 'Student ID must be 100 characters or fewer' }, { status: 400 });
  }
  if (departmentId != null && departmentId !== '' && (typeof departmentId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(departmentId))) {
    return Response.json({ error: 'Invalid department' }, { status: 400 });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const invitation = await withTransaction(async (client) => {
      const { rows: existing } = await client.query(
        `SELECT id FROM authorized_emails WHERE LOWER(email) = $1
         UNION ALL
         SELECT id FROM users WHERE LOWER(email) = $1
         LIMIT 1`,
        [normalizedEmail]
      );
      if (existing.length > 0) return { status: 409 };

      if (departmentId) {
        const { rows: departments } = await client.query(
          `SELECT id FROM departments WHERE id = $1 AND status = 'active'`,
          [departmentId]
        );
        if (departments.length === 0) return { status: 400 };
      }

      const { rows } = await client.query(
        `INSERT INTO authorized_emails
           (email, name, account_type, class_or_grade, student_id, department_id, invited_by)
         VALUES ($1, $2, 'STUDENT', $3, $4, $5, $6)
         RETURNING *`,
        [
          normalizedEmail,
          name?.trim() || null,
          classOrGrade?.trim() || null,
          studentId?.trim() || null,
          departmentId || null,
          session.user.id,
        ]
      );

      await client.query(
        `INSERT INTO audit_logs (user_id, action, resource, resource_id, details)
         VALUES ($1, 'student_authorized', 'authorized_emails', $2, $3)`,
        [session.user.id, rows[0].id, JSON.stringify({ email: normalizedEmail })]
      );

      return { status: 201, data: rows[0] };
    });

    if (invitation.status === 409) {
      return Response.json({ error: 'This email is already registered or authorized' }, { status: 409 });
    }
    if (invitation.status === 400) {
      return Response.json({ error: 'Select an active department' }, { status: 400 });
    }
    return Response.json({ success: true, data: invitation.data }, { status: 201 });
  } catch (error) {
    if (error.code === '23505') {
      return Response.json({ error: 'This email is already authorized' }, { status: 409 });
    }
    console.error('Student invitation failed:', error);
    return Response.json({ error: 'Could not create student invitation' }, { status: 500 });
  }
}
