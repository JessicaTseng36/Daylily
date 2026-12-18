(function () {
  'use strict';
  var showToast = window.SiteUI ? window.SiteUI.showToast : function () {};

      /**
       * 初始化「與我聯繫」平滑聚焦與線上表單驗證送出（串接 Google Apps Script 寫入 Google 試算表）
       */
      function initContactForm() {
        const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbzA6Q2qAwuEE5QRZ-YIC5c41koCoUM7F1v3xdbs0swiKLAMtK6aYwBRCFqNTossiyedyw/exec';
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

            const payload = {
              submittedAt: new Date().toISOString(),
              name: nameVal,
              contact: contactVal,
              topic: topicVal,
              message: messageVal,
              sourcePage: window.location.href
            };

            // 儲存於 localStorage 作為訪客本機留言備份
            try {
              const savedList = JSON.parse(localStorage.getItem('tseng_contact_inquiries') || '[]');
              savedList.push(payload);
              localStorage.setItem('tseng_contact_inquiries', JSON.stringify(savedList));
            } catch (storageErr) {
              console.warn('無法寫入 localStorage：', storageErr);
            }

            setSubmittingState(true);

            // 先嘗試標準 fetch 讀取 GAS JSON 回應；若遇到跨來源重新導向或 /dev 權限限制導致 Failed to fetch，
            // 改以 no-cors 模式送出並提示部署權限檢查，避免瀏覽器直接中斷表單提交流程。
            fetch(GAS_WEB_APP_URL, {
              method: 'POST',
              headers: {
                'Content-Type': 'text/plain;charset=utf-8'
              },
              body: JSON.stringify(payload)
            })
              .then(function (response) {
                if (!response.ok) {
                  throw new Error('HTTP 狀態碼異常：' + response.status);
                }
                return response.text();
              })
              .then(function (rawText) {
                try {
                  const result = JSON.parse(rawText);
                  if (result && result.success === false) {
                    throw new Error(result.error || '試算表寫入失敗');
                  }
                } catch (parseErr) {
                  // 若回應非標準 JSON 但 HTTP 200，視為已送達
                }

                if (successBox && successDetail) {
                  successDetail.textContent =
                    '姓名：' + nameVal + ' ｜ 聯繫方式：' + contactVal + ' ｜ 主題：' + topicVal + '（已同步寫入 Google 試算表）';
                  successBox.classList.remove('hidden');
                }

                form.reset();
                showToast('聯繫資訊已成功寫入 Google 試算表！');
              })
              .catch(function (fetchErr) {
                console.warn('標準 fetch 請求受限，嘗試以 no-cors 發送：', fetchErr);
                return fetch(GAS_WEB_APP_URL, {
                  method: 'POST',
                  mode: 'no-cors',
                  headers: {
                    'Content-Type': 'text/plain;charset=utf-8'
                  },
                  body: JSON.stringify(payload)
                })
                  .then(function () {
                    if (successBox && successDetail) {
                      successDetail.textContent =
                        '姓名：' + nameVal + ' ｜ 聯繫方式：' + contactVal + ' ｜ 主題：' + topicVal + '（已送出至 GAS；若試算表未新增資料，請確認 Web App 已部署為 /exec 且「誰可以存取」設為「所有人」）';
                      successBox.classList.remove('hidden');
                    }
                    form.reset();
                    showToast('已送出聯繫資訊至 GAS（若未寫入請檢查 /exec 部署與「所有人」權限）');
                  })
                  .catch(function (noCorsErr) {
                    console.error('no-cors 發送亦失敗：', noCorsErr);
                    if (successBox && successDetail) {
                      successDetail.textContent =
                        '姓名：' + nameVal + ' ｜ 聯繫方式：' + contactVal + ' ｜ 主題：' + topicVal + '（雲端寫入未完成，已暫存於本機紀錄）';
                      successBox.classList.remove('hidden');
                    }
                    showToast('雲端寫入未完成，請確認 GAS 權限或稍後再試');
                  });
              })
              .finally(function () {
                setSubmittingState(false);
              });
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
