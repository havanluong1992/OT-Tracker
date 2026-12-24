import { ensureSchema, getDatabaseUrl, jsonResponse } from '../lib/db.js';

export async function GET() {
    if (!getDatabaseUrl()) {
        return jsonResponse({
            ok: false,
            db: 'not_configured',
            error: 'DATABASE_URL chưa được cấu hình trên Vercel.'
        }, 503);
    }

    try {
        const sql = await ensureSchema();
        const rows = await sql`SELECT NOW() AS now`;
        return jsonResponse({
            ok: true,
            db: 'connected',
            serverTime: rows[0]?.now || new Date().toISOString()
        });
    } catch (error) {
        console.error('[GET /api/health] error:', error);
        return jsonResponse({
            ok: false,
            db: 'error',
            error: error.message || 'Cannot connect to Neon Postgres'
        }, 500);
    }
}
