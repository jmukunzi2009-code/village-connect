import { redirect } from 'next/navigation';
import { getSession, isAdmin } from '@/lib/auth';
import { query } from '@/lib/db/db';
import DepartmentAccessClient from './department-access-client';

export default async function DepartmentAccessPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/signin');
  if (!isAdmin(session)) redirect('/feed');

  const [departments, users, assignments] = await Promise.all([
    query(`
      SELECT id, name
      FROM departments
      WHERE status = 'active'
      ORDER BY name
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
    query(`
      SELECT dm.id, dm.user_id, dm.department_id, dm.role,
             u.name AS user_name, u.email AS user_email, u.account_type,
             d.name AS department_name
      FROM department_memberships dm
      JOIN users u ON u.id = dm.user_id AND u.status = 'active'
      JOIN authorized_emails ae
        ON LOWER(ae.email) = LOWER(u.email)
       AND ae.status IN ('active', 'used')
      JOIN departments d ON d.id = dm.department_id AND d.status = 'active'
      WHERE dm.role IN ('head', 'contributor')
      ORDER BY d.name, u.name NULLS LAST, u.email
    `),
  ]);

  return (
    <DepartmentAccessClient
      initialDepartments={departments.rows}
      initialUsers={users.rows}
      initialAssignments={assignments.rows}
    />
  );
}
