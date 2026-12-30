// 찰떡도구 이미지 URL 서버 (Cloudflare Worker). tteokdogu.com이 아닌 별도 주소에서 돌린다.
// 바인딩: IMG(KV, 파일), DB(D1, schema.sql), ADMIN_TOKEN(secret), ORIGINS(쉼표로 구분한 도구 페이지 주소),
//         선택: MAIL(send_email), MAIL_FROM, MAIL_TO
// 원칙: 코드를 받은 셀러만 올린다. 형식은 파일 내용으로 확인한다. 저장 총량을 넘으면 요금 대신 멈춘다.
const MAX_FILE = 3e6, TOTAL_MAX = 900e6, SITE_DAY = 800, REPORT_DAY = 200, AUTO_HIDE_DAY = 20, AUTO_HIDE_SELLER = 3, MAX_IMAGES = 1000;
const TYPE = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
const KINDS = { sexual: '불법촬영물, 성착취물', copyright: '저작권, 초상권 침해', fraud: '사기, 피싱', privacy: '개인정보 노출', other: '그 밖의 문제' };
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async d => hex(await crypto.subtle.digest('SHA-256', typeof d === 'string' ? enc.encode(d) : d));
/* Cloudflare 무료 한도와 같은 때(한국 시간 오전 9시)에 하루가 바뀐다 */
const day = () => new Date().toISOString().slice(0, 10);
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x & 31]).join('');

class Bad extends Error { constructor(status, msg) { super(msg); this.status = status; } }

export function sniff(b) {
  const s = (i, t) => [...t].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b[0] === 0x89 && s(1, 'PNG\r\n\x1a\n')) return 'png';
  if (s(0, 'RIFF') && s(8, 'WEBP')) return 'webp';
  if (s(0, 'GIF87a') || s(0, 'GIF89a')) return 'gif';
  return null;
}
const join = ps => { const o = new Uint8Array(ps.reduce((a, p) => a + p.length, 0)); let i = 0; for (const p of ps) { o.set(p, i); i += p.length; } return o; };

/* 촬영 위치 같은 사진 속 숨은 정보를 지운다. 구조가 깨진 파일은 null */
export function strip(b, ext) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = [];
  if (ext === 'jpg') {
    out.push(b.subarray(0, 2)); let i = 2, scan = false;
    while (i + 2 <= b.length) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m === 0xd9) { out.push(b.subarray(i, i + 2)); return join(out); } /* 끝 표시 뒤에 붙은 자료는 버린다 */
      if (i + 4 > b.length) break;
      const n = v.getUint16(i + 2) + 2;
      if (n < 4 || i + n > b.length) return null;
      let e = i + n;
      if (m === 0xda) { scan = true; for (;;) { e = b.indexOf(0xff, e); if (e < 0 || e + 1 >= b.length) { e = b.length; break; } const k = b[e + 1]; if (k === 0xff) { e++; continue; } if (k === 0 || (k >= 0xd0 && k <= 0xd7)) { e += 2; continue; } break; } }
      if (m !== 0xe1 && m !== 0xed && m !== 0xfe) out.push(b.subarray(i, e));
      i = e;
    }
    return scan ? join(out) : null;
  }
  if (ext === 'png') {
    out.push(b.subarray(0, 8)); let i = 8;
    while (i + 12 <= b.length) {
      const n = v.getUint32(i), t = String.fromCharCode(...b.subarray(i + 4, i + 8));
      if (i + 12 + n > b.length) return null;
      if (!['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME'].includes(t)) out.push(b.subarray(i, i + 12 + n));
      if (t === 'IEND') return join(out);
      i += 12 + n;
    }
    return null;
  }
  if (ext === 'webp') {
    let i = 12, img = false;
    while (i + 8 <= b.length) {
      const t = String.fromCharCode(...b.subarray(i, i + 4)), n = v.getUint32(i + 4, true), end = i + 8 + n + (n & 1);
      if (i + 8 + n > b.length) return null;
      if (t === 'VP8X') { const c = b.slice(i, Math.min(end, b.length)); c[8] &= ~0x0c; out.push(c); }
      else if (t !== 'EXIF' && t !== 'XMP ') { if (/^(VP8 |VP8L|ANMF)$/.test(t)) img = true; out.push(b.subarray(i, Math.min(end, b.length))); }
      i = end;
    }
    if (!img) return null;
    const body = join(out), h = b.slice(0, 12); new DataView(h.buffer).setUint32(4, body.length + 4, true);
    return join([h, body]);
  }
  /* GIF: 설명글과 앱 정보(반복 재생만 빼고)를 지운다 */
  if (b.length < 20) return null;
  let i = 13 + (b[10] & 0x80 ? 3 << ((b[10] & 7) + 1) : 0), img = false;
  out.push(b.subarray(0, i));
  const blocks = j => { while (j < b.length && b[j]) j += b[j] + 1; return j + 1; };
  while (i < b.length) {
    if (b[i] === 0x3b) { out.push(b.subarray(i, i + 1)); return img ? join(out) : null; }
    let e;
    if (b[i] === 0x2c) { img = true; e = blocks(i + 11 + (b[i + 9] & 0x80 ? 3 << ((b[i + 9] & 7) + 1) : 0)); }
    else if (b[i] === 0x21) e = blocks(i + 2);
    else return null;
    if (e > b.length) return null;
    const app = String.fromCharCode(...b.subarray(i + 3, i + 14));
    if (b[i] === 0x2c || b[i + 1] === 0xf9 || b[i + 1] === 0x01 || (b[i + 1] === 0xff && /^(NETSCAPE2\.0|ANIMEXTS1\.0)$/.test(app))) out.push(b.subarray(i, e));
    i = e;
  }
  return null;
}

const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
const imgId = s => { const m = /(?:^|\/i\/)([a-z2-9]{16})(?:\.[a-z]+)?(?:[?#].*)?$/.exec(String(s || '').trim()); return m && m[1]; };

async function seller(req, env) {
  const c = (req.headers.get('x-code') || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (c.length !== 16) throw new Bad(401, '셀러 코드를 확인해 주세요');
  const r = await env.DB.prepare('SELECT * FROM codes WHERE id=? AND active=1').bind(await sha(c)).first();
  if (!r) throw new Bad(401, '쓸 수 없는 셀러 코드예요');
  return r;
}
async function readBody(req, max) {
  if (+(req.headers.get('content-length') || 0) > max) throw new Bad(413, '한 장에 3MB까지 올릴 수 있어요');
  const parts = []; let n = 0;
  for await (const p of req.body || []) { n += p.length; if (n > max) throw new Bad(413, '한 장에 3MB까지 올릴 수 있어요'); parts.push(p); }
  return join(parts);
}
async function readJson(req) {
  try { const o = JSON.parse(new TextDecoder().decode(await readBody(req, 5000))); if (o && typeof o === 'object') return o; } catch (e) { if (e instanceof Bad) throw new Bad(413, '내용이 너무 길어요'); }
  throw new Bad(400, '잘못된 요청이에요');
}
/* 하루 횟수 세기: 한도 안이면 1을 더하고 true (동시에 와도 넘지 않게 SQL 한 줄로) */
const hit = async (env, who, max) => !!(await env.DB.prepare('INSERT INTO usage_day(code,day,n) VALUES(?1,?2,1) ON CONFLICT(code,day) DO UPDATE SET n=n+1 WHERE n<?3 RETURNING n').bind(who, day(), max).first());

async function upload(req, env, origin) {
  const c = await seller(req, env);
  const raw = await readBody(req, MAX_FILE);
  const ext = sniff(raw); if (!ext) throw new Bad(415, 'JPG, PNG, WEBP, GIF 이미지만 올릴 수 있어요');
  const b = strip(raw, ext); if (!b) throw new Bad(415, '이미지 파일이 깨져 있어요. 다시 저장해서 올려 주세요');
  const h = await sha(b);
  if (await env.DB.prepare("SELECT 1 FROM blocked WHERE sha=?1 UNION ALL SELECT 1 FROM images WHERE sha=?1 AND state='hidden'").bind(h).first()) throw new Bad(403, '신고로 내려간 이미지라 다시 올릴 수 없어요');
  if (!await hit(env, c.id, c.day_limit)) throw new Bad(429, `하루에 ${c.day_limit}장까지 올릴 수 있어요. 오전 9시가 지나면 다시 올릴 수 있어요`);
  if (!await hit(env, '*', SITE_DAY)) throw new Bad(503, '오늘 전체 업로드가 꽉 찼어요. 오전 9시가 지나면 다시 올릴 수 있어요');
  const text = k => { try { return decodeURIComponent(req.headers.get(k) || '').replace(/[\u0000-\u001f<>"]/g, '').trim().slice(0, 80); } catch { return ''; } };
  const name = text('x-name') || '이미지', grp = text('x-group') || '이름 없는 묶음';
  const id = rnd(16);
  const ok = await env.DB.prepare(`INSERT INTO images(id,ext,code,name,bytes,sha,created,grp) SELECT ?1,?2,?3,?4,?5,?6,?7,?10
    WHERE (SELECT COALESCE(SUM(bytes),0) FROM images WHERE code=?3)+?5<=?8 AND (SELECT COALESCE(SUM(bytes),0) FROM images)+?5<=?9 AND (SELECT COUNT(*) FROM images WHERE code=?3)<?11`)
    .bind(id, ext, c.id, name, b.length, h, Date.now(), c.limit_bytes, TOTAL_MAX, grp, MAX_IMAGES).run();
  if (!ok.meta.changes) throw new Bad(507, '저장 공간이 꽉 찼어요. 안 쓰는 이미지를 지우고 다시 올려 주세요');
  try { await env.IMG.put('i:' + id, b, { metadata: { ext } }); }
  catch { await env.DB.prepare('DELETE FROM images WHERE id=?').bind(id).run(); throw new Bad(503, '지금은 저장할 수 없어요. 잠시 뒤 다시 올려 주세요'); }
  return json({ id, url: `${origin}/i/${id}.${ext}`, name, group: grp, bytes: b.length });
}
async function list(req, env, origin) {
  const c = await seller(req, env);
  const { results } = await env.DB.prepare('SELECT id,ext,name,grp,bytes,state,created FROM images WHERE code=? ORDER BY created DESC, rowid DESC').bind(c.id).all();
  const used = await env.DB.prepare('SELECT COALESCE(SUM(bytes),0) b, COUNT(*) n FROM images WHERE code=?').bind(c.id).first();
  return json({ used: used.b, count: used.n, limit: c.limit_bytes, dayLimit: c.day_limit, max: MAX_IMAGES, images: results.map(r => ({ id: r.id, url: `${origin}/i/${r.id}.${r.ext}`, name: r.name, group: r.grp, bytes: r.bytes, state: r.state, created: r.created })) });
}
async function remove(req, env) {
  const c = await seller(req, env), id = imgId((await readJson(req)).id);
  /* 신고로 숨긴 이미지는 확인이 끝날 때까지 남겨 둔다 */
  const r = id && await env.DB.prepare("SELECT id FROM images WHERE id=? AND code=? AND state='on'").bind(id, c.id).first();
  if (!r) throw new Bad(404, '지울 수 있는 이미지가 아니에요');
  /* 코드가 새도 한꺼번에 다 지워지지 않게 하루 지우는 장수도 센다 */
  if (!await hit(env, 'del:' + c.id, c.day_limit)) throw new Bad(429, `하루에 ${c.day_limit}장까지 지울 수 있어요. 오전 9시가 지나면 다시 지울 수 있어요`);
  await env.IMG.delete('i:' + id); /* 파일이 먼저. 여기서 실패하면 목록에 남아 다시 지울 수 있다 */
  await env.DB.prepare("DELETE FROM images WHERE id=? AND code=? AND state='on'").bind(id, c.id).run();
  return json({ ok: true });
}
async function hide(env, id) {
  const { value, metadata } = await env.IMG.getWithMetadata('i:' + id, 'arrayBuffer');
  if (value) { await env.IMG.put('h:' + id, value, { metadata }); await env.IMG.delete('i:' + id); }
  await env.DB.prepare("UPDATE images SET state='hidden' WHERE id=?").bind(id).run();
}
async function restore(env, id) {
  const { value, metadata } = await env.IMG.getWithMetadata('h:' + id, 'arrayBuffer');
  if (value) { await env.IMG.put('i:' + id, value, { metadata }); await env.IMG.delete('h:' + id); }
  await env.DB.prepare("UPDATE images SET state='on', reviewed=1 WHERE id=?").bind(id).run();
}
async function purge(env, id, why) {
  if (why) await env.DB.prepare('INSERT OR IGNORE INTO blocked(sha,why,created) SELECT sha,?,? FROM images WHERE id=?').bind(why, Date.now(), id).run();
  await env.IMG.delete('i:' + id); await env.IMG.delete('h:' + id);
  await env.DB.prepare('DELETE FROM images WHERE id=?').bind(id).run();
}
async function mail(env, subject, text) {
  if (!env.MAIL || !env.MAIL_TO || !env.MAIL_FROM) return;
  try {
    const { EmailMessage } = await import('cloudflare:email');
    const b64 = s => btoa(String.fromCharCode(...enc.encode(s)));
    const raw = `From: <${env.MAIL_FROM}>\r\nTo: <${env.MAIL_TO}>\r\nMessage-ID: <${rnd(16)}@${env.MAIL_FROM.split('@')[1]}>\r\nDate: ${new Date().toUTCString()}\r\nSubject: =?UTF-8?B?${b64(subject)}?=\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64(text).replace(/.{76}/g, '$&\r\n')}\r\n`;
    await env.MAIL.send(new EmailMessage(env.MAIL_FROM, env.MAIL_TO, raw));
  } catch (e) { console.error('mail', e.message); }
}
async function report(req, env, ctx) {
  const o = await readJson(req), id = imgId(o.url), kind = Object.hasOwn(KINDS, o.kind) ? o.kind : 'other';
  const im = id && await env.DB.prepare('SELECT state,code,reviewed FROM images WHERE id=?').bind(id).first();
  if (!im) throw new Bad(404, '이 주소의 이미지를 찾지 못했어요. 주소를 다시 확인해 주세요');
  /* 다른 신고가 몰려도 불법촬영물 신고는 막히지 않게 따로 센다 */
  if (!await hit(env, kind === 'sexual' ? 'report:s' : 'report', REPORT_DAY)) throw new Bad(429, '오늘 신고가 많이 몰렸어요. contact@tteokdogu.com 으로 메일을 보내 주세요');
  /* 불법촬영물 신고는 사람이 확인하기 전에 먼저 숨긴다 */
  const memo = String(o.memo || '').slice(0, 1000), contact = String(o.contact || '').slice(0, 120);
  /* 기록이 먼저. 숨기기가 실패해도 신고와 메일은 남는다 */
  const rep = await env.DB.prepare('INSERT INTO reports(image,kind,memo,contact,created) VALUES(?,?,?,?,?) RETURNING id').bind(id, kind, memo, contact, Date.now()).first();
  let auto = im.state === 'hidden';
  /* 확인해서 되살린 이미지는 다시 자동으로 숨기지 않는다. 경쟁사가 신고로 한 셀러를 통째로 내리지 못하게 셀러마다 하루 3장까지만 */
  if (kind === 'sexual' && im.state === 'on' && !im.reviewed && await hit(env, 'hide:' + im.code, AUTO_HIDE_SELLER) && await hit(env, 'autohide', AUTO_HIDE_DAY)) {
    try { await hide(env, id); auto = true; await env.DB.prepare('UPDATE reports SET auto=1 WHERE id=?').bind(rep.id).run(); } catch (e) { console.error('hide', e); }
  }
  ctx.waitUntil(mail(env, `[이미지 URL 신고] ${KINDS[kind]}`, `이미지 ${id}\n종류 ${KINDS[kind]}\n${auto ? '먼저 숨겨 두었음' : '확인 필요'}\n연락처 ${contact || '없음'}\n\n${memo}`));
  return json({ ok: true, hidden: auto });
}
async function admin(req, env, path) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 24 || await sha(t) !== await sha(env.ADMIN_TOKEN)) throw new Bad(401, '권한이 없어요');
  if (req.method === 'GET' && path === '/admin/reports') return json((await env.DB.prepare("SELECT r.*, i.ext, i.name, i.state image_state, c.label FROM reports r LEFT JOIN images i ON i.id=r.image LEFT JOIN codes c ON c.id=i.code WHERE r.state='open' ORDER BY r.created LIMIT 200").all()).results);
  if (req.method === 'GET' && path === '/admin/codes') return json((await env.DB.prepare('SELECT c.id,c.label,c.active,c.limit_bytes,c.day_limit,COUNT(i.id) n,COALESCE(SUM(i.bytes),0) used FROM codes c LEFT JOIN images i ON i.code=c.id GROUP BY c.id').all()).results);
  if (req.method !== 'POST') throw new Bad(404, '없는 주소예요');
  const o = await readJson(req), id = imgId(o.id);
  if (path === '/admin/code') {
    const code = rnd(16);
    await env.DB.prepare('INSERT INTO codes(id,label,limit_bytes,day_limit,created) VALUES(?,?,?,?,?)').bind(await sha(code), String(o.label || '이름 없음').slice(0, 60), Math.min(+o.mb || 90, 900) * 1e6, Math.min(+o.day || 100, SITE_DAY), Date.now()).run();
    return json({ code: code.match(/.{4}/g).join('-') });
  }
  if (path === '/admin/code-off') return json({ changed: (await env.DB.prepare('UPDATE codes SET active=0 WHERE id=?').bind(String(o.code)).run()).meta.changes });
  /* 코드가 샜을 때: 이미지는 그대로 두고 코드만 새로 준다 */
  if (path === '/admin/code-rotate') {
    const code = rnd(16), n = await sha(code), old = String(o.code);
    const [r] = await env.DB.batch([env.DB.prepare('UPDATE codes SET id=?, active=1 WHERE id=?').bind(n, old), env.DB.prepare('UPDATE images SET code=? WHERE code=?').bind(n, old)]);
    if (!r.meta.changes) throw new Bad(404, '없는 코드예요');
    return json({ code: code.match(/.{4}/g).join('-') });
  }
  /* 셀러가 그만 쓸 때: 15장씩 지운다. left가 0이 될 때까지 부른다 */
  if (path === '/admin/code-purge') {
    const { results } = await env.DB.prepare('SELECT id FROM images WHERE code=? LIMIT 15').bind(String(o.code)).all();
    for (const r of results) await purge(env, r.id);
    const left = (await env.DB.prepare('SELECT COUNT(*) n FROM images WHERE code=?').bind(String(o.code)).first()).n;
    if (!left) await env.DB.prepare('DELETE FROM codes WHERE id=?').bind(String(o.code)).run();
    return json({ left });
  }
  if (path === '/admin/remove' || path === '/admin/restore') {
    if (!id) throw new Bad(400, '이미지 번호가 필요해요');
    if (path === '/admin/remove') await purge(env, id, String(o.why || '신고').slice(0, 100)); else await restore(env, id);
    await env.DB.prepare("UPDATE reports SET state=? WHERE image=? AND state='open'").bind(path === '/admin/remove' ? 'removed' : 'kept', id).run();
    return json({ ok: true });
  }
  throw new Bad(404, '없는 주소예요');
}
async function serve(env, path, head) {
  const m = /^\/i\/([a-z2-9]{16})\.(jpg|png|webp|gif)$/.exec(path);
  const r = m && await env.IMG.getWithMetadata('i:' + m[1], head ? 'stream' : 'arrayBuffer');
  if (!r || !r.value || r.metadata?.ext !== m[2]) return new Response('이미지가 없어요', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  if (head) await r.value.cancel();
  /* 내린 이미지가 오래 남지 않게 브라우저 보관은 하루만 */
  return new Response(head ? null : r.value, { headers: { 'content-type': TYPE[m[2]], 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'cross-origin', 'access-control-allow-origin': '*', 'x-robots-tag': 'noindex, noimageindex' } });
}
const PAGE = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>이미지 신고</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:560px;margin:48px auto;padding:0 20px;color:#16171a;word-break:keep-all}label{display:grid;gap:6px;margin:0 0 16px;font-weight:600}input,select,textarea,button{font:inherit;padding:10px 12px;border:1px solid #9aa0a8;border-radius:8px;width:100%;box-sizing:border-box}button{background:#c4401a;color:#fff;border:0;font-weight:600;min-height:46px}#m{font-weight:600}</style></head><body><h1>이미지 신고</h1><p>이 주소는 찰떡도구 셀러가 올린 상품 이미지를 보여 주는 곳이에요. 문제가 있는 이미지는 여기서 알려 주세요. 불법촬영물 신고는 먼저 숨기고 확인해요.</p><form id="f"><label>이미지 주소<input name="url" required maxlength="300"></label><label>종류<select name="kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>내용<textarea name="memo" rows="4" maxlength="1000"></textarea></label><label>답을 받을 이메일 (안 적어도 돼요)<input name="contact" type="email" maxlength="120"></label><button>신고하기</button></form><p id="m" role="status"></p><p>메일로도 받아요: contact@tteokdogu.com</p><script>f.onsubmit=async e=>{e.preventDefault();m.textContent='보내는 중';try{const r=await fetch('/api/report',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(f)))}),o=await r.json();m.textContent=r.ok?(o.hidden?'신고를 받았고, 이미지는 먼저 숨겼어요. 확인하고 처리할게요.':'신고를 받았어요. 확인하고 처리할게요.'):o.error;if(r.ok)f.reset()}catch{m.textContent='보내지 못했어요. 메일로 알려 주세요.'}}</script></body></html>`;

/* 하루 한 번(cron): 오래된 기록을 지우고, 처리 안 된 신고가 있으면 모아서 알린다 */
async function daily(env) {
  await env.DB.prepare("DELETE FROM reports WHERE state<>'open' AND created<?").bind(Date.now() - 365 * 864e5).run();
  await env.DB.prepare('DELETE FROM usage_day WHERE day<?').bind(new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)).run();
  const n = (await env.DB.prepare("SELECT COUNT(*) n FROM reports WHERE state='open'").first()).n;
  if (n) await mail(env, `[이미지 URL] 처리 안 된 신고 ${n}건`, '관리 화면에서 확인해 주세요.');
}

export default {
  scheduled: (e, env) => daily(env),
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname, o = req.headers.get('origin');
    if (p.startsWith('/i/') && (req.method === 'GET' || req.method === 'HEAD')) return serve(env, p, req.method === 'HEAD');
    if (p === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n');
    if (p === '/' && req.method === 'GET') return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'" } });
    const allow = (env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const cors = o && allow.includes(o) ? { 'access-control-allow-origin': o, vary: 'origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'GET,POST', 'access-control-allow-headers': 'x-code,x-name,x-group,content-type', 'access-control-max-age': '86400' } });
    let r;
    try {
      if (p === '/api/upload' && req.method === 'POST') r = await upload(req, env, u.origin);
      else if (p === '/api/list' && req.method === 'GET') r = await list(req, env, u.origin);
      else if (p === '/api/delete' && req.method === 'POST') r = await remove(req, env);
      else if (p === '/api/report' && req.method === 'POST') r = await report(req, env, ctx);
      else if (p.startsWith('/admin/')) return await admin(req, env, p);
      else throw new Bad(404, '없는 주소예요');
    } catch (e) {
      if (!(e instanceof Bad)) console.error(e);
      r = json({ error: e instanceof Bad ? e.message : '잠시 문제가 생겼어요. 다시 해 주세요' }, e.status || 500);
    }
    for (const [k, v] of Object.entries(cors)) r.headers.set(k, v);
    return r;
  }
};
