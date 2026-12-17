import { getSession, isAdmin } from '@/lib/auth';
import { createCommunityEvent } from '@/lib/events';

export async function POST(request) {
  const session = await getSession();
  if (!isAdmin(session)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Event details are required' }, { status: 400 });
  }

  try {
    const result = await createCommunityEvent(session, body);
    return Response.json(
      result.status === 201 ? { success: true, data: result.data } : { error: result.error },
      { status: result.status }
    );
  } catch (error) {
    console.error('Admin event creation failed:', error);
    return Response.json({ error: 'Could not publish event' }, { status: 500 });
  }
}
