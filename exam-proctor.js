// ============================================================================
// exam-proctor.js — Lõi Điều Phối Phòng Thi Firebase, Chống Vượt Rào Cam Kết,
// Bắt Chụp Màn Hình & Giám Sát Camera AI Tối Ưu 650ms (Auto-Skip Penalty)
// ============================================================================

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getDatabase,
  ref,
  get,
  set,
  update,
  push
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBQ5mnpLcYB9wuA_E2inTTZXZ8V9Bkuxfk",
  authDomain: "hoctap-343b2.firebaseapp.com",
  databaseURL: "https://hoctap-343b2-default-rtdb.firebaseio.com",
  projectId: "hoctap-343b2",
  storageBucket: "hoctap-343b2.firebasestorage.app",
  messagingSenderId: "844335925113",
  appId: "1:844335925113:web:ce11cacc51c426128151a8",
  measurementId: "G-XFRJXQ29TB"
};

const fbApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const rtdb = getDatabase(fbApp);
const firestore = getFirestore(fbApp);

const SESSION_STORAGE_PREFIX = "eduguard_proctor_session_v3_";
const ROOM_REGISTRY_KEY = "eduguard_rooms_registry_v3";
const INFERENCE_INTERVAL_MS = 650; // Tối ưu hiệu năng 500-800ms cho điện thoại tầm trung
const MAX_VIOLATIONS = 3;

const DEFAULT_DEMO_QUESTIONS = [
  {
    id: "q_1",
    subject: "Toán học",
    text: "Tập xác định của hàm số y = ln(x - 2) là:",
    options: ["(2; +∞)", "[2; +∞)", "ℝ \\ {2}", "(-∞; 2)"],
    correct: 0,
    explanation: "Điều kiện xác định của logarit là biểu thức bên trong dương: x - 2 > 0 ⇔ x > 2."
  },
  {
    id: "q_2",
    subject: "Vật lí & Điện tử",
    text: "Đoạn mạch mắc nối tiếp gồm R₁ = 4 Ω và R₂ = 6 Ω dưới hiệu điện thế U = 20 V. Cường độ dòng điện chạy trong mạch bằng:",
    options: ["1 A", "2 A", "3.3 A", "5 A"],
    correct: 1,
    explanation: "Điện trở tương đương R_tđ = 4 + 6 = 10 Ω ⇒ I = U / R_tđ = 20 / 10 = 2 A."
  },
  {
    id: "q_3",
    subject: "Toán học",
    text: "Nguyên hàm của hàm số f(x) = 3x² + 2x là:",
    options: ["x³ + x² + C", "6x + 2 + C", "3x³ + 2x² + C", "x³ + 2x² + C"],
    correct: 0,
    explanation: "Áp dụng ∫xⁿdx = xⁿ⁺¹/(n+1) + C ⇒ ∫(3x² + 2x)dx = x³ + x² + C."
  },
  {
    id: "q_4",
    subject: "Tin học",
    text: "Thuật toán tìm kiếm nhị phân trên mảng n phần tử đã sắp xếp có độ phức tạp thời gian trường hợp xấu nhất là:",
    options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
    correct: 1,
    explanation: "Mỗi bước chia đôi không gian tìm kiếm ⇒ tối đa log₂(n) bước."
  },
  {
    id: "q_5",
    subject: "Hóa học",
    text: "Dung dịch nào sau đây làm quỳ tím chuyển sang màu xanh?",
    options: ["NaOH", "HCl", "NaCl", "H₂SO₄"],
    correct: 0,
    explanation: "NaOH là bazơ mạnh tạo môi trường kiềm (pH > 7) làm quỳ tím hóa xanh."
  }
];

function seedBuiltinRooms() {
  const now = Date.now();
  const base = {
    "AUT102-A1": {
      roomCode: "AUT102-A1",
      title: "Phòng Thi Đánh Giá Năng Lực AUT102-A1",
      durationMinutes: 45,
      isActive: true,
      status: "open",
      createdAt: now,
      endsAt: now + 6 * 60 * 60 * 1000,
      questions: DEFAULT_DEMO_QUESTIONS
    },
    "EG2026": {
      roomCode: "EG2026",
      title: "Kỳ Thi Thử Tổng Hợp 2026",
      durationMinutes: 45,
      isActive: true,
      status: "open",
      createdAt: now,
      endsAt: now + 6 * 60 * 60 * 1000,
      questions: DEFAULT_DEMO_QUESTIONS
    }
  };
  try {
    const raw = localStorage.getItem(ROOM_REGISTRY_KEY);
    const existing = raw ? JSON.parse(raw) : {};
    const merged = { ...base, ...existing };
    localStorage.setItem(ROOM_REGISTRY_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return base;
  }
}

// Chuẩn hóa mã phòng thống nhất để tránh lệch do khoảng trắng thừa hoặc chữ hoa/thường
function normalizeRoomCode(raw) {
  return String(raw || "").trim().toUpperCase().replace(/\s+/g, "").replace(/[.#$\[\]\/]/g, "");
}

function normalizeCandidateCode(raw) {
  return String(raw || "").trim().toUpperCase().replace(/\s+/g, "").replace(/[.#$\[\]\/]/g, "");
}

const dom = {
  lobbyView: document.getElementById("lobbyView"),
  examView: document.getElementById("examView"),
  resultView: document.getElementById("resultView"),
  roomCodeInput: document.getElementById("roomCodeInput"),
  candidateCodeInput: document.getElementById("candidateCodeInput"),
  candidateNameInput: document.getElementById("candidateNameInput"),
  pledgeCheckbox: document.getElementById("pledgeCheckbox"),
  startExamBtn: document.getElementById("startExamBtn"),
  rejoinSavedBtn: document.getElementById("rejoinSavedBtn"),
  lobbyAlert: document.getElementById("lobbyAlert"),
  roomBadge: document.getElementById("roomBadge"),
  candidateBadge: document.getElementById("candidateBadge"),
  timerText: document.getElementById("timerText"),
  submitExamBtn: document.getElementById("submitExamBtn"),
  progressBar: document.getElementById("progressBar"),
  violationBanner: document.getElementById("violationBanner"),
  questionCard: document.getElementById("questionCard"),
  questionMeta: document.getElementById("questionMeta"),
  questionText: document.getElementById("questionText"),
  optionsContainer: document.getElementById("optionsContainer"),
  prevBtn: document.getElementById("prevBtn"),
  nextBtn: document.getElementById("nextBtn"),
  questionNav: document.getElementById("questionNav"),
  proctorVideo: document.getElementById("proctorVideo"),
  camStatusText: document.getElementById("camStatusText"),
  resultSummary: document.getElementById("resultSummary"),
  resultDetail: document.getElementById("resultDetail")
};

let state = {
  room: null,
  candidateCode: "",
  candidateName: "",
  sessionKey: "",
  answers: {},
  lockedQuestions: {},
  currentQIdx: 0,
  violations: 0,
  violationLogs: [],
  sessionEndsAt: 0,
  pledgeAcceptedAt: 0,
  isRunning: false,
  isSubmitting: false,
  proctorArmed: false,
  isInferencing: false,
  cameraStream: null,
  inferenceTimerId: null,
  countdownTimerId: null,
  objectDetector: null,
  faceDetector: null,
  noFaceSince: 0,
  badHeadPoseFrames: 0,
  lastViolationAt: 0
};

// BroadcastChannel để phát hiện & đồng bộ phòng đang mở giữa các tab trên cùng máy
const roomDiscoveryChannel = typeof BroadcastChannel !== "undefined"
  ? new BroadcastChannel("eduguard_room_discovery_v3")
  : null;

function showLobbyAlert(kind, msg) {
  dom.lobbyAlert.className = `alert-box ${kind === "error" ? "alert-error" : "alert-info"}`;
  dom.lobbyAlert.textContent = msg;
  dom.lobbyAlert.style.display = "block";
}

function hideLobbyAlert() {
  dom.lobbyAlert.style.display = "none";
}

function showViolationBanner(msg) {
  dom.violationBanner.textContent = msg;
  dom.violationBanner.style.display = "block";
}

// Khóa cứng nút Bắt đầu làm bài: disabled = true nếu chưa tích cam kết
function syncPledgeLockUI() {
  const isChecked = !!dom.pledgeCheckbox.checked;
  dom.startExamBtn.disabled = !isChecked;
  dom.startExamBtn.setAttribute("aria-disabled", String(!isChecked));
}

function getLocalSession(sessionKey) {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_PREFIX + sessionKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalSession(sessionKey, payload) {
  try {
    localStorage.setItem(SESSION_STORAGE_PREFIX + sessionKey, JSON.stringify(payload));
  } catch {}
}

// Kiểm tra xem thí sinh có phiên làm bài chưa nộp cần khôi phục hay không
function refreshRejoinButtonVisibility() {
  const roomCode = normalizeRoomCode(dom.roomCodeInput.value);
  const candCode = normalizeCandidateCode(dom.candidateCodeInput.value);
  if (!roomCode || !candCode) {
    dom.rejoinSavedBtn.style.display = "none";
    return;
  }
  const sess = getLocalSession(`${roomCode}__${candCode}`);
  if (sess && !sess.submitted && sess.sessionEndsAt > Date.now()) {
    const ansCount = Object.keys(sess.answers || {}).length;
    const remMin = Math.max(1, Math.ceil((sess.sessionEndsAt - Date.now()) / 60000));
    dom.rejoinSavedBtn.textContent = `Khôi phục phiên đang làm (${ansCount} câu • còn ~${remMin} phút)`;
    dom.rejoinSavedBtn.style.display = "inline-block";
  } else {
    dom.rejoinSavedBtn.style.display = "none";
  }
}

// Truy vấn phòng thi đa tầng (KHÔNG bao giờ dùng onDisconnect().remove() lên phòng)
async function resolveExamRoom(rawCode) {
  const code = normalizeRoomCode(rawCode);
  const compact = code.replace(/[^A-Z0-9]/g, "");
  const candidates = compact && compact !== code ? [code, compact] : [code];

  let foundRoom = null;
  let hadNetworkError = false;

  // 1. Truy vấn trực tiếp Firebase RTDB (eduguard_rooms và eduguard_exams)
  for (const k of candidates) {
    try {
      const snap = await Promise.race([
        get(ref(rtdb, `eduguard_rooms/${k}`)),
        new Promise((_, rej) => setTimeout(() => rej(new Error("NETWORK_TIMEOUT")), 3200))
      ]);
      if (snap.exists()) {
        foundRoom = snap.val();
        break;
      }
      const exSnap = await Promise.race([
        get(ref(rtdb, `eduguard_exams/${k}`)),
        new Promise((_, rej) => setTimeout(() => rej(new Error("NETWORK_TIMEOUT")), 3200))
      ]);
      if (exSnap.exists()) {
        const d = exSnap.val();
        foundRoom = {
          roomCode: k,
          title: d.title || `Phòng thi ${k}`,
          durationMinutes: d.duration || d.durationMinutes || 45,
          isActive: d.isActive !== false,
          status: d.status || "open",
          endsAt: d.endsAt || (Date.now() + 6 * 60 * 60 * 1000),
          questions: d.questions || DEFAULT_DEMO_QUESTIONS
        };
        break;
      }
    } catch {
      hadNetworkError = true;
    }
  }

  // 2. Truy vấn Firebase Firestore (nếu RTDB chưa có)
  if (!foundRoom) {
    for (const k of candidates) {
      try {
        const docSnap = await Promise.race([
          getDoc(doc(firestore, "eduguard_rooms", k)),
          new Promise((_, rej) => setTimeout(() => rej(new Error("NETWORK_TIMEOUT")), 3200))
        ]);
        if (docSnap.exists()) {
          foundRoom = docSnap.data();
          break;
        }
        const exDocSnap = await Promise.race([
          getDoc(doc(firestore, "eduguard_exams", k)),
          new Promise((_, rej) => setTimeout(() => rej(new Error("NETWORK_TIMEOUT")), 3200))
        ]);
        if (exDocSnap.exists()) {
          const d = exDocSnap.data();
          foundRoom = {
            roomCode: k,
            title: d.title || `Phòng thi ${k}`,
            durationMinutes: d.durationMinutes || d.duration || 45,
            isActive: d.isActive !== false,
            status: d.status || "open",
            endsAt: d.endsAt || (Date.now() + 6 * 60 * 60 * 1000),
            questions: d.questions || DEFAULT_DEMO_QUESTIONS
          };
          break;
        }
      } catch {
        hadNetworkError = true;
      }
    }
  }

  // 3. Tra cứu bộ nhớ cục bộ đã đồng bộ (giúp F5 / rớt mạng tạm thời vẫn vào lại đúng phòng)
  if (!foundRoom) {
    const reg = seedBuiltinRooms();
    for (const k of candidates) {
      if (reg[k]) {
        foundRoom = reg[k];
        break;
      }
    }
    try {
      const legacyExams = JSON.parse(localStorage.getItem("edumetrics_saved_exams_v2") || "[]");
      const matchEx = legacyExams.find(
        x => candidates.includes(normalizeRoomCode(x.examCode))
      );
      if (matchEx) {
        foundRoom = {
          roomCode: normalizeRoomCode(matchEx.examCode),
          title: matchEx.title,
          durationMinutes: matchEx.durationMinutes || 45,
          isActive: true,
          status: "open",
          endsAt: Date.now() + 6 * 60 * 60 * 1000,
          questions: matchEx.questions
        };
      }
    } catch {}
  }

  return { room: foundRoom, hadNetworkError };
}

async function fetchCandidateSession(roomCode, candidateCode) {
  const sessionKey = `${roomCode}__${candidateCode}`;
  const localSess = getLocalSession(sessionKey);
  let remoteSess = null;

  try {
    const snap = await Promise.race([
      get(ref(rtdb, `eduguard_rooms/${roomCode}/sessions/${candidateCode}`)),
      new Promise((_, rej) => setTimeout(() => rej(new Error("TIMEOUT")), 2500))
    ]);
    if (snap.exists()) remoteSess = snap.val();
  } catch {}

  if (!remoteSess) {
    try {
      const dSnap = await Promise.race([
        getDoc(doc(firestore, "eduguard_rooms", roomCode, "sessions", candidateCode)),
        new Promise((_, rej) => setTimeout(() => rej(new Error("TIMEOUT")), 2500))
      ]);
      if (dSnap.exists()) remoteSess = dSnap.data();
    } catch {}
  }

  if (remoteSess && localSess) {
    return (remoteSess.updatedAt || 0) >= (localSess.updatedAt || 0) ? remoteSess : localSess;
  }
  return remoteSess || localSess || null;
}

// Lưu trạng thái làm bài, cam kết & vi phạm lên Firebase + LocalStorage theo thời gian thực
async function persistCandidateSession(extra = {}) {
  if (!state.sessionKey || !state.room) return;
  const payload = {
    roomCode: state.room.roomCode,
    candidateCode: state.candidateCode,
    candidateName: state.candidateName,
    pledgeAccepted: true,
    pledgeAcceptedAt: state.pledgeAcceptedAt,
    pledgeAcceptedIso: new Date(state.pledgeAcceptedAt).toISOString(),
    answers: state.answers,
    lockedQuestions: state.lockedQuestions,
    currentQIdx: state.currentQIdx,
    violations: state.violations,
    violationLogs: state.violationLogs,
    sessionEndsAt: state.sessionEndsAt,
    connectionState: "connected",
    updatedAt: Date.now(),
    submitted: Boolean(extra.submitted)
  };

  saveLocalSession(state.sessionKey, payload);

  const rCode = state.room.roomCode;
  const cCode = state.candidateCode;
  // Tuyệt đối KHÔNG gắn onDisconnect().remove() lên phòng thi; chỉ cập nhật trạng thái tạm của thí sinh nếu cần
  try {
    await update(ref(rtdb, `eduguard_rooms/${rCode}/sessions/${cCode}`), payload);
  } catch {}
  try {
    await setDoc(doc(firestore, "eduguard_rooms", rCode, "sessions", cCode), payload, { merge: true });
  } catch {}
}

async function handleEnterExam(isRejoinAction = false) {
  hideLobbyAlert();

  // Chống vượt rào cam kết: bắt buộc kiểm tra checkbox thực tế trước khi làm bất kỳ thao tác nào
  if (!dom.pledgeCheckbox.checked) {
    dom.startExamBtn.disabled = true;
    showLobbyAlert("error", "Bạn chưa tích xác nhận Cam kết Quy chế phòng thi!");
    return;
  }

  const roomCode = normalizeRoomCode(dom.roomCodeInput.value);
  const candidateCode = normalizeCandidateCode(dom.candidateCodeInput.value);
  const candidateName = dom.candidateNameInput.value.trim();

  if (!roomCode || !candidateCode || !candidateName) {
    showLobbyAlert("error", "Vui lòng nhập đầy đủ Mã phòng thi, Mã số thí sinh và Họ tên!");
    return;
  }

  dom.startExamBtn.disabled = true;
  showLobbyAlert("info", "Đang kiểm tra trạng thái phòng thi & khôi phục phiên làm bài trên Firebase...");

  const { room, hadNetworkError } = await resolveExamRoom(roomCode);
  if (!room) {
    syncPledgeLockUI();
    if (hadNetworkError) {
      showLobbyAlert(
        "error",
        "Lỗi kết nối mạng tạm thời — Không thể liên hệ máy chủ Firebase. Vui lòng kiểm tra Internet rồi thử lại."
      );
    } else {
      showLobbyAlert(
        "error",
        `Mã phòng "${roomCode}" không tồn tại. Vui lòng kiểm tra lại chính tả (không dấu cách).`
      );
    }
    return;
  }

  // Kiểm tra điều kiện đóng phòng thực sự (chỉ đóng khi Giảng viên tắt hoặc hết thời gian mở phòng)
  const isClosedExplicitly = room.isActive === false || room.status === "closed";
  const isRoomExpired = typeof room.endsAt === "number" && Date.now() > room.endsAt;
  if (isClosedExplicitly || isRoomExpired) {
    syncPledgeLockUI();
    showLobbyAlert("error", `Phòng thi "${room.roomCode}" đã kết thúc.`);
    return;
  }

  state.room = room;
  state.candidateCode = candidateCode;
  state.candidateName = candidateName;
  state.sessionKey = `${room.roomCode}__${candidateCode}`;

  const existingSession = await fetchCandidateSession(room.roomCode, candidateCode);
  if (existingSession && existingSession.submitted) {
    syncPledgeLockUI();
    showLobbyAlert("error", "Bạn đã nộp bài thi cho phòng này trước đó và không thể thi lại.");
    return;
  }

  const nowMs = Date.now();
  const safeDurationMins = Math.min(120, Math.max(1, Number(room.durationMinutes || 45)));
  const durationMs = safeDurationMins * 60 * 1000;

  if (existingSession && !existingSession.submitted && existingSession.sessionEndsAt > nowMs) {
    // Khôi phục trọn vẹn phiên làm bài cũ (khi F5, mất mạng tạm thời, hoặc ấn Khôi phục phiên)
    state.answers = existingSession.answers || {};
    state.lockedQuestions = existingSession.lockedQuestions || {};
    state.currentQIdx = Math.min(
      Math.max(0, Number(existingSession.currentQIdx || 0)),
      (room.questions || []).length - 1
    );
    state.violations = Number(existingSession.violations || 0);
    state.violationLogs = Array.isArray(existingSession.violationLogs) ? existingSession.violationLogs : [];
    state.sessionEndsAt = existingSession.sessionEndsAt;
    state.pledgeAcceptedAt = existingSession.pledgeAcceptedAt || nowMs;
  } else {
    state.answers = {};
    state.lockedQuestions = {};
    state.currentQIdx = 0;
    state.violations = 0;
    state.violationLogs = [];
    state.sessionEndsAt = nowMs + durationMs;
    state.pledgeAcceptedAt = nowMs;
  }

  // Lưu trạng thái cam kết kèm thời gian thực lên Database TRƯỚC KHI render đề thi
  await persistCandidateSession({ submitted: false });

  // Khởi tạo Camera trước khi kích hoạt bắt blur để tránh hộp thoại xin quyền Camera kích hoạt nhầm vi phạm
  await startCameraProctoring();

  state.isRunning = true;
  state.isSubmitting = false;
  dom.lobbyView.style.display = "none";
  dom.resultView.style.display = "none";
  dom.examView.style.display = "block";
  dom.roomBadge.textContent = `Phòng: ${room.roomCode}`;
  dom.candidateBadge.textContent = `${candidateName} (${candidateCode})`;

  if (state.violations > 0) {
    showViolationBanner(
      `Phiên được khôi phục — Số vi phạm hiện tại: ${state.violations}/${MAX_VIOLATIONS}. Các câu bị khóa (0đ) giữ nguyên.`
    );
  } else {
    dom.violationBanner.style.display = "none";
  }

  renderQuestion();
  renderQuestionNav();
  startCountdown();

  // Trì hoãn nhẹ sau khi hộp thoại Camera hoàn tất rồi mới bật lắng nghe blur
  setTimeout(() => {
    if (state.isRunning) state.proctorArmed = true;
  }, 600);
}

function isExamAnswerPresent(ans) {
  if (ans === undefined || ans === null) return false;
  if (Array.isArray(ans)) return ans.some(v => v === true || v === false);
  return String(ans).trim() !== "";
}

function compareExamShortAnswer(userVal, q) {
  const prep = v => String(v ?? "").trim().toLowerCase().replace(/,/g, ".").replace(/\s+/g, " ");
  const uNorm = prep(userVal);
  if (!uNorm) return false;
  const list = Array.isArray(q?.acceptedAnswers) && q.acceptedAnswers.length
    ? q.acceptedAnswers
    : String(q?.correct ?? q?.correctAnswer ?? "").split(/[;|]+/).map(x => x.trim()).filter(Boolean);
  for (const cand of list) {
    const kNorm = prep(cand);
    if (!kNorm) continue;
    if (uNorm === kNorm) return true;
    const nu = Number(uNorm), nk = Number(kNorm);
    if (!Number.isNaN(nu) && !Number.isNaN(nk) && Math.abs(nu - nk) <= 0.02) return true;
  }
  return false;
}

function renderQuestion() {
  const qs = state.room?.questions || [];
  if (!qs.length) return;
  const q = qs[state.currentQIdx];
  const isLocked = Boolean(state.lockedQuestions[state.currentQIdx]);

  dom.questionMeta.textContent = `Câu ${state.currentQIdx + 1} / ${qs.length} • ${q.subject || "Tổng hợp"}${isLocked ? " • ĐÃ KHÓA (0 ĐIỂM DO VI PHẠM)" : ""}`;
  dom.questionText.textContent = q.text || q.question || "";
  dom.progressBar.style.width = `${Math.round(((state.currentQIdx + 1) / qs.length) * 100)}%`;

  dom.optionsContainer.innerHTML = "";
  if (q.type === "short" || q.type === "short_answer") {
    const val = state.answers[state.currentQIdx] ?? "";
    const inp = document.createElement("input");
    inp.type = "text";
    inp.value = String(val);
    inp.disabled = isLocked;
    inp.placeholder = "Nhập đáp án trả lời ngắn...";
    inp.className = "option-item";
    inp.style.width = "100%";
    inp.addEventListener("input", e => {
      if (state.lockedQuestions[state.currentQIdx]) return;
      if (e.target.value.trim() === "") delete state.answers[state.currentQIdx];
      else state.answers[state.currentQIdx] = e.target.value;
      renderQuestionNav();
      persistCandidateSession({ submitted: false });
    });
    dom.optionsContainer.appendChild(inp);
  } else if (q.type === "tf_group" || (q.type === "true_false" && Array.isArray(q.subItems) && q.subItems.length > 1)) {
    const stmts = q.statements || (q.subItems || []).map(s => s.text);
    const labels = ["a", "b", "c", "d"];
    const curArr = Array.isArray(state.answers[state.currentQIdx]) ? [...state.answers[state.currentQIdx]] : new Array(stmts.length).fill(null);
    stmts.forEach((sTxt, sIdx) => {
      const picked = curArr[sIdx];
      const row = document.createElement("div");
      row.className = "option-item";
      row.style.justifyContent = "space-between";
      row.innerHTML = `
        <span><strong>${labels[sIdx] || sIdx + 1})</strong> ${String(sTxt)}</span>
        <span style="display:flex;gap:8px;">
          <button type="button" data-tf="true" ${isLocked ? "disabled" : ""} style="padding:4px 10px;border-radius:8px;border:1px solid #cbd5e1;font-weight:700;cursor:pointer;background:${picked === true ? "#059669" : "#fff"};color:${picked === true ? "#fff" : "#0f172a"}">Đúng</button>
          <button type="button" data-tf="false" ${isLocked ? "disabled" : ""} style="padding:4px 10px;border-radius:8px;border:1px solid #cbd5e1;font-weight:700;cursor:pointer;background:${picked === false ? "#dc2626" : "#fff"};color:${picked === false ? "#fff" : "#0f172a"}">Sai</button>
        </span>
      `;
      row.querySelector('[data-tf="true"]').addEventListener("click", () => {
        if (state.lockedQuestions[state.currentQIdx]) return;
        curArr[sIdx] = true;
        state.answers[state.currentQIdx] = [...curArr];
        renderQuestion(); renderQuestionNav(); persistCandidateSession({ submitted: false });
      });
      row.querySelector('[data-tf="false"]').addEventListener("click", () => {
        if (state.lockedQuestions[state.currentQIdx]) return;
        curArr[sIdx] = false;
        state.answers[state.currentQIdx] = [...curArr];
        renderQuestion(); renderQuestionNav(); persistCandidateSession({ submitted: false });
      });
      dom.optionsContainer.appendChild(row);
    });
  } else if (q.type === "tf") {
    ["Đúng", "Sai"].forEach((labelTxt, idx) => {
      const label = document.createElement("label");
      label.className = "option-item";
      const checked = state.answers[state.currentQIdx] === idx;
      label.innerHTML = `
        <input type="radio" name="exam_q_opt" value="${idx}" ${checked ? "checked" : ""} ${isLocked ? "disabled" : ""} />
        <span><strong>${idx === 0 ? "Đ" : "S"}.</strong> ${labelTxt}</span>
      `;
      label.querySelector("input").addEventListener("change", () => {
        if (state.lockedQuestions[state.currentQIdx]) return;
        state.answers[state.currentQIdx] = idx;
        renderQuestionNav();
        persistCandidateSession({ submitted: false });
      });
      dom.optionsContainer.appendChild(label);
    });
  } else {
    const letters = ["A", "B", "C", "D"];
    (q.options || []).forEach((optText, idx) => {
      const label = document.createElement("label");
      label.className = "option-item";
      const checked = state.answers[state.currentQIdx] === idx;
      label.innerHTML = `
        <input type="radio" name="exam_q_opt" value="${idx}" ${checked ? "checked" : ""} ${isLocked ? "disabled" : ""} />
        <span><strong>${letters[idx] || idx + 1}.</strong> ${String(optText).replace(/^[A-D]\.\s*/i, "")}</span>
      `;
      label.querySelector("input").addEventListener("change", () => {
        if (state.lockedQuestions[state.currentQIdx]) return;
        state.answers[state.currentQIdx] = idx;
        renderQuestionNav();
        persistCandidateSession({ submitted: false });
      });
      dom.optionsContainer.appendChild(label);
    });
  }

  dom.prevBtn.disabled = state.currentQIdx === 0;
  dom.nextBtn.textContent = state.currentQIdx === qs.length - 1 ? "Nộp bài" : "Câu tiếp theo";
}

function renderQuestionNav() {
  const qs = state.room?.questions || [];
  dom.questionNav.innerHTML = "";
  qs.forEach((_, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = String(idx + 1);
    const cls = ["q-chip"];
    if (idx === state.currentQIdx) cls.push("active");
    else if (state.lockedQuestions[idx]) cls.push("locked");
    else if (isExamAnswerPresent(state.answers[idx])) cls.push("answered");
    btn.className = cls.join(" ");
    btn.addEventListener("click", () => {
      state.currentQIdx = idx;
      renderQuestion();
      renderQuestionNav();
      persistCandidateSession({ submitted: false });
    });
    dom.questionNav.appendChild(btn);
  });
}

function startCountdown() {
  clearInterval(state.countdownTimerId);
  const tick = () => {
    const remSec = Math.max(0, Math.floor((state.sessionEndsAt - Date.now()) / 1000));
    const hrs = Math.floor(remSec / 3600);
    const mm = String(Math.floor((remSec % 3600) / 60)).padStart(2, "0");
    const ss = String(remSec % 60).padStart(2, "0");
    dom.timerText.textContent = hrs > 0 ? `${String(hrs).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
    if (remSec <= 0) {
      clearInterval(state.countdownTimerId);
      submitExam("Hết thời gian làm bài quy định.");
    }
  };
  tick();
  state.countdownTimerId = setInterval(tick, 1000);
}

// ============================================================================
// XỬ LÝ VI PHẠM TỰ ĐỘNG (AUTO-SKIP PENALTY) & BẮT CHỤP MÀN HÌNH
// ============================================================================
function blurExamContentBriefly(ms = 2600) {
  dom.questionCard.classList.add("blurred");
  setTimeout(() => {
    if (state.isRunning) dom.questionCard.classList.remove("blurred");
  }, ms);
}

async function handleProctorViolation(reason, shouldAutoSkip = true) {
  if (!state.isRunning || state.isSubmitting) return;
  const now = Date.now();
  if (now - state.lastViolationAt < 2500) return;
  state.lastViolationAt = now;

  state.violations += 1;
  const lockedIdx = state.currentQIdx;
  const logEntry = {
    violationNo: state.violations,
    reason,
    questionIndex: lockedIdx + 1,
    timestamp: now,
    isoTime: new Date(now).toISOString()
  };
  state.violationLogs.push(logEntry);

  // Làm mờ đề ngay lập tức để chống chụp màn hình
  blurExamContentBriefly(2500);

  // Cơ chế Auto-Skip Penalty: Khóa câu hiện tại (0 điểm) và ép chuyển thẳng câu tiếp theo
  if (shouldAutoSkip) {
    state.lockedQuestions[lockedIdx] = { reason, at: now };
    delete state.answers[lockedIdx];
  }

  showViolationBanner(
    `[CẢNH BÁO VI PHẠM ${state.violations}/${MAX_VIOLATIONS}] ${reason} — Câu ${lockedIdx + 1} bị khóa (0 điểm)!`
  );

  try {
    await push(ref(rtdb, `eduguard_rooms/${state.room.roomCode}/violation_logs`), {
      candidateCode: state.candidateCode,
      candidateName: state.candidateName,
      ...logEntry
    });
  } catch {}

  const qs = state.room?.questions || [];
  if (state.violations >= MAX_VIOLATIONS || lockedIdx >= qs.length - 1) {
    await persistCandidateSession({ submitted: false });
    submitExam(`Tự động nộp bài do vi phạm ở câu cuối hoặc đạt ngưỡng ${MAX_VIOLATIONS}/${MAX_VIOLATIONS} lỗi: ${reason}`);
    return;
  }

  // Ép chuyển thẳng sang câu hỏi kế tiếp chưa bị khóa
  let nextIdx = lockedIdx + 1;
  while (nextIdx < qs.length && state.lockedQuestions[nextIdx]) {
    nextIdx++;
  }
  if (nextIdx >= qs.length) {
    await persistCandidateSession({ submitted: false });
    submitExam(`Toàn bộ câu hỏi còn lại đã bị khóa do vi phạm: ${reason}`);
    return;
  }

  state.currentQIdx = nextIdx;
  renderQuestion();
  renderQuestionNav();
  await persistCandidateSession({ submitted: false });
}

// Bắt phím tắt chụp màn hình đồng bộ Windows / macOS (keyup + keydown + window.blur + visibilitychange)
function detectScreenshotShortcut(e) {
  if (!state.isRunning) return false;
  const key = (e.key || "").toLowerCase();
  const code = e.code || "";
  const isPrintScreen = key === "printscreen" || code === "PrintScreen" || e.keyCode === 44;
  const isWinShiftS = (e.metaKey || e.getModifierState?.("Meta")) && e.shiftKey && key === "s";
  const isAltPrint = e.altKey && isPrintScreen;
  const isMacShot = e.metaKey && e.shiftKey && ["3", "4", "5", "6"].includes(key);

  if (isPrintScreen || isWinShiftS || isAltPrint || isMacShot) {
    e.preventDefault();
    dom.questionCard.classList.add("blurred");
    try {
      navigator.clipboard?.writeText("[BẢO MẬT PHÒNG THI] Chụp màn hình và sao chép đề thi bị nghiêm cấm.");
    } catch {}
    handleProctorViolation(`Phát hiện hành vi chụp màn hình (${e.code || e.key || "Shortcut"})`, true);
    return true;
  }
  return false;
}

window.addEventListener("keydown", detectScreenshotShortcut, true);
window.addEventListener("keyup", detectScreenshotShortcut, true);

window.addEventListener("blur", () => {
  if (state.isRunning && state.proctorArmed) {
    dom.questionCard.classList.add("blurred");
    handleProctorViolation("Mất tiêu điểm cửa sổ (Snipping Tool hoặc chuyển ứng dụng khác)", true);
  }
});

document.addEventListener("visibilitychange", () => {
  if (!state.isRunning || !state.proctorArmed) return;
  if (document.hidden) {
    dom.questionCard.classList.add("blurred");
    handleProctorViolation("Chuyển sang tab trình duyệt khác trong giờ thi", true);
    return;
  }
  verifyCameraTrackIntegrity();
});

function verifyCameraTrackIntegrity() {
  if (!state.isRunning || state.isSubmitting || !state.cameraStream) return;
  const videoTrack = state.cameraStream.getVideoTracks?.()[0];
  if (!videoTrack || videoTrack.readyState === "ended" || videoTrack.muted || !videoTrack.enabled) {
    dom.questionCard.classList.add("blurred");
    dom.camStatusText.textContent = "CẢNH BÁO: Camera bị tắt hoặc thu hồi quyền giữa giờ thi!";
    dom.camStatusText.classList.add("warn");
    handleProctorViolation("Tắt/ngắt kết nối hoặc thu hồi quyền Camera giữa giờ thi", true);
  }
}

// ============================================================================
// MEDIAPIPE CAMERA PROCTORING (TỐI ƯU 650ms/LẦN + KIỂM TRA GÓC QUAY ĐẦU)
// ============================================================================
async function loadMediaPipeVision() {
  try {
    const mod = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
    const vision = await mod.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );
    state.objectDetector = await mod.ObjectDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite",
        delegate: "GPU"
      },
      scoreThreshold: 0.36,
      runningMode: "VIDEO"
    });
    state.faceDetector = await mod.FaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
        delegate: "GPU"
      },
      minDetectionConfidence: 0.45,
      runningMode: "VIDEO"
    });
    dom.camStatusText.textContent = "MediaPipe AI sẵn sàng (quét 650ms/lần)";
    dom.camStatusText.classList.remove("warn");
  } catch {
    dom.camStatusText.textContent = "Camera đang bật (AI trực tuyến tạm ngoại tuyến)";
  }
}

async function startCameraProctoring() {
  if (!navigator.mediaDevices?.getUserMedia) {
    dom.camStatusText.textContent = "Trình duyệt không hỗ trợ Camera";
    dom.camStatusText.classList.add("warn");
    return;
  }
  try {
    state.cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 15, max: 15 }, facingMode: "user" },
      audio: false
    });
    const videoTrack = state.cameraStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.onended = () => {
        if (!state.isRunning || state.isSubmitting) return;
        dom.questionCard.classList.add("blurred");
        dom.camStatusText.textContent = "CẢNH BÁO: Luồng Camera đã bị ngắt kết nối!";
        dom.camStatusText.classList.add("warn");
        handleProctorViolation("Ngắt luồng Camera giữa giờ thi (track.onended)", true);
      };
      videoTrack.onmute = () => {
        if (!state.isRunning || state.isSubmitting) return;
        dom.questionCard.classList.add("blurred");
        dom.camStatusText.textContent = "CẢNH BÁO: Tín hiệu Camera bị che/tạm khóa (onmute)!";
        dom.camStatusText.classList.add("warn");
        handleProctorViolation("Camera bị tắt/che tạm thời giữa giờ thi (track.onmute)", true);
      };
      videoTrack.onunmute = () => {
        if (state.isRunning && !state.isSubmitting) {
          dom.camStatusText.textContent = "Tín hiệu Camera đã khôi phục";
          dom.camStatusText.classList.remove("warn");
        }
      };
    }

    dom.proctorVideo.srcObject = state.cameraStream;
    await dom.proctorVideo.play();
    dom.camStatusText.textContent = "Đang tải mô hình MediaPipe Vision...";
    loadMediaPipeVision();

    clearInterval(state.inferenceTimerId);
    state.inferenceTimerId = setInterval(runProctorInferenceTick, INFERENCE_INTERVAL_MS);
  } catch (err) {
    const errName = err?.name || "";
    let reason = "Không thể mở Camera";
    if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
      reason = "Từ chối quyền Camera (NotAllowedError) — Vui lòng cấp quyền để thi hợp lệ";
    } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
      reason = "Không tìm thấy thiết bị Camera (NotFoundError)";
    } else if (errName === "NotReadableError" || errName === "TrackStartError") {
      reason = "Camera đang bị ứng dụng khác chiếm dụng (NotReadableError)";
    }
    dom.camStatusText.textContent = reason;
    dom.camStatusText.classList.add("warn");
    showViolationBanner(reason);
  }
}

function runProctorInferenceTick() {
  if (!state.isRunning || state.isSubmitting || state.isInferencing) return;
  const video = dom.proctorVideo;
  if (!video || video.readyState < 2) return;

  state.isInferencing = true;
  try {
    const ts = performance.now();
    let phoneDetected = false;
    let personCount = 0;
    let faceDetections = [];

    try {
      if (state.objectDetector) {
        const objRes = state.objectDetector.detectForVideo(video, ts);
        for (const det of objRes.detections || []) {
          const cat = det.categories?.[0];
          if (!cat) continue;
          const label = cat.categoryName.toLowerCase();
          if (label === "person" && cat.score >= 0.42) personCount++;
          if (["cell phone", "remote", "laptop", "tablet"].includes(label) && cat.score >= 0.36) {
            phoneDetected = true;
          }
        }
      }
      if (state.faceDetector) {
        const faceRes = state.faceDetector.detectForVideo(video, ts);
        faceDetections = faceRes.detections || [];
      }
    } catch {
      return;
    }

    if (phoneDetected) {
      dom.camStatusText.textContent = "CẢNH BÁO: Phát hiện điện thoại / thiết bị cấm!";
      dom.camStatusText.classList.add("warn");
      handleProctorViolation("MediaPipe phát hiện điện thoại / thiết bị điện tử trong khung hình", true);
      return;
    }

    const totalFaces = Math.max(personCount, faceDetections.length);
    if (totalFaces >= 2) {
      dom.camStatusText.textContent = `CẢNH BÁO: Có ${totalFaces} người trong khung hình!`;
      dom.camStatusText.classList.add("warn");
      handleProctorViolation(`Phát hiện ${totalFaces} người / khuôn mặt trong khung hình`, true);
      return;
    }

    if (totalFaces === 0) {
      if (!state.noFaceSince) state.noFaceSince = Date.now();
      const awaySec = ((Date.now() - state.noFaceSince) / 1000).toFixed(1);
      dom.camStatusText.textContent = `Không thấy khuôn mặt (${awaySec}s)...`;
      dom.camStatusText.classList.add("warn");
      if (Date.now() - state.noFaceSince > 3000) {
        state.noFaceSince = 0;
        handleProctorViolation("Không phát hiện khuôn mặt thí sinh quá 3 giây", true);
      }
      return;
    }

    state.noFaceSince = 0;

    // Kiểm tra góc quay đầu trái/phải > 35 độ và cúi gằm nhìn xuống liên tục bằng 6 keypoints BlazeFace
    if (faceDetections[0]?.keypoints?.length >= 4) {
      const [rightEye, leftEye, nose, mouth] = faceDetections[0].keypoints;
      const eyeDx = Math.abs(leftEye.x - rightEye.x);
      const eyeMidX = (leftEye.x + rightEye.x) / 2;
      const eyeMidY = (leftEye.y + rightEye.y) / 2;
      const yawRatio = Math.abs(nose.x - eyeMidX) / Math.max(0.02, eyeDx);
      const pitchDownRatio = (nose.y - eyeMidY) / Math.max(0.02, eyeDx);
      const mouthNoseGap = Math.abs(mouth.y - nose.y) / Math.max(0.02, eyeDx);

      if (yawRatio > 0.36 || pitchDownRatio > 0.72 || mouthNoseGap < 0.16) {
        state.badHeadPoseFrames += 1;
        dom.camStatusText.textContent = "Cảnh báo: Góc đầu quay/cúi bất thường!";
        dom.camStatusText.classList.add("warn");
        if (state.badHeadPoseFrames >= 3) {
          state.badHeadPoseFrames = 0;
          handleProctorViolation("Quay đầu >35° hoặc cúi nhìn tài liệu liên tục", true);
          return;
        }
      } else {
        state.badHeadPoseFrames = 0;
      }
    }

    dom.camStatusText.textContent = "An toàn • Đúng 1 thí sinh đang làm bài (650ms)";
    dom.camStatusText.classList.remove("warn");
  } finally {
    state.isInferencing = false;
  }
}

function stopProctoringMedia() {
  state.isRunning = false;
  state.proctorArmed = false;
  state.isInferencing = false;
  clearInterval(state.inferenceTimerId);
  clearInterval(state.countdownTimerId);
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach(t => t.stop());
    state.cameraStream = null;
  }
}

async function submitExam(note = "Thí sinh chủ động nộp bài.") {
  if (state.isSubmitting) return;
  state.isSubmitting = true;
  stopProctoringMedia();

  const qs = state.room?.questions || [];
  let correctCount = 0;
  qs.forEach((q, idx) => {
    if (state.lockedQuestions[idx]) return; // Câu bị khóa tính 0 điểm
    const ans = state.answers[idx];
    if (q.type === "short" || q.type === "short_answer") {
      if (compareExamShortAnswer(ans, q)) correctCount += 1;
    } else if (q.type === "tf_group" || (q.type === "true_false" && Array.isArray(q.subItems) && q.subItems.length > 1)) {
      const stmts = q.statements || (q.subItems || []).map(s => s.text);
      const total = Math.max(1, stmts.length);
      const arr = Array.isArray(ans) ? ans : [];
      let matched = 0;
      for (let i = 0; i < total; i++) {
        const expected = Array.isArray(q.subItems) ? Boolean(q.subItems[i]?.isCorrect) : Boolean(q.correct?.[i]);
        if (typeof arr[i] === "boolean" && arr[i] === expected) matched += 1;
      }
      correctCount += total === 4 ? ([0, 0.1, 0.25, 0.5, 1.0][matched] || 0) : matched / total;
    } else {
      const expIdx = q.correct ?? q.correctIndex ?? 0;
      if (ans === expIdx) correctCount += 1;
    }
  });
  correctCount = Number(correctCount.toFixed(2));

  const score10 = Number(((correctCount / Math.max(1, qs.length)) * 10).toFixed(2));
  const resultObj = {
    roomCode: state.room.roomCode,
    candidateCode: state.candidateCode,
    candidateName: state.candidateName,
    score10,
    correctCount,
    totalQuestions: qs.length,
    lockedQuestionsCount: Object.keys(state.lockedQuestions).length,
    violations: state.violations,
    violationLogs: state.violationLogs,
    note,
    submittedAt: Date.now()
  };

  await persistCandidateSession({ submitted: true });
  try {
    await set(ref(rtdb, `eduguard_submissions/${state.room.roomCode}_${state.candidateCode}`), resultObj);
    await setDoc(doc(firestore, "eduguard_submissions", `${state.room.roomCode}_${state.candidateCode}`), resultObj);
  } catch {}

  dom.examView.style.display = "none";
  dom.resultView.style.display = "block";
  dom.resultSummary.textContent = `Thí sinh ${state.candidateName} (${state.candidateCode}) • Phòng ${state.room.roomCode}: ${score10}/10 điểm (Đúng ${correctCount}/${qs.length} câu, Vi phạm: ${state.violations})`;
  dom.resultDetail.textContent = JSON.stringify(resultObj, null, 2);
}

// ============================================================================
// GẮN SỰ KIỆN KHỞI ĐỘNG
// ============================================================================
dom.pledgeCheckbox.addEventListener("change", syncPledgeLockUI);
dom.roomCodeInput.addEventListener("input", refreshRejoinButtonVisibility);
dom.candidateCodeInput.addEventListener("input", refreshRejoinButtonVisibility);
dom.startExamBtn.addEventListener("click", () => handleEnterExam(false));
dom.rejoinSavedBtn.addEventListener("click", () => {
  if (!dom.pledgeCheckbox.checked) {
    showLobbyAlert("error", "Hãy tích đồng ý Cam kết quy chế trước khi khôi phục phiên đang làm!");
    return;
  }
  handleEnterExam(true);
});

dom.prevBtn.addEventListener("click", () => {
  if (state.currentQIdx > 0) {
    state.currentQIdx -= 1;
    renderQuestion();
    renderQuestionNav();
    persistCandidateSession({ submitted: false });
  }
});

dom.nextBtn.addEventListener("click", () => {
  const qs = state.room?.questions || [];
  if (state.currentQIdx === qs.length - 1) {
    submitExam("Hoàn thành và nộp bài.");
  } else {
    state.currentQIdx += 1;
    renderQuestion();
    renderQuestionNav();
    persistCandidateSession({ submitted: false });
  }
});

dom.submitExamBtn.addEventListener("click", () => submitExam("Thí sinh nhấn nút Nộp bài."));

seedBuiltinRooms();
syncPledgeLockUI();
refreshRejoinButtonVisibility();
