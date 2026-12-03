// ============================================================================
// firebase-forum.js — Hệ Thống Diễn Đàn Thảo Luận, Nhắn Tin Thời Gian Thực,
// Gọi Video/Thoại & Chia Sẻ Màn Hình Firebase + WebRTC (PeerJS)
// Quy tắc chuẩn:
//  - Tách biệt tuyệt đối Tạo phòng (chỉ Chủ phòng / GV) và Tham gia bằng mã
//  - Luồng Tham gia chỉ ĐỌC kiểm tra phòng tồn tại & đang mở (KHÔNG tự tạo phòng mới)
//  - Không gắn onDisconnect().remove() lên node phòng/kênh
// ============================================================================

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getDatabase,
  ref,
  get,
  set,
  update,
  push,
  onValue,
  off,
  onDisconnect,
  remove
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

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const rtdb = getDatabase(app);
const firestore = getFirestore(app);

const RTDB_REST_BASE = "https://hoctap-343b2-default-rtdb.firebaseio.com";
const USER_PROFILE_KEY = "eduforum_user_profile_v1";
const CHANNELS_CACHE_KEY = "eduforum_channels_cache_v1";
const POSTS_CACHE_KEY = "eduforum_posts_cache_v1";
const CREATED_ROOMS_KEY = "eduforum_created_rooms_v1";
const FORUM_TAB_ID = (() => {
  try {
    let tid = sessionStorage.getItem("eduforum_tab_id_v1");
    if (!tid) { tid = "f" + Math.random().toString(36).slice(2, 7); sessionStorage.setItem("eduforum_tab_id_v1", tid); }
    return tid;
  } catch { return "f" + Math.random().toString(36).slice(2, 7); }
})();
const DISCOVERY_CHANNEL = typeof BroadcastChannel !== "undefined"
  ? new BroadcastChannel("eduforum_sync_v1")
  : null;

// Một hàm chuẩn hóa duy nhất cho cả Chủ phòng tạo mã lẫn Thành viên nhập mã / dán link
export function normalizeRoomCode(raw) {
  const s = String(raw || "").trim();
  if (s.includes("?")) {
    try {
      const u = new URL(s.startsWith("http") ? s : `https://host/${s.replace(/^\/+/, "")}`);
      const q = u.searchParams.get("room") || u.searchParams.get("ch") || u.searchParams.get("code");
      if (q) raw = q;
    } catch {}
  } else if (s.includes("/")) {
    raw = s.split("?")[0].split("/").filter(Boolean).pop() || s;
  }
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/[.#$\[\]\/]/g, "");
}

function markCreatedRoom(code) {
  try {
    const list = JSON.parse(sessionStorage.getItem(CREATED_ROOMS_KEY) || "[]");
    const c = normalizeRoomCode(code);
    if (c && !list.includes(c)) list.push(c);
    sessionStorage.setItem(CREATED_ROOMS_KEY, JSON.stringify(list));
  } catch {}
}
function isCreatedRoom(code) {
  try {
    const list = JSON.parse(sessionStorage.getItem(CREATED_ROOMS_KEY) || "[]");
    return list.includes(normalizeRoomCode(code));
  } catch { return false; }
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const DEFAULT_CHANNELS = {
  "CHUNG-LOPHOC": {
    roomCode: "CHUNG-LOPHOC",
    title: "Kênh Thảo Luận Chung Lớp Học",
    hostUid: "system_moderator",
    hostName: "Ban Quản Trị Lớp",
    isActive: true,
    status: "open",
    isDefault: true,
    createdAt: Date.now() - 86400000
  },
  "HOI-DAP-TOAN": {
    roomCode: "HOI-DAP-TOAN",
    title: "Giải Đáp Bài Tập Toán & Khoa Học",
    hostUid: "system_moderator",
    hostName: "Tổ Bộ Môn Tự Nhiên",
    isActive: true,
    status: "open",
    isDefault: true,
    createdAt: Date.now() - 43200000
  },
  "ONTHI-DGNL": {
    roomCode: "ONTHI-DGNL",
    title: "Luyện Đề ĐGNL & Thảo Luận Trực Tiếp",
    hostUid: "system_moderator",
    hostName: "Cố Vấn ĐGNL",
    isActive: true,
    status: "open",
    isDefault: true,
    createdAt: Date.now() - 21600000
  }
};

const DEFAULT_POSTS = [
  {
    id: "post_welcome_1",
    category: "Hỏi Đáp Bài Tập",
    title: "Cách xét nhanh điều kiện xác định của hàm logarit và căn bậc chẵn?",
    body: "Mọi người cùng tổng hợp các bẫy hay gặp khi xét tập xác định y = ln(f(x)) hoặc sqrt(g(x)) nhé. Có thể nhấn bình luận bên dưới hoặc vào kênh #HOI-DAP-TOAN để chia sẻ màn hình giải bài trực tiếp.",
    authorUid: "system_moderator",
    authorName: "Cô Minh Anh",
    authorRole: "host",
    channelCode: "HOI-DAP-TOAN",
    likes: 12,
    comments: {
      c1: {
        authorName: "Nguyễn Minh Khoa",
        authorRole: "member",
        text: "Nhớ kỹ f(x) > 0 chứ không có dấu bằng với ln(f(x)) ạ!",
        createdAt: Date.now() - 1800000
      }
    },
    createdAt: Date.now() - 3600000
  },
  {
    id: "post_welcome_2",
    category: "Ôn Thi ĐGNL",
    title: "Lịch thảo luận & chữa đề tổng hợp liên môn tối nay (20:00)",
    body: "Các bạn chuẩn bị sẵn câu hỏi phần Toán tư duy và Vật lí mạch điện. Đến giờ mở kênh #ONTHI-DGNL, bất kỳ bạn nào cũng có thể bấm Chia sẻ màn hình để cả nhóm cùng góp ý bài làm.",
    authorUid: "system_moderator",
    authorName: "Thầy Quốc Bảo",
    authorRole: "host",
    channelCode: "ONTHI-DGNL",
    likes: 9,
    comments: {},
    createdAt: Date.now() - 7200000
  }
];

const dom = {
  authSection: document.getElementById("forumAuthSection"),
  authForm: document.getElementById("forumAuthForm"),
  authNameInput: document.getElementById("authNameInput"),
  authCodeInput: document.getElementById("authCodeInput"),
  authInviteNotice: document.getElementById("authInviteNotice"),
  workspace: document.getElementById("forumWorkspace"),
  userChip: document.getElementById("userChip"),
  userAvatarDot: document.getElementById("userAvatarDot"),
  userHeaderName: document.getElementById("userHeaderName"),
  userHeaderRole: document.getElementById("userHeaderRole"),
  switchProfileBtn: document.getElementById("switchProfileBtn"),
  modeTabForum: document.getElementById("modeTabForum"),
  modeTabRoom: document.getElementById("modeTabRoom"),
  forumFeedPanel: document.getElementById("forumFeedPanel"),
  roomLivePanel: document.getElementById("roomLivePanel"),
  joinRoomCodeInput: document.getElementById("joinRoomCodeInput"),
  joinRoomBtn: document.getElementById("joinRoomBtn"),
  joinRoomAlert: document.getElementById("joinRoomAlert"),
  hostCreateFormArea: document.getElementById("hostCreateFormArea"),
  memberCreateLockedNotice: document.getElementById("memberCreateLockedNotice"),
  createRoleBadge: document.getElementById("createRoleBadge"),
  createRoomTitleInput: document.getElementById("createRoomTitleInput"),
  createRoomCodeInput: document.getElementById("createRoomCodeInput"),
  createRoomBtn: document.getElementById("createRoomBtn"),
  refreshChannelsBtn: document.getElementById("refreshChannelsBtn"),
  channelsList: document.getElementById("channelsList"),
  newPostForm: document.getElementById("newPostForm"),
  postCategorySelect: document.getElementById("postCategorySelect"),
  postTitleInput: document.getElementById("postTitleInput"),
  postBodyInput: document.getElementById("postBodyInput"),
  postAttachCallCheck: document.getElementById("postAttachCallCheck"),
  postsCountLabel: document.getElementById("postsCountLabel"),
  filterCategorySelect: document.getElementById("filterCategorySelect"),
  searchPostsInput: document.getElementById("searchPostsInput"),
  forumPostsContainer: document.getElementById("forumPostsContainer"),
  activeRoomTitle: document.getElementById("activeRoomTitle"),
  activeRoomCodeBadge: document.getElementById("activeRoomCodeBadge"),
  activeRoomHost: document.getElementById("activeRoomHost"),
  activeRoomMemberCount: document.getElementById("activeRoomMemberCount"),
  callTimerText: document.getElementById("callTimerText"),
  copyActiveCodeBtn: document.getElementById("copyActiveCodeBtn"),
  leaveRoomBtn: document.getElementById("leaveRoomBtn"),
  hostCloseRoomBtn: document.getElementById("hostCloseRoomBtn"),
  forumStageWrap: document.getElementById("forumStageWrap"),
  spotlightPane: document.getElementById("spotlightPane"),
  spotlightLabel: document.getElementById("spotlightLabel"),
  spotlightVideo: document.getElementById("spotlightVideo"),
  spotlightImg: document.getElementById("spotlightImg"),
  openBoardFloatBtn: document.getElementById("openBoardFloatBtn"),
  stopScreenBtn: document.getElementById("stopScreenBtn"),
  forumSharePickerModal: document.getElementById("forumSharePickerModal"),
  closeSharePickerBtn: document.getElementById("closeSharePickerBtn"),
  optNativeShareBtn: document.getElementById("optNativeShareBtn"),
  optBoardShareBtn: document.getElementById("optBoardShareBtn"),
  optRearCamShareBtn: document.getElementById("optRearCamShareBtn"),
  forumBoardModal: document.getElementById("forumBoardModal"),
  forumBoardMinBtn: document.getElementById("forumBoardMinBtn"),
  forumBoardStopBtn: document.getElementById("forumBoardStopBtn"),
  forumBoardClearBtn: document.getElementById("forumBoardClearBtn"),
  forumBoardImgInput: document.getElementById("forumBoardImgInput"),
  forumBoardCanvas: document.getElementById("forumBoardCanvas"),
  callVideoGrid: document.getElementById("callVideoGrid"),
  localCallVideo: document.getElementById("localCallVideo"),
  localCallFallback: document.getElementById("localCallFallback"),
  callStatusHint: document.getElementById("callStatusHint"),
  localTileLabel: document.getElementById("localTileLabel"),
  startCallBtn: document.getElementById("startCallBtn"),
  toggleMicBtn: document.getElementById("toggleMicBtn"),
  toggleCamBtn: document.getElementById("toggleCamBtn"),
  shareScreenBtn: document.getElementById("shareScreenBtn"),
  recordCallBtn: document.getElementById("recordCallBtn"),
  leaveCallBtn: document.getElementById("leaveCallBtn"),
  recordedFilesBox: document.getElementById("recordedFilesBox"),
  roomChatMessages: document.getElementById("roomChatMessages"),
  chatRoomStatusLabel: document.getElementById("chatRoomStatusLabel"),
  roomChatForm: document.getElementById("roomChatForm"),
  roomChatInput: document.getElementById("roomChatInput"),
  roomMembersList: document.getElementById("roomMembersList"),
  toastStack: document.getElementById("toastStack")
};

let userProfile = null;
let channelsMap = { ...DEFAULT_CHANNELS };
let postsMap = {};
let activeRoom = null;
let activeRoomIsHost = false;
let inviteRoomCode = "";
let myForumKey = "";
let rtdbForumMembers = {};
let bcForumMembers = {};
let leftForumKeys = {};
let forumHeartbeatTimer = null;
let forumSweepTimer = null;
let peer = null;
let myPeerId = "";
let localStream = null;
let screenStream = null;
let micEnabled = true;
let camEnabled = true;
let callStartedAt = 0;
let callTimerId = null;
let mediaRecorder = null;
let recordedChunks = [];
const peerCalls = {};
let screenCalls = {};
let screenRelayTimer = null;
let activeRemoteScreen = null;
let remoteScreenStream = null;
let incomingScreenCall = null;
let boardPresenterActive = false;
let localScreenMeta = null;
let dismissedScreenAt = 0;
let boundMessagesRef = null;
let boundMembersRef = null;
let boundScreenRef = null;
let boundScreenFrameRef = null;
let boundPostsRef = null;
let boundChannelsRef = null;

function isMobileViewportOrTouch() {
  return Boolean(
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") ||
    (window.matchMedia && window.matchMedia("(max-width: 768px)").matches && ("ontouchstart" in window || navigator.maxTouchPoints > 0))
  );
}

async function captureDisplayMediaSafe() {
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== "function") {
    return { stream: null, unsupported: true };
  }
  const mobile = isMobileViewportOrTouch();
  const attempts = mobile
    ? [{ video: true, audio: false }]
    : [{ video: { frameRate: { ideal: 24, max: 30 } }, audio: true }, { video: true, audio: false }];
  let lastErr = null;
  for (const c of attempts) {
    try {
      const s = await navigator.mediaDevices.getDisplayMedia(c);
      if (s) return { stream: s, unsupported: false };
    } catch (e) {
      lastErr = e;
      if (e?.name === "NotAllowedError" || e?.name === "AbortError") {
        return { stream: null, unsupported: false, canceled: true };
      }
    }
  }
  return { stream: null, unsupported: lastErr?.name === "NotSupportedError" || lastErr?.name === "TypeError" || mobile, canceled: false };
}

async function captureRearCameraStream() {
  if (!navigator.mediaDevices?.getUserMedia) return null;
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 15 } },
      audio: false
    });
  } catch {
    try {
      return await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, height: { ideal: 540 } }, audio: false });
    } catch { return null; }
  }
}

let relayCanvasEl = null;
function captureFrameJpeg(srcEl, maxW = 720, quality = 0.54) {
  try {
    if (!srcEl) return "";
    const wSrc = srcEl.videoWidth || srcEl.width || 0;
    const hSrc = srcEl.videoHeight || srcEl.height || 0;
    if (!wSrc || !hSrc) return "";
    const scale = Math.min(1, maxW / wSrc);
    const w = Math.max(160, Math.round(wSrc * scale));
    const h = Math.max(90, Math.round(hSrc * scale));
    if (!relayCanvasEl) relayCanvasEl = document.createElement("canvas");
    if (relayCanvasEl.width !== w || relayCanvasEl.height !== h) {
      relayCanvasEl.width = w;
      relayCanvasEl.height = h;
    }
    const ctx = relayCanvasEl.getContext("2d");
    ctx.drawImage(srcEl, 0, 0, w, h);
    return relayCanvasEl.toDataURL("image/jpeg", quality);
  } catch { return ""; }
}

const ForumBoardPresenter = (() => {
  let bound = false, drawing = false, color = "#0f172a", lastX = 0, lastY = 0, onStopCb = null, canvasStream = null;
  function clearCanvas() {
    const cv = dom.forumBoardCanvas;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#64748b";
    ctx.font = "600 18px sans-serif";
    ctx.fillText("Bảng Trình Chiếu: Vẽ trực tiếp hoặc bấm 'Tải ảnh / Slide từ máy'", 32, 42);
  }
  function drawFromPointer(e) {
    const cv = dom.forumBoardCanvas;
    if (!cv || !drawing) return;
    const rect = cv.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (cv.width / Math.max(1, rect.width));
    const y = (e.clientY - rect.top) * (cv.height / Math.max(1, rect.height));
    const ctx = cv.getContext("2d");
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
    lastX = x; lastY = y;
  }
  function initOnce() {
    if (bound || !dom.forumBoardCanvas) return;
    bound = true;
    const cv = dom.forumBoardCanvas;
    cv.addEventListener("pointerdown", e => {
      drawing = true;
      const rect = cv.getBoundingClientRect();
      lastX = (e.clientX - rect.left) * (cv.width / Math.max(1, rect.width));
      lastY = (e.clientY - rect.top) * (cv.height / Math.max(1, rect.height));
      cv.setPointerCapture?.(e.pointerId);
    });
    cv.addEventListener("pointermove", drawFromPointer);
    ["pointerup", "pointercancel"].forEach(ev => cv.addEventListener(ev, () => { drawing = false; }));
    dom.forumBoardImgInput?.addEventListener("change", e => {
      const f = e.target?.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          const ctx = cv.getContext("2d");
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(0, 0, cv.width, cv.height);
          const ratio = Math.min(cv.width / img.width, cv.height / img.height);
          const dw = img.width * ratio, dh = img.height * ratio;
          ctx.drawImage(img, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(f);
      e.target.value = "";
    });
    dom.forumBoardClearBtn?.addEventListener("click", clearCanvas);
    dom.forumBoardMinBtn?.addEventListener("click", hideOverlay);
    dom.forumBoardStopBtn?.addEventListener("click", stopAndClose);
    document.querySelectorAll("[data-board-color]").forEach(btn => {
      btn.addEventListener("click", () => { color = btn.getAttribute("data-board-color") || "#0f172a"; });
    });
  }
  function start(onStop) {
    initOnce();
    clearCanvas();
    onStopCb = onStop || null;
    dom.forumBoardModal?.classList.remove("hidden");
    const cv = dom.forumBoardCanvas;
    canvasStream = cv?.captureStream ? cv.captureStream(15) : null;
    return canvasStream;
  }
  function showOverlay() { dom.forumBoardModal?.classList.remove("hidden"); }
  function hideOverlay() { dom.forumBoardModal?.classList.add("hidden"); }
  function stopAndClose() {
    hideOverlay();
    if (canvasStream) { canvasStream.getTracks().forEach(t => t.stop()); canvasStream = null; }
    if (typeof onStopCb === "function") { const cb = onStopCb; onStopCb = null; cb(); }
  }
  return { start, showOverlay, hideOverlay, stopAndClose };
})();

function showToast(msg, kind = "info") {
  const colors = {
    info: "bg-slate-900 text-white",
    success: "bg-emerald-700 text-white",
    warn: "bg-amber-600 text-white",
    error: "bg-rose-700 text-white"
  };
  const el = document.createElement("div");
  el.className = `pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold ${colors[kind] || colors.info}`;
  el.textContent = msg;
  dom.toastStack.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function setModeTab(tab) {
  const isForum = tab === "forum";
  dom.forumFeedPanel.classList.toggle("hidden", !isForum);
  dom.roomLivePanel.classList.toggle("hidden", isForum);
  dom.modeTabForum.className = isForum
    ? "px-3.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white"
    : "px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-300 hover:text-white";
  dom.modeTabRoom.className = !isForum
    ? "px-3.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white"
    : "px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-300 hover:text-white";
}

function updateProfileUI() {
  if (!userProfile) {
    dom.authSection.classList.remove("hidden");
    dom.workspace.classList.add("hidden");
    dom.userChip.classList.add("hidden");
    if (dom.authInviteNotice && inviteRoomCode) {
      dom.authInviteNotice.innerHTML = `Đang tham gia phòng <strong class="font-mono text-blue-700">${escapeHtml(inviteRoomCode)}</strong> bằng link mời — Vai trò cố định: <strong class="text-emerald-700">Học sinh</strong>.`;
    }
    return;
  }
  dom.authSection.classList.add("hidden");
  dom.workspace.classList.remove("hidden");
  dom.userChip.classList.remove("hidden");

  const inviteOnly = Boolean(inviteRoomCode);
  dom.userAvatarDot.textContent = userProfile.name.charAt(0).toUpperCase();
  dom.userHeaderName.textContent = userProfile.name;
  dom.userHeaderRole.textContent = activeRoom ? (activeRoomIsHost ? "Chủ phòng" : "Học sinh") : (inviteOnly ? "Học sinh" : "Thành viên");
  dom.localTileLabel.textContent = `${userProfile.name} (Bạn)`;

  dom.hostCreateFormArea.classList.toggle("hidden", inviteOnly);
  dom.memberCreateLockedNotice.classList.toggle("hidden", !inviteOnly);
  dom.createRoleBadge.textContent = inviteOnly ? "Đã khóa (Link mời)" : "Làm Chủ phòng";

  dom.postAttachCallCheck.disabled = inviteOnly;
  if (inviteOnly) dom.postAttachCallCheck.checked = false;
}

function loadCachedStores() {
  try {
    const ch = JSON.parse(localStorage.getItem(CHANNELS_CACHE_KEY) || "null");
    if (ch && typeof ch === "object") channelsMap = { ...DEFAULT_CHANNELS, ...ch };
  } catch {}
  try {
    const ps = JSON.parse(localStorage.getItem(POSTS_CACHE_KEY) || "null");
    if (ps && typeof ps === "object" && Object.keys(ps).length) {
      postsMap = ps;
    } else {
      DEFAULT_POSTS.forEach(p => { postsMap[p.id] = p; });
    }
  } catch {
    DEFAULT_POSTS.forEach(p => { postsMap[p.id] = p; });
  }
}

function saveChannelsCache() {
  try { localStorage.setItem(CHANNELS_CACHE_KEY, JSON.stringify(channelsMap)); } catch {}
}

function savePostsCache() {
  try { localStorage.setItem(POSTS_CACHE_KEY, JSON.stringify(postsMap)); } catch {}
}

// ============================================================================
// 1. LUỒNG DIỄN ĐÀN BÀI VIẾT & BÌNH LUẬN THỜI GIAN THỰC FIREBASE
// ============================================================================
function renderPostsFeed() {
  const catFilter = dom.filterCategorySelect.value;
  const query = dom.searchPostsInput.value.trim().toLowerCase();

  const items = Object.values(postsMap)
    .filter(p => catFilter === "ALL" || p.category === catFilter)
    .filter(p => !query || `${p.title} ${p.body} ${p.authorName}`.toLowerCase().includes(query))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  dom.postsCountLabel.textContent = String(items.length);
  if (!items.length) {
    dom.forumPostsContainer.innerHTML = `
      <div class="p-6 text-center rounded-xl bg-slate-50 text-slate-500 text-xs font-semibold">
        Chưa có bài viết nào phù hợp bộ lọc. Hãy là người đầu tiên đặt câu hỏi thảo luận!
      </div>`;
    return;
  }

  dom.forumPostsContainer.innerHTML = items.map(post => {
    const comments = post.comments ? Object.values(post.comments).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)) : [];
    const timeStr = new Date(post.createdAt || Date.now()).toLocaleString("vi-VN", {
      hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit"
    });
    const roleTag = post.authorRole === "host" ? "Chủ phòng / GV" : "Thành viên / SV";
    const roomBadge = post.channelCode
      ? `<button type="button" data-open-room="${escapeHtml(post.channelCode)}" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold">
          <i class="fa-solid fa-video mr-1"></i> Vào Gọi &amp; Share MH (${escapeHtml(post.channelCode)})
        </button>`
      : "";

    return `
      <article class="p-4 sm:p-5 rounded-2xl bg-slate-50 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-extrabold">${escapeHtml(post.category)}</span>
            <span class="text-xs font-bold text-slate-800">${escapeHtml(post.authorName)}</span>
            <span class="text-[10px] px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">${roleTag}</span>
          </div>
          <span class="text-[11px] text-slate-500">${timeStr}</span>
        </div>

        <div>
          <h3 class="font-extrabold text-sm sm:text-base text-slate-900">${escapeHtml(post.title)}</h3>
          <p class="text-xs sm:text-sm text-slate-700 mt-1 whitespace-pre-line leading-relaxed">${escapeHtml(post.body)}</p>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
          <div class="flex items-center gap-2">
            <button type="button" data-like-post="${escapeHtml(post.id)}" class="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-xs font-bold border border-slate-200">
              <i class="fa-solid fa-heart text-rose-500 mr-1"></i> Hữu ích (${Number(post.likes || 0)})
            </button>
            <span class="text-xs font-bold text-slate-600"><i class="fa-regular fa-comment-dots mr-1"></i> ${comments.length} bình luận</span>
          </div>
          ${roomBadge}
        </div>

        <div class="space-y-2 pt-1">
          ${comments.map(c => `
            <div class="px-3 py-2 rounded-xl bg-white text-xs">
              <div class="flex items-center justify-between text-[10px] text-slate-500">
                <strong class="text-slate-900">${escapeHtml(c.authorName)} (${c.authorRole === "host" ? "GV" : "SV"})</strong>
                <span>${new Date(c.createdAt || Date.now()).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
              <p class="text-slate-700 mt-0.5">${escapeHtml(c.text)}</p>
            </div>
          `).join("")}

          <form data-comment-form="${escapeHtml(post.id)}" class="flex gap-2 pt-1">
            <input type="text" required placeholder="Viết bình luận hoặc gợi ý lời giải..."
              class="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <button type="submit" class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold">Trả lời</button>
          </form>
        </div>
      </article>`;
  }).join("");
}

async function createForumPost(e) {
  e.preventDefault();
  if (!userProfile) return;
  const category = dom.postCategorySelect.value;
  const title = dom.postTitleInput.value.trim();
  const body = dom.postBodyInput.value.trim();
  if (!title || !body) return;

  let linkedChannelCode = "";
  if (dom.postAttachCallCheck.checked && !inviteRoomCode) {
    linkedChannelCode = normalizeRoomCode(`TOPIC-${Math.random().toString(36).substring(2, 6)}`);
    const chMeta = {
      roomCode: linkedChannelCode,
      title: `Thảo luận: ${title}`,
      hostUid: userProfile.uid,
      hostName: userProfile.name,
      isActive: true,
      status: "open",
      createdAt: Date.now(),
      endsAt: Date.now() + 24 * 60 * 60 * 1000
    };
    markCreatedRoom(linkedChannelCode);
    channelsMap[linkedChannelCode] = chMeta;
    saveChannelsCache();
    set(ref(rtdb, `forum_channels/${linkedChannelCode}/meta`), chMeta).catch(() => {});
    setDoc(doc(firestore, "forum_channels", linkedChannelCode), chMeta, { merge: true }).catch(() => {});
  }

  const postId = `post_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const postObj = {
    id: postId,
    category,
    title,
    body,
    authorUid: userProfile.uid,
    authorName: userProfile.name,
    authorRole: userProfile.role,
    channelCode: linkedChannelCode,
    likes: 0,
    comments: {},
    createdAt: Date.now()
  };

  postsMap[postId] = postObj;
  savePostsCache();
  renderPostsFeed();
  renderChannelsSidebar();

  set(ref(rtdb, `forum_posts/${postId}`), postObj).catch(() => {});
  setDoc(doc(firestore, "forum_posts", postId), postObj, { merge: true }).catch(() => {});
  DISCOVERY_CHANNEL?.postMessage({ type: "POST_UPDATED", post: postObj });

  dom.postTitleInput.value = "";
  dom.postBodyInput.value = "";
  dom.postAttachCallCheck.checked = false;
  showToast("Đã đăng bài viết lên Diễn đàn Firebase!", "success");
}

// ============================================================================
// 2. TÁCH BIỆT TẠO PHÒNG (CHỈ HOST) VS THAM GIA BẰNG MÃ (CHỈ ĐỌC)
// ============================================================================
function renderChannelsSidebar() {
  const list = Object.values(channelsMap)
    .filter(c => c && c.roomCode)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  dom.channelsList.innerHTML = list.map(ch => {
    const isClosed = ch.isActive === false || ch.status === "closed";
    const isActiveHere = activeRoom?.roomCode === ch.roomCode;
    return `
      <div class="p-3 rounded-xl ${isActiveHere ? "bg-blue-50 border border-blue-200" : "bg-slate-50"} flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="font-mono text-[11px] font-extrabold text-blue-700">${escapeHtml(ch.roomCode)}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${isClosed ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}">${isClosed ? "Đã đóng" : "Mở"}</span>
          </div>
          <p class="text-xs font-bold text-slate-800 truncate mt-0.5">${escapeHtml(ch.title)}</p>
        </div>
        <button type="button" data-pick-channel="${escapeHtml(ch.roomCode)}" ${isClosed ? "disabled" : ""}
          class="px-3 py-1.5 rounded-lg bg-slate-900 disabled:opacity-40 hover:bg-blue-700 text-white text-[11px] font-bold shrink-0">
          Vào
        </button>
      </div>`;
  }).join("");
}

// Tạo phòng mới -> người tạo làm Chủ phòng; nếu nhập đúng mã đang mở -> vào đúng phòng hiện tại
async function hostCreateForumRoom() {
  if (!userProfile) return;
  if (inviteRoomCode) {
    showToast("Đang tham gia bằng link mời — chỉ được vào phòng với vai trò Học sinh!", "error");
    return;
  }

  const customCode = normalizeRoomCode(dom.createRoomCodeInput.value);
  if (customCode) {
    let existing = DEFAULT_CHANNELS[customCode] || channelsMap[customCode] || null;
    if (!existing) {
      try {
        const s = await Promise.race([get(ref(rtdb, `forum_channels/${customCode}/meta`)), new Promise((_, r) => setTimeout(() => r(new Error("TO")), 2200))]);
        if (s.exists()) existing = s.val();
      } catch {}
    }
    if (!existing) {
      try {
        const d = await Promise.race([getDoc(doc(firestore, "forum_channels", customCode)), new Promise((_, r) => setTimeout(() => r(new Error("TO")), 2200))]);
        if (d.exists()) existing = d.data();
      } catch {}
    }
    if (existing && existing.isActive !== false && existing.status !== "closed" && (!existing.endsAt || Date.now() <= existing.endsAt)) {
      const own = isCreatedRoom(existing.roomCode);
      channelsMap[existing.roomCode] = existing;
      saveChannelsCache();
      renderChannelsSidebar();
      showToast(own ? `Đang quay lại đúng phòng "${existing.roomCode}" (Chủ phòng)!` : `Phòng "${existing.roomCode}" đang mở — đưa bạn vào với vai trò Học sinh!`, "info");
      enterExistingRoom({ ...existing, _asHost: own });
      return;
    }
  }
  const code = customCode || normalizeRoomCode(`ROOM-${Math.random().toString(36).substring(2, 6)}`);
  const title = dom.createRoomTitleInput.value.trim() || `Phòng Thảo Luận ${code}`;

  const meta = {
    roomCode: code,
    title,
    hostUid: userProfile.uid,
    hostName: userProfile.name,
    isActive: true,
    status: "open",
    createdAt: Date.now(),
    endsAt: Date.now() + 24 * 60 * 60 * 1000
  };

  markCreatedRoom(code);
  channelsMap[code] = meta;
  saveChannelsCache();
  renderChannelsSidebar();

  // Lưu cả RTDB + Firestore (KHÔNG gắn onDisconnect().remove() lên phòng)
  set(ref(rtdb, `forum_channels/${code}/meta`), meta).catch(() => {});
  setDoc(doc(firestore, "forum_channels", code), meta, { merge: true }).catch(() => {});
  DISCOVERY_CHANNEL?.postMessage({ type: "CHANNEL_CREATED", meta });

  dom.createRoomCodeInput.value = "";
  dom.createRoomTitleInput.value = "";
  showToast(`Đã tạo phòng "${code}" (Chủ phòng)!`, "success");
  enterExistingRoom({ ...meta, _asHost: true });
}

// LUỒNG THAM GIA PHÒNG BẰNG MÃ: TUYỆT ĐỐI CHỈ ĐỌC — KHÔNG TỰ TẠO PHÒNG MỚI
async function joinForumRoomByCode(rawCodeInput) {
  dom.joinRoomAlert.classList.add("hidden");
  const code = normalizeRoomCode(rawCodeInput ?? dom.joinRoomCodeInput.value);
  if (!code) {
    showToast("Vui lòng nhập mã phòng cần tham gia!", "warn");
    return;
  }

  let foundMeta = null;
  let netError = false;

  // 1. Kiểm tra kênh mặc định sẵn có của hệ thống (chỉ đọc)
  if (DEFAULT_CHANNELS[code]) {
    foundMeta = DEFAULT_CHANNELS[code];
  }

  // 2. Truy vấn Firebase RTDB đúng mã chuẩn hóa
  if (!foundMeta) {
    try {
      const snap = await Promise.race([
        get(ref(rtdb, `forum_channels/${code}/meta`)),
        new Promise((_, rej) => setTimeout(() => rej(new Error("TIMEOUT")), 2800))
      ]);
      if (snap.exists()) {
        foundMeta = snap.val();
      } else {
        const meetSnap = await Promise.race([
          get(ref(rtdb, `edumeet_rooms/${code}/meta`)),
          new Promise((_, rej) => setTimeout(() => rej(new Error("TIMEOUT")), 2800))
        ]);
        if (meetSnap.exists()) {
          const m = meetSnap.val();
          foundMeta = { ...m, roomCode: normalizeRoomCode(m.roomCode || m.code || code) };
        }
      }
    } catch {
      netError = true;
    }
  }

  // 3. Truy vấn Firestore đúng document mã chuẩn hóa
  if (!foundMeta) {
    try {
      const ds = await Promise.race([
        getDoc(doc(firestore, "forum_channels", code)),
        new Promise((_, rej) => setTimeout(() => rej(new Error("TIMEOUT")), 2800))
      ]);
      if (ds.exists()) {
        foundMeta = ds.data();
      } else {
        const mds = await Promise.race([
          getDoc(doc(firestore, "edumeet_rooms", code)),
          new Promise((_, rej) => setTimeout(() => rej(new Error("TIMEOUT")), 2800))
        ]);
        if (mds.exists()) {
          const m = mds.data();
          foundMeta = { ...m, roomCode: normalizeRoomCode(m.roomCode || m.code || code) };
        }
      }
    } catch {
      netError = true;
    }
  }

  // 4. Đọc bộ nhớ đồng bộ cục bộ (cùng trình duyệt / BroadcastChannel) - CHỈ ĐỌC
  if (!foundMeta && channelsMap[code]) {
    foundMeta = channelsMap[code];
  }

  // Không tìm thấy -> DỪNG NGAY, không gọi tạo phòng mới!
  if (!foundMeta) {
    dom.joinRoomAlert.textContent = netError
      ? "Lỗi kết nối mạng tạm thời — Không thể kiểm tra mã phòng trên Firebase."
      : `Không tìm thấy phòng với mã "${code}". Vui lòng kiểm tra lại mã do chủ phòng chia sẻ.`;
    dom.joinRoomAlert.classList.remove("hidden");
    return;
  }

  // Đã đóng / hết hạn -> DỪNG NGAY, không ghi đè mở lại
  const isClosed = foundMeta.isActive === false || foundMeta.status === "closed";
  const isExpired = typeof foundMeta.endsAt === "number" && Date.now() > foundMeta.endsAt;
  if (isClosed || isExpired) {
    dom.joinRoomAlert.textContent = `Phòng "${foundMeta.roomCode || code}" đã đóng hoặc kết thúc.`;
    dom.joinRoomAlert.classList.remove("hidden");
    return;
  }

  // Tham gia bằng mã hoặc link luôn ở vai trò Học sinh
  enterExistingRoom({ ...foundMeta, _asHost: false });
}

// ============================================================================
// 3. VÀO PHÒNG CHAT + GỌI VIDEO/THOẠI + CHIA SẺ MÀN HÌNH (XÓA NGAY KHI RỜI PHÒNG)
// ============================================================================
function unbindRoomListeners() {
  clearInterval(forumHeartbeatTimer);
  clearInterval(forumSweepTimer);
  clearInterval(screenRelayTimer);
  screenRelayTimer = null;
  if (boundMessagesRef) { off(boundMessagesRef); boundMessagesRef = null; }
  if (boundMembersRef) { off(boundMembersRef); boundMembersRef = null; }
  if (boundScreenRef) { off(boundScreenRef); boundScreenRef = null; }
  if (boundScreenFrameRef) { off(boundScreenFrameRef); boundScreenFrameRef = null; }
}

function isForumMemberActive(m, key) {
  if (!m || !key || m.status === "left") return false;
  const lTs = leftForumKeys[key] || 0;
  if (lTs && (m.joinedAt || 0) <= lTs && (m.lastSeenAt || 0) <= lTs) return false;
  if (m.lastSeenAt && Date.now() - m.lastSeenAt > 18000) return false;
  return true;
}

function buildForumMemberDoc() {
  return {
    memberKey: myForumKey,
    peerId: myPeerId || "",
    uid: userProfile?.uid || "",
    name: userProfile?.name || "Học sinh",
    isHost: Boolean(activeRoomIsHost),
    role: activeRoomIsHost ? "host" : "member",
    inCall: Boolean(localStream),
    status: "active",
    lastSeenAt: Date.now(),
    joinedAt: Date.now()
  };
}

function removeForumMemberImmediately(roomCode, fKey, isUnload = false) {
  if (!roomCode || !fKey) return;
  const at = Date.now();
  DISCOVERY_CHANNEL?.postMessage({ type: "FORUM_MEMBER_LEAVE", roomCode, memberKey: fKey, at });
  remove(ref(rtdb, `forum_channels/${roomCode}/members/${fKey}`)).catch(() => {});
  if (screenStream) {
    remove(ref(rtdb, `forum_channels/${roomCode}/screenShare`)).catch(() => {});
    remove(ref(rtdb, `forum_channels/${roomCode}/screenFrame`)).catch(() => {});
  }
  if (isUnload && typeof fetch === "function") {
    try {
      fetch(`${RTDB_REST_BASE}/forum_channels/${encodeURIComponent(roomCode)}/members/${encodeURIComponent(fKey)}.json`, {
        method: "DELETE", keepalive: true
      }).catch(() => {});
      if (screenStream) {
        fetch(`${RTDB_REST_BASE}/forum_channels/${encodeURIComponent(roomCode)}/screenShare.json`, { method: "DELETE", keepalive: true }).catch(() => {});
        fetch(`${RTDB_REST_BASE}/forum_channels/${encodeURIComponent(roomCode)}/screenFrame.json`, { method: "DELETE", keepalive: true }).catch(() => {});
      }
    } catch {}
  }
}

function applyForumRemoteScreenMeta(info) {
  if (!info || !info.active) {
    activeRemoteScreen = null;
    remoteScreenStream = null;
    if (!screenStream) {
      if (dom.spotlightVideo) dom.spotlightVideo.srcObject = null;
      if (dom.spotlightImg) { dom.spotlightImg.removeAttribute("src"); dom.spotlightImg.classList.add("hidden"); }
      dom.openBoardFloatBtn?.classList.add("hidden");
      dom.spotlightPane?.classList.add("hidden");
      dom.spotlightPane?.classList.remove("flex");
      dom.forumStageWrap?.classList.remove("mode-spotlight");
      dom.forumStageWrap?.classList.add("mode-grid");
    }
    return;
  }
  if (info.senderKey === myForumKey || screenStream) return;
  activeRemoteScreen = info;
  if (dismissedScreenAt && info.startedAt && dismissedScreenAt === info.startedAt) return;
  const modeTxt = info.mode === "board" ? " (Bảng vẽ / Ảnh)" : info.mode === "rear-cam" ? " (Camera sau)" : "";
  dom.spotlightLabel.textContent = `${info.name || "Thành viên"} đang trình chiếu${modeTxt}`;
  dom.openBoardFloatBtn?.classList.add("hidden");
  dom.spotlightPane?.classList.remove("hidden");
  dom.spotlightPane?.classList.add("flex");
  dom.forumStageWrap?.classList.remove("mode-grid");
  dom.forumStageWrap?.classList.add("mode-spotlight");
}

function applyForumRemoteScreenFrame(frameObj) {
  if (!frameObj || !frameObj.dataUrl || frameObj.senderKey === myForumKey || screenStream) return;
  if (dismissedScreenAt && activeRemoteScreen?.startedAt && dismissedScreenAt === activeRemoteScreen.startedAt) return;
  const hasLiveWebRtc = Boolean(remoteScreenStream && remoteScreenStream.getVideoTracks().some(t => t.readyState === "live"));
  if (hasLiveWebRtc) return;
  if (dom.spotlightImg) {
    dom.spotlightImg.src = frameObj.dataUrl;
    dom.spotlightImg.classList.remove("hidden");
  }
  dom.spotlightVideo?.classList.add("hidden");
  dom.spotlightLabel.textContent = `${frameObj.name || activeRemoteScreen?.name || "Thành viên"} đang chia sẻ màn hình`;
  dom.openBoardFloatBtn?.classList.add("hidden");
  dom.spotlightPane?.classList.remove("hidden");
  dom.spotlightPane?.classList.add("flex");
  dom.forumStageWrap?.classList.remove("mode-grid");
  dom.forumStageWrap?.classList.add("mode-spotlight");
}

function recomputeForumRoomMembers() {
  if (!activeRoom || !userProfile) return;
  const map = {};
  [bcForumMembers, rtdbForumMembers].forEach(src => {
    Object.entries(src || {}).forEach(([k, m]) => {
      const fk = m?.memberKey || k;
      if (isForumMemberActive(m, fk)) map[fk] = { ...(map[fk] || {}), ...m, memberKey: fk };
    });
  });
  if (myForumKey) {
    map[myForumKey] = { ...(map[myForumKey] || {}), ...buildForumMemberDoc() };
  }
  const list = Object.values(map);
  renderRoomMembers(list);

  if (peer && myPeerId && localStream) {
    const activePeerIds = new Set(list.filter(m => m.inCall && m.peerId).map(m => m.peerId));
    Object.keys(peerCalls).forEach(pid => {
      if (!activePeerIds.has(pid)) {
        removeRemoteVideoTile(pid);
        delete peerCalls[pid];
      }
    });
    list.forEach(m => {
      if (m.peerId && m.peerId !== myPeerId && m.inCall && !peerCalls[m.peerId]) {
        try {
          const call = peer.call(m.peerId, localStream, { metadata: { kind: "camera", memberKey: myForumKey, name: userProfile?.name || "Thành viên" } });
          if (call) {
            call.on("stream", remStream => attachRemoteVideoTile(m.peerId, remStream, m.name));
            peerCalls[m.peerId] = call;
          }
        } catch {}
      }
    });
  }

  const activeKeys = new Set(list.map(m => m.memberKey));
  Object.keys(screenCalls).forEach(fk => {
    if (!activeKeys.has(fk) || !screenStream) {
      try { screenCalls[fk]?.close?.(); } catch {}
      delete screenCalls[fk];
    }
  });
  if (screenStream && peer && myPeerId) {
    list.forEach(m => {
      if (m.peerId && m.peerId !== myPeerId && !screenCalls[m.memberKey]) {
        try {
          const sc = peer.call(m.peerId, screenStream, { metadata: { kind: "screen", memberKey: myForumKey, name: userProfile?.name || "Thành viên" } });
          if (sc) screenCalls[m.memberKey] = sc;
        } catch {}
      }
    });
  }
}

function enterExistingRoom(meta) {
  if (activeRoom && myForumKey) {
    removeForumMemberImmediately(activeRoom.roomCode, myForumKey, false);
  }
  leaveActiveCallOnly();
  unbindRoomListeners();
  if (peer) { peer.destroy(); peer = null; myPeerId = ""; }
  Object.values(screenCalls).forEach(c => { try { c?.close?.(); } catch {} });
  screenCalls = {};
  if (incomingScreenCall) { try { incomingScreenCall.close(); } catch {} incomingScreenCall = null; }
  activeRemoteScreen = null;
  remoteScreenStream = null;
  dismissedScreenAt = 0;

  activeRoomIsHost = Boolean(meta?._asHost === true);
  activeRoom = { ...meta, roomCode: normalizeRoomCode(meta.roomCode || meta.code) };
  myForumKey = `${userProfile.uid}__${FORUM_TAB_ID}`;
  rtdbForumMembers = {};
  bcForumMembers = {};
  delete leftForumKeys[myForumKey];

  channelsMap[activeRoom.roomCode] = activeRoom;
  saveChannelsCache();
  renderChannelsSidebar();
  updateProfileUI();

  setModeTab("room");
  dom.activeRoomTitle.textContent = activeRoom.title || activeRoom.roomCode;
  dom.activeRoomCodeBadge.textContent = activeRoom.roomCode;
  dom.activeRoomHost.textContent = activeRoom.hostName || "Chủ phòng";
  dom.hostCloseRoomBtn.classList.toggle(
    "hidden",
    !(activeRoomIsHost && !activeRoom.isDefault)
  );

  // Đồng bộ Chat thời gian thực qua Firebase RTDB
  boundMessagesRef = ref(rtdb, `forum_channels/${activeRoom.roomCode}/messages`);
  onValue(boundMessagesRef, snap => {
    const msgs = Object.values(snap.val() || {}).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    renderChatMessages(msgs);
  });

  // Đồng bộ Thành viên trực tuyến trong phòng
  boundMembersRef = ref(rtdb, `forum_channels/${activeRoom.roomCode}/members`);
  const myMRef = ref(rtdb, `forum_channels/${activeRoom.roomCode}/members/${myForumKey}`);
  const initDoc = buildForumMemberDoc();
  bcForumMembers[myForumKey] = initDoc;
  recomputeForumRoomMembers();
  set(myMRef, initDoc).catch(() => {});
  onDisconnect(myMRef).remove();

  onValue(boundMembersRef, snap => {
    const val = snap.val() || {};
    Object.keys(rtdbForumMembers).forEach(k => {
      if (!val[k]) { leftForumKeys[k] = Date.now(); delete bcForumMembers[k]; }
    });
    rtdbForumMembers = val;
    recomputeForumRoomMembers();
  });

  boundScreenRef = ref(rtdb, `forum_channels/${activeRoom.roomCode}/screenShare`);
  onValue(boundScreenRef, snap => applyForumRemoteScreenMeta(snap.val()));
  boundScreenFrameRef = ref(rtdb, `forum_channels/${activeRoom.roomCode}/screenFrame`);
  onValue(boundScreenFrameRef, snap => applyForumRemoteScreenFrame(snap.val()));

  initCallPeer();

  DISCOVERY_CHANNEL?.postMessage({ type: "FORUM_MEMBER_UPSERT", roomCode: activeRoom.roomCode, member: initDoc });
  DISCOVERY_CHANNEL?.postMessage({ type: "FORUM_MEMBER_PING", roomCode: activeRoom.roomCode });

  forumHeartbeatTimer = setInterval(() => {
    if (!activeRoom || !myForumKey) return;
    const d = buildForumMemberDoc();
    update(ref(rtdb, `forum_channels/${activeRoom.roomCode}/members/${myForumKey}`), { lastSeenAt: d.lastSeenAt, peerId: d.peerId, inCall: d.inCall }).catch(() => {});
    DISCOVERY_CHANNEL?.postMessage({ type: "FORUM_MEMBER_UPSERT", roomCode: activeRoom.roomCode, member: d });
  }, 6000);
  forumSweepTimer = setInterval(() => recomputeForumRoomMembers(), 5000);
}

function leaveCurrentForumRoom(isUnload = false) {
  const chCode = activeRoom?.roomCode;
  const fk = myForumKey;
  unbindRoomListeners();
  removeForumMemberImmediately(chCode, fk, Boolean(isUnload));
  if (isUnload) return;
  stopScreenShare();
  ForumBoardPresenter.hideOverlay();
  dom.forumSharePickerModal?.classList.add("hidden");
  leaveActiveCallOnly();
  if (incomingScreenCall) { try { incomingScreenCall.close(); } catch {} incomingScreenCall = null; }
  activeRemoteScreen = null;
  remoteScreenStream = null;
  dismissedScreenAt = 0;
  if (peer) { peer.destroy(); peer = null; myPeerId = ""; }
  activeRoom = null;
  activeRoomIsHost = false;
  myForumKey = "";
  rtdbForumMembers = {};
  bcForumMembers = {};
  updateProfileUI();
  setModeTab("forum");
  showToast("Đã rời khỏi phòng thảo luận.", "info");
}

function renderChatMessages(msgs) {
  if (!msgs.length) {
    dom.roomChatMessages.innerHTML = `<div class="text-center text-xs text-slate-400 py-8">Chưa có tin nhắn nào trong phòng này. Hãy gửi lời chào đầu tiên!</div>`;
    return;
  }
  dom.roomChatMessages.innerHTML = msgs.map(m => {
    const isMe = m.senderUid === userProfile?.uid;
    return `
      <div class="flex flex-col ${isMe ? "items-end" : "items-start"}">
        <div class="max-w-[85%] px-3.5 py-2 rounded-2xl ${isMe ? "bg-blue-600 text-white" : "bg-white text-slate-800 border border-slate-200"} text-xs">
          <div class="flex items-center justify-between gap-3 text-[10px] ${isMe ? "text-blue-100" : "text-slate-500"} mb-0.5">
            <strong>${escapeHtml(m.senderName)}</strong>
            <span>${escapeHtml(m.time || "")}</span>
          </div>
          <p class="break-words leading-relaxed">${escapeHtml(m.text)}</p>
        </div>
      </div>`;
  }).join("");
  dom.roomChatMessages.scrollTop = dom.roomChatMessages.scrollHeight;
}

function renderRoomMembers(list) {
  dom.activeRoomMemberCount.textContent = String(list.length);
  if (!list.length) {
    dom.roomMembersList.innerHTML = `<div class="p-2.5 rounded-xl bg-slate-50 text-xs text-slate-500 font-semibold">Chưa có thành viên nào trong phòng.</div>`;
    return;
  }
  dom.roomMembersList.innerHTML = list.map(m => `
    <div class="p-2.5 rounded-xl bg-slate-50 text-xs flex items-center justify-between gap-2">
      <div class="min-w-0">
        <span class="font-bold text-slate-800 truncate block">${escapeHtml(m.name)} ${m.memberKey === myForumKey ? "(Bạn)" : ""}</span>
        <span class="text-[10px] font-semibold ${m.isHost ? "text-blue-700" : "text-slate-500"}">${m.isHost ? "Chủ phòng" : "Học sinh"}</span>
      </div>
      <span class="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${m.inCall ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-700"}">
        ${m.inCall ? "Đang gọi" : "Chat"}
      </span>
    </div>`).join("");
}

async function startOrJoinCall() {
  if (!activeRoom || !userProfile) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    showToast("Trình duyệt không hỗ trợ Camera/Micro!", "error");
    return;
  }

  try {
    // Tối ưu 480x360 15fps cho mọi thiết bị (gồm điện thoại tầm trung)
    localStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 15, max: 15 }, facingMode: "user" },
      audio: true
    });
    const vTrack = localStream.getVideoTracks()[0];
    if (vTrack) {
      vTrack.onended = () => {
        showToast("Camera đã bị ngắt kết nối (track.onended).", "warn");
        camEnabled = false;
        updateCallButtonsUI();
      };
      vTrack.onmute = () => {
        dom.callStatusHint.textContent = "Tín hiệu Camera tạm ngưng (onmute)";
      };
    }

    dom.localCallVideo.srcObject = localStream;
    dom.localCallFallback.classList.add("hidden");
    dom.toggleMicBtn.disabled = false;
    dom.toggleCamBtn.disabled = false;
    dom.startCallBtn.classList.add("hidden");
    dom.leaveCallBtn.classList.remove("hidden");

    callStartedAt = Date.now();
    clearInterval(callTimerId);
    callTimerId = setInterval(() => {
      const sec = Math.floor((Date.now() - callStartedAt) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, "0");
      const ss = String(sec % 60).padStart(2, "0");
      dom.callTimerText.textContent = `${mm}:${ss}`;
    }, 1000);

    initCallPeer();
    showToast("Đã tham gia cuộc gọi Video/Thoại trong phòng!", "success");
  } catch (err) {
    const code = err?.name || "";
    if (code === "NotAllowedError" || code === "PermissionDeniedError") {
      showToast("Bạn đã từ chối quyền Camera/Mic (NotAllowedError) — vẫn dùng được Chat & Chia sẻ màn hình.", "warn");
    } else if (code === "NotFoundError" || code === "DevicesNotFoundError") {
      showToast("Không tìm thấy Webcam/Micro (NotFoundError) — vẫn chia sẻ màn hình được.", "warn");
    } else if (code === "NotReadableError" || code === "TrackStartError") {
      showToast("Camera/Micro đang bị ứng dụng khác sử dụng (NotReadableError).", "warn");
    } else {
      showToast("Không mở được thiết bị Media — vẫn tiếp tục nhắn tin & chia sẻ màn hình.", "warn");
    }
    dom.callStatusHint.textContent = "Không mở được Webcam — Có thể nhắn tin & Chia sẻ màn hình trực tiếp";
  }
}

function initCallPeer() {
  if (typeof Peer === "undefined" || !activeRoom || !userProfile || !myForumKey) return;
  if (peer && !peer.destroyed) {
    const d = buildForumMemberDoc();
    update(ref(rtdb, `forum_channels/${activeRoom.roomCode}/members/${myForumKey}`), {
      peerId: myPeerId || "",
      inCall: Boolean(localStream),
      lastSeenAt: d.lastSeenAt
    }).catch(() => {});
    DISCOVERY_CHANNEL?.postMessage({ type: "FORUM_MEMBER_UPSERT", roomCode: activeRoom.roomCode, member: d });
    recomputeForumRoomMembers();
    return;
  }
  peer = new Peer({ config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] } });
  peer.on("error", () => {});
  peer.on("open", id => {
    myPeerId = id;
    const d = buildForumMemberDoc();
    update(ref(rtdb, `forum_channels/${activeRoom.roomCode}/members/${myForumKey}`), {
      peerId: myPeerId,
      inCall: Boolean(localStream),
      lastSeenAt: d.lastSeenAt
    }).catch(() => {});
    DISCOVERY_CHANNEL?.postMessage({ type: "FORUM_MEMBER_UPSERT", roomCode: activeRoom.roomCode, member: d });

    peer.on("call", call => {
      if (call.metadata?.kind === "screen") {
        call.answer(undefined);
        incomingScreenCall = call;
        call.on("stream", rs => {
          remoteScreenStream = rs;
          if (!screenStream) {
            dom.spotlightVideo.muted = false;
            dom.spotlightVideo.srcObject = rs;
            dom.spotlightVideo.classList.remove("hidden");
            dom.spotlightImg?.classList.add("hidden");
            dom.spotlightLabel.textContent = `${call.metadata?.name || activeRemoteScreen?.name || "Thành viên"} đang chia sẻ màn hình`;
            dom.openBoardFloatBtn?.classList.add("hidden");
            dom.spotlightPane.classList.remove("hidden");
            dom.spotlightPane.classList.add("flex");
            dom.forumStageWrap.classList.remove("mode-grid");
            dom.forumStageWrap.classList.add("mode-spotlight");
          }
        });
        call.on("close", () => {
          if (incomingScreenCall === call) incomingScreenCall = null;
          remoteScreenStream = null;
        });
        return;
      }
      call.answer(localStream || undefined);
      call.on("stream", remStream => attachRemoteVideoTile(call.peer, remStream, call.metadata?.name || "Thành viên"));
      peerCalls[call.peer] = call;
    });
    recomputeForumRoomMembers();
  });
}

function attachRemoteVideoTile(peerId, stream, name = "Thành viên") {
  let tile = document.getElementById(`ftile_${peerId}`);
  if (!tile) {
    tile = document.createElement("div");
    tile.id = `ftile_${peerId}`;
    tile.className = "forum-video-tile";
    tile.innerHTML = `<video autoplay playsinline></video>
      <div class="px-2.5 py-1 rounded-lg bg-slate-950/85 text-white text-[11px] font-bold" style="position:absolute;bottom:10px;left:10px;z-index:20;">${escapeHtml(name)}</div>`;
    dom.callVideoGrid.appendChild(tile);
  }
  const vid = tile.querySelector("video");
  if (vid.srcObject !== stream) vid.srcObject = stream;
  syncVideoGridCols();
}

function removeRemoteVideoTile(peerId) {
  document.getElementById(`ftile_${peerId}`)?.remove();
  syncVideoGridCols();
}

function syncVideoGridCols() {
  const cnt = dom.callVideoGrid.children.length;
  dom.callVideoGrid.setAttribute("data-cols", cnt <= 1 ? "1" : cnt <= 4 ? "2" : "3");
}

function closeSharePicker() {
  dom.forumSharePickerModal?.classList.add("hidden");
}

function broadcastForumScreen(stream, mode) {
  if (!stream || !activeRoom) return;
  if (screenStream) stopScreenShare();
  initCallPeer();
  screenStream = stream;
  boardPresenterActive = (mode === "board");
  dismissedScreenAt = 0;

  const modeTxt = mode === "board" ? " (Bảng vẽ / Ảnh)" : mode === "rear-cam" ? " (Camera sau)" : "";
  dom.spotlightLabel.textContent = `${userProfile?.name || "Bạn"} đang trình chiếu${modeTxt}`;
  dom.openBoardFloatBtn?.classList.toggle("hidden", mode !== "board");
  dom.spotlightImg?.classList.add("hidden");
  dom.spotlightVideo.muted = true;
  dom.spotlightVideo.classList.remove("hidden");
  dom.spotlightVideo.srcObject = screenStream;
  dom.spotlightPane.classList.remove("hidden");
  dom.spotlightPane.classList.add("flex");
  dom.forumStageWrap.classList.remove("mode-grid");
  dom.forumStageWrap.classList.add("mode-spotlight");

  const screenTrack = screenStream.getVideoTracks()[0];
  if (screenTrack) screenTrack.onended = () => stopScreenShare();

  recomputeForumRoomMembers();

  const startedAt = Date.now();
  localScreenMeta = { active: true, senderKey: myForumKey, name: userProfile?.name || "Thành viên", mode, startedAt };
  const sRef = ref(rtdb, `forum_channels/${activeRoom.roomCode}/screenShare`);
  set(sRef, localScreenMeta).catch(() => {});
  onDisconnect(sRef).remove();
  onDisconnect(ref(rtdb, `forum_channels/${activeRoom.roomCode}/screenFrame`)).remove();
  DISCOVERY_CHANNEL?.postMessage({ type: "FORUM_SCREEN_STATE", roomCode: activeRoom.roomCode, senderKey: myForumKey, info: localScreenMeta });

  const pushFrame = () => {
    if (!screenStream || !activeRoom) return;
    const srcEl = mode === "board" ? dom.forumBoardCanvas : dom.spotlightVideo;
    const dataUrl = captureFrameJpeg(srcEl, 720, 0.54);
    if (!dataUrl) return;
    const frame = { senderKey: myForumKey, name: userProfile?.name || "Thành viên", dataUrl, ts: Date.now() };
    set(ref(rtdb, `forum_channels/${activeRoom.roomCode}/screenFrame`), frame).catch(() => {});
    DISCOVERY_CHANNEL?.postMessage({ type: "FORUM_SCREEN_FRAME", roomCode: activeRoom.roomCode, frame });
  };
  setTimeout(pushFrame, 350);
  clearInterval(screenRelayTimer);
  screenRelayTimer = setInterval(pushFrame, 900);
  showToast("Mọi người trong phòng đang thấy màn hình trình chiếu của bạn!", "success");
}

async function startScreenShare() {
  if (!activeRoom || !userProfile) return;
  if (screenStream) { stopScreenShare(); return; }
  if (isMobileViewportOrTouch() || !navigator.mediaDevices?.getDisplayMedia) {
    dom.forumSharePickerModal?.classList.remove("hidden");
    return;
  }
  await startNativeScreenShare();
}

async function startNativeScreenShare() {
  closeSharePicker();
  const res = await captureDisplayMediaSafe();
  if (res.unsupported) {
    showToast("Trình duyệt di động không hỗ trợ quay trực tiếp màn hình — mở Bảng Vẽ & Ảnh thay thế!", "warning");
    openBoardPresenter();
    return;
  }
  if (res.canceled || !res.stream) {
    showToast("Đã hủy chọn màn hình chia sẻ.", "info");
    return;
  }
  broadcastForumScreen(res.stream, "screen");
}

function openBoardPresenter() {
  closeSharePicker();
  const stream = ForumBoardPresenter.start(() => {
    boardPresenterActive = false;
    stopScreenShare();
  });
  if (!stream) {
    showToast("Trình duyệt không hỗ trợ tạo luồng Bảng vẽ trực tiếp.", "warning");
    return;
  }
  broadcastForumScreen(stream, "board");
}

async function startRearCameraShare() {
  closeSharePicker();
  const stream = await captureRearCameraStream();
  if (!stream) {
    showToast("Không mở được Camera sau (kiểm tra quyền Camera hoặc dùng Bảng trắng / Ảnh).", "warning");
    return;
  }
  broadcastForumScreen(stream, "rear-cam");
}

function stopScreenShare() {
  const wasSharing = Boolean(screenStream);
  clearInterval(screenRelayTimer);
  screenRelayTimer = null;
  localScreenMeta = null;
  if (boardPresenterActive) {
    boardPresenterActive = false;
    ForumBoardPresenter.hideOverlay();
  }
  Object.values(screenCalls).forEach(c => { try { c?.close?.(); } catch {} });
  screenCalls = {};
  if (screenStream) {
    screenStream.getTracks().forEach(t => t.stop());
    screenStream = null;
  }
  if (wasSharing && activeRoom) {
    remove(ref(rtdb, `forum_channels/${activeRoom.roomCode}/screenShare`)).catch(() => {});
    remove(ref(rtdb, `forum_channels/${activeRoom.roomCode}/screenFrame`)).catch(() => {});
    DISCOVERY_CHANNEL?.postMessage({ type: "FORUM_SCREEN_STATE", roomCode: activeRoom.roomCode, senderKey: myForumKey, info: null });
  } else if (!wasSharing && activeRemoteScreen) {
    dismissedScreenAt = activeRemoteScreen.startedAt || Date.now();
  }
  if (!screenStream) {
    if (dom.spotlightVideo) dom.spotlightVideo.srcObject = null;
    if (dom.spotlightImg) { dom.spotlightImg.removeAttribute("src"); dom.spotlightImg.classList.add("hidden"); }
    dom.openBoardFloatBtn?.classList.add("hidden");
    dom.spotlightPane.classList.add("hidden");
    dom.spotlightPane.classList.remove("flex");
    dom.forumStageWrap.classList.remove("mode-spotlight");
    dom.forumStageWrap.classList.add("mode-grid");
  }
}

function updateCallButtonsUI() {
  dom.toggleMicBtn.innerHTML = micEnabled
    ? `<i class="fa-solid fa-microphone text-emerald-400"></i> <span>Micro bật</span>`
    : `<i class="fa-solid fa-microphone-slash text-rose-400"></i> <span>Mic tắt</span>`;
  dom.toggleCamBtn.innerHTML = camEnabled
    ? `<i class="fa-solid fa-video text-emerald-400"></i> <span>Cam bật</span>`
    : `<i class="fa-solid fa-video-slash text-rose-400"></i> <span>Cam tắt</span>`;
}

function toggleRecordCall() {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    return;
  }
  const src = screenStream || localStream;
  if (!src || typeof MediaRecorder === "undefined") {
    showToast("Hãy bật Cuộc gọi hoặc Chia sẻ màn hình trước khi ghi Video!", "warn");
    return;
  }
  recordedChunks = [];
  mediaRecorder = new MediaRecorder(src);
  mediaRecorder.ondataavailable = e => { if (e.data.size > 0) recordedChunks.push(e.data); };
  mediaRecorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);
    const fn = `eduforum-${activeRoom?.roomCode || "call"}-${Date.now()}.webm`;
    dom.recordedFilesBox.classList.remove("hidden");
    dom.recordedFilesBox.insertAdjacentHTML("afterbegin", `
      <div class="flex items-center justify-between gap-2 bg-slate-900 p-2 rounded-xl">
        <span class="truncate text-slate-200">${escapeHtml(fn)}</span>
        <a href="${url}" download="${escapeHtml(fn)}" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold shrink-0">Tải video</a>
      </div>`);
    dom.recordCallBtn.innerHTML = `<i class="fa-solid fa-circle-dot text-rose-400"></i> <span>Ghi Video</span>`;
    showToast("Đã lưu bản ghi Video thảo luận!", "success");
  };
  mediaRecorder.start();
  dom.recordCallBtn.innerHTML = `<i class="fa-solid fa-stop text-white"></i> <span>Dừng ghi</span>`;
}

function leaveActiveCallOnly() {
  if (mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
  clearInterval(callTimerId);
  callStartedAt = 0;
  dom.callTimerText.textContent = "00:00";

  if (localStream) {
    localStream.getTracks().forEach(t => t.stop());
    localStream = null;
  }
  if (activeRoom && myForumKey) {
    update(ref(rtdb, `forum_channels/${activeRoom.roomCode}/members/${myForumKey}`), {
      inCall: false, peerId: myPeerId || ""
    }).catch(() => {});
    DISCOVERY_CHANNEL?.postMessage({ type: "FORUM_MEMBER_UPSERT", roomCode: activeRoom.roomCode, member: buildForumMemberDoc() });
  }
  Object.keys(peerCalls).forEach(k => { try { peerCalls[k]?.close?.(); } catch {} removeRemoteVideoTile(k); delete peerCalls[k]; });

  dom.localCallVideo.srcObject = null;
  dom.localCallFallback.classList.remove("hidden");
  dom.toggleMicBtn.disabled = true;
  dom.toggleCamBtn.disabled = true;
  dom.startCallBtn.classList.remove("hidden");
  dom.leaveCallBtn.classList.add("hidden");
  recomputeForumRoomMembers();
}

// ============================================================================
// 4. FIREBASE REALTIME LISTENERS & EVENT BINDING
// ============================================================================
function startGlobalRealtimeSync() {
  if (!boundChannelsRef) {
    boundChannelsRef = ref(rtdb, "forum_channels");
    onValue(boundChannelsRef, snap => {
      const val = snap.val() || {};
      Object.entries(val).forEach(([k, v]) => {
        if (v && v.meta) channelsMap[normalizeRoomCode(k)] = v.meta;
      });
      saveChannelsCache();
      renderChannelsSidebar();
    });
  }
  if (!boundPostsRef) {
    boundPostsRef = ref(rtdb, "forum_posts");
    onValue(boundPostsRef, snap => {
      const val = snap.val();
      if (val && typeof val === "object") {
        postsMap = { ...postsMap, ...val };
        savePostsCache();
        renderPostsFeed();
      }
    });
  }
}

dom.authForm.addEventListener("submit", e => {
  e.preventDefault();
  const name = dom.authNameInput.value.trim();
  const code = normalizeRoomCode(dom.authCodeInput.value);
  if (!name || !code) return;
  userProfile = { uid: `u_${code}`, name, code };
  try { localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(userProfile)); } catch {}
  updateProfileUI();
  renderChannelsSidebar();
  renderPostsFeed();
  startGlobalRealtimeSync();
  if (inviteRoomCode) joinForumRoomByCode(inviteRoomCode);
});

dom.switchProfileBtn.addEventListener("click", () => {
  leaveCurrentForumRoom(false);
  userProfile = null;
  try { localStorage.removeItem(USER_PROFILE_KEY); } catch {}
  updateProfileUI();
});

dom.modeTabForum.addEventListener("click", () => setModeTab("forum"));
dom.modeTabRoom.addEventListener("click", () => {
  if (!activeRoom) joinForumRoomByCode("CHUNG-LOPHOC");
  else setModeTab("room");
});

dom.joinRoomBtn.addEventListener("click", () => joinForumRoomByCode());
dom.createRoomBtn.addEventListener("click", hostCreateForumRoom);
dom.refreshChannelsBtn.addEventListener("click", () => {
  startGlobalRealtimeSync();
  showToast("Đã đồng bộ danh sách kênh & bài viết Firebase.", "info");
});

dom.newPostForm.addEventListener("submit", createForumPost);
dom.filterCategorySelect.addEventListener("change", renderPostsFeed);
dom.searchPostsInput.addEventListener("input", renderPostsFeed);

dom.forumPostsContainer.addEventListener("click", e => {
  const likeBtn = e.target.closest("[data-like-post]");
  if (likeBtn) {
    const pid = likeBtn.getAttribute("data-like-post");
    if (postsMap[pid]) {
      const nextLikes = Number(postsMap[pid].likes || 0) + 1;
      postsMap[pid].likes = nextLikes;
      savePostsCache();
      renderPostsFeed();
      update(ref(rtdb, `forum_posts/${pid}`), { likes: nextLikes }).catch(() => {});
    }
    return;
  }
  const openRoomBtn = e.target.closest("[data-open-room]");
  if (openRoomBtn) {
    joinForumRoomByCode(openRoomBtn.getAttribute("data-open-room"));
  }
});

dom.forumPostsContainer.addEventListener("submit", e => {
  const form = e.target.closest("[data-comment-form]");
  if (!form || !userProfile) return;
  e.preventDefault();
  const pid = form.getAttribute("data-comment-form");
  const inp = form.querySelector("input");
  const text = inp.value.trim();
  if (!text || !postsMap[pid]) return;

  const cid = `c_${Date.now()}`;
  const cObj = {
    authorUid: userProfile.uid,
    authorName: userProfile.name,
    authorRole: userProfile.role,
    text,
    createdAt: Date.now()
  };
  postsMap[pid].comments = postsMap[pid].comments || {};
  postsMap[pid].comments[cid] = cObj;
  savePostsCache();
  renderPostsFeed();
  set(ref(rtdb, `forum_posts/${pid}/comments/${cid}`), cObj).catch(() => {});
});

dom.channelsList.addEventListener("click", e => {
  const btn = e.target.closest("[data-pick-channel]");
  if (!btn) return;
  joinForumRoomByCode(btn.getAttribute("data-pick-channel"));
});

dom.roomChatForm.addEventListener("submit", e => {
  e.preventDefault();
  if (!activeRoom || !userProfile) return;
  const text = dom.roomChatInput.value.trim();
  if (!text) return;
  const msg = {
    senderUid: userProfile.uid,
    senderName: userProfile.name,
    text,
    time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
    createdAt: Date.now()
  };
  push(ref(rtdb, `forum_channels/${activeRoom.roomCode}/messages`), msg).catch(() => {});
  dom.roomChatInput.value = "";
});

dom.copyActiveCodeBtn.addEventListener("click", () => {
  if (!activeRoom) return;
  const shareUrl = window.location.protocol.startsWith("http")
    ? `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(activeRoom.roomCode)}`
    : activeRoom.roomCode;
  navigator.clipboard?.writeText(shareUrl);
  showToast(window.location.protocol.startsWith("http") ? `Đã sao chép Link mời phòng (${activeRoom.roomCode})!` : `Đã sao chép mã phòng: ${activeRoom.roomCode}`, "success");
});

dom.leaveRoomBtn?.addEventListener("click", () => leaveCurrentForumRoom(false));

dom.hostCloseRoomBtn.addEventListener("click", () => {
  if (!activeRoom || !activeRoomIsHost || activeRoom.isDefault) return;
  activeRoom.isActive = false;
  activeRoom.status = "closed";
  channelsMap[activeRoom.roomCode] = activeRoom;
  saveChannelsCache();
  update(ref(rtdb, `forum_channels/${activeRoom.roomCode}/meta`), {
    isActive: false, status: "closed", closedAt: Date.now()
  }).catch(() => {});
  setDoc(doc(firestore, "forum_channels", activeRoom.roomCode), {
    isActive: false, status: "closed"
  }, { merge: true }).catch(() => {});
  const closedCode = activeRoom.roomCode;
  leaveCurrentForumRoom(false);
  showToast(`Đã đóng phòng ${closedCode}.`, "info");
  renderChannelsSidebar();
});

dom.startCallBtn.addEventListener("click", startOrJoinCall);
dom.toggleMicBtn.addEventListener("click", () => {
  if (!localStream) return;
  micEnabled = !micEnabled;
  localStream.getAudioTracks().forEach(t => t.enabled = micEnabled);
  updateCallButtonsUI();
});
dom.toggleCamBtn.addEventListener("click", () => {
  if (!localStream) return;
  camEnabled = !camEnabled;
  localStream.getVideoTracks().forEach(t => t.enabled = camEnabled);
  updateCallButtonsUI();
});
dom.shareScreenBtn.addEventListener("click", startScreenShare);
dom.stopScreenBtn.addEventListener("click", stopScreenShare);
dom.openBoardFloatBtn?.addEventListener("click", () => { if (boardPresenterActive) ForumBoardPresenter.showOverlay(); });
dom.closeSharePickerBtn?.addEventListener("click", closeSharePicker);
dom.optNativeShareBtn?.addEventListener("click", startNativeScreenShare);
dom.optBoardShareBtn?.addEventListener("click", openBoardPresenter);
dom.optRearCamShareBtn?.addEventListener("click", startRearCameraShare);
dom.recordCallBtn.addEventListener("click", toggleRecordCall);
dom.leaveCallBtn.addEventListener("click", leaveActiveCallOnly);
window.addEventListener("beforeunload", () => leaveCurrentForumRoom(true));
window.addEventListener("pagehide", () => leaveCurrentForumRoom(true));

if (DISCOVERY_CHANNEL) {
  DISCOVERY_CHANNEL.onmessage = e => {
    const d = e.data || {};
    if (d.type === "CHANNEL_CREATED" && d.meta) {
      channelsMap[normalizeRoomCode(d.meta.roomCode)] = d.meta;
      saveChannelsCache();
      renderChannelsSidebar();
    } else if (d.type === "POST_UPDATED" && d.post) {
      postsMap[d.post.id] = d.post;
      savePostsCache();
      renderPostsFeed();
    } else if (d.type === "FORUM_MEMBER_PING" && activeRoom && d.roomCode === activeRoom.roomCode && myForumKey) {
      DISCOVERY_CHANNEL.postMessage({ type: "FORUM_MEMBER_UPSERT", roomCode: activeRoom.roomCode, member: buildForumMemberDoc() });
      if (screenStream && localScreenMeta) {
        DISCOVERY_CHANNEL.postMessage({ type: "FORUM_SCREEN_STATE", roomCode: activeRoom.roomCode, senderKey: myForumKey, info: localScreenMeta });
      }
    } else if (d.type === "FORUM_MEMBER_UPSERT" && activeRoom && d.roomCode === activeRoom.roomCode && d.member?.memberKey && d.member.memberKey !== myForumKey) {
      if (isForumMemberActive(d.member, d.member.memberKey)) {
        bcForumMembers[d.member.memberKey] = d.member;
        recomputeForumRoomMembers();
      }
    } else if (d.type === "FORUM_MEMBER_LEAVE" && activeRoom && d.roomCode === activeRoom.roomCode && d.memberKey) {
      leftForumKeys[d.memberKey] = Math.max(leftForumKeys[d.memberKey] || 0, d.at || Date.now());
      delete rtdbForumMembers[d.memberKey];
      delete bcForumMembers[d.memberKey];
      recomputeForumRoomMembers();
    } else if (d.type === "FORUM_SCREEN_STATE" && activeRoom && d.roomCode === activeRoom.roomCode && d.senderKey !== myForumKey) {
      applyForumRemoteScreenMeta(d.info);
    } else if (d.type === "FORUM_SCREEN_FRAME" && activeRoom && d.roomCode === activeRoom.roomCode && d.frame?.senderKey !== myForumKey) {
      applyForumRemoteScreenFrame(d.frame);
    }
  };
}

// Bootstrap
const qsRoom = new URLSearchParams(window.location.search).get("room") || new URLSearchParams(window.location.search).get("ch");
if (qsRoom) {
  inviteRoomCode = normalizeRoomCode(qsRoom);
  if (dom.joinRoomCodeInput) dom.joinRoomCodeInput.value = inviteRoomCode;
}
loadCachedStores();
try {
  const saved = JSON.parse(localStorage.getItem(USER_PROFILE_KEY) || "null");
  if (saved && saved.name) userProfile = saved;
} catch {}
updateProfileUI();
renderChannelsSidebar();
renderPostsFeed();
if (userProfile) {
  startGlobalRealtimeSync();
  if (inviteRoomCode) joinForumRoomByCode(inviteRoomCode);
}
