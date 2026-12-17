import { getSession } from '@/lib/auth';

export function successResponse(data, status = 200) {
  return Response.json({ success: true, data }, { status });
}

export function errorResponse(message, status = 400) {
  return Response.json({ success: false, error: message }, { status });
}

export async function withAuth(handler) {
  const session = await getSession();
  if (!session?.user?.id) return errorResponse('Unauthorized', 401);
  if (session.user.status === 'suspended' || session.user.status === 'deactivated') {
    return errorResponse('Account is inactive', 403);
  }
  return handler(session);
}

export async function withAdmin(handler) {
  const session = await getSession();
  if (!session?.user?.id) return errorResponse('Unauthorized', 401);
  const isAdmin = session.user.roles?.includes('SUPER_ADMIN') ||
                  session.user.roles?.includes('PLATFORM_ADMIN');
  if (!isAdmin) return errorResponse('Admin access required', 403);
  return handler(session);
}

export function validateRequired(body, fields) {
  const missing = fields.filter(f => !body[f] && body[f] !== 0 && body[f] !== false);
  if (missing.length > 0) return `Missing required fields: ${missing.join(', ')}`;
  return null;
}

export function sanitizeInput(str) {
  if (typeof str !== 'string') return str;
  return str.trim().replace(/<[^>]*>/g, '');
}
