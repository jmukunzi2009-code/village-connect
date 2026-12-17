import { redirect } from 'next/navigation';
import { query } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';
import AdminDashboard from './dashboard-client';

export default async function AdminPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/signin');
  if (!isAdmin(session)) redirect('/feed');

  const [summaryResult, weeklyResult, activityResult] = await Promise.all([
    query(`
      SELECT
        (SELECT COUNT(*)::int FROM users WHERE status = 'active') AS active_members,
        (SELECT COUNT(*)::int
         FROM authorized_emails ae
         LEFT JOIN users u ON LOWER(u.email) = LOWER(ae.email)
         WHERE ae.status = 'active' AND u.id IS NULL) AS pending_invitations,
        (SELECT COUNT(*)::int FROM departments WHERE status = 'active') AS departments,
        (SELECT COUNT(*)::int
         FROM posts
         WHERE status = 'active' AND created_at >= NOW() - INTERVAL '7 days') AS posts_this_week
    `),
    query(`
      WITH weeks AS (
        SELECT DATE_TRUNC('week', NOW()) - (week_offset * INTERVAL '1 week') AS week_start
        FROM generate_series(5, 0, -1) AS series(week_offset)
      )
      SELECT TO_CHAR(weeks.week_start, 'Mon DD') AS week, COUNT(posts.id)::int AS posts
      FROM weeks
      LEFT JOIN posts
        ON posts.created_at >= weeks.week_start
        AND posts.created_at < weeks.week_start + INTERVAL '1 week'
        AND posts.status = 'active'
      GROUP BY weeks.week_start
      ORDER BY weeks.week_start
    `),
    query(`
      SELECT action, resource, created_at
      FROM audit_logs
      ORDER BY created_at DESC
      LIMIT 6
    `),
  ]);

  return (
    <AdminDashboard
      summary={summaryResult.rows[0]}
      weeklyPosts={weeklyResult.rows}
      activity={activityResult.rows}
      adminName={session.user.name}
    />
  );
}
