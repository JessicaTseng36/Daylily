/* 皮紋檢測：帳密登入 + 分析結果自動寫入試算表（經 /api/np） */
(function () {
  'use strict';
  const KEY = 'np_token';
  const $ = id => document.getElementById(id);
  const store = {
    v: null,
    get() { try { return sessionStorage.getItem(KEY); } catch (e) { return this.v; } },
    set(t) { this.v = t; try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch (e) {} }
  };

  async function call(payload) {
    try {
      const res = await fetch('/api/np', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ ua: navigator.userAgent }, payload))
      });
      return await res.json();
    } catch (e) {
      return { ok: false, msg: '連線失敗，請稍後再試' };
    }
  }

  function toast(text) {
    const box = $('toast-banner');
    $('toast-message').textContent = text;
    box.classList.remove('hidden');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => box.classList.add('hidden'), 5000);
  }

  // 頁面原本是登入狀態，但後端憑證無效時，退回訪客
  function forceLogout() {
    store.set(null);
    const nav = $('nav-user');
    if (nav && !nav.classList.contains('hidden')) nav.querySelector('[data-click="logout"]').click();
  }

  function bindLogin() {
    const form = $('np-login-form');
    const msg = $('np-login-msg');
    const btn = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const user = $('np-user').value.trim();
      const password = $('np-pass').value;
      if (!user || !password) { msg.textContent = '請輸入帳號與密碼'; return; }
      btn.disabled = true;
      msg.textContent = '驗證中…';
      const r = await call({ action: 'login', user, password });
      btn.disabled = false;
      $('np-pass').value = '';
      if (!r.ok) { msg.textContent = r.msg || '登入失敗'; return; }
      msg.textContent = '';
      store.set(r.token);
      form.reset();
      $('np-enter').click(); // 沿用頁面原本的登入後流程
    });
    document.addEventListener('click', e => {
      if (!e.target.closest('[data-click="logout"]')) return;
      const token = store.get();
      store.set(null);
      if (token) call({ action: 'logout', token });
    }, true);
  }

  window.npSaveResult = async function (data) {
    const r = await call({ action: 'save', token: store.get(), data });
    if (r.ok) { toast('分析結果已儲存（編號 ' + r.id + '）'); return; }
    toast('結果未儲存：' + (r.msg || '請稍後再試'));
    if (r.code === 'AUTH') forceLogout();
  };

  function init() {
    bindLogin();
    setTimeout(async () => {
      const token = store.get();
      const r = token ? await call({ action: 'check', token }) : { code: 'AUTH' };
      if (r.code === 'AUTH') forceLogout();
    }, 500);
  }

  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init);
})();
