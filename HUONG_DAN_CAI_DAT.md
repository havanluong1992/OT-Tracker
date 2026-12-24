# Hướng Dẫn Deploy Lên Vercel & Đồng Bộ Dữ Liệu Neon Postgres (Điện Thoại + PC)

Ứng dụng **OT Tracker** đã được nâng cấp để chạy trên **Vercel** và lưu trữ dữ liệu tập trung trên **Neon Postgres** (miễn phí). Mọi thao tác chấm công, nghỉ phép, cài đặt trên điện thoại sẽ tự động đồng bộ sang PC và ngược lại.

---

## Kiến Trúc Hoạt Động
- **Giao diện (Frontend)**: `index.html`, `style.css`, `script.js` — hoạt động offline-first (lưu tạm vào `localStorage` để mở tức thì) và tự động đồng bộ hai chiều với Neon qua các API của Vercel:
  - `GET /api/sync` & `POST /api/sync` — tải/đẩy toàn bộ dữ liệu
  - `PUT /api/logs` & `DELETE /api/logs` — lưu/xóa chấm công từng ngày
  - `PUT /api/state` — lưu cài đặt, phép năm và phép OT
  - `GET /api/health` — kiểm tra kết nối Neon Postgres
- **Cơ sở dữ liệu (Neon Postgres)**: Bảng `ot_logs` và `app_state` được **tự động khởi tạo** ngay lần truy cập đầu tiên (không cần chạy SQL thủ công).

---

## Cách 1: Deploy Nhanh Bằng Vercel CLI (Khuyên Dùng — Lấy Link Trong 2 Phút)

### Bước 1: Mở Terminal tại thư mục dự án
```powershell
cd C:\Users\admin\.gemini\antigravity\scratch\overtime_tracker
```

### Bước 2: Đăng nhập & liên kết dự án Vercel
```powershell
npx vercel login
npx vercel link
```
*(Chọn tạo project mới, ví dụ đặt tên `ot-tracker`.)*

### Bước 3: Thêm Neon Postgres trực tiếp từ Vercel Marketplace (Miễn phí)
```powershell
npx vercel integration add neon
```
*(Lệnh này sẽ tự động tạo database Neon miễn phí và tự gắn biến môi trường `DATABASE_URL` vào dự án Vercel của bạn.)*

> **Nếu bạn đã có sẵn database trên [neon.tech](https://neon.tech)**:
> Bạn có thể bỏ qua lệnh trên, copy **Connection String** từ Neon Dashboard và thêm vào Vercel bằng lệnh:
> ```powershell
> npx vercel env add DATABASE_URL production
> ```

### Bước 4: Deploy bản Production để lấy link
```powershell
npx vercel --prod
```
Sau vài giây, Vercel sẽ trả về đường link chính thức (ví dụ: `https://ot-tracker-xxxx.vercel.app`).

---

## Cách 2: Deploy Qua Giao Diện Web Vercel + GitHub

1. Đẩy thư mục `overtime_tracker` lên một repository GitHub (Private hoặc Public).
2. Vào [https://vercel.com/new](https://vercel.com/new) → **Import** repository đó → bấm **Deploy**.
3. Sau khi deploy xong, vào tab **Storage** trong dự án Vercel → chọn **Create Database** → chọn **Neon (Serverless Postgres)** → chọn gói Free → bấm **Connect to Project**.
4. Vào tab **Deployments** → bấm **Redeploy** ở bản deploy mới nhất để nhận biến môi trường `DATABASE_URL`.

---

## Kiểm Tra Kết Nối Neon
Mở đường link:
```text
https://<link-vercel-cua-ban>.vercel.app/api/health
```
Nếu thấy kết quả:
```json
{ "ok": true, "db": "connected", "serverTime": "..." }
```
là hệ thống đã kết nối Neon thành công! Khi vào trang chính, biểu tượng **đám mây** trên góc phải sẽ chuyển sang màu **xanh lá**.

---

## Cài Lên Điện Thoại & Xem Đồng Bộ Trên PC

1. **Trên PC**: Mở trực tiếp link Vercel bằng Chrome/Edge và lưu dấu trang (Bookmark).
2. **Trên iPhone (Safari)**:
   - Mở link Vercel → bấm nút **Chia sẻ** (mũi tên hướng lên) → chọn **Thêm vào MH chính** (Add to Home Screen).
3. **Trên Android (Chrome)**:
   - Mở link Vercel → bấm menu **3 chấm** góc trên phải → chọn **Cài đặt ứng dụng** hoặc **Thêm vào màn hình chính**.

### Mẹo Sử Dụng Đồng Bộ
- **Tự động cập nhật**: Khi bạn chấm công trên điện thoại rồi quay sang tab PC, app tự động tải dữ liệu mới nhất từ Neon. Bạn cũng có thể bấm biểu tượng **đám mây** ở góc trên để làm mới ngay lập tức.
- **Chuyển dữ liệu cũ từ bản cũ (nếu có)**:
  1. Ở bản mới, vào **Cài đặt (⚙️)** → **Sao lưu JSON / Nhập JSON**, hoặc dùng nút **Đẩy lên Cloud** nếu thiết bị đang có dữ liệu cục bộ cần đồng bộ lên Neon.
- **Xem dữ liệu trực tiếp trong Neon**: Vào Neon Console → mục **Tables** → xem bảng `ot_logs` để kiểm tra từng ngày công đã lưu.
