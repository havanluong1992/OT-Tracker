import { metric } from '@vercel/functions';
import { ensureSchema, upsertState, jsonResponse } from '../lib/db.js';

const ALLOWED_KEYS = new Set([
    'settings',
    'manual_used_leave',
    'manual_accrued_ot_leave',
    'manual_used_ot_leave'
]);

export async function PUT(request) {
    const startedAt = performance.now();
    try {
        const body = await request.json();
        const { key, value } = body || {};

        if (!key || !ALLOWED_KEYS.has(key)) {
            return jsonResponse({ ok: false, error: 'Invalid state key' }, 400);
        }

        const sql = await ensureSchema();
        await upsertState(sql, key, value ?? {});

        metric('ot_state.updates', 1, { key, outcome: 'success' });
        return jsonResponse({ ok: true, key });
    } catch (error) {
        console.error('[PUT /api/state] error:', error);
        metric('ot_state.updates', 1, { outcome: 'error' });
        return jsonResponse({ ok: false, error: error.message || 'Failed to update state' }, 500);
    } finally {
        metric('ot_state.duration_ms', performance.now() - startedAt);
    }
}
