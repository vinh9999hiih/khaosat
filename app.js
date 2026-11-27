/**
 * IT AI Self-Learning Survey Application
 * Handles 4-step validation, conditional branching, Likert ratings,
 * local backup, and automatic Google Sheets (Apps Script Webhook) sync.
 */

// ============================================================================
// 🔗 CẤU HÌNH GOOGLE SHEETS WEBHOOK (SAU KHI DEPLOY APPS SCRIPT)
// Dán URL Web App từ Google Apps Script vào giữa dấu ngoặc kép bên dưới,
// sau đó commit & push lên GitHub để mọi người gửi phiếu đều tự đổ về Google Sheets!
// ============================================================================
const DEFAULT_GOOGLE_SHEET_WEBHOOK = "https://script.google.com/macros/s/AKfycbw3Z7gwu8pTlO_zWohrmgKitJaXzwzknzGnACpLdSQu9InEz5xaI1fzBinD0gXQI5lLPQ/exec";

const STORAGE_RESPONSES_KEY = "ai_coding_survey_responses";
const STORAGE_WEBHOOK_KEY = "ai_coding_survey_webhook_url";

const state = {
  currentStep: 1,
  isNonUser: false
};

document.addEventListener("DOMContentLoaded", () => {
  initChoiceCardVisuals();
  initLikertButtons();
  initFrequencyBranching();
  initInterviewToggle();
});

/**
 * Resolve active Google Sheet Webhook URL:
 * 1) DEFAULT_GOOGLE_SHEET_WEBHOOK (for deployed GitHub Pages)
 * 2) URL query ?webhook=... (optional)
 * 3) localStorage saved via admin.html (for local/owner testing)
 */
function getActiveWebhookUrl() {
  if (DEFAULT_GOOGLE_SHEET_WEBHOOK && DEFAULT_GOOGLE_SHEET_WEBHOOK.startsWith("http")) {
    return DEFAULT_GOOGLE_SHEET_WEBHOOK.trim();
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("webhook");
    if (fromQuery && fromQuery.startsWith("http")) {
      localStorage.setItem(STORAGE_WEBHOOK_KEY, fromQuery.trim());
      return fromQuery.trim();
    }
    const saved = localStorage.getItem(STORAGE_WEBHOOK_KEY);
    if (saved && saved.startsWith("http")) {
      return saved.trim();
    }
  } catch (e) {}
  return "";
}

/**
 * Visual highlight synchronization for radio & checkbox cards
 */
function initChoiceCardVisuals() {
  document.querySelectorAll('input[type="radio"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      document.querySelectorAll(`input[name="${radio.name}"]`).forEach((peer) => {
        const card = peer.closest(".choice-card");
        if (card) card.classList.toggle("is-selected", peer.checked);
      });
      clearValidationBanner();
    });
  });

  document.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      const card = checkbox.closest(".choice-card");
      if (card) card.classList.toggle("is-selected", checkbox.checked);
      clearValidationBanner();
    });
  });
}

/**
 * Conditional logic when user chooses "Chưa từng sử dụng" in Step 2
 */
function initFrequencyBranching() {
  document.querySelectorAll('input[name="ai_frequency"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const nonUser = radio.value === "Chưa từng sử dụng";
      state.isNonUser = nonUser;

      const userDetails = document.getElementById("ai-user-details");
      const nonUserDetails = document.getElementById("non-ai-user-details");
      const risksSection = document.getElementById("risks-section");

      if (nonUser) {
        userDetails.classList.add("hidden");
        nonUserDetails.classList.remove("hidden");
        if (risksSection) risksSection.classList.add("hidden");
      } else {
        userDetails.classList.remove("hidden");
        nonUserDetails.classList.add("hidden");
        if (risksSection) risksSection.classList.remove("hidden");
      }
    });
  });
}

/**
 * Show/hide interview contact field
 */
function initInterviewToggle() {
  document.querySelectorAll('input[name="interview_optin"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const wrapper = document.getElementById("interview-contact-wrapper");
      if (!wrapper) return;
      if (radio.value.startsWith("Có")) {
        wrapper.classList.remove("hidden");
      } else {
        wrapper.classList.add("hidden");
      }
    });
  });
}

/**
 * Likert 1-5 Interactive Pill Scale
 */
function initLikertButtons() {
  document.querySelectorAll(".likert-row").forEach((row) => {
    const hiddenInput = row.querySelector('input[type="hidden"]');
    const buttons = row.querySelectorAll(".likert-btn");
    const theme = row.getAttribute("data-theme") || "indigo";
    const activeClass = theme === "amber" ? "active-amber" : "active";

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-value");
        if (hiddenInput) hiddenInput.value = val;

        buttons.forEach((b) => {
          b.classList.remove("active", "active-amber");
          if (b === btn) b.classList.add(activeClass);
        });
        row.classList.remove("question-error-ring");
        clearValidationBanner();
      });
    });
  });
}

/**
 * Inline Validation Helpers
 */
function showValidationError(message, elementToHighlight) {
  const banner = document.getElementById("validation-banner");
  const msgEl = document.getElementById("validation-message");
  msgEl.innerText = message;
  banner.classList.remove("hidden");
  banner.classList.remove("animate-shake");
  void banner.offsetWidth;
  banner.classList.add("animate-shake");

  document.querySelectorAll(".question-error-ring").forEach((el) => el.classList.remove("question-error-ring"));
  if (elementToHighlight) {
    elementToHighlight.classList.add("question-error-ring");
    elementToHighlight.scrollIntoView({ behavior: "smooth", block: "center" });
  } else {
    banner.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function clearValidationBanner() {
  const banner = document.getElementById("validation-banner");
  if (banner) banner.classList.add("hidden");
  document.querySelectorAll(".question-error-ring").forEach((el) => el.classList.remove("question-error-ring"));
}

/**
 * Step Navigation & Validation
 */
function validateAndGoToStep(targetStep) {
  clearValidationBanner();

  if (targetStep === 2) {
    if (!document.querySelector('input[name="academic_year"]:checked')) {
      return showValidationError("Vui lòng chọn năm học hiện tại của bạn (Câu 2).", document.getElementById("q-academic-year"));
    }
    if (!document.querySelector('input[name="major"]:checked')) {
      return showValidationError("Vui lòng chọn chuyên ngành / định hướng lập trình (Câu 3).", document.getElementById("q-major"));
    }
    if (!document.querySelector('input[name="coding_baseline"]:checked')) {
      return showValidationError("Vui lòng tự đánh giá nền tảng lập trình của bạn (Câu 4).", document.getElementById("q-baseline"));
    }
    goToStep(2);
  } else if (targetStep === 3) {
    const freq = document.querySelector('input[name="ai_frequency"]:checked');
    if (!freq) {
      return showValidationError("Vui lòng chọn tần suất sử dụng công cụ AI (Câu 5).", document.getElementById("q-ai-frequency"));
    }
    if (freq.value === "Chưa từng sử dụng") {
      if (!document.querySelector('input[name="non_ai_reason"]:checked')) {
        return showValidationError("Vui lòng chọn lý do bạn chưa sử dụng AI khi học lập trình.", document.getElementById("q-non-ai-reason"));
      }
    } else {
      if (document.querySelectorAll('input[name="ai_tools"]:checked').length === 0) {
        return showValidationError("Vui lòng chọn ít nhất 1 công cụ AI bạn thường dùng (Câu 6).", document.getElementById("q-ai-tools"));
      }
      if (document.querySelectorAll('input[name="ai_purposes"]:checked').length === 0) {
        return showValidationError("Vui lòng chọn ít nhất 1 mục đích sử dụng AI (Câu 7).", document.getElementById("q-ai-purposes"));
      }
      if (!document.querySelector('input[name="problem_approach"]:checked')) {
        return showValidationError("Vui lòng chọn cách tiếp cận khi gặp bài tập lập trình mới (Câu 8).", document.getElementById("q-problem-approach"));
      }
    }
    goToStep(3);
  } else if (targetStep === 4) {
    const benefitFields = ["benefit_understand", "benefit_debug", "benefit_productivity", "benefit_motivation"];
    for (const field of benefitFields) {
      const input = document.querySelector(`input[name="${field}"]`);
      if (!input || !input.value) {
        return showValidationError("Vui lòng chọn mức điểm (1–5) cho đầy đủ các câu hỏi đánh giá lợi ích.", input?.closest(".likert-row"));
      }
    }

    if (!state.isNonUser) {
      const riskFields = ["risk_copy_paste", "risk_thinking", "risk_no_ai_anxiety", "risk_hallucination", "dependency_level"];
      for (const field of riskFields) {
        const input = document.querySelector(`input[name="${field}"]`);
        if (!input || !input.value) {
          return showValidationError("Vui lòng chọn mức điểm (1–5) cho đầy đủ các câu hỏi về nguy cơ phụ thuộc.", input?.closest(".likert-row"));
        }
      }
    }

    if (!document.querySelector('input[name="overall_impact"]:checked')) {
      return showValidationError("Vui lòng chọn đánh giá tác động chung của AI (Câu 18).", document.getElementById("q-overall-impact"));
    }

    goToStep(4);
  }
}

function goToStep(step) {
  state.currentStep = step;
  clearValidationBanner();

  document.querySelectorAll(".step-content").forEach((el) => el.classList.add("hidden"));
  document.getElementById("survey-success-card").classList.add("hidden");
  document.getElementById("progress-wrapper").classList.remove("hidden");

  const activeEl = document.getElementById(`step-content-${step}`);
  if (activeEl) activeEl.classList.remove("hidden");

  if (step === 4) {
    populateSummary();
  }

  updateProgressTracker(step);
  window.scrollTo({ top: 140, behavior: "smooth" });
}

function updateProgressTracker(step) {
  const percentMap = { 1: 25, 2: 50, 3: 75, 4: 100 };
  const labelMap = {
    1: "Phần 1 / 4: Thông tin chung",
    2: "Phần 2 / 4: Thực trạng sử dụng AI",
    3: "Phần 3 / 4: Lợi ích & Nguy cơ phụ thuộc",
    4: "Phần 4 / 4: Giải pháp & Hoàn tất"
  };

  const pct = percentMap[step] || 25;
  document.getElementById("progress-bar-fill").style.width = `${pct}%`;
  document.getElementById("progress-percent").innerText = `${pct}%`;
  document.getElementById("step-badge").innerText = labelMap[step] || "";

  for (let i = 1; i <= 4; i++) {
    const dot = document.getElementById(`dot-${i}`);
    if (!dot) continue;
    dot.classList.remove("active", "completed");
    if (i < step) dot.classList.add("completed");
    else if (i === step) dot.classList.add("active");
  }
}

function populateSummary() {
  document.getElementById("summary-year").innerText =
    document.querySelector('input[name="academic_year"]:checked')?.value || "-";
  document.getElementById("summary-major").innerText =
    document.querySelector('input[name="major"]:checked')?.value || "-";
  document.getElementById("summary-freq").innerText =
    document.querySelector('input[name="ai_frequency"]:checked')?.value || "-";
  document.getElementById("summary-impact").innerText =
    document.querySelector('input[name="overall_impact"]:checked')?.value || "-";
}

/**
 * Collect, store locally & push directly to Google Sheets Webhook
 */
async function submitSurvey() {
  clearValidationBanner();

  const checkedSolutions = Array.from(document.querySelectorAll('input[name="effective_solutions"]:checked')).map((c) => c.value);
  if (checkedSolutions.length === 0) {
    return showValidationError("Vui lòng chọn ít nhất 1 giải pháp sử dụng AI hiệu quả (Câu 19).", document.getElementById("q-solutions"));
  }

  const submitBtn = document.getElementById("submit-btn");
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Đang gửi dữ liệu...</span>';

  const id = "ITAI-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  const now = new Date();
  const timestamp =
    now.toLocaleDateString("vi-VN") +
    " " +
    now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

  const freqVal = document.querySelector('input[name="ai_frequency"]:checked')?.value || "";
  const isNonUser = freqVal === "Chưa từng sử dụng";

  const toolsChecked = Array.from(document.querySelectorAll('input[name="ai_tools"]:checked')).map((c) => c.value);
  const purposesChecked = Array.from(document.querySelectorAll('input[name="ai_purposes"]:checked')).map((c) => c.value);
  const nonUserReason = document.querySelector('input[name="non_ai_reason"]:checked')?.value || "";

  const interviewChoice = document.querySelector('input[name="interview_optin"]:checked')?.value || "Không";
  const interviewContact = document.getElementById("input-interview-contact")?.value.trim() || "";
  const interviewConsent = interviewChoice.startsWith("Có")
    ? (interviewContact ? `Có (${interviewContact})` : "Có (Chưa để lại liên hệ)")
    : "Không";

  const record = {
    id,
    timestamp,
    fullname: document.getElementById("input-fullname")?.value.trim() || "Ẩn danh",
    academic_year: document.querySelector('input[name="academic_year"]:checked')?.value || "",
    major: document.querySelector('input[name="major"]:checked')?.value || "",
    coding_baseline: document.querySelector('input[name="coding_baseline"]:checked')?.value || "",
    ai_frequency: freqVal,
    ai_tools: isNonUser ? "Không sử dụng" : toolsChecked.join("; "),
    ai_purposes: isNonUser ? `Lý do chưa dùng: ${nonUserReason}` : purposesChecked.join("; "),
    problem_approach: isNonUser
      ? "Tự học hoàn toàn không dùng AI"
      : document.querySelector('input[name="problem_approach"]:checked')?.value || "",
    benefit_understand: document.querySelector('input[name="benefit_understand"]')?.value || "",
    benefit_debug: document.querySelector('input[name="benefit_debug"]')?.value || "",
    benefit_productivity: document.querySelector('input[name="benefit_productivity"]')?.value || "",
    benefit_motivation: document.querySelector('input[name="benefit_motivation"]')?.value || "",
    risk_copy_paste: isNonUser ? "N/A" : document.querySelector('input[name="risk_copy_paste"]')?.value || "",
    risk_thinking: isNonUser ? "N/A" : document.querySelector('input[name="risk_thinking"]')?.value || "",
    risk_no_ai_anxiety: isNonUser ? "N/A" : document.querySelector('input[name="risk_no_ai_anxiety"]')?.value || "",
    risk_hallucination: isNonUser ? "N/A" : document.querySelector('input[name="risk_hallucination"]')?.value || "",
    dependency_level: isNonUser ? "1" : document.querySelector('input[name="dependency_level"]')?.value || "",
    overall_impact: document.querySelector('input[name="overall_impact"]:checked')?.value || "",
    effective_solutions: checkedSolutions.join("; "),
    suggestion: document.getElementById("textarea-suggestion")?.value.trim() || "",
    interview_consent: interviewConsent,
    synced_to_sheet: false
  };

  // Send to Google Sheets Webhook if configured
  const webhookUrl = getActiveWebhookUrl();
  let syncSucceeded = false;

  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(record)
      });
      syncSucceeded = true;
      record.synced_to_sheet = true;
    } catch (err) {
      console.warn("Lỗi đồng bộ Google Sheets:", err);
    }
  }

  // Backup locally in browser
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_RESPONSES_KEY) || "[]");
    list.unshift(record);
    localStorage.setItem(STORAGE_RESPONSES_KEY, JSON.stringify(list));
  } catch (e) {}

  // Show success card
  document.getElementById("step-content-4").classList.add("hidden");
  document.getElementById("progress-wrapper").classList.add("hidden");
  document.getElementById("survey-success-card").classList.remove("hidden");
  document.getElementById("success-survey-id").innerText = id;
  document.getElementById("success-timestamp").innerText = timestamp;

  const statusNote = document.getElementById("sync-status-note");
  if (webhookUrl && syncSucceeded) {
    statusNote.className = "text-xs rounded-xl px-4 py-2.5 mb-6 inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200";
    statusNote.innerHTML = '<i class="fa-solid fa-table"></i> <span>Đã đồng bộ tự động vào Google Sheets thành công.</span>';
  } else if (!webhookUrl) {
    statusNote.className = "text-xs rounded-xl px-4 py-2.5 mb-6 inline-flex items-center gap-2 bg-amber-50 text-amber-800 border border-amber-200";
    statusNote.innerHTML = '<i class="fa-solid fa-database"></i> <span>Đã lưu trên trình duyệt (chưa gắn link Google Sheets Webhook trong <code>app.js</code> / <code>admin.html</code>).</span>';
  } else {
    statusNote.className = "text-xs rounded-xl px-4 py-2.5 mb-6 inline-flex items-center gap-2 bg-amber-50 text-amber-800 border border-amber-200";
    statusNote.innerHTML = '<i class="fa-solid fa-wifi"></i> <span>Đã lưu dự phòng trên máy; vui lòng kiểm tra lại kết nối mạng/Webhook trong trang Quản trị.</span>';
  }

  triggerConfetti();

  submitBtn.disabled = false;
  submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> <span>Gửi Phiếu Khảo Sát</span>';
  window.scrollTo({ top: 120, behavior: "smooth" });
}

function resetSurveyForm() {
  document.getElementById("ai-survey-form").reset();
  state.isNonUser = false;

  document.querySelectorAll(".choice-card").forEach((card) => card.classList.remove("is-selected"));
  const defaultInterviewCard = document.querySelector('input[name="interview_optin"][value^="Không"]')?.closest(".choice-card");
  if (defaultInterviewCard) defaultInterviewCard.classList.add("is-selected");

  document.querySelectorAll(".likert-btn").forEach((b) => b.classList.remove("active", "active-amber"));
  document.querySelectorAll('.likert-row input[type="hidden"]').forEach((inp) => (inp.value = ""));

  document.getElementById("ai-user-details").classList.remove("hidden");
  document.getElementById("non-ai-user-details").classList.add("hidden");
  document.getElementById("risks-section").classList.remove("hidden");
  document.getElementById("interview-contact-wrapper").classList.add("hidden");

  goToStep(1);
}

function triggerConfetti() {
  if (typeof confetti === "function") {
    confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
    setTimeout(() => {
      confetti({ particleCount: 45, angle: 60, spread: 55, origin: { x: 0 } });
      confetti({ particleCount: 45, angle: 120, spread: 55, origin: { x: 1 } });
    }, 220);
  }
}
