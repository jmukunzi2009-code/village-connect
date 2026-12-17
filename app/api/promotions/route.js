import { query } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';
import { uploadImage } from '@/lib/cloudinary';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function canPublishToDepartment(userId, admin, departmentId) {
  const { rows } = await query(`
    SELECT d.id
    FROM departments d
    WHERE d.id = $1 AND d.status = 'active'
      AND (
        $3::boolean
        OR d.head_id = $2
        OR EXISTS (
          SELECT 1 FROM department_memberships dm
          WHERE dm.department_id = d.id AND dm.user_id = $2
            AND dm.role IN ('head', 'contributor')
        )
      )
  `, [departmentId, userId, admin]);
  return rows.length > 0;
}

export async function GET(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const departmentId = new URL(request.url).searchParams.get('departmentId');
  if (departmentId && !uuidPattern.test(departmentId)) {
    return Response.json({ error: 'Choose a valid department' }, { status: 400 });
  }

  try {
    const params = [session.user.id, isAdmin(session)];
    let filter = '';
    if (departmentId) {
      params.push(departmentId);
      filter = `AND dp.department_id = $3`;
    }

    const { rows } = await query(`
      SELECT dp.id, dp.title, dp.description, dp.kind, dp.price_label, dp.image_url,
             dp.created_at, dp.department_id,
             u.name AS author_name, d.name AS department_name, d.slug AS department_slug,
             (
               $2::boolean OR dp.author_id = $1 OR d.head_id = $1
               OR EXISTS (
                 SELECT 1 FROM department_memberships dm
                 WHERE dm.department_id = dp.department_id AND dm.user_id = $1
                   AND dm.role IN ('head', 'contributor')
               )
             ) AS can_manage
      FROM department_promotions dp
      JOIN departments d ON dp.department_id = d.id
      JOIN users u ON dp.author_id = u.id
      WHERE dp.status = 'active' AND d.status = 'active'
        ${filter}
      ORDER BY dp.created_at DESC
      LIMIT 60
    `, params);

    return Response.json({ success: true, data: rows });
  } catch (error) {
    console.error('Promotion list failed:', error);
    return Response.json({ error: 'Could not load advertisements' }, { status: 500 });
  }
}

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const departmentId = String(formData.get('departmentId') || '');
  const title = String(formData.get('title') || '').trim();
  const description = String(formData.get('description') || '').trim();
  const kind = String(formData.get('kind') || 'product');
  const priceLabel = String(formData.get('priceLabel') || '').trim();
  const image = formData.get('image');

  if (!uuidPattern.test(departmentId)) return Response.json({ error: 'Choose a valid department' }, { status: 400 });
  if (!title || title.length > 180) return Response.json({ error: 'An advertisement title is required (180 characters max)' }, { status: 400 });
  if (!description || description.length > 2000) return Response.json({ error: 'A description is required (2,000 characters max)' }, { status: 400 });
  if (!['product', 'service'].includes(kind)) return Response.json({ error: 'Choose a product or a service' }, { status: 400 });
  if (priceLabel.length > 100) return Response.json({ error: 'The price label must be 100 characters or fewer' }, { status: 400 });

  const hasImage = image && typeof image !== 'string' && typeof image.arrayBuffer === 'function' && image.size > 0;
  if (hasImage && !['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(image.type)) {
    return Response.json({ error: 'Use a JPG, PNG, GIF, or WebP image' }, { status: 400 });
  }
  if (hasImage && image.size > 10 * 1024 * 1024) {
    return Response.json({ error: 'Advertisement images must be 10 MB or smaller' }, { status: 400 });
  }

  try {
    if (!(await canPublishToDepartment(session.user.id, isAdmin(session), departmentId))) {
      return Response.json({ error: 'You do not have permission to advertise for this department' }, { status: 403 });
    }

    let imageUrl = null;
    let cloudinaryId = null;
    if (hasImage) {
      const bytes = await image.arrayBuffer();
      const base64 = `data:${image.type};base64,${Buffer.from(bytes).toString('base64')}`;
      const uploaded = await uploadImage(base64, { folder: 'villageconnect/promotions' });
      imageUrl = uploaded.secure_url;
      cloudinaryId = uploaded.public_id;
    }

    const { rows } = await query(`
      INSERT INTO department_promotions
        (department_id, author_id, title, description, kind, price_label, image_url, cloudinary_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, title, description, kind, price_label, image_url, created_at, department_id
    `, [departmentId, session.user.id, title, description, kind, priceLabel || null, imageUrl, cloudinaryId]);

    return Response.json({ success: true, data: { ...rows[0], can_manage: true } }, { status: 201 });
  } catch (error) {
    console.error('Promotion creation failed:', error);
    return Response.json({ error: 'Could not publish this advertisement' }, { status: 500 });
  }
}
