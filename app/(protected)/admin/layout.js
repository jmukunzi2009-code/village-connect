import { redirect } from 'next/navigation';
import { getSession, isAdmin } from '@/lib/auth';
import AdminShell from './admin-shell';

export default async function AdminLayout({ children }) {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/signin');
  if (!isAdmin(session)) redirect('/feed');

  return <AdminShell>{children}</AdminShell>;
}
