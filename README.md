# 💻 Website Khảo Sát: Ảnh Hưởng Của Công Cụ AI Đến Khả Năng Tự Học Lập Trình (Sinh Viên CNTT)

Website khảo sát nghiên cứu khoa học được thiết kế chuyên biệt cho đề tài sinh viên ngành **Công nghệ thông tin**, tích hợp đồng bộ dữ liệu trực tiếp về **Google Sheets (ggset)**, có trang **Thống kê & Xuất CSV/Excel** riêng cho nhóm nghiên cứu và tối ưu sẵn để đăng lên **GitHub Pages** miễn phí.

---

## 🎯 Bám Sát 4 Mục Tiêu Nghiên Cứu

| Phần trên Web | Mục tiêu nghiên cứu tương ứng | Nội dung câu hỏi chính |
| :--- | :--- | :--- |
| **Phần 1** | Phân loại mẫu khảo sát | Năm học, chuyên ngành CNTT, nền tảng lập trình ban đầu |
| **Phần 2** | **Mục tiêu 1:** Thực trạng sử dụng AI | Tần suất dùng AI, công cụ (ChatGPT, Gemini, Copilot, Claude, Cursor…), mục đích & cách tiếp cận bài tập (tự phân nhánh nếu chưa từng dùng) |
| **Phần 3** | **Mục tiêu 2 & 3:** Lợi ích & Nguy cơ phụ thuộc | Thang đo Likert 1–5 đánh giá lợi ích (hiểu code, debug, năng suất, tự tin) và rủi ro (copy-paste, giảm tư duy, lúng túng khi thiếu AI, code sai), mức độ phụ thuộc & tác động tổng thể |
| **Phần 4** | **Mục tiêu 4:** Giải pháp & Phỏng vấn sâu | Đề xuất giải pháp dùng AI hợp lý, chia sẻ cá nhân, đăng ký phỏng vấn ngắn 5–10 phút |

---

## 📊 Bước 1: Kết Nối Google Sheets (`ggset`) Để Nhận Dữ Liệu Tự Động

1. Mở một trang Google Sheets mới tại [https://sheets.new](https://sheets.new).
2. Trên thanh menu, chọn **Tiện ích mở rộng (Extensions)** → **Apps Script**.
3. Xóa hết code mặc định trong file `Code.gs`, mở file **`google-apps-script.js`** trong thư mục này, copy toàn bộ và dán vào. Nhấn **Lưu (Ctrl + S)**.
4. Nhấn nút **Triển khai (Deploy)** ở góc trên bên phải → **Tùy chọn triển khai mới (New deployment)**:
   - Chọn loại (Select type): **Ứng dụng web (Web app)**
   - Thực thi dưới dạng (Execute as): **Tôi (Me)**
   - Ai có quyền truy cập (Who has access): **Bất kỳ ai (Anyone)** *(bắt buộc để trang web gửi dữ liệu vào được)*
5. Nhấn **Triển khai (Deploy)**, cấp quyền Google nếu được hỏi, rồi copy **URL ứng dụng web** (`https://script.google.com/macros/s/.../exec`).
6. Mở file **`app.js`**, dán đường link đó vào dòng 10:
   ```js
   const DEFAULT_GOOGLE_SHEET_WEBHOOK = "https://script.google.com/macros/s/.../exec";
   ```
   *(Hoặc mở `admin.html` để test kết nối & lấy sẵn đoạn code copy trong 1 click!)*

---

## 🚀 Bước 2: Đẩy Lên GitHub & Bật GitHub Pages (Lấy Link Online Miễn Phí)

### Cách 1: Chạy file tự động `push_to_github.bat` (Windows)
1. Vào [https://github.com/new](https://github.com/new) tạo một Repository mới chế độ **Public** (ví dụ: `ai-coding-survey`).
2. Copy link HTTPS của repo (ví dụ: `https://github.com/tai-khoan/ai-coding-survey.git`).
3. Nhấp đúp file **`push_to_github.bat`**, dán link repo và nhấn **Enter**.

### Cách 2: Dùng lệnh Git
```bash
git branch -M main
git add .
git commit -m "Cap nhat link Google Sheets Webhook"
git remote add origin https://github.com/<tai-khoan>/<ten-repo>.git
git push -u origin main
```

### Bật GitHub Pages để nhận link khảo sát
1. Vào Repository trên GitHub → chọn tab **Settings** → mục **Pages** ở cột trái.
2. Tại **Build and deployment → Branch**, chọn nhánh **`main`** và thư mục **`/(root)`**, nhấn **Save**.
3. Đợi 1–2 phút, truy cập link web online của bạn tại:
   `https://<tai-khoan>.github.io/<ten-repo>/`

---

## 📈 Trang Quản Trị & Xuất Dữ Liệu (`admin.html`)

- Ở cuối trang khảo sát có liên kết nhỏ **Quản trị & Kết nối Google Sheets** (`admin.html`) dành riêng cho nhóm nghiên cứu:
  - Xem biểu đồ thống kê (Chart.js) trực tiếp từ trình duyệt hoặc tải về từ Google Sheets.
  - Kiểm tra kết nối & đồng bộ lại các phiếu lưu tạm.
  - **Xuất CSV / Excel (UTF-8 BOM)** (23 cột đầy đủ, không lỗi font tiếng Việt) hoặc **Xuất JSON** để đưa vào Excel / Google Sheets / SPSS phân tích số liệu.
