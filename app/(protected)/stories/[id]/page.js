import { notFound } from 'next/navigation';
import { redirect } from 'next/navigation';
import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';
import StoryViewer from './story-viewer';

export default async function StoryPage({ params }) {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/signin');
  const { id } = await params;
  const { rows } = await query(`
    SELECT s.id, s.user_id, s.media_url, s.media_type, s.caption, s.created_at, s.expires_at,
           u.name, u.username, u.image
    FROM stories s
    JOIN users u ON u.id = s.user_id
    WHERE s.id = $1 AND s.expires_at > NOW()
      AND u.status = 'active'
      AND (s.user_id = $2 OR s.visibility = 'public')
  `, [id, session.user.id]);
  const story = rows[0];
  if (!story) notFound();

  const { rows: stories } = await query(`
    SELECT id, created_at
    FROM stories
    WHERE user_id = $1 AND expires_at > NOW()
      AND (user_id = $2 OR visibility = 'public')
    ORDER BY created_at ASC, id ASC
  `, [story.user_id, session.user.id]);

  await query(
    `INSERT INTO story_views (story_id, viewer_id)
     VALUES ($1, $2)
     ON CONFLICT (story_id, viewer_id) DO NOTHING`,
    [story.id, session.user.id]
  );

  return <StoryViewer story={story} stories={stories} />;
}
