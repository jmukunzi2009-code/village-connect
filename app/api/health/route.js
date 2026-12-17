import { query } from '@/lib/db/db';

export async function GET() {
  try {
    const result = await query('SELECT 1 as ok');
    return Response.json({
      status: 'healthy',
      database: result.rows[0]?.ok === 1 ? 'connected' : 'error',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json({
      status: 'unhealthy',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    }, { status: 503 });
  }
}
