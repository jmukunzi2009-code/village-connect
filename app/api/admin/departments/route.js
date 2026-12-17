import { getSession, isAdmin } from '@/lib/auth';
import { query, withTransaction } from '@/lib/db/db';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  const session = await getSession();
  if (!isAdmin(session)) return Response.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { rows } = await query(`
      SELECT d.*, u.name AS head_name,
             (SELECT COUNT(*)::int FROM department_memberships WHERE department_id = d.id) AS member_count
      FROM departments d
      LEFT JOIN users u ON u.id = d.head_id
      ORDER BY d.status, d.name
    `);
    return Response.json({ success: true, data: rows });
  } catch (error) {
    console.error('Department list failed:', error);
    return Response.json({ error: 'Could not load departments' }, { status: 500 });
  }
}

export async function POST(request) {
  const session = await getSession();
  if (!isAdmin(session)) return Response.json({ error: 'Forbidden' }, { status: 403 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Department details are required' }, { status: 400 });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const headId = body.headId || null;
  const visibility = body.visibility || 'public';
  if (!name || name.length > 255) {
    return Response.json({ error: 'Department name is required and must be 255 characters or fewer' }, { status: 400 });
  }
  if (body.description != null && typeof body.description !== 'string') {
    return Response.json({ error: 'Department description must be text' }, { status: 400 });
  }
  if (description.length > 5000) return Response.json({ error: 'Department description must be 5,000 characters or fewer' }, { status: 400 });
  if (body.headId != null && body.headId !== '' && (typeof body.headId !== 'string' || !uuidPattern.test(body.headId))) {
    return Response.json({ error: 'Choose a valid department head' }, { status: 400 });
  }
  if (!['public', 'private', 'members_only'].includes(visibility)) {
    return Response.json({ error: 'Department visibility is invalid' }, { status: 400 });
  }

  const slug = typeof body.slug === 'string' && body.slug.trim()
    ? body.slug.trim().toLowerCase()
    : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!slug || slug.length > 255 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return Response.json({ error: 'Department URL must use letters, numbers, and hyphens' }, { status: 400 });
  }

  try {
    const departmentId = await withTransaction(async (client) => {
      if (headId) {
        const { rows: heads } = await client.query(`
          SELECT u.id
          FROM users u
          JOIN authorized_emails ae
            ON LOWER(ae.email) = LOWER(u.email)
           AND ae.status IN ('active', 'used')
          WHERE u.id = $1 AND u.status = 'active'
        `, [headId]);
        if (!heads.length) return { status: 404 };
      }

      const { rows } = await client.query(`
        INSERT INTO departments (name, slug, description, head_id, visibility)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
      `, [name, slug, description || null, headId, visibility]);
      const id = rows[0].id;

      if (headId) {
        await client.query(`
          INSERT INTO department_memberships (user_id, department_id, role)
          VALUES ($1, $2, 'head')
          ON CONFLICT (user_id, department_id) DO UPDATE SET role = 'head'
        `, [headId, id]);
      }

      await client.query(`
        INSERT INTO audit_logs (user_id, action, resource, resource_id, details)
        VALUES ($1, 'department_created', 'departments', $2, $3)
      `, [session.user.id, id, JSON.stringify({ name, slug, headId })]);

      return { status: 201, id };
    });

    if (departmentId.status === 404) {
      return Response.json({ error: 'The selected department head is not an active member' }, { status: 404 });
    }

    const { rows } = await query(`
      SELECT d.*, u.name AS head_name,
             (SELECT COUNT(*)::int FROM department_memberships WHERE department_id = d.id) AS member_count
      FROM departments d
      LEFT JOIN users u ON u.id = d.head_id
      WHERE d.id = $1
    `, [departmentId.id]);
    return Response.json({ success: true, data: rows[0] }, { status: 201 });
  } catch (error) {
    if (error.code === '23505') {
      return Response.json({ error: 'A department with that name or URL already exists' }, { status: 409 });
    }
    console.error('Department creation failed:', error);
    return Response.json({ error: 'Could not create department' }, { status: 500 });
  }
}

export async function PATCH(request) {
  const session = await getSession();
  if (!isAdmin(session)) return Response.json({ error: 'Forbidden' }, { status: 403 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 });
  }
  const { id, name, description, headId, status, visibility } = body || {};
  if (typeof id !== 'string' || !uuidPattern.test(id)) {
    return Response.json({ error: 'Choose a valid department' }, { status: 400 });
  }

  const updates = [];
  const values = [];
  let index = 1;
  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 255) {
      return Response.json({ error: 'Department name is invalid' }, { status: 400 });
    }
    updates.push(`name = $${index++}`);
    values.push(name.trim());
  }
  if (description !== undefined) {
    if (typeof description !== 'string' || description.length > 5000) {
      return Response.json({ error: 'Department description is invalid' }, { status: 400 });
    }
    updates.push(`description = $${index++}`);
    values.push(description.trim() || null);
  }
  if (headId !== undefined) {
    if (headId !== null && headId !== '' && (typeof headId !== 'string' || !uuidPattern.test(headId))) {
      return Response.json({ error: 'Choose a valid department head' }, { status: 400 });
    }
    updates.push(`head_id = $${index++}`);
    values.push(headId || null);
  }
  if (status !== undefined) {
    if (!['active', 'inactive'].includes(status)) return Response.json({ error: 'Department status is invalid' }, { status: 400 });
    updates.push(`status = $${index++}`);
    values.push(status);
  }
  if (visibility !== undefined) {
    if (!['public', 'private', 'members_only'].includes(visibility)) {
      return Response.json({ error: 'Department visibility is invalid' }, { status: 400 });
    }
    updates.push(`visibility = $${index++}`);
    values.push(visibility);
  }
  if (!updates.length) return Response.json({ error: 'No department changes were provided' }, { status: 400 });

  try {
    values.push(id);
    const { rowCount } = await query(
      `UPDATE departments SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${index}`,
      values
    );
    if (!rowCount) return Response.json({ error: 'Department not found' }, { status: 404 });
    if (headId !== undefined) {
      await query(`
        INSERT INTO department_memberships (user_id, department_id, role)
        SELECT $1, $2, 'head' WHERE $1::uuid IS NOT NULL
        ON CONFLICT (user_id, department_id) DO UPDATE SET role = 'head'
      `, [headId || null, id]);
    }
    return Response.json({ success: true });
  } catch (error) {
    console.error('Department update failed:', error);
    return Response.json({ error: 'Could not update department' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const session = await getSession();
  if (!isAdmin(session)) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const id = new URL(request.url).searchParams.get('id');
  if (typeof id !== 'string' || !uuidPattern.test(id)) {
    return Response.json({ error: 'Choose a valid department' }, { status: 400 });
  }

  try {
    const result = await withTransaction(async (client) => {
      const { rows } = await client.query(
        'SELECT id, name, slug FROM departments WHERE id = $1 FOR UPDATE',
        [id]
      );
      if (!rows.length) return { status: 404 };
      const department = rows[0];

      await client.query('DELETE FROM departments WHERE id = $1', [id]);
      await client.query(`
        INSERT INTO audit_logs (user_id, action, resource, resource_id, details)
        VALUES ($1, 'department_deleted', 'departments', $2, $3)
      `, [session.user.id, id, JSON.stringify({ name: department.name, slug: department.slug })]);

      return { status: 200 };
    });

    if (result.status === 404) return Response.json({ error: 'Department not found' }, { status: 404 });

    return Response.json({ success: true });
  } catch (error) {
    console.error('Department deletion failed:', error);
    return Response.json({ error: 'Could not delete department' }, { status: 500 });
  }
}
