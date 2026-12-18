    (function () {
      'use strict';

      let toastTimer = null;

      /**
       * 顯示自訂訊息提示列（取代瀏覽器 alert）
       */
      function showToast(message) {
        try {
          const banner = document.getElementById('toast-banner');
          const msgEl = document.getElementById('toast-message');
          if (!banner || !msgEl) return;

          msgEl.textContent = message || '';
          banner.classList.remove('hidden');

          if (toastTimer) {
            clearTimeout(toastTimer);
          }
          toastTimer = setTimeout(function () {
            banner.classList.add('hidden');
          }, 3000);
        } catch (err) {
          console.error('顯示提示訊息時發生錯誤：', err);
        }
      }

      /**
       * 安全複製文字至剪貼簿（相容 iFrame 與舊版瀏覽器）
       */
      function copyTextSafely(text) {
        try {
          const textarea = document.createElement('textarea');
          textarea.value = text;
          textarea.setAttribute('readonly', '');
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          const ok = document.execCommand('copy');
          document.body.removeChild(textarea);
          return Boolean(ok);
        } catch (err) {
          console.error('複製文字失敗：', err);
          return false;
        }
      }

      /**
       * 初始化行動版導覽選單開合
       */
      function initMobileMenu() {
        try {
          const btn = document.getElementById('mobile-menu-btn');
          const nav = document.getElementById('mobile-nav');
          const iconOpen = document.getElementById('icon-hamburger');
          const iconClose = document.getElementById('icon-close');
          if (!btn || !nav) return;

          function setMenuState(isOpen) {
            btn.setAttribute('aria-expanded', String(isOpen));
            nav.classList.toggle('hidden', !isOpen);
            if (iconOpen) iconOpen.classList.toggle('hidden', isOpen);
            if (iconClose) iconClose.classList.toggle('hidden', !isOpen);
          }

          btn.addEventListener('click', function () {
            const expanded = btn.getAttribute('aria-expanded') === 'true';
            setMenuState(!expanded);
          });

          nav.querySelectorAll('.mobile-nav-link').forEach(function (link) {
            link.addEventListener('click', function () {
              setMenuState(false);
            });
          });
        } catch (err) {
          console.error('初始化行動版選單失敗：', err);
        }
      }

      /**
       * 初始化「認識我」下拉選單（桌面版與行動版）與尚未連結的導覽項目
       */
      function initNavMenus() {
        try {
          const wrap = document.getElementById('about-menu-wrap');
          const btn = document.getElementById('about-menu-btn');
          const panel = document.getElementById('about-menu-panel');
          const chevron = document.getElementById('about-menu-chevron');

          if (wrap && btn && panel) {
            function setOpen(isOpen) {
              btn.setAttribute('aria-expanded', String(isOpen));
              panel.classList.toggle('hidden', !isOpen);
              if (chevron) chevron.style.transform = isOpen ? 'rotate(180deg)' : '';
            }
            const canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
            btn.addEventListener('click', function () {
              // 滑鼠裝置移入時已自動展開，點擊不再收合，避免「先開再關」
              setOpen(canHover ? true : btn.getAttribute('aria-expanded') !== 'true');
            });
            panel.querySelectorAll('a').forEach(function (a) {
              a.addEventListener('click', function () { setOpen(false); });
            });
            document.addEventListener('click', function (e) {
              if (!wrap.contains(e.target)) setOpen(false);
            });
            document.addEventListener('keydown', function (e) {
              if (e.key === 'Escape') setOpen(false);
            });
            if (window.matchMedia && window.matchMedia('(hover: hover)').matches) {
              wrap.addEventListener('mouseenter', function () { setOpen(true); });
              wrap.addEventListener('mouseleave', function () { setOpen(false); });
            }
          }

          const mBtn = document.getElementById('mobile-about-btn');
          const mPanel = document.getElementById('mobile-about-panel');
          const mChevron = document.getElementById('mobile-about-chevron');
          if (mBtn && mPanel) {
            mBtn.addEventListener('click', function () {
              const open = mBtn.getAttribute('aria-expanded') !== 'true';
              mBtn.setAttribute('aria-expanded', String(open));
              mPanel.classList.toggle('hidden', !open);
              if (mChevron) mChevron.style.transform = open ? 'rotate(180deg)' : '';
            });
          }

          // 作品介紹、預約檢測：目前先不連到任何地方
          document.querySelectorAll('[data-nav-placeholder]').forEach(function (el) {
            el.addEventListener('click', function (e) { e.preventDefault(); });
          });
        } catch (err) {
          console.error('初始化導覽下拉選單失敗：', err);
        }
      }

      /**
       * 初始化技能分類標籤篩選
       */
      function initSkillTabs() {
        try {
          const tabs = document.querySelectorAll('.skill-tab');
          const cards = document.querySelectorAll('#skills-grid .skill-card');
          if (!tabs.length || !cards.length) return;

          tabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
              const category = tab.getAttribute('data-skill-tab') || 'all';

              tabs.forEach(function (t) {
                const isActive = t === tab;
                t.classList.toggle('active', isActive);
                t.classList.toggle('bg-brand-700', isActive);
                t.classList.toggle('text-white', isActive);
                t.classList.toggle('bg-slate-100', !isActive);
                t.classList.toggle('text-slate-700', !isActive);
              });

              cards.forEach(function (card) {
                const cardCat = card.getAttribute('data-category');
                const shouldShow = category === 'all' || cardCat === category;
                card.classList.toggle('hidden', !shouldShow);
              });
            });
          });
        } catch (err) {
          console.error('初始化技能標籤失敗：', err);
        }
      }

      /**
       * 初始化完整自傳逐字稿折疊切換
       */
      function initFulltextToggle() {
        try {
          const btn = document.getElementById('toggle-fulltext-btn');
          const panel = document.getElementById('fulltext-panel');
          if (!btn || !panel) return;

          btn.addEventListener('click', function () {
            const isExpanded = btn.getAttribute('aria-expanded') === 'true';
            const nextState = !isExpanded;
            btn.setAttribute('aria-expanded', String(nextState));
            panel.classList.toggle('hidden', !nextState);
            btn.textContent = nextState ? '收合完整自傳逐字稿' : '檢視完整自傳逐字稿';
          });
        } catch (err) {
          console.error('初始化自傳折疊失敗：', err);
        }
      }

      /**
       * 初始化複製完整自傳與 LINE ID 功能
       */
      function initCopyIntro() {
        try {
          const copyBtn = document.getElementById('copy-intro-btn');
          const fullText = [
            '我是曾慧青，畢業於育達科技大學資料庫管理專業。在學期間，我深入學習了資料庫設計、系統分析與設計、網路程式設計等相關課程，並且於畢業後仍不斷精進學習各種其它程式語言諸如PHP、NodeJS、Python，於學習中工作、工作中學習，不斷砥礪增加專業技能。',
            '在威剛科技股份有限公司擔任技術副理期間，我負責資料庫的設計與管理，並且參與了多項APP開發的專案。我熟悉APP開發的流程，從需求分析、設計、程式撰寫、測試到上線，每一個環節我都能夠熟練掌握。我對於技術的熱愛與專注，讓我在專案中總是能夠提供有效的解決方案，並且成功帶領團隊完成專案。',
            '在我任職期間，有一次公司的主要產品因為系統錯誤而無法正常運作，我在短時間內找出問題並且修復，讓產品能夠在最短的時間內恢復服務。這次經驗讓我明白，作為一個技術人員，除了專業技能之外，解決問題的能力和壓力抗性也是非常重要的。',
            '離開威剛之後，身為一位資訊領域的程式開發人員，我深刻體認到在快速變化的科技潮流中，持續精進與拓展技能是不可或缺的。因此，我參加了聯成電腦的 AI 程式設計課程，系統性地學習人工智慧相關知識與 Python 程式語言。對我而言，Python 是一門全新的語言，它在邏輯思維上與我過去熟悉的程式開發經驗相通，卻又展現出不同的語法風格與應用特性，讓我在學習過程中不斷挑戰自我，也開啟了新的技術視野。'
          ].join('\n\n');

          if (copyBtn) {
            copyBtn.addEventListener('click', function () {
              if (copyTextSafely(fullText)) {
                showToast('已複製完整自傳內容');
              } else {
                showToast('複製失敗，請手動選取文字');
              }
            });
          }

          document.querySelectorAll('.copy-line-btn').forEach(function (lineBtn) {
            lineBtn.addEventListener('click', function () {
              const lineId = lineBtn.getAttribute('data-copy-line') || '@anego-zong';
              if (copyTextSafely(lineId)) {
                showToast('已複製 LINE ID：' + lineId);
              } else {
                showToast('LINE ID：' + lineId);
              }
            });
          });
        } catch (err) {
          console.error('初始化複製功能失敗：', err);
        }
      }

      /**
       * 初始化捲動淡入進場動畫
       */
      function initScrollReveal() {
        try {
          const items = document.querySelectorAll('.reveal-item');
          if (!items.length) return;

          if (!('IntersectionObserver' in window)) {
            items.forEach(function (el) {
              el.classList.add('is-visible');
            });
            return;
          }

          const observer = new IntersectionObserver(
            function (entries) {
              entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                  entry.target.classList.add('is-visible');
                  observer.unobserve(entry.target);
                }
              });
            },
            { threshold: 0.12 }
          );

          items.forEach(function (el) {
            observer.observe(el);
          });
        } catch (err) {
          console.error('初始化捲動動畫失敗：', err);
        }
      }

      /**
       * 初始化背景音樂播放與暫停狀態同步
       */
      function initBackgroundMusic() {
        try {
          const audio = document.getElementById('bg-music');
          const buttons = [
            document.getElementById('desktop-bgm-btn'),
            document.getElementById('mobile-bgm-btn')
          ].filter(Boolean);

          if (!audio || !buttons.length) return;

          function updateBgmUi(isPlaying) {
            buttons.forEach(function (btn) {
              btn.setAttribute('aria-pressed', String(isPlaying));
              const dot = btn.querySelector('.bgm-status-dot');
              const label = btn.querySelector('.bgm-label');
              if (dot) {
                dot.classList.toggle('bg-accent-500', isPlaying);
                dot.classList.toggle('bg-slate-400', !isPlaying);
              }
              if (label) {
                label.textContent = isPlaying ? '暫停' : '音樂';
              }
            });
          }

          buttons.forEach(function (btn) {
            btn.addEventListener('click', function () {
              if (audio.paused) {
                const playPromise = audio.play();
                if (playPromise && typeof playPromise.then === 'function') {
                  playPromise
                    .then(function () {
                      updateBgmUi(true);
                      showToast('已開始播放背景音樂');
                    })
                    .catch(function (playErr) {
                      console.warn('背景音樂播放受阻：', playErr);
                      updateBgmUi(false);
                      showToast('無法播放背景音樂，請檢查音訊來源');
                    });
                } else {
                  updateBgmUi(true);
                }
              } else {
                audio.pause();
                updateBgmUi(false);
                showToast('已暫停背景音樂');
              }
            });
          });

          audio.addEventListener('play', function () {
            updateBgmUi(true);
          });
          audio.addEventListener('pause', function () {
            updateBgmUi(false);
          });
          audio.addEventListener('error', function () {
            updateBgmUi(false);
          });
        } catch (err) {
          console.error('初始化背景音樂失敗：', err);
        }
      }

      /**
       * 建立夜晚模式星星閃爍元素
       */
      function initNightStars() {
        try {
          const layer = document.getElementById('night-stars-layer');
          if (!layer || layer.dataset.initialized === 'true') return;

          const starCount = 48;
          const fragment = document.createDocumentFragment();

          for (let i = 0; i < starCount; i++) {
            const star = document.createElement('span');
            star.className = 'night-star';
            const size = (i % 3) + 2;
            star.style.width = size + 'px';
            star.style.height = size + 'px';
            star.style.left = ((i * 37) % 98) + 1 + '%';
            star.style.top = ((i * 53) % 92) + 2 + '%';
            star.style.setProperty('--twinkle-duration', (2.2 + (i % 5) * 0.7).toFixed(1) + 's');
            star.style.setProperty('--twinkle-delay', ((i % 7) * 0.35).toFixed(2) + 's');
            fragment.appendChild(star);
          }

          layer.appendChild(fragment);
          layer.dataset.initialized = 'true';
        } catch (err) {
          console.error('建立夜空星星失敗：', err);
        }
      }

      /**
       * 依目前系統時間判斷是否為白天（06:00 至 17:59 為白天，其餘為夜晚）
       */
      function isDaytimeByClock() {
        const hour = new Date().getHours();
        return hour >= 6 && hour < 18;
      }

      /**
       * 初始化白天／夜晚模式（自動依時間同步，並支援手動切換）
       */
      function initDayNightMode() {
        try {
          const themeButtons = [
            document.getElementById('desktop-theme-btn'),
            document.getElementById('mobile-theme-btn')
          ].filter(Boolean);

          function applyTheme(isNight) {
            document.body.classList.toggle('night-mode', isNight);
            themeButtons.forEach(function (btn) {
              btn.setAttribute('aria-pressed', String(isNight));
              const iconEl = btn.querySelector('.theme-icon');
              const labelEl = btn.querySelector('.theme-label');
              if (iconEl) iconEl.textContent = isNight ? '🌙' : '☀️';
              if (labelEl) labelEl.textContent = isNight ? '夜晚' : '白天';
            });
          }

          let manualOverride = null;
          try {
            const saved = sessionStorage.getItem('tseng_theme_override');
            if (saved === 'night') manualOverride = true;
            else if (saved === 'day') manualOverride = false;
          } catch (e) {
            // 忽略儲存空間限制
          }

          const initialIsNight = manualOverride !== null ? manualOverride : !isDaytimeByClock();
          applyTheme(initialIsNight);

          themeButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
              const nextIsNight = !document.body.classList.contains('night-mode');
              applyTheme(nextIsNight);
              try {
                sessionStorage.setItem('tseng_theme_override', nextIsNight ? 'night' : 'day');
              } catch (e) {
                // 忽略儲存空間限制
              }
              showToast(nextIsNight ? '已切換為夜晚模式' : '已切換為白天模式');
            });
          });

          // 每分鐘檢查一次時間，若使用者未手動覆寫則自動跟隨晝夜變化
          setInterval(function () {
            if (manualOverride === null) {
              applyTheme(!isDaytimeByClock());
            }
          }, 60000);
        } catch (err) {
          console.error('初始化晝夜模式失敗：', err);
        }
      }

      // 供其他頁面專用腳本（聯繫表單、皮紋檢測）共用
      window.SiteUI = { showToast: showToast, copyTextSafely: copyTextSafely };

      /**
       * 圖片載入失敗時改用 data-fallback 指定的備用圖（取代行內 onerror）
       */
      function initImageFallback() {
        document.querySelectorAll('img[data-fallback]').forEach(function (img) {
          img.addEventListener('error', function () {
            const fb = img.getAttribute('data-fallback');
            if (fb && img.src !== fb) img.src = fb;
          }, { once: true });
        });
      }

      // DOM 載入完成後啟動所有互動模組
      document.addEventListener('DOMContentLoaded', function () {
        initMobileMenu();
        initNavMenus();
        initSkillTabs();
        initFulltextToggle();
        initCopyIntro();
        initScrollReveal();
        initBackgroundMusic();
        initNightStars();
        initImageFallback();
        initDayNightMode();
      });
    })();
