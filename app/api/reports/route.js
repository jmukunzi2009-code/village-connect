import { query } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Report details are required' }, { status: 400 });
  }
  const { reportedUserId, category, description, contentType, contentId } = body;
  const categories = ['bullying', 'harassment', 'inappropriate_content', 'inappropriate_comment', 'impersonation', 'media_misuse', 'suspicious_activity', 'other'];
  if (!categories.includes(category) || typeof description !== 'string' || !description.trim()) {
    return Response.json({ error: 'Choose a category and describe the concern' }, { status: 400 });
  }
  if (description.trim().length > 2000) return Response.json({ error: 'Report description must be 2,000 characters or fewer' }, { status: 400 });

  let verifiedReportedUserId = typeof reportedUserId === 'string' ? reportedUserId : null;
  if (contentType === 'post') {
    if (typeof contentId !== 'string' || !contentId) return Response.json({ error: 'Post ID is required' }, { status: 400 });
    const { rows: posts } = await query(`
      SELECT p.author_id FROM posts p
      WHERE p.id = $1 AND p.status = 'active'
        AND (
          p.author_id = $2 OR p.visibility = 'public'
            OR $3::boolean
            OR (p.visibility = 'selected' AND EXISTS (
              SELECT 1 FROM post_audience pa WHERE pa.post_id = p.id AND pa.user_id = $2
            ))
            OR (p.visibility = 'department' AND (
              EXISTS (
                SELECT 1 FROM department_memberships dm
                WHERE dm.user_id = $2 AND dm.department_id = p.department_id
              )
              OR EXISTS (
                SELECT 1 FROM departments public_department
                WHERE public_department.id = p.department_id
                  AND public_department.visibility = 'public'
              )
            ))
        )
    `, [contentId, session.user.id, isAdmin(session)]);
    if (!posts.length) return Response.json({ error: 'Post not found' }, { status: 404 });
    if (verifiedReportedUserId && verifiedReportedUserId !== posts[0].author_id) {
      return Response.json({ error: 'Reported member does not match the post author' }, { status: 400 });
    }
    verifiedReportedUserId = posts[0].author_id;
  } else if (verifiedReportedUserId && verifiedReportedUserId === session.user.id) {
    return Response.json({ error: 'You cannot report yourself' }, { status: 400 });
  }

  const { rows } = await query(
    `INSERT INTO reports (reporter_id, reported_user_id, category, description, content_type, content_id)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [session.user.id, verifiedReportedUserId, category, description.trim(), contentType || null, contentId || null]
  );

  return Response.json({ success: true, data: rows[0] });
}
