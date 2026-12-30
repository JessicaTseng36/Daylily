(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const MESSAGES = { welcome: '登入成功', bound: '社群帳號綁定成功', taken: '此社群帳號已綁定其他使用者',
    unset: '此社群登入尚未開通', oauth_fail: '社群驗證未完成，請再試一次' };
  let user = null;

  const NAMES = { line: 'LINE', google: 'Google', facebook: 'Facebook' };
  const toast = m => window.SiteUI && window.SiteUI.showToast(m);
  async function api(data) {
    try {
      const res = await fetch('/api/np', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      return await res.json();
    } catch (e) {
      return { ok: false, msg: '網路連線失敗' };
    }
  }

  function signedIn(u, goProfile) {
    user = u;
    $('login-modal').classList.add('hidden');
    window.NPApp.signIn(u, goProfile);
    ['line', 'google', 'facebook'].forEach(p => {
      const b = $('bind-' + p);
      b.disabled = u[p];
      b.textContent = (u[p] ? '已綁定 ' : '綁定 ') + NAMES[p];
    });
  }

  const actions = {
    'oauth': p => { location.href = '/api/np?provider=' + p; },
    'bind': p => { location.href = '/api/np?mode=bind&provider=' + p; }
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-np]');
    if (el && !el.disabled) actions[el.dataset.np](el.dataset.arg);
  });
  // LINE、FB、IG 的內建瀏覽器常擋 Google 登入
  if (/Line\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent)) $('inapp-hint').classList.remove('hidden');

  window.NPAuth = {
    signOut: () => { user = null; api({ action: 'logout' }); },
    async saveProfile(data) {
      const out = await api({ action: 'save_profile', ...data });
      toast(out.ok ? '個人資料已儲存' : '個人資料未儲存：' + out.msg);
    },
    async saveResult(data) {
      const out = await api({ action: 'save_result', ...data });
      toast(out.ok ? '分析結果已儲存' : '結果未儲存：' + out.msg);
    }
  };

  (async function init() {
    const params = new URLSearchParams(location.search);
    const msg = params.get('msg');
    if (location.search) history.replaceState(null, '', location.pathname);
    const out = await api({ action: 'me' });
    if (out.ok) signedIn(out.user, msg === 'welcome' || msg === 'bound');
    if (MESSAGES[msg]) toast(MESSAGES[msg]);
  })();
})();
