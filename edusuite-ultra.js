/* ============================================================================
 * EduSuite Ultra Studio (Zero-Bloat Lazy Module)
 * 1. File Analyzer -> Auto Study Doc, Mindmap SVG, Flashcards & Quiz (PDF/DOCX/TXT/MD/CSV/IMG)
 * 2. Live 6-Digit Battle & Study-With-Me Room (Firebase Realtime)
 * 3. 2-Way Voice Examiner (IELTS Speaking & University Oral Defense)
 * 4. Personal Knowledge Graph (Green/Yellow/Red) & Score Predictor
 * 5. 8-Char Cloud Sync (PC <-> Mobile <-> APK) + Dragon Season Pass + Smooth Page Progress
 * ========================================================================== */
(function () {
  "use strict";
  if (window.EduSuiteUltra) return;

  const LS = {
    get(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };

  // ---------- SMOOTH TOP PROGRESS BAR ON SUITE SWITCH ----------
  const bar = document.createElement("div");
  bar.id = "esTopRouteBar";
  bar.style.cssText = "position:fixed;top:0;left:0;height:2.5px;width:0%;z-index:99999;background:linear-gradient(90deg,#34d399,#38bdf8,#f59e0b);transition:width 0.25s ease,opacity 0.25s ease;opacity:0;pointer-events:none;";
  document.body.appendChild(bar);

  const prevSwitch = window.switchSuiteApp;
  if (typeof prevSwitch === "function") {
    window.switchSuiteApp = function () {
      bar.style.opacity = "1"; bar.style.width = "68%";
      const res = prevSwitch.apply(this, arguments);
      setTimeout(() => { bar.style.width = "100%"; setTimeout(() => { bar.style.opacity = "0"; bar.style.width = "0%"; }, 200); }, 120);
      return res;
    };
  }

  // ---------- LAZY LOADERS FOR PDF.JS & MAMMOTH (ONLY WHEN USER UPLOADS PDF/DOCX) ----------
  function loadScriptOnce(url, checkFn) {
    if (checkFn()) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = url;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Không tải được thư viện đọc file."));
      document.head.appendChild(s);
    });
  }

  async function extractTextFromFile(file) {
    const name = (file.name || "").toLowerCase();
    if (/\.(txt|md|csv|json|html)$/i.test(name)) {
      return await file.text();
    }
    if (/\.pdf$/i.test(name)) {
      await loadScriptOnce("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", () => !!window.pdfjsLib);
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      const buf = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
      const maxPages = Math.min(pdf.numPages, 25);
      const chunks = [];
      for (let i = 1; i <= maxPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        chunks.push(content.items.map((it) => it.str).join(" "));
      }
      return chunks.join("\n");
    }
    if (/\.docx$/i.test(name)) {
      await loadScriptOnce("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js", () => !!window.mammoth);
      const buf = await file.arrayBuffer();
      const res = await window.mammoth.extractRawText({ arrayBuffer: buf });
      return res.value || "";
    }
    if (/\.(png|jpe?g|webp)$/i.test(name)) {
      return "__IMAGE_FILE__";
    }
    return await file.text();
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(",")[1] || "");
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  // ---------- LOCAL + GEMINI AI DOCUMENT & QUIZ GENERATOR ----------
  function buildLocalPackFromText(rawText, title) {
    const cleaned = rawText.replace(/\r/g, "\n").replace(/[ \t]+/g, " ").trim();
    const lines = cleaned
      .split(/\n+|(?<=[.?!])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 18 && s.length <= 260);

    // Pick best key sentences (containing definitions, formulas, numbers, or colons)
    const scored = lines.map((ln) => {
      let sc = 1;
      if (/[:=→⇔⇒]|\b(là|gồm|công thức|định luật|nguyên lý|năm \d{3,4}|điều kiện|kết luận)\b/i.test(ln)) sc += 4;
      if (/\d/.test(ln)) sc += 2;
      return { ln, sc };
    }).sort((a, b) => b.sc - a.sc);

    const topPoints = (scored.length ? scored : lines.map((ln) => ({ ln }))).slice(0, 10).map((x) => x.ln);
    if (!topPoints.length) {
      topPoints.push("Tài liệu ngắn: " + cleaned.slice(0, 200));
    }

    // Build flashcards & MCQs automatically
    const cards = topPoints.slice(0, 8).map((pt, idx) => {
      const sep = pt.match(/^([^:–\-=]{4,70})\s*[:–\-=]\s*(.+)$/);
      if (sep) return { front: sep[1].trim(), back: sep[2].trim() };
      const words = pt.split(" ");
      const pivot = Math.min(7, Math.max(3, Math.floor(words.length * 0.4)));
      return { front: `Ý trọng tâm #${idx + 1}: ${words.slice(0, pivot).join(" ")}...`, back: pt };
    });

    const poolAnswers = cards.map((c) => c.back);
    const quiz = cards.slice(0, 6).map((c, idx) => {
      const distractors = poolAnswers.filter((_, j) => j !== idx).sort(() => Math.random() - 0.5).slice(0, 3);
      while (distractors.length < 3) {
        distractors.push(["Không có trong nội dung tài liệu", "Ngược lại với quy tắc trên", "Chỉ đúng trong trường hợp đặc biệt"][distractors.length]);
      }
      const opts = [c.back, ...distractors].map((s) => (s.length > 110 ? s.slice(0, 107) + "..." : s));
      const correctStr = opts[0];
      const shuffled = opts.sort(() => Math.random() - 0.5);
      return {
        q: `Theo tài liệu "${title}", nội dung đúng gắn với "${c.front}" là:`,
        o: shuffled,
        a: shuffled.indexOf(correctStr),
        w: c.back
      };
    });

    return { title, summary: topPoints, cards, quiz };
  }

  async function analyzeWithGeminiIfAvailable(file, extractedText, apiKey) {
    const parts = [
      {
        text:
          "Bạn là chuyên gia biên soạn đề cương & đề thi Việt Nam. Hãy phân tích tài liệu dưới đây và trả về ĐÚNG JSON thuần (không bọc markdown) theo cấu trúc: " +
          '{"summary":["ý trọng tâm 1","ý 2",...],"cards":[{"front":"khái niệm/câu hỏi","back":"giải thích/công thức"}],"quiz":[{"q":"câu hỏi trắc nghiệm","o":["A","B","C","D"],"a":0,"w":"giải thích ngắn"}]}. ' +
          "Tạo 6-8 ý summary súc tích, 6 flashcards và 5 câu trắc nghiệm sát nội dung nhất.\n\n" +
          (extractedText && extractedText !== "__IMAGE_FILE__" ? extractedText.slice(0, 14000) : "")
      }
    ];
    if (extractedText === "__IMAGE_FILE__") {
      const b64 = await fileToBase64(file);
      parts.push({ inline_data: { mime_type: file.type || "image/jpeg", data: b64 } });
    }
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json", temperature: 0.3 } })
    });
    if (!resp.ok) throw new Error("API Key không hợp lệ hoặc hết hạn mức");
    const data = await resp.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const jsonStr = raw.replace(/^```json\s*|```$/g, "").trim();
    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed.summary) || !Array.isArray(parsed.quiz)) throw new Error("Định dạng JSON chưa khớp");
    return { title: file.name, summary: parsed.summary, cards: parsed.cards || [], quiz: parsed.quiz };
  }

  // ---------- MODAL SHELL ----------
  let activeTab = "analyzer";
  let lastDocPack = LS.get("es_last_doc_pack_v1", null);
  let battleUnsub = null;

  const TABS = [
    ["analyzer", "📂 Phân Tích File → Tạo Đề"],
    ["battle", "⚔️ Đấu Live 6 Số & Học Nhóm"],
    ["voice", "🎙️ Giám Khảo AI Giọng Nói"],
    ["graph", "🧠 Bản Đồ Tri Thức (Xanh/Đỏ)"],
    ["cloud", "☁️ Đồng Bộ Cloud & Season Pass"]
  ];

  function openModal(tab) {
    if (tab) activeTab = tab;
    let m = document.getElementById("esUltraModal");
    if (!m) {
      m = document.createElement("div");
      m.id = "esUltraModal";
      m.className = "fixed inset-0 z-[9780] bg-black/75 flex items-center justify-center p-2 sm:p-4";
      m.innerHTML = `
        <div class="w-full max-w-5xl max-h-[92dvh] rounded-2xl bg-slate-950 border border-cyan-500/40 shadow-2xl flex flex-col overflow-hidden text-slate-100">
          <div class="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h3 class="text-sm sm:text-base font-extrabold text-cyan-300">🚀 EduSuite AI Studio & Đấu Trường Live</h3>
              <p class="text-[11px] text-slate-400">Phân tích PDF/Word/Ảnh tạo tài liệu & đề thi • Đấu phòng 6 số • Vấn đáp giọng nói • Đồng bộ Cloud</p>
            </div>
            <button type="button" onclick="EduSuiteUltra.closeModal()" class="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold">✕ Đóng</button>
          </div>
          <div id="esUltraTabs" class="flex gap-1.5 px-3 py-2 bg-slate-900/65 border-b border-slate-800 overflow-x-auto text-xs shrink-0"></div>
          <div id="esUltraBody" class="p-4 overflow-y-auto space-y-4 text-xs flex-1"></div>
        </div>
      `;
      m.addEventListener("click", (e) => { if (e.target === m) closeModal(); });
      document.body.appendChild(m);
    }
    m.classList.remove("hidden");
    render();
  }

  function closeModal() {
    if (battleUnsub) { try { battleUnsub(); } catch {} battleUnsub = null; }
    window.speechSynthesis?.cancel?.();
    document.getElementById("esUltraModal")?.classList.add("hidden");
  }

  function render() {
    const tabsEl = document.getElementById("esUltraTabs");
    const body = document.getElementById("esUltraBody");
    if (!tabsEl || !body) return;
    if (battleUnsub && activeTab !== "battle") { try { battleUnsub(); } catch {} battleUnsub = null; }

    tabsEl.innerHTML = TABS.map(([id, label]) =>
      `<button type="button" data-ut="${id}" class="px-3 py-1.5 rounded-xl font-extrabold whitespace-nowrap transition ${
        activeTab === id ? "bg-cyan-400 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
      }">${label}</button>`
    ).join("");
    tabsEl.querySelectorAll("[data-ut]").forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.ut; render(); };
    });

    if (activeTab === "analyzer") renderAnalyzer(body);
    else if (activeTab === "battle") renderBattle(body);
    else if (activeTab === "voice") renderVoiceTutor(body);
    else if (activeTab === "graph") renderKnowledgeGraph(body);
    else if (activeTab === "cloud") renderCloudSeason(body);
  }

  // ==================== 1. FILE ANALYZER -> STUDY DOC & QUIZ ====================
  function renderAnalyzer(body) {
    const savedKey = sessionStorage.getItem("ol_gemini_key") || "";
    body.innerHTML = `
      <div class="p-4 rounded-2xl bg-slate-900 border border-cyan-500/40 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-sm font-extrabold text-cyan-300">📂 Tải Lên File Tài Liệu → Tự Động Tạo Đề Cương, Mindmap & Đề Ôn Tập</div>
            <p class="text-slate-400 mt-0.5">Hỗ trợ <strong>.PDF, .DOCX (Word), .TXT, .MD, .CSV</strong> (chạy tức thì ngay trên máy, không bắt buộc Key) và <strong>Ảnh chụp vở .JPG/.PNG</strong> (qua Gemini Vision).</p>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          <label class="md:col-span-5 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-dashed border-cyan-400 text-cyan-200 font-extrabold cursor-pointer transition">
            <span>📁 Chọn File (.PDF, .DOCX, .TXT, Ảnh...)</span>
            <input id="uaFileInp" type="file" accept=".pdf,.docx,.txt,.md,.csv,.json,image/*" class="hidden">
          </label>
          <input id="uaApiKey" type="password" value="${savedKey}" placeholder="Gemini API Key (tùy chọn — giúp đọc ảnh chụp & đặt câu hỏi AI sâu hơn)" onchange="sessionStorage.setItem('ol_gemini_key',this.value)" class="md:col-span-5 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white">
          <button type="button" id="uaDemoBtn" class="md:col-span-2 px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold">✨ Thử mẫu</button>
        </div>
        <textarea id="uaRawPaste" rows="2" placeholder="Hoặc dán trực tiếp nội dung bài học / slide vào đây rồi bấm 'Phân tích văn bản'..." class="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"></textarea>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="uaRunTextBtn" class="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold">⚡ Phân tích văn bản đã dán</button>
          <span id="uaStatus" class="text-slate-400 font-semibold"></span>
        </div>
      </div>
      <div id="uaResultWrap" class="space-y-4"></div>
    `;

    const statusEl = document.getElementById("uaStatus");
    const resWrap = document.getElementById("uaResultWrap");

    const showPack = (pack) => {
      if (!pack) return;
      lastDocPack = pack;
      LS.set("es_last_doc_pack_v1", pack);

      // Build clean SVG Mindmap
      const nodes = (pack.summary || []).slice(0, 6);
      const svgNodes = nodes.map((txt, i) => {
        const angle = (i / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
        const nx = 320 + Math.cos(angle) * 210;
        const ny = 130 + Math.sin(angle) * 92;
        const short = txt.length > 34 ? txt.slice(0, 32) + "…" : txt;
        return `<line x1="320" y1="130" x2="${nx}" y2="${ny}" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="2"/>
                <rect x="${nx - 95}" y="${ny - 18}" width="190" height="36" rx="10" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
                <text x="${nx}" y="${ny + 4}" fill="#e2e8f0" font-size="10.5" font-weight="bold" text-anchor="middle">${short.replace(/[<>&]/g, "")}</text>`;
      }).join("");

      resWrap.innerHTML = `
        <div class="p-4 rounded-2xl bg-slate-900 border border-emerald-500/40 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-sm font-extrabold text-emerald-300">📘 Tài Liệu Tóm Tắt 1 Trang: ${pack.title}</span>
            <div class="flex gap-1.5">
              <button type="button" id="uaDlMd" class="px-3 py-1 rounded-lg bg-sky-600 text-white font-bold">⬇️ Tải Đề Cương (.md)</button>
              <button type="button" onclick="window.print()" class="px-3 py-1 rounded-lg bg-slate-800 text-slate-200 font-bold">🖨️ In / PDF</button>
            </div>
          </div>
          <ul class="list-disc pl-4 space-y-1.5 text-slate-200 leading-relaxed">
            ${pack.summary.map((s) => `<li>${s}</li>`).join("")}
          </ul>
          <div class="rounded-xl bg-slate-950 border border-slate-800 p-2 overflow-x-auto">
            <svg viewBox="0 0 640 260" class="w-full min-w-[500px] h-52">
              ${svgNodes}
              <rect x="235" y="108" width="170" height="44" rx="14" fill="#0284c7"/>
              <text x="320" y="134" fill="#ffffff" font-size="12" font-weight="bold" text-anchor="middle">${(pack.title || "Tài liệu").slice(0, 22).replace(/[<>&]/g, "")}</text>
            </svg>
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-3">
          <div class="font-extrabold text-amber-300 text-sm">⚡ Đề Tự Kiểm Tra Sinh Từ File (${pack.quiz.length} câu — Làm đúng +20 XP/câu)</div>
          <div class="space-y-3">
            ${pack.quiz.map((qz, qi) => `
              <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div class="font-bold text-white text-xs sm:text-sm">Câu ${qi + 1}: ${qz.q}</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  ${qz.o.map((opt, oi) => `<button type="button" data-fqi="${qi}" data-foi="${oi}" class="ua-qopt p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left font-bold">${["A","B","C","D"][oi]}. ${opt}</button>`).join("")}
                </div>
                <div id="uaExp-${qi}" class="hidden text-xs pt-1"></div>
              </div>
            `).join("")}
          </div>
        </div>
      `;

      document.getElementById("uaDlMd").onclick = () => {
        const md = `# ĐỀ CƯƠNG ÔN TẬP: ${pack.title}\n\n## 1. Trọng tâm cốt lõi\n` +
          pack.summary.map((s) => `- ${s}`).join("\n") +
          `\n\n## 2. Câu hỏi tự kiểm tra\n` +
          pack.quiz.map((q, i) => `${i + 1}. ${q.q}\n   - Đáp án: ${q.o[q.a]}\n   - Giải thích: ${q.w}`).join("\n\n");
        const a = document.createElement("a");
        a.download = (pack.title || "de-cuong").replace(/[^a-zA-Z0-9_-]/g, "_") + "-ontap.md";
        a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
        a.click();
      };

      resWrap.querySelectorAll(".ua-qopt").forEach((btn) => {
        btn.onclick = () => {
          const qi = +btn.dataset.fqi, oi = +btn.dataset.foi;
          const qz = pack.quiz[qi];
          const p = btn.parentElement;
          if (p.dataset.done) return;
          p.dataset.done = "1";
          const exp = document.getElementById(`uaExp-${qi}`);
          exp.classList.remove("hidden");
          if (oi === qz.a) {
            btn.className = "ua-qopt p-2.5 rounded-xl bg-emerald-600 border border-emerald-300 text-white text-left font-extrabold";
            exp.innerHTML = `<span class="text-emerald-300 font-bold">✅ Chính xác (+20 XP)!</span> <span class="text-slate-300">${qz.w || ""}</span>`;
            window.EduSuiteMega?.addXPAndCoins?.(20, 10, 0);
          } else {
            btn.className = "ua-qopt p-2.5 rounded-xl bg-rose-700 border border-rose-300 text-white text-left font-bold";
            p.querySelector(`[data-foi="${qz.a}"]`).className = "ua-qopt p-2.5 rounded-xl bg-emerald-700/80 border border-emerald-300 text-white text-left font-extrabold";
            exp.innerHTML = `<span class="text-rose-300 font-bold">❌ Đã lưu Sổ Câu Sai:</span> <span class="text-slate-300">${qz.w || ""}</span>`;
            window.EduSuiteMega?.logWrongAnswer?.(qz.q, qz.o[qz.a], pack.title);
          }
        };
      });
    };

    if (lastDocPack) showPack(lastDocPack);

    document.getElementById("uaFileInp").onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const key = document.getElementById("uaApiKey").value.trim();
      if (key) sessionStorage.setItem("ol_gemini_key", key);
      statusEl.textContent = "⏳ Đang đọc và phân tích file " + f.name + "...";
      try {
        const txt = await extractTextFromFile(f);
        if (txt === "__IMAGE_FILE__" && !key) {
          statusEl.textContent = "⚠️ Với file Ảnh chụp, hãy nhập Gemini API Key vào ô bên cạnh để AI đọc chữ trong ảnh!";
          return;
        }
        let pack;
        if (key) {
          try { pack = await analyzeWithGeminiIfAvailable(f, txt, key); }
          catch { pack = buildLocalPackFromText(txt, f.name); }
        } else {
          pack = buildLocalPackFromText(txt, f.name);
        }
        statusEl.textContent = "✅ Đã tạo xong Tài liệu tóm tắt, Sơ đồ tư duy & Đề trắc nghiệm từ " + f.name + "!";
        showPack(pack);
      } catch (err) {
        statusEl.textContent = "❌ Không đọc được file: " + (err.message || err);
      }
    };

    document.getElementById("uaRunTextBtn").onclick = async () => {
      const raw = document.getElementById("uaRawPaste").value.trim();
      if (!raw) { statusEl.textContent = "⚠️ Hãy dán nội dung bài học hoặc chọn 1 file ở trên."; return; }
      const key = document.getElementById("uaApiKey").value.trim();
      statusEl.textContent = "⏳ Đang tạo đề cương & câu hỏi...";
      let pack;
      if (key) {
        try { pack = await analyzeWithGeminiIfAvailable({ name: "Đề cương đã dán" }, raw, key); }
        catch { pack = buildLocalPackFromText(raw, "Đề cương đã dán"); }
      } else {
        pack = buildLocalPackFromText(raw, "Đề cương đã dán");
      }
      statusEl.textContent = "✅ Hoàn tất!";
      showPack(pack);
    };

    document.getElementById("uaDemoBtn").onclick = () => {
      const sample =
        "Định luật Ôm cho đoạn mạch: Cường độ dòng điện I = U / R tỉ lệ thuận với hiệu điện thế U và tỉ lệ nghịch với điện trở R.\n" +
        "Công suất tiêu thụ điện năng: P = U . I = I² . R (đơn vị Oát - W).\n" +
        "Chiến thắng Điện Biên Phủ: Kết thúc thắng lợi ngày 07/05/1954, buộc Pháp ký Hiệp định Giơ-ne-vơ.\n" +
        "Nguyên lý mối liên hệ phổ biến: Rút ra quan điểm toàn diện và quan điểm lịch sử - cụ thể trong nhận thức.\n" +
        "Tìm kiếm nhị phân (Binary Search): Áp dụng trên mảng đã sắp xếp với độ phức tạp O(log n).\n" +
        "Điều kiện chuẩn của chất khí (25°C, 1 bar): 1 mol chất khí bất kỳ chiếm thể tích 24,79 lít.";
      showPack(buildLocalPackFromText(sample, "Tài liệu Mẫu Đa Môn"));
      statusEl.textContent = "✨ Đã tạo tài liệu & đề kiểm tra mẫu!";
    };
  }

  // ==================== 2. LIVE 6-DIGIT BATTLE & STUDY WITH ME (FIREBASE RTDB) ====================
  const BATTLE_QS = [
    { q: "Đạo hàm của y = ln(x) trên (0; +∞) là:", o: ["1/x", "e^x", "x", "-1/x²"], a: 0 },
    { q: "Ở đkc (25°C, 1 bar), 1 mol khí chiếm thể tích:", o: ["24,79 lít", "22,4 lít", "20,0 lít", "25,0 lít"], a: 0 },
    { q: "Hiệp định Giơ-ne-vơ về Đông Dương được ký năm nào?", o: ["1954", "1945", "1973", "1975"], a: 0 },
    { q: "She enjoys ___ books in her free time.", o: ["reading", "to read", "read", "reads"], a: 0 },
    { q: "Cấu trúc dữ liệu hoạt động theo nguyên tắc FIFO là:", o: ["Queue (Hàng đợi)", "Stack (Ngăn xếp)", "Tree", "Heap"], a: 0 }
  ];

  function getRtdb() {
    try { return window.firebase?.apps?.length ? window.firebase.database() : null; } catch { return null; }
  }

  function renderBattle(body) {
    const savedName = localStorage.getItem("es_player_name") || ("HọcGiả_" + Math.floor(100 + Math.random() * 899));
    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-3">
          <div class="text-sm font-extrabold text-amber-300">⚔️ Đấu Trường Tốc Độ Live 6 Số (1v1 / Cả Lớp)</div>
          <div class="flex flex-wrap gap-2">
            <input id="btName" value="${savedName}" placeholder="Tên của bạn" class="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white">
            <input id="btCode" maxlength="6" placeholder="Mã 6 số (VD: 839201)" class="w-36 px-3 py-2 rounded-xl bg-slate-950 border border-amber-400/40 text-amber-300 font-mono">
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="btCreate" class="px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">🔥 Tạo Phòng Mới</button>
            <button type="button" id="btJoin" class="px-3.5 py-2 rounded-xl bg-sky-500 text-slate-950 font-extrabold">🚀 Vào Phòng</button>
          </div>
          <div id="btArena" class="space-y-2 pt-1"></div>
        </div>

        <div class="p-4 rounded-2xl bg-slate-900 border border-emerald-500/40 space-y-3">
          <div class="text-sm font-extrabold text-emerald-300">🕯️ Phòng Tự Học Chung "Study With Me" (Realtime)</div>
          <p class="text-slate-400">Ghi danh môn bạn đang ôn để học cùng bạn bè trên toàn hệ thống (không mic, yên tĩnh tuyệt đối).</p>
          <div class="flex gap-2">
            <input id="swmSubj" placeholder="Đang ôn môn gì? (VD: Giải tích 1, Toán 9...)" class="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white">
            <button type="button" id="swmJoin" class="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">Bắt đầu học</button>
          </div>
          <div id="swmList" class="space-y-1.5 max-h-52 overflow-y-auto"></div>
        </div>
      </div>
    `;

    const db = getRtdb();
    const arena = document.getElementById("btArena");
    const enterRoom = (code) => {
      const name = document.getElementById("btName").value.trim() || savedName;
      localStorage.setItem("es_player_name", name);
      document.getElementById("btCode").value = code;
      let qIdx = 0, score = 0;

      const pushScore = () => {
        if (db) db.ref(`es_battles/${code}/players/${name.replace(/[.#$[\]/]/g, "_")}`).set({ name, score, ts: Date.now() }).catch(() => {});
      };
      pushScore();

      if (db) {
        const ref = db.ref(`es_battles/${code}/players`);
        const listener = ref.on("value", (snap) => {
          const val = snap.val() || {};
          const arr = Object.values(val).sort((a, b) => (b.score || 0) - (a.score || 0));
          const lb = document.getElementById("btLiveLb");
          if (lb) {
            lb.innerHTML = arr.map((p, i) =>
              `<div class="flex justify-between px-2.5 py-1 rounded bg-slate-900"><span>#${i + 1} <strong>${p.name}</strong></span><span class="text-amber-300 font-mono font-bold">${p.score} đ</span></div>`
            ).join("");
          }
        });
        battleUnsub = () => ref.off("value", listener);
      }

      const drawQ = () => {
        if (qIdx >= BATTLE_QS.length) {
          window.EduSuiteMega?.addXPAndCoins?.(score, Math.round(score / 2), 1);
          arena.innerHTML = `<div class="p-3 rounded-xl bg-emerald-950/70 border border-emerald-400 text-emerald-200 font-bold">🏆 Hoàn thành trận đấu mã <strong>${code}</strong> với <strong>${score} điểm</strong> (+1 Thức ăn Linh Thú)!</div><div id="btLiveLb" class="space-y-1 pt-2"></div>`;
          pushScore();
          return;
        }
        const item = BATTLE_QS[qIdx];
        arena.innerHTML = `
          <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div class="flex justify-between text-[11px] text-amber-300 font-bold"><span>Mã phòng: ${code} • Câu ${qIdx + 1}/${BATTLE_QS.length}</span><span>Điểm: ${score}</span></div>
            <div class="font-bold text-white">${item.q}</div>
            <div class="grid grid-cols-2 gap-1.5">
              ${item.o.map((o, oi) => `<button type="button" data-boi="${oi}" class="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-left font-bold">${o}</button>`).join("")}
            </div>
          </div>
          <div class="text-[11px] text-slate-400 font-bold pt-1">📊 Bảng xếp hạng trực tiếp trong phòng:</div>
          <div id="btLiveLb" class="space-y-1"></div>
        `;
        pushScore();
        arena.querySelectorAll("[data-boi]").forEach((b) => {
          b.onclick = () => {
            if (+b.dataset.boi === item.a) score += 100;
            qIdx++; pushScore(); drawQ();
          };
        });
      };
      drawQ();
    };

    document.getElementById("btCreate").onclick = () => enterRoom(String(Math.floor(100000 + Math.random() * 900000)));
    document.getElementById("btJoin").onclick = () => {
      const c = document.getElementById("btCode").value.trim();
      if (c.length < 4) { alert("Nhập mã phòng 6 số do bạn bè tạo!"); return; }
      enterRoom(c);
    };

    // Study With Me presence
    const swmList = document.getElementById("swmList");
    if (db) {
      db.ref("es_study_with_me").limitToLast(12).once("value", (snap) => {
        const val = snap.val() || {};
        const items = Object.values(val).filter((x) => Date.now() - (x.ts || 0) < 7200000).reverse();
        swmList.innerHTML = items.length
          ? items.map((x) => `<div class="p-2 rounded-xl bg-slate-950 border border-slate-800 flex justify-between"><span>🟢 <strong>${x.name}</strong> đang ôn <em>${x.subj}</em></span><span class="text-emerald-400">🔥 Cổ vũ</span></div>`).join("")
          : `<div class="text-slate-400">Hãy là người đầu tiên mở ca tự học hôm nay!</div>`;
      }).catch(() => {});
    }
    document.getElementById("swmJoin").onclick = () => {
      const name = document.getElementById("btName").value.trim() || savedName;
      const subj = document.getElementById("swmSubj").value.trim() || "Tổng ôn ĐGNL";
      if (db) db.ref("es_study_with_me").push({ name, subj, ts: Date.now() }).catch(() => {});
      window.EduSuiteMega?.addXPAndCoins?.(15, 10, 0);
      renderBattle(body);
    };
  }

  // ==================== 3. 2-WAY VOICE AI EXAMINER ====================
  const PROMPTS = [
    { mode: "IELTS Speaking Part 2", lang: "en-US", q: "Describe a skill you learned recently that helped your studies, and explain why it is important.", kw: ["learn", "study", "help", "time", "improve", "important", "practice", "skill"] },
    { mode: "IELTS Speaking Part 3", lang: "en-US", q: "How has artificial intelligence changed the way students prepare for exams?", kw: ["technology", "students", "fast", "personalized", "information", "think", "future"] },
    { mode: "Vấn Đáp Đại Học / NCKH", lang: "vi-VN", q: "Hãy trình bày ngắn gọn cách bạn kiểm chứng độ tin cậy của tài liệu và số liệu khi làm tiểu luận hoặc nghiên cứu khoa học.", kw: ["nguồn", "trích dẫn", "kiểm chứng", "số liệu", "đối chiếu", "khách quan", "thực nghiệm"] }
  ];
  let vpIdx = 0;

  function renderVoiceTutor(body) {
    const p = PROMPTS[vpIdx % PROMPTS.length];
    body.innerHTML = `
      <div class="p-4 rounded-2xl bg-slate-900 border border-indigo-500/40 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-sm font-extrabold text-indigo-300">🎙️ Giám Khảo Vấn Đáp 2 Chiều (${p.mode})</span>
          <button type="button" id="vtNext" class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 font-bold">🔄 Đổi câu hỏi khác</button>
        </div>
        <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-white">${p.q}</div>
        <div class="flex flex-wrap gap-2">
          <button type="button" id="vtSpeakQ" class="px-3.5 py-2 rounded-xl bg-sky-500 text-slate-950 font-extrabold">🔊 Giám khảo đọc câu hỏi</button>
          <button type="button" id="vtRecBtn" class="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold">🎤 Bấm nói trả lời</button>
        </div>
        <textarea id="vtTrans" rows="3" placeholder="Bản ghi giọng nói của bạn sẽ hiện ở đây (hoặc bạn có thể gõ trực tiếp để chấm thử)..." class="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-white"></textarea>
        <button type="button" id="vtGradeBtn" class="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">✅ Chấm điểm & Nhận xét ngay</button>
        <div id="vtFeedback" class="hidden p-3.5 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-1.5"></div>
      </div>
    `;

    document.getElementById("vtNext").onclick = () => { vpIdx++; renderVoiceTutor(body); };
    document.getElementById("vtSpeakQ").onclick = () => {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(p.q);
        u.lang = p.lang; u.rate = 0.95;
        window.speechSynthesis.speak(u);
      } catch {}
    };

    document.getElementById("vtRecBtn").onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const btn = document.getElementById("vtRecBtn");
      if (!SR) { alert("Trình duyệt này chưa bật nhận diện giọng nói trực tiếp — bạn hãy gõ câu trả lời vào ô bên dưới để AI chấm nhé!"); return; }
      const rec = new SR();
      rec.lang = p.lang;
      rec.interimResults = false;
      btn.textContent = "🔴 Đang nghe bạn nói...";
      rec.onresult = (e) => {
        const txt = Array.from(e.results).map((r) => r[0].transcript).join(" ");
        const box = document.getElementById("vtTrans");
        box.value = (box.value ? box.value + " " : "") + txt;
      };
      rec.onend = () => { btn.textContent = "🎤 Bấm nói tiếp"; };
      rec.onerror = () => { btn.textContent = "🎤 Bấm nói trả lời"; };
      rec.start();
    };

    document.getElementById("vtGradeBtn").onclick = () => {
      const ans = document.getElementById("vtTrans").value.trim();
      if (ans.length < 10) { alert("Hãy nói hoặc nhập ít nhất 1–2 câu trả lời để chấm điểm!"); return; }
      const words = ans.split(/\s+/).length;
      const hits = p.kw.filter((k) => ans.toLowerCase().includes(k));
      const rawBand = Math.min(9.0, Math.max(4.5, 4.5 + Math.min(2.5, words / 22) + Math.min(2.0, hits.length * 0.5)));
      const band = (Math.round(rawBand * 2) / 2).toFixed(1);
      const fb = document.getElementById("vtFeedback");
      fb.classList.remove("hidden");
      fb.innerHTML = `
        <div class="text-sm font-extrabold text-emerald-300">🎯 Điểm đánh giá: Band ${band} / 9.0 (${words} từ • Khớp ${hits.length}/${p.kw.length} ý khóa)</div>
        <div class="text-slate-300">• <strong>Điểm mạnh:</strong> Trả lời đúng trọng tâm câu hỏi, độ dài ${words >= 35 ? "tốt, triển khai đủ luận điểm" : "khá ngắn, nên mở rộng thêm ví dụ thực tế"}.</div>
        <div class="text-amber-200">• <strong>Từ khóa ăn điểm nên bổ sung:</strong> ${p.kw.filter((k) => !hits.includes(k)).slice(0, 4).join(", ") || "Đã bao phủ xuất sắc!"}</div>
      `;
      window.EduSuiteMega?.addXPAndCoins?.(30, 15, 0);
    };
  }

  // ==================== 4. PERSONAL KNOWLEDGE GRAPH (GREEN/YELLOW/RED) ====================
  function renderKnowledgeGraph(body) {
    const wrongs = LS.get("es_srs_wrong_v1", []);
    const xp = parseInt(localStorage.getItem("es_pro_xp") || "0", 10) || 0;
    const TOPICS = ["Toán & Giải Tích", "Vật Lí & Mạch Điện", "Hóa Học", "Tiếng Anh / IELTS", "Ngữ Văn", "Lịch Sử & Địa Lí", "Tin Học & Lập Trình"];

    const stats = TOPICS.map((t) => {
      const key = t.split(" ")[0].toLowerCase();
      const errCount = wrongs.filter((w) => (w.subj || "").toLowerCase().includes(key) || (w.q || "").toLowerCase().includes(key)).length;
      const status = errCount >= 3 ? "red" : errCount >= 1 ? "yellow" : "green";
      return { t, errCount, status };
    });

    const predicted = Math.min(9.6, (7.0 + Math.min(2.2, xp / 600) - Math.min(1.5, wrongs.length * 0.08))).toFixed(2);

    body.innerHTML = `
      <div class="p-4 rounded-2xl bg-slate-900 border border-emerald-500/40 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-sm font-extrabold text-emerald-300">🧠 Bản Đồ Tri Thức Cá Nhân & Dự Báo Điểm Thi</div>
            <p class="text-slate-400">Tự động phân tích từ lịch sử XP (${xp} XP) và Sổ Câu Sai (${wrongs.length} câu) để chỉ rõ vùng cần cứu gấp.</p>
          </div>
          <span class="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-extrabold">Dự báo hiện tại: ~${predicted} / 10 đ</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          ${stats.map((s) => {
            const badge = s.status === "red"
              ? ["bg-rose-950/80 border-rose-500/60 text-rose-200", "🔴 Cần cứu gấp (" + s.errCount + " lỗi)"]
              : s.status === "yellow"
              ? ["bg-amber-950/70 border-amber-500/50 text-amber-200", "🟡 Cần ôn nhẹ (" + s.errCount + " lỗi)"]
              : ["bg-emerald-950/60 border-emerald-500/40 text-emerald-200", "🟢 Đang vững vàng"];
            return `<div class="p-3 rounded-xl border ${badge[0]} flex items-center justify-between">
              <span class="font-extrabold">${s.t}</span>
              <span class="text-[11px] font-bold">${badge[1]}</span>
            </div>`;
          }).join("")}
        </div>
      </div>
    `;
  }

  // ==================== 5. 8-CHAR CLOUD SYNC & DRAGON SEASON PASS ====================
  function renderCloudSeason(body) {
    const xp = parseInt(localStorage.getItem("es_pro_xp") || "0", 10) || 0;
    const savedCode = localStorage.getItem("es_cloud_code_v1") || "";
    const TIERS = [
      [100, "🥚 Bậc 1: Ấp Trứng Thần Long (+3 Thức ăn)"],
      [300, "🔥 Bậc 2: Hào Quang Lửa Thiêng"],
      [600, "⚡ Bậc 3: Danh Hiệu Chiến Thần Tốc Độ"],
      [1000, "👑 Bậc 4: Long Vương Tối Thượng (Full Slot VIP)"]
    ];

    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="p-4 rounded-2xl bg-slate-900 border border-sky-500/40 space-y-3">
          <div class="text-sm font-extrabold text-sky-300">☁️ Đồng Bộ Đám Mây 8 Ký Tự (PC ↔ Điện Thoại ↔ App APK)</div>
          <p class="text-slate-400">Đẩy dữ liệu XP, Linh Thú, Chuỗi học & Sổ Câu Sai lên Firebase bằng 1 mã 8 ký tự — nhập mã này ở máy khác là đồng bộ tức thì!</p>
          <input id="csCode" maxlength="12" value="${savedCode}" placeholder="Nhập hoặc tự tạo mã (VD: DUNG2026)" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-sky-400/40 text-sky-200 font-mono uppercase">
          <div class="flex flex-wrap gap-2">
            <button type="button" id="csPush" class="px-3.5 py-2 rounded-xl bg-sky-500 text-slate-950 font-extrabold">☁️ Lưu lên Đám Mây</button>
            <button type="button" id="csPull" class="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">📲 Tải về Máy Này</button>
          </div>
          <div id="csMsg" class="text-slate-300 font-semibold"></div>
        </div>

        <div class="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-2.5">
          <div class="text-sm font-extrabold text-amber-300">🐉 Season Pass Học Tập Mùa Thi (${xp} XP)</div>
          <div class="space-y-2">
            ${TIERS.map(([need, name]) => {
              const ok = xp >= need;
              const pct = Math.min(100, Math.round((xp / need) * 100));
              return `<div class="p-2.5 rounded-xl bg-slate-950 border ${ok ? "border-amber-400/60" : "border-slate-800"} space-y-1">
                <div class="flex justify-between font-bold"><span class="${ok ? "text-amber-300" : "text-slate-300"}">${name}</span><span>${ok ? "✅ Đã đạt" : xp + "/" + need + " XP"}</span></div>
                <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-amber-400" style="width:${pct}%"></div></div>
              </div>`;
            }).join("")}
          </div>
        </div>
      </div>
    `;

    const msg = document.getElementById("csMsg");
    const db = getRtdb();
    const SYNC_KEYS = ["es_pro_xp", "es_coins_v1", "es_zodiac_pet_v1", "edusuite_streak_v1", "es_srs_wrong_v1", "es_speed10_wins", "es_qr_state_v1"];

    document.getElementById("csPush").onclick = async () => {
      if (!db) { msg.textContent = "⚠️ Không kết nối được Firebase Realtime Database."; return; }
      let code = document.getElementById("csCode").value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      if (code.length < 4) code = "ES" + Math.random().toString(36).slice(2, 8).toUpperCase();
      document.getElementById("csCode").value = code;
      localStorage.setItem("es_cloud_code_v1", code);
      const payload = { ts: Date.now(), data: {} };
      SYNC_KEYS.forEach((k) => { const v = localStorage.getItem(k); if (v !== null) payload.data[k] = v; });
      await db.ref("es_cloud_sync/" + code).set(payload);
      msg.textContent = "✅ Đã lưu lên Cloud với mã: " + code;
    };

    document.getElementById("csPull").onclick = async () => {
      if (!db) { msg.textContent = "⚠️ Không kết nối được Firebase Realtime Database."; return; }
      const code = document.getElementById("csCode").value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      if (code.length < 4) { msg.textContent = "⚠️ Hãy nhập đúng mã đồng bộ của bạn."; return; }
      const snap = await db.ref("es_cloud_sync/" + code).once("value");
      const val = snap.val();
      if (!val || !val.data) { msg.textContent = "❌ Không tìm thấy dữ liệu với mã " + code; return; }
      Object.entries(val.data).forEach(([k, v]) => localStorage.setItem(k, v));
      localStorage.setItem("es_cloud_code_v1", code);
      msg.textContent = "✅ Đồng bộ thành công! Đang cập nhật giao diện...";
      setTimeout(() => location.reload(), 700);
    };
  }

  // ---------- WIRE CLEAN ENTRY POINTS (NO VISUAL CLUTTER) ----------
  const catBar = document.getElementById("esStudyCategoryBar");
  if (catBar) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 text-xs font-extrabold transition";
    b.innerHTML = "📂 Phân Tích File & Đấu Live";
    b.onclick = () => openModal("analyzer");
    catBar.insertBefore(b, catBar.children[3] || null);
  }

  const dockMenu = document.getElementById("esDockMenu");
  if (dockMenu) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "px-3 py-1.5 rounded-full bg-slate-900/95 border border-cyan-400/50 text-cyan-200 text-[11px] font-extrabold shadow-lg";
    b.innerHTML = "📂 Phân Tích File & Đấu Live";
    b.onclick = () => { dockMenu.classList.add("hidden"); openModal("analyzer"); };
    dockMenu.insertBefore(b, dockMenu.firstChild);
  }

  window.EduSuiteUltra = { openModal, closeModal };
})();
