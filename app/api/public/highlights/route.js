import { query } from '@/lib/db/db';

// Public, read-only highlights for the marketing landing page.
// Intentionally limited to shareable community info: upcoming events and
// active department promotions. Announcement bodies are never exposed here.
export async function GET() {
  try {
    const [events, promotions] = await Promise.all([
      query(`
        SELECT e.id, e.title, e.date, e.time, e.location, e.poster_url
        FROM events e
        WHERE e.status IN ('upcoming', 'ongoing')
          AND e.date >= CURRENT_DATE
          AND e.visibility IN ('public', 'all', 'members_only')
        ORDER BY e.date ASC
        LIMIT 8
      `),
      query(`
        SELECT dp.id, dp.title, dp.description, dp.kind, dp.price_label, dp.image_url,
               d.name AS department_name, d.slug AS department_slug
        FROM department_promotions dp
        JOIN departments d ON dp.department_id = d.id
        WHERE dp.status = 'active' AND d.status = 'active'
        ORDER BY dp.created_at DESC
        LIMIT 8
      `),
    ]);

    return Response.json({
      success: true,
      data: { events: events.rows, promotions: promotions.rows },
    });
  } catch (error) {
    console.error('Public highlights failed:', error);
    // The landing page must always render, so degrade to empty lists.
    return Response.json({ success: true, data: { events: [], promotions: [] } });
  }
}
