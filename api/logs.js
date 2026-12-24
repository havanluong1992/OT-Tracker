import { metric } from '@vercel/functions';
import { ensureSchema, upsertLog, jsonResponse } from '../lib/db.js';

export async function PUT(request) {
    const startedAt = performance.now();
    try {
        const log = await request.json();
        if (!log || !log.date || typeof log.date !== 'string') {
            return jsonResponse({ ok: false, error: 'Missing valid log date' }, 400);
        }

        const sql = await ensureSchema();
        await upsertLog(sql, log);

        metric('ot_logs.mutations', 1, { action: 'upsert', outcome: 'success' });
        return jsonResponse({ ok: true, date: log.date });
    } catch (error) {
        console.error('[PUT /api/logs] error:', error);
        metric('ot_logs.mutations', 1, { action: 'upsert', outcome: 'error' });
        return jsonResponse({ ok: false, error: error.message || 'Failed to save log' }, 500);
    } finally {
        metric('ot_logs.duration_ms', performance.now() - startedAt, { action: 'upsert' });
    }
}

export async function DELETE(request) {
    const startedAt = performance.now();
    try {
        const url = new URL(request.url);
        let date = url.searchParams.get('date');

        if (!date) {
            try {
                const body = await request.json();
                date = body?.date;
            } catch {
                // Ignore empty body
            }
        }

        if (!date || typeof date !== 'string') {
            return jsonResponse({ ok: false, error: 'Missing date parameter' }, 400);
        }

        const sql = await ensureSchema();
        await sql`DELETE FROM ot_logs WHERE date = ${date}`;

        metric('ot_logs.mutations', 1, { action: 'delete', outcome: 'success' });
        return jsonResponse({ ok: true, deleted: date });
    } catch (error) {
        console.error('[DELETE /api/logs] error:', error);
        metric('ot_logs.mutations', 1, { action: 'delete', outcome: 'error' });
        return jsonResponse({ ok: false, error: error.message || 'Failed to delete log' }, 500);
    } finally {
        metric('ot_logs.duration_ms', performance.now() - startedAt, { action: 'delete' });
    }
}
