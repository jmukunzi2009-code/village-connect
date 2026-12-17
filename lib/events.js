import { isAdmin } from '@/lib/auth';
import { withTransaction } from '@/lib/db/db';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function createCommunityEvent(session, body) {
  const admin = isAdmin(session);
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const date = body.date;
  const time = body.time || null;
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  const departmentId = body.departmentId || null;
  const maxAttendees = body.maxAttendees === '' || body.maxAttendees == null
    ? null
    : Number(body.maxAttendees);
  const parsedDate = typeof date === 'string' ? new Date(`${date}T00:00:00.000Z`) : null;

  if (!title || title.length > 180) {
    return { status: 400, error: 'Event title is required and must be 180 characters or fewer' };
  }
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || Number.isNaN(parsedDate?.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    return { status: 400, error: 'Choose a valid event date' };
  }
  if (body.description != null && typeof body.description !== 'string') {
    return { status: 400, error: 'Event description must be text' };
  }
  if (description.length > 5000) return { status: 400, error: 'Event description must be 5,000 characters or fewer' };
  if (body.time != null && body.time !== '' && (typeof body.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(body.time))) {
    return { status: 400, error: 'Choose a valid event time' };
  }
  if (body.location != null && typeof body.location !== 'string') {
    return { status: 400, error: 'Event location must be text' };
  }
  if (location.length > 255) return { status: 400, error: 'Event location must be 255 characters or fewer' };
  if (departmentId && (typeof departmentId !== 'string' || !uuidPattern.test(departmentId))) {
    return { status: 400, error: 'Choose a valid department' };
  }
  if (maxAttendees !== null && (!Number.isInteger(maxAttendees) || maxAttendees < 1 || maxAttendees > 50000)) {
    return { status: 400, error: 'Maximum attendance must be between 1 and 50,000' };
  }
  if (!admin && !departmentId) {
    return { status: 403, error: 'Choose one of your assigned departments to publish this event' };
  }

  const result = await withTransaction(async (client) => {
    if (departmentId) {
      const { rows: departments } = await client.query(`
        SELECT d.id
        FROM departments d
        WHERE d.id = $1 AND d.status = 'active'
          AND (
            $3::boolean
            OR EXISTS (
              SELECT 1 FROM department_memberships dm
              WHERE dm.department_id = d.id AND dm.user_id = $2
            )
          )
      `, [departmentId, session.user.id, admin]);
      if (!departments.length) {
        return {
          status: admin ? 404 : 403,
          error: admin ? 'The selected department is not active' : 'You can only publish events for a department you are assigned to',
        };
      }
    }

    const visibility = departmentId ? 'department' : 'public';
    const { rows } = await client.query(`
      INSERT INTO events (title, description, date, time, location, organizer_id, department_id, max_attendees, visibility)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id
    `, [title, description || null, date, time, location || null, session.user.id, departmentId, maxAttendees, visibility]);

    await client.query(`
      INSERT INTO audit_logs (user_id, action, resource, resource_id, details)
      VALUES ($1, 'event_created', 'events', $2, $3)
    `, [session.user.id, rows[0].id, JSON.stringify({ title, departmentId, visibility })]);

    const { rows: events } = await client.query(`
      SELECT e.*, u.name AS organizer_name, d.name AS department_name
      FROM events e
      JOIN users u ON u.id = e.organizer_id
      LEFT JOIN departments d ON d.id = e.department_id
      WHERE e.id = $1
    `, [rows[0].id]);

    return { status: 201, data: events[0] };
  });

  return result;
}
