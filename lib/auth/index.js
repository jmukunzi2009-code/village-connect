import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireAuth() {
  const session = await getSession();
  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }
  if (session.user.status === 'suspended' || session.user.status === 'deactivated') {
    throw new Error('Account inactive');
  }
  return session;
}

export async function requireAdmin() {
  const session = await requireAuth();
  const isAdmin = session.user.roles?.includes('SUPER_ADMIN') ||
                  session.user.roles?.includes('PLATFORM_ADMIN');
  if (!isAdmin) {
    throw new Error('Admin access required');
  }
  return session;
}

export async function requireSuperAdmin() {
  const session = await requireAuth();
  if (!session.user.roles?.includes('SUPER_ADMIN')) {
    throw new Error('Super Admin access required');
  }
  return session;
}

export function hasPermission(session, permissionName) {
  if (!session?.user?.permissions) return false;
  if (session.user.roles?.includes('SUPER_ADMIN')) return true;
  return session.user.permissions.includes(permissionName);
}

export function hasRole(session, roleName) {
  if (!session?.user?.roles) return false;
  return session.user.roles.includes(roleName);
}

export function isSuperAdmin(session) {
  return hasRole(session, 'SUPER_ADMIN');
}

export function isAdmin(session) {
  return hasRole(session, 'SUPER_ADMIN') || hasRole(session, 'PLATFORM_ADMIN');
}
