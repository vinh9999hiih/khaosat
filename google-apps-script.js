/**
 * ============================================================================
 * GOOGLE APPS SCRIPT WEBHOOK — KHẢO SÁT AI & TỰ HỌC LẬP TRÌNH SINH VIÊN CNTT
 * ============================================================================
 *
 * HƯỚNG DẪN KẾT NỐI GOOGLE SHEETS (GGSET) TRONG 1 PHÚT:
 * 1. Truy cập https://sheets.new để tạo một bảng tính Google Sheets mới.
 * 2. Vào menu: Tiện ích mở rộng (Extensions) -> Apps Script.
 * 3. Xóa toàn bộ code mẫu trong file `Code.gs` và dán toàn bộ nội dung file này vào.
 * 4. Nhấn Lưu (Ctrl + S).
 * 5. Nhấn nút "Triển khai" (Deploy) ở góc trên phải -> "Tùy chọn triển khai mới" (New deployment).
 * 6. Chọn loại (Select type): "Ứng dụng web" (Web app).
 *    - Mô tả (Description): IT AI Learning Survey Webhook
 *    - Thực thi dưới dạng (Execute as): "Tôi" (Me)
 *    - Ai có quyền truy cập (Who has access): "Bất kỳ ai" (Anyone)  <-- RẤT QUAN TRỌNG!
 * 7. Nhấn "Triển khai" (Deploy) -> Cấp quyền truy cập Google Sheets nếu được hỏi.
 * 8. Copy đường link "URL ứng dụng web" (có dạng https://script.google.com/macros/s/.../exec)
 *    rồi dán vào biến `DEFAULT_GOOGLE_SHEET_WEBHOOK` trong file `app.js` (hoặc trang `admin.html`).
 */

const SHEET_HEADERS = [
  "Mã Phiếu",
  "Thời Gian",
  "Họ Và Tên",
  "Năm Học",
  "Chuyên Ngành",
  "Nền Tảng Ban Đầu",
  "Tần Suất Dùng AI",
  "Công Cụ AI Sử Dụng",
  "Mục Đích / Lý Do",
  "Cách Tiếp Cận Bài Tập",
  "Lợi Ích: Hiểu Code Nhanh (1-5)",
  "Lợi Ích: Debug Nhanh (1-5)",
  "Lợi Ích: Tiết Kiệm Thời Gian (1-5)",
  "Lợi Ích: Tự Tin Tự Học (1-5)",
  "Rủi Ro: Copy-Paste Chưa Hiểu (1-5)",
  "Rủi Ro: Giảm Tư Duy Độc Lập (1-5)",
  "Rủi Ro: Lúng Túng Thiếu AI (1-5)",
  "Rủi Ro: Code Sai / Lười Đọc Docs (1-5)",
  "Mức Độ Phụ Thuộc Tự Đánh Giá (1-5)",
  "Ảnh Hưởng Tổng Thể",
  "Giải Pháp Đề Xuất",
  "Góp Ý Cá Nhân",
  "Sẵn Sàng Phỏng Vấn"
];

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("KetQuaKhaoSat") || ss.getActiveSheet();

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(SHEET_HEADERS);
    var headerRange = sheet.getRange(1, 1, 1, SHEET_HEADERS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#312e81");
    headerRange.setFontColor("#ffffff");
    headerRange.setWrap(true);
    headerRange.setVerticalAlignment("middle");
    sheet.setRowHeight(1, 38);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Nhận dữ liệu khảo sát gửi từ Website (POST)
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var sheet = getOrCreateSheet_();
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    var data = JSON.parse(raw);

    sheet.appendRow([
      data.id || "",
      data.timestamp || Utilities.formatDate(new Date(), "Asia/Ho_Chi_Minh", "dd/MM/yyyy HH:mm"),
      data.fullname || "Ẩn danh",
      data.academic_year || "",
      data.major || "",
      data.coding_baseline || "",
      data.ai_frequency || "",
      data.ai_tools || "",
      data.ai_purposes || "",
      data.problem_approach || "",
      data.benefit_understand || "",
      data.benefit_debug || "",
      data.benefit_productivity || "",
      data.benefit_motivation || "",
      data.risk_copy_paste || "",
      data.risk_thinking || "",
      data.risk_no_ai_anxiety || "",
      data.risk_hallucination || "",
      data.dependency_level || "",
      data.overall_impact || "",
      data.effective_solutions || "",
      data.suggestion || "",
      data.interview_consent || ""
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: "success", id: data.id || "" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Kiểm tra kết nối & đọc dữ liệu cho trang Quản trị (GET)
 * - Mở URL trực tiếp -> trả về trạng thái hoạt động
 * - Thêm ?action=read -> trả về toàn bộ danh sách phản hồi dạng JSON
 */
function doGet(e) {
  try {
    var sheet = getOrCreateSheet_();
    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : "ping";

    if (action === "read") {
      var values = sheet.getDataRange().getValues();
      var rows = [];

      for (var i = 1; i < values.length; i++) {
        var r = values[i];
        if (!r[0] && !r[1]) continue;
        rows.push({
          id: r[0],
          timestamp: r[1],
          fullname: r[2],
          academic_year: r[3],
          major: r[4],
          coding_baseline: r[5],
          ai_frequency: r[6],
          ai_tools: r[7],
          ai_purposes: r[8],
          problem_approach: r[9],
          benefit_understand: r[10],
          benefit_debug: r[11],
          benefit_productivity: r[12],
          benefit_motivation: r[13],
          risk_copy_paste: r[14],
          risk_thinking: r[15],
          risk_no_ai_anxiety: r[16],
          risk_hallucination: r[17],
          dependency_level: r[18],
          overall_impact: r[19],
          effective_solutions: r[20],
          suggestion: r[21],
          interview_consent: r[22]
        });
      }

      return ContentService
        .createTextOutput(JSON.stringify({ status: "success", total: rows.length, rows: rows }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        status: "ok",
        service: "IT AI Self-Learning Survey Webhook",
        total_rows: Math.max(0, sheet.getLastRow() - 1)
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
