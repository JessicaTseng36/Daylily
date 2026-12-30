// NeuroPrint 同源代理：瀏覽器只連 /api/np，GAS 網址與密鑰僅存在伺服器端（因此沒有 CORS 問題）
const POST_ACTIONS = ['logout', 'me', 'save_result', 'save_profile'];
const PROVIDERS = {
  line: { auth: 'https://access.line.me/oauth2/v2.1/authorize', token: 'https://api.line.me/oauth2/v2.1/token',
    info: 'https://api.line.me/oauth2/v2.1/userinfo', scope: 'openid profile', id: 'LINE_CHANNEL_ID', secret: 'LINE_CHANNEL_SECRET' },
  google: { auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token',
    info: 'https://openidconnect.googleapis.com/v1/userinfo', scope: 'openid profile', id: 'GOOGLE_CLIENT_ID', secret: 'GOOGLE_CLIENT_SECRET' },
  facebook: { auth: 'https://www.facebook.com/v23.0/dialog/oauth', token: 'https://graph.facebook.com/v23.0/oauth/access_token',
    info: 'https://graph.facebook.com/me?fields=id,name', scope: 'public_profile', id: 'FB_APP_ID', secret: 'FB_APP_SECRET' }
};

const cookie = (req, name) => (req.headers.get('Cookie') || '').match(new RegExp('(?:^|; )' + name + '=([^;]*)'))?.[1] || '';
const setCookie = (name, value, age) => `${name}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const reply = (obj, status = 200, headers = {}) => Response.json(obj, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

async function gas(env, request, data) {
  if (!env.NP_GAS_URL || !env.NP_GAS_SECRET) return { ok: false, msg: '伺服器尚未完成設定' };
  try {
    const res = await fetch(env.NP_GAS_URL.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...data, secret: env.NP_GAS_SECRET.trim(), sid: cookie(request, 'np_sid'),
        ua: request.headers.get('User-Agent') || '' }),
      redirect: 'follow'
    });
    return await res.json();
  } catch (e) {
    console.log('[np] ' + e.message);
    return { ok: false, msg: '後端暫時無法連線' };
  }
}

export async function onRequestPost({ request, env }) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply({ ok: false, msg: '拒絕存取' }, 403);
  const raw = await request.text();
  if (raw.length > 8000) return reply({ ok: false, msg: '資料過大' }, 413);
  let data;
  try { data = JSON.parse(raw); } catch { return reply({ ok: false, msg: '格式錯誤' }, 400); }
  if (!POST_ACTIONS.includes(data?.action)) return reply({ ok: false, msg: '不支援的操作' }, 400);

  const { sid, ...out } = await gas(env, request, data);
  const headers = {};
  if (sid) headers['Set-Cookie'] = setCookie('np_sid', sid, 21600);
  if (data.action === 'logout') headers['Set-Cookie'] = setCookie('np_sid', '', 0);
  return reply(out, 200, headers);
}

// 社群登入 / 綁定（OAuth 授權碼流程）
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const redirectUri = url.origin + '/api/np';
  const back = (msg, cookies = []) => {
    const headers = new Headers({ Location: '/dermatoglyphic?msg=' + msg, 'Cache-Control': 'no-store' });
    cookies.concat(setCookie('np_oauth', '', 0)).forEach(c => headers.append('Set-Cookie', c));
    return new Response(null, { status: 302, headers });
  };

  const start = url.searchParams.get('provider');
  if (start) {
    const p = Object.hasOwn(PROVIDERS, start) && PROVIDERS[start];
    if (!p || !env[p.id] || !env[p.secret]) return back('unset');
    const state = crypto.randomUUID();
    const mode = url.searchParams.get('mode') === 'bind' ? 'bind' : 'login';
    const query = new URLSearchParams({ client_id: env[p.id].trim(), redirect_uri: redirectUri, response_type: 'code', scope: p.scope, state });
    if (start === 'google') query.set('prompt', 'select_account');
    return new Response(null, { status: 302, headers: {
      Location: p.auth + '?' + query, 'Set-Cookie': setCookie('np_oauth', `${state}.${start}.${mode}`, 600), 'Cache-Control': 'no-store' } });
  }

  const [state, name, mode] = cookie(request, 'np_oauth').split('.');
  const code = url.searchParams.get('code');
  if (!code || !state || state !== url.searchParams.get('state')) return back('oauth_fail');
  const p = PROVIDERS[name];
  try {
    const token = await (await fetch(p.token, { method: 'POST', body: new URLSearchParams({
      client_id: env[p.id].trim(), client_secret: env[p.secret].trim(), code, redirect_uri: redirectUri, grant_type: 'authorization_code' }) })).json();
    if (!token.access_token) console.log('[np oauth] 換取權杖失敗：' + (token.error?.message || token.error_description || token.error));
    const info = await (await fetch(p.info, { headers: { Authorization: 'Bearer ' + token.access_token } })).json();
    const subject = info.sub || info.id;
    if (!subject) return back('oauth_fail');
    const out = await gas(env, request, { action: 'social', provider: name, subject: `${name}:${subject}`, name: info.name, bind: mode === 'bind' });
    if (!out.ok) console.log('[np oauth] GAS：' + out.msg);
    if (!out.ok) return back(out.code === 'taken' ? 'taken' : 'oauth_fail');
    return back(mode === 'bind' ? 'bound' : 'welcome', out.sid ? [setCookie('np_sid', out.sid, 21600)] : []);
  } catch (e) {
    console.log('[np oauth] ' + e.message);
    return back('oauth_fail');
  }
}
