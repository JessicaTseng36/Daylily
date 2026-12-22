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
        const contactInput = document.getElementById('visitor-contact');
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
            const contactVal = (contactInput.value || '').trim();
            const topicVal = (topicInput.value || '').trim();
            const messageVal = (messageInput.value || '').trim();

            if (!nameVal) {
              showToast('請輸入您的姓名或稱呼');
              nameInput.focus();
              return;
            }
            if (!contactVal) {
              showToast('請輸入您的 Email、電話或 LINE ID');
              contactInput.focus();
              return;
            }
            if (!messageVal) {
              showToast('請填寫您的留言內容');
              messageInput.focus();
              return;
            }

            const trap = document.getElementById('visitor-website');
            const payload = { name: nameVal, contact: contactVal, topic: topicVal, message: messageVal,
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
