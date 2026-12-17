import { query, withTransaction } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';
import { deleteMedia, uploadImage, uploadVideo } from '@/lib/cloudinary';

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const uploadedMedia = [];
  try {
    const formData = await request.formData();
    const rawContent = formData.get('content');
    const content = typeof rawContent === 'string' ? rawContent.trim() : '';
    const rawDepartmentId = formData.get('departmentId');
    if (rawDepartmentId !== null && typeof rawDepartmentId !== 'string') {
      return Response.json({ error: 'Department is invalid' }, { status: 400 });
    }
    const departmentId = typeof rawDepartmentId === 'string' && rawDepartmentId ? rawDepartmentId : null;
    const rawVisibility = formData.get('visibility');
    if (rawVisibility !== null && typeof rawVisibility !== 'string') {
      return Response.json({ error: 'Post audience is invalid' }, { status: 400 });
    }
    const visibility = typeof rawVisibility === 'string' && rawVisibility ? rawVisibility : 'public';
    const rawAudienceUserIds = formData.get('audienceUserIds');
    const files = formData.getAll('media');
    let audienceUserIds = [];

    if (rawAudienceUserIds !== null) {
      if (typeof rawAudienceUserIds !== 'string') {
        return Response.json({ error: 'Post audience is invalid' }, { status: 400 });
      }
      try {
        audienceUserIds = JSON.parse(rawAudienceUserIds);
      } catch {
        return Response.json({ error: 'Post audience is invalid' }, { status: 400 });
      }
      if (!Array.isArray(audienceUserIds) || audienceUserIds.some((id) => typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))) {
        return Response.json({ error: 'Post audience is invalid' }, { status: 400 });
      }
    }

    if (rawContent !== null && typeof rawContent !== 'string') {
      return Response.json({ error: 'Post content must be text' }, { status: 400 });
    }
    if (content.length > 5000) return Response.json({ error: 'Post content must be 5,000 characters or fewer' }, { status: 400 });
    if (files.length > 5) return Response.json({ error: 'Choose up to five media files' }, { status: 400 });
    if (!content && !files.length) return Response.json({ error: 'Write a message or attach media' }, { status: 400 });
    if (files.some((file) => typeof file === 'string' || typeof file?.arrayBuffer !== 'function' || file.size <= 0)) {
      return Response.json({ error: 'One or more media files are invalid' }, { status: 400 });
    }

    const imageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const videoTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
    if (files.some((file) => !imageTypes.includes(file.type) && !videoTypes.includes(file.type))) {
      return Response.json({ error: 'Use JPG, PNG, GIF, WebP, MP4, MOV, AVI, or WebM files' }, { status: 400 });
    }
    if (files.some((file) => file.size > (file.type.startsWith('video/') ? 100 : 10) * 1024 * 1024)) {
      return Response.json({ error: 'Photos must be 10 MB or smaller and videos 100 MB or smaller' }, { status: 400 });
    }
    if (!['public', 'department', 'private', 'selected'].includes(visibility)) {
      return Response.json({ error: 'Post audience is invalid' }, { status: 400 });
    }
    if (departmentId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(departmentId)) {
      return Response.json({ error: 'Department is invalid' }, { status: 400 });
    }
    if (departmentId && visibility !== 'department') {
      return Response.json({ error: 'Choose a department audience for department posts' }, { status: 400 });
    }
    if (new Set(audienceUserIds).size !== audienceUserIds.length || audienceUserIds.length > 50) {
      return Response.json({ error: 'Choose up to 50 different students' }, { status: 400 });
    }
    if (visibility === 'selected' && (departmentId || audienceUserIds.length === 0)) {
      return Response.json({ error: 'Choose at least one student who can view this post' }, { status: 400 });
    }
    if (visibility !== 'selected' && audienceUserIds.length) {
      return Response.json({ error: 'Selected students are only valid for a student-only post' }, { status: 400 });
    }
    if (visibility === 'department' && !departmentId) {
      return Response.json({ error: 'Choose a department for this post' }, { status: 400 });
    }
    if (departmentId) {
      const { rows: departments } = await query(`
        SELECT d.id FROM departments d
        WHERE d.id = $1 AND d.status = 'active'
          AND (
            $3::boolean OR d.head_id = $2 OR EXISTS (
              SELECT 1 FROM department_memberships dm
              WHERE dm.department_id = d.id AND dm.user_id = $2
                AND dm.role IN ('head', 'contributor')
            )
          )
      `, [departmentId, session.user.id, isAdmin(session)]);
      if (!departments.length) return Response.json({ error: 'You need department contributor access to share there' }, { status: 403 });
    }
    if (audienceUserIds.length) {
      const { rows: eligibleStudents } = await query(`
        SELECT u.id FROM users u
        JOIN authorized_emails ae ON LOWER(ae.email) = LOWER(u.email)
        WHERE u.id = ANY($1::uuid[]) AND u.status = 'active'
          AND ae.account_type = 'STUDENT' AND ae.status IN ('active', 'used')
      `, [audienceUserIds]);
      if (eligibleStudents.length !== audienceUserIds.length || audienceUserIds.includes(session.user.id)) {
        return Response.json({ error: 'Choose active student accounts other than your own' }, { status: 400 });
      }
    }

    for (const file of files) {
      const bytes = await file.arrayBuffer();
      const base64 = `data:${file.type};base64,${Buffer.from(bytes).toString('base64')}`;
      const isVideo = file.type.startsWith('video/');
      const result = isVideo
        ? await uploadVideo(base64, { folder: 'villageconnect/posts' })
        : await uploadImage(base64, { folder: 'villageconnect/posts' });
      uploadedMedia.push({
        secureUrl: result.secure_url,
        mediaType: isVideo ? 'video' : 'image',
        cloudinaryId: result.public_id,
        width: result.width,
        height: result.height,
      });
    }

    const postType = uploadedMedia.length > 1
      ? 'gallery'
      : uploadedMedia[0]?.mediaType || 'text';
    const postId = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO posts (author_id, content, type, visibility, department_id)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [session.user.id, content || null, postType, visibility, departmentId]
      );
      for (let index = 0; index < uploadedMedia.length; index += 1) {
        const media = uploadedMedia[index];
        await client.query(
          `INSERT INTO post_media (post_id, media_url, media_type, cloudinary_id, width, height, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [rows[0].id, media.secureUrl, media.mediaType, media.cloudinaryId, media.width, media.height, index]
        );
      }
      for (const audienceUserId of audienceUserIds) {
        await client.query(
          `INSERT INTO post_audience (post_id, user_id) VALUES ($1, $2)`,
          [rows[0].id, audienceUserId]
        );
      }
      return rows[0].id;
    });

    return Response.json({ success: true, data: { id: postId } });
  } catch (error) {
    const cleanupResults = await Promise.allSettled(
      uploadedMedia.map((media) => deleteMedia(media.cloudinaryId, media.mediaType === 'video' ? 'video' : 'image'))
    );
    if (cleanupResults.some((result) => result.status === 'rejected')) {
      console.error('Post media cleanup failed after publication error');
    }
    console.error('Post creation error:', error);
    return Response.json({ error: 'Failed to create post' }, { status: 500 });
  }
}

export async function GET(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = 20;
  const offset = (page - 1) * limit;

  const { rows } = await query(`
    SELECT p.*, u.name as author_name, u.image as author_image, u.username as author_username,
           d.name as department_name,
           COALESCE(json_agg(DISTINCT jsonb_build_object('id', pm.id, 'media_url', pm.media_url, 'media_type', pm.media_type)) FILTER (WHERE pm.id IS NOT NULL), '[]') as media,
           EXISTS(SELECT 1 FROM likes WHERE user_id = $1 AND likeable_type = 'post' AND likeable_id = p.id) as liked,
           EXISTS(SELECT 1 FROM saved_posts WHERE user_id = $1 AND post_id = p.id) as saved
    FROM posts p
    JOIN users u ON p.author_id = u.id
    LEFT JOIN departments d ON p.department_id = d.id
    LEFT JOIN post_media pm ON p.id = pm.post_id
    WHERE p.status = 'active'
      AND (
        p.author_id = $1
        OR p.visibility = 'public'
        OR $4::boolean
        OR (p.visibility = 'selected' AND EXISTS (
          SELECT 1 FROM post_audience pa WHERE pa.post_id = p.id AND pa.user_id = $1
        ))
        OR (
          p.visibility = 'department'
          AND (
            EXISTS (
              SELECT 1 FROM department_memberships dm
              WHERE dm.user_id = $1 AND dm.department_id = p.department_id
            )
            OR EXISTS (
              SELECT 1 FROM departments public_department
              WHERE public_department.id = p.department_id
                AND public_department.visibility = 'public'
            )
          )
        )
      )
    GROUP BY p.id, u.name, u.image, u.username, d.name
    ORDER BY p.created_at DESC
    LIMIT $2 OFFSET $3
  `, [session.user.id, limit, offset, isAdmin(session)]);

  return Response.json({ success: true, data: rows });
}
