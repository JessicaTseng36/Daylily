// Cloudflare Pages Function：GAS_URL 與 GAS_SECRET 只存在伺服器端環境變數
const TOPICS = ['職缺與面談邀約', '資料庫 / APP / 系統開發合作', 'AI 與 Python 技術交流', '預約皮紋檢測', '其他合作諮詢'];
const reply = (ok, error, status = 200) => Response.json({ success: ok, error }, { status });

export async function onRequestPost({ request, env }) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply(false, '來源不允許', 403);
  const raw = await request.text();
  if (raw.length > 5000) return reply(false, '內容過長', 413);
  let d;
  try { d = JSON.parse(raw); } catch { return reply(false, '格式錯誤', 400); }
  const s = (v) => (typeof v === 'string' ? v.trim() : '');
  const name = s(d?.name), contact = s(d?.contact), topic = s(d?.topic), message = s(d?.message);
  if (s(d?.website) || !(d?.elapsed >= 3000)) return reply(false, '請稍候再送出', 400);
  if (name.length < 2 || name.length > 50) return reply(false, '姓名請填 2 至 50 字', 400);
  const okContact = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) || /^\+?[\d\- ]{8,18}$/.test(contact) || /^@?[A-Za-z0-9._-]{4,30}$/.test(contact);
  if (contact.length > 100 || !okContact) return reply(false, '請填寫有效的 Email、電話或 LINE ID', 400);
  if (!TOPICS.includes(topic)) return reply(false, '主題不正確', 400);
  if (message.length < 10 || message.length > 1000) return reply(false, '留言請填 10 至 1000 字', 400);
  if ((message.match(/https?:\/\/|www\./gi) || []).length > 1) return reply(false, '留言最多附 1 個網址', 400);
  if (!env.GAS_URL || !env.GAS_SECRET) return reply(false, '表單尚未設定完成', 500);
  try {
    const r = await fetch(env.GAS_URL, { method: 'POST', body: JSON.stringify({ secret: env.GAS_SECRET, name, contact, topic, message }) });
    const out = await r.json();
    return out.success ? reply(true) : reply(false, '暫時無法送出，請稍後再試', 502);
  } catch { return reply(false, '暫時無法送出，請稍後再試', 502); }
}
