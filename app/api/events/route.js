import { query, withTransaction } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';
import { createCommunityEvent } from '@/lib/events';

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = isAdmin(session);
  const [eventsResult, departmentsResult] = await Promise.all([
    query(`
    SELECT e.*, u.name as organizer_name, d.name as department_name,
           (SELECT COUNT(*) FROM event_registrations WHERE event_id = e.id AND status = 'registered') as registrations_count,
           EXISTS(SELECT 1 FROM event_registrations WHERE event_id = e.id AND user_id = $1 AND status = 'registered') as registered
    FROM events e JOIN users u ON e.organizer_id = u.id
    LEFT JOIN departments d ON e.department_id = d.id
    WHERE e.status IN ('upcoming', 'ongoing')
      AND (
        $2::boolean
        OR
        e.visibility IN ('public', 'all', 'members_only')
        OR (e.visibility = 'private' AND e.organizer_id = $1)
        OR (
          e.visibility = 'department'
          AND EXISTS (
            SELECT 1 FROM department_memberships dm
            WHERE dm.user_id = $1 AND dm.department_id = e.department_id
          )
        )
      )
    ORDER BY e.date ASC
  `, [session.user.id, admin]),
      query(`
        SELECT d.id, d.name
        FROM departments d
        WHERE d.status = 'active'
          AND (
            $2::boolean
            OR EXISTS (
              SELECT 1 FROM department_memberships dm
              WHERE dm.department_id = d.id AND dm.user_id = $1
            )
          )
        ORDER BY d.name
      `, [session.user.id, admin]),
  ]);

  return Response.json({
      success: true,
      data: eventsResult.rows,
      departments: departmentsResult.rows,
      canCreateEvent: admin || departmentsResult.rows.length > 0,
      isAdmin: admin,
  });
}

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  let body;
  try {
      body = await request.json();
  } catch {
      return Response.json({ error: 'Invalid request body' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ error: 'Event details are required' }, { status: 400 });
  }

  if (body.action === 'create') {
      try {
        const result = await createCommunityEvent(session, body);
        return Response.json(
          result.status === 201
            ? { success: true, data: result.data }
            : { error: result.error },
          { status: result.status }
        );
      } catch (error) {
        console.error('Event creation failed:', error);
        return Response.json({ error: 'Could not publish event' }, { status: 500 });
      }
  }

  const { eventId, action } = body;
  if (typeof eventId !== 'string' || !eventId || !['register', 'cancel'].includes(action)) {
    return Response.json({ error: 'A valid event and registration action are required' }, { status: 400 });
  }

  const result = await withTransaction(async (client) => {
    const { rows: events } = await client.query(`
      SELECT e.id, e.max_attendees,
             EXISTS(
               SELECT 1 FROM event_registrations er
               WHERE er.event_id = e.id AND er.user_id = $2 AND er.status = 'registered'
             ) AS registered
      FROM events e
      WHERE e.id = $1 AND e.status IN ('upcoming', 'ongoing')
        AND (
          e.visibility IN ('public', 'all', 'members_only')
          OR (e.visibility = 'private' AND e.organizer_id = $2)
          OR (e.visibility = 'department' AND EXISTS (
            SELECT 1 FROM department_memberships dm
            WHERE dm.user_id = $2 AND dm.department_id = e.department_id
          ))
        )
      FOR UPDATE
    `, [eventId, session.user.id]);
    if (!events.length) return { status: 404 };

    if (action === 'register') {
      if (!events[0].registered && events[0].max_attendees) {
        const { rows: count } = await client.query(
          `SELECT COUNT(*)::int AS total FROM event_registrations WHERE event_id = $1 AND status = 'registered'`,
          [eventId]
        );
        if (count[0].total >= events[0].max_attendees) return { status: 409 };
      }

      await client.query(
        `INSERT INTO event_registrations (event_id, user_id)
         VALUES ($1, $2)
         ON CONFLICT (event_id, user_id)
         DO UPDATE SET status = 'registered', registered_at = NOW()`,
        [eventId, session.user.id]
      );
    } else {
      await client.query(
        `UPDATE event_registrations SET status = 'cancelled'
         WHERE event_id = $1 AND user_id = $2 AND status = 'registered'`,
        [eventId, session.user.id]
      );
    }

    const { rows: registration } = await client.query(`
      SELECT
        EXISTS(
          SELECT 1 FROM event_registrations
          WHERE event_id = $1 AND user_id = $2 AND status = 'registered'
        ) AS registered,
        COUNT(*) FILTER (WHERE status = 'registered')::int AS registrations_count
      FROM event_registrations WHERE event_id = $1
    `, [eventId, session.user.id]);

    return { status: 200, ...registration[0] };
  });

  if (result.status === 404) return Response.json({ error: 'Event not found' }, { status: 404 });
  if (result.status === 409) return Response.json({ error: 'This event is full' }, { status: 409 });

  return Response.json({
    success: true,
    registered: result.registered,
    registrationsCount: result.registrations_count,
  });
}
