import { redirect } from 'next/navigation';
import { query } from '@/lib/db/db';
import { getSession, isAdmin } from '@/lib/auth';
import StudentsClient from './students-client';

export default async function AdminStudentsPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/signin');
  if (!isAdmin(session)) redirect('/feed');

  const [studentsResult, departmentsResult] = await Promise.all([
    query(`
      SELECT ae.id, ae.email, ae.name, ae.class_or_grade, ae.student_id,
             ae.status AS invitation_status, ae.created_at, ae.department_id,
             d.name AS department_name, u.id AS user_id, u.status AS user_status,
             u.image AS user_image,
             (SELECT COUNT(*)::int FROM reports r
              WHERE r.reported_user_id = u.id
                AND r.status IN ('pending', 'under_review', 'escalated')) AS pending_reports
      FROM authorized_emails ae
      LEFT JOIN users u ON LOWER(u.email) = LOWER(ae.email)
      LEFT JOIN departments d ON d.id = ae.department_id
      WHERE ae.account_type = 'STUDENT'
      ORDER BY ae.created_at DESC
    `),
    query(`SELECT id, name FROM departments WHERE status = 'active' ORDER BY name`),
  ]);

  return (
    <StudentsClient
      initialStudents={studentsResult.rows}
      departments={departmentsResult.rows}
    />
  );
}
