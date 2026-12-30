/* PDF·이미지 가리기 엔진 (한국어 /pdf-mask/, 다국어 /<lang>/redact-pdf/ 공용)
   - 파일은 브라우저 안에서만 연다. pdf.js(Apache-2.0)는 assets/pdfjs/ 에 둔다.
   - 저장할 때 모든 페이지를 그림으로 다시 그려서 PDF를 새로 만든다.
     원본의 글자, 링크, 메타데이터는 하나도 옮기지 않으므로 가린 글자는 복사·검색으로 되살릴 수 없다.
   - 상자 좌표는 페이지 크기 대비 0~1 비율로 저장한다(미리보기와 저장 해상도가 달라도 같은 자리). */
(function () {
  const BASE = new URL('.', document.currentScript.src).href;
  const KO = {
    page: '# / $쪽', include: '저장에 넣기', loading: '여는 중', rendering: '#쪽 그리는 중',
    pw: '비밀번호가 걸린 PDF예요. 비밀번호를 넣어 주세요.', pwBad: '비밀번호가 맞지 않아요. 다시 넣어 주세요.',
    cantOpen: '#: 열 수 없는 파일이에요. PDF, JPG, PNG, WEBP만 열 수 있어요.', tooMany: '페이지가 너무 많아요. 앞쪽 #쪽까지만 열었어요.',
    found: '# 곳을 찾아 가렸어요. 빠진 곳이 없는지 꼭 눈으로 확인해 주세요.', none: '찾지 못했어요. 글자가 그림으로 된 페이지(스캔본, 사진)는 직접 상자를 그려 주세요.',
    noText: '글자 정보가 없는 페이지가 #쪽 있어요(스캔본이나 사진). 그 페이지는 직접 상자를 그려 주세요.',
    pick: '찾을 항목을 하나 이상 고르거나 찾을 글자를 넣어 주세요.',
    saving: '저장 중 # / $쪽', saved: '저장했어요. 가린 부분은 그림으로 합쳐져서 되살릴 수 없어요.', noPage: '저장할 페이지가 없어요. 저장에 넣기를 하나 이상 켜 주세요.',
    boxes: '가린 곳 #개', suffix: '_가림', fail: '저장하지 못했어요. 화질을 낮추거나 페이지를 나눠서 다시 해 보세요.',
    selHint: '상자를 눌러 고르면 지우거나 옮길 수 있어요.'
  };
  window.Redact = function (opt) {
    opt = opt || {};
    const T = Object.assign({}, KO, opt.t || {});
    const PRESETS = opt.presets || [];
    const $ = id => document.getElementById(id);
    const fmt = (s, a, b) => s.replace('#', a).replace('$', b);
    const MAXP = 500; let trunc = '';
    let pages = [], style = 'black', mode = 'draw', sel = null, hist = [], baseName = 'document', lib = null, busy = false;

    function loadLib() {
      if (!lib) lib = import(BASE + 'pdfjs/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = BASE + 'pdfjs/pdf.worker.min.mjs'; return m });
      return lib;
    }
    // 첫 화면이 뜬 뒤 미리 받아 둔다 (파일을 고르자마자 열리게)
    setTimeout(() => loadLib().catch(() => {}), 1500);

    const msg = (t, warn) => { const el = $('rdMsg'); el.textContent = t || ''; el.classList.toggle('warn', !!warn) };

    function askPw(bad) {
      return new Promise(res => {
        const box = $('rdPw'), inp = $('rdPwIn');
        $('rdPwT').textContent = bad ? T.pwBad : T.pw; box.hidden = false; inp.value = ''; inp.focus();
        const done = v => { box.hidden = true; $('rdPwOk').onclick = $('rdPwNo').onclick = inp.onkeydown = null; res(v) };
        $('rdPwOk').onclick = () => done(inp.value);
        $('rdPwNo').onclick = () => done(null);
        inp.onkeydown = e => { if (e.key === 'Enter') done(inp.value) };
      });
    }

    async function openFiles(list) {
      list = [...list];
      if (!list.length || busy) return;
      busy = true;
      if (!pages.length) baseName = (list[0].name || 'document').replace(/\.[^.]+$/, '') || 'document';
      $('rdDrop').hidden = true; $('rdWork').hidden = false;
      for (const f of list) {
        try {
          if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) await addPdf(f);
          else if (/^image\//.test(f.type)) await addImg(f);
          else msg(fmt(T.cantOpen, f.name), true);
        } catch (e) { if (e && e.name !== 'Cancel') msg(fmt(T.cantOpen, f.name), true) }
      }
      busy = false;
      if (!pages.length) { $('rdDrop').hidden = false; $('rdWork').hidden = true; }
      count();
    }

    async function addPdf(f) {
      msg(T.loading + '...');
      const L = await loadLib();
      const task = L.getDocument({ data: new Uint8Array(await f.arrayBuffer()), cMapUrl: BASE + 'pdfjs/cmaps/', cMapPacked: true, standardFontDataUrl: BASE + 'pdfjs/standard_fonts/', isEvalSupported: false });
      task.onPassword = (cb, reason) => askPw(reason === 2).then(pw => { if (pw == null) { task.destroy() } else cb(pw) });
      let pdf;
      try { pdf = await task.promise } catch (e) { if (/destroy/i.test(String(e && e.message))) { msg(''); throw { name: 'Cancel' } } throw e }
      const n = Math.min(pdf.numPages, MAXP - pages.length);
      let noText = 0;
      for (let i = 1; i <= n; i++) {
        msg(fmt(T.rendering, i));
        const pg = await pdf.getPage(i), vp = pg.getViewport({ scale: 1 });
        const p = { kind: 'pdf', pg, w: vp.width, h: vp.height, boxes: [], on: true };
        try { p.text = await textOf(L, pg, vp) } catch { p.text = { s: '', m: [] } }
        if (!p.text.s.trim()) noText++;
        addPage(p);
      }
      if (pdf.numPages > n) { trunc = fmt(T.tooMany, n); msg(trunc, true) }
      else msg(noText ? fmt(T.noText, noText) : T.selHint, !!noText);
    }

    async function addImg(f) {
      if (pages.length >= MAXP) return;
      const url = URL.createObjectURL(f);
      const img = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = url });
      addPage({ kind: 'img', img, w: img.naturalWidth, h: img.naturalHeight, boxes: [], on: true, text: { s: '', m: [] } });
      msg(T.selHint);
    }

    // 글자 위치: 공백을 뺀 글자열 s 와, 글자마다 [x0,y0,x1,y1] (0~1) 를 담은 m
    async function textOf(L, pg, vp) {
      const tc = await pg.getTextContent();
      const mc = (textOf.c || (textOf.c = document.createElement('canvas').getContext('2d')));
      let s = '', m = [];
      for (const it of tc.items) {
        if (!it.str) { if (it.hasEOL) { s += '\n'; m.push(null) } continue }
        const t = L.Util.transform(vp.transform, it.transform);
        const len = it.str.length, ux = t[0], uy = t[1], un = Math.hypot(ux, uy) || 1, wd = it.width * vp.scale;
        // 글자마다 폭이 다르다(한글은 넓고 숫자는 좁다): 비슷한 글꼴로 재서 전체 폭에 맞게 나눈다
        const st = tc.styles[it.fontName] || {};
        mc.font = '100px ' + (st.fontFamily || 'sans-serif');
        const cw = [...it.str].map(ch => mc.measureText(ch).width || 50);
        const chars = [...it.str], tot = cw.reduce((a, b) => a + b, 0) || 1;
        const ex = ux / un * wd / tot, ey = uy / un * wd / tot, vx = t[2], vy = t[3];
        let acc = 0;
        for (let k = 0; k < chars.length; k++) {
          const ch = chars[k], w = cw[k], ax = t[4] + ex * acc, ay = t[5] + ey * acc; acc += w;
          if (/\s/.test(ch)) continue;
          const dx = ex * w, dy = ey * w;
          const xs = [], ys = [];
          for (const [a, b] of [[0, -0.22], [1, -0.22], [0, 1.0], [1, 1.0]]) { xs.push(ax + dx * a + vx * b); ys.push(ay + dy * a + vy * b) }
          s += ch; m.push([Math.min(...xs) / vp.width, Math.min(...ys) / vp.height, Math.max(...xs) / vp.width, Math.max(...ys) / vp.height]);
        }
        if (it.hasEOL) { s += '\n'; m.push(null) }
      }
      try {
        for (const a of await pg.getAnnotations()) {
          const v = typeof a.fieldValue === 'string' ? a.fieldValue.replace(/\s+/g, '') : '';
          if (!v || !a.rect) continue;
          const [x0, y0, x1, y1] = vp.convertToViewportRectangle(a.rect);
          const l = Math.min(x0, x1), t = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
          s += '\n'; m.push(null);
          // 입력칸 안 글자 위치는 알 수 없어서, 찾으면 입력칸 전체를 가린다
          for (let k = 0; k < v.length; k++) { s += v[k]; m.push([l / vp.width, t / vp.height, (l + w) / vp.width, (t + h) / vp.height]) }
          s += '\n'; m.push(null);
        }
      } catch {}
      return { s, m };
    }

    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { const p = pages.find(q => q.cv === e.target); if (p) render(p) } }, { rootMargin: '800px 0px' }) : null;

    function addPage(p) {
      pages.push(p);
      const fig = document.createElement('figure'); fig.className = 'pg';
      const bar = document.createElement('div'); bar.className = 'pgbar';
      const lab = document.createElement('span'); lab.className = 'pgn';
      const chk = document.createElement('label'); chk.className = 'chk';
      chk.innerHTML = '<input type="checkbox" checked> <span></span>'; chk.lastChild.textContent = T.include;
      chk.firstChild.onchange = e => { p.on = e.target.checked; fig.classList.toggle('off', !p.on); count() };
      bar.append(lab, chk);
      const cv = document.createElement('canvas'); cv.width = 10; cv.height = Math.round(10 * p.h / p.w);
      cv.style.aspectRatio = p.w + ' / ' + p.h;
      fig.append(bar, cv); $('rdPages').append(fig);
      p.cv = cv; p.fig = fig; p.lab = lab;
      bindCanvas(p);
      pages.forEach((q, i) => q.lab.textContent = fmt(T.page, i + 1, pages.length));
      if (io) io.observe(cv); else render(p);
    }

    async function render(p) {
      const cssW = p.cv.clientWidth || 800;
      const W = Math.round(Math.min(1600, cssW * Math.min(2, window.devicePixelRatio || 1)));
      if (p.base && p.base.width >= W * 0.9) return;
      if (p.rendering) return; p.rendering = true;
      const H = Math.round(W * p.h / p.w);
      const c = await drawSource(p, W, H);
      p.base = c; p.rendering = false;
      p.cv.width = W; p.cv.height = H; draw(p);
    }

    // 원본 페이지를 W×H 캔버스에 그린다 (흰 바탕)
    async function drawSource(p, W, H) {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
      if (p.kind === 'pdf') {
        await p.pg.render({ canvasContext: x, viewport: p.pg.getViewport({ scale: W / p.w }), background: '#ffffff' }).promise;
      } else x.drawImage(p.img, 0, 0, W, H);
      return c;
    }

    function paint(x, src, boxes, W, H) {
      for (const b of boxes) {
        const rx = Math.round(b.x * W), ry = Math.round(b.y * H), rw = Math.max(1, Math.round(b.w * W)), rh = Math.max(1, Math.round(b.h * H));
        if (b.t === 'mosaic') {
          const blk = Math.max(6, Math.round(Math.max(rh / 2.2, W / 110)));
          const tw = Math.max(1, Math.ceil(rw / blk)), th = Math.max(1, Math.ceil(rh / blk));
          const tc = document.createElement('canvas'); tc.width = tw; tc.height = th;
          const tx = tc.getContext('2d'); tx.imageSmoothingEnabled = true; tx.imageSmoothingQuality = 'high';
          tx.drawImage(src, rx, ry, rw, rh, 0, 0, tw, th);
          x.save(); x.imageSmoothingEnabled = false; x.drawImage(tc, 0, 0, tw, th, rx, ry, rw, rh); x.restore();
        } else { x.fillStyle = b.t === 'white' ? '#ffffff' : '#000000'; x.fillRect(rx, ry, rw, rh) }
      }
    }

    function draw(p) {
      if (!p.base) return;
      const x = p.cv.getContext('2d'), W = p.cv.width, H = p.cv.height;
      x.drawImage(p.base, 0, 0);
      paint(x, p.base, p.boxes, W, H);
      const lw = Math.max(2, W / 400);
      for (const b of p.boxes) {
        const on = sel && sel.b === b;
        x.lineWidth = on ? lw * 1.6 : lw; x.strokeStyle = on ? '#ff6b3d' : (b.t === 'white' ? 'rgba(196,64,26,.55)' : 'rgba(196,64,26,0)');
        if (on || b.t === 'white') { x.setLineDash(on ? [] : [lw * 3, lw * 2]); x.strokeRect(b.x * W, b.y * H, b.w * W, b.h * H) }
      }
      x.setLineDash([]);
      if (p.drag) { x.lineWidth = lw; x.strokeStyle = '#ff6b3d'; x.strokeRect(p.drag.x * W, p.drag.y * H, p.drag.w * W, p.drag.h * H) }
    }

    function snap() { hist.push(pages.map(p => p.boxes.map(b => Object.assign({}, b)))); if (hist.length > 80) hist.shift() }
    function undo() { const h = hist.pop(); if (!h) return; pages.forEach((p, i) => { p.boxes = h[i] || []; draw(p) }); sel = null; count() }

    function bindCanvas(p) {
      const cv = p.cv; let st = null;
      const pos = e => { const r = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))] };
      cv.addEventListener('pointerdown', e => {
        if (mode !== 'draw' || e.button > 0) return;
        e.preventDefault(); cv.setPointerCapture(e.pointerId);
        const [px, py] = pos(e);
        const hit = [...p.boxes].reverse().find(b => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
        const prev = sel && sel.p; sel = null; if (prev && prev !== p) draw(prev);
        if (hit) { sel = { p, b: hit }; snap(); st = { move: true, b: hit, ox: px - hit.x, oy: py - hit.y, moved: false } }
        else st = { x0: px, y0: py };
        draw(p); count();
      });
      cv.addEventListener('pointermove', e => {
        if (!st) return;
        const [px, py] = pos(e);
        if (st.move) { const b = st.b; b.x = Math.min(1 - b.w, Math.max(0, px - st.ox)); b.y = Math.min(1 - b.h, Math.max(0, py - st.oy)); st.moved = true }
        else p.drag = { x: Math.min(st.x0, px), y: Math.min(st.y0, py), w: Math.abs(px - st.x0), h: Math.abs(py - st.y0) };
        draw(p);
      });
      const end = () => {
        if (!st) return;
        if (st.move) { if (!st.moved) hist.pop() }
        else if (p.drag) {
          const d = p.drag, r = cv.getBoundingClientRect();
          if (d.w * r.width > 4 && d.h * r.height > 4) { snap(); const b = Object.assign({ t: style }, d); p.boxes.push(b); sel = { p, b } }
        }
        p.drag = null; st = null; draw(p); count();
      };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    }

    function count() {
      const n = pages.reduce((a, p) => a + p.boxes.length, 0);
      $('rdCount').textContent = fmt(T.boxes, n);
      $('rdDel').disabled = !sel; $('rdUndo').disabled = !hist.length; $('rdClr').disabled = !n;
      $('rdSave').disabled = !pages.some(p => p.on);
    }

    // 자동 찾기
    function find() {
      const pats = [];
      for (const pr of PRESETS) { const el = $('rdP_' + pr.id); if (el && el.checked) pats.push(pr) }
      const kw = ($('rdKw').value || '').split(/[,\n]/).map(s => s.replace(/\s+/g, '')).filter(Boolean);
      if (!pats.length && !kw.length) { msg(T.pick, true); return }
      snap();
      let found = 0;
      for (const p of pages) {
        const { s, m } = p.text; if (!s) continue;
        const ranges = [];
        for (const pr of pats) {
          const part = pr.part ? ($('rdPart_' + pr.id) || {}).value : '';
          const re = new RegExp(pr.re, 'gd' + (pr.flags || ''));
          let mm; while ((mm = re.exec(s))) {
            let [a, b] = mm.indices[0];
            if (part && part !== 'all' && mm.indices[+part]) [a, b] = mm.indices[+part];
            ranges.push([a, b]); if (mm[0] === '') re.lastIndex++;
          }
        }
        const low = s.toLowerCase();
        for (const k of kw) { const q = k.toLowerCase(); let i = 0; while ((i = low.indexOf(q, i)) >= 0) { ranges.push([i, i + q.length]); i += q.length } }
        for (const [a, b] of ranges) {
          // 줄이 바뀌거나 글자 간격이 크게 벌어지면 상자를 나눈다
          let cur = null; const segs = [];
          for (let i = a; i < b; i++) {
            const r = m[i]; if (!r) { if (cur) segs.push(cur); cur = null; continue }
            const hh = r[3] - r[1];
            if (cur && Math.abs(r[1] - cur[1]) < hh * 0.5 && r[0] - cur[2] < hh * 2) { cur = [Math.min(cur[0], r[0]), Math.min(cur[1], r[1]), Math.max(cur[2], r[2]), Math.max(cur[3], r[3])] }
            else { if (cur) segs.push(cur); cur = r.slice() }
          }
          if (cur) segs.push(cur);
          for (const g of segs) {
            const ph = (g[3] - g[1]) * 0.12, pw = (g[3] - g[1]) * 0.5 * p.h / p.w;
            const b = { t: style, x: Math.max(0, g[0] - pw), y: Math.max(0, g[1] - ph), w: 0, h: 0 };
            b.w = Math.min(1, g[2] + pw) - b.x; b.h = Math.min(1, g[3] + ph) - b.y;
            const inside = (a, o) => a.x >= o.x - 0.002 && a.y >= o.y - 0.002 && a.x + a.w <= o.x + o.w + 0.002 && a.y + a.h <= o.y + o.h + 0.002;
            if (!p.boxes.some(o => inside(b, o))) { const k = p.boxes.length; p.boxes = p.boxes.filter(o => !inside(o, b)); found += 1 - (k - p.boxes.length); p.boxes.push(b) }
          }
        }
        draw(p);
      }
      if (!found) hist.pop();
      msg(found ? fmt(T.found, found) : T.none, !found); Site.toast(found ? fmt(T.boxes, found) : T.none.split('.')[0]);
      count();
      if (found) { const f = pages.find(p => p.boxes.length); if (f) f.fig.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
    }

    // 저장: 페이지마다 그림으로 다시 그려서 새 파일을 만든다
    function blobOf(c, type, q) { return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), type, q)) }
    async function save() {
      const list = pages.filter(p => p.on);
      if (!list.length) { msg(T.noPage, true); return }
      const fmtSel = $('rdFmt').querySelector('[aria-pressed=true]').dataset.f;
      const dpi = +$('rdQ').querySelector('[aria-pressed=true]').dataset.q;
      const btn = $('rdSave'); btn.disabled = true;
      try {
        const out = [];
        for (let i = 0; i < list.length; i++) {
          const p = list[i]; msg(fmt(T.saving, i + 1, list.length));
          let W, H;
          if (p.kind === 'pdf') { W = Math.round(p.w * dpi / 72); H = Math.round(p.h * dpi / 72) }
          else { const k = Math.min(1, 5000 / Math.max(p.w, p.h)); W = Math.round(p.w * k); H = Math.round(p.h * k) }
          const c = await drawSource(p, W, H);
          paint(c.getContext('2d'), c, p.boxes, W, H);
          const type = fmtSel === 'png' ? 'image/png' : 'image/jpeg';
          const b = await blobOf(c, type, 0.9);
          const k2 = p.kind === 'pdf' ? 1 : 842 / Math.max(p.w, p.h);
          out.push({ b, W, H, pw: p.w * k2, ph: p.h * k2 });
          c.width = c.height = 1;
        }
        const name = baseName + T.suffix;
        if (fmtSel === 'pdf') await Site.save(await makePdf(out), name + '.pdf');
        else {
          const ext = fmtSel === 'png' ? 'png' : 'jpg';
          if (out.length === 1) await Site.save(out[0].b, name + '.' + ext);
          else await Site.zip(out.map((o, i) => ({ name: `${name}-${String(i + 1).padStart(2, '0')}.${ext}`, blob: o.b })), name);
        }
        msg(trunc ? T.saved + ' ' + trunc : T.saved, !!trunc);
      } catch (e) { console.error(e); msg(T.fail, true) }
      btn.disabled = false;
    }

    // 그림만 담은 PDF (JPEG 그대로 DCTDecode)
    async function makePdf(list) {
      const enc = new TextEncoder(), parts = [], offs = [];
      let len = 0;
      const add = v => { const b = typeof v === 'string' ? enc.encode(v) : v; parts.push(b); len += b.length };
      add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
      const obj = (id, ...body) => { offs[id] = len; add(id + ' 0 obj\n'); body.forEach(add); add('\nendobj\n') };
      const n = list.length, kids = [];
      for (let i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
      obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
      obj(2, `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${n} >>`);
      for (let i = 0; i < n; i++) {
        const o = list[i], id = 3 + i * 3, w = o.pw.toFixed(2), h = o.ph.toFixed(2);
        let img = new Uint8Array(await o.b.arrayBuffer());
        if (img[0] !== 0xFF) { // PNG를 고른 경우 PDF 안에는 JPEG로
          const c = document.createElement('canvas'); c.width = o.W; c.height = o.H;
          const bm = await createImageBitmap(o.b); c.getContext('2d').drawImage(bm, 0, 0);
          img = new Uint8Array(await (await blobOf(c, 'image/jpeg', 0.92)).arrayBuffer());
        }
        obj(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
        const cs = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
        obj(id + 1, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
        obj(id + 2, `<< /Type /XObject /Subtype /Image /Width ${o.W} /Height ${o.H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`, img, '\nendstream');
      }
      const N = 3 + n * 3, xref = len;
      let x = `xref\n0 ${N}\n0000000000 65535 f \n`;
      for (let i = 1; i < N; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
      add(x + `trailer\n<< /Size ${N} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
      return new Blob(parts, { type: 'application/pdf' });
    }

    function segPick(id, attr, fn) {
      $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of $(id).children) x.setAttribute('aria-pressed', String(x === b)); fn(b.dataset[attr]) });
    }
    segPick('rdSty', 's', v => { style = v; if (sel) { snap(); sel.b.t = v; draw(sel.p); count() } });
    segPick('rdMode', 'm', v => { mode = v; document.body.classList.toggle('rd-pan', v !== 'draw') });
    segPick('rdFmt', 'f', () => {});
    segPick('rdQ', 'q', () => {});
    $('rdUndo').onclick = undo;
    $('rdDel').onclick = () => { if (!sel) return; snap(); sel.p.boxes = sel.p.boxes.filter(b => b !== sel.b); const p = sel.p; sel = null; draw(p); count() };
    $('rdClr').onclick = () => { snap(); pages.forEach(p => { p.boxes = []; draw(p) }); sel = null; count() };
    $('rdFind').onclick = find;
    $('rdSave').onclick = save;
    $('rdNew').onclick = () => { pages.forEach(p => { if (io) io.unobserve(p.cv); if (p.img) URL.revokeObjectURL(p.img.src) }); pages = []; hist = []; sel = null; trunc = ''; $('rdPages').innerHTML = ''; $('rdWork').hidden = true; $('rdDrop').hidden = false; msg(''); $('rdFile').value = ''; $('rdDrop').scrollIntoView({ block: 'center' }) };
    $('rdAdd').onclick = () => $('rdFile').click();
    addEventListener('keydown', e => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); $('rdDel').click() }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo() }
    });
    $('rdKw').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); find() } });
    const dr = $('rdDrop');
    $('rdFile').onchange = e => openFiles(e.target.files);
    dr.addEventListener('click', e => { if (e.target.tagName !== 'INPUT') $('rdFile').click() });
    dr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('rdFile').click() } });
    ['dragenter', 'dragover'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); dr.classList.add('on') }));
    ['dragleave', 'drop'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); if (ev === 'drop' || e.target === document.documentElement) dr.classList.remove('on') }));
    document.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files.length) openFiles(e.dataTransfer.files) });
    addEventListener('paste', e => { const fs = [...((e.clipboardData || {}).items || [])].filter(i => i.kind === 'file').map(i => i.getAsFile()).filter(Boolean); if (fs.length) openFiles(fs) });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => pages.forEach(p => { if (p.base) render(p) }), 300) });
    count();
  };
})();
