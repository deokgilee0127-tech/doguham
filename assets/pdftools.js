/* PDF 도구 모음 엔진: 합치기(merge), 이미지→PDF(img2pdf), 나누기(split), 페이지 정리(pages), PDF→이미지(pdf2img), 글자·서명 넣기(edit)
   - 모든 처리는 브라우저 안에서. 읽기·그리기는 pdf.js(assets/pdfjs, Apache-2.0), 쓰기는 pdf-lib(assets/pdf-lib.min.js, MIT)
   - 합치기·나누기·정리·글자 넣기는 원본 PDF 내용을 그대로 복사하므로 글자 선택, 화질이 유지된다 */
(function () {
  const BASE = new URL('.', document.currentScript.src).href;
  const KO = {
    pages: '#쪽', page: '#쪽', loading: '여는 중', cantOpen: '#: 열 수 없는 파일이에요.', encrypted: '#: 비밀번호나 편집 제한이 걸린 PDF라 쓸 수 없어요. 제한을 푼 PDF로 다시 저장한 뒤 넣어 주세요.',
    working: '만드는 중 #%', done: '저장했어요.', fail: '만들지 못했어요. 파일이 크면 나눠서 해 보세요.', none: '파일을 먼저 열어 주세요.', noSel: '쪽을 하나 이상 골라 주세요.',
    up: '위로', down: '아래로', remove: '빼기', rotate: '돌리기', del: '삭제', restore: '되살리기', selAll: '모두 고르기', selNone: '모두 풀기',
    sel: '#쪽 골랐어요', total: '파일 #개, 모두 $쪽', badRange: '쪽 번호를 확인해 주세요. 예: 1-3, 5',
    text: '글자를 입력하세요', place: '페이지를 누르면 그 자리에 넣어요.', sigNeed: '서명을 먼저 그리거나 이미지를 골라 주세요.',
    sfx: { merge: '_합침', img2pdf: '', split: '_나눔', pages: '_정리', pdf2img: '', edit: '_작성' }
  };
  let pdfjsP, pdflibP;
  const pdfjs = () => pdfjsP || (pdfjsP = import(BASE + 'pdfjs/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = BASE + 'pdfjs/pdf.worker.min.mjs'; return m }));
  const pdflib = () => pdflibP || (pdflibP = new Promise((ok, no) => { if (window.PDFLib) return ok(window.PDFLib); const s = document.createElement('script'); s.src = BASE + 'pdf-lib.min.js'; s.onload = () => ok(window.PDFLib); s.onerror = no; document.head.appendChild(s) }));
  const openPdf = async bytes => (await pdfjs()).getDocument({ data: bytes.slice(0), cMapUrl: BASE + 'pdfjs/cmaps/', cMapPacked: true, standardFontDataUrl: BASE + 'pdfjs/standard_fonts/', isEvalSupported: false }).promise;
  const isPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
  const isImg = f => /^image\//.test(f.type);
  const loadImg = f => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(f) });
  const blobOf = (c, t, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), t, q));
  function exifOri(b) {
    if (b[0] !== 0xFF || b[1] !== 0xD8) return 1;
    let i = 2;
    while (i + 4 < b.length) {
      if (b[i] !== 0xFF) return 1; const mk = b[i + 1], len = b[i + 2] << 8 | b[i + 3];
      if (mk === 0xE1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) {
        const t = i + 10, le = b[t] === 0x49, g16 = o => le ? b[o] | b[o + 1] << 8 : b[o] << 8 | b[o + 1], g32 = o => le ? (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0 : (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0;
        const ifd = t + g32(t + 4), n = g16(ifd);
        for (let k = 0; k < n; k++) { const e = ifd + 2 + k * 12; if (g16(e) === 0x0112) return g16(e + 8) || 1 }
        return 1;
      }
      if (mk === 0xDA) return 1; i += 2 + len;
    }
    return 1;
  }
  async function thumb(pg, w, rot) {
    const v1 = pg.getViewport({ scale: 1, rotation: (pg.rotate + (rot || 0)) % 360 });
    const vp = pg.getViewport({ scale: w / v1.width, rotation: (pg.rotate + (rot || 0)) % 360 });
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: x, viewport: vp }).promise; return c;
  }

  window.PdfTools = function (opt) {
    const mode = opt.mode, T = Object.assign({}, KO, opt.t || {});
    const $ = id => document.getElementById(id), fmt = (s, a, b) => String(s).replace('#', a).replace('$', b);
    const msg = (t, w) => { const e = $('ptMsg'); if (e) { e.textContent = t || ''; e.classList.toggle('warn', !!w) } };
    let items = [], baseName = 'document', busy = false;
    setTimeout(() => { pdfjs().catch(() => {}); pdflib().catch(() => {}) }, 1200);

    // 파일 받기
    async function addFiles(list) {
      list = [...list]; if (!list.length || busy) return; busy = true;
      const single = mode === 'split' || mode === 'pdf2img' || mode === 'edit';
      if (single) { list = list.filter(isPdf).slice(0, 1); if (list.length) { reset(true); if ($('ptRange')) $('ptRange').value = '' } }
      if (!items.length && list.length) baseName = (list[0].name || 'document').replace(/\.[^.]+$/, '') || 'document';
      $('ptDrop').hidden = true; $('ptWork').hidden = false; msg(T.loading + '...');
      for (const f of list) {
        try {
          if (isPdf(f) && mode !== 'img2pdf') await addPdf(f);
          else if (isImg(f) && (mode === 'merge' || mode === 'img2pdf' || mode === 'pages')) await addImgFile(f);
          else msg(fmt(T.cantOpen, f.name), true);
        } catch (e) { msg(fmt(e && e.enc ? T.encrypted : T.cantOpen, f.name), true) }
      }
      busy = false; if (!items.length) { $('ptDrop').hidden = false; $('ptWork').hidden = true } else if ($('ptMsg').textContent.endsWith('...')) msg(mode === 'edit' ? T.place : '');
      draw();
    }
    async function addPdf(f) {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const L = await pdflib();
      try { await L.PDFDocument.load(bytes, { updateMetadata: false }) } catch (e) { if (/encrypt/i.test(e && e.message)) throw { enc: 1 }; throw e }
      const doc = await openPdf(bytes);
      const it = { kind: 'pdf', name: f.name, bytes, doc, n: doc.numPages };
      if (mode === 'merge') { it.th = await thumb(await doc.getPage(1), 120); items.push(it); return }
      for (let i = 1; i <= doc.numPages; i++) {
        const pg = await doc.getPage(i);
        items.push({ kind: 'page', src: it, i, pg, rot: 0, on: mode !== 'split' && mode !== 'pdf2img' ? true : false, del: false, add: [] });
        if (i % 8 === 0 && mode !== 'edit') { draw(); await new Promise(r => setTimeout(r)) }
      }
    }
    async function addImgFile(f) {
      const im = await loadImg(f);
      const c = document.createElement('canvas'), k = 120 / Math.max(im.naturalWidth, im.naturalHeight); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const it = { kind: 'img', name: f.name, file: f, im, th: c, th0: c, n: 1, rot: 0, del: false };
      if (mode === 'pages') { it.kind = 'page'; it.img = it; it.add = [] }
      items.push(it);
    }
    function reset(keep) { items = []; $('ptList').innerHTML = ''; if (!keep) { $('ptWork').hidden = true; $('ptDrop').hidden = false; msg(''); $('ptFile').value = '' } }

    // 목록 그리기
    let dragI = -1;
    function draw() {
      const ul = $('ptList'); ul.innerHTML = '';
      if (mode === 'merge' || mode === 'img2pdf') {
        items.forEach((it, i) => {
          const li = document.createElement('li'); li.className = 'fi'; li.draggable = true;
          const th = it.th; th.className = 'th'; th.style.transform = it.rot ? `rotate(${it.rot}deg)` : '';
          const tx = document.createElement('div'); tx.className = 'nm'; tx.innerHTML = '<b></b><span></span>';
          tx.firstChild.textContent = it.name; tx.lastChild.textContent = it.kind === 'pdf' ? fmt(T.pages, it.n) : (it.im.naturalWidth + ' × ' + it.im.naturalHeight);
          const acts = document.createElement('div'); acts.className = 'acts';
          acts.append(btn(T.up, () => mv(i, -1), i === 0), btn(T.down, () => mv(i, 1), i === items.length - 1));
          if (it.kind === 'img') acts.append(btn(T.rotate, () => { it.rot = (it.rot + 90) % 360; draw() }));
          acts.append(btn(T.remove, () => { items.splice(i, 1); items.length ? draw() : reset() }));
          li.append(th, tx, acts); dnd(li, i); ul.append(li);
        });
        const n = items.reduce((a, it) => a + it.n, 0);
        $('ptInfo').textContent = T.total.replace('#', items.length).replace('$', n);
      } else {
        items.forEach((it, i) => {
          const li = document.createElement('li'); li.className = 'pgi' + (it.on ? ' on' : '') + (it.del ? ' del' : ''); li.draggable = mode === 'pages';
          const box = document.createElement('div'); box.className = 'pth';
          if (!it.th || it.thRot !== it.rot) { it.thRot = it.rot; it.th = null; (async () => { it.th = it.img ? rotC(it.img.th0, it.rot) : await thumb(it.pg, 180, it.rot); draw1(it) })() }
          if (it.th) box.append(it.th);
          const lab = document.createElement('span'); lab.className = 'pn'; lab.textContent = i + 1;
          li.append(box, lab); it.li = li;
          if (mode === 'pages') {
            const acts = document.createElement('div'); acts.className = 'acts';
            acts.append(btn('←', () => mv(i, -1), i === 0), btn(T.rotate, () => { it.rot = (it.rot + 90) % 360; draw() }), btn(it.del ? T.restore : T.del, () => { it.del = !it.del; draw() }), btn('→', () => mv(i, 1), i === items.length - 1));
            li.append(acts); dnd(li, i);
          } else if (mode === 'split' || mode === 'pdf2img') {
            li.onclick = () => { it.on = !it.on; li.classList.toggle('on', it.on); if ($('ptRange')) $('ptRange').value = ''; count() };
          }
          ul.append(li);
        });
        count();
      }
    }
    function draw1(it) { if (it.li && it.th) { const b = it.li.querySelector('.pth'); b.innerHTML = ''; b.append(it.th) } }
    function rotC(src, r) { if (!r) return src; const c = document.createElement('canvas'); const s = r % 180 ? [src.height, src.width] : [src.width, src.height]; c.width = s[0]; c.height = s[1]; const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(r * Math.PI / 180); x.drawImage(src, -src.width / 2, -src.height / 2); return c }
    function count() {
      const e = $('ptInfo'); if (!e) return;
      if (mode === 'pages') { const k = items.filter(i => !i.del).length; e.textContent = fmt(T.pages, k) }
      else if (mode === 'split' || mode === 'pdf2img') e.textContent = fmt(T.sel, items.filter(i => i.on).length);
    }
    function btn(t, fn, dis) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = t; b.disabled = !!dis; b.onclick = e => { e.stopPropagation(); fn() }; return b }
    function mv(i, d) { const j = i + d; if (j < 0 || j >= items.length) return;[items[i], items[j]] = [items[j], items[i]]; draw() }
    function dnd(li, i) {
      li.addEventListener('dragstart', e => { dragI = i; li.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'x') } catch { } });
      li.addEventListener('dragend', () => { li.classList.remove('drag'); setTimeout(() => { dragI = -1 }, 0) });
      li.addEventListener('dragover', e => { if (dragI >= 0) { e.preventDefault(); e.stopPropagation() } });
      li.addEventListener('drop', e => { if (dragI < 0) return; e.preventDefault(); e.stopPropagation(); const [m] = items.splice(dragI, 1); items.splice(i, 0, m); dragI = -1; draw() });
    }

    // 쪽 범위 "1-3, 5"
    function parseRange(s, n) {
      const out = new Set(); s = s.replace(/\s/g, ''); if (!s) return null;
      for (const part of s.split(/[,，]/)) {
        if (!part) continue; const m = part.match(/^(\d+)(?:[-~](\d*))?$/); if (!m) return null;
        const a = +m[1], b = m[2] === undefined ? a : (m[2] === '' ? n : +m[2]);
        if (a < 1 || b > n || a > b) return null; for (let k = a; k <= b; k++) out.add(k);
      }
      return [...out].sort((x, y) => x - y);
    }

    async function imgBytes(it, L, doc) {
      // 회전 반영, JPG/PNG는 그대로, 그 밖의 형식은 PNG로
      let f = it.file, type = f.type;
      const ori = /jpe?g/.test(type) ? exifOri(new Uint8Array(await f.slice(0, 131072).arrayBuffer())) : 1;
      if (it.rot || ori > 1 || !/jpe?g|png/.test(type)) {
        const im = it.im, c = document.createElement('canvas'); const s = it.rot % 180 ? [im.naturalHeight, im.naturalWidth] : [im.naturalWidth, im.naturalHeight];
        c.width = s[0]; c.height = s[1]; const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(it.rot * Math.PI / 180); x.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight / 2);
        const jpg = /jpe?g/.test(type); f = await blobOf(c, jpg ? 'image/jpeg' : 'image/png', 0.92); type = jpg ? 'image/jpeg' : 'image/png';
      }
      const b = new Uint8Array(await f.arrayBuffer());
      return /jpe?g/.test(type) ? doc.embedJpg(b) : doc.embedPng(b);
    }
    function pageSize() { const s = $('ptSize') && $('ptSize').querySelector('[aria-pressed=true]'); return s ? s.dataset.v : 'fit' }
    async function addImagePage(doc, it, L) {
      const img = await imgBytes(it, L, doc), w = img.width, h = img.height, sz = pageSize();
      if (sz === 'orig') { const k = Math.min(0.75, 1190 / Math.max(w, h)), pw = w * k, ph = h * k; const p = doc.addPage([pw, ph]); p.drawImage(img, { x: 0, y: 0, width: pw, height: ph }); return }
      const land = w > h, PW = land ? 841.89 : 595.28, PH = land ? 595.28 : 841.89, m = 24, k = Math.min((PW - m * 2) / w, (PH - m * 2) / h, 0.75);
      const p = doc.addPage([PW, PH]); p.drawImage(img, { x: (PW - w * k) / 2, y: (PH - h * k) / 2, width: w * k, height: h * k });
    }

    async function save() {
      if (!items.length) { msg(T.none, true); return }
      const sb = $('ptSave'); sb.disabled = true; msg(fmt(T.working, 0));
      try {
        const L = await pdflib(), name = baseName + (T.sfx[mode] || '');
        if (mode === 'merge' || mode === 'img2pdf') {
          const out = await L.PDFDocument.create();
          for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (it.kind === 'pdf') { const src = await L.PDFDocument.load(it.bytes); (await out.copyPages(src, src.getPageIndices())).forEach(p => out.addPage(p)) }
            else await addImagePage(out, it, L);
            msg(fmt(T.working, Math.round((i + 1) / items.length * 100)));
          }
          await Site.save(new Blob([await out.save()], { type: 'application/pdf' }), (mode === 'img2pdf' ? baseName : name) + '.pdf');
        } else if (mode === 'pages') {
          const out = await L.PDFDocument.create(), cache = new Map();
          const keep = items.filter(i => !i.del); if (!keep.length) throw 0;
          for (const it of keep) {
            if (it.img) { await addImagePage(out, it.img, L); continue }
            let src = cache.get(it.src); if (!src) { src = await L.PDFDocument.load(it.src.bytes); cache.set(it.src, src) }
            const [p] = await out.copyPages(src, [it.i - 1]); p.setRotation(L.degrees(((p.getRotation().angle || 0) + it.rot) % 360)); out.addPage(p);
          }
          await Site.save(new Blob([await out.save()], { type: 'application/pdf' }), name + '.pdf');
        } else if (mode === 'split') {
          const n = items.length, how = $('ptHow').querySelector('[aria-pressed=true]').dataset.v;
          let sel = items.map((it, k) => it.on ? k + 1 : 0).filter(Boolean);
          const rs = $('ptRange').value.trim(); if (rs) { const r = parseRange(rs, n); if (!r) { msg(T.badRange, true); sb.disabled = false; return } sel = r }
          const src = await L.PDFDocument.load(items[0].src.bytes);
          const mk = async idx => { const d = await L.PDFDocument.create(); (await d.copyPages(src, idx.map(k => k - 1))).forEach(p => d.addPage(p)); return new Blob([await d.save()], { type: 'application/pdf' }) };
          if (how === 'every') {
            const k = Math.max(1, +$('ptEvery').value || 1), parts = [];
            for (let a = 1; a <= n; a += k) { const idx = []; for (let b = a; b < Math.min(n + 1, a + k); b++) idx.push(b); parts.push({ name: `${name}-${a}-${idx[idx.length - 1]}.pdf`, blob: await mk(idx) }); msg(fmt(T.working, Math.round(a / n * 100))) }
            await Site.zip(parts, name);
          } else {
            if (!sel.length) { msg(T.noSel, true); sb.disabled = false; return }
            if (how === 'one') await Site.save(await mk(sel), `${name}.pdf`);
            else { const parts = []; for (const k of sel) { parts.push({ name: `${name}-${String(k).padStart(3, '0')}.pdf`, blob: await mk([k]) }); msg(fmt(T.working, Math.round(parts.length / sel.length * 100))) } parts.length === 1 ? await Site.save(parts[0].blob, parts[0].name) : await Site.zip(parts, name) }
          }
        } else if (mode === 'pdf2img') {
          let sel = items.filter(i => i.on); if (!sel.length) sel = items;
          const f = $('ptFmt').querySelector('[aria-pressed=true]').dataset.v, dpi = +$('ptQ').querySelector('[aria-pressed=true]').dataset.v, parts = [];
          for (let k = 0; k < sel.length; k++) {
            const it = sel[k], v1 = it.pg.getViewport({ scale: 1 }), c = await thumb(it.pg, Math.round(v1.width * dpi / 72));
            parts.push({ name: `${baseName}-${String(it.i).padStart(3, '0')}.${f}`, blob: await blobOf(c, f === 'png' ? 'image/png' : 'image/jpeg', 0.92) }); c.width = c.height = 1;
            msg(fmt(T.working, Math.round((k + 1) / sel.length * 100)));
          }
          parts.length === 1 ? await Site.save(parts[0].blob, parts[0].name) : await Site.zip(parts, baseName);
        } else if (mode === 'edit') await saveEdit(L, name);
        msg(T.done);
      } catch (e) { console.error(e); msg(T.fail, true) }
      sb.disabled = false;
    }

    /* ---------- 글자·서명 넣기 ---------- */
    let tool = 'text', sigData = null, selEl = null, tFs = 12;
    function editView() {
      const box = $('ptList'); box.innerHTML = '';
      items.forEach(it => {
        const li = document.createElement('li'); li.className = 'epg';
        const wrap = document.createElement('div'); wrap.className = 'ew';
        const v1 = it.pg.getViewport({ scale: 1 }); wrap.style.aspectRatio = v1.width + ' / ' + v1.height; it.vw = v1.width; it.vh = v1.height;
        const cv = document.createElement('canvas'); wrap.append(cv); li.append(wrap); box.append(li); it.wrap = wrap;
        (async () => { const c = await thumb(it.pg, Math.min(1600, (wrap.clientWidth || 800) * Math.min(2, devicePixelRatio || 1))); cv.width = c.width; cv.height = c.height; cv.getContext('2d').drawImage(c, 0, 0) })();
        wrap.addEventListener('click', e => {
          if (e.target !== cv) return;
          const r = wrap.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          addItem(it, x, y);
        });
        it.add.forEach(a => mount(it, a));
      });
    }
    function today() { const d = new Date(); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.` }
    function addItem(it, x, y) {
      let a;
      const col = $('ptColor').value, fs = tFs;
      if (tool === 'text' || tool === 'date') a = { t: 'text', x, y, s: tool === 'date' ? today() : '', fs, col };
      else if (tool === 'check') a = { t: 'text', x, y, s: '✓', fs: fs * 1.3, col };
      else if (tool === 'sig') { if (!sigData) { msg(T.sigNeed, true); openSig(); return } a = { t: 'img', x, y, src: sigData.url, ar: sigData.ar, w: 0.25 } }
      it.add.push(a); const el = mount(it, a);
      if (a.t === 'text') { const ed = el.querySelector('.tx'); ed.focus(); const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r) }
      pick(el);
    }
    function mount(it, a) {
      const el = document.createElement('div'); el.className = 'it'; el._a = a; el._p = it;
      if (a.t === 'text') {
        const tx = document.createElement('div'); tx.className = 'tx'; tx.contentEditable = 'true'; tx.spellcheck = false; tx.textContent = a.s; tx.dataset.ph = T.text;
        tx.addEventListener('input', () => { a.s = tx.innerText.replace(/\n$/, '') });
        el.append(tx);
      } else { const im = document.createElement('img'); im.src = a.src; im.alt = ''; im.draggable = false; el.append(im) }
      const h = document.createElement('i'); h.className = 'mv'; h.title = '옮기기'; el.append(h);
      const x = document.createElement('button'); x.type = 'button'; x.className = 'rm'; x.textContent = '×'; x.onclick = e => { e.stopPropagation(); it.add.splice(it.add.indexOf(a), 1); el.remove(); selEl = null };
      el.append(x);
      it.wrap.append(el); place(el);
      let st = null;
      const down = e => { if (e.target === x) return; pick(el); if (e.target.classList.contains('tx') && document.activeElement === e.target) return; e.preventDefault(); el.setPointerCapture(e.pointerId); const r = it.wrap.getBoundingClientRect(); st = { r, ox: e.clientX - r.left - a.x * r.width, oy: e.clientY - r.top - a.y * r.height, moved: false, tx: e.target.classList.contains('tx') ? e.target : null } };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointermove', e => { if (!st) return; const r = st.r; a.x = Math.max(0, Math.min(0.98, (e.clientX - r.left - st.ox) / r.width)); a.y = Math.max(0, Math.min(0.98, (e.clientY - r.top - st.oy) / r.height)); st.moved = true; place(el) });
      el.addEventListener('pointerup', () => { if (st && !st.moved && st.tx) st.tx.focus(); st = null });
      return el;
    }
    function place(el) {
      const a = el._a, it = el._p, W = it.wrap.clientWidth || 1;
      el.style.left = a.x * 100 + '%'; el.style.top = a.y * 100 + '%';
      if (a.t === 'text') { const tx = el.querySelector('.tx'); tx.style.fontSize = (a.fs * W / it.vw) + 'px'; tx.style.color = a.col }
      else el.style.width = a.w * 100 + '%';
    }
    function pick(el) { if (selEl && selEl !== el) selEl.classList.remove('sel'); selEl = el; el.classList.add('sel'); const a = el._a; if (a.t === 'text') { $('ptFs').value = Math.round(a.fs); $('ptColor').value = a.col } else $('ptFs').value = Math.round(a.w * 100) }
    function propChange() { if (!selEl || selEl._a.t === 'text') tFs = +$('ptFs').value; if (!selEl) return; const a = selEl._a; if (a.t === 'text') { a.fs = +$('ptFs').value; a.col = $('ptColor').value } else a.w = Math.max(0.03, +$('ptFs').value / 100); place(selEl) }
    function textPng(a, scale) {
      const lines = (a.s || '').split('\n'), fs = a.fs * scale, font = `500 ${fs}px "IBM Plex Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
      const m = document.createElement('canvas').getContext('2d'); m.font = font;
      const w = Math.ceil(Math.max(1, ...lines.map(l => m.measureText(l).width))) + 4, lh = fs * 1.35, h = Math.ceil(lh * lines.length) + 2;
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.font = font; x.fillStyle = a.col; x.textBaseline = 'top';
      lines.forEach((l, i) => x.fillText(l, 2, i * lh + fs * 0.12)); return c;
    }
    async function saveEdit(L, name) {
      const it0 = items[0], src = await L.PDFDocument.load(it0.src.bytes), pages = src.getPages(), S = 4;
      for (const it of items) {
        const page = pages[it.i - 1], vp = it.pg.getViewport({ scale: 1 }), rot = it.pg.rotate || 0;
        for (const a of it.add) {
          let png, wPt, hPt;
          if (a.t === 'text') { if (!a.s.trim()) continue; const c = textPng(a, S); png = await src.embedPng(new Uint8Array(await (await blobOf(c, 'image/png')).arrayBuffer())); wPt = c.width / S; hPt = c.height / S }
          else { png = await src.embedPng(new Uint8Array(await (await fetch(a.src)).arrayBuffer())); wPt = a.w * it.vw; hPt = wPt / a.ar }
          // 화면 기준 왼쪽 아래 모서리를 PDF 좌표로, 페이지 회전만큼 그림도 돌린다
          const dx = a.x * it.vw, dy = a.y * it.vh + (a.t === 'text' ? 0 : 0);
          const [px, py] = vp.convertToPdfPoint(dx, dy + hPt);
          page.drawImage(png, { x: px, y: py, width: wPt, height: hPt, rotate: L.degrees(rot) });
        }
      }
      await Site.save(new Blob([await src.save()], { type: 'application/pdf' }), name + '.pdf');
    }
    // 서명 그리기
    function openSig() { $('ptSig').hidden = false; sizePad() }
    let strokes = [], cur = null, pctx;
    function sizePad() { const p = $('ptPad'), r = p.getBoundingClientRect(), d = Math.max(3, devicePixelRatio || 1); p.width = Math.round(r.width * d); p.height = Math.round(r.height * d); redrawPad() }
    function redrawPad() { const p = $('ptPad'), d = Math.max(3, devicePixelRatio || 1); pctx = p.getContext('2d'); pctx.clearRect(0, 0, p.width, p.height); pctx.lineCap = pctx.lineJoin = 'round'; pctx.strokeStyle = $('ptColor').value; for (const s of strokes) { pctx.lineWidth = 3.2 * d; pctx.beginPath(); s.forEach(([x, y], i) => i ? pctx.lineTo(x * d, y * d) : pctx.moveTo(x * d, y * d)); if (s.length === 1) pctx.lineTo(s[0][0] * d + .1, s[0][1] * d); pctx.stroke() } }
    function trimCanvas(c) {
      const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
      for (let y = 0; y < c.height; y++)for (let xx = 0; xx < c.width; xx++)if (d[(y * c.width + xx) * 4 + 3] > 8) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y }
      if (x1 < 0) return null; const o = document.createElement('canvas'); o.width = x1 - x0 + 9; o.height = y1 - y0 + 9; o.getContext('2d').drawImage(c, x0 - 4, y0 - 4, o.width, o.height, 0, 0, o.width, o.height); return o;
    }

    // 묶기
    const segs = ['ptHow', 'ptFmt', 'ptQ', 'ptSize', 'ptTool'];
    segs.forEach(id => { const s = $(id); if (s) s.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of s.children) x.setAttribute('aria-pressed', String(x === b)); if (id === 'ptTool') { tool = b.dataset.v; if (selEl) { selEl.classList.remove('sel'); selEl = null } $('ptFs').value = tFs; if (tool === 'sig' && !sigData) openSig() } if (id === 'ptHow') $('ptEveryRow').hidden = b.dataset.v !== 'every' }) });
    $('ptSave').onclick = save;
    if ($('ptReset')) $('ptReset').onclick = () => reset();
    if ($('ptAdd')) $('ptAdd').onclick = () => $('ptFile').click();
    if ($('ptAll')) $('ptAll').onclick = () => { const v = !items.every(i => i.on); items.forEach(i => i.on = v); if ($('ptRange')) $('ptRange').value = ''; draw() };
    if ($('ptRange')) $('ptRange').addEventListener('input', () => { const r = parseRange($('ptRange').value, items.length); if (r) { items.forEach((it, k) => it.on = r.includes(k + 1)); items.forEach(it => it.li && it.li.classList.toggle('on', it.on)); count() } });
    if (mode === 'edit') {
      draw = () => { if (items.length) editView() };
      $('ptFs').addEventListener('input', propChange); $('ptColor').addEventListener('input', () => { propChange(); redrawPad() });
      const p = $('ptPad'); const pos = e => { const r = p.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
      p.addEventListener('pointerdown', e => { e.preventDefault(); p.setPointerCapture(e.pointerId); cur = [pos(e)]; strokes.push(cur); redrawPad() });
      p.addEventListener('pointermove', e => { if (cur) { cur.push(pos(e)); redrawPad() } });
      p.addEventListener('pointerup', () => cur = null);
      $('ptSigClr').onclick = () => { strokes = []; redrawPad() };
      $('ptSigNo').onclick = () => { $('ptSig').hidden = true };
      $('ptSigOk').onclick = () => { const t = trimCanvas($('ptPad')); if (!t) return; sigData = { url: t.toDataURL('image/png'), ar: t.width / t.height }; $('ptSig').hidden = true; tool = 'sig'; for (const x of $('ptTool').children) x.setAttribute('aria-pressed', String(x.dataset.v === 'sig')); msg(T.place) };
      $('ptSigFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; const im = await loadImg(f); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); sigData = { url: c.toDataURL('image/png'), ar: c.width / c.height }; $('ptSig').hidden = true; tool = 'sig'; for (const x of $('ptTool').children) x.setAttribute('aria-pressed', String(x.dataset.v === 'sig')); msg(T.place) };
      addEventListener('keydown', e => { if ((e.key === 'Delete') && selEl && !e.target.isContentEditable && !/INPUT/.test(e.target.tagName)) selEl.querySelector('.rm').click() });
      let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => items.forEach(it => it.wrap && it.wrap.querySelectorAll('.it').forEach(place)), 200) });
    }
    // 파일 넣기
    const dr = $('ptDrop');
    $('ptFile').onchange = e => { addFiles(e.target.files).then(() => { e.target.value = '' }) };
    dr.addEventListener('click', e => { if (e.target.tagName !== 'INPUT') $('ptFile').click() });
    dr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('ptFile').click() } });
    document.addEventListener('dragover', e => { if (dragI < 0) { e.preventDefault(); dr.classList.add('on') } });
    document.addEventListener('dragleave', e => { if (e.target === document.documentElement) dr.classList.remove('on') });
    document.addEventListener('drop', e => { if (dragI >= 0) return; e.preventDefault(); dr.classList.remove('on'); if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files) });
    addEventListener('paste', e => { if (e.target.isContentEditable || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const fs = [...((e.clipboardData || {}).items || [])].filter(i => i.kind === 'file').map(i => i.getAsFile()).filter(Boolean); if (fs.length) addFiles(fs) });
  };
})();
