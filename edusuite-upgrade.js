/* ============================================================================
 * EduSuite Mega Upgrade Suite (Zero-Bloat, Lazy-Rendered, 90-120fps Friendly)
 * ========================================================================== */
(function () {
  "use strict";
  if (window.EduSuiteMega) return;

  const LS = {
    get(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };

  // Migrate any plaintext API key from localStorage to sessionStorage for security
  try {
    const oldKey = localStorage.getItem("ol_gemini_key");
    if (oldKey) {
      sessionStorage.setItem("ol_gemini_key", oldKey);
      localStorage.removeItem("ol_gemini_key");
    }
    const keyInp = document.getElementById("olApiKey");
    if (keyInp && sessionStorage.getItem("ol_gemini_key")) keyInp.value = sessionStorage.getItem("ol_gemini_key");
  } catch {}

  // ---------- 1. MICRO-SFX ENGINE (WebAudio, 0KB assets) ----------
  let audioCtx = null;
  function sfx(type) {
    const cfg = LS.get("es_ux_prefs_v1", { sfx: true });
    if (!cfg.sfx) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.connect(g); g.connect(audioCtx.destination);
      const now = audioCtx.currentTime;
      if (type === "win") {
        o.type = "triangle"; o.frequency.setValueAtTime(523, now); o.frequency.exponentialRampToValueAtTime(880, now + 0.14);
        g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        o.start(now); o.stop(now + 0.18);
      } else if (type === "err") {
        o.type = "sawtooth"; o.frequency.setValueAtTime(220, now); o.frequency.exponentialRampToValueAtTime(140, now + 0.15);
        g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        o.start(now); o.stop(now + 0.16);
      } else {
        o.type = "sine"; o.frequency.setValueAtTime(640, now);
        g.gain.setValueAtTime(0.035, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        o.start(now); o.stop(now + 0.05);
      }
    } catch {}
  }

  // ---------- 2. REWARD / COIN / HEATMAP HELPERS ----------
  function addXPAndCoins(xpAdd, coinAdd, foodAdd) {
    try {
      const curXp = parseInt(localStorage.getItem("es_pro_xp") || "0", 10) || 0;
      localStorage.setItem("es_pro_xp", String(curXp + (xpAdd || 0)));
      const coins = (parseInt(localStorage.getItem("es_coins_v1") || "0", 10) || 0) + (coinAdd || 0);
      localStorage.setItem("es_coins_v1", String(coins));
      if (foodAdd) {
        const pet = LS.get("es_zodiac_pet_v1", { lv: 1, exp: 0, food: 0 });
        pet.food = (pet.food || 0) + foodAdd;
        LS.set("es_zodiac_pet_v1", pet);
      }
      // Heatmap log
      const today = new Date().toISOString().slice(0, 10);
      const hm = LS.get("es_heatmap_v1", {});
      hm[today] = (hm[today] || 0) + 1;
      LS.set("es_heatmap_v1", hm);
      window.EduSuiteRewards?.refresh?.();
    } catch {}
  }

  function logWrongAnswer(q, ans, subj) {
    const list = LS.get("es_srs_wrong_v1", []);
    if (!list.some((x) => x.q === q)) {
      list.unshift({ id: Date.now(), q, ans, subj: subj || "Tổng hợp", box: 1, next: Date.now() });
      LS.set("es_srs_wrong_v1", list.slice(0, 80));
    }
  }

  // ---------- 3. QUESTION BANK FOR SPEEDRUN 10M, SURVIVAL & DAILY PUZZLE ----------
  const CORE_QUIZ = [
    { s: "Toán 12", q: "Đạo hàm của hàm số y = e^(2x) là:", o: ["2e^(2x)", "e^(2x)", "2xe^(2x)", "0.5e^(2x)"], a: 0, why: "(e^u)' = u'.e^u = 2e^(2x)." },
    { s: "Toán 12", q: "Nguyên hàm ∫cos(x)dx bằng:", o: ["sin(x) + C", "-sin(x) + C", "cos(x) + C", "-cos(x) + C"], a: 0, why: "(sin x)' = cos x." },
    { s: "Vật Lí 12", q: "Công thức định luật Ôm cho đoạn mạch chỉ có R:", o: ["I = U / R", "I = U . R", "U = I / R", "R = U . I"], a: 0, why: "Cường độ dòng điện tỉ lệ thuận với hiệu điện thế U và tỉ lệ nghịch với R." },
    { s: "Vật Lí 12", q: "Độ không tuyệt đối (0 K) tương ứng bao nhiêu °C?", o: ["-273,15 °C", "0 °C", "273,15 °C", "-100 °C"], a: 0, why: "T(K) = t(°C) + 273,15 ⇒ 0 K = -273,15 °C." },
    { s: "Hóa Học 12", q: "Kim loại nào sau đây dẫn điện tốt nhất?", o: ["Ag (Bạc)", "Cu (Đồng)", "Au (Vàng)", "Al (Nhôm)"], a: 0, why: "Thứ tự dẫn điện giảm dần: Ag > Cu > Au > Al > Fe." },
    { s: "Sinh Học 12", q: "Trong phân tử mARN KHÔNG có loại nuclêôtit nào?", o: ["Timin (T)", "Uraxin (U)", "Ađênin (A)", "Guanin (G)"], a: 0, why: "ARN dùng Uraxin (U) thay cho Timin (T) của ADN." },
    { s: "Lịch Sử 12", q: "Chiến thắng Điện Biên Phủ kết thúc thắng lợi vào ngày nào?", o: ["07/05/1954", "30/04/1975", "19/08/1945", "02/09/1945"], a: 0, why: "Chiều 7/5/1954 lá cờ Quyết chiến Quyết thắng tung bay trên hầm Đờ Cát." },
    { s: "Địa Lí 12", q: "Công thức tính mật độ dân số chuẩn là:", o: ["Số dân / Diện tích (người/km²)", "Diện tích / Số dân", "Số dân × Diện tích", "Tỉ suất sinh - Tỉ suất tử"], a: 0, why: "Mật độ dân số = Tổng số dân (người) chia Diện tích (km²)." },
    { s: "Tiếng Anh", q: "By the time we arrived, the train ______.", o: ["had left", "left", "has left", "leaves"], a: 0, why: "By the time + Quá khứ đơn → mệnh đề chính chia Quá khứ hoàn thành (had + V3)." },
    { s: "Tin Học 12", q: "Độ phức tạp thời gian của thuật toán Tìm kiếm nhị phân là:", o: ["O(log n)", "O(n²)", "O(n)", "O(2^n)"], a: 0, why: "Mỗi bước chia đôi không gian tìm kiếm nên độ phức tạp là O(log₂ n)." },
    { s: "GDKT & PL", q: "Hiến pháp là đạo luật có hiệu lực pháp lý như thế nào?", o: ["Cao nhất", "Ngang luật thường", "Thấp hơn Nghị định", "Chỉ áp dụng cho cơ quan nhà nước"], a: 0, why: "Hiến pháp là luật cơ bản, có hiệu lực pháp lý cao nhất." },
    { s: "Ngữ Văn 12", q: "Biện pháp tu từ trong 'Mặt trời của mẹ, em nằm trên lưng' là:", o: ["Ẩn dụ", "Hoán dụ", "Nhân hóa", "Nói quá"], a: 0, why: "'Mặt trời của mẹ' ẩn dụ cho đứa con — nguồn sáng và niềm hy vọng của mẹ." }
  ];

  // ---------- 4. GLOBAL UX PREFERENCES (ULTRA-SMOOTH, BLUELIGHT, FONT, DARK) ----------
  function applyUxPrefs() {
    const p = LS.get("es_ux_prefs_v1", { lite: false, warm: false, font: 100, sfx: true, strictFocus: false });
    document.documentElement.style.fontSize = (p.font || 100) + "%";
    document.body.classList.toggle("es-ultra-lite", !!p.lite);
    document.body.classList.toggle("es-warm-night", !!p.warm);
    const kage = document.getElementById("homeKageFrame");
    if (kage) kage.style.display = p.lite ? "none" : "";
  }

  // Inject lightweight CSS once
  const st = document.createElement("style");
  st.textContent = `
    body.es-ultra-lite *, body.es-ultra-lite *::before, body.es-ultra-lite *::after {
      backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
      animation-duration: 0.01ms !important; transition-duration: 0.08s !important;
    }
    body.es-warm-night::after {
      content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 9990;
      background: rgba(251, 146, 60, 0.11); mix-blend-mode: multiply;
    }
    #esFloatingDock { position: fixed; right: 14px; top: 58px; z-index: 9995; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
    .es-flip-card { perspective: 900px; cursor: pointer; }
    .es-flip-inner { transition: transform 0.35s ease; transform-style: preserve-3d; position: relative; min-height: 150px; }
    .es-flip-card.flipped .es-flip-inner { transform: rotateY(180deg); }
    .es-flip-face { backface-visibility: hidden; position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 16px; border-radius: 14px; text-align: center; }
    .es-flip-back { transform: rotateY(180deg); }
  `;
  document.head.appendChild(st);
  applyUxPrefs();

  // ---------- 5. TRACK LAST ACTIVE SUITE + RESUME TOAST & CHALLENGE LINK ----------
  const origSwitch = window.switchSuiteApp;
  if (typeof origSwitch === "function") {
    window.switchSuiteApp = function (appName) {
      sfx("click");
      if (appName && appName !== "home") LS.set("es_last_session_v1", { app: appName, ts: Date.now() });
      return origSwitch.apply(this, arguments);
    };
  }

  // Global Exam Keyboard Shortcuts (1-4 / A-D / Left-Right) when not typing in inputs
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      window.EduSuiteMega.openSearch();
      return;
    }
    const tag = (e.target && e.target.tagName) || "";
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.target?.isContentEditable) return;
    const keyMap = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
    const k = e.key.toLowerCase();
    if (k in keyMap) {
      const visibleOpts = Array.from(document.querySelectorAll("#esMegaQuizOpts button, #options-container button, .exam-opt-btn")).filter((b) => b.offsetParent !== null);
      if (visibleOpts[keyMap[k]]) { sfx("click"); visibleOpts[keyMap[k]].click(); }
    } else if (e.key === "ArrowRight") {
      document.querySelector("#next-btn:not(.hidden), #pg-next-btn")?.click();
    } else if (e.key === "ArrowLeft") {
      document.querySelector("#prev-btn:not(.hidden), #pg-prev-btn")?.click();
    }
  });

  // Strict Focus Mode tab-blur warning
  document.addEventListener("visibilitychange", () => {
    const p = LS.get("es_ux_prefs_v1", {});
    if (document.hidden && p.strictFocus) {
      sfx("err");
      document.title = "⚠️ Quay lại tập trung học nhé! — EduSuite";
    } else {
      document.title = "EduSuite 5-in-1 — Phòng Thi ĐGNL • Học 2 Cột • EduMeet Video";
    }
  });

  // ---------- 6. TOP-RIGHT HEADER MENU (TRIGGERED FROM ✨ IN TOP HEADER BAR, ZERO BOTTOM FLOATING BUTTON) ----------
  const dock = document.createElement("div");
  dock.id = "esFloatingDock";
  const lastSess = LS.get("es_last_session_v1", null);
  const APP_NAMES = { eduguard: "Phòng Thi ĐGNL", learning: "Học 2 Cột", ielts: "IELTS 12 Tenses", polyguard: "PolyGuard", study: "Trung Tâm Học Tập", forum: "Diễn Đàn" };
  dock.innerHTML = `
    <div id="esDockMenu" class="hidden flex-col items-end gap-1.5 p-2 rounded-2xl bg-slate-950/95 border border-slate-700/90 shadow-2xl backdrop-blur-md">
      ${lastSess && APP_NAMES[lastSess.app] ? `
        <button type="button" onclick="switchSuiteApp('${lastSess.app}');document.getElementById('esDockMenu').classList.add('hidden')" class="w-full text-left px-3 py-1.5 rounded-xl hover:bg-slate-800 text-emerald-300 text-[11px] font-bold">▶️ Tiếp tục: ${APP_NAMES[lastSess.app]}</button>` : ""}
      <button type="button" onclick="document.getElementById('esDockMenu').classList.add('hidden');EduSuiteMega.toggleCheatSheet()" class="w-full text-left px-3 py-1.5 rounded-xl hover:bg-slate-800 text-violet-200 text-[11px] font-bold">📌 Sổ Công Thức Bỏ Túi</button>
      <button type="button" onclick="document.getElementById('esDockMenu').classList.add('hidden');EduSuiteMega.openHub('speedrun')" class="w-full text-left px-3 py-1.5 rounded-xl hover:bg-slate-800 text-rose-200 text-[11px] font-bold">⚡ Khởi Động 5 Phút</button>
      <button type="button" onclick="EduSuiteMega.toggleMiniLofi(true)" id="esDockLofiBtn" class="w-full text-left px-3 py-1.5 rounded-xl hover:bg-slate-800 text-amber-200 text-[11px] font-bold">🎵 Bật / Tắt Nhạc Lofi</button>
      <button type="button" onclick="document.getElementById('esDockMenu').classList.add('hidden');EduSuiteMega.openSearch()" class="w-full text-left px-3 py-1.5 rounded-xl hover:bg-slate-800 text-sky-200 text-[11px] font-bold">🔍 Tìm nhanh (Ctrl+K)</button>
      <button type="button" onclick="document.getElementById('esDockMenu').classList.add('hidden');EduSuiteMega.openHub()" class="w-full text-left px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[11px] font-extrabold">✨ Mở Trung Tâm Nâng Cấp</button>
    </div>
  `;
  document.body.appendChild(dock);

  function toggleTopMenu() {
    const m = document.getElementById("esDockMenu");
    if (!m) return;
    m.classList.toggle("hidden");
    m.classList.toggle("flex");
  }
  document.addEventListener("click", (e) => {
    const m = document.getElementById("esDockMenu");
    if (m && !m.classList.contains("hidden") && !e.target.closest("#esFloatingDock") && !e.target.closest("#esSubpageQuickNav")) {
      m.classList.add("hidden"); m.classList.remove("flex");
    }
  });

  // Also add button to Study Category Bar if present
  const catBar = document.getElementById("esStudyCategoryBar");
  if (catBar) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold transition";
    btn.innerHTML = "✨ Siêu Tiện Ích";
    btn.onclick = () => window.EduSuiteMega.openHub();
    catBar.appendChild(btn);
  }

  // ---------- 7. AMBIENT LOFI SYNTH FOR MINI-PLAYER (works offline, across all tabs) ----------
  let lofiTimer = null, lofiPlaying = false;
  function toggleMiniLofi() {
    const btn = document.getElementById("esDockLofiBtn");
    if (lofiPlaying) {
      clearInterval(lofiTimer); lofiTimer = null; lofiPlaying = false;
      if (btn) btn.textContent = "🎵 Bật Nhạc Lofi";
      return;
    }
    lofiPlaying = true;
    if (btn) btn.textContent = "⏸ Đang phát Lofi (Bấm để tắt)";
    const chords = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]];
    let idx = 0;
    const playChord = () => {
      if (!lofiPlaying) return;
      try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === "suspended") audioCtx.resume();
        const now = audioCtx.currentTime;
        chords[idx % chords.length].forEach((f) => {
          const o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.type = "sine"; o.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.018, now + 0.4);
          g.gain.exponentialRampToValueAtTime(0.0008, now + 2.3);
          o.connect(g); g.connect(audioCtx.destination);
          o.start(now); o.stop(now + 2.35);
        });
        idx++;
      } catch {}
    };
    playChord();
    lofiTimer = setInterval(playChord, 2400);
  }

  // ---------- 8. COMMAND PALETTE / QUICK SEARCH (Ctrl + K) ----------
  const SEARCH_ITEMS = [
    ["📂 Phân Tích File (PDF/Word/Ảnh) → Tạo Đề Cương & Đề Thi", () => window.EduSuiteUltra?.openModal("analyzer")],
    ["⚔️ Đấu Trường Tốc Độ Live 6 Số & Phòng Học Nhóm Study With Me", () => window.EduSuiteUltra?.openModal("battle")],
    ["🎙️ Giám Khảo AI Giọng Nói 2 Chiều (IELTS Speaking & Vấn Đáp ĐH)", () => window.EduSuiteUltra?.openModal("voice")],
    ["🧠 Bản Đồ Tri Thức Cá Nhân (Xanh/Vàng/Đỏ) & Dự Báo Điểm", () => window.EduSuiteUltra?.openModal("graph")],
    ["☁️ Đồng Bộ Đám Mây 8 Ký Tự (PC ↔ Điện Thoại ↔ APK) & Season Pass", () => window.EduSuiteUltra?.openModal("cloud")],
    ["🎓 Ôn Thi Nhanh Cấp 1 • Cấp 2 • CĐ/ĐH (GKI / HKI / GKII / HKII)", () => window.EduSuiteQuickReview?.openModal()],
    ["⚡ Speed Run 10 Phút Không Sai (Mở thành tích Rồng)", () => openHub("speedrun")],
    ["📕 Sổ Tay Câu Sai Tự Động (Ôn lặp 1-3-7)", () => openHub("wrong")],
    ["🃏 Flashcard Lật 3D & Podcast Đọc Bài Tự Động", () => openHub("flash")],
    ["🔌 Mô Phỏng Mạch Điện Ảo (Định luật Ôm nối OhmLens)", () => openHub("circuit")],
    ["📝 Tạo Đề Từ Copy-Paste + Phiếu Tô OMR 2026", () => openHub("teacher")],
    ["🐉 Đổi Hào Quang Linh Thú & Xuất Ảnh Thẻ Thành Tích", () => openHub("shop")],
    ["⚙️ Chế Độ Siêu Mượt Máy Yếu • Cỡ Chữ • Sao Lưu & Sửa Lỗi", () => openHub("system")],
    ["🛡️ Mở Phòng Thi ĐGNL (EduGuard AI)", () => window.switchSuiteApp?.("eduguard")],
    ["🇬🇧 Mở IELTS 12 Tenses & Kiểm Tra Phát Âm", () => window.switchSuiteApp?.("ielts")],
    ["📹 Mở PolyGuard Camera AI", () => window.switchSuiteApp?.("polyguard")],
    ["⚡ Mở Đồng Hồ Vạn Năng AI (OhmLens)", () => { window.switchSuiteApp?.("study"); window.EduSuiteStudyTabs?.select("ohmlens"); }],
    ["🐉 Mở Màn Xuất Hiện Rồng 3D & Linh Thú 12 Cung", () => { window.switchSuiteApp?.("study"); window.EduSuiteStudyTabs?.select("rewards"); }]
  ];

  function openSearch() {
    sfx("click");
    let m = document.getElementById("esSearchModal");
    if (!m) {
      m = document.createElement("div");
      m.id = "esSearchModal";
      m.className = "fixed inset-0 z-[9800] bg-black/70 flex items-start justify-center pt-16 px-4";
      m.innerHTML = `
        <div class="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden text-slate-100">
          <div class="p-3 border-b border-slate-800 flex items-center gap-2">
            <span>🔍</span>
            <input id="esSearchInp" type="text" placeholder="Gõ tính năng cần mở (VD: Speed Run, Casio, Đồng hồ, Flashcard, Rồng...)" class="flex-1 bg-transparent text-xs sm:text-sm text-white outline-none">
            <button type="button" onclick="document.getElementById('esSearchModal').classList.add('hidden')" class="px-2 py-0.5 rounded bg-slate-800 text-xs text-slate-300">ESC</button>
          </div>
          <div id="esSearchList" class="max-h-80 overflow-y-auto p-2 space-y-1 text-xs"></div>
        </div>
      `;
      m.addEventListener("click", (e) => { if (e.target === m) m.classList.add("hidden"); });
      document.body.appendChild(m);
    }
    m.classList.remove("hidden");
    const inp = document.getElementById("esSearchInp");
    const list = document.getElementById("esSearchList");
    const render = (q) => {
      const s = (q || "").toLowerCase();
      list.innerHTML = "";
      SEARCH_ITEMS.filter(([t]) => !s || t.toLowerCase().includes(s)).forEach(([t, fn]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-800 text-slate-200 font-bold transition flex items-center justify-between";
        b.innerHTML = `<span>${t}</span><span class="text-slate-500">↵</span>`;
        b.onclick = () => { m.classList.add("hidden"); fn(); };
        list.appendChild(b);
      });
    };
    inp.value = "";
    inp.oninput = () => render(inp.value);
    render("");
    setTimeout(() => inp.focus(), 30);
  }

  // ---------- 9. MEGA HUB MODAL (ALL NEW FEATURES IN ONE CLEAN, FAST PANEL) ----------
  let activeTab = "speedrun";
  let srTimer = null;

  function openHub(tab) {
    sfx("click");
    if (tab) activeTab = tab;
    let m = document.getElementById("esMegaModal");
    if (!m) {
      m = document.createElement("div");
      m.id = "esMegaModal";
      m.className = "fixed inset-0 z-[9700] bg-black/75 flex items-center justify-center p-2 sm:p-4";
      m.innerHTML = `
        <div class="w-full max-w-4xl max-h-[90dvh] rounded-2xl bg-slate-950 border border-slate-700/90 shadow-2xl flex flex-col overflow-hidden text-slate-100">
          <div class="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-lg">✨</span>
              <div>
                <h3 class="text-sm sm:text-base font-extrabold text-emerald-300 truncate">Trung Tâm Nâng Cấp EduSuite 2026</h3>
                <p class="text-[11px] text-slate-400">Xu Tri Thức: <strong id="esMegaCoins" class="text-amber-300">0</strong> 🪙 • Phím tắt: 1-4 / A-D chọn đáp án • Ctrl+K tìm nhanh</p>
              </div>
            </div>
            <button type="button" onclick="EduSuiteMega.closeHub()" class="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold">✕ Đóng</button>
          </div>
          <div id="esMegaTabs" class="flex gap-1.5 px-3 py-2 bg-slate-900/60 border-b border-slate-800 overflow-x-auto text-xs shrink-0"></div>
          <div id="esMegaBody" class="p-4 overflow-y-auto space-y-4 text-xs flex-1"></div>
        </div>
      `;
      m.addEventListener("click", (e) => { if (e.target === m) closeHub(); });
      document.body.appendChild(m);
    }
    m.classList.remove("hidden");
    renderHub();
  }

  function closeHub() {
    clearInterval(srTimer); srTimer = null;
    window.speechSynthesis?.cancel?.();
    document.getElementById("esMegaModal")?.classList.add("hidden");
  }

  // Tinh gọn chỉ giữ 7 tính năng thực chiến nhất (bỏ các tab rườm rà ít dùng)
  const TABS = [
    ["speedrun", "⚡ Speed Run 10p"],
    ["wrong", "📕 Sổ Câu Sai"],
    ["flash", "🃏 Flashcard & Nghe"],
    ["circuit", "🔌 Mạch Điện Ảo"],
    ["teacher", "📝 Tạo Đề & OMR"],
    ["shop", "🐉 Hào Quang & Thẻ PNG"],
    ["backup", "⚙️ Siêu Mượt & Sao Lưu"]
  ];

  function renderHub() {
    const coinsEl = document.getElementById("esMegaCoins");
    if (coinsEl) coinsEl.textContent = localStorage.getItem("es_coins_v1") || "0";
    const tabsEl = document.getElementById("esMegaTabs");
    const body = document.getElementById("esMegaBody");
    if (!tabsEl || !body) return;
    clearInterval(srTimer); srTimer = null;

    if (!TABS.some(t => t[0] === activeTab)) activeTab = "speedrun";

    tabsEl.innerHTML = TABS.map(([id, label]) =>
      `<button type="button" data-t="${id}" class="px-3 py-1.5 rounded-xl font-extrabold whitespace-nowrap transition ${
        id === activeTab ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
      }">${label}</button>`
    ).join("");
    tabsEl.querySelectorAll("[data-t]").forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.t; sfx("click"); renderHub(); };
    });

    if (activeTab === "speedrun") renderSpeedRun(body);
    else if (activeTab === "wrong") renderWrongBook(body);
    else if (activeTab === "flash") renderFlashAudio(body);
    else if (activeTab === "circuit") renderCircuitLab(body);
    else if (activeTab === "teacher") renderTeacherOmr(body);
    else if (activeTab === "shop") renderShopShare(body);
    else if (activeTab === "backup") {
      const wrap1 = document.createElement("div"), wrap2 = document.createElement("div");
      body.innerHTML = "";
      body.appendChild(wrap1);
      body.appendChild(wrap2);
      renderSystemSleep(wrap1);
      renderBackupDiag(wrap2);
    }
  }

  // --- TAB 1: SPEED RUN 10 MINUTES ZERO-ERROR (Syncs with Dragon Achievement #3) ---
  function renderSpeedRun(body) {
    const wins = parseInt(localStorage.getItem("es_speed10_wins") || "0", 10) || 0;
    body.innerHTML = `
      <div class="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-sm font-extrabold text-amber-300">⚡ Thử Thách 10 Phút Không Sai (Đồng bộ Màn Rồng 3D)</div>
            <p class="text-slate-400 mt-0.5">Hoàn thành 8 câu liên tiếp không sai câu nào trước khi hết 10 phút → Mở khóa thành tích <strong>Tốc Độ & Chính Xác</strong> + nhận <strong>+2 Thức ăn Linh Thú & +50 Xu</strong>!</p>
          </div>
          <span class="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-extrabold">Đã thắng: ${wins} / 5 bài</span>
        </div>
        <div id="srStage" class="pt-2">
          <button type="button" id="srStartBtn" class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold">🚀 Bắt đầu làm bài 10 phút</button>
        </div>
      </div>
    `;
    document.getElementById("srStartBtn").onclick = () => {
      const pool = [...CORE_QUIZ].sort(() => Math.random() - 0.5).slice(0, 8);
      let idx = 0, sec = 600;
      const stage = document.getElementById("srStage");
      const draw = () => {
        if (idx >= pool.length) {
          clearInterval(srTimer);
          sfx("win");
          const nw = (parseInt(localStorage.getItem("es_speed10_wins") || "0", 10) || 0) + 1;
          localStorage.setItem("es_speed10_wins", String(nw));
          const trk = LS.get("es25_trk", { done: 0 }); trk.done = (trk.done || 0) + 1; LS.set("es25_trk", trk);
          addXPAndCoins(80, 50, 2);
          stage.innerHTML = `<div class="p-4 rounded-xl bg-emerald-950/80 border border-emerald-400 text-emerald-200 font-bold space-y-2">
            <div class="text-base">🏆 XUẤT SẮC! Hoàn thành 8/8 câu không sai với ${Math.floor(sec/60)}p${sec%60}s còn lại!</div>
            <div>+80 XP • +50 Xu Tri Thức • +2 Thức ăn Linh Thú • Đã cộng tiến độ vào Màn Rồng 3D (${nw}/5)!</div>
          </div>`;
          return;
        }
        const item = pool[idx];
        stage.innerHTML = `
          <div class="flex items-center justify-between text-amber-300 font-bold mb-2">
            <span>Câu ${idx + 1} / ${pool.length} • ${item.s}</span>
            <span id="srClock" class="font-mono px-2.5 py-0.5 rounded bg-slate-800">${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}</span>
          </div>
          <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 font-bold text-sm text-white mb-2">${item.q}</div>
          <div id="esMegaQuizOpts" class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${item.o.map((opt, oi) => `<button type="button" data-oi="${oi}" class="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left font-bold">${["A","B","C","D"][oi]}. ${opt}</button>`).join("")}
          </div>
        `;
        stage.querySelectorAll("[data-oi]").forEach((b) => {
          b.onclick = () => {
            const pick = +b.dataset.oi;
            if (pick === item.a) { sfx("win"); idx++; draw(); }
            else {
              clearInterval(srTimer); sfx("err");
              logWrongAnswer(item.q, item.o[item.a] + " — " + item.why, item.s);
              stage.innerHTML = `<div class="p-4 rounded-xl bg-rose-950/80 border border-rose-400 text-rose-200 space-y-2">
                <div class="font-extrabold">❌ Sai mất rồi! Đã tự lưu câu này vào 📕 Sổ Câu Sai để bạn ôn lại.</div>
                <div>Đáp án đúng: <strong>${item.o[item.a]}</strong> (${item.why})</div>
                <button type="button" onclick="EduSuiteMega.openHub('speedrun')" class="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-extrabold">Thử lại ngay</button>
              </div>`;
            }
          };
        });
      };
      srTimer = setInterval(() => {
        sec--;
        const c = document.getElementById("srClock");
        if (c) c.textContent = `${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}`;
        if (sec <= 0) { clearInterval(srTimer); stage.innerHTML = `<div class="text-rose-400 font-bold">⏰ Hết 10 phút! Hãy thử lại nhé.</div>`; }
      }, 1000);
      draw();
    };
  }

  // --- TAB 2: SURVIVAL QUIZ (3 HEARTS) ---
  function renderSurvival(body) {
    const best = parseInt(localStorage.getItem("es_survival_best") || "0", 10) || 0;
    let hearts = 3, streak = 0;
    const draw = () => {
      const item = CORE_QUIZ[Math.floor(Math.random() * CORE_QUIZ.length)];
      body.innerHTML = `
        <div class="p-4 rounded-2xl bg-slate-900 border border-rose-500/40 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-sm font-extrabold text-rose-300">${"❤️".repeat(hearts)}${"🖤".repeat(3 - hearts)} • Chuỗi hiện tại: ${streak}</span>
            <span class="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 font-bold">Kỷ lục: ${Math.max(best, streak)} câu</span>
          </div>
          <div class="text-[11px] text-sky-300 font-bold">${item.s}</div>
          <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-white">${item.q}</div>
          <div id="esMegaQuizOpts" class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${item.o.map((opt, oi) => `<button type="button" data-oi="${oi}" class="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left font-bold">${["A","B","C","D"][oi]}. ${opt}</button>`).join("")}
          </div>
        </div>
      `;
      body.querySelectorAll("[data-oi]").forEach((b) => {
        b.onclick = () => {
          if (+b.dataset.oi === item.a) {
            sfx("win"); streak++;
            if (streak > best) localStorage.setItem("es_survival_best", String(streak));
            if (streak % 3 === 0) addXPAndCoins(25, 15, 0);
            draw();
          } else {
            sfx("err"); hearts--;
            logWrongAnswer(item.q, item.o[item.a] + " — " + item.why, item.s);
            if (hearts <= 0) {
              body.innerHTML = `<div class="p-4 rounded-2xl bg-slate-900 border border-rose-400 space-y-2">
                <div class="text-base font-extrabold text-rose-300">💔 Hết tim! Bạn đạt chuỗi ${streak} câu đúng.</div>
                <div class="text-slate-300">Câu vừa sai đã được gom vào 📕 Sổ Câu Sai: <strong>${item.o[item.a]}</strong></div>
                <button type="button" onclick="EduSuiteMega.openHub('survival')" class="px-4 py-2 rounded-xl bg-rose-500 text-white font-extrabold">🔄 Chơi lại</button>
              </div>`;
            } else draw();
          }
        };
      });
    };
    draw();
  }

  // --- TAB 3: DAILY PUZZLE & DAILY/WEEKEND QUESTS ---
  function renderDaily(body) {
    const today = new Date().toISOString().slice(0, 10);
    const isWeekend = [0, 6].includes(new Date().getDay());
    const doneMap = LS.get("es_daily_puzzle_v1", {});
    const isDone = !!doneMap[today];
    const q = CORE_QUIZ[new Date().getDate() % CORE_QUIZ.length];
    body.innerHTML = `
      <div class="p-4 rounded-2xl bg-slate-900 border border-cyan-500/40 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-sm font-extrabold text-cyan-300">🧩 Mảnh Ghép Tri Thức Ngày ${today}</span>
          <span class="px-2.5 py-1 rounded-full ${isWeekend ? "bg-amber-500/20 text-amber-300" : "bg-cyan-500/20 text-cyan-300"} font-bold">
            ${isWeekend ? "🔥 Sự kiện Cuối Tuần X2 XP & Xu!" : "Nhiệm vụ hàng ngày"}
          </span>
        </div>
        ${isDone ? `<div class="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-bold">✅ Bạn đã mở khóa mảnh ghép hôm nay! Tổng số mảnh đã sưu tầm: ${Object.keys(doneMap).length} mảnh.</div>` : `
          <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 font-bold text-white">${q.s}: ${q.q}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${q.o.map((opt, oi) => `<button type="button" data-dp="${oi}" class="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-left font-bold">${opt}</button>`).join("")}
          </div>
        `}
      </div>
    `;
    body.querySelectorAll("[data-dp]").forEach((b) => {
      b.onclick = () => {
        if (+b.dataset.dp === q.a) {
          sfx("win"); doneMap[today] = 1; LS.set("es_daily_puzzle_v1", doneMap);
          const mult = isWeekend ? 2 : 1;
          addXPAndCoins(40 * mult, 30 * mult, 1);
          renderDaily(body);
        } else { sfx("err"); alert("Chưa đúng! Gợi ý: " + q.why); }
      };
    });
  }

  // --- TAB 4: WRONG ANSWER NOTEBOOK (SRS 1-3-7) ---
  function renderWrongBook(body) {
    const list = LS.get("es_srs_wrong_v1", []);
    body.innerHTML = `
      <div class="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-sm font-extrabold text-amber-300">📕 Sổ Tay Tự Gom Câu Sai (Ôn lặp ngắt quãng 1–3–7 ngày)</div>
            <p class="text-slate-400">Mọi câu sai ở Speed Run / Sinh Tồn đều tự động lưu về đây, hoặc bạn thêm tay bên dưới.</p>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-bold">${list.length} câu cần ôn</span>
        </div>
        <div class="flex flex-col sm:flex-row gap-2">
          <input id="srsQ" type="text" placeholder="Câu hỏi / lỗi hay nhầm..." class="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white">
          <input id="srsA" type="text" placeholder="Đáp án / cách nhớ đúng..." class="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white">
          <button type="button" id="srsAdd" class="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">+ Thêm</button>
        </div>
        <div class="space-y-2 max-h-72 overflow-y-auto">
          ${list.length === 0 ? `<div class="text-slate-400 italic">Chưa có câu sai nào — phong độ quá đỉnh!</div>` : list.map((it, idx) => `
            <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-2">
              <div class="space-y-1">
                <span class="px-2 py-0.5 rounded bg-slate-800 text-sky-300 text-[10px] font-bold">${it.subj} • Hộp ${it.box || 1} (${[1,3,7][(it.box||1)-1] || 7} ngày)</span>
                <div class="font-bold text-white">${it.q}</div>
                <div class="text-emerald-300">✅ ${it.ans}</div>
              </div>
              <button type="button" data-srs-ok="${idx}" class="px-2.5 py-1 rounded-lg bg-emerald-600/30 border border-emerald-400/40 text-emerald-200 font-bold shrink-0">Đã thuộc ✓</button>
            </div>
          `).join("")}
        </div>
      </div>
    `;
    document.getElementById("srsAdd").onclick = () => {
      const q = document.getElementById("srsQ").value.trim(), a = document.getElementById("srsA").value.trim();
      if (!q || !a) return;
      logWrongAnswer(q, a, "Tự ghi"); renderWrongBook(body);
    };
    body.querySelectorAll("[data-srs-ok]").forEach((b) => {
      b.onclick = () => {
        const i = +b.dataset.srsOk;
        if ((list[i].box || 1) >= 3) list.splice(i, 1);
        else list[i].box = (list[i].box || 1) + 1;
        LS.set("es_srs_wrong_v1", list);
        sfx("win"); addXPAndCoins(10, 5, 0); renderWrongBook(body);
      };
    });
  }

  // --- TAB 5: 3D FLIP FLASHCARDS & PODCAST AUDIO STUDY ---
  const CARDS = [
    ["Công thức tính pH & [H+]", "pH = -log[H+]  ⇔  [H+] = 10^(-pH)"],
    ["Định lý hàm Cosin trong tam giác", "c² = a² + b² - 2ab·cos(C)"],
    ["19/08/1945 & 02/09/1945", "Tổng khởi nghĩa giành chính quyền & Tuyên ngôn Độc lập khai sinh nước VNDCCH"],
    ["Cấu trúc Câu điều kiện loại 3", "If + S + had + V3/ed, S + would/could + have + V3/ed"],
    ["Công suất tiêu thụ mạch RLC", "P = U·I·cos(φ) = I²·R"],
    ["Mật độ dân số & Tỉ trọng kinh tế", "Mật độ = Dân số / Diện tích • Tỉ trọng (%) = (Thành phần / Tổng) × 100"]
  ];
  let fcIdx = 0;
  function renderFlashAudio(body) {
    const [front, back] = CARDS[fcIdx % CARDS.length];
    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="p-4 rounded-2xl bg-slate-900 border border-indigo-500/40 space-y-3">
          <div class="font-extrabold text-indigo-300">🃏 Thẻ Lật 3D Flashcard (${(fcIdx % CARDS.length) + 1}/${CARDS.length})</div>
          <div id="esFlipCard" class="es-flip-card" onclick="this.classList.toggle('flipped')">
            <div class="es-flip-inner">
              <div class="es-flip-face bg-slate-950 border border-indigo-400/40">
                <div class="text-[10px] text-indigo-300 uppercase mb-1">Chạm để lật xem đáp án</div>
                <div class="text-sm font-extrabold text-white">${front}</div>
              </div>
              <div class="es-flip-face es-flip-back bg-indigo-950 border border-emerald-400/50">
                <div class="text-[10px] text-emerald-300 uppercase mb-1">Đáp án chuẩn</div>
                <div class="text-sm font-extrabold text-emerald-200">${back}</div>
              </div>
            </div>
          </div>
          <div class="flex justify-between gap-2">
            <button type="button" id="fcHard" class="flex-1 py-2 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 font-bold">⬅️ Chưa thuộc</button>
            <button type="button" id="fcEasy" class="flex-1 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold">Đã thuộc ➡️</button>
          </div>
        </div>
        <div class="p-4 rounded-2xl bg-slate-900 border border-sky-500/40 space-y-3">
          <div class="font-extrabold text-sky-300">🎧 Podcast Đọc Bài Tự Động (Audio Study Mode)</div>
          <p class="text-slate-400">Nghe đọc liên tục toàn bộ thẻ ôn tập hoặc dán đề cương của bạn vào để đeo tai nghe học rảnh tay.</p>
          <textarea id="esPodTxt" rows="3" class="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white">${CARDS.map(c => c[0] + ": " + c[1]).join(". ")}</textarea>
          <div class="flex gap-2">
            <button type="button" id="esPodPlay" class="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-extrabold">🔊 Phát Podcast</button>
            <button type="button" onclick="window.speechSynthesis?.cancel?.()" class="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold">⏹ Dừng</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById("fcHard").onclick = () => { logWrongAnswer(front, back, "Flashcard"); fcIdx++; renderFlashAudio(body); };
    document.getElementById("fcEasy").onclick = () => { sfx("win"); addXPAndCoins(5, 2, 0); fcIdx++; renderFlashAudio(body); };
    document.getElementById("esPodPlay").onclick = () => {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(document.getElementById("esPodTxt").value);
        u.lang = "vi-VN"; u.rate = 1.0;
        window.speechSynthesis.speak(u);
      } catch { alert("Trình duyệt không hỗ trợ đọc giọng nói trực tiếp."); }
    };
  }

  // --- TAB 6: VISUAL SUBJECTS (MINDMAP SVG, HISTORY TIMELINE, 34 ĐVHC, PERIODIC, LITERATURE) ---
  function renderVisualSubjects(body) {
    body.innerHTML = `
      <div class="space-y-4">
        <div class="p-3.5 rounded-2xl bg-slate-900 border border-violet-500/40 space-y-2">
          <div class="font-extrabold text-violet-300">⏳ Trục Thời Gian Lịch Sử Kéo Ngang (Chạm mốc để xem)</div>
          <div class="flex gap-2 overflow-x-auto pb-1">
            ${[
              ["1930","Thành lập ĐCSVN","Chấm dứt khủng hoảng đường lối cứu nước."],
              ["1945","Cách mạng Tháng Tám","Khai sinh nước Việt Nam Dân chủ Cộng hòa (2/9/1945)."],
              ["1954","Điện Biên Phủ & Giơ-ne-vơ","Kết thúc kháng chiến chống Pháp, miền Bắc hoàn toàn giải phóng."],
              ["1975","Đại thắng Mùa Xuân","Chiến dịch Hồ Chí Minh toàn thắng (30/4/1975), thống nhất đất nước."],
              ["1986","Đại hội VI (Đổi Mới)","Chuyển sang kinh tế thị trường định hướng XHCN, hội nhập quốc tế."],
              ["2025","Sắp xếp 34 ĐVHC","Tinh gọn bộ máy, mở rộng không gian phát triển vùng theo NQ 202/2025/QH15."]
            ].map(([y, t, d]) => `<div class="min-w-[165px] p-2.5 rounded-xl bg-slate-950 border border-slate-800 shrink-0"><div class="text-amber-300 font-extrabold">${y} • ${t}</div><div class="text-slate-400 text-[11px] mt-1">${d}</div></div>`).join("")}
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div class="p-3.5 rounded-2xl bg-slate-900 border border-emerald-500/40 space-y-2">
            <div class="font-extrabold text-emerald-300">🗺️ Tra Nhanh Vùng Kinh Tế & 34 ĐVHC (Địa Lí)</div>
            <div class="text-slate-300 leading-relaxed">
              • <strong>Đồng bằng sông Hồng:</strong> Công nghiệp công nghệ cao, dịch vụ, lúa thâm canh.<br>
              • <strong>Trung du & MN Bắc Bộ:</strong> Thủy điện, khoáng sản, cây công nghiệp cận nhiệt (chè).<br>
              • <strong>Tây Nguyên & ĐNB:</strong> Cà phê, cao su, hồ tiêu, công nghiệp chế biến & cảng biển nước sâu.<br>
              • <strong>ĐBSCL:</strong> Trọng điểm lúa gạo, thủy sản (Biofloc/RAS) & trái cây xuất khẩu.
            </div>
          </div>
          <div class="p-3.5 rounded-2xl bg-slate-900 border border-sky-500/40 space-y-2">
            <div class="font-extrabold text-sky-300">⚛️ Nguyên Tố Hóa Học Trọng Tâm & Ngữ Văn 200/600 Chữ</div>
            <div class="text-slate-300 leading-relaxed">
              • <strong>Fe (Z=26):</strong> [Ar]3d⁶4s² — Hóa trị II, III • <strong>Cu (Z=29):</strong> [Ar]3d¹⁰4s¹ • <strong>Al (Z=13):</strong> Lưỡng tính với kiềm.<br>
              • <strong>Đoạn NLXH 200 chữ:</strong> Mở đoạn trực tiếp (1 câu) → Giải thích ngắn (2 câu) → Phân tích + 1 dẫn chứng thực tế (5 câu) → Bài học nhận thức & hành động (2 câu).
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // --- TAB 7: VIRTUAL CIRCUIT SIMULATOR (Connected to OhmLens) ---
  function renderCircuitLab(body) {
    body.innerHTML = `
      <div class="p-4 rounded-2xl bg-slate-900 border border-cyan-500/40 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-sm font-extrabold text-cyan-300">🔌 Phòng Lab Mô Phỏng Mạch Điện Ảo (Nối tiếp OhmLens AI)</div>
            <p class="text-slate-400">Kéo thanh trượt Nguồn DC (U), Điện trở hạn dòng (R) và tải LED để tính dòng I, công suất P và cảnh báo đứt cầu chì / cháy LED.</p>
          </div>
          <button type="button" onclick="EduSuiteMega.closeHub();switchSuiteApp('study');EduSuiteStudyTabs.select('ohmlens')" class="px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 font-extrabold">📷 Sang OhmLens đo thật</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label class="p-3 rounded-xl bg-slate-950 border border-slate-800 block">Nguồn U (V): <strong id="clUVal" class="text-amber-300">12 V</strong>
            <input id="clU" type="range" min="1" max="36" value="12" class="w-full mt-1"></label>
          <label class="p-3 rounded-xl bg-slate-950 border border-slate-800 block">Điện trở R (Ω): <strong id="clRVal" class="text-sky-300">470 Ω</strong>
            <input id="clR" type="range" min="10" max="2200" step="10" value="470" class="w-full mt-1"></label>
          <label class="p-3 rounded-xl bg-slate-950 border border-slate-800 block">Áp rơi LED Vf (V): <strong id="clVfVal" class="text-emerald-300">2.0 V</strong>
            <input id="clVf" type="range" min="0" max="3.4" step="0.2" value="2.0" class="w-full mt-1"></label>
        </div>
        <div id="clOut" class="p-4 rounded-xl bg-slate-950 border border-cyan-500/30 font-mono text-sm"></div>
      </div>
    `;
    const calc = () => {
      const u = +document.getElementById("clU").value;
      const r = +document.getElementById("clR").value;
      const vf = +document.getElementById("clVf").value;
      document.getElementById("clUVal").textContent = u + " V";
      document.getElementById("clRVal").textContent = r + " Ω";
      document.getElementById("clVfVal").textContent = vf.toFixed(1) + " V";
      const ur = Math.max(0, u - vf);
      const iMa = (ur / r) * 1000;
      const pMw = (ur * ur / r) * 1000;
      const warn = iMa > 30 ? "🔥 CẢNH BÁO: Dòng > 30mA gây cháy LED! Hãy tăng R." : pMw > 250 ? "⚠️ Công suất trên trở > 1/4W (250mW), cần trở 1/2W!" : iMa < 2 ? "🌑 Dòng quá nhỏ (<2mA), LED sáng rất yếu." : "✅ Mạch hoạt động an toàn, LED sáng chuẩn (2–25mA)!";
      document.getElementById("clOut").innerHTML = `Dòng điện I = <strong class="text-emerald-300">${iMa.toFixed(2)} mA</strong> • Công suất trở P = <strong class="text-amber-300">${pMw.toFixed(1)} mW</strong><div class="mt-1 text-xs font-sans font-bold">${warn}</div>`;
    };
    ["clU", "clR", "clVf"].forEach((id) => document.getElementById(id).addEventListener("input", calc));
    calc();
  }

  // --- TAB 8: TEACHER COPY-PASTE QUIZ PARSER, OMR 2026 & FRIEND CHALLENGE LINK ---
  function renderTeacherOmr(body) {
    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="p-4 rounded-2xl bg-slate-900 border border-emerald-500/40 space-y-2.5">
          <div class="font-extrabold text-emerald-300">📝 Tạo Đề Nhanh Từ Copy-Paste & Link Thách Đấu Bạn Bè</div>
          <textarea id="tcRaw" rows="4" placeholder="Dán câu hỏi theo mẫu:\nCâu 1: 2 + 2 bằng mấy?\n*A. 4\nB. 5\nC. 6\nD. 7" class="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"></textarea>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="tcParse" class="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">⚡ Tách đề & Chơi thử</button>
            <button type="button" id="tcShare" class="px-3 py-1.5 rounded-xl bg-sky-600 text-white font-bold">🔗 Tạo Link Thách Bạn</button>
          </div>
          <div id="tcOut" class="space-y-2 pt-1"></div>
        </div>
        <div class="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-2.5">
          <div class="font-extrabold text-amber-300">📝 Phiếu Tô Trắc Nghiệm Ảo OMR 2026 (Phần I, II, III)</div>
          <p class="text-slate-400">Luyện tô nhanh không lệch dòng (Trắc nghiệm A-D + Đúng/Sai + Tô số Trả lời ngắn):</p>
          <div class="space-y-1.5">
            ${[1,2,3,4,5].map((n) => `<div class="flex items-center gap-2"><span class="w-10 font-mono text-slate-400">Câu ${n}</span>${["A","B","C","D"].map((c) => `<button type="button" onclick="this.classList.toggle('bg-amber-400');this.classList.toggle('text-slate-950')" class="w-7 h-7 rounded-full border border-slate-600 font-extrabold">${c}</button>`).join("")}</div>`).join("")}
            <div class="pt-1 flex items-center gap-2"><span class="text-slate-400">Trả lời ngắn:</span><input type="text" maxlength="4" placeholder="-2,5" class="w-24 px-2 py-1 rounded bg-slate-950 border border-amber-400/40 font-mono text-amber-300"></div>
          </div>
        </div>
      </div>
    `;
    document.getElementById("tcParse").onclick = () => {
      const raw = document.getElementById("tcRaw").value.trim();
      if (!raw) return;
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const q = lines[0] || "Câu hỏi";
      const opts = lines.slice(1, 5);
      document.getElementById("tcOut").innerHTML = `<div class="p-3 rounded-xl bg-slate-950 border border-slate-800"><div class="font-bold text-white mb-1">${q}</div>${opts.map(o => `<div class="${o.startsWith("*") ? "text-emerald-300 font-bold" : "text-slate-300"}">${o.replace(/^\*/,"✅ ")}</div>`).join("")}</div>`;
    };
    document.getElementById("tcShare").onclick = () => {
      const xp = localStorage.getItem("es_pro_xp") || "0";
      const url = location.origin + location.pathname + `?challenge_xp=${xp}`;
      navigator.clipboard?.writeText(url);
      alert("🔗 Đã sao chép link thách đấu bạn bè vượt mốc " + xp + " XP của bạn:\n" + url);
    };
  }

  // --- TAB 9: UNIVERSITY TARGET GAP MAP & 30-DAY STUDY HEATMAP ---
  function renderGoalHeatmap(body) {
    const goal = LS.get("es_uni_goal_v1", { school: "ĐH Bách Khoa", target: 27.0, cur: 23.4 });
    const hm = LS.get("es_heatmap_v1", {});
    const days = Array.from({ length: 28 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (27 - i));
      const k = d.toISOString().slice(0, 10);
      return [k, hm[k] || 0];
    });
    const gap = Math.max(0, (goal.target - goal.cur)).toFixed(2);
    body.innerHTML = `
      <div class="p-4 rounded-2xl bg-slate-900 border border-emerald-500/40 space-y-3">
        <div class="font-extrabold text-emerald-300">🎯 Bản Đồ Mục Tiêu Đại Học & Dự Báo Điểm Cần Bù</div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input id="ugSchool" value="${goal.school}" placeholder="Trường / Ngành mục tiêu" class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white">
          <input id="ugTarget" type="number" step="0.25" value="${goal.target}" placeholder="Điểm chuẩn mục tiêu (/30)" class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white">
          <input id="ugCur" type="number" step="0.25" value="${goal.cur}" placeholder="Tổng 3 môn hiện tại (/30)" class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white">
        </div>
        <button type="button" id="ugSave" class="px-4 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">Lưu & Phân tích khoảng cách</button>
        <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200">
          Mục tiêu <strong>${goal.school} (${goal.target}đ)</strong>: ${gap > 0 ? `Cần tăng thêm <strong class="text-amber-300">+${gap} điểm</strong> (~+${(gap/3).toFixed(2)}đ mỗi môn). Gợi ý: Cày Sổ Câu Sai + 1 bài Speed Run 10p mỗi ngày!` : `<strong class="text-emerald-300">🎉 Bạn đã vượt chuẩn mục tiêu! Hãy giữ vững phong độ!</strong>`}
        </div>
      </div>
      <div class="p-4 rounded-2xl bg-slate-900 border border-sky-500/40 space-y-2">
        <div class="font-extrabold text-sky-300">🟩 Biểu Đồ Nhiệt Chuỗi Hoạt Động 28 Ngày Gần Nhất (Heatmap)</div>
        <div class="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
          ${days.map(([k, c]) => `<div title="${k}: ${c} phiên" class="h-7 rounded-lg flex items-center justify-center text-[10px] font-mono ${c >= 3 ? "bg-emerald-400 text-slate-950 font-bold" : c >= 1 ? "bg-emerald-700 text-white" : "bg-slate-800 text-slate-500"}">${k.slice(8)}</div>`).join("")}
        </div>
      </div>
    `;
    document.getElementById("ugSave").onclick = () => {
      LS.set("es_uni_goal_v1", { school: document.getElementById("ugSchool").value, target: +document.getElementById("ugTarget").value, cur: +document.getElementById("ugCur").value });
      sfx("win"); renderGoalHeatmap(body);
    };
  }

  // --- TAB 10: ZODIAC AURA SHOP & PNG SHARE CARD / PARENT WEEKLY REPORT ---
  const AURAS = [
    ["gold", "✨ Hào Quang Hoàng Kim", 0, "0 0 28px rgba(245,158,11,0.55)"],
    ["cyber", "⚡ Lôi Điện Băng Lam", 80, "0 0 32px rgba(56,189,248,0.75)"],
    ["phoenix", "🔥 Lửa Phượng Hoàng", 150, "0 0 34px rgba(244,63,94,0.8)"],
    ["galaxy", "🌌 Tinh Vân Vũ Trụ", 250, "0 0 38px rgba(168,85,247,0.85)"]
  ];
  function renderShopShare(body) {
    const coins = parseInt(localStorage.getItem("es_coins_v1") || "0", 10) || 0;
    const owned = LS.get("es_owned_auras_v1", ["gold"]);
    const activeAura = localStorage.getItem("es_active_aura_v1") || "gold";
    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-2.5">
          <div class="font-extrabold text-amber-300">🐉 Shop Đổi Hào Quang Linh Thú (100% Cày Bằng Học Tập)</div>
          <div class="space-y-2">
            ${AURAS.map(([id, name, cost]) => {
              const has = owned.includes(id);
              return `<div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span class="font-bold text-white">${name}</span>
                <button type="button" data-aura="${id}" data-cost="${cost}" class="px-3 py-1 rounded-lg font-extrabold ${activeAura === id ? "bg-emerald-500 text-slate-950" : "bg-amber-500/20 text-amber-300 border border-amber-400/40"}">
                  ${activeAura === id ? "Đang dùng" : has ? "Trang bị" : cost + " 🪙"}
                </button>
              </div>`;
            }).join("")}
          </div>
        </div>
        <div class="p-4 rounded-2xl bg-slate-900 border border-indigo-500/40 space-y-2.5">
          <div class="font-extrabold text-indigo-300">🪪 Xuất Ảnh Thẻ Thành Tích PNG & Báo Cáo Tuần Gửi Gia Đình</div>
          <canvas id="esShareCanvas" width="480" height="250" class="w-full rounded-xl border border-slate-700"></canvas>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="esDlCard" class="px-3 py-1.5 rounded-xl bg-indigo-500 text-white font-extrabold">⬇️ Tải Ảnh PNG</button>
            <button type="button" id="esCopyReport" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold">📋 Copy Báo Cáo Tuần</button>
          </div>
        </div>
      </div>
    `;
    // Apply aura to pet canvas if present
    const found = AURAS.find(a => a[0] === activeAura);
    const petCv = document.getElementById("esPet3DCanvas");
    if (petCv && found) petCv.style.boxShadow = found[3];

    body.querySelectorAll("[data-aura]").forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.aura, cost = +b.dataset.cost;
        if (!owned.includes(id)) {
          if (coins < cost) { sfx("err"); alert("Chưa đủ Xu Tri Thức! Hãy làm Speed Run 10p hoặc Mảnh ghép ngày để nhận thêm xu."); return; }
          localStorage.setItem("es_coins_v1", String(coins - cost));
          owned.push(id); LS.set("es_owned_auras_v1", owned);
        }
        localStorage.setItem("es_active_aura_v1", id);
        sfx("win"); renderHub();
      };
    });

    // Draw share card
    const cv = document.getElementById("esShareCanvas");
    if (cv) {
      const ctx = cv.getContext("2d");
      const g = ctx.createLinearGradient(0, 0, 480, 250);
      g.addColorStop(0, "#0f172a"); g.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 480, 250);
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3; ctx.strokeRect(10, 10, 460, 230);
      const xp = localStorage.getItem("es_pro_xp") || "0";
      const pet = LS.get("es_zodiac_pet_v1", { lv: 1 });
      const stCount = LS.get("edusuite_streak_v1", { count: 1 }).count || 1;
      ctx.fillStyle = "#fde68a"; ctx.font = "bold 20px sans-serif"; ctx.fillText("🐉 EDUSUITE — THẺ CHIẾN TÍCH RỒNG 3D", 28, 52);
      ctx.fillStyle = "#ffffff"; ctx.font = "bold 16px sans-serif";
      ctx.fillText(`• Cấp học tập: Lv.${Math.floor((+xp)/100)+1} (${xp} XP)`, 28, 96);
      ctx.fillText(`• Linh Thú 12 Cung: Lv.${pet.lv || 1} / 100`, 28, 132);
      ctx.fillText(`• Chuỗi học liên tiếp: ${stCount} ngày 🔥`, 28, 168);
      ctx.fillStyle = "#38bdf8"; ctx.font = "12px monospace";
      ctx.fillText("tiendungxautrai88-boop.github.io/c333/", 28, 212);
    }
    document.getElementById("esDlCard").onclick = () => {
      const a = document.createElement("a");
      a.download = "edusuite-thanh-tich.png";
      a.href = cv.toDataURL("image/png");
      a.click();
    };
    document.getElementById("esCopyReport").onclick = () => {
      const xp = localStorage.getItem("es_pro_xp") || "0";
      const stCount = LS.get("edusuite_streak_v1", { count: 1 }).count || 1;
      const msg = `📊 BÁO CÁO HỌC TẬP EDUSUITE TUẦN NÀY:\n• Tổng kinh nghiệm: ${xp} XP\n• Chuỗi ngày học liên tiếp: ${stCount} ngày\n• Số bài Speed Run 10p hoàn thành không sai: ${localStorage.getItem("es_speed10_wins")||0} bài.`;
      navigator.clipboard?.writeText(msg);
      alert("✅ Đã copy báo cáo tuần để gửi Zalo/Messenger:\n\n" + msg);
    };
  }

  // --- TAB 11: ULTRA-SMOOTH MODE, BLUELIGHT, FONT A-/A+, STRICT FOCUS & 90M SLEEP CYCLE ---
  function renderSystemSleep(body) {
    const p = LS.get("es_ux_prefs_v1", { lite: false, warm: false, font: 100, sfx: true, strictFocus: false });
    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="p-4 rounded-2xl bg-slate-900 border border-emerald-500/40 space-y-2.5">
          <div class="font-extrabold text-emerald-300">⚡ Tối Ưu Máy Yếu, Mắt Đêm & Cỡ Chữ Toàn Web</div>
          <label class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950"><span class="font-bold">🚀 Chế độ Siêu Mượt (Tắt nền 3D & Blur cho máy yếu)</span><input type="checkbox" id="uxLite" ${p.lite?"checked":""}></label>
          <label class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950"><span class="font-bold">🌙 Lọc Ánh Sáng Xanh (Đỡ mỏi mắt học đêm)</span><input type="checkbox" id="uxWarm" ${p.warm?"checked":""}></label>
          <label class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950"><span class="font-bold">🔊 Hiệu ứng âm thanh vi mô (Micro-SFX)</span><input type="checkbox" id="uxSfx" ${p.sfx!==false?"checked":""}></label>
          <label class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950"><span class="font-bold">🔒 Nhắc nhở khi rời tab lúc đang học</span><input type="checkbox" id="uxStrict" ${p.strictFocus?"checked":""}></label>
          <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950">
            <span class="font-bold">🔠 Cỡ chữ toàn web (${p.font || 100}%)</span>
            <div class="flex gap-1.5">
              <button type="button" id="uxFontDec" class="px-2.5 py-1 rounded bg-slate-800 font-bold">A-</button>
              <button type="button" id="uxFontReset" class="px-2.5 py-1 rounded bg-slate-800 font-bold">100%</button>
              <button type="button" id="uxFontInc" class="px-2.5 py-1 rounded bg-slate-800 font-bold">A+</button>
            </div>
          </div>
        </div>
        <div class="p-4 rounded-2xl bg-slate-900 border border-indigo-500/40 space-y-2.5">
          <div class="font-extrabold text-indigo-300">💤 Đồng Hồ Tính Chu Kỳ Ngủ 90 Phút (Dậy Tỉnh Táo Đi Thi)</div>
          <p class="text-slate-400">Chọn giờ bạn cần thức dậy sáng mai (tính cả 15 phút đi vào giấc ngủ):</p>
          <input id="slWake" type="time" value="06:00" class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono">
          <div id="slOut" class="space-y-1.5 pt-1 text-slate-200"></div>
        </div>
      </div>
    `;
    const saveP = (patch) => { const np = Object.assign(p, patch); LS.set("es_ux_prefs_v1", np); applyUxPrefs(); renderSystemSleep(body); };
    document.getElementById("uxLite").onchange = (e) => saveP({ lite: e.target.checked });
    document.getElementById("uxWarm").onchange = (e) => saveP({ warm: e.target.checked });
    document.getElementById("uxSfx").onchange = (e) => saveP({ sfx: e.target.checked });
    document.getElementById("uxStrict").onchange = (e) => saveP({ strictFocus: e.target.checked });
    document.getElementById("uxFontDec").onclick = () => saveP({ font: Math.max(85, (p.font || 100) - 5) });
    document.getElementById("uxFontReset").onclick = () => saveP({ font: 100 });
    document.getElementById("uxFontInc").onclick = () => saveP({ font: Math.min(125, (p.font || 100) + 5) });

    const calcSleep = () => {
      const [h, m] = (document.getElementById("slWake").value || "06:00").split(":").map(Number);
      const wakeMin = h * 60 + m;
      const cycles = [6, 5, 4].map((c) => {
        let bed = (wakeMin - c * 90 - 15 + 1440) % 1440;
        return `${String(Math.floor(bed/60)).padStart(2,"0")}:${String(bed%60).padStart(2,"0")} (${c} chu kỳ = ${c*1.5}h)`;
      });
      document.getElementById("slOut").innerHTML = `<div class="p-3 rounded-xl bg-slate-950 border border-slate-800">Giờ nên lên giường ngủ:<br>• <strong class="text-emerald-300">${cycles[0]}</strong> (Tối ưu nhất)<br>• <strong class="text-sky-300">${cycles[1]}</strong> (Đủ giấc)<br>• <strong class="text-amber-300">${cycles[2]}</strong> (Tối thiểu)</div>`;
    };
    document.getElementById("slWake").oninput = calcSleep;
    calcSleep();
  }

  // --- TAB 12: 1-CLICK BACKUP/RESTORE CODE & SYSTEM DIAGNOSTICS ---
  function renderBackupDiag(body) {
    let lsSize = 0;
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); lsSize += (localStorage.getItem(k) || "").length; } } catch {}
    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-2.5">
          <div class="font-extrabold text-amber-300">💾 Mã Sao Lưu & Đồng Bộ Web ↔ App APK 1 Chạm</div>
          <p class="text-slate-400">Xuất toàn bộ XP, Linh Thú, Chuỗi học, Sổ câu sai thành file JSON hoặc dán vào máy khác để khôi phục.</p>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="bkExport" class="px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">⬇️ Tải File Sao Lưu (.json)</button>
            <label class="px-3.5 py-2 rounded-xl bg-sky-600 text-white font-extrabold cursor-pointer">⬆️ Khôi phục từ File<input id="bkImport" type="file" accept=".json" class="hidden"></label>
          </div>
        </div>
        <div class="p-4 rounded-2xl bg-slate-900 border border-cyan-500/40 space-y-2">
          <div class="font-extrabold text-cyan-300">🩺 Bảng Chẩn Đoán Thiết Bị Nhanh</div>
          <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-[11px] text-slate-300">
            <div>• CPU / RAM ước tính: ${navigator.hardwareConcurrency || "?"} nhân / ${navigator.deviceMemory || "?"} GB</div>
            <div>• Bộ nhớ dữ liệu đã dùng: ${(lsSize / 1024).toFixed(1)} KB / 5120 KB</div>
            <div>• Offline Service Worker: ${"serviceWorker" in navigator ? "✅ Sẵn sàng" : "❌ Không hỗ trợ"}</div>
            <div>• Camera / Mic API: ${navigator.mediaDevices ? "✅ Sẵn sàng" : "❌ Chưa cấp"}</div>
            <div>• Bảo mật API Key: ✅ Lưu phiên tạm (sessionStorage)</div>
            <div>• Kết nối mạng: ${navigator.onLine ? "🟢 Trực tuyến" : "🟠 Ngoại tuyến (PWA)"}</div>
          </div>
          <div class="flex flex-wrap gap-2 pt-1">
            <button type="button" onclick="EduSuiteMega.selfHealApp()" class="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 font-extrabold">🛠️ Tự sửa lỗi Cache &amp; Làm mới (Giữ nguyên XP)</button>
            <button type="button" onclick="EduSuiteMega.checkUpdate(true)" class="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-extrabold">🔄 Kiểm tra bản cập nhật</button>
          </div>
          ${(window._esErrLog && window._esErrLog.length) ? `
            <div class="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-[11px] text-rose-200 space-y-1 max-h-28 overflow-y-auto">
              <div class="font-bold">⚠️ Nhật ký lỗi gần nhất (${window._esErrLog.length}):</div>
              ${window._esErrLog.map(e => `<div class="font-mono truncate">• [${e.time}] ${e.msg}</div>`).join("")}
            </div>` : `<div class="text-[11px] text-emerald-400 font-bold pt-1">✅ Không phát hiện lỗi Web/App nào trong phiên này.</div>`}
        </div>
      </div>
    `;
    document.getElementById("bkExport").onclick = () => {
      const dump = {};
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k !== "ol_gemini_key") dump[k] = localStorage.getItem(k); }
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
      const a = document.createElement("a"); a.download = "edusuite-backup.json"; a.href = URL.createObjectURL(blob); a.click();
    };
    document.getElementById("bkImport").onchange = (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const obj = JSON.parse(r.result);
          Object.entries(obj).forEach(([k, v]) => localStorage.setItem(k, v));
          alert("✅ Khôi phục dữ liệu thành công! Trang sẽ tải lại.");
          location.reload();
        } catch { alert("❌ File sao lưu không hợp lệ."); }
      };
      r.readAsText(f);
    };
  }

  // Check if opened via friend challenge link
  try {
    const chXp = new URLSearchParams(location.search).get("challenge_xp");
    if (chXp) {
      setTimeout(() => {
        if (confirm(`🔥 Bạn của bạn đang thách đấu bạn vượt mốc ${chXp} XP trên EduSuite! Mở ngay Speed Run 10 phút để chinh phục?`)) openHub("speedrun");
      }, 900);
    }
  } catch {}

  // ---------- 13. UNOBTRUSIVE SINGLE-LINE PILL TOAST FOR UPDATES & ERRORS ----------
  // ---------- 14. AI HIGHLIGHT POPOVER (SPEAK + PIN TO POCKET CHEAT-SHEET) ----------
  function toggleCheatSheet(addText) {
    const notes = LS.get("es_pocket_notes_v1", [
      "Định luật Ôm: I = U / R  |  Công suất: P = U·I = I²R",
      "Thể tích 1 mol khí đkc (25°C, 1 bar) = 24,79 lít",
      "Vi-ét (Δ ≥ 0): x₁ + x₂ = -b/a  ;  x₁·x₂ = c/a"
    ]);
    if (addText && !notes.includes(addText)) {
      notes.unshift(addText);
      LS.set("es_pocket_notes_v1", notes.slice(0, 15));
    }
    let panel = document.getElementById("esPocketSheet");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "esPocketSheet";
      panel.className = "fixed right-3.5 top-16 z-[9900] w-72 sm:w-80 rounded-2xl bg-slate-950/95 border border-violet-400/50 shadow-2xl p-3 text-xs text-slate-100 space-y-2 backdrop-blur-md";
      document.body.appendChild(panel);
    } else if (!addText) {
      panel.classList.toggle("hidden");
      if (panel.classList.contains("hidden")) return;
    } else {
      panel.classList.remove("hidden");
    }
    const renderNotes = () => {
      const cur = LS.get("es_pocket_notes_v1", notes);
      panel.innerHTML = `
        <div class="flex items-center justify-between border-b border-slate-800 pb-1.5">
          <span class="font-extrabold text-violet-300">📌 Sổ Công Thức Bỏ Túi (${cur.length})</span>
          <button type="button" onclick="document.getElementById('esPocketSheet').classList.add('hidden')" class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">✕</button>
        </div>
        <div class="flex gap-1.5">
          <input id="esPkInp" placeholder="Ghim nhanh công thức / từ vựng..." class="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-[11px]">
          <button type="button" id="esPkAdd" class="px-2.5 py-1.5 rounded-lg bg-violet-500 text-white font-extrabold">+</button>
        </div>
        <div class="space-y-1.5 max-h-56 overflow-y-auto">
          ${cur.map((n, i) => `<div class="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-start justify-between gap-1.5"><span class="leading-snug">${n}</span><button type="button" data-pk-del="${i}" class="text-slate-500 hover:text-rose-400 font-bold">✕</button></div>`).join("")}
        </div>
      `;
      panel.querySelector("#esPkAdd").onclick = () => {
        const v = panel.querySelector("#esPkInp").value.trim();
        if (!v) return;
        cur.unshift(v); LS.set("es_pocket_notes_v1", cur.slice(0, 15)); renderNotes();
      };
      panel.querySelectorAll("[data-pk-del]").forEach((b) => {
        b.onclick = () => { cur.splice(+b.dataset.pkDel, 1); LS.set("es_pocket_notes_v1", cur); renderNotes(); };
      });
    };
    renderNotes();
  }

  let selPop = null;
  document.addEventListener("mouseup", (e) => {
    if (e.target?.closest?.("#esSelPopover")) return;
    setTimeout(() => {
      const txt = (window.getSelection?.()?.toString() || "").trim();
      if (txt.length < 3 || txt.length > 220) { selPop?.classList.add("hidden"); return; }
      if (!selPop) {
        selPop = document.createElement("div");
        selPop.id = "esSelPopover";
        selPop.className = "fixed z-[9998] rounded-full bg-slate-900/95 border border-cyan-400/50 shadow-xl px-2.5 py-1 flex items-center gap-1.5 text-[11px] text-white backdrop-blur-sm";
        document.body.appendChild(selPop);
      }
      selPop.style.left = Math.min(window.innerWidth - 210, Math.max(8, e.clientX - 70)) + "px";
      selPop.style.top = Math.max(8, e.clientY - 42) + "px";
      selPop.classList.remove("hidden");
      selPop.innerHTML = `
        <button type="button" id="esSelSpk" class="px-2 py-0.5 rounded-full hover:bg-slate-800 text-sky-300 font-bold">🔊 Đọc</button>
        <button type="button" id="esSelPin" class="px-2 py-0.5 rounded-full hover:bg-slate-800 text-violet-300 font-bold">📌 Ghim sổ</button>
      `;
      selPop.querySelector("#esSelSpk").onclick = () => {
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(txt);
          u.lang = /^[a-zA-Z0-9\s.,?!'-]+$/.test(txt) ? "en-US" : "vi-VN";
          window.speechSynthesis.speak(u);
        } catch {}
        selPop.classList.add("hidden");
      };
      selPop.querySelector("#esSelPin").onclick = () => {
        toggleCheatSheet(txt);
        selPop.classList.add("hidden");
      };
    }, 20);
  });

  const APP_VERSION = "2026.12.31-v179";
  window._esErrLog = window._esErrLog || [];

  function showSystemAlert(kind, title, desc, actionLabel, onAction) {
    let box = document.getElementById("esSysAlertStack");
    if (!box) {
      box = document.createElement("div");
      box.id = "esSysAlertStack";
      box.style.cssText = "position:fixed;bottom:56px;right:12px;z-index:9600;display:flex;flex-direction:column;align-items:flex-end;gap:6px;max-width:min(88vw,320px);pointer-events:none;";
      document.body.appendChild(box);
    }
    // Keep at most 1 quiet pill on screen so it never blocks or annoys
    box.innerHTML = "";
    const colors = kind === "error"
      ? "bg-slate-900/95 border-rose-500/50 text-rose-200"
      : kind === "warn"
      ? "bg-slate-900/95 border-amber-500/50 text-amber-200"
      : "bg-slate-900/95 border-emerald-500/45 text-slate-200";

    const card = document.createElement("div");
    card.style.transition = "opacity 0.25s ease, transform 0.25s ease";
    card.className = `pointer-events-auto rounded-full border px-3 py-1.5 shadow-lg text-[11px] flex items-center gap-2 backdrop-blur-sm ${colors}`;
    card.title = desc || title;
    card.innerHTML = `
      <span class="font-semibold truncate">${title}</span>
      ${actionLabel ? `<button type="button" class="es-act px-2 py-0.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold whitespace-nowrap shrink-0">${actionLabel}</button>` : ""}
      <button type="button" class="es-cls text-slate-400 hover:text-white font-bold shrink-0 px-1">✕</button>
    `;
    const dismiss = () => { card.style.opacity = "0"; setTimeout(() => { try { card.remove(); } catch {} }, 220); };
    card.querySelector(".es-cls").onclick = dismiss;
    if (actionLabel && onAction) {
      card.querySelector(".es-act").onclick = () => { card.remove(); onAction(); };
    }
    box.appendChild(card);
    setTimeout(dismiss, kind === "update" ? 8000 : 4000);
  }

  async function selfHealApp() {
    try {
      // Auto-repair corrupted JSON keys without deleting valid XP/Pet/Streak
      ["edusuite_streak_v1", "es_zodiac_pet_v1", "es25_trk", "es_srs_wrong_v1", "es_ux_prefs_v1"].forEach((k) => {
        const raw = localStorage.getItem(k);
        if (raw) {
          try { JSON.parse(raw); } catch { localStorage.removeItem(k); }
        }
      });
      // Purge stale Service Worker & HTTP caches so Web/APK WebView gets clean files
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }
    } catch {}
    const url = new URL(location.href);
    url.searchParams.set("v", String(Date.now()).slice(-5));
    location.replace(url.toString());
  }

  async function checkUpdate(manual) {
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const seen = localStorage.getItem("es_seen_version");
      if (data.version && data.version !== APP_VERSION) {
        document.getElementById("esFabDot")?.classList.remove("hidden");
        showSystemAlert(
          "update",
          "🚀 Có bản mới " + data.version.split("-").pop(),
          data.notes || "",
          "Cập nhật",
          () => { localStorage.setItem("es_seen_version", data.version); selfHealApp(); }
        );
      } else if (data.version && seen !== data.version) {
        localStorage.setItem("es_seen_version", data.version);
      } else if (manual) {
        showSystemAlert("info", "✅ Đã ở bản mới nhất", APP_VERSION, null, null);
      }
    } catch {
      if (manual) showSystemAlert("warn", "🟠 Đang ở chế độ Ngoại tuyến", "Không kiểm tra được máy chủ, Web/App đang chạy bằng bộ nhớ đệm Offline.", null, null);
    }
  }

  // Listen for Service Worker hot-update messages
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data && e.data.type === "SW_UPDATED") {
        const lastSw = sessionStorage.getItem("es_sw_notified");
        if (lastSw !== e.data.cache) {
          sessionStorage.setItem("es_sw_notified", e.data.cache);
          checkUpdate(false);
        }
      }
    });
  }

  // Network offline / online instant warning
  window.addEventListener("offline", () => {
    showSystemAlert("warn", "🟠 Mất kết nối Internet", "Đã chuyển sang chế độ Offline — bạn vẫn làm đề và nuôi Linh Thú bình thường.", null, null);
  });
  window.addEventListener("online", () => {
    showSystemAlert("info", "🟢 Đã kết nối lại Internet", "Đang đồng bộ và kiểm tra bản cập nhật mới...", null, null);
    checkUpdate(false);
  });

  // Global JS & Promise & Resource Error Guardian (throttled so it never spams)
  let lastErrTs = 0;
  function handleRuntimeIssue(msg) {
    const clean = String(msg || "Lỗi không xác định").slice(0, 160);
    if (/ResizeObserver|Script error\.?$|extension|firebase|peerjs/i.test(clean)) return;
    const now = Date.now();
    window._esErrLog.unshift({ time: new Date().toLocaleTimeString("vi-VN"), msg: clean });
    window._esErrLog = window._esErrLog.slice(0, 15);
    if (now - lastErrTs < 12000) return;
    lastErrTs = now;
    showSystemAlert(
      "error",
      "🛠️ Có lỗi nhỏ",
      clean,
      "Sửa ngay",
      selfHealApp
    );
  }

  window.addEventListener("error", (e) => {
    if (e && e.message) handleRuntimeIssue(e.message);
  });
  window.addEventListener("unhandledrejection", (e) => {
    const reason = e?.reason?.message || e?.reason;
    if (reason) handleRuntimeIssue(reason);
  });

  // Periodic background update check (on load + every 5 minutes when tab is visible)
  setTimeout(() => checkUpdate(false), 1800);
  setInterval(() => { if (!document.hidden && navigator.onLine) checkUpdate(false); }, 300000);

  window.EduSuiteMega = { openHub, closeHub, openSearch, toggleMiniLofi, toggleTopMenu, toggleCheatSheet, logWrongAnswer, addXPAndCoins, selfHealApp, checkUpdate };
})();
