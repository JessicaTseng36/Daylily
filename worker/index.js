import * as contact from '../functions/api/contact.js';

// /api/np 代理到 GAS，/api/contact 沿用原本的 Pages Function，其餘交給靜態檔案。GAS 網址放在 Secret：GAS_URL
const reply = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});

async function proxy(request, env) {
  if (request.method !== 'POST') return reply({ ok: false, msg: '不支援的方法' }, 405);
  if (request.headers.get('Origin') !== new URL(request.url).origin) {
    return reply({ ok: false, msg: '拒絕存取' }, 403);
  }
  const body = await request.text();
  if (body.length > 60000) return reply({ ok: false, msg: '資料過大' }, 413);
  if (!env.GAS_URL) return reply({ ok: false, msg: '伺服器尚未設定' }, 500);
  try {
    const res = await fetch(env.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body,
      redirect: 'follow'
    });
    return reply(await res.json());
  } catch (e) {
    return reply({ ok: false, msg: '後端暫時無法連線' }, 502);
  }
}

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    if (path === '/api/np') return proxy(request, env);
    if (path === '/api/contact') {
      const handler = (request.method === 'POST' && contact.onRequestPost) || contact.onRequest;
      if (!handler) return reply({ ok: false, msg: '不支援的方法' }, 405);
      return handler({ request, env, params: {}, data: {}, waitUntil: p => ctx.waitUntil(p) });
    }
    return env.ASSETS.fetch(request);
  }
};
