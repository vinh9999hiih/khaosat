/**
 * Password-protected Researcher Analytics Dashboard & CSV/JSON Export
 * Reuses STORAGE_RESPONSES_KEY and getActiveWebhookUrl() from app.js
 */

// SHA-256 hash of default admin password ("admin2026")
// Để đổi mật khẩu, thay mã SHA-256 của mật khẩu mới vào hằng số dưới đây.
const ADMIN_PASSWORD_HASH = "6051fc84a7a0d74c225fb18a496b09952da5642e60723ecae543298edd7d82d6";
const ADMIN_SESSION_KEY = "ai_survey_admin_unlocked";

let currentDataSource = "local"; // 'local' | 'remote'
let remoteRowsCache = [];
const chartInstances = {};

document.addEventListener("DOMContentLoaded", () => {
  if (isAdminUnlocked()) {
    revealAdminDashboard();
  } else {
    showLockScreen();
  }
});

/**
 * Pure-JS SHA-256 (works reliably on https://, localhost, and file://)
 */
function sha256Hex(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = "";
  const words = [];

  const utf8 = unescape(encodeURIComponent(ascii));
  const asciiBitLength = utf8.length * 8;

  let hash = sha256Hex.h || [];
  let k = sha256Hex.k || [];
  let primeCounter = k.length;
  const isComposite = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  sha256Hex.h = hash;
  sha256Hex.k = k;
  hash = hash.slice(0, 8);

  const padded = utf8 + "\x80";
  let paddedStr = padded;
  while ((paddedStr.length % 64) - 56) paddedStr += "\x00";

  for (let i = 0; i < paddedStr.length; i++) {
    const j = paddedStr.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length;) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? "0" : "") + b.toString(16);
    }
  }
  return result;
}

function isAdminUnlocked() {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === "1";
  } catch (e) {
    return false;
  }
}

function showLockScreen() {
  document.getElementById("admin-lock-screen").classList.remove("hidden");
  document.getElementById("admin-dashboard").classList.add("hidden");
  document.getElementById("btn-lock-admin").classList.add("hidden");
  const pwdInput = document.getElementById("admin-password-input");
  if (pwdInput) {
    pwdInput.value = "";
    pwdInput.focus();
  }
}

function revealAdminDashboard() {
  document.getElementById("admin-lock-screen").classList.add("hidden");
  document.getElementById("admin-dashboard").classList.remove("hidden");
  document.getElementById("btn-lock-admin").classList.remove("hidden");
  document.getElementById("admin-login-error").classList.add("hidden");
  renderDashboard();
}

function attemptAdminLogin() {
  const pwdInput = document.getElementById("admin-password-input");
  const errEl = document.getElementById("admin-login-error");
  const entered = pwdInput ? pwdInput.value : "";

  if (sha256Hex(entered) === ADMIN_PASSWORD_HASH) {
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
    } catch (e) {}
    revealAdminDashboard();
  } else {
    errEl.classList.remove("hidden");
    if (pwdInput) {
      pwdInput.select();
      pwdInput.focus();
    }
  }
}

function logoutAdmin() {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch (e) {}
  showLockScreen();
}

function togglePasswordVisibility() {
  const pwdInput = document.getElementById("admin-password-input");
  const icon = document.getElementById("password-eye-icon");
  if (!pwdInput || !icon) return;

  if (pwdInput.type === "password") {
    pwdInput.type = "text";
    icon.className = "fa-regular fa-eye-slash";
  } else {
    pwdInput.type = "password";
    icon.className = "fa-regular fa-eye";
  }
}

function showAdminStatus(type, message) {
  const el = document.getElementById("admin-status-banner");
  if (!el) return;
  el.classList.remove("hidden");
  if (type === "success") {
    el.className = "rounded-2xl px-4 py-3 text-xs sm:text-sm bg-emerald-50 text-emerald-800 border border-emerald-200";
  } else if (type === "error") {
    el.className = "rounded-2xl px-4 py-3 text-xs sm:text-sm bg-red-50 text-red-800 border border-red-200";
  } else {
    el.className = "rounded-2xl px-4 py-3 text-xs sm:text-sm bg-indigo-50 text-indigo-800 border border-indigo-200";
  }
  el.innerHTML = message;
}

async function loadRemoteResponses() {
  if (!isAdminUnlocked()) return;

  const url = getActiveWebhookUrl();
  if (!url) {
    showAdminStatus("error", "Chưa cấu hình endpoint đồng bộ trực tuyến trong hệ thống.");
    return;
  }

  showAdminStatus("info", '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Đang tải dữ liệu trực tuyến từ máy chủ...');

  try {
    const separator = url.includes("?") ? "&" : "?";
    const res = await fetch(`${url}${separator}action=read&t=${Date.now()}`);
    const json = await res.json();
    if (json && json.status === "success" && Array.isArray(json.rows)) {
      remoteRowsCache = json.rows.slice().reverse();
      switchDataSource("remote");
      showAdminStatus("success", `Đã tải thành công <strong>${remoteRowsCache.length}</strong> phản hồi mới nhất từ hệ thống.`);
    } else {
      showAdminStatus("error", "Không đọc được dữ liệu từ máy chủ.");
    }
  } catch (err) {
    showAdminStatus("error", "Không thể kết nối tải dữ liệu trực tuyến. Vui lòng thử lại sau.");
  }
}

async function syncUnsyncedLocalRows() {
  if (!isAdminUnlocked()) return;

  const url = getActiveWebhookUrl();
  if (!url) {
    showAdminStatus("error", "Chưa cấu hình endpoint đồng bộ trong hệ thống.");
    return;
  }

  const localRows = getLocalResponses();
  const pending = localRows.filter((r) => !r.synced_to_sheet);
  if (pending.length === 0) {
    showAdminStatus("info", "Không có phiếu lưu tạm nào đang chờ đồng bộ.");
    return;
  }

  showAdminStatus("info", `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Đang đẩy ${pending.length} phiếu lưu tạm lên máy chủ...`);

  for (const row of pending.slice().reverse()) {
    try {
      await fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(row)
      });
      row.synced_to_sheet = true;
    } catch (e) {}
  }

  localStorage.setItem(STORAGE_RESPONSES_KEY, JSON.stringify(localRows));
  showAdminStatus("success", `Đã đồng bộ xong <strong>${pending.length}</strong> phiếu lưu tạm!`);
}

function getLocalResponses() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_RESPONSES_KEY) || "[]");
  } catch (e) {
    return [];
  }
}

function switchDataSource(source) {
  currentDataSource = source;
  const btnLocal = document.getElementById("btn-source-local");
  const btnRemote = document.getElementById("btn-source-remote");

  if (source === "remote") {
    btnRemote.className = "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white transition cursor-pointer";
    btnLocal.className = "px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer";
    document.getElementById("kpi-source-label").innerText = "Nguồn: Trực tuyến";
  } else {
    btnLocal.className = "px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white transition cursor-pointer";
    btnRemote.className = "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer";
    document.getElementById("kpi-source-label").innerText = "Nguồn: Cục bộ";
  }
  renderDashboard();
}

function getActiveDataset() {
  return currentDataSource === "remote" ? remoteRowsCache : getLocalResponses();
}

function toNum(v) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

function meanOf(nums) {
  const valid = nums.filter((n) => n !== null);
  if (valid.length === 0) return 0;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

function renderDashboard() {
  if (!isAdminUnlocked()) return;

  const allRows = getActiveDataset();
  const yearFilter = document.getElementById("filter-year")?.value || "";
  const searchFilter = (document.getElementById("filter-search")?.value || "").trim().toLowerCase();

  const filtered = allRows.filter((row) => {
    if (yearFilter && row.academic_year !== yearFilter) return false;
    if (searchFilter) {
      const hay = [
        row.id,
        row.fullname,
        row.major,
        row.ai_tools,
        row.overall_impact,
        row.suggestion
      ].join(" ").toLowerCase();
      if (!hay.includes(searchFilter)) return false;
    }
    return true;
  });

  document.getElementById("kpi-total").innerText = allRows.length;

  const regularCount = allRows.filter((r) =>
    String(r.ai_frequency || "").includes("Thường xuyên") ||
    String(r.ai_frequency || "").includes("Khá thường xuyên")
  ).length;
  const regRate = allRows.length ? Math.round((regularCount / allRows.length) * 100) : 0;
  document.getElementById("kpi-regular-rate").innerText = `${regRate}%`;

  const benefitAvgs = allRows.map((r) =>
    meanOf([
      toNum(r.benefit_understand),
      toNum(r.benefit_debug),
      toNum(r.benefit_productivity),
      toNum(r.benefit_motivation)
    ])
  ).filter((x) => x > 0);

  const riskAvgs = allRows.map((r) =>
    meanOf([
      toNum(r.risk_copy_paste),
      toNum(r.risk_thinking),
      toNum(r.risk_no_ai_anxiety),
      toNum(r.risk_hallucination)
    ])
  ).filter((x) => x > 0);

  document.getElementById("kpi-benefit-avg").innerText = benefitAvgs.length
    ? meanOf(benefitAvgs).toFixed(2)
    : "0.0";
  document.getElementById("kpi-risk-avg").innerText = riskAvgs.length
    ? meanOf(riskAvgs).toFixed(2)
    : "0.0";

  renderTable(filtered);
  renderCharts(allRows);
}

function renderTable(rows) {
  const tbody = document.getElementById("responses-tbody");
  if (!tbody) return;

  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">Chưa có phiếu khảo sát phù hợp.</td></tr>';
    return;
  }

  tbody.innerHTML = rows.map((r) => {
    const bAvg = meanOf([
      toNum(r.benefit_understand),
      toNum(r.benefit_debug),
      toNum(r.benefit_productivity),
      toNum(r.benefit_motivation)
    ]);
    const dep = r.dependency_level || "-";

    return `
      <tr class="hover:bg-slate-50/80 transition">
        <td class="px-3.5 py-3 align-top">
          <div class="font-mono font-bold text-indigo-700">${escapeHtml(r.id)}</div>
          <div class="text-[11px] text-slate-400">${escapeHtml(r.timestamp)}</div>
        </td>
        <td class="px-3.5 py-3 align-top">
          <div class="font-semibold text-slate-800">${escapeHtml(r.fullname || "Ẩn danh")}</div>
          <div class="text-[11px] text-slate-500">${escapeHtml(r.academic_year)} · ${escapeHtml(r.major)}</div>
        </td>
        <td class="px-3.5 py-3 align-top max-w-[220px]">
          <div class="font-medium text-slate-700">${escapeHtml(r.ai_frequency)}</div>
          <div class="text-[11px] text-slate-500 truncate" title="${escapeHtml(r.ai_tools)}">${escapeHtml(r.ai_tools)}</div>
        </td>
        <td class="px-3.5 py-3 align-top font-mono font-bold text-emerald-700">
          ${bAvg > 0 ? bAvg.toFixed(1) + " / 5" : "-"}
        </td>
        <td class="px-3.5 py-3 align-top font-mono font-bold text-amber-700">
          ${dep !== "-" ? escapeHtml(dep) + " / 5" : "-"}
        </td>
        <td class="px-3.5 py-3 align-top text-slate-700">
          ${escapeHtml(r.overall_impact)}
        </td>
      </tr>
    `;
  }).join("");
}

function renderCharts(rows) {
  if (typeof Chart === "undefined") return;

  const toolCounts = {};
  rows.forEach((r) => {
    String(r.ai_tools || "")
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s && s !== "Không sử dụng")
      .forEach((tool) => {
        toolCounts[tool] = (toolCounts[tool] || 0) + 1;
      });
  });
  const toolEntries = Object.entries(toolCounts).sort((a, b) => b[1] - a[1]);

  drawChart("chart-tools", "bar", {
    labels: toolEntries.length ? toolEntries.map((e) => e[0]) : ["Chưa có dữ liệu"],
    datasets: [{
      label: "Số sinh viên sử dụng",
      data: toolEntries.length ? toolEntries.map((e) => e[1]) : [0],
      backgroundColor: "#4f46e5",
      borderRadius: 8
    }]
  }, { indexAxis: "y", plugins: { legend: { display: false } } });

  const likertLabels = [
    "Hiểu code nhanh",
    "Debug nhanh",
    "Tiết kiệm T.gian",
    "Tự tin tự học",
    "Copy chưa hiểu",
    "Giảm tư duy",
    "Lúng túng thiếu AI",
    "Code sai / docs"
  ];
  const likertKeys = [
    "benefit_understand",
    "benefit_debug",
    "benefit_productivity",
    "benefit_motivation",
    "risk_copy_paste",
    "risk_thinking",
    "risk_no_ai_anxiety",
    "risk_hallucination"
  ];
  const likertScores = likertKeys.map((k) => Number(meanOf(rows.map((r) => toNum(r[k]))).toFixed(2)));

  drawChart("chart-likert", "bar", {
    labels: likertLabels,
    datasets: [{
      label: "Điểm TB (1-5)",
      data: likertScores,
      backgroundColor: likertKeys.map((k) => k.startsWith("benefit") ? "#10b981" : "#f59e0b"),
      borderRadius: 6
    }]
  }, {
    scales: { y: { min: 0, max: 5 } },
    plugins: { legend: { display: false } }
  });

  const impactCounts = {};
  rows.forEach((r) => {
    const val = r.overall_impact || "Chưa rõ";
    impactCounts[val] = (impactCounts[val] || 0) + 1;
  });
  const impactLabels = Object.keys(impactCounts);

  drawChart("chart-impact", "doughnut", {
    labels: impactLabels.length ? impactLabels : ["Chưa có dữ liệu"],
    datasets: [{
      data: impactLabels.length ? Object.values(impactCounts) : [1],
      backgroundColor: impactLabels.length
        ? ["#10b981", "#06b6d4", "#94a3b8", "#f43f5e"]
        : ["#e2e8f0"]
    }]
  }, { plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } } } });

  const solCounts = {};
  rows.forEach((r) => {
    String(r.effective_solutions || "")
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((sol) => {
        const shortLabel = sol.length > 36 ? sol.slice(0, 36) + "…" : sol;
        solCounts[shortLabel] = (solCounts[shortLabel] || 0) + 1;
      });
  });
  const solEntries = Object.entries(solCounts).sort((a, b) => b[1] - a[1]);

  drawChart("chart-solutions", "bar", {
    labels: solEntries.length ? solEntries.map((e) => e[0]) : ["Chưa có dữ liệu"],
    datasets: [{
      label: "Lượt đồng tình",
      data: solEntries.length ? solEntries.map((e) => e[1]) : [0],
      backgroundColor: "#7c3aed",
      borderRadius: 8
    }]
  }, { indexAxis: "y", plugins: { legend: { display: false } } });
}

function drawChart(canvasId, type, data, extraOptions = {}) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  if (chartInstances[canvasId]) {
    chartInstances[canvasId].destroy();
  }

  chartInstances[canvasId] = new Chart(ctx, {
    type,
    data,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      ...extraOptions
    }
  });
}

function exportToCSV() {
  if (!isAdminUnlocked()) return;
  const rows = getActiveDataset();
  if (rows.length === 0) {
    alert("Chưa có dữ liệu để xuất file CSV.");
    return;
  }

  const headers = [
    "Mã Phiếu", "Thời Gian", "Họ Và Tên", "Năm Học", "Chuyên Ngành",
    "Nền Tảng Ban Đầu", "Tần Suất Dùng AI", "Công Cụ AI", "Mục Đích / Lý Do",
    "Cách Tiếp Cận Bài Tập", "Lợi Ích: Hiểu Code", "Lợi Ích: Debug",
    "Lợi Ích: Tiết Kiệm T.Gian", "Lợi Ích: Tự Tin Tự Học",
    "Rủi Ro: Copy-Paste", "Rủi Ro: Giảm Tư Duy", "Rủi Ro: Lúng Túng Thiếu AI",
    "Rủi Ro: Code Sai / Docs", "Mức Độ Phụ Thuộc", "Ảnh Hưởng Tổng Thể",
    "Giải Pháp Đề Xuất", "Góp Ý Cá Nhân", "Phỏng Vấn"
  ];

  const keys = [
    "id", "timestamp", "fullname", "academic_year", "major",
    "coding_baseline", "ai_frequency", "ai_tools", "ai_purposes",
    "problem_approach", "benefit_understand", "benefit_debug",
    "benefit_productivity", "benefit_motivation",
    "risk_copy_paste", "risk_thinking", "risk_no_ai_anxiety",
    "risk_hallucination", "dependency_level", "overall_impact",
    "effective_solutions", "suggestion", "interview_consent"
  ];

  const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

  const csvLines = [
    headers.map(escapeCsv).join(","),
    ...rows.map((r) => keys.map((k) => escapeCsv(r[k])).join(","))
  ];

  const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, `khao_sat_ai_lap_trinh_${new Date().toISOString().slice(0, 10)}.csv`);
}

function exportToJSON() {
  if (!isAdminUnlocked()) return;
  const rows = getActiveDataset();
  if (rows.length === 0) {
    alert("Chưa có dữ liệu để xuất JSON.");
    return;
  }
  const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json;charset=utf-8;" });
  downloadBlob(blob, `khao_sat_ai_lap_trinh_${new Date().toISOString().slice(0, 10)}.json`);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function generateMockResponses() {
  if (!isAdminUnlocked()) return;

  const years = ["Năm 1", "Năm 2", "Năm 3", "Năm 4 / Năm cuối"];
  const majors = ["Kỹ thuật phần mềm / Web & Mobile", "Khoa học dữ liệu / AI", "An toàn thông tin / Mạng máy tính", "Hệ thống thông tin / CNTT chung"];
  const baselines = ["Mới bắt đầu", "Trung bình", "Khá", "Tốt / Thành thạo"];
  const freqs = ["Thường xuyên (hầu như mỗi ngày)", "Khá thường xuyên (vài lần/tuần)", "Thỉnh thoảng / Hiếm khi"];
  const toolsPool = ["ChatGPT", "Google Gemini", "GitHub Copilot", "Claude", "Cursor / Windsurf / AI IDE"];
  const impacts = [
    "Tích cực rõ rệt (học nhanh & hiểu sâu)",
    "Tích cực nhưng dễ hổng kiến thức nền",
    "Trung lập (không thay đổi nhiều)",
    "Tiêu cực (giảm khả năng tự code)"
  ];
  const solutionsPool = [
    "Tự suy nghĩ & code trước 15-30 phút rồi mới hỏi AI",
    "Yêu cầu AI giải thích nguyên lý từng dòng code",
    "Không copy-paste, tự gõ lại và tự test",
    "Dùng AI để review code và gợi ý edge-case"
  ];

  const existing = getLocalResponses();
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const pickMulti = (arr, min, max) => {
    const count = Math.floor(Math.random() * (max - min + 1)) + min;
    return arr.slice().sort(() => 0.5 - Math.random()).slice(0, count).join("; ");
  };

  for (let i = 0; i < 10; i++) {
    existing.unshift({
      id: "DEMO-" + Math.random().toString(36).substring(2, 7).toUpperCase(),
      timestamp: new Date().toLocaleDateString("vi-VN") + " " + new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      fullname: `Sinh viên mẫu #${existing.length + 1}`,
      academic_year: pick(years),
      major: pick(majors),
      coding_baseline: pick(baselines),
      ai_frequency: pick(freqs),
      ai_tools: pickMulti(toolsPool, 1, 3),
      ai_purposes: "Giải thích code & thuật toán; Tìm và sửa lỗi (Debug)",
      problem_approach: "Tự suy nghĩ & code trước, bí mới hỏi AI",
      benefit_understand: String(4 + Math.floor(Math.random() * 2)),
      benefit_debug: String(4 + Math.floor(Math.random() * 2)),
      benefit_productivity: String(3 + Math.floor(Math.random() * 3)),
      benefit_motivation: String(3 + Math.floor(Math.random() * 3)),
      risk_copy_paste: String(2 + Math.floor(Math.random() * 4)),
      risk_thinking: String(2 + Math.floor(Math.random() * 4)),
      risk_no_ai_anxiety: String(2 + Math.floor(Math.random() * 4)),
      risk_hallucination: String(2 + Math.floor(Math.random() * 3)),
      dependency_level: String(2 + Math.floor(Math.random() * 4)),
      overall_impact: pick(impacts),
      effective_solutions: pickMulti(solutionsPool, 2, 3),
      suggestion: "Nên tự viết giải thuật trước rồi mới hỏi AI tối ưu.",
      interview_consent: "Không",
      synced_to_sheet: false
    });
  }

  localStorage.setItem(STORAGE_RESPONSES_KEY, JSON.stringify(existing));
  switchDataSource("local");
}

function clearLocalResponses() {
  if (!isAdminUnlocked()) return;
  if (!confirm("Xóa toàn bộ dữ liệu khảo sát đang lưu tạm trên trình duyệt này?")) return;
  localStorage.removeItem(STORAGE_RESPONSES_KEY);
  if (currentDataSource === "local") renderDashboard();
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
