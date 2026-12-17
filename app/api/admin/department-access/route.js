import { getSession, isAdmin } from '@/lib/auth';
import { query, withTransaction } from '@/lib/db/db';

async function adminSession() {
  const session = await getSession();
  return isAdmin(session) ? session : null;
}

function isUuid(value) {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

async function readAssignmentIds(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return null;
  }

  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      !isUuid(body.userId) || !isUuid(body.departmentId)) {
    return null;
  }
  return { userId: body.userId, departmentId: body.departmentId };
}

export async function GET() {
  const session = await adminSession();
  if (!session) return Response.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const [departments, users, assignments] = await Promise.all([
      query(`
        SELECT id, name
        FROM departments
        WHERE status = 'active'
        ORDER BY name
      `),
      query(`
        SELECT u.id, u.name, u.email, u.account_type, u.class_or_grade
        FROM users u
        JOIN authorized_emails ae
          ON LOWER(ae.email) = LOWER(u.email)
         AND ae.status IN ('active', 'used')
        WHERE u.status = 'active'
        ORDER BY u.name NULLS LAST, u.email
      `),
      query(`
        SELECT dm.id, dm.user_id, dm.department_id, dm.role,
               u.name AS user_name, u.email AS user_email, u.account_type,
               d.name AS department_name
        FROM department_memberships dm
        JOIN users u ON u.id = dm.user_id AND u.status = 'active'
        JOIN authorized_emails ae
          ON LOWER(ae.email) = LOWER(u.email)
         AND ae.status IN ('active', 'used')
        JOIN departments d ON d.id = dm.department_id AND d.status = 'active'
        WHERE dm.role IN ('head', 'contributor')
        ORDER BY d.name, u.name NULLS LAST, u.email
      `),
    ]);

    return Response.json({
      success: true,
      data: {
        departments: departments.rows,
        users: users.rows,
        assignments: assignments.rows,
      },
    });
  } catch (error) {
    console.error('Department access list failed:', error);
    return Response.json({ error: 'Could not load department access' }, { status: 500 });
  }
}

export async function POST(request) {
  const session = await adminSession();
  if (!session) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const assignment = await readAssignmentIds(request);
  if (!assignment) return Response.json({ error: 'Choose a valid member and department' }, { status: 400 });

  try {
    const result = await withTransaction(async (client) => {
      const { userId, departmentId } = assignment;
      const [{ rows: users }, { rows: departments }] = await Promise.all([
        client.query(`        SELECT u.id
        FROM users u
        JOIN authorized_emails ae
          ON LOWER(ae.email) = LOWER(u.email)
         AND ae.status IN ('active', 'used')
        WHERE u.id = $1 AND u.status = 'active'`, [userId]),
        client.query(`SELECT id FROM departments WHERE id = $1 AND status = 'active'`, [departmentId]),
      ]);
      if (!users.length || !departments.length) return { status: 404 };

      const { rows: existing } = await client.query(
        `SELECT id, role FROM department_memberships
         WHERE user_id = $1 AND department_id = $2
         FOR UPDATE`,
        [userId, departmentId]
      );
      if (existing[0]?.role === 'head') return { status: 409, reason: 'head' };
      if (existing[0]?.role === 'contributor') return { status: 409, reason: 'contributor' };

      const { rows: membership } = await client.query(
        `INSERT INTO department_memberships (user_id, department_id, role)
         VALUES ($1, $2, 'contributor')
         ON CONFLICT (user_id, department_id)
         DO UPDATE SET role = 'contributor'
         RETURNING id`,
        [userId, departmentId]
      );
      await client.query(
        `INSERT INTO audit_logs (user_id, action, resource, resource_id, details)
         VALUES ($1, 'department_contributor_assigned', 'department_memberships', $2, $3)`,
        [session.user.id, membership[0].id, JSON.stringify(assignment)]
      );
      return { status: 201 };
    });

    if (result.status === 404) {
      return Response.json({ error: 'The selected member or department is no longer active' }, { status: 404 });
    }
    if (result.status === 409) {
      const message = result.reason === 'head'
        ? 'This member is already a department head'
        : 'This member already has publishing access';
      return Response.json({ error: message }, { status: 409 });
    }

    const { rows } = await query(`
      SELECT dm.id, dm.user_id, dm.department_id, dm.role,
             u.name AS user_name, u.email AS user_email, u.account_type,
             d.name AS department_name
      FROM department_memberships dm
      JOIN users u ON u.id = dm.user_id
      JOIN authorized_emails ae
        ON LOWER(ae.email) = LOWER(u.email)
       AND ae.status IN ('active', 'used')
      JOIN departments d ON d.id = dm.department_id
      WHERE dm.user_id = $1 AND dm.department_id = $2
    `, [assignment.userId, assignment.departmentId]);
    return Response.json({ success: true, data: rows[0] }, { status: 201 });
  } catch (error) {
    console.error('Department contributor assignment failed:', error);
    return Response.json({ error: 'Could not assign department publishing access' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const session = await adminSession();
  if (!session) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const assignment = await readAssignmentIds(request);
  if (!assignment) return Response.json({ error: 'Choose a valid member and department' }, { status: 400 });

  try {
    const result = await withTransaction(async (client) => {
      const { rows: existing } = await client.query(
        `SELECT id, role FROM department_memberships
         WHERE user_id = $1 AND department_id = $2
         FOR UPDATE`,
        [assignment.userId, assignment.departmentId]
      );
      if (!existing.length) return { status: 404 };
      if (existing[0].role === 'head') return { status: 409 };
      if (existing[0].role !== 'contributor') return { status: 404 };

      await client.query(`DELETE FROM department_memberships WHERE id = $1`, [existing[0].id]);
      await client.query(
        `INSERT INTO audit_logs (user_id, action, resource, resource_id, details)
         VALUES ($1, 'department_contributor_removed', 'department_memberships', $2, $3)`,
        [session.user.id, existing[0].id, JSON.stringify(assignment)]
      );
      return { status: 200 };
    });

    if (result.status === 404) {
      return Response.json({ error: 'Publishing access was not found' }, { status: 404 });
    }
    if (result.status === 409) {
      return Response.json({ error: 'Department heads cannot be removed from this screen' }, { status: 409 });
    }
    return Response.json({ success: true });
  } catch (error) {
    console.error('Department contributor removal failed:', error);
    return Response.json({ error: 'Could not remove department publishing access' }, { status: 500 });
  }
}
