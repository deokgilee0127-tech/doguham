addEventListener('DOMContentLoaded',()=>{const S=Site,$=S.$;
  const API=$('iu').dataset.api,MAX=3e6,TRIAL=!API;
  /* 서버가 아직 없으면 실제 사이트에서는 준비 중으로만 보인다(실수로 합쳐져도 가짜 주소를 주지 않게) */
  if(TRIAL&&/^(www\.)?tteokdogu\.com$/.test(location.hostname)){$('iu').innerHTML='<div class="head"><h1>이미지 URL 만들기</h1><p class="lead">아직 준비 중이에요. 열리면 이 페이지에서 알려 드릴게요.</p></div>';return}
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const mb=b=>b>=1e6?(b/1e6).toFixed(1)+'MB':Math.max(1,Math.round(b/1e3))+'KB';
  const use=n=>`<svg class="i"><use href="${document.querySelector('#pick use').getAttribute('href').replace(/#.*/,'')}#i-${n}"/></svg>`;
  let code=S.store.get('iu_code',''),queue=[],images=[],now='',note='',busy=false,typed=false;

  /* 연습용: 서버 대신 이 화면 안에서만 흉내 낸다 */
  const fake={images:[],async call(p,o){await new Promise(r=>setTimeout(r,250));
    if(p==='list')return{used:this.images.reduce((a,b)=>a+b.bytes,0),limit:90e6,images:[...this.images].reverse()};
    if(p==='upload'){const id=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>'abcdefghijkmnpqrstuvwxyz23456789'[x&31]).join(''),e=(o.body.type.split('/')[1]||'jpg').replace('jpeg','jpg');
      const im={id,url:`https://img.example.com/i/${id}.${e}`,name:o.name,group:o.group,created:Date.now(),bytes:o.body.size,state:'on',show:URL.createObjectURL(o.body),blob:o.body};this.images.push(im);return im}
    this.images=this.images.filter(i=>i.id!==o.json.id);return{ok:true}}};
  async function call(p,o={}){
    if(TRIAL)return fake.call(p,o);
    const h={'x-code':code};if(o.name){h['x-name']=encodeURIComponent(o.name);h['x-group']=encodeURIComponent(o.group)}let r;
    try{r=await fetch(`${API}/api/${p}`,{method:p==='list'?'GET':'POST',headers:h,body:o.json?JSON.stringify(o.json):o.body})}catch{throw new Error('인터넷 연결이 끊겼거나 서버가 응답하지 않아요. 잠시 뒤 다시 해 주세요')}
    const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j.error||'잠시 문제가 생겼어요. 다시 해 주세요');e.status=r.status;throw e}return j}

  /* 휴대폰 사진의 방향 값(EXIF). 서버가 촬영 정보를 지우므로 돌아간 사진은 미리 바로 세워서 보낸다 */
  async function turned(f){if(f.type!=='image/jpeg')return false;const v=new DataView(await f.slice(0,131072).arrayBuffer());let i=2;
    try{while(i+4<v.byteLength){if(v.getUint8(i)!==255)return false;const m=v.getUint8(i+1),n=v.getUint16(i+2);
      if(m===0xe1&&v.getUint32(i+4)===0x45786966){const t=i+10,le=v.getUint16(t)===0x4949,d=t+v.getUint32(t+4,le),c=v.getUint16(d,le);
        for(let k=0;k<c;k++)if(v.getUint16(d+2+k*12,le)===0x112)return v.getUint16(d+10+k*12,le)>1;return false}
      if(m===0xda)return false;i+=2+n}}catch{}return false}
  async function ready(f){const b=await createImageBitmap(f);if(!await turned(f)){b.close();return f}const c=document.createElement('canvas');c.width=b.width;c.height=b.height;c.getContext('2d').drawImage(b,0,0);
    return new Promise(r=>c.toBlob(r,'image/jpeg',.92))}

  const root=$('iu').dataset.compress;
  const bad=q=>q.err||(q.blob.size>MAX?`3MB보다 커요(${mb(q.blob.size)}).`:'');
  /* 뒤로 가거나 새로 고쳐도 안 사라지게 올리기 전 목록을 이 브라우저에 담아 둔다 */
  const keepQ=()=>DGOut.put(queue.map(q=>new File([q.blob],q.name,{type:q.blob.type}))).catch(()=>{});
  /* 상품 이름은 첫 이미지의 파일 이름으로 채운다. 우리 도구가 붙인 크기·조각 번호는 떼고, 이미 있는 이름이면 섞이지 않게 (2)를 붙인다. 직접 고치면 그대로 둔다 */
  function autoName(){if(typed||busy)return;const f=queue.find(q=>!bad(q));if(!f){$('grp').value='';return}
    const raw=f.name.replace(/\.[^.]+$/,'').trim();let s=raw.replace(/_(\d{3,4}_\d{2}|640|750|780|860|1000|\d+x\d+|[\d.]+[KM]B)$/i,'');
    if(queue.length>1)s=s.replace(/[\s_-]*(\(\d{1,3}\)|(?<!\d)\d{1,3})$/,'');
    s=(s.trim()||raw||'이미지').slice(0,50);const has=new Set(images.map(m=>m.group));let v=s;for(let i=2;has.has(v);i++)v=`${s} (${i})`;$('grp').value=v}
  function drawQ(){autoName();const ok=queue.filter(q=>!bad(q)).length;$('qBox').hidden=!queue.length;$('qCnt').textContent=`올릴 이미지 ${ok}장`;
    $('queue').innerHTML=queue.map((q,i)=>`<li><img src="${q.view}" alt=""><div><div class="nm">${esc(q.name)}</div><div class="meta${bad(q)?' bad':''}">${esc(bad(q)||mb(q.blob.size))}${!q.err&&bad(q)?` <a href="${root}">용량 줄이러 가기</a>`:''}</div></div><div class="acts"><button class="btn sm" type="button" data-mv="${i},-1" aria-label="위로"${i?'':' disabled'}>${use('arrow-up')}</button><button class="btn sm" type="button" data-mv="${i},1" aria-label="아래로"${i<queue.length-1?'':' disabled'}>${use('arrow-down')}</button><button class="btn sm" type="button" data-x="${i}" aria-label="빼기">${use('trash')}</button></div></li>`).join('');
    const why=!ok?'올릴 수 있는 이미지가 없어요':!TRIAL&&!code?'셀러 코드를 먼저 넣어 주세요':!$('grp').value.trim()?'상품 이름을 적어 주세요':!$('own').checked?'위 확인란을 눌러 주세요':'';
    $('go').disabled=busy||!!why;if(!busy&&!note)$('goMsg').textContent=why;else if(!busy)$('goMsg').textContent=note}
  const tag=m=>`<img src="${m.url}" alt="" style="display:block;max-width:100%;margin:0 auto">`;
  const inG=g=>images.filter(m=>m.group===g&&m.state!=='hidden').reverse();
  function drawL(o){if(o){images=o.images;$('used').textContent=images.length?`${images.length}장 · ${mb(o.used)} / ${mb(o.limit)}`:''}
    $('empty').hidden=!!images.length;$('zip').hidden=!images.length;
    const gs=[...new Set(images.map(m=>m.group))],f=$('find').value.trim().toLowerCase();$('find').hidden=gs.length<5;
    const open=new Set([...$('list').querySelectorAll('details[open]')].map(d=>d.dataset.g));
    $('list').innerHTML=gs.filter(g=>g.toLowerCase().includes(f)).map(g=>{const ms=images.filter(m=>m.group===g).reverse();
      return`<details data-g="${esc(g)}"${open.has(g)||gs.length===1?' open':''}><summary><span class="nm">${esc(g)}</span><span class="meta">${ms.length}장${ms[0].created?' · '+new Date(ms[0].created).toLocaleDateString('ko-KR',{month:'long',day:'numeric'}):''}</span><button class="btn sm" type="button" data-t="${esc(g)}">태그 복사</button></summary><ul class="files">${ms.map(m=>`<li>${m.state==='hidden'?'<span class="ph"></span>':`<img src="${esc(m.show||m.url)}" alt="" loading="lazy">`}<div><div class="nm">${esc(m.name)}</div><div class="meta${m.state==='hidden'?' bad':''}">${m.state==='hidden'?'신고가 들어와 확인할 때까지 숨겼어요':esc(m.url.replace(/^https?:\/\//,''))}</div></div><div class="acts">${m.state==='hidden'?'':`<button class="btn sm" type="button" data-c="${m.id}">주소 복사</button><button class="btn sm" type="button" data-d="${m.id}" aria-label="지우기">${use('trash')}</button>`}</div></li>`).join('')}</ul></details>`}).join('');
    const done=now?inG(now):[];$('doneBox').hidden=!done.length;
    if(done.length){$('doneT').textContent=`${now} ${done.length}장`;$('code2').value=done.map(tag).join('\n')}}
  const refresh=async()=>drawL(await call('list'));

  async function add(files,keep){const all=[...files],fs=all.filter(f=>/^image\/(jpeg|png|webp|gif)$/.test(f.type));if(fs.length<all.length)S.toast('JPG, PNG, WEBP, GIF만 올릴 수 있어요');
    if(!keep)fs.sort((a,b)=>a.name.localeCompare(b.name,'ko',{numeric:true}));
    for(const f of fs){let b=f,err='';try{b=await ready(f)||f}catch{err='열 수 없는 이미지예요'}queue.push({blob:b,name:f.name||'이미지',view:URL.createObjectURL(b),err})}note='';drawQ();keepQ()}
  $('pick').onclick=()=>$('file').click();$('file').onchange=e=>{add(e.target.files);e.target.value=''};
  document.addEventListener('paste',e=>{const fs=[...(e.clipboardData?.items||[])].filter(i=>i.type.startsWith('image/')).map(i=>i.getAsFile()).filter(Boolean);if(fs.length){e.preventDefault();add(fs)}});
  document.addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('drag')});
  document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag')});
  document.addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('drag');add(e.dataTransfer.files)});
  $('own').onchange=drawQ;$('qClear').onclick=()=>{if(busy)return;queue.forEach(q=>URL.revokeObjectURL(q.view));queue=[];note='';typed=false;drawQ();keepQ()};
  $('grp').oninput=()=>{typed=!!$('grp').value;if(typed)drawQ();else $('go').disabled=true};$('grp').onblur=drawQ;$('find').oninput=()=>drawL();
  $('queue').onclick=e=>{const b=e.target.closest('button');if(!b||busy)return;if(b.dataset.x)URL.revokeObjectURL(queue.splice(+b.dataset.x,1)[0].view);else{const [i,d]=b.dataset.mv.split(',').map(Number);[queue[i+d],queue[i]]=[queue[i],queue[i+d]]}drawQ();keepQ()};

  $('go').onclick=async()=>{if(busy)return;busy=true;note='';now=$('grp').value.trim();const todo=[...queue];let n=0,miss=0,stop='';drawQ();
    for(const q of todo){if(bad(q)){miss++;continue}$('goMsg').textContent=`${todo.length}장 중 ${n+miss+1}번째 올리는 중`;
      try{await call('upload',{body:q.blob,name:q.name,group:now});n++;queue.splice(queue.indexOf(q),1);URL.revokeObjectURL(q.view);drawQ()}
      catch(e){if([403,413,415].includes(e.status)){q.err=e.message;miss++;continue}stop=e.message;break}}
    busy=false;const left=todo.length-n;
    note=stop?`${stop}. 남은 ${left}장은 그대로 있으니 '올리고 URL 받기'를 다시 누르면 이어서 올라가요.`:'';
    $('fail').hidden=!left;$('fail').textContent=left?`${todo.length}장 중 ${left}장은 아직 안 올라갔어요. 지금 태그를 복사하면 그 이미지가 빠져요.${miss?' 못 올린 이미지를 고쳐 다시 올리면 맨 뒤에 붙으니 태그 순서를 확인하세요.':''}`:'';
    typed=!!left;try{await refresh()}catch(e){S.toast(e.message)}drawQ();keepQ();try{if(n)$('doneBox').scrollIntoView({behavior:'smooth',block:'nearest'})}catch(e){S.toast(e.message)}};
  $('tags').onclick=()=>S.copy($('code2').value);
  $('urls').onclick=()=>S.copy(inG(now).map(m=>m.url).join('\n'));
  $('code2').onfocus=e=>e.target.select();
  /* 지우기는 되돌릴 수 없어서 한 번 더 누르게 한다 */
  $('list').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
    if(D.t!==undefined){e.preventDefault();return S.copy(inG(D.t).map(tag).join('\n'))}
    if(D.c)return S.copy(images.find(m=>m.id===D.c).url);
    if(!D.sure){const old=b.innerHTML;D.sure=1;b.textContent='정말 지우기';setTimeout(()=>{if(!b.disabled){delete D.sure;b.innerHTML=old}},4000);return}
    b.disabled=true;try{await call('delete',{json:{id:D.d}});await refresh();S.toast('지웠어요')}catch(x){b.disabled=false;S.toast(x.message)}};
  $('zip').onclick=async()=>{$('zip').disabled=true;const out=[];try{for(const [i,m] of [...images].reverse().entries()){if(m.state==='hidden')continue;
      const b=m.blob||await fetch(m.url).then(r=>{if(!r.ok)throw 0;return r.blob()});out.push({blob:b,name:`${m.group.replace(/[\\/:*?"<>|]/g,'_')}/${String(i+1).padStart(3,'0')}_${m.name.replace(/[\\/:*?"<>|]/g,'_').replace(/\.[^.]+$/,'')}.${m.url.split('.').pop()}`})}
      await S.zip(out,'내_이미지')}catch{S.toast('일부 이미지를 받지 못했어요. 잠시 뒤 다시 해 주세요')}$('zip').disabled=false};

  async function login(v){code=v.trim();if(!code){S.store.set('iu_code','');drawQ();return}
    try{await refresh();S.store.set('iu_code',code);$('codeMsg').textContent='확인됐어요. 이 브라우저에만 기억해요.'}
    catch(e){if(e.status===401){code='';S.store.set('iu_code','')}$('codeMsg').textContent=e.message;images=[];now='';$('used').textContent='';drawL()}drawQ()}
  if(TRIAL){$('trial').hidden=false;$('codeBox').hidden=true}
  else{$('rep').href=API+'/';
    /* 코드가 든 링크(#c=...)로 들어오면 입력을 건너뛴다. 주소창에서는 바로 지운다 */
    const m=/^#c=([a-z0-9-]+)$/i.exec(location.hash);if(m){history.replaceState(null,'',location.pathname);code=m[1]}
    $('code').value=code;if(code)login(code);$('codeOk').onclick=()=>login($('code').value);$('code').onkeydown=e=>{if(e.key==='Enter')login($('code').value)}}
  drawQ();if(TRIAL)refresh();
  DGOut.take().then(fs=>{if(fs.length){add(fs,true);S.toast(`${fs.length}장을 가져왔어요`)}});
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='grp'&&!$('go').disabled)$('go').click()});
});
