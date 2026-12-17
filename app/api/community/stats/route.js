import { query } from '@/lib/db/db';

export async function GET() {
  try {
    const { rows } = await query(`
      SELECT COUNT(*) FILTER (WHERE account_type = 'STUDENT')::int AS students,
             COUNT(*) FILTER (WHERE account_type = 'STAFF')::int AS staff
      FROM users
      WHERE status = 'active'
    `);

    return Response.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Community statistics failed:', error);
    return Response.json({ success: false, error: 'Could not load community statistics' }, { status: 500 });
  }
}
