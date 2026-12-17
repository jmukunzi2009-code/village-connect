import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Users } from 'lucide-react';
import { redirect } from 'next/navigation';
import { query } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';
import { EmptyState, MemberPage } from '@/components/member-ui';
import { PostCard } from '../../feed/feed-client';
import AdvertisePanel from './advertise-panel';

export default async function DepartmentPage({ params }) {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/signin');
  const { slug } = await params;
  const { rows: departments } = await query(`
    SELECT d.id, d.name, d.slug, d.description, d.cover_image, d.visibility,
           (SELECT COUNT(*) FROM department_memberships dm WHERE dm.department_id = d.id)::int AS member_count,
           EXISTS (
             SELECT 1 FROM department_memberships dm
             WHERE dm.department_id = d.id AND dm.user_id = $2
           ) AS is_member,
           (
             $3::boolean OR d.head_id = $2 OR EXISTS (
               SELECT 1 FROM department_memberships dm
               WHERE dm.department_id = d.id AND dm.user_id = $2
                 AND dm.role IN ('head', 'contributor')
             )
           ) AS can_post
    FROM departments d
    WHERE d.slug = $1 AND d.status = 'active'
      AND (
        $3::boolean
        OR
        d.visibility = 'public'
        OR (d.visibility = 'members_only' AND EXISTS (
          SELECT 1 FROM department_memberships dm
          WHERE dm.department_id = d.id AND dm.user_id = $2
        ))
        OR (d.visibility = 'private' AND (
          d.head_id = $2 OR EXISTS (
            SELECT 1 FROM department_memberships dm
            WHERE dm.department_id = d.id AND dm.user_id = $2
          )
        ))
      )
  `, [slug, session.user.id, isAdmin(session)]);

  const department = departments[0];
  if (!department) notFound();

  const { rows: posts } = await query(`
    SELECT p.*, u.name AS author_name, u.image AS author_image, u.username AS author_username,
           d.name AS department_name, d.slug AS department_slug,
           COALESCE(
             json_agg(DISTINCT jsonb_build_object(
               'id', pm.id, 'media_url', pm.media_url, 'media_type', pm.media_type,
               'width', pm.width, 'height', pm.height
             ))
               FILTER (WHERE pm.id IS NOT NULL),
             '[]'
           ) AS media,
           EXISTS(
             SELECT 1 FROM likes
             WHERE user_id = $1 AND likeable_type = 'post' AND likeable_id = p.id
           ) AS liked,
           EXISTS(
             SELECT 1 FROM saved_posts WHERE user_id = $1 AND post_id = p.id
           ) AS saved,
           (
             p.author_id = $1 OR $3::boolean OR d.head_id = $1
             OR EXISTS (
               SELECT 1 FROM department_memberships dm
               WHERE dm.user_id = $1 AND dm.department_id = p.department_id
                 AND dm.role IN ('head', 'contributor')
             )
           ) AS can_manage
    FROM posts p
    JOIN users u ON u.id = p.author_id
    LEFT JOIN departments d ON d.id = p.department_id
    LEFT JOIN post_media pm ON pm.post_id = p.id
    WHERE p.department_id = $2 AND p.status = 'active'
      AND (
        p.author_id = $1 OR p.visibility = 'public'
        OR $3::boolean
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
  `, [session.user.id, department.id, isAdmin(session)]);

  return (
    <MemberPage
      eyebrow="Village department"
      title={department.name}
      description={department.description || 'A place for members to learn, share, and make a difference together.'}
      action={<Link href="/departments" className="inline-flex items-center gap-2 rounded-full border border-[#dfe7df] bg-white px-4 py-2.5 text-sm font-medium text-[#526258] transition hover:bg-[#f4f7f3]"><ArrowLeft size={16} /> All departments</Link>}
    >
      <div className="mb-8 flex items-center gap-3 rounded-2xl border border-[#e5ebe4] bg-white p-4 dark:border-[#27332c] dark:bg-[#151d19]">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#edf5ef] text-[#498160] dark:bg-[#1f2b24] dark:text-[#6fbf8f]"><Users size={20} /></span>
        <div>
          <p className="text-sm font-semibold text-[#354139] dark:text-[#dfe8e1]">{Number(department.member_count).toLocaleString()} members</p>
          <p className="text-xs text-[#8a948c] dark:text-[#8fa096]">{department.is_member ? 'You are part of this department' : 'Community posts shared with you'}</p>
        </div>
      </div>
      <AdvertisePanel departmentId={department.id} canPost={department.can_post} departmentName={department.name} />
      {posts.length ? (
        <div className="mx-auto max-w-2xl space-y-6">
          {posts.map((post) => <PostCard key={post.id} post={post} currentUser={session.user} />)}
        </div>
      ) : (
        <EmptyState icon={Users} title="Nothing to show just yet" description="Public department posts and member updates will appear here. You can read and comment on posts shared with you." />
      )}
    </MemberPage>
  );
}
