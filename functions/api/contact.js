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
  const name = s(d?.name), email = s(d?.email), phone = s(d?.phone), lineId = s(d?.lineId), topic = s(d?.topic), message = s(d?.message);
  if (s(d?.website) || !(d?.elapsed >= 3000)) return reply(false, '請稍候再送出', 400);
  if (name.length < 2 || name.length > 50) return reply(false, '姓名請填 2 至 50 字', 400);
  if (!email && !phone && !lineId) return reply(false, 'Email、手機、LINE ID 請至少填一項', 400);
  if (email && (email.length > 50 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return reply(false, 'Email 格式不正確', 400);
  if (phone && (phone.length > 16 || !/^(09\d{8}|\+\d{8,14})$/.test(phone.replace(/[\s-]/g, '')))) return reply(false, '手機格式不正確', 400);
  if (lineId && !/^@?[A-Za-z0-9._-]{4,20}$/.test(lineId)) return reply(false, 'LINE ID 格式不正確', 400);
  // contact 維持給現有的 Apps Script 使用；email、phone、lineId 供日後分欄
  const contact = [email, phone, lineId].filter(Boolean).join(' / ');
  if (!TOPICS.includes(topic)) return reply(false, '主題不正確', 400);
  if (message.length < 10 || message.length > 1000) return reply(false, '留言請填 10 至 1000 字', 400);
  if ((message.match(/https?:\/\/|www\./gi) || []).length > 1) return reply(false, '留言最多附 1 個網址', 400);
  const url = String(env.GAS_URL || '').trim();
  const secret = String(env.GAS_SECRET || '').trim();
  const fail = (log, msg) => { console.log('[contact] ' + log); return reply(false, msg || '暫時無法送出，請稍後再試', 502); };
  if (!url || !secret) return fail('缺少 GAS_URL 或 GAS_SECRET（本機請檢查 .dev.vars）', '表單尚未設定完成');
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) return fail('GAS_URL 格式錯誤，需為 https://script.google.com/.../exec');
  let status, text;
  try {
    const r = await fetch(url, { method: 'POST', body: JSON.stringify({ secret, name, contact, email, phone, lineId, topic, message }) });
    status = r.status; text = await r.text();
  } catch (err) { return fail('連不到 Apps Script：' + err.message); }
  let out;
  try { out = JSON.parse(text); }
  catch { return fail('Apps Script 回傳網頁而非 JSON（狀態 ' + status + '）：請確認存取權為「所有人」並已部署新版本'); }
  if (out.success === true) return reply(true);
  if (out.reason === 'secret') return fail('密鑰不一致：GAS_SECRET 與指令碼屬性 SECRET 不同');
  if (out.reason === 'limit') return fail('超過送出頻率限制', '送出太頻繁，請稍後再試');
  if (out.reason) return fail('Apps Script 寫入失敗：' + out.reason);
  return fail('回應格式不符，GAS_URL 可能仍是舊版部署');
}
