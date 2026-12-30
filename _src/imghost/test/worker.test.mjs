// 실행: npm i miniflare 한 폴더에서  MF=<그 폴더> node _src/imghost/test/worker.test.mjs
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import assert from 'node:assert/strict'; import zlib from 'node:zlib';
const { Miniflare, convertV4MiniflareOptions } = createRequire(process.env.MF + '/')('miniflare');
const D = new URL('..', import.meta.url), TOKEN = 'test-token-test-token-test-token', SITE = 'https://tteokdogu.com';
const mf = new Miniflare(convertV4MiniflareOptions({ workers: [{ name: 'img', modules: true, scriptPath: new URL('worker.js', D).pathname, compatibilityDate: '2026-12-01', r2Buckets: ['PUB', 'HOLD'], d1Databases: ['DB'], bindings: { ADMIN_TOKEN: TOKEN, ORIGINS: SITE } }] }));
const db = await mf.getD1Database('DB');
const PUB = await mf.getR2Bucket('PUB'), HOLD = await mf.getR2Bucket('HOLD');
for (const q of readFileSync(new URL('schema.sql', D), 'utf8').replace(/^--.*$/gm, '').split(';')) if (q.trim()) await db.prepare(q).run();
const B = 'https://img.test', call = (p, o) => mf.dispatchFetch(B + p, o);
const adm = (p, o) => call('/admin/' + p, { method: o ? 'POST' : 'GET', body: o && JSON.stringify(o), headers: { authorization: 'Bearer ' + TOKEN } }).then(r => r.json());
const crc = b => { const o = Buffer.alloc(4); o.writeUInt32BE(zlib.crc32(b)); return o; };
const chunk = (t, d) => { const n = Buffer.alloc(4); n.writeUInt32BE(d.length); const b = Buffer.concat([Buffer.from(t), d]); return Buffer.concat([n, b, crc(b)]); };
let seed = 0;
const png = (extra = [], pad = 0) => { const h = Buffer.alloc(13); h.writeUInt32BE(1, 0); h.writeUInt32BE(1, 4); h[8] = 8; h[9] = 2; return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', h), ...extra, ...(pad ? [chunk('prVt', Buffer.alloc(pad))] : []), chunk('IDAT', zlib.deflateSync(Buffer.from([0, 1, 2, ++seed & 255]))), chunk('IEND', Buffer.alloc(0))]); };
const seg = (m, d) => Buffer.concat([Buffer.from([0xff, m, (d.length + 2) >> 8, (d.length + 2) & 255]), Buffer.from(d)]);
let n = 0; const t = async (name, f) => { await f(); n++; console.log('ok', name); };
const { code } = await adm('code', { label: '시험', mb: 5, day: 8 }); const { code: code2 } = await adm('code', { label: '둘째', mb: 1, day: 50 });
const post = (p, o, c = code) => call('/api/' + p, { method: 'POST', body: JSON.stringify(o), headers: { 'x-code': c } }), ls = (c = code) => call('/api/list', { headers: { 'x-code': c } }).then(r => r.json());
const img = async (b, c, h) => (await (await up(b, c, h)).json()).image, open = async u => (await call(new URL(u).pathname)).status;
const up = (body, c = code, h = {}) => call('/api/upload', { method: 'POST', body, headers: { 'x-code': c, origin: SITE, ...h } });
let a;
await t('올리고 다시 받으면 같은 그림, 안전한 머리말', async () => {
  const src = png(), r = await up(src, code, { 'x-name': encodeURIComponent('원피스 "1".png') }); assert.equal(r.status, 200); assert.equal(r.headers.get('access-control-allow-origin'), SITE);
  a = (await r.json()).image; assert.equal(a.name, '원피스 1.png'); const g = await call(new URL(a.url).pathname);
  assert.deepEqual(Buffer.from(await g.arrayBuffer()), src); assert.equal(g.headers.get('content-type'), 'image/png'); assert.equal(g.headers.get('x-content-type-options'), 'nosniff'); assert.match(g.headers.get('content-security-policy'), /sandbox/); assert.match(g.headers.get('x-robots-tag'), /noindex/);
  assert.equal((await call(new URL(a.url).pathname, { method: 'HEAD' })).status, 200);
});
await t('코드가 없거나 틀리면 거절', async () => { for (const c of ['', 'abcd', 'aaaa-aaaa-aaaa-aaaa']) assert.equal((await up(png(), c)).status, 401); });
await t('대문자나 줄표 없이 넣은 코드도 됨', async () => { assert.equal((await call('/api/list', { headers: { 'x-code': code.replaceAll('-', '').toUpperCase() } })).status, 200); });
await t('SVG, HTML, 이미지인 척하는 파일 거절', async () => { for (const s of ['<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>', '<html><script>1</script>', 'GIF', '\x89PNG\r\n\x1a\nzzzz']) assert.equal((await up(Buffer.from(s, 'latin1'), code, { 'content-type': 'image/png' })).status, 415); });
await t('10MB 넘으면 거절 (길이를 숨겨도)', async () => {
  assert.equal((await up(Buffer.alloc(10000001))).status, 413);
  const s = new ReadableStream({ start(c) { for (let i = 0; i < 11; i++) c.enqueue(new Uint8Array(1e6)); c.close(); } });
  assert.equal((await call('/api/upload', { method: 'POST', body: s, duplex: 'half', headers: { 'x-code': code } })).status, 413);
});
await t('숨은 정보 제거: PNG 글자, JPG 위치 정보, 뒤에 붙인 파일', async () => {
  let r = await img(Buffer.concat([png([chunk('tEXt', Buffer.from('GPS\0secret'))]), Buffer.from('PK-zip-secret')]));
  let b = Buffer.from(await (await call(new URL(r.url).pathname)).arrayBuffer()); assert.ok(!b.includes('secret'));
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xe0, 'JFIF\0'), seg(0xe1, 'Exif\0\0secret'), seg(0xe2, 'ICC_PROFILE'), seg(0xda, 'x'), Buffer.from([1, 2, 3, 0xff, 0xd9])]);
  r = await img(jpg); b = Buffer.from(await (await call(new URL(r.url).pathname)).arrayBuffer()); assert.ok(!b.includes('secret') && b.includes('ICC_PROFILE')); assert.match(r.url, /\.jpg$/);
});
await t('확장자를 바꾼 주소는 안 열림', async () => { assert.equal((await call(new URL(a.url).pathname.replace('.png', '.jpg'))).status, 404); });
await t('남의 이미지는 못 건드림, 지우면 휴지통, 되살리면 같은 주소, 완전히 지우면 끝', async () => {
  const x = await img(png());
  for (const p of ['trash', 'purge']) assert.deepEqual((await (await post(p, { ids: [x.id] }, code2)).json()).done, []);
  assert.deepEqual((await (await post('edit', { images: [x.id], name: '남' }, code2)).json()).images, []); assert.equal((await up(png(), code2, { 'x-replace': x.id })).status, 404);
  assert.deepEqual((await (await post('purge', { ids: [x.id] })).json()).done, []); assert.equal(await open(x.url), 200);
  const used = (await ls()).me.used; assert.deepEqual((await (await post('trash', { ids: [x.id] })).json()).done, [x.id]); assert.equal(await open(x.url), 404); assert.equal((await ls()).me.used, used);
  await post('restore', { ids: [x.id] }); assert.equal(await open(x.url), 200);
  await post('trash', { ids: [x.id] }); const m = (await (await post('purge', { ids: [x.id] })).json()).me; assert.equal(m.used, used - x.bytes); assert.equal(await HOLD.head(`i/${x.id}.png`), null);
});
await t('셀러 용량 한도: 동시에 올려도 안 넘음', async () => {
  const rs = await Promise.all(Array.from({ length: 6 }, () => up(png([], 300000), code2))); assert.equal(rs.filter(r => r.status === 200).length, 3); assert.equal(rs.filter(r => r.status === 507).length, 3);
  const { me } = await ls(code2); assert.equal(me.count, 3); assert.ok(me.used <= me.limit); const all = (await adm('codes')).find(c => c.id === '*'); assert.equal(all.n, (await db.prepare('SELECT COUNT(*) n FROM images').first()).n); assert.equal(all.used, (await db.prepare('SELECT SUM(bytes) n FROM images').first()).n);
});
await t('하루 장수 한도: 동시에 올려도 안 넘음', async () => { const rs = await Promise.all(Array.from({ length: 12 }, () => up(png()))); assert.equal(rs.filter(r => r.status === 200).length, 4); assert.equal(rs.filter(r => r.status === 429).length, 8); });
const rep = o => call('/api/report', { method: 'POST', body: JSON.stringify(o) });
await t('저작권 신고는 접수만, 불법촬영물 신고는 바로 숨김', async () => {
  let r = await rep({ url: a.url, kind: 'copyright', memo: '내 사진' }); assert.deepEqual(await r.json(), { ok: true, hidden: false }); assert.equal((await call(new URL(a.url).pathname)).status, 200);
  r = await rep({ url: a.url, kind: 'sexual' }); assert.equal((await r.json()).hidden, true); assert.equal((await call(new URL(a.url).pathname)).status, 404);
  const l = await ls(); assert.equal(l.images.find(i => i.id === a.id).state, 'hidden');
  assert.deepEqual((await (await post('trash', { ids: [a.id] })).json()).done, []); assert.equal((await up(png(), code, { 'x-replace': a.id })).status, 404);
  assert.equal((await rep({ url: 'https://evil.test/x' })).status, 404); assert.equal((await adm('reports')).length, 2);
});
await t('잘못된 신고면 되살리기, 맞으면 삭제하고 다시 못 올림', async () => {
  await adm('restore', { id: a.id }); assert.equal((await call(new URL(a.url).pathname)).status, 200); assert.equal((await adm('reports')).length, 0);
  const l = (await (await call('/api/list', { headers: { 'x-code': code2 } })).json()).images[0], f = Buffer.from(await (await call(new URL(l.url).pathname)).arrayBuffer());
  await adm('remove', { id: l.id }); assert.equal((await call(new URL(l.url).pathname)).status, 404); assert.equal((await up(f, code2)).status, 403);
});
await t('관리 주소는 열쇠 없이 못 씀', async () => { for (const h of [{}, { authorization: 'Bearer x' }]) assert.equal((await call('/admin/reports', { headers: h })).status, 401); });
await t('코드를 끄면 업로드가 막히고 기존 이미지는 유지', async () => { const c = (await adm('codes')).find(x => x.label === '둘째'); await adm('code-off', { code: c.id }); assert.equal((await up(png(), code2)).status, 401); });
await t('다른 사이트에서는 업로드 응답을 못 읽음', async () => { assert.equal((await call('/api/list', { headers: { 'x-code': code, origin: 'https://evil.test' } })).headers.get('access-control-allow-origin'), null); });
await t('신고 화면이 열림', async () => { const r = await call('/'); assert.equal(r.status, 200); assert.match(await r.text(), /이미지 신고/); });
const { code: big } = await adm('code', { label: '폴더', mb: 100 });
await t('폴더: 만들기, 다시 불러도 같은 폴더, 이름 바꾸고 옮겨도 이미지 주소 그대로', async () => {
  const f = await (await post('folder', { paths: [['봄', '원피스'], ['봄', '셔츠']] }, big)).json(); assert.equal(f.folders.length, 3);
  assert.deepEqual((await (await post('folder', { paths: [['봄', '원피스']] }, big)).json()).ids, [f.ids[0]]);
  const x = await img(png(), big, { 'x-folder': f.ids[0], 'x-kind': 'thumb', 'x-size': '640x640' }); assert.equal(x.folder, f.ids[0]); assert.equal(x.w, 640); assert.equal(x.kind, 'thumb');
  assert.equal((await post('edit', { folder: f.ids[0], name: '린넨 (신상)' }, big)).status, 200); assert.equal((await post('edit', { folder: f.ids[0], name: '셔츠' }, big)).status, 409);
  assert.equal((await post('move', { to: f.ids[1], folders: [f.ids[0]] }, big)).status, 200); assert.equal((await post('move', { to: f.ids[0], folders: [f.ids[1]] }, big)).status, 400);
  await post('edit', { images: [x.id], name: '새 이름', star: 1, common: 'bottom' }, big);
  const l = await ls(big), y = l.images[0]; assert.equal(y.url, x.url); assert.equal(y.name, '새 이름'); assert.equal(y.star, 1); assert.equal(y.common, 'bottom'); assert.equal(await open(x.url), 200);
  assert.equal(l.folders.find(v => v.id === f.ids[0]).parent, f.ids[1]);
  assert.equal((await up(png(), code, { 'x-folder': f.ids[0] })).status, 404); assert.equal((await post('move', { to: f.ids[0], images: [a.id] }, code)).status, 404);
});
await t('폴더 10단계까지', async () => {
  const p = Array.from({ length: 10 }, (_, i) => 'd' + i), r = await (await post('folder', { paths: [p] }, big)).json(); assert.equal(r.folders.length, 10);
  assert.equal((await post('folder', { parent: r.ids[0], paths: [['x']] }, big)).status, 400); assert.equal((await post('folder', { paths: [[...p, 'x']] }, big)).status, 400);
  const top = r.folders.find(f => f.parent === '').id, z = (await (await post('folder', { paths: [['z']] }, big)).json()).ids[0]; assert.equal((await post('move', { to: z, folders: [top] }, big)).status, 400);
});
await t('폴더 지우기: 이미지가 남으면 거절, 휴지통에서 되살리면 폴더도 되살아남, 같은 이름 다시 쓰기', async () => {
  const g = (await (await post('folder', { paths: [['가을', '니트']] }, big)).json()), [id] = g.ids, top = g.folders.find(f => f.name === '가을').id, x = await img(png(), big, { 'x-folder': id });
  assert.equal((await post('rmdir', { id: top }, big)).status, 409); await post('trash', { ids: [x.id] }, big); assert.equal((await post('rmdir', { id: top }, big)).status, 200);
  assert.ok((await ls(big)).folders.filter(f => f.id === top || f.id === id).every(f => f.gone)); assert.equal((await up(png(), big, { 'x-folder': id })).status, 404);
  const r = await (await post('restore', { ids: [x.id] }, big)).json(); assert.equal(r.folders.length, 2); assert.ok((await ls(big)).folders.some(f => f.id === id && !f.gone));
});
await t('같은 주소로 이미지 바꾸기: 용량도 맞음, 형식이 달라도 됨, 신고 확인 중이면 거절', async () => {
  const x = await img(png(), big), u0 = (await ls(big)).me.used, g = Buffer.concat([Buffer.from('GIF89a'), Buffer.from([1, 0, 1, 0, 0x80, 0, 0, 0, 0, 0, 255, 255, 255, 0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x44, 1, 0, 0x3b])]);
  const y = await img(g, big, { 'x-replace': x.id }); assert.equal(y.url, x.url); const b = await call(new URL(x.url).pathname); assert.equal(b.headers.get('content-type'), 'image/gif'); assert.deepEqual(Buffer.from(await b.arrayBuffer()), g);
  assert.equal((await ls(big)).me.used, u0 - x.bytes + g.length); assert.equal((await ls(big)).images.filter(i => i.id === x.id).length, 1);
  await rep({ url: x.url, kind: 'copyright' }); assert.equal((await up(png(), big, { 'x-replace': x.id })).status, 404); await post('trash', { ids: [x.id] }, big); assert.deepEqual((await (await post('purge', { ids: [x.id] }, big)).json()).done, []);
});
await t('순서 바꾸기와 여러 장 옮기기', async () => {
  const xs = []; for (let i = 0; i < 3; i++) xs.push((await img(png(), big, { 'x-ord': String(i) })).id); await post('order', { ids: [xs[2], xs[0], xs[1]] }, big);
  const o = (await ls(big)).images.filter(i => xs.includes(i.id)).sort((p, q) => p.ord - q.ord).map(i => i.id); assert.deepEqual(o, [xs[2], xs[0], xs[1]]);
});
await t('전체 용량이 꽉 차면 멈추고 셀러 몫도 안 늘어남', async () => {
  const u0 = (await ls(big)).me; await db.prepare("UPDATE codes SET limit_bytes=used WHERE id='*'").run(); assert.equal((await up(png(), big)).status, 507); assert.deepEqual((await ls(big)).me, u0);
  await db.prepare("UPDATE codes SET limit_bytes=9000000000 WHERE id='*'").run();
});
await t('목록이 1,000장을 넘으면 나눠서 줌', async () => {
  const c = (await adm('code', { label: '많음', mb: 10 })).code, id = (await adm('codes')).find(v => v.label === '많음').id;
  await db.prepare("WITH RECURSIVE k(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM k WHERE i<1203) INSERT INTO images(id,ext,code,name,bytes,sha,created) SELECT 'zz'||i,'png',?,'n',1,'s'||i,0 FROM k").bind(id).run();
  const p1 = await ls(c), p2 = await (await call('/api/list?after=' + p1.next, { headers: { 'x-code': c } })).json(); assert.equal(p1.images.length, 1000); assert.equal(p2.images.length, 203); assert.equal(p2.next, 0); await db.prepare('DELETE FROM images WHERE code=?').bind(id).run();
});
await t('신고 악용: 한 셀러는 하루 3장까지만 자동으로 숨고, 되살린 이미지는 다시 안 숨음', async () => {
  const c = (await adm('code', { label: '신고' })).code, ims = []; for (let i = 0; i < 5; i++) ims.push(await img(png(), c));
  const hid = []; for (const x of ims) hid.push((await (await rep({ url: x.url, kind: 'sexual' })).json()).hidden); assert.deepEqual(hid, [true, true, true, false, false]);
  await adm('restore', { id: ims[0].id }); assert.equal((await (await rep({ url: ims[0].url, kind: 'sexual' })).json()).hidden, false);
});
await t('숨긴 이미지는 같은 파일로 다시 못 올림', async () => { const c = (await adm('code', { label: '재업로드' })).code, f = png(), x = await img(f, c); await rep({ url: x.url, kind: 'sexual' }); assert.equal((await up(f, c)).status, 403); });
await t('코드가 새면 새 코드로 바꾸고 이미지는 그대로, 그만 쓰면 모두 삭제', async () => {
  const c = (await adm('code', { label: '유출' })).code, x = await img(png(), c), id = (await adm('codes')).find(v => v.label === '유출').id;
  const c2 = (await adm('code-rotate', { code: id })).code; assert.equal((await up(png(), c)).status, 401); assert.equal((await ls(c2)).me.count, 1); assert.equal((await call(new URL(x.url).pathname)).status, 200);
  const id2 = (await adm('codes')).find(v => v.label === '유출').id; assert.equal((await adm('code-purge', { code: id2 })).left, 0); assert.equal((await call(new URL(x.url).pathname)).status, 404);
});
const W = await import(new URL('worker.js', D)); const s2b = s => Buffer.from(s, 'latin1');
await t('JPG 뒤에 붙인 자료와 GIF 설명글 제거', async () => {
  const j = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xda, 'x'), Buffer.from([1, 0xff, 0, 0xff, 0xd0, 2]), seg(0xc4, s2b('dht\xff')), seg(0xda, 'y'), Buffer.from([3, 0xff, 0xd9])]);
  assert.deepEqual(Buffer.from(W.strip(new Uint8Array(Buffer.concat([j, s2b('GPS-secret')])), 'jpg')), j);
  const g1 = Buffer.concat([s2b('GIF89a'), Buffer.from([1, 0, 1, 0, 0x80, 0, 0, 0, 0, 0, 255, 255, 255])]), img = Buffer.from([0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x44, 1, 0]), end = Buffer.from([0x3b]);
  assert.deepEqual(Buffer.from(W.strip(new Uint8Array(Buffer.concat([g1, Buffer.from([0x21, 0xfe, 6]), s2b('secret'), Buffer.from([0]), img, end])), 'gif')), Buffer.concat([g1, img, end]));
});
const bad = { get: (...v) => PUB.get(...v), head: (...v) => PUB.head(...v), put: async () => { throw new Error('R2'); }, delete: async () => { throw new Error('R2'); } };
const w = (env, p, o, h) => W.default.fetch(new Request(B + p, { method: 'POST', body: typeof o === 'object' && !Buffer.isBuffer(o) ? JSON.stringify(o) : o, headers: h }), { DB: db, ORIGINS: SITE, ...env }, { waitUntil() {} });
await t('저장소가 고장 나도 신고는 남고, 못 지운 이미지는 목록에 남고, 용량은 되돌아감', async () => {
  const c = (await adm('code', { label: '고장' })).code, x = await img(png(), c), env = { PUB: bad, HOLD: bad }; let m0;
  const r = await w(env, '/api/report', { url: x.url, kind: 'sexual' }, {}); assert.equal(r.status, 200); assert.equal((await adm('reports')).some(v => v.image === x.id), true);
  /* 숨기다 실패한 파일은 하루 한 번 정리가 다시 내린다 */
  assert.equal(await open(x.url), 200); await W.default.scheduled({}, { DB: db, PUB, HOLD }); assert.equal(await open(x.url), 404);
  const y = await img(png(), c); m0 = (await ls(c)).me; assert.equal((await w(env, '/api/trash', { ids: [y.id] }, { 'x-code': c })).status, 503); assert.equal((await ls(c)).images.find(i => i.id === y.id).state, 'on'); assert.equal((await w(env, '/api/upload', png(), { 'x-code': c })).status, 503); assert.deepEqual((await ls(c)).me, m0);
});
await t('공개 주소의 캐시를 비움: 도구 페이지에서 받은 것까지, 실패하면 알림', async () => {
  const c = (await adm('code', { label: '캐시' })).code, x = await img(png(), c), sent = [], real = globalThis.fetch, env = { PUB, HOLD, IMG_BASE: 'https://img.pub', ZONE_ID: 'z', PURGE_TOKEN: 'p' }; let ok = true;
  globalThis.fetch = async (u, o) => { sent.push([u, JSON.parse(o.body)]); return { ok, status: 500 }; };
  try {
    const r = await (await w(env, '/api/upload', png(), { 'x-code': c, 'x-replace': x.id })).json(); assert.equal(r.image.url, `https://img.pub/i/${x.id}.png`); assert.equal(r.fresh, true); assert.deepEqual(sent[0][1].files, [r.image.url, { url: r.image.url, headers: { Origin: SITE } }]);
    ok = false; assert.equal((await (await w(env, '/api/trash', { ids: [x.id] }, { 'x-code': c })).json()).fresh, false);
  } finally { globalThis.fetch = real; }
});
await t('하루 한 번 정리: 60일 지난 휴지통만 비우고 사용량을 맞춤', async () => {
  const c = (await adm('code', { label: '정리' })).code, x = await img(png(), c), y = await img(png(), c), z = await img(png(), c); await post('trash', { ids: [x.id, y.id] }, c);
  await db.prepare('UPDATE images SET changed=? WHERE id=?').bind(Date.now() - 61 * 864e5, x.id).run(); await db.prepare("UPDATE codes SET used=7,n=7").run();
  await W.default.scheduled({}, { DB: db, PUB, HOLD }); const l = await ls(c); assert.deepEqual(l.images.map(i => i.id).sort(), [y.id, z.id].sort()); assert.equal(l.me.used, y.bytes + z.bytes); assert.equal(l.me.count, 2);
  assert.equal((await adm('codes')).find(v => v.id === '*').n, (await db.prepare('SELECT COUNT(*) n FROM images').first()).n);
});
const fresh = async label => (await adm('code', { label, mb: 50, day: 1000 })).code;
await t('한 이미지를 동시에 바꿔도 용량이 맞음', async () => {
  const c = await fresh('동시'), x = await img(png([], 500000), c); const rs = await Promise.all([1, 2, 3].map(() => up(png(), c, { 'x-replace': x.id }))); assert.ok(rs.some(r => r.status === 200));
  const l = await ls(c); assert.equal(l.me.used, l.images[0].bytes); assert.equal((await PUB.head(`i/${x.id}.png`)).size, l.images[0].bytes);
});
await t('되살리는 중이나 바꾸는 중에 신고가 들어와도 공개된 채 남지 않음', async () => {
  const c = await fresh('겹침'); let hook; const slow = Object.assign(Object.create(null), { get: k => PUB.get(k), head: k => PUB.head(k), delete: k => PUB.delete(k), put: async (...v) => { const h = hook; hook = null; await PUB.put(...v); if (h) await h(); } });
  for (const how of ['restore', 'replace']) {
    const x = await img(png(), c); if (how === 'restore') await post('trash', { ids: [x.id] }, c);
    hook = () => rep({ url: x.url, kind: 'sexual' }); if (how === 'restore') await w({ PUB: slow, HOLD }, '/api/restore', { ids: [x.id] }, { 'x-code': c }); else await w({ PUB: slow, HOLD }, '/api/upload', png(), { 'x-code': c, 'x-replace': x.id });
    assert.equal((await ls(c)).images.find(i => i.id === x.id).state, 'hidden', how); assert.equal(await open(x.url), 404, how); assert.ok(await HOLD.head(`i/${x.id}.png`), how);
  }
});
await t('신고로 지우면 같은 파일의 사본도 내려가고 휴지통 사본도 못 되살림', async () => {
  const c = await fresh('사본'), f = png(), xs = []; for (let i = 0; i < 3; i++) xs.push(await img(f, c)); await post('trash', { ids: [xs[2].id] }, c); await adm('remove', { id: xs[0].id });
  for (const x of xs) assert.equal(await open(x.url), 404); assert.deepEqual((await (await post('restore', { ids: [xs[2].id] }, c)).json()).done, []);
});
await t('휴지통에 있던 이미지는 신고 뒤 관리자가 되살려도 휴지통', async () => {
  const c = await fresh('원래'), x = await img(png(), c); await post('trash', { ids: [x.id] }, c); await rep({ url: x.url, kind: 'sexual' }); await adm('restore', { id: x.id });
  assert.equal((await ls(c)).images[0].state, 'trash'); assert.equal(await open(x.url), 404); await post('restore', { ids: [x.id] }, c); assert.equal(await open(x.url), 200);
});
await t('휴지통 그림은 내 코드로만 보임', async () => {
  const c = await fresh('보기'), x = await img(png(), c), see = k => call('/api/peek?id=' + x.id, { headers: { 'x-code': k } }); assert.equal((await see(c)).status, 404); await post('trash', { ids: [x.id] }, c); assert.equal((await see(c)).status, 200); assert.equal((await see(big)).status, 404);
});
await t('폴더 고리: 동시에 서로 안으로 옮겨도 하나만 됨', async () => {
  const c = await fresh('고리'), [a1, b1] = (await (await post('folder', { paths: [['a'], ['b']] }, c)).json()).ids; await Promise.all([post('move', { to: b1, folders: [a1] }, c), post('move', { to: a1, folders: [b1] }, c)]);
  assert.equal((await ls(c)).folders.filter(f => f.parent === '').length, 1);
});
/* D1 질의 수와 읽은 행 수를 센다(batch는 하나로) */
const meter = () => { const m = { q: 0, rows: 0 }, seen = r => { m.rows += r.meta?.rows_read || 0; return r; }; const wrap = st => ({ st, bind: (...v) => wrap(st.bind(...v)), run: async () => (m.q++, seen(await st.run())), all: async () => (m.q++, seen(await st.all())), first: async () => (m.q++, seen(await st.all()).results[0] ?? null) });
  m.db = { prepare: s => wrap(db.prepare(s)), batch: async l => (m.q++, (await db.batch(l.map(x => x.st))).map(seen)) }; return m; };
await t('무료 한도: 큰 요청도 질의 50개 안, 1만 장 업체에서도 읽는 행이 적음', async () => {
  const c = await fresh('큰'), id = (await adm('codes')).find(v => v.label === '큰').id, H = { 'x-code': c }; let m = meter();
  let r = await w({ DB: m.db, PUB, HOLD }, '/api/folder', { paths: Array.from({ length: 20 }, (_, i) => ['시즌' + i, '분류', '상품']) }, H); assert.equal(r.status, 200); assert.ok(m.q < 30, 'folder ' + m.q); const fs = (await r.json()).folders;
  const tops = fs.filter(f => f.parent === '').slice(0, 8).map(f => f.id), to = (await (await post('folder', { paths: [['모음']] }, c)).json()).ids[0]; m = meter(); assert.equal((await w({ DB: m.db, PUB, HOLD }, '/api/move', { to, folders: tops }, H)).status, 200); assert.ok(m.q < 50, 'move ' + m.q);
  await db.prepare("WITH RECURSIVE k(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM k WHERE i<10000) INSERT INTO images(id,ext,code,name,bytes,sha,created,state,changed) SELECT 'yy'||i,'png',?,'n',1,'t'||i,0,CASE WHEN i<=400 THEN 'trash' ELSE 'on' END,1 FROM k").bind(id).run();
  const xs = []; for (let i = 0; i < 10; i++) xs.push((await img(png(), c)).id);
  for (const [p, o] of [['trash', { ids: xs }], ['restore', { ids: xs }], ['edit', { images: xs, star: 1 }], ['order', { ids: xs }]]) { m = meter(); assert.equal((await w({ DB: m.db, PUB, HOLD }, '/api/' + p, o, H)).status, 200); assert.ok(m.q < 50 && m.rows < 600, `${p} 질의 ${m.q} 행 ${m.rows}`); }
  m = meter(); await W.default.scheduled({}, { DB: m.db, PUB, HOLD }); assert.ok(m.q < 20 && m.rows < 80000, `cron 질의 ${m.q} 행 ${m.rows}`); console.log('   하루 정리: 질의', m.q, '읽은 행', m.rows); assert.equal((await ls(c)).me.count, 9610);
});
console.log(n + '개 통과'); await mf.dispose();
