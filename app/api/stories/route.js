import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';
import { uploadImage, uploadVideo } from '@/lib/cloudinary';

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get('media');
    const rawCaption = formData.get('caption');
    const caption = typeof rawCaption === 'string' ? rawCaption.trim() : '';

    if (typeof file === 'string' || typeof file?.arrayBuffer !== 'function' || file.size <= 0) {
      return Response.json({ error: 'Choose a photo or video for your story' }, { status: 400 });
    }
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'].includes(file.type)) {
      return Response.json({ error: 'Use a JPG, PNG, GIF, WebP, MP4, MOV, AVI, or WebM file' }, { status: 400 });
    }
    if (file.size > (file.type.startsWith('video/') ? 100 : 10) * 1024 * 1024) {
      return Response.json({ error: 'Photos must be 10 MB or smaller and videos 100 MB or smaller' }, { status: 400 });
    }
    if (typeof rawCaption !== 'string' && rawCaption !== null) {
      return Response.json({ error: 'Story caption must be text' }, { status: 400 });
    }
    if (caption.length > 500) return Response.json({ error: 'Story caption must be 500 characters or fewer' }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const base64 = `data:${file.type};base64,${Buffer.from(bytes).toString('base64')}`;
    const isVideo = file.type.startsWith('video/');

    const result = isVideo
      ? await uploadVideo(base64, { folder: 'villageconnect/stories' })
      : await uploadImage(base64, { folder: 'villageconnect/stories' });

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const { rows } = await query(
      `INSERT INTO stories (user_id, media_url, media_type, cloudinary_id, caption, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [session.user.id, result.secure_url, isVideo ? 'video' : 'image', result.public_id, caption, expiresAt]
    );

    return Response.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Story creation error:', error);
    return Response.json({ error: 'Failed to create story' }, { status: 500 });
  }
}

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { rows } = await query(`
    SELECT s.*, u.name, u.image, u.username,
           EXISTS(SELECT 1 FROM story_views WHERE story_id = s.id AND viewer_id = $1) as viewed
    FROM stories s JOIN users u ON s.user_id = u.id
    WHERE s.expires_at > NOW()
      AND (s.user_id = $1 OR s.visibility = 'public')
    ORDER BY s.created_at DESC
  `, [session.user.id]);

  return Response.json({ success: true, data: rows });
}
