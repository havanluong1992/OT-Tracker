import { metric } from '@vercel/functions';
import { ensureSchema, rowToLog, upsertLog, upsertState, jsonResponse } from '../lib/db.js';

export async function GET() {
    const startedAt = performance.now();
    try {
        const sql = await ensureSchema();
        const [logRows, stateRows] = await Promise.all([
            sql`SELECT * FROM ot_logs ORDER BY date DESC`,
            sql`SELECT key, value FROM app_state`
        ]);

        const logs = {};
        for (const row of logRows) {
            logs[row.date] = rowToLog(row);
        }

        const stateMap = {};
        for (const row of stateRows) {
            stateMap[row.key] = row.value;
        }

        metric('ot_sync.requests', 1, { method: 'GET', outcome: 'success' });
        return jsonResponse({
            ok: true,
            logs,
            settings: stateMap.settings || null,
            manualUsedLeave: stateMap.manual_used_leave || null,
            manualAccruedOtLeave: stateMap.manual_accrued_ot_leave || null,
            manualUsedOtLeave: stateMap.manual_used_ot_leave || null,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        console.error('[GET /api/sync] error:', error);
        metric('ot_sync.requests', 1, { method: 'GET', outcome: 'error' });
        return jsonResponse({ ok: false, error: error.message || 'Database sync error' }, 500);
    } finally {
        metric('ot_sync.duration_ms', performance.now() - startedAt, { method: 'GET' });
    }
}

export async function POST(request) {
    const startedAt = performance.now();
    try {
        const body = await request.json();
        const sql = await ensureSchema();

        if (body.replaceLogs && body.logs && typeof body.logs === 'object') {
            await sql`DELETE FROM ot_logs`;
        }

        if (body.logs && typeof body.logs === 'object') {
            const entries = Object.values(body.logs);
            for (const log of entries) {
                await upsertLog(sql, log);
            }
        }

        if (body.settings && typeof body.settings === 'object') {
            await upsertState(sql, 'settings', body.settings);
        }
        if (body.manualUsedLeave && typeof body.manualUsedLeave === 'object') {
            await upsertState(sql, 'manual_used_leave', body.manualUsedLeave);
        }
        if (body.manualAccruedOtLeave && typeof body.manualAccruedOtLeave === 'object') {
            await upsertState(sql, 'manual_accrued_ot_leave', body.manualAccruedOtLeave);
        }
        if (body.manualUsedOtLeave && typeof body.manualUsedOtLeave === 'object') {
            await upsertState(sql, 'manual_used_ot_leave', body.manualUsedOtLeave);
        }

        metric('ot_sync.requests', 1, { method: 'POST', outcome: 'success' });
        return jsonResponse({ ok: true, serverTime: new Date().toISOString() });
    } catch (error) {
        console.error('[POST /api/sync] error:', error);
        metric('ot_sync.requests', 1, { method: 'POST', outcome: 'error' });
        return jsonResponse({ ok: false, error: error.message || 'Database sync error' }, 500);
    } finally {
        metric('ot_sync.duration_ms', performance.now() - startedAt, { method: 'POST' });
    }
}
