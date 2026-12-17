import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';
import { notFound, redirect } from 'next/navigation';
import ProfileClient from './profile-client';

export default async function ProfilePage({ params }) {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/signin');
  const { id } = await params;

  const { rows: users } = await query(`
    SELECT u.id, u.name, u.username, u.image, u.bio, u.account_type,
           u.position, u.class_or_grade, u.created_at,
           (SELECT COUNT(*)::int FROM follows WHERE following_id = u.id) as followers_count,
           (SELECT COUNT(*)::int FROM follows WHERE follower_id = u.id) as following_count,
           (SELECT COUNT(*)::int FROM posts p
            WHERE p.author_id = u.id AND p.status = 'active'
              AND (
                p.author_id = $2 OR p.visibility = 'public'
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
              )) as posts_count,
           EXISTS(SELECT 1 FROM follows WHERE follower_id = $2 AND following_id = u.id) as is_following
    FROM users u WHERE u.id = $1 AND u.status = 'active'
  `, [id, session.user.id]);

  if (users.length === 0) notFound();
  const user = users[0];

  const { rows: departments } = await query(`
    SELECT d.name, d.slug, dm.role FROM department_memberships dm
    JOIN departments d ON dm.department_id = d.id
    WHERE dm.user_id = $1
      AND (
        d.visibility = 'public'
        OR EXISTS (
          SELECT 1 FROM department_memberships viewer_membership
          WHERE viewer_membership.department_id = d.id AND viewer_membership.user_id = $2
        )
        OR d.head_id = $2
      )
  `, [id, session.user.id]);

  const { rows: posts } = await query(`
    SELECT p.*, 
      COALESCE(json_agg(DISTINCT jsonb_build_object('id', pm.id, 'media_url', pm.media_url, 'media_type', pm.media_type)) FILTER (WHERE pm.id IS NOT NULL), '[]') as media,
      EXISTS(SELECT 1 FROM likes WHERE user_id = $2 AND likeable_type = 'post' AND likeable_id = p.id) as liked
    FROM posts p
    LEFT JOIN post_media pm ON p.id = pm.post_id
    WHERE p.author_id = $1 AND p.status = 'active'
      AND (
        p.author_id = $2 OR p.visibility = 'public'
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
    GROUP BY p.id ORDER BY p.created_at DESC LIMIT 30
  `, [id, session.user.id]);

  const isOwn = session.user.id === id;

  return <ProfileClient user={user} departments={departments} posts={posts} isOwn={isOwn} currentUserId={session.user.id} />;
}
