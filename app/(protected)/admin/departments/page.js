import { redirect } from 'next/navigation';
import { getSession, isAdmin } from '@/lib/auth';
import { query } from '@/lib/db/db';
import DepartmentsClient from './departments-client';

export default async function AdminDepartmentsPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/signin');
  if (!isAdmin(session)) redirect('/feed');

  const [departments, users] = await Promise.all([
    query(`
      SELECT d.id, d.name, d.slug, d.description, d.visibility, d.status, d.created_at,
             u.name AS head_name,
             (SELECT COUNT(*)::int FROM department_memberships WHERE department_id = d.id) AS member_count,
             (SELECT COUNT(*)::int FROM department_promotions WHERE department_id = d.id AND status = 'active') AS promotion_count
      FROM departments d
      LEFT JOIN users u ON u.id = d.head_id
      ORDER BY d.status, d.name
    `),
    query(`
      SELECT u.id, u.name, u.email, u.account_type, u.class_or_grade
      FROM users u
      JOIN authorized_emails ae
        ON LOWER(ae.email) = LOWER(u.email)
       AND ae.status IN ('active', 'used')
      WHERE u.status = 'active'
      ORDER BY u.name NULLS LAST, u.email
    `),
  ]);

  return (
    <DepartmentsClient
      initialDepartments={departments.rows}
      users={users.rows}
    />
  );
}
