import { getSession } from '@/lib/auth';
import SettingsWorkspace from './settings-workspace';
import { redirect } from 'next/navigation';

export default async function SettingsPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/signin');
  return <SettingsWorkspace user={session.user} />;
}
