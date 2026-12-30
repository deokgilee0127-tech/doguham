// 실행: npm i miniflare 한 폴더에서  MF=<그 폴더> node _src/imghost/test/worker.test.mjs
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import assert from 'node:assert/strict'; import zlib from 'node:zlib';
const { Miniflare, convertV4MiniflareOptions } = createRequire(process.env.MF + '/')('miniflare');
const D = new URL('..', import.meta.url), TOKEN = 'test-token-test-token-test-token', SITE = 'https://tteokdogu.com';
const mf = new Miniflare(convertV4MiniflareOptions({ workers: [{ name: 'img', modules: true, scriptPath: new URL('worker.js', D).pathname, compatibilityDate: '2026-12-01', kvNamespaces: ['IMG'], d1Databases: ['DB'], bindings: { ADMIN_TOKEN: TOKEN, ORIGINS: SITE } }] }));
const db = await mf.getD1Database('DB');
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
const up = (body, c = code, h = {}) => call('/api/upload', { method: 'POST', body, headers: { 'x-code': c, origin: SITE, ...h } });
let a;
await t('올리고 다시 받으면 같은 그림, 안전한 머리말', async () => {
  const src = png(), r = await up(src, code, { 'x-name': encodeURIComponent('원피스 "1".png') }); assert.equal(r.status, 200); assert.equal(r.headers.get('access-control-allow-origin'), SITE);
  a = await r.json(); assert.equal(a.name, '원피스 1.png'); const g = await call(new URL(a.url).pathname);
  assert.deepEqual(Buffer.from(await g.arrayBuffer()), src); assert.equal(g.headers.get('content-type'), 'image/png'); assert.equal(g.headers.get('x-content-type-options'), 'nosniff'); assert.match(g.headers.get('content-security-policy'), /sandbox/); assert.match(g.headers.get('x-robots-tag'), /noindex/);
  assert.equal((await call(new URL(a.url).pathname, { method: 'HEAD' })).status, 200);
});
await t('코드가 없거나 틀리면 거절', async () => { for (const c of ['', 'abcd', 'aaaa-aaaa-aaaa-aaaa']) assert.equal((await up(png(), c)).status, 401); });
await t('대문자나 줄표 없이 넣은 코드도 됨', async () => { assert.equal((await call('/api/list', { headers: { 'x-code': code.replaceAll('-', '').toUpperCase() } })).status, 200); });
await t('SVG, HTML, 이미지인 척하는 파일 거절', async () => { for (const s of ['<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>', '<html><script>1</script>', 'GIF', '\x89PNG\r\n\x1a\nzzzz']) assert.equal((await up(Buffer.from(s, 'latin1'), code, { 'content-type': 'image/png' })).status, 415); });
await t('3MB 넘으면 거절 (길이를 숨겨도)', async () => {
  assert.equal((await up(Buffer.alloc(3000001))).status, 413);
  const s = new ReadableStream({ start(c) { for (let i = 0; i < 4; i++) c.enqueue(new Uint8Array(1e6)); c.close(); } });
  assert.equal((await call('/api/upload', { method: 'POST', body: s, duplex: 'half', headers: { 'x-code': code } })).status, 413);
});
await t('숨은 정보 제거: PNG 글자, JPG 위치 정보, 뒤에 붙인 파일', async () => {
  let r = await (await up(Buffer.concat([png([chunk('tEXt', Buffer.from('GPS\0secret'))]), Buffer.from('PK-zip-secret')]))).json();
  let b = Buffer.from(await (await call(new URL(r.url).pathname)).arrayBuffer()); assert.ok(!b.includes('secret'));
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xe0, 'JFIF\0'), seg(0xe1, 'Exif\0\0secret'), seg(0xe2, 'ICC_PROFILE'), seg(0xda, 'x'), Buffer.from([1, 2, 3, 0xff, 0xd9])]);
  r = await (await up(jpg)).json(); b = Buffer.from(await (await call(new URL(r.url).pathname)).arrayBuffer()); assert.ok(!b.includes('secret') && b.includes('ICC_PROFILE')); assert.match(r.url, /\.jpg$/);
});
await t('확장자를 바꾼 주소는 안 열림', async () => { assert.equal((await call(new URL(a.url).pathname.replace('.png', '.jpg'))).status, 404); });
await t('남의 이미지는 못 지움, 내 것은 지워짐', async () => {
  const x = await (await up(png())).json(), del = c => call('/api/delete', { method: 'POST', body: JSON.stringify({ id: x.id }), headers: { 'x-code': c } });
  assert.equal((await del(code2)).status, 404); assert.equal((await del(code)).status, 200); assert.equal((await call(new URL(x.url).pathname)).status, 404);
});
await t('셀러 용량 한도: 동시에 올려도 안 넘음', async () => {
  const rs = await Promise.all(Array.from({ length: 6 }, () => up(png([], 300000), code2))); assert.equal(rs.filter(r => r.status === 200).length, 3); assert.equal(rs.filter(r => r.status === 507).length, 3);
  const l = await (await call('/api/list', { headers: { 'x-code': code2 } })).json(); assert.equal(l.count, 3); assert.ok(l.used <= l.limit);
});
await t('하루 장수 한도: 동시에 올려도 안 넘음', async () => { const rs = await Promise.all(Array.from({ length: 12 }, () => up(png()))); assert.equal(rs.filter(r => r.status === 200).length, 4); assert.equal(rs.filter(r => r.status === 429).length, 8); });
const rep = o => call('/api/report', { method: 'POST', body: JSON.stringify(o) });
await t('저작권 신고는 접수만, 불법촬영물 신고는 바로 숨김', async () => {
  let r = await rep({ url: a.url, kind: 'copyright', memo: '내 사진' }); assert.deepEqual(await r.json(), { ok: true, hidden: false }); assert.equal((await call(new URL(a.url).pathname)).status, 200);
  r = await rep({ url: a.url, kind: 'sexual' }); assert.equal((await r.json()).hidden, true); assert.equal((await call(new URL(a.url).pathname)).status, 404);
  const l = await (await call('/api/list', { headers: { 'x-code': code } })).json(); assert.equal(l.images.find(i => i.id === a.id).state, 'hidden');
  assert.equal((await call('/api/delete', { method: 'POST', body: JSON.stringify({ id: a.id }), headers: { 'x-code': code } })).status, 404);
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
await t('묶음 이름이 목록에 나옴', async () => { const c = (await adm('code', { label: '묶음' })).code; await up(png(), c, { 'x-group': encodeURIComponent('린넨 원피스') }); assert.equal((await (await call('/api/list', { headers: { 'x-code': c } })).json()).images[0].group, '린넨 원피스'); });
await t('신고 악용: 한 셀러는 하루 3장까지만 자동으로 숨고, 되살린 이미지는 다시 안 숨음', async () => {
  const c = (await adm('code', { label: '신고' })).code, ims = []; for (let i = 0; i < 5; i++) ims.push(await (await up(png(), c)).json());
  const hid = []; for (const x of ims) hid.push((await (await rep({ url: x.url, kind: 'sexual' })).json()).hidden); assert.deepEqual(hid, [true, true, true, false, false]);
  await adm('restore', { id: ims[0].id }); assert.equal((await (await rep({ url: ims[0].url, kind: 'sexual' })).json()).hidden, false);
});
await t('숨긴 이미지는 같은 파일로 다시 못 올림', async () => { const c = (await adm('code', { label: '재업로드' })).code, f = png(), x = await (await up(f, c)).json(); await rep({ url: x.url, kind: 'sexual' }); assert.equal((await up(f, c)).status, 403); });
await t('코드가 새면 새 코드로 바꾸고 이미지는 그대로, 그만 쓰면 모두 삭제', async () => {
  const c = (await adm('code', { label: '유출' })).code, x = await (await up(png(), c)).json(), id = (await adm('codes')).find(v => v.label === '유출').id;
  const c2 = (await adm('code-rotate', { code: id })).code; assert.equal((await up(png(), c)).status, 401); assert.equal((await (await call('/api/list', { headers: { 'x-code': c2 } })).json()).count, 1); assert.equal((await call(new URL(x.url).pathname)).status, 200);
  const id2 = (await adm('codes')).find(v => v.label === '유출').id; assert.equal((await adm('code-purge', { code: id2 })).left, 0); assert.equal((await call(new URL(x.url).pathname)).status, 404);
});
const W = await import(new URL('worker.js', D)); const s2b = s => Buffer.from(s, 'latin1');
await t('JPG 뒤에 붙인 자료와 GIF 설명글 제거', async () => {
  const j = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xda, 'x'), Buffer.from([1, 0xff, 0, 0xff, 0xd0, 2]), seg(0xc4, s2b('dht\xff')), seg(0xda, 'y'), Buffer.from([3, 0xff, 0xd9])]);
  assert.deepEqual(Buffer.from(W.strip(new Uint8Array(Buffer.concat([j, s2b('GPS-secret')])), 'jpg')), j);
  const g1 = Buffer.concat([s2b('GIF89a'), Buffer.from([1, 0, 1, 0, 0x80, 0, 0, 0, 0, 0, 255, 255, 255])]), img = Buffer.from([0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x44, 1, 0]), end = Buffer.from([0x3b]);
  assert.deepEqual(Buffer.from(W.strip(new Uint8Array(Buffer.concat([g1, Buffer.from([0x21, 0xfe, 6]), s2b('secret'), Buffer.from([0]), img, end])), 'gif')), Buffer.concat([g1, img, end]));
});
await t('저장소가 고장 나도 신고는 남고, 못 지운 이미지는 목록에 남음', async () => {
  const c = (await adm('code', { label: '고장' })).code, x = await (await up(png(), c)).json(), kv = await mf.getKVNamespace('IMG');
  const env = { DB: db, ORIGINS: SITE, IMG: { getWithMetadata: (...a) => kv.getWithMetadata(...a), put: async () => { throw new Error('KV'); }, delete: async () => { throw new Error('KV'); } } }, w = (p, o, h) => W.default.fetch(new Request(B + p, { method: 'POST', body: JSON.stringify(o), headers: h }), env, { waitUntil() {} });
  const r = await w('/api/report', { url: x.url, kind: 'sexual' }, {}); assert.equal(r.status, 200); assert.equal((await adm('reports')).some(v => v.image === x.id), true);
  assert.equal((await w('/api/delete', { id: x.id }, { 'x-code': c })).status, 500); assert.equal((await (await call('/api/list', { headers: { 'x-code': c } })).json()).count, 1);
});
console.log(n + '개 통과'); await mf.dispose();
