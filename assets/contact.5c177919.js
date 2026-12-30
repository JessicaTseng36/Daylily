(function () {
  'use strict';
  var showToast = window.SiteUI ? window.SiteUI.showToast : function () {};

      /**
       * 初始化「與我聯繫」平滑聚焦與線上表單驗證送出（串接 Google Apps Script 寫入 Google 試算表）
       */
      function initContactForm() {
        const openedAt = Date.now();
        const heroBtn = document.getElementById('hero-contact-btn');
        const form = document.getElementById('contact-form');
        const nameInput = document.getElementById('visitor-name');
        const emailInput = document.getElementById('visitor-email');
        const phoneInput = document.getElementById('visitor-phone');
        const lineInput = document.getElementById('visitor-line');
        const topicInput = document.getElementById('visitor-topic');
        const messageInput = document.getElementById('visitor-message');
        const successBox = document.getElementById('contact-success-box');
        const successDetail = document.getElementById('contact-success-detail');
        const resetBtn = document.getElementById('reset-contact-btn');
        const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
        let isSubmitting = false;
        // 由其他頁面帶入 ?topic=（例如皮紋檢測頁的「預約真人諮詢」）時，自動選取對應主題
        try {
          const presetTopic = new URLSearchParams(window.location.search).get('topic');
          if (presetTopic && topicInput && Array.from(topicInput.options).some(function (o) { return o.value === presetTopic; })) {
            topicInput.value = presetTopic;
          }
        } catch (e) { /* 忽略 */ }

        // 點擊「與我聯繫」後平滑捲動並自動聚焦於第一個輸入欄位
        if (heroBtn && nameInput) {
          heroBtn.addEventListener('click', function (e) {
            const targetSection = document.getElementById('contact');
            if (targetSection) {
              e.preventDefault();
              targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
              setTimeout(function () {
                nameInput.focus({ preventScroll: true });
              }, 450);
            }
          });
        }

        if (!form) return;

        // 欄位規則需與 functions/api/contact.js 一致
        const rules = [
          [nameInput, function (v) {
            return !v ? '請輸入姓名或稱呼' : (v.length < 2 ? '姓名至少 2 個字' : '');
          }],
          [emailInput, function (v) {
            if (!v) return (phoneInput.value.trim() || lineInput.value.trim()) ? '' : 'Email、手機、LINE ID 請至少填一項';
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Email 格式不正確，例如 name@example.com';
          }],
          [phoneInput, function (v) {
            return !v || /^(09\d{8}|\+\d{8,14})$/.test(v.replace(/[\s-]/g, '')) ? '' : '手機格式不正確，例如 0912-345-678';
          }],
          [lineInput, function (v) {
            return !v || /^@?[A-Za-z0-9._-]{4,20}$/.test(v) ? '' : 'LINE ID 請填 4 至 20 個英數字，可含 . _ -';
          }],
          [messageInput, function (v) {
            if (v.length < 10) return '留言至少 10 個字（目前 ' + v.length + ' 個字）';
            return (v.match(/https?:\/\/|www\./gi) || []).length > 1 ? '留言最多附 1 個網址' : '';
          }]
        ];

        function check(input, rule) {
          const text = rule((input.value || '').trim());
          let note = document.getElementById(input.id + '-error');
          if (!note) {
            note = document.createElement('span');
            note.id = input.id + '-error';
            note.setAttribute('role', 'alert');
            note.className = 'block mt-1 text-sm font-semibold text-rose-600';
            input.insertAdjacentElement('afterend', note);
            input.setAttribute('aria-describedby', note.id);
          }
          note.textContent = text;
          input.setAttribute('aria-invalid', String(Boolean(text)));
          input.style.borderColor = text ? '#e11d48' : '';
          return !text;
        }

        // 顯示錯誤後，使用者修改時即時更新
        rules.forEach(function (r) {
          r[0].addEventListener('input', function () {
            if (r[0].getAttribute('aria-invalid') === 'true') check(r[0], r[1]);
          });
        });

        // 改填手機或 LINE ID 時，清掉「至少填一項」的提示
        [phoneInput, lineInput].forEach(function (el) {
          el.addEventListener('input', function () {
            if (emailInput.getAttribute('aria-invalid') === 'true') check(emailInput, rules[1][1]);
          });
        });

        function setSubmittingState(submitting) {
          isSubmitting = submitting;
          if (submitBtn) {
            submitBtn.disabled = submitting;
            submitBtn.classList.toggle('opacity-60', submitting);
            submitBtn.classList.toggle('cursor-not-allowed', submitting);
            submitBtn.textContent = submitting ? '傳送中...' : '送出聯繫資訊';
          }
        }

        form.addEventListener('submit', function (e) {
          e.preventDefault();
          if (isSubmitting) return;

          try {
            const nameVal = (nameInput.value || '').trim();
            const emailVal = emailInput.value.trim();
            const phoneVal = phoneInput.value.trim();
            const lineVal = lineInput.value.trim();
            const topicVal = (topicInput.value || '').trim();
            const messageVal = (messageInput.value || '').trim();

            const bad = rules.filter(function (r) { return !check(r[0], r[1]); });
            if (bad.length) {
              bad[0][0].focus();
              showToast('有 ' + bad.length + ' 個欄位需要修正');
              return;
            }

            const trap = document.getElementById('visitor-website');
            const payload = { name: nameVal, email: emailVal, phone: phoneVal, lineId: lineVal, topic: topicVal, message: messageVal,
              website: trap ? trap.value : '', elapsed: Date.now() - openedAt };
            setSubmittingState(true);
            fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
              .then(function (res) { return res.json(); })
              .then(function (result) {
                if (!result.success) { showToast(result.error || '送出失敗，請稍後再試'); return; }
                if (successBox && successDetail) {
                  successDetail.textContent = '姓名：' + nameVal + ' ｜ 主題：' + topicVal;
                  successBox.classList.remove('hidden');
                }
                form.reset();
                showToast('聯繫資訊已送出');
              })
              .catch(function () { showToast('送出失敗，請稍後再試'); })
              .finally(function () { setSubmittingState(false); });
          } catch (err) {
            console.error('送出聯繫表單時發生錯誤：', err);
            setSubmittingState(false);
            showToast('送出時發生錯誤，請稍後再試');
          }
        });

        if (resetBtn && successBox) {
          resetBtn.addEventListener('click', function () {
            successBox.classList.add('hidden');
            if (nameInput) nameInput.focus();
          });
        }
      }

  document.addEventListener('DOMContentLoaded', initContactForm);
})();
