import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';
import { uploadVideo } from '@/lib/cloudinary';

export async function POST(request) {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get('video');
    const rawCaption = formData.get('caption');
    const caption = typeof rawCaption === 'string' ? rawCaption.trim() : '';

    if (typeof file === 'string' || typeof file?.arrayBuffer !== 'function' || file.size <= 0) {
      return Response.json({ error: 'Choose a video for your reel' }, { status: 400 });
    }
    if (!['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'].includes(file.type)) {
      return Response.json({ error: 'Use an MP4, MOV, AVI, or WebM video' }, { status: 400 });
    }
    if (file.size > 100 * 1024 * 1024) {
      return Response.json({ error: 'Reel videos must be 100 MB or smaller' }, { status: 400 });
    }
    if (typeof rawCaption !== 'string' && rawCaption !== null) {
      return Response.json({ error: 'Reel caption must be text' }, { status: 400 });
    }
    if (caption.length > 5000) return Response.json({ error: 'Reel caption must be 5,000 characters or fewer' }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const base64 = `data:${file.type};base64,${Buffer.from(bytes).toString('base64')}`;
    const result = await uploadVideo(base64, { folder: 'villageconnect/reels' });

    const { rows } = await query(
      `INSERT INTO reels (user_id, video_url, thumbnail_url, cloudinary_id, caption)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [session.user.id, result.secure_url, result.secure_url.replace(/\.[^.]+$/, '.jpg'), result.public_id, caption]
    );

    return Response.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Reel creation error:', error);
    return Response.json({ error: 'Failed to create reel' }, { status: 500 });
  }
}

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { rows } = await query(`
    SELECT r.*, u.name, u.image, u.username,
           EXISTS(SELECT 1 FROM likes WHERE user_id = $1 AND likeable_type = 'reel' AND likeable_id = r.id) as liked
    FROM reels r JOIN users u ON r.user_id = u.id
    WHERE r.status = 'active' ORDER BY r.created_at DESC LIMIT 20
  `, [session.user.id]);

  return Response.json({ success: true, data: rows });
}
