import { query } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function FeedPage() {
  const session = await getSession();
  if (!session?.user?.id) {
    redirect(session?.user?.status && session.user.status !== 'revoked'
      ? '/auth/error?error=account_inactive'
      : '/auth/signin');
  }

  const { rows: posts } = await query(`
    SELECT p.*, u.name as author_name, u.image as author_image, u.username as author_username,
           d.name as department_name, d.slug as department_slug,
           COALESCE(json_agg(DISTINCT jsonb_build_object('id', pm.id, 'media_url', pm.media_url, 'media_type', pm.media_type, 'width', pm.width, 'height', pm.height)) FILTER (WHERE pm.id IS NOT NULL), '[]') as media,
           EXISTS(SELECT 1 FROM likes WHERE user_id = $1 AND likeable_type = 'post' AND likeable_id = p.id) as liked,
           EXISTS(SELECT 1 FROM saved_posts WHERE user_id = $1 AND post_id = p.id) as saved,
           (
             p.author_id = $1 OR $2::boolean OR d.head_id = $1
             OR EXISTS (
               SELECT 1 FROM department_memberships dm
               WHERE dm.user_id = $1 AND dm.department_id = p.department_id
                 AND dm.role IN ('head', 'contributor')
             )
           ) AS can_manage
    FROM posts p
    JOIN users u ON p.author_id = u.id
    LEFT JOIN departments d ON p.department_id = d.id
    LEFT JOIN post_media pm ON p.id = pm.post_id
    WHERE p.status = 'active'
      AND (
        p.author_id = $1
        OR p.visibility = 'public'
        OR $2::boolean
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
    GROUP BY p.id, u.name, u.image, u.username, d.name, d.slug, d.head_id
    ORDER BY p.is_pinned DESC, p.created_at DESC
    LIMIT 30
  `, [session.user.id, isAdmin(session)]);

  const { rows: stories } = await query(`
    SELECT s.*, u.name, u.image, u.username,
           EXISTS(SELECT 1 FROM story_views WHERE story_id = s.id AND viewer_id = $1) as viewed
    FROM stories s
    JOIN users u ON s.user_id = u.id
    WHERE s.expires_at > NOW()
      AND (s.user_id = $1 OR s.visibility = 'public')
    ORDER BY s.created_at DESC
  `, [session.user.id]);

  const storyUsers = {};
  stories.forEach(s => {
    if (!storyUsers[s.user_id]) {
      storyUsers[s.user_id] = { id: s.user_id, name: s.name, image: s.image, username: s.username, stories: [], allViewed: true };
    }
    storyUsers[s.user_id].stories.push(s);
    if (!s.viewed) storyUsers[s.user_id].allViewed = false;
  });

  const { rows: announcements } = await query(`
    SELECT a.*, u.name as author_name FROM announcements a
    JOIN users u ON a.author_id = u.id
    WHERE a.status = 'published' AND a.is_pinned = true
      AND (a.audience = 'all'
        OR (a.audience = 'students' AND $2 = 'STUDENT')
        OR (a.audience = 'staff' AND $2 = 'STAFF')
        OR (a.audience = 'department' AND EXISTS (
          SELECT 1 FROM department_memberships dm
          WHERE dm.user_id = $1 AND dm.department_id = a.department_id
        )))
    ORDER BY a.created_at DESC LIMIT 3
  `, [session.user.id, session.user.accountType]);

  const { rows: events } = await query(`
    SELECT e.* FROM events e
    WHERE e.date >= CURRENT_DATE AND e.status = 'upcoming'
      AND (
        e.visibility IN ('public', 'all')
        OR $2::boolean
        OR (
          e.visibility = 'department'
          AND EXISTS (
            SELECT 1 FROM department_memberships dm
            WHERE dm.user_id = $1 AND dm.department_id = e.department_id
          )
        )
      )
    ORDER BY date ASC LIMIT 5
  `, [session.user.id, isAdmin(session)]);

  const { rows: suggestedUsers } = await query(`
    SELECT id, name, image, username, position, account_type FROM users
    WHERE id != $1 AND status = 'active'
    AND id NOT IN (SELECT following_id FROM follows WHERE follower_id = $1)
    ORDER BY created_at DESC LIMIT 5
  `, [session.user.id]);

  const admin = isAdmin(session);
  const { rows: eventAccess } = await query(`
    SELECT EXISTS (
      SELECT 1 FROM departments d
      WHERE d.status = 'active'
        AND (
          d.head_id = $1
          OR EXISTS (
            SELECT 1 FROM department_memberships dm
            WHERE dm.user_id = $1 AND dm.department_id = d.id
          )
        )
    ) AS can_create_event
  `, [session.user.id]);

  return <FeedClient
    initialPosts={posts}
    storyUsers={Object.values(storyUsers)}
    announcements={announcements}
    events={events}
    suggestedUsers={suggestedUsers}
    currentUser={session.user}
    canCreateEvent={admin || eventAccess[0].can_create_event}
  />;
}

import FeedClient from './feed-client';
