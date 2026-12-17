import { Compass } from 'lucide-react';
import { redirect } from 'next/navigation';
import { query } from '@/lib/db/db';
import { getSession } from '@/lib/auth';
import { MemberPage, PostGrid } from '@/components/member-ui';

export default async function ExplorePage() {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/signin');
  const { rows: posts } = await query(`
    SELECT p.id, p.author_id, p.content, p.created_at, p.likes_count,
           u.name AS author_name, u.image AS author_image, d.name AS department_name,
           COALESCE(
             json_agg(jsonb_build_object('media_url', pm.media_url, 'media_type', pm.media_type))
               FILTER (WHERE pm.id IS NOT NULL),
             '[]'
           ) AS media
    FROM posts p
    JOIN users u ON u.id = p.author_id
    LEFT JOIN departments d ON d.id = p.department_id
    LEFT JOIN post_media pm ON pm.post_id = p.id
    WHERE p.status = 'active'
      AND (
        p.author_id = $1
        OR p.visibility = 'public'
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
    GROUP BY p.id, u.name, u.image, d.name
    ORDER BY p.is_pinned DESC, p.likes_count DESC, p.created_at DESC
    LIMIT 36
  `, [session.user.id]);

  return (
    <MemberPage
      eyebrow="Discover"
      title="Explore the village"
      description="A window into the stories, creativity, and everyday moments shared across our community."
      action={<span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-medium text-[#68746b]"><Compass size={15} className="text-[#498160]" /> Community highlights</span>}
    >
      <PostGrid posts={posts} />
    </MemberPage>
  );
}
