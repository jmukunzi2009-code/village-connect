import { query, withTransaction } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';
import { deleteMedia } from '@/lib/cloudinary';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function DELETE(request, { params }) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  if (!uuidPattern.test(id)) return Response.json({ error: 'Invalid advertisement' }, { status: 400 });

  try {
    const result = await withTransaction(async (client) => {
      const { rows } = await client.query(`
        SELECT dp.id, dp.cloudinary_id, dp.author_id, d.head_id,
               (
                 $3::boolean OR dp.author_id = $2 OR d.head_id = $2
                 OR EXISTS (
                   SELECT 1 FROM department_memberships dm
                   WHERE dm.department_id = dp.department_id AND dm.user_id = $2
                     AND dm.role IN ('head', 'contributor')
                 )
               ) AS can_manage
        FROM department_promotions dp
        JOIN departments d ON dp.department_id = d.id
        WHERE dp.id = $1 AND dp.status = 'active'
        FOR UPDATE
      `, [id, session.user.id, isAdmin(session)]);

      if (!rows.length) return { status: 404 };
      if (!rows[0].can_manage) return { status: 403 };

      await client.query(`UPDATE department_promotions SET status = 'removed', updated_at = NOW() WHERE id = $1`, [id]);
      return { status: 200, cloudinaryId: rows[0].cloudinary_id };
    });

    if (result.status === 404) return Response.json({ error: 'Advertisement not found' }, { status: 404 });
    if (result.status === 403) return Response.json({ error: 'You cannot remove this advertisement' }, { status: 403 });

    if (result.cloudinaryId) {
      deleteMedia(result.cloudinaryId).catch((error) => console.error('Promotion media cleanup failed:', error));
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Promotion removal failed:', error);
    return Response.json({ error: 'Could not remove this advertisement' }, { status: 500 });
  }
}
