import { withTransaction } from '@/lib/db/db';
import { getSession } from '@/lib/auth';

async function getAdminSession() {
  const session = await getSession();
  if (!session?.user?.roles?.includes('SUPER_ADMIN') && !session?.user?.roles?.includes('PLATFORM_ADMIN')) {
    return null;
  }
  return session;
}

export async function PATCH(request, { params }) {
  const session = await getAdminSession();
  if (!session) return Response.json({ error: 'Forbidden' }, { status: 403 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Student details are required' }, { status: 400 });
  }

  const { id } = await params;
  const { action } = body;
  if (!['update_email', 'update_department', 'suspend', 'reactivate', 'revoke'].includes(action)) {
    return Response.json({ error: 'Student action is invalid' }, { status: 400 });
  }

  let email;
  let departmentId;
  if (action === 'update_email') {
    if (typeof body.email !== 'string' || body.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      return Response.json({ error: 'A valid email address is required' }, { status: 400 });
    }
    email = body.email.trim().toLowerCase();
  } else if (action === 'update_department') {
    if (body.departmentId != null && body.departmentId !== ''
      && (typeof body.departmentId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.departmentId))) {
      return Response.json({ error: 'Invalid department' }, { status: 400 });
    }
    departmentId = body.departmentId || null;
  }

  try {
    const result = await withTransaction(async (client) => {
      const { rows: students } = await client.query(`
        SELECT ae.id, ae.email, ae.department_id, ae.status AS invitation_status, u.id AS user_id, u.status AS user_status
        FROM authorized_emails ae
        LEFT JOIN users u ON LOWER(u.email) = LOWER(ae.email)
        WHERE ae.id = $1 AND ae.account_type = 'STUDENT'
        FOR UPDATE OF ae
      `, [id]);
      const student = students[0];
      if (!student) return { status: 404 };

      if (action === 'update_email') {
        const { rows: duplicates } = await client.query(`
          SELECT id FROM authorized_emails
          WHERE LOWER(email) = $1 AND id <> $2
          UNION ALL
          SELECT id FROM users
          WHERE LOWER(email) = $1 AND ($3::uuid IS NULL OR id <> $3::uuid)
          LIMIT 1
        `, [email, id, student.user_id]);
        if (duplicates.length) return { status: 409 };

        await client.query(
          `UPDATE authorized_emails SET email = $1, updated_at = NOW() WHERE id = $2`,
          [email, id]
        );
        if (student.user_id) {
          await client.query(
            `UPDATE users SET email = $1, updated_at = NOW() WHERE id = $2`,
            [email, student.user_id]
          );
        }
      } else if (action === 'update_department') {
        if (departmentId) {
          const { rows: departments } = await client.query(
            `SELECT id FROM departments WHERE id = $1 AND status = 'active'`,
            [departmentId]
          );
          if (!departments.length) return { status: 400, message: 'Select an active department' };
        }
        await client.query(
          `UPDATE authorized_emails SET department_id = $1, updated_at = NOW() WHERE id = $2`,
          [departmentId, id]
        );
        if (student.user_id) {
          await client.query(
            `DELETE FROM department_memberships
             WHERE user_id = $1 AND role = 'member'
               AND ($2::uuid IS NULL OR department_id <> $2::uuid)`,
            [student.user_id, departmentId]
          );
          if (departmentId) {
            await client.query(
              `INSERT INTO department_memberships (user_id, department_id, role)
               VALUES ($1, $2, 'member') ON CONFLICT (user_id, department_id) DO NOTHING`,
              [student.user_id, departmentId]
            );
          }
        }
      } else if (action === 'suspend') {
        if (!student.user_id) return { status: 400, message: 'This invitation has not been used yet. Revoke the invitation instead.' };
        await client.query(
          `UPDATE users SET status = 'suspended', updated_at = NOW() WHERE id = $1`,
          [student.user_id]
        );
      } else if (action === 'reactivate') {
        if (!student.user_id || student.invitation_status === 'revoked') {
          return { status: 400, message: 'This student does not have an active invitation to restore.' };
        }
        await client.query(
          `UPDATE users SET status = 'active', updated_at = NOW() WHERE id = $1`,
          [student.user_id]
        );
      } else {
        await client.query(
          `UPDATE authorized_emails SET status = 'revoked', updated_at = NOW() WHERE id = $1`,
          [id]
        );
        if (student.user_id) {
          await client.query(
            `UPDATE users SET status = 'deactivated', updated_at = NOW() WHERE id = $1`,
            [student.user_id]
          );
        }
      }

      const auditActions = {
        update_email: 'student_email_updated',
        update_department: 'student_department_updated',
        suspend: 'user_suspended',
        reactivate: 'user_reactivated',
        revoke: 'student_access_revoked',
      };
      await client.query(
        `INSERT INTO audit_logs (user_id, action, resource, resource_id, details)
         VALUES ($1, $2, 'authorized_emails', $3, $4)`,
        [
          session.user.id,
          auditActions[action],
          id,
          JSON.stringify(action === 'update_email'
            ? { from: student.email, to: email }
            : action === 'update_department'
              ? { from: student.department_id, to: departmentId }
              : { studentUserId: student.user_id }),
        ]
      );

      const { rows } = await client.query(`
        SELECT ae.id, ae.email, ae.name, ae.class_or_grade, ae.student_id,
               ae.status AS invitation_status, ae.created_at, ae.department_id,
               d.name AS department_name, u.id AS user_id, u.status AS user_status,
               u.image AS user_image,
               (SELECT COUNT(*)::int FROM reports r
                WHERE r.reported_user_id = u.id
                  AND r.status IN ('pending', 'under_review', 'escalated')) AS pending_reports
        FROM authorized_emails ae
        LEFT JOIN users u ON LOWER(u.email) = LOWER(ae.email)
        LEFT JOIN departments d ON d.id = ae.department_id
        WHERE ae.id = $1
      `, [id]);
      return { status: 200, data: rows[0] };
    });

    if (result.status === 404) return Response.json({ error: 'Student record not found' }, { status: 404 });
    if (result.status === 409) return Response.json({ error: 'That email is already in use' }, { status: 409 });
    if (result.status === 400) return Response.json({ error: result.message }, { status: 400 });
    return Response.json({ success: true, data: result.data });
  } catch (error) {
    if (error.code === '23505') {
      return Response.json({ error: 'That email is already in use' }, { status: 409 });
    }
    console.error('Student management action failed:', error);
    return Response.json({ error: 'Could not update student access' }, { status: 500 });
  }
}
