(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const MESSAGES = { welcome: '登入成功', bound: '社群帳號綁定成功', taken: '此社群帳號已綁定其他使用者',
    unset: '此社群登入尚未開通', oauth_fail: '社群驗證未完成，請再試一次' };
  let timer = null;
  let user = null;

  const toast = m => window.SiteUI && window.SiteUI.showToast(m);
  const stored = (k, v) => {
    try {
      if (v === undefined) return sessionStorage.getItem(k);
      if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v);
    } catch (e) { return null; }
  };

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
    stopQr();
    $('login-modal').classList.add('hidden');
    $('np-password').value = '';
    window.NPApp.signIn(u, goProfile && !stored('np_qr'));
    ['google', 'facebook'].forEach(p => {
      const b = $('bind-' + p);
      b.disabled = u[p];
      b.textContent = (u[p] ? '已綁定 ' : '綁定 ') + (p === 'google' ? 'Google' : 'Facebook');
    });
    if (stored('np_qr')) $('qr-approve').classList.remove('hidden');
  }

  async function register(e) {
    e.preventDefault();
    const v = id => $('reg-' + id).value.trim();
    const data = { action: 'register', account: v('account'), password: $('reg-password').value,
      nickname: v('nickname'), age: Number(v('age')), gender: v('gender'), agree: $('reg-agree').checked };
    const error = !/^[A-Za-z0-9_.-]{3,30}$/.test(data.account) ? '帳號請用 3–30 個英數字'
      : data.password.length < 6 ? '密碼至少需 6 個字'
      : data.password !== $('reg-confirm').value ? '兩次輸入的密碼不一致'
      : !data.nickname ? '請輸入暱稱'
      : !(Number.isInteger(data.age) && data.age >= 1 && data.age <= 120) ? '請輸入 1–120 的年齡'
      : !data.agree ? '請勾選同意事項' : '';
    $('reg-error').textContent = error;
    if (error) return;
    const button = e.target.querySelector('[type="submit"]');
    button.disabled = true;
    const out = await api(data);
    button.disabled = false;
    if (!out.ok) { $('reg-error').textContent = out.msg; return; }
    e.target.reset();
    toast('註冊成功');
    signedIn(out.user, true);
  }

  async function submitAccount(action) {
    const account = $('np-account').value.trim();
    const password = $('np-password').value;
    if (!account || !password) return toast('請輸入帳號與密碼');
    const buttons = document.querySelectorAll('#panel-account button');
    buttons.forEach(b => { b.disabled = true; });
    const out = await api({ action, account, password });
    buttons.forEach(b => { b.disabled = false; });
    if (!out.ok) return toast(out.msg);
    toast('登入成功');
    signedIn(out.user, true);
  }

  function stopQr() {
    clearTimeout(timer);
    timer = null;
  }

  async function startQr() {
    stopQr();
    $('qr-image').removeAttribute('src');
    $('qr-code').textContent = '----';
    $('qr-status').textContent = '產生中…';
    const out = await api({ action: 'qr_new' });
    if (!out.ok) { $('qr-status').textContent = out.msg; return; }
    const qr = window.qrcode(0, 'M');
    qr.addData(location.origin + '/dermatoglyphic?qr=' + out.id);
    qr.make();
    $('qr-image').src = qr.createDataURL(5, 10);
    $('qr-code').textContent = out.code;
    $('qr-status').textContent = '用手機掃描、登入後輸入上方驗證碼';
    const deadline = Date.now() + out.seconds * 1000;
    const poll = async () => {
      const mine = timer;
      const res = await api({ action: 'qr_poll', id: out.id, pollKey: out.pollKey });
      if (mine !== timer) return; // 已關閉或重新產生
      if (res.ok && res.user) { toast('手機已授權，登入成功'); return signedIn(res.user, true); }
      if (res.code === 'expired' || Date.now() > deadline) { $('qr-status').textContent = 'QR Code 已過期，請重新產生'; return; }
      timer = setTimeout(poll, 3000);
    };
    timer = setTimeout(poll, 3000);
  }

  function switchTab(tab) {
    ['account', 'oauth', 'qr'].forEach(t => {
      $('panel-' + t).classList.toggle('hidden', t !== tab);
      $('tab-' + t).setAttribute('aria-selected', String(t === tab));
    });
    if (tab === 'qr') startQr(); else stopQr();
  }

  async function approve() {
    const out = await api({ action: 'qr_approve', id: stored('np_qr'), code: $('approve-code').value.trim() });
    if (!out.ok) return toast(out.msg);
    cancelApprove();
    toast('已授權，電腦即將登入');
  }

  function cancelApprove() {
    stored('np_qr', null);
    $('qr-approve').classList.add('hidden');
  }

  const actions = {
    'login': () => submitAccount('login'),
    'to-register': () => { window.NPApp.closeLogin(); window.NPApp.go('register'); },
    'tab': switchTab,
    'oauth': p => { location.href = '/api/np?provider=' + p; },
    'bind': p => { location.href = '/api/np?mode=bind&provider=' + p; },
    'qr-refresh': startQr,
    'approve': approve,
    'approve-cancel': cancelApprove
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-np]');
    if (el && !el.disabled) actions[el.dataset.np](el.dataset.arg);
  });
  $('np-password').addEventListener('keydown', e => { if (e.key === 'Enter') submitAccount('login'); });

  $('register-form').addEventListener('submit', register);

  window.NPAuth = {
    resetTabs: () => switchTab('account'),
    stopQr,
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
    if (params.get('qr')) stored('np_qr', params.get('qr'));
    const msg = params.get('msg');
    if (location.search) history.replaceState(null, '', location.pathname);
    const out = await api({ action: 'me' });
    if (out.ok) signedIn(out.user, msg === 'welcome' || msg === 'bound');
    else if (stored('np_qr')) window.NPApp.openLogin();
    if (MESSAGES[msg]) toast(MESSAGES[msg]);
  })();
})();
