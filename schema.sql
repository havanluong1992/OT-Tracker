-- Bảng lưu lịch sử chấm công & OT theo từng ngày
-- Lưu ý: API sẽ tự động chạy câu lệnh này khi khởi động lần đầu, bạn không cần chạy thủ công.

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
);

-- Bảng lưu cài đặt và dữ liệu phép năm / phép OT chỉnh sửa thủ công
CREATE TABLE IF NOT EXISTS app_state (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
