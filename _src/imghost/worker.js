// 찰떡도구 이미지 URL 서버 (Cloudflare Worker). tteokdogu.com이 아닌 별도 주소에서 돌린다.
// 바인딩: PUB(R2, 공개 도메인으로 바로 보이는 이미지), HOLD(R2, 비공개: 휴지통과 신고로 숨긴 이미지), DB(D1, schema.sql),
//         ADMIN_TOKEN(secret), ORIGINS(쉼표로 구분한 도구 페이지 주소), IMG_BASE(PUB의 공개 주소. 비우면 이 Worker가 직접 보여 준다: 시험용),
//         ZONE_ID와 PURGE_TOKEN(secret, 캐시 비우기 권한만), 선택: MAIL(send_email), MAIL_FROM, MAIL_TO
// 원칙: 코드를 받은 셀러만 올린다. 형식은 파일 내용으로 확인한다. 저장 총량(9GB)을 넘으면 요금 대신 업로드를 멈춘다.
//       이미지 주소는 폴더나 이름과 상관없는 무작위 값이라, 옮기고 이름을 바꿔도 상품 페이지가 깨지지 않는다.
const MAX_FILE = 10e6, REPORT_DAY = 200, AUTO_HIDE_DAY = 20, AUTO_HIDE_SELLER = 3, MAX_IMAGES = 20000, MAX_FOLDERS = 5000, DEPTH = 10, TRASH_DAYS = 60, PAGE_ROWS = 1000, BATCH = 10;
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
const clean = (s, n = 80) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>"]/g, '').trim().slice(0, n);
const ids = a => [...new Set((Array.isArray(a) ? a : []).map(String).filter(x => /^[a-z2-9]{16}$/.test(x)))];
const keyOf = r => `i/${r.id}.${r.ext}`;
const urlOf = (env, origin, r) => `${(env.IMG_BASE || origin).replace(/\/$/, '')}/${keyOf(r)}`;

async function seller(req, env) {
  const c = (req.headers.get('x-code') || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (c.length !== 16) throw new Bad(401, '셀러 코드를 확인해 주세요');
  const r = await env.DB.prepare('SELECT * FROM codes WHERE id=? AND active=1').bind(await sha(c)).first();
  if (!r) throw new Bad(401, '쓸 수 없는 셀러 코드예요');
  return r;
}
async function readBody(req, max, msg) {
  if (+(req.headers.get('content-length') || 0) > max) throw new Bad(413, msg);
  const parts = []; let n = 0;
  for await (const p of req.body || []) { n += p.length; if (n > max) throw new Bad(413, msg); parts.push(p); }
  return join(parts);
}
async function readJson(req) {
  const b = await readBody(req, 60000, '한 번에 보낸 내용이 너무 많아요');
  try { const o = JSON.parse(new TextDecoder().decode(b)); if (o && typeof o === 'object') return o; } catch {}
  throw new Bad(400, '잘못된 요청이에요');
}
/* 하루 횟수 세기: 한도 안이면 1을 더하고 true (동시에 와도 넘지 않게 SQL 한 줄로) */
const hit = async (env, who, max) => !!(await env.DB.prepare('INSERT INTO usage_day(code,day,n) VALUES(?1,?2,1) ON CONFLICT(code,day) DO UPDATE SET n=n+1 WHERE n<?3 RETURNING n').bind(who, day(), max).first());
/* 저장 공간 잡기: 셀러 몫과 전체 몫이 모두 남을 때만 true. 전체가 꽉 차면 셀러 몫을 되돌린다 */
const add = (env, who, b, n) => env.DB.prepare('UPDATE codes SET used=MAX(0,used+?2), n=MAX(0,n+?3) WHERE id=?1').bind(who, b, n);
async function take(env, code, b, n) {
  const one = async (who, max) => (await env.DB.prepare('UPDATE codes SET used=used+?2, n=n+?3 WHERE id=?1 AND (?2<=0 OR used+?2<=limit_bytes) AND n+?3<=?4').bind(who, b, n, max).run()).meta.changes;
  if (!await one(code, MAX_IMAGES)) return '내 저장 공간이 꽉 찼어요. 휴지통을 비우거나 안 쓰는 이미지를 지워 주세요';
  if (await one('*', 1e9)) return '';
  await add(env, code, -b, -n).run();
  return '서비스 전체 저장 공간이 꽉 찼어요. contact@tteokdogu.com 으로 알려 주세요';
}
const give = (env, code, b, n) => env.DB.batch([add(env, code, -b, -n), add(env, '*', -b, -n)]);

/* 공개 주소의 캐시를 비운다. 도구 페이지에서 받은 캐시(Origin 머리말)도 같이 비운다 */
async function uncache(env, rows) {
  if (!rows.length || !env.IMG_BASE) return true;
  const files = rows.flatMap(r => { const url = urlOf(env, '', r); return [url, ...(env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean).map(o => ({ url, headers: { Origin: o } }))]; });
  try {
    if (!env.ZONE_ID || !env.PURGE_TOKEN) throw new Error('ZONE_ID, PURGE_TOKEN 없음');
    for (let i = 0; i < files.length; i += 30) {
      const r = await fetch(`https://api.cloudflare.com/client/v4/zones/${env.ZONE_ID}/purge_cache`, { method: 'POST', headers: { authorization: 'Bearer ' + env.PURGE_TOKEN, 'content-type': 'application/json' }, body: JSON.stringify({ files: files.slice(i, i + 30) }) });
      if (!r.ok) throw new Error('purge ' + r.status);
    }
    return true;
  } catch (e) { console.error('uncache', e.message); return false; }
}
/* 공개 저장소와 비공개 저장소 사이로 옮긴다. 중간에 끊겨도 다시 부르면 이어서 된다 */
async function relocate(from, to, r) {
  const k = keyOf(r), o = await from.get(k);
  if (o) { await to.put(k, o.body, { httpMetadata: o.httpMetadata }); await from.delete(k); }
  else if (!await to.head(k)) throw new Error('파일 없음 ' + k);
}
const COLS = 'id,ext,folder,name,bytes,w,h,state,kind,star,common,ord,created,changed';
const view = (env, origin, r) => ({ id: r.id, url: urlOf(env, origin, r), folder: r.folder, name: r.name, bytes: r.bytes, w: r.w, h: r.h, state: r.state, kind: r.kind, star: r.star, common: r.common, ord: r.ord, created: r.created, changed: r.changed });
const me = c => ({ used: c.used, count: c.n, limit: c.limit_bytes, dayLimit: c.day_limit });
const now = async (env, id) => me(await env.DB.prepare('SELECT * FROM codes WHERE id=?').bind(id).first());
const isFolder = (env, code, id) => id === '' ? true : env.DB.prepare('SELECT id FROM folders WHERE id=? AND code=? AND gone=0').bind(id, code).first();

async function upload(req, env, origin) {
  const c = await seller(req, env), H = k => { try { return decodeURIComponent(req.headers.get(k) || ''); } catch { return ''; } };
  const raw = await readBody(req, MAX_FILE, '한 장에 10MB까지 올릴 수 있어요');
  const ext = sniff(raw); if (!ext) throw new Bad(415, 'JPG, PNG, WEBP, GIF 이미지만 올릴 수 있어요');
  const b = strip(raw, ext); if (!b) throw new Bad(415, '이미지 파일이 깨져 있어요. 다시 저장해서 올려 주세요');
  const h = await sha(b), folder = H('x-folder'), rep = H('x-replace'), [w, hh] = H('x-size').split('x').map(n => Math.min(Math.max(parseInt(n) || 0, 0), 99999));
  if (await env.DB.prepare("SELECT 1 FROM blocked WHERE sha=?1 UNION ALL SELECT 1 FROM images WHERE sha=?1 AND state='hidden'").bind(h).first()) throw new Bad(403, '신고로 내려간 이미지라 다시 올릴 수 없어요');
  if (!rep && !await isFolder(env, c.id, folder)) throw new Bad(404, '폴더가 없어졌어요. 새로 고친 뒤 다시 올려 주세요');
  const old = rep && await env.DB.prepare(`SELECT ${COLS} FROM images WHERE id=? AND code=? AND state='on' AND NOT EXISTS(SELECT 1 FROM reports WHERE image=images.id AND state='open')`).bind(rep, c.id).first();
  if (rep && !old) throw new Bad(404, '바꿀 수 있는 이미지가 아니에요. 지웠거나 신고를 확인하는 중이에요');
  if (!await hit(env, c.id, c.day_limit)) throw new Bad(429, `하루에 ${c.day_limit}장까지 올릴 수 있어요. 오전 9시가 지나면 다시 올릴 수 있어요`);
  if (!await hit(env, '*', (await env.DB.prepare("SELECT day_limit d FROM codes WHERE id='*'").first()).d)) throw new Bad(503, '오늘 전체 업로드가 꽉 찼어요. 오전 9시가 지나면 다시 올릴 수 있어요');
  /* 브라우저 보관은 1시간만: 이미지를 바꾸거나 내렸을 때 오래 남지 않게. Cloudflare 쪽 캐시는 바로 비운다 */
  const meta = { httpMetadata: { contentType: TYPE[ext], cacheControl: 'public, max-age=3600, s-maxage=604800' } }, t = Date.now();
  if (old) {
    const d = b.length - old.bytes, full = await take(env, c.id, d, 0); if (full) throw new Bad(507, full);
    try { await env.PUB.put(keyOf(old), b, meta); } catch { await give(env, c.id, d, 0); throw new Bad(503, '지금은 저장할 수 없어요. 잠시 뒤 다시 올려 주세요'); }
    /* 바꾼 이미지는 새 이미지이므로 '확인함' 표시를 지운다. 그 사이 지워졌거나 숨겨졌으면 공개된 파일을 도로 내린다 */
    const r = await env.DB.prepare(`UPDATE images SET bytes=?2,w=?3,h=?4,sha=?5,changed=?6,reviewed=0 WHERE id=?1 AND state='on' RETURNING ${COLS}`).bind(old.id, b.length, w || 0, hh || 0, h, t).first();
    if (!r) { await env.PUB.delete(keyOf(old)); await give(env, c.id, d, 0); throw new Bad(409, '바꾸는 사이에 이미지가 지워졌어요'); }
    return json({ image: view(env, origin, r), fresh: await uncache(env, [r]), me: await now(env, c.id) });
  }
  const full = await take(env, c.id, b.length, 1); if (full) throw new Bad(507, full);
  const r = { id: rnd(16), ext, folder, name: clean(H('x-name')) || '이미지', bytes: b.length, w: w || 0, h: hh || 0, state: 'on', kind: H('x-kind') === 'thumb' ? 'thumb' : 'detail', star: 0, common: '', ord: Math.min(Math.max(parseInt(H('x-ord')) || t, 0), 4e15), created: t, changed: 0 };
  try {
    await env.PUB.put(keyOf(r), b, meta);
    await env.DB.prepare('INSERT INTO images(id,ext,code,folder,name,bytes,w,h,sha,kind,ord,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(r.id, ext, c.id, folder, r.name, r.bytes, r.w, r.h, h, r.kind, r.ord, t).run();
  } catch (e) { console.error('put', e.message); await give(env, c.id, b.length, 1); await env.PUB.delete(keyOf(r)).catch(() => {}); throw new Bad(503, '지금은 저장할 수 없어요. 잠시 뒤 다시 올려 주세요'); }
  return json({ image: view(env, origin, r), me: await now(env, c.id) });
}
async function list(req, env, origin, u) {
  const c = await seller(req, env), after = Math.max(0, parseInt(u.searchParams.get('after')) || 0);
  const { results } = await env.DB.prepare(`SELECT rowid rid,${COLS} FROM images WHERE code=? AND rowid>? ORDER BY rowid LIMIT ${PAGE_ROWS}`).bind(c.id, after).all();
  const folders = after ? undefined : (await env.DB.prepare('SELECT id,parent,name FROM folders WHERE code=? AND gone=0').bind(c.id).all()).results;
  return json({ me: me(c), folders, images: results.map(r => view(env, origin, r)), next: results.length === PAGE_ROWS ? results.at(-1).rid : 0 });
}
/* 폴더 만들기: paths는 이름 배열의 목록. 이미 있는 폴더는 그대로 쓰므로 여러 번 불러도 된다 */
async function folder(req, env) {
  const c = await seller(req, env), o = await readJson(req), parent = String(o.parent || ''), out = {};
  if (!await isFolder(env, c.id, parent)) throw new Bad(404, '폴더가 없어졌어요. 새로 고친 뒤 다시 해 주세요');
  const paths = (Array.isArray(o.paths) ? o.paths : []).slice(0, 40).map(p => (Array.isArray(p) ? p : []).map(s => clean(s, 60)).filter(Boolean)), base = await depth(env, parent), done = {};
  if ((await env.DB.prepare('SELECT COUNT(*) n FROM folders WHERE code=?').bind(c.id).first()).n > MAX_FOLDERS) throw new Bad(507, '폴더를 더 만들 수 없어요');
  const res = [];
  for (const p of paths) {
    if (base + p.length > DEPTH) throw new Bad(400, `폴더는 ${DEPTH}단계까지 만들 수 있어요`);
    let at = parent, k = '';
    for (const name of p) {
      k += '/' + name;
      if (!done[k]) { const r = await env.DB.prepare('INSERT INTO folders(id,code,parent,name,created) VALUES(?1,?2,?3,?4,?5) ON CONFLICT(code,parent,name) DO UPDATE SET gone=0 RETURNING id,parent,name').bind(rnd(16), c.id, at, name, Date.now()).first(); done[k] = r.id; out[r.id] = r; }
      at = done[k];
    }
    res.push(at);
  }
  return json({ ids: res, folders: Object.values(out) });
}
const UP = 'WITH RECURSIVE up(id,parent,d) AS (SELECT id,parent,1 FROM folders WHERE id=?1 UNION ALL SELECT f.id,f.parent,d+1 FROM folders f JOIN up ON f.id=up.parent WHERE d<20)';
const DOWN = 'WITH RECURSIVE dn(id,d) AS (SELECT id,1 FROM folders WHERE id=?1 UNION ALL SELECT f.id,d+1 FROM folders f JOIN dn ON f.parent=dn.id WHERE d<20)';
const depth = async (env, id) => id ? (await env.DB.prepare(UP + ' SELECT COUNT(*) n FROM up').bind(id).first()).n : 0;
/* 지운 폴더가 이름을 차지하고 있으면 비켜 둔다 */
const yieldName = (env, code, parent, name) => env.DB.prepare("UPDATE folders SET name=substr(name,1,60)||' '||substr(id,1,6) WHERE code=? AND parent=? AND name=? AND gone=1").bind(code, parent, name).run();

async function edit(req, env, origin) {
  const c = await seller(req, env), o = await readJson(req);
  if (o.folder) {
    const f = await env.DB.prepare('SELECT * FROM folders WHERE id=? AND code=? AND gone=0').bind(String(o.folder), c.id).first(), name = clean(o.name, 60);
    if (!f) throw new Bad(404, '폴더가 없어졌어요'); if (!name) throw new Bad(400, '폴더 이름을 적어 주세요');
    if (name !== f.name) {
      if (await env.DB.prepare('SELECT 1 FROM folders WHERE code=? AND parent=? AND name=? AND gone=0').bind(c.id, f.parent, name).first()) throw new Bad(409, '같은 이름의 폴더가 있어요');
      await yieldName(env, c.id, f.parent, name); await env.DB.prepare('UPDATE folders SET name=? WHERE id=?').bind(name, f.id).run();
    }
    return json({ folders: [{ id: f.id, parent: f.parent, name }] });
  }
  const a = ids(o.images).slice(0, 500), set = [], v = [];
  if (o.name !== undefined) { const n = clean(o.name); if (!n || a.length !== 1) throw new Bad(400, '이름을 적어 주세요'); set.push('name=?'); v.push(n); }
  if (o.star !== undefined) { set.push('star=?'); v.push(o.star ? 1 : 0); }
  if (o.kind !== undefined) { set.push('kind=?'); v.push(o.kind === 'thumb' ? 'thumb' : 'detail'); }
  if (o.common !== undefined) { set.push('common=?'); v.push(['top', 'bottom'].includes(o.common) ? o.common : ''); }
  if (!set.length || !a.length) throw new Bad(400, '잘못된 요청이에요');
  const { results } = await env.DB.prepare(`UPDATE images SET ${set.join()} WHERE code=? AND state='on' AND id IN (SELECT value FROM json_each(?)) RETURNING ${COLS}`).bind(...v, c.id, JSON.stringify(a)).all();
  return json({ images: results.map(r => view(env, origin, r)) });
}
async function order(req, env) {
  const c = await seller(req, env), a = ids((await readJson(req)).ids).slice(0, 1000), t = Date.now();
  await env.DB.prepare("UPDATE images SET ord=?1+(SELECT key FROM json_each(?2) WHERE value=images.id) WHERE code=?3 AND id IN (SELECT value FROM json_each(?2))").bind(t, JSON.stringify(a), c.id).run();
  return json({ from: t });
}
async function move(req, env) {
  const c = await seller(req, env), o = await readJson(req), to = String(o.to || ''), a = ids(o.images).slice(0, 1000), fs = ids(o.folders).slice(0, 50);
  if (!await isFolder(env, c.id, to)) throw new Bad(404, '옮길 폴더가 없어졌어요');
  const above = to ? (await env.DB.prepare(UP + ' SELECT id FROM up').bind(to).all()).results.map(r => r.id) : [], moved = [];
  for (const id of fs) {
    const f = await env.DB.prepare('SELECT * FROM folders WHERE id=? AND code=? AND gone=0').bind(id, c.id).first();
    if (!f || f.parent === to) continue;
    if (above.includes(id)) throw new Bad(400, '폴더를 자기 안으로 옮길 수 없어요');
    if (above.length + (await env.DB.prepare(DOWN + ' SELECT MAX(d) m FROM dn').bind(id).first()).m > DEPTH) throw new Bad(400, `폴더는 ${DEPTH}단계까지 만들 수 있어요`);
    if (await env.DB.prepare('SELECT 1 FROM folders WHERE code=? AND parent=? AND name=? AND gone=0').bind(c.id, to, f.name).first()) throw new Bad(409, `옮길 곳에 '${f.name}' 폴더가 이미 있어요. 이름을 바꾼 뒤 옮겨 주세요`);
    await yieldName(env, c.id, to, f.name); await env.DB.prepare('UPDATE folders SET parent=? WHERE id=?').bind(to, id).run(); moved.push({ id, parent: to, name: f.name });
  }
  if (a.length) await env.DB.prepare("UPDATE images SET folder=? WHERE code=? AND state='on' AND id IN (SELECT value FROM json_each(?))").bind(to, c.id, JSON.stringify(a)).run();
  return json({ folders: moved });
}
/* 휴지통, 되살리기, 완전히 지우기. 파일을 옮기느라 오래 걸려서 한 번에 10장씩 부른다 */
async function bin(req, env, origin, act) {
  const c = await seller(req, env), a = ids((await readJson(req)).ids).slice(0, BATCH), want = act === 'trash' ? 'on' : 'trash';
  const { results } = await env.DB.prepare(`SELECT ${COLS} FROM images WHERE code=? AND state=? AND id IN (SELECT value FROM json_each(?))`).bind(c.id, want, JSON.stringify(a)).all(), done = [], folders = {};
  for (const r of results) {
    if (act === 'trash') { await relocate(env.PUB, env.HOLD, r); await env.DB.prepare("UPDATE images SET state='trash',changed=? WHERE id=? AND state='on'").bind(Date.now(), r.id).run(); }
    else if (act === 'restore') {
      /* 폴더도 함께 지워졌으면 폴더부터 되살린다 */
      if (r.folder) { await env.DB.prepare(UP + ' UPDATE folders SET gone=0 WHERE id IN (SELECT id FROM up)').bind(r.folder).run(); for (const f of (await env.DB.prepare(UP + ' SELECT f.id,f.parent,f.name FROM folders f JOIN up ON up.id=f.id').bind(r.folder).all()).results) folders[f.id] = f; }
      await relocate(env.HOLD, env.PUB, r); await env.DB.prepare("UPDATE images SET state='on',changed=? WHERE id=? AND state='trash'").bind(Date.now(), r.id).run();
    } else {
      /* 신고를 확인하는 동안에는 완전히 지우지 못한다 */
      if (await env.DB.prepare("SELECT 1 FROM reports WHERE image=? AND state='open'").bind(r.id).first()) continue;
      await erase(env, r, c.id);
    }
    done.push(r.id);
  }
  const fresh = act === 'trash' ? await uncache(env, results) : true;
  return json({ done, fresh, folders: Object.values(folders), me: await now(env, c.id) });
}
/* 폴더 지우기: 안에 이미지가 남아 있으면 거절한다(화면이 이미지를 먼저 휴지통으로 보낸다) */
async function rmdir(req, env) {
  const c = await seller(req, env), id = String((await readJson(req)).id || '');
  if (!id || !await isFolder(env, c.id, id)) throw new Bad(404, '폴더가 없어졌어요');
  if (await env.DB.prepare(DOWN + " SELECT 1 FROM images WHERE code=?2 AND state<>'trash' AND folder IN (SELECT id FROM dn) LIMIT 1").bind(id, c.id).first()) throw new Bad(409, '폴더 안에 이미지가 남아 있어요');
  await env.DB.prepare(DOWN + ' UPDATE folders SET gone=1 WHERE id IN (SELECT id FROM dn)').bind(id).run();
  return json({ ok: true });
}
/* 파일이 먼저. 여기서 실패하면 목록에 남아 다시 지울 수 있다 */
async function erase(env, r, code) {
  await env.HOLD.delete(keyOf(r)); await env.PUB.delete(keyOf(r));
  if ((await env.DB.prepare('DELETE FROM images WHERE id=?').bind(r.id).run()).meta.changes) await give(env, code, r.bytes, 1);
}
const row = (env, id) => env.DB.prepare(`SELECT ${COLS},code,reviewed,sha FROM images WHERE id=?`).bind(id).first();
async function hide(env, r) { if (r.state === 'on') await relocate(env.PUB, env.HOLD, r); await env.DB.prepare("UPDATE images SET state='hidden' WHERE id=?").bind(r.id).run(); return uncache(env, [r]); }
async function purge(env, id, why) {
  const r = await row(env, id); if (!r) return true;
  if (why) await env.DB.prepare('INSERT OR IGNORE INTO blocked(sha,why,created) VALUES(?,?,?)').bind(r.sha, why, Date.now()).run();
  await erase(env, r, r.code); return uncache(env, [r]);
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
  const im = id && await row(env, id);
  if (!im) throw new Bad(404, '이 주소의 이미지를 찾지 못했어요. 주소를 다시 확인해 주세요');
  /* 다른 신고가 몰려도 불법촬영물 신고는 막히지 않게 따로 센다 */
  if (!await hit(env, kind === 'sexual' ? 'report:s' : 'report', REPORT_DAY)) throw new Bad(429, '오늘 신고가 많이 몰렸어요. contact@tteokdogu.com 으로 메일을 보내 주세요');
  const memo = String(o.memo || '').slice(0, 1000), contact = String(o.contact || '').slice(0, 120);
  /* 기록이 먼저. 숨기기가 실패해도 신고와 메일은 남는다 */
  const rep = await env.DB.prepare('INSERT INTO reports(image,kind,memo,contact,created) VALUES(?,?,?,?,?) RETURNING id').bind(id, kind, memo, contact, Date.now()).first();
  let auto = im.state === 'hidden', fresh = true;
  /* 불법촬영물 신고는 사람이 확인하기 전에 먼저 숨긴다. 확인해서 되살린 이미지는 다시 자동으로 숨기지 않고, 경쟁사가 신고로 한 셀러를 통째로 내리지 못하게 셀러마다 하루 3장까지만 */
  if (kind === 'sexual' && im.state !== 'hidden' && !im.reviewed && await hit(env, 'hide:' + im.code, AUTO_HIDE_SELLER) && await hit(env, 'autohide', AUTO_HIDE_DAY)) {
    try { fresh = await hide(env, im); auto = true; await env.DB.prepare('UPDATE reports SET auto=1 WHERE id=?').bind(rep.id).run(); } catch (e) { console.error('hide', e); }
  }
  ctx.waitUntil(mail(env, `[이미지 URL 신고] ${KINDS[kind]}`, `이미지 ${id}\n종류 ${KINDS[kind]}\n${auto ? '먼저 숨겨 두었음' : '확인 필요'}${fresh ? '' : '\n주의: 캐시를 비우지 못해 최대 7일 동안 계속 보일 수 있음. 클라우드플레어에서 직접 비울 것'}\n연락처 ${contact || '없음'}\n\n${memo}`));
  return json({ ok: true, hidden: auto });
}
async function admin(req, env, path) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 24 || await sha(t) !== await sha(env.ADMIN_TOKEN)) throw new Bad(401, '권한이 없어요');
  if (req.method === 'GET' && path === '/admin/reports') return json((await env.DB.prepare("SELECT r.*, i.ext, i.name, i.state image_state, c.label FROM reports r LEFT JOIN images i ON i.id=r.image LEFT JOIN codes c ON c.id=i.code WHERE r.state='open' ORDER BY r.created LIMIT 200").all()).results);
  if (req.method === 'GET' && path === '/admin/codes') return json((await env.DB.prepare('SELECT id,label,active,limit_bytes,day_limit,n,used FROM codes').all()).results);
  if (req.method !== 'POST') throw new Bad(404, '없는 주소예요');
  const o = await readJson(req), id = imgId(o.id), code = rnd(16), show = { code: code.match(/.{4}/g).join('-') }, old = String(o.code || '');
  if (path === '/admin/code') {
    await env.DB.prepare('INSERT INTO codes(id,label,limit_bytes,day_limit,created) VALUES(?,?,?,?,?)').bind(await sha(code), String(o.label || '이름 없음').slice(0, 60), Math.min(+o.mb || 2000, 9000) * 1e6, Math.min(+o.day || 1500, 4000), Date.now()).run();
    return json(show);
  }
  if (old === '*' && path.startsWith('/admin/code')) throw new Bad(400, '바꿀 수 없는 줄이에요');
  if (path === '/admin/code-off') return json({ changed: (await env.DB.prepare('UPDATE codes SET active=0 WHERE id=?').bind(old).run()).meta.changes });
  if (path === '/admin/code-limit') return json({ changed: (await env.DB.prepare('UPDATE codes SET limit_bytes=? WHERE id=?').bind(Math.min(Math.max(+o.mb || 0, 1), 9000) * 1e6, old).run()).meta.changes });
  /* 코드가 샜을 때: 이미지는 그대로 두고 코드만 새로 준다 */
  if (path === '/admin/code-rotate') {
    const n = await sha(code);
    const [r] = await env.DB.batch([env.DB.prepare('UPDATE codes SET id=?, active=1 WHERE id=?').bind(n, old), env.DB.prepare('UPDATE images SET code=? WHERE code=?').bind(n, old), env.DB.prepare('UPDATE folders SET code=? WHERE code=?').bind(n, old)]);
    if (!r.meta.changes) throw new Bad(404, '없는 코드예요');
    return json(show);
  }
  /* 셀러가 그만 쓸 때: 15장씩 지운다. left가 0이 될 때까지 부른다 */
  if (path === '/admin/code-purge') {
    const { results } = await env.DB.prepare(`SELECT ${COLS} FROM images WHERE code=? LIMIT 15`).bind(old).all();
    for (const r of results) await erase(env, r, old);
    const fresh = await uncache(env, results), left = (await env.DB.prepare('SELECT COUNT(*) n FROM images WHERE code=?').bind(old).first()).n;
    if (!left) await env.DB.batch([env.DB.prepare('DELETE FROM folders WHERE code=?').bind(old), env.DB.prepare('DELETE FROM codes WHERE id=?').bind(old)]);
    return json({ left, fresh });
  }
  if (path === '/admin/remove' || path === '/admin/restore') {
    if (!id) throw new Bad(400, '이미지 번호가 필요해요');
    let fresh = true;
    if (path === '/admin/remove') fresh = await purge(env, id, String(o.why || '신고').slice(0, 100));
    else { const r = await row(env, id); if (r && r.state === 'hidden') await relocate(env.HOLD, env.PUB, r); if (r && r.state !== 'trash') await env.DB.prepare("UPDATE images SET state='on', reviewed=1 WHERE id=?").bind(id).run(); }
    await env.DB.prepare("UPDATE reports SET state=? WHERE image=? AND state='open'").bind(path === '/admin/remove' ? 'removed' : 'kept', id).run();
    return json({ ok: true, fresh });
  }
  throw new Bad(404, '없는 주소예요');
}
/* 시험용: 실제로는 PUB의 공개 도메인이 이미지를 보여 준다(IMG_BASE). 그래야 하루 10만 번 제한에 안 걸린다 */
async function serve(env, path, head) {
  const m = /^\/(i\/[a-z2-9]{16}\.(?:jpg|png|webp|gif))$/.exec(path), r = m && !env.IMG_BASE && await env.PUB.get(m[1]);
  if (!r) return new Response('이미지가 없어요', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  if (head) await r.body.cancel();
  return new Response(head ? null : r.body, { headers: { 'content-type': r.httpMetadata.contentType, 'cache-control': r.httpMetadata.cacheControl, 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'cross-origin', 'access-control-allow-origin': '*', 'x-robots-tag': 'noindex, noimageindex' } });
}
const PAGE = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>이미지 신고</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:560px;margin:48px auto;padding:0 20px;color:#16171a;word-break:keep-all}label{display:grid;gap:6px;margin:0 0 16px;font-weight:600}input,select,textarea,button{font:inherit;padding:10px 12px;border:1px solid #9aa0a8;border-radius:8px;width:100%;box-sizing:border-box}button{background:#c4401a;color:#fff;border:0;font-weight:600;min-height:46px}#m{font-weight:600}</style></head><body><h1>이미지 신고</h1><p>이 주소는 찰떡도구 셀러가 올린 상품 이미지를 보여 주는 곳이에요. 문제가 있는 이미지는 여기서 알려 주세요. 불법촬영물 신고는 먼저 숨기고 확인해요.</p><form id="f"><label>이미지 주소<input name="url" required maxlength="300"></label><label>종류<select name="kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>내용<textarea name="memo" rows="4" maxlength="1000"></textarea></label><label>답을 받을 이메일 (안 적어도 돼요)<input name="contact" type="email" maxlength="120"></label><button>신고하기</button></form><p id="m" role="status"></p><p>메일로도 받아요: contact@tteokdogu.com</p><script>f.onsubmit=async e=>{e.preventDefault();m.textContent='보내는 중';try{const r=await fetch('/api/report',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(f)))}),o=await r.json();m.textContent=r.ok?(o.hidden?'신고를 받았고, 이미지는 먼저 숨겼어요. 확인하고 처리할게요.':'신고를 받았어요. 확인하고 처리할게요.'):o.error;if(r.ok)f.reset()}catch{m.textContent='보내지 못했어요. 메일로 알려 주세요.'}}</script></body></html>`;

/* 하루 한 번(cron): 휴지통 60일 지난 것과 오래된 기록을 지우고, 사용량을 맞춰 보고, 처리 안 된 신고가 있으면 알린다 */
async function daily(env) {
  const { results } = await env.DB.prepare(`SELECT ${COLS},code FROM images WHERE state='trash' AND changed<? AND NOT EXISTS(SELECT 1 FROM reports WHERE image=images.id AND state='open') LIMIT 200`).bind(Date.now() - TRASH_DAYS * 864e5).all();
  for (const r of results) try { await erase(env, r, r.code); } catch (e) { console.error('trash', e.message); }
  await env.DB.prepare("DELETE FROM reports WHERE state<>'open' AND created<?").bind(Date.now() - 365 * 864e5).run();
  await env.DB.prepare('DELETE FROM usage_day WHERE day<?').bind(new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)).run();
  await env.DB.prepare('DELETE FROM folders WHERE gone=1 AND NOT EXISTS(SELECT 1 FROM images WHERE folder=folders.id) AND NOT EXISTS(SELECT 1 FROM folders f WHERE f.parent=folders.id)').run();
  await env.DB.prepare("UPDATE codes SET used=(SELECT COALESCE(SUM(bytes),0) FROM images WHERE code=codes.id OR codes.id='*'), n=(SELECT COUNT(*) FROM images WHERE code=codes.id OR codes.id='*')").run();
  const n = (await env.DB.prepare("SELECT COUNT(*) n FROM reports WHERE state='open'").first()).n, all = await env.DB.prepare("SELECT used,limit_bytes l FROM codes WHERE id='*'").first();
  if (n) await mail(env, `[이미지 URL] 처리 안 된 신고 ${n}건`, '관리 화면에서 확인해 주세요.');
  if (all.used > all.l * .8) await mail(env, '[이미지 URL] 저장 공간 80% 넘음', `전체 ${(all.used / 1e9).toFixed(1)}GB를 쓰고 있어요. 9GB가 되면 새로 올리는 것이 멈춰요.`);
}

export default {
  scheduled: (e, env) => daily(env),
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname, o = req.headers.get('origin'), post = req.method === 'POST';
    if (p.startsWith('/i/') && (req.method === 'GET' || req.method === 'HEAD')) return serve(env, p, req.method === 'HEAD');
    if (p === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n');
    if (p === '/' && req.method === 'GET') return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'" } });
    const allow = (env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const cors = o && allow.includes(o) ? { 'access-control-allow-origin': o, vary: 'origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'GET,POST', 'access-control-allow-headers': 'x-code,x-name,x-folder,x-kind,x-size,x-ord,x-replace,content-type', 'access-control-max-age': '86400' } });
    let r;
    try {
      const api = p.startsWith('/api/') && p.slice(5);
      if (api === 'list' && req.method === 'GET') r = await list(req, env, u.origin, u);
      else if (api === 'upload' && post) r = await upload(req, env, u.origin);
      else if (api === 'folder' && post) r = await folder(req, env);
      else if (api === 'edit' && post) r = await edit(req, env, u.origin);
      else if (api === 'order' && post) r = await order(req, env);
      else if (api === 'move' && post) r = await move(req, env);
      else if (['trash', 'restore', 'purge'].includes(api) && post) r = await bin(req, env, u.origin, api);
      else if (api === 'rmdir' && post) r = await rmdir(req, env);
      else if (api === 'report' && post) r = await report(req, env, ctx);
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
