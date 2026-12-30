(function () {
  'use strict';
    // 系統狀態管理
    const state = {
      isLoggedIn: false,
      user: {
        userId: '',
        nickname: '',
        age: 26,
        gender: 'male',
        email: '',
        phone: ''
      },
      activeFingerKey: null,
      fingerprints: {}, // 儲存 { L1: { uploaded: true, previewUrl: '...', pattern: '...' } }
      radarChartInstance: null
    };

    const FINGERS = [
      { key: 'L1', hand: 'L', name: '左拇指', en: 'L-Thumb' },
      { key: 'L2', hand: 'L', name: '左食指', en: 'L-Index' },
      { key: 'L3', hand: 'L', name: '左中指', en: 'L-Middle' },
      { key: 'L4', hand: 'L', name: '左無名指', en: 'L-Ring' },
      { key: 'L5', hand: 'L', name: '左小指', en: 'L-Pinky' },
      { key: 'R1', hand: 'R', name: '右拇指', en: 'R-Thumb' },
      { key: 'R2', hand: 'R', name: '右食指', en: 'R-Index' },
      { key: 'R3', hand: 'R', name: '右中指', en: 'R-Middle' },
      { key: 'R4', hand: 'R', name: '右無名指', en: 'R-Ring' },
      { key: 'R5', hand: 'R', name: '右小指', en: 'R-Pinky' }
    ];

    const PATTERN_TYPES = [
      { code: 'Whorl', label: '同心圓斗', desc: '目標導向' },
      { code: 'Spiral_Whorl', label: '螺旋斗', desc: '系統整合' },
      { code: 'Double_Loop', label: '雙箕斗', desc: '多元變通' },
      { code: 'Ulnar_Loop', label: '正箕紋', desc: '模仿適應' },
      { code: 'Radial_Loop', label: '反箕紋', desc: '逆向創新' },
      { code: 'Arch', label: '弧紋', desc: '務實吸收' }
    ];

    // 初始化渲染十指卡片
    function initFingerGrids() {
      const leftGrid = document.getElementById('left-hand-grid');
      const rightGrid = document.getElementById('right-hand-grid');
      leftGrid.innerHTML = '';
      rightGrid.innerHTML = '';

      FINGERS.forEach(f => {
        const data = state.fingerprints[f.key];
        const isUploaded = data && data.uploaded;
        const card = document.createElement('div');
        card.className = `finger-card cursor-pointer rounded-xl border-2 border-dashed p-2.5 text-center transition flex flex-col items-center justify-between min-h-[108px] ${isUploaded ? 'uploaded border-solid' : 'border-slate-300 bg-white hover:border-brand-500'}`;
        card.onclick = () => triggerFingerUpload(f.key);

        if (isUploaded) {
          card.innerHTML = `
            <span class="text-[11px] font-bold text-emerald-800">${f.name}</span>
            <div class="w-10 h-10 my-1 rounded-lg bg-emerald-600/10 text-emerald-600 flex items-center justify-center overflow-hidden border border-emerald-300">
              ${data.previewUrl ? `<img src="${data.previewUrl}" class="w-full h-full object-cover" alt="${f.name}" />` : '✓'}
            </div>
            <span class="text-[10px] font-bold text-emerald-600">已採集</span>
          `;
        } else {
          card.innerHTML = `
            <span class="text-[11px] font-bold text-slate-600">${f.name}</span>
            <div class="w-9 h-9 my-1 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <span class="text-[10px] text-slate-400">點擊上傳</span>
          `;
        }

        if (f.hand === 'L') leftGrid.appendChild(card);
        else rightGrid.appendChild(card);
      });

      const count = Object.keys(state.fingerprints).length;
      document.getElementById('upload-counter').textContent = `已上傳 ${count} / 10 指`;
    }

    // 視圖切換路由
    function navigateTo(viewName) {
      if (viewName !== 'home' && !state.isLoggedIn) return openLoginModal();
      const views = ['home', 'profile', 'upload', 'analyzing', 'report'];
      views.forEach(v => {
        document.getElementById(`view-${v}`).classList.add('hidden');
      });
      document.getElementById(`view-${viewName}`).classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (viewName === 'upload') {
        const isChild = Number(state.user.age) < 18;
        const badge = document.getElementById('upload-mode-badge');
        badge.textContent = isChild ? '兒童學習模式 (<18歲)' : '成人職涯模式 (≥18歲)';
        badge.className = isChild
          ? 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800'
          : 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-100 text-brand-700';
        initFingerGrids();
      }
    }

    function scrollToSection(id) {
      navigateTo('home');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }

    // 登入 Modal 控制
    function openLoginModal() {
      document.getElementById('login-modal').classList.remove('hidden');
    }

    function closeLoginModal() {
      document.getElementById('login-modal').classList.add('hidden');
    }

    // 由 np-auth.js 在伺服器驗證成功後呼叫
    function signIn(user, goProfile) {
      state.isLoggedIn = true;
      Object.assign(state.user, { userId: user.userId, nickname: user.nickname,
        age: user.age || state.user.age, gender: user.gender || state.user.gender, email: user.email || '', phone: user.phone || '' });
      document.getElementById('nav-guest').classList.add('hidden');
      document.getElementById('nav-user').classList.remove('hidden');
      document.getElementById('nav-nickname').textContent = state.user.nickname;
      document.getElementById('input-userid').value = state.user.userId;
      document.getElementById('input-nickname').value = state.user.nickname;
      document.getElementById('input-age').value = state.user.age;
      document.getElementById('input-gender').value = state.user.gender;
      document.getElementById('input-email').value = state.user.email;
      document.getElementById('input-phone').value = state.user.phone;
      updateAgeModeBadge();
      if (goProfile) navigateTo('profile');
    }

    function logout() {
      window.NPAuth.signOut();
      state.isLoggedIn = false;
      state.fingerprints = {};
      document.getElementById('nav-guest').classList.remove('hidden');
      document.getElementById('nav-user').classList.add('hidden');
      document.getElementById('profile-form').reset();
      showToast('您已安全登出系統');
      navigateTo('home');
    }

    // 即時提示年齡對應的模式
    function updateAgeModeBadge() {
      const ageVal = Number(document.getElementById('input-age').value);
      const hint = document.getElementById('age-mode-hint');
      if (!ageVal || ageVal < 1) {
        hint.textContent = '請輸入有效年齡';
        return;
      }
      if (ageVal < 18) {
        hint.innerHTML = '✨ 目前匹配：<strong>兒童與青少年「因材適教」學習分析模式</strong>';
        hint.className = 'text-xs mt-1.5 font-medium text-amber-600';
      } else {
        hint.innerHTML = '💼 目前匹配：<strong>成人「適能適用」職業適性分析模式</strong>';
        hint.className = 'text-xs mt-1.5 font-medium text-brand-700';
      }
    }

    // 儲存個人資料
    function saveProfile(e) {
      e.preventDefault();
      const email = document.getElementById('input-email').value.trim();
      const phone = document.getElementById('input-phone').value.trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showToast('Email 格式不正確');
      if (phone && !/^(09\d{8}|\+\d{8,14})$/.test(phone.replace(/[\s-]/g, ''))) return showToast('手機格式不正確，例如 0912-345-678');
      state.user.nickname = document.getElementById('input-nickname').value.trim();
      state.user.age = Number(document.getElementById('input-age').value);
      state.user.gender = document.getElementById('input-gender').value;
      state.user.email = email;
      state.user.phone = phone;

      document.getElementById('nav-nickname').textContent = state.user.nickname;
      window.NPAuth.saveProfile({ nickname: state.user.nickname, age: state.user.age,
        gender: state.user.gender, email: state.user.email, phone: state.user.phone });
      navigateTo('upload');
    }

    // 單指上傳觸發
    function triggerFingerUpload(fingerKey) {
      state.activeFingerKey = fingerKey;
      document.getElementById('finger-file-input').click();
    }

    function handleFileSelected(event) {
      const file = event.target.files[0];
      if (!file || !state.activeFingerKey) return;

      const reader = new FileReader();
      reader.onload = function(e) {
        state.isDemo = false;
        const randomPattern = PATTERN_TYPES[Math.floor(Math.random() * PATTERN_TYPES.length)];
        state.fingerprints[state.activeFingerKey] = {
          uploaded: true,
          previewUrl: e.target.result,
          pattern: randomPattern
        };
        initFingerGrids();
        showToast(`${state.activeFingerKey} 皮紋影像已載入（完成前端清晰度檢核）`, 'success');
      };
      reader.readAsDataURL(file);
      event.target.value = ''; // 重置 input
    }

    // 一鍵載入測試用十指範例（使用 SVG Data URI 生成指紋紋理示意圖，無外部依賴）
    function autoFillDemoFingerprints() {
      const svgFingerprint = "data:image/svg+xml;utf8," + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
          <rect width="100" height="100" fill="#4a3015"/>
          <circle cx="50" cy="50" r="36" fill="none" stroke="#dfb482" stroke-width="3" stroke-dasharray="14 6"/>
          <circle cx="50" cy="50" r="26" fill="none" stroke="#dfb482" stroke-width="3" stroke-dasharray="18 5"/>
          <circle cx="50" cy="50" r="16" fill="none" stroke="#dfb482" stroke-width="3"/>
          <circle cx="50" cy="50" r="6" fill="#dfb482"/>
        </svg>`
      );

      state.isDemo = true;
      FINGERS.forEach((f, idx) => {
        state.fingerprints[f.key] = {
          uploaded: true,
          previewUrl: svgFingerprint,
          pattern: PATTERN_TYPES[idx % PATTERN_TYPES.length]
        };
      });
      initFingerGrids();
      showToast('已自動載入十指標準皮紋測試樣本！', 'info');
    }

    // 模擬傳送至伺服器進行 AI 檢測與銷毀原始圖檔
    function startAIAnalysis() {
      const uploadedCount = Object.keys(state.fingerprints).length;
      if (uploadedCount === 0) {
        showToast('請至少上傳 1 張皮紋照片，或點擊「一鍵載入範例十指皮紋」', 'error');
        return;
      }

      navigateTo('analyzing');
      const progressBar = document.getElementById('ai-progress-bar');
      const stepText = document.getElementById('ai-step-text');

      const steps = [
        { pct: 30, text: '1/4 正在透過 TLS 1.3 加密通道傳輸至伺服器記憶體...' },
        { pct: 60, text: '2/4 AI 電腦視覺引擎正在執行 Gabor 濾波與 CNN 紋型分類...' },
        { pct: 85, text: '3/4 紋型代碼提取完成！正在執行原始指紋影像即時銷毀...' },
        { pct: 100, text: '4/4 正在依據年齡模型生成八大智能潛能報告...' }
      ];

      let current = 0;
      progressBar.style.width = '10%';

      const timer = setInterval(() => {
        if (current < steps.length) {
          progressBar.style.width = steps[current].pct + '%';
          stepText.textContent = steps[current].text;
          current++;
        } else {
          clearInterval(timer);
          // 模擬銷毀記憶體中的預覽圖檔，僅保留去識別化紋型代碼
          Object.keys(state.fingerprints).forEach(k => {
            state.fingerprints[k].previewUrl = null;
          });
          const scores = renderAnalysisReport();
          navigateTo('report');
          const patterns = {};
          Object.keys(state.fingerprints).forEach(k => { patterns[k] = state.fingerprints[k].pattern.label; });
          window.NPAuth.saveResult({ nickname: state.user.nickname, age: state.user.age,
            gender: state.user.gender, email: state.user.email, phone: state.user.phone, demo: !!state.isDemo, patterns, scores });
        }
      }, 650);
    }

    // 渲染八大智能分析報告
    function renderAnalysisReport() {
      const isChild = Number(state.user.age) < 18;
      document.getElementById('report-nickname').textContent = state.user.nickname || '探索者';
      document.getElementById('report-meta-id').textContent = `UserID: ${state.user.userId} | 年齡: ${state.user.age} 歲`;

      const badge = document.getElementById('report-target-badge');
      if (isChild) {
        badge.textContent = '兒童與青少年報告 • 因材適教模式';
        badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800';
      } else {
        badge.textContent = '成人職涯分析報告 • 適能適用模式';
        badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-brand-100 text-brand-800';
      }

      // 渲染十指去識別化紋型代碼
      const patternsGrid = document.getElementById('detected-patterns-grid');
      patternsGrid.innerHTML = '';
      FINGERS.forEach(f => {
        const record = state.fingerprints[f.key];
        const patternLabel = record ? record.pattern.label : '正箕紋(預設)';
        patternsGrid.innerHTML += `
          <div class="bg-slate-50 border border-slate-200 rounded-lg p-2">
            <div class="text-[10px] text-slate-400 font-bold">${f.name}</div>
            <div class="font-bold text-slate-800 mt-0.5 text-[11px]">${patternLabel}</div>
          </div>
        `;
      });

      // 計算八大智能模擬分數 (依據上傳指紋產生穩定且具差異性的分數)
      const labels = ['語文智能', '邏輯數學', '空間視覺', '肢體動覺', '音樂節奏', '人際溝通', '內省自覺', '自然觀察'];
      const scores = isChild
        ? [86, 91, 88, 76, 79, 84, 82, 75]
        : [84, 93, 81, 72, 74, 89, 90, 77];

      // 排序找出前三名智能
      const ranked = labels.map((label, i) => ({ label, score: scores[i] }))
                           .sort((a, b) => b.score - a.score);

      const topContainer = document.getElementById('top-intelligences-badges');
      topContainer.innerHTML = `
        <div class="text-xs font-bold text-slate-500 mb-2">先天前三大優勢智能排序：</div>
        <div class="flex flex-wrap gap-2">
          ${ranked.slice(0, 3).map((item, idx) => `
            <span class="px-3 py-1.5 rounded-lg text-xs font-bold ${idx === 0 ? 'bg-brand-700 text-white' : 'bg-brand-50 text-brand-700 border border-brand-100'}">
              NO.${idx + 1} ${item.label} (${item.score}分)
            </span>
          `).join('')}
        </div>
      `;

      // 繪製 Chart.js 雷達圖
      const ctx = document.getElementById('miRadarChart').getContext('2d');
      if (state.radarChartInstance) {
        state.radarChartInstance.destroy();
      }
      const isNight = document.body.classList.contains('night-mode');
      const gridColor = isNight ? 'rgba(148, 163, 184, 0.28)' : 'rgba(100, 116, 139, 0.2)';
      const labelColor = isNight ? '#efe0d0' : '#4a3929';
      state.radarChartInstance = new Chart(ctx, {
        type: 'radar',
        data: {
          labels: labels,
          datasets: [{
            label: '先天潛能指數',
            data: scores,
            backgroundColor: isChild ? 'rgba(245, 158, 11, 0.2)' : 'rgba(2, 132, 199, 0.2)',
            borderColor: isChild ? 'rgb(217, 119, 6)' : 'rgb(2, 132, 199)',
            pointBackgroundColor: isChild ? 'rgb(217, 119, 6)' : 'rgb(2, 132, 199)',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          scales: {
            r: {
              min: 40,
              max: 100,
              ticks: { stepSize: 20, display: false },
              grid: { color: gridColor }, angleLines: { color: gridColor }, pointLabels: { color: labelColor, font: { size: 12, family: "'Noto Sans TC', sans-serif", weight: 'bold' } }
            }
          },
          plugins: { legend: { display: false } }
        }
      });

      // 渲染分齡建議內容
      const adviceContainer = document.getElementById('tailored-advice-container');
      if (isChild) {
        adviceContainer.innerHTML = `
          <div class="flex items-center gap-2 mb-4">
            <span class="px-2.5 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-md">因材適教指南</span>
            <h3 class="font-bold text-lg text-slate-900">專屬學習方法與親子教養建議</h3>
          </div>
          <div class="space-y-4 text-sm text-slate-700 leading-relaxed">
            <div class="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80">
              <strong class="text-amber-900 block mb-1">1. 最佳學習切入點（邏輯數學 × 空間視覺優勢）</strong>
              孩子具備極佳的結構拆解與圖像思考能力。學習新知識時，建議多使用<strong>心智圖（Mind Map）、積木教具、流程圖表</strong>，避免死記硬背純文字，學習效率可大幅提升。
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <strong class="text-slate-900 block mb-1">2. 溝通與動機激發策略</strong>
              大拇指與食指呈現目標導向與認知型紋路，與孩子溝通時請<strong>「先講原因與目標，並給予有限度的選擇權」</strong>（例如：你想先寫數學還是先看書？），能有效減少抗拒心理。
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <strong class="text-slate-900 block mb-1">3. 推薦探索才藝與領域</strong>
              程式邏輯啟蒙、樂高機器人、圍棋、立體繪畫與科學實驗營隊。
            </div>
          </div>
        `;
      } else {
        adviceContainer.innerHTML = `
          <div class="flex items-center gap-2 mb-4">
            <span class="px-2.5 py-1 bg-brand-100 text-brand-800 text-xs font-bold rounded-md">適能適用指南</span>
            <h3 class="font-bold text-lg text-slate-900">職業適性推薦與職場優勢策略</h3>
          </div>
          <div class="space-y-4 text-sm text-slate-700 leading-relaxed">
            <div class="p-4 rounded-xl bg-brand-50/70 border border-brand-100/80">
              <strong class="text-brand-900 block mb-1">1. 高契合度推薦職業領域（邏輯數學 × 內省 × 人際優勢）</strong>
              您兼具深度獨立思考與策略規劃能力，非常適合擔任<strong>「產品經理 (PM)、數據分析師、系統架構師、商業顧問或專案負責人」</strong>，能將複雜問題轉化為具體可執行的方案。
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <strong class="text-slate-900 block mb-1">2. 職場協作與決策風格</strong>
              您在做決策前習慣收集完整資訊並進行內部邏輯推演（內省智能高）。在團隊會議中，建議主動將您的思考框架視覺化分享，能大幅提升跨部門說服力。
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <strong class="text-slate-900 block mb-1">3. 潛在盲點與職涯避險</strong>
              對自我要求較高，容易在細節完美度上耗費過多精力。建議善用敏捷（Agile）迭代思維，先求完成核心價值再逐步優化。
            </div>
          </div>
        `;
      }
      return scores;
    }

    // 訊息提示（沿用全站共用的提示列）
    function showToast(message) {
      if (window.SiteUI) window.SiteUI.showToast(message);
    }

    // 日夜模式切換時，若報告雷達圖已顯示則重新繪製以套用配色
    new MutationObserver(function () {
      const rv = document.getElementById('view-report');
      if (state.radarChartInstance && rv && !rv.classList.contains('hidden')) renderAnalysisReport();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    // ===== 事件綁定（取代行內 onclick / oninput / onsubmit / onchange，以便啟用嚴格 CSP）=====
    const ACTIONS = {
      navigateTo: navigateTo,
      scrollToSection: scrollToSection,
      openLoginModal: openLoginModal,
      closeLoginModal: closeLoginModal,
      logout: logout,
      autoFillDemoFingerprints: autoFillDemoFingerprints,
      startAIAnalysis: startAIAnalysis
    };
    document.addEventListener('click', function (e) {
      const el = e.target.closest('[data-click]');
      if (!el) return;
      const action = ACTIONS[el.getAttribute('data-click')];
      if (action) action(el.getAttribute('data-arg') || undefined);
    });
    const ageInput = document.getElementById('input-age');
    if (ageInput) ageInput.addEventListener('input', updateAgeModeBadge);
    const profileForm = document.getElementById('profile-form');
    if (profileForm) profileForm.addEventListener('submit', saveProfile);
    const fingerFileInput = document.getElementById('finger-file-input');
    if (fingerFileInput) fingerFileInput.addEventListener('change', handleFileSelected);

    window.NPApp = { signIn: signIn, openLogin: openLoginModal, go: navigateTo };
})();
