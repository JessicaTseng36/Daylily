import * as contact from '../functions/api/contact.js';
import * as np from '../functions/api/np.js';

// /api/np（皮紋登入與紀錄）、/api/contact（聯繫表單），其餘交給靜態檔案
const reply = (obj, status = 200) => Response.json(obj, { status, headers: { 'Cache-Control': 'no-store' } });
const routes = { '/api/np': np, '/api/contact': contact };

export default {
  async fetch(request, env, ctx) {
    const mod = routes[new URL(request.url).pathname];
    if (!mod) return env.ASSETS.fetch(request);
    const name = 'onRequest' + request.method[0] + request.method.slice(1).toLowerCase();
    const handler = mod[name] || mod.onRequest;
    if (!handler) return reply({ ok: false, msg: '不支援的方法' }, 405);
    return handler({ request, env, params: {}, data: {}, waitUntil: p => ctx.waitUntil(p) });
  }
};
