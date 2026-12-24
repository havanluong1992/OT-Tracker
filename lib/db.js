import { neon } from '@neondatabase/serverless';

let _sql = null;
let _schemaPromise = null;

export function getDatabaseUrl() {
    return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

export function getSql() {
    if (!_sql) {
        const url = getDatabaseUrl();
        if (!url) {
            throw new Error('DATABASE_URL is not configured. Please connect Neon Postgres in Vercel Storage.');
        }
        _sql = neon(url);
    }
    return _sql;
}

export async function ensureSchema() {
    const sql = getSql();
    if (!_schemaPromise) {
        _schemaPromise = (async () => {
            await sql`
                CREATE TABLE IF NOT EXISTS ot_logs (
                    date TEXT PRIMARY KEY,
                    timestamp BIGINT NOT NULL,
                    in_time TEXT,
                    out_time TEXT,
                    out_date TEXT,
                    ot_hours DOUBLE PRECISION DEFAULT 0,
                    ot_seg1 DOUBLE PRECISION DEFAULT 0,
                    ot_seg2 DOUBLE PRECISION DEFAULT 0,
                    ot_seg3 DOUBLE PRECISION DEFAULT 0,
                    ot_sunday DOUBLE PRECISION DEFAULT 0,
                    holiday_ot DOUBLE PRECISION DEFAULT 0,
                    meals INTEGER DEFAULT 0,
                    standard_hours DOUBLE PRECISION DEFAULT 0,
                    leave_days DOUBLE PRECISION DEFAULT 0,
                    leave_type TEXT DEFAULT 'annual',
                    holiday_days DOUBLE PRECISION DEFAULT 0,
                    location JSONB,
                    updated_at TIMESTAMPTZ DEFAULT NOW()
                )
            `;
            await sql`
                CREATE TABLE IF NOT EXISTS app_state (
                    key TEXT PRIMARY KEY,
                    value JSONB NOT NULL,
                    updated_at TIMESTAMPTZ DEFAULT NOW()
                )
            `;
        })().catch((err) => {
            _schemaPromise = null;
            throw err;
        });
    }
    await _schemaPromise;
    return sql;
}

export function rowToLog(row) {
    return {
        date: row.date,
        timestamp: Number(row.timestamp) || new Date(row.date).getTime(),
        inTime: row.in_time || '',
        outTime: row.out_time || '',
        outDate: row.out_date || row.date,
        otHours: Number(row.ot_hours) || 0,
        otSeg1: Number(row.ot_seg1) || 0,
        otSeg2: Number(row.ot_seg2) || 0,
        otSeg3: Number(row.ot_seg3) || 0,
        otSunday: Number(row.ot_sunday) || 0,
        holidayOt: Number(row.holiday_ot) || 0,
        meals: Number(row.meals) || 0,
        standardHours: Number(row.standard_hours) || 0,
        leaveDays: Number(row.leave_days) || 0,
        leaveType: row.leave_type || 'annual',
        holidayDays: Number(row.holiday_days) || 0,
        location: row.location || null
    };
}

export async function upsertLog(sql, log) {
    if (!log || !log.date) return;
    const timestamp = Number(log.timestamp) || new Date(log.date).getTime();
    const locationJson = log.location ? JSON.stringify(log.location) : null;

    await sql`
        INSERT INTO ot_logs (
            date, timestamp, in_time, out_time, out_date,
            ot_hours, ot_seg1, ot_seg2, ot_seg3, ot_sunday, holiday_ot,
            meals, standard_hours, leave_days, leave_type, holiday_days,
            location, updated_at
        ) VALUES (
            ${log.date},
            ${timestamp},
            ${log.inTime || null},
            ${log.outTime || null},
            ${log.outDate || log.date},
            ${Number(log.otHours) || 0},
            ${Number(log.otSeg1) || 0},
            ${Number(log.otSeg2) || 0},
            ${Number(log.otSeg3) || 0},
            ${Number(log.otSunday) || 0},
            ${Number(log.holidayOt) || 0},
            ${Math.round(Number(log.meals) || 0)},
            ${Number(log.standardHours) || 0},
            ${Number(log.leaveDays) || 0},
            ${log.leaveType || 'annual'},
            ${Number(log.holidayDays) || 0},
            ${locationJson}::jsonb,
            NOW()
        )
        ON CONFLICT (date) DO UPDATE SET
            timestamp = EXCLUDED.timestamp,
            in_time = EXCLUDED.in_time,
            out_time = EXCLUDED.out_time,
            out_date = EXCLUDED.out_date,
            ot_hours = EXCLUDED.ot_hours,
            ot_seg1 = EXCLUDED.ot_seg1,
            ot_seg2 = EXCLUDED.ot_seg2,
            ot_seg3 = EXCLUDED.ot_seg3,
            ot_sunday = EXCLUDED.ot_sunday,
            holiday_ot = EXCLUDED.holiday_ot,
            meals = EXCLUDED.meals,
            standard_hours = EXCLUDED.standard_hours,
            leave_days = EXCLUDED.leave_days,
            leave_type = EXCLUDED.leave_type,
            holiday_days = EXCLUDED.holiday_days,
            location = EXCLUDED.location,
            updated_at = NOW()
    `;
}

export async function upsertState(sql, key, value) {
    const valueJson = JSON.stringify(value ?? {});
    await sql`
        INSERT INTO app_state (key, value, updated_at)
        VALUES (${key}, ${valueJson}::jsonb, NOW())
        ON CONFLICT (key) DO UPDATE SET
            value = EXCLUDED.value,
            updated_at = NOW()
    `;
}

export function jsonResponse(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store, max-age=0'
        }
    });
}
