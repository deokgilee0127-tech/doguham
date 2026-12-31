addEventListener('DOMContentLoaded',()=>{const S=Site,$=S.$;
  const API=$('iu').dataset.api,TRIAL=!API,FIT=5e6,TALL=15000,MAX=10e6,ROOT='';
  /* 서버가 아직 없으면 실제 사이트에서는 준비 중으로만 보인다(실수로 합쳐져도 가짜 주소를 주지 않게) */
  if(TRIAL&&/^(www\.)?tteokdogu\.com$/.test(location.hostname)){$('iu').innerHTML='<div class="head"><h1>이미지 URL 만들기</h1><p class="lead">아직 준비 중이에요. 열리면 이 페이지에서 알려 드릴게요.</p></div>';return}
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const mb=b=>b>=1e9?(b/1e9).toFixed(2)+'GB':b>=1e6?(b/1e6).toFixed(1)+'MB':Math.max(b?1:0,Math.round(b/1e3))+'KB';
  const icons=document.querySelector('#upBtn use').getAttribute('href').replace(/#.*/,''),ic=n=>`<svg class="i"><use href="${icons}#i-${n}"/></svg>`;
  const safe=s=>String(s).replace(/[\\/:*?"<>|]/g,'_').trim()||'_',stem=s=>s.replace(/\.[a-z0-9]{2,5}$/i,'');
  const tidy=(s,n)=>[...String(s).normalize('NFC').replace(/[\u0000-\u001f\u007f<>"]/g,'').trim()].slice(0,n).join('').trim();
  let code=S.store.get('iu_code',''),F=new Map,gone=new Map,I=[],me={used:0,limit:2e9,count:0},cur={v:'dir',id:ROOT},sel=new Set,open=new Set(S.store.get('iu_open',[])),rows=S.store.get('iu_rows',false),sort='ord',show=200,busy=false,withC=true;

  /* 창이 열려 있을 때도 알림이 보이게 알림 자리를 창 안으로 옮긴다 */
  const tst=document.createElement('div');tst.id='toast';tst.className='toast';tst.setAttribute('role','status');document.body.append(tst);
  for(const d of[$('upD'),$('doD')])new MutationObserver(()=>(document.querySelector('dialog[open]')||document.body).append(tst)).observe(d,{attributes:true,attributeFilter:['open']});

  /* ---- 연습용: 서버 대신 이 화면 안에서만 흉내 낸다. 규칙은 _src/imghost/worker.js와 같게 둔다 ---- */
  const rid=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>'abcdefghijkmnpqrstuvwxyz23456789'[x&31]).join('');
  const fake={F:new Map,gone:new Map,I:[],me(){return{used:this.I.reduce((a,b)=>a+b.bytes,0),limit:2e9,count:this.I.length}},
    async call(p,o){await new Promise(r=>setTimeout(r,60));const j=o.json||{},my=(o.json?.images||o.json?.ids||[]).map(id=>this.I.find(m=>m.id===id)).filter(Boolean);
      const no=(m,s)=>{const e=new Error(m);e.status=s;throw e},up=id=>{const a=[];while(id){a.push(id);id=this.F.get(id).parent}return a},twin=(par,name,id)=>[...this.F.values()].some(f=>f.parent===par&&f.name===name&&f.id!==id);
      if(p==='list')return{me:this.me(),folders:[...[...this.F.values()].map(f=>({...f,gone:0})),...[...this.gone.values()].map(f=>({...f,gone:1}))],images:this.I.map(m=>({...m})),next:0};
      if(p==='upload'){const h=o.head,old=h.replace&&this.I.find(m=>m.id===h.replace),e=(o.body.type.split('/')[1]||'jpg').replace('jpeg','jpg'),id=old?old.id:rid(),[w,hh]=h.size.split('x').map(Number);
        const m=old||{id,url:`https://img.example.com/i/${id}.${e}`,folder:h.folder,name:h.name,state:'on',kind:h.kind,star:0,common:'',ord:h.ord,created:Date.now()};
        Object.assign(m,{bytes:o.body.size,w,h:hh,blob:o.body,show:URL.createObjectURL(o.body),changed:old?Date.now():0});if(!old)this.I.push(m);return{image:{...m},me:this.me()}}
      if(p==='folder'){const out={},ids=j.paths.map(q=>{let at=j.parent||'';if(up(at).length+q.length>10)no('폴더는 10단계까지 만들 수 있어요',400);for(const name of q){let f=[...this.F.values()].find(f=>f.parent===at&&f.name===name);if(!f){f={id:rid(),parent:at,name};this.F.set(f.id,f)}out[f.id]={...f};at=f.id}return at});return{ids,folders:Object.values(out)}}
      if(p==='edit'){if(j.folder){const f=this.F.get(j.folder);if(twin(f.parent,j.name,f.id))no('같은 이름의 폴더가 있어요',409);f.name=j.name;return{folders:[{...f}]}}
        for(const m of my)for(const k of['name','star','kind','common'])if(j[k]!==undefined)m[k]=j[k];return{images:my.map(m=>({...m}))}}
      if(p==='order'){const t=Date.now();const t0=j.from||t;j.ids.forEach((id,i)=>{this.I.find(m=>m.id===id).ord=t0+i});return{from:t0}}
      if(p==='move'){const out=[];for(const id of j.folders||[]){const f=this.F.get(id);if(up(j.to).includes(id))no('폴더를 자기 안으로 옮길 수 없어요',400);if(twin(j.to,f.name,id))no(`옮길 곳에 '${f.name}' 폴더가 이미 있어요. 이름을 바꾼 뒤 옮겨 주세요`,409);f.parent=j.to;out.push({...f})}for(const m of my)m.folder=j.to;return{folders:out}}
      if(p==='rmdir'){const d=[j.id];for(let i=0;i<d.length;i++)for(const f of this.F.values())if(f.parent===d[i])d.push(f.id);for(const id of d){this.gone.set(id,this.F.get(id));this.F.delete(id)}return{ok:true}}
      const back=[];if(p==='restore')for(const m of my){let id=m.folder;while(id){if(!this.F.has(id)){const f=this.gone.get(id);this.F.set(id,f);this.gone.delete(id);back.push({...f})}id=this.F.get(id).parent}}
      if(p==='purge')this.I=this.I.filter(m=>!my.includes(m));else for(const m of my)m.state=p==='trash'?'trash':'on';return{done:my.map(m=>m.id),fresh:true,folders:back,me:this.me()}}};
  async function call(p,o={}){
    if(TRIAL)return fake.call(p,o);
    const h={'x-code':code};for(const[k,v]of Object.entries(o.head||{}))if(v!=='')h['x-'+k]=encodeURIComponent(v);let r;
    try{r=await fetch(`${API}/api/${p}`,{method:p.startsWith('list')?'GET':'POST',headers:h,body:o.json?JSON.stringify(o.json):o.body})}catch{throw new Error('인터넷 연결이 끊겼거나 서버가 응답하지 않아요. 잠시 뒤 다시 해 주세요')}
    const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j.error||'잠시 문제가 생겼어요. 다시 해 주세요');e.status=r.status;throw e}return j}
  const post=(p,json)=>call(p,{json});
  let at0=0;async function load(){let a=0,im=[],first;do{const r=await call(a?'list?after='+a:'list');first=first||r;im=im.concat(r.images);a=r.next}while(a);
    at0=Date.now();me=first.me;F=new Map;gone=new Map;for(const f of first.folders)(f.gone?gone:F).set(f.id,f);I=im;idx();if(cur.v==='dir'&&cur.id&&!F.has(cur.id))cur={v:'dir',id:near(cur.id)};if(cur.v!=='find')mark();sel.clear();draw()}

  /* ---- 폴더와 이미지 찾기 ---- */
  const co=new Intl.Collator('ko',{numeric:true}),byName=(a,b)=>co.compare(a.name,b.name);
  /* 폴더별 하위 폴더와 이미지 묶음. 1만 장에서도 빠르게 그리려고 바뀔 때 한 번만 만든다 */
  let KM=new Map,FM=new Map;const idx=()=>{KM=new Map;FM=new Map;const put=(M,k,v)=>M.has(k)?M.get(k).push(v):M.set(k,[v]);for(const f of F.values())put(KM,f.parent,f);for(const a of KM.values())a.sort(byName);for(const m of I)if(m.state!=='trash')put(FM,m.folder,m)};
  const kids=id=>KM.get(id)||[],folderOf=id=>F.get(id)||gone.get(id);
  const path=id=>{const a=[];for(let k=0,f;id&&(f=folderOf(id))&&k<20;k++){a.unshift(f);id=f.parent}return a};
  const down=id=>{const a=new Set([id]);for(const x of a)for(const f of kids(x))a.add(f.id);return[...a]};
  const SORT={ord:(a,b)=>a.ord-b.ord||a.created-b.created,new:(a,b)=>(b.changed||b.created)-(a.changed||a.created)||b.ord-a.ord,name:byName,size:(a,b)=>b.bytes-a.bytes};
  const live=m=>m.state==='on',inF=id=>[...(FM.get(id)||[])];
  const thumbs=ms=>ms.filter(m=>m.kind==='thumb'),details=ms=>ms.filter(m=>m.kind!=='thumb');
  /* 대표 한 장: 이름에 대표가 들어간 것 먼저, 없으면 앞에 있는 것. 나머지 대표는 '추가'로 부른다 */
  const MAIN=/대표|메인|썸네일|thumb|main/i,mainOf=ms=>{const t=thumbs(ms).filter(live).sort(SORT.ord);return t.find(m=>MAIN.test(m.name))||t[0]};
  const common=w=>I.filter(m=>m.common===w&&live(m)).sort(SORT.ord);
  const tag=m=>`<img src="${m.url}" alt="" style="display:block;max-width:100%;margin:0 auto">`;
  const html=ms=>{const c=withC?[common('top'),common('bottom')]:[[],[]];return[...c[0],...ms.filter(m=>!m.common||!withC),...c[1]].map(tag).join('\n')};
  const src=m=>m.show||m.url+(m.changed?'?v='+m.changed:'');
  function listed(){
    const words=()=>cur.q.toLowerCase().normalize('NFC').split(/\s+/),hit=(w,t)=>w.every(x=>t.toLowerCase().includes(x)),full=m=>path(m.folder).map(f=>f.name).join(' ')+' '+m.name;
    if(cur.v==='trash')return{fs:[],ms:I.filter(m=>m.state==='trash'&&(!cur.q||hit(words(),full(m)))).sort((a,b)=>b.changed-a.changed)};
    if(cur.v==='star')return{fs:[],ms:I.filter(m=>m.star&&m.state!=='trash').sort(SORT[sort])};
    if(cur.v==='find'){const w=words(),names=new Map([...F.keys()].map(id=>[id,path(id).map(f=>f.name).join(' ')]));return{fs:[...F.values()].filter(f=>hit(w,names.get(f.id))).sort(byName),ms:I.filter(m=>m.state!=='trash'&&hit(w,(names.get(m.folder)||'')+' '+m.name)).sort(SORT[sort])}}
    return{fs:kids(cur.id),ms:inF(cur.id).sort(SORT[sort])}}
  /* 고른 것이 없으면 지금 폴더 전체를 가리킨다. 상품 하나 = 이미지가 바로 든 폴더 하나 */
  function target(){idx();const fs=[...sel].filter(k=>F.has(k)),ms=I.filter(m=>sel.has(m.id)&&live(m)).sort(SORT.ord);
    const roots=sel.size?fs:cur.v==='dir'?[cur.id]:[],ids=[...new Set(roots.flatMap(down))];
    const prods=ids.map(id=>({id,ms:inF(id).filter(m=>live(m)&&!m.common).sort(SORT.ord)})).filter(p=>p.ms.length);
    return{fs,ms,prods,all:[...new Set([...ms,...ids.flatMap(id=>inF(id).filter(live).sort(SORT.ord))])]}}

  /* ---- 그리기 ---- */
  function tree(){const cnt=new Map;for(const m of I)if(m.state!=='trash')cnt.set(m.folder,(cnt.get(m.folder)||0)+1);
    const node=(id,name,icon,d,on,n,k,cls='')=>`<div class="nd${on?' on':''}${d?' sub':''} ${cls}" style="--d:${d}" ${k==='dir'?`data-drop="${id}"`:''}>${k==='dir'&&id&&kids(id).length?`<button class="tw" type="button" data-tw="${id}" aria-expanded="${open.has(id)}" aria-label="${esc(name)} 펼치기">${ic('caret-down')}</button>`:'<span class="tw"></span>'}<button class="go" type="button" data-nav="${k}" data-id="${id}"${on?' aria-current="true"':''}>${ic(icon)}<span>${esc(name)}</span>${n?`<em>${n}</em>`:''}</button></div>`;
    const walk=(id,d)=>kids(id).map(f=>node(f.id,f.name,'folder',d,cur.v==='dir'&&cur.id===f.id,cnt.get(f.id),'dir')+(open.has(f.id)?walk(f.id,d+1):'')).join('');
    const st=I.filter(m=>m.star&&m.state!=='trash').length,tr=I.filter(m=>m.state==='trash').length;
    $('tree').innerHTML=node('','내 이미지','images',0,cur.v==='dir'&&!cur.id,cnt.get(''),'dir')+walk('',1)+node('','중요 표시','star',0,cur.v==='star',st,'star','sep')+node('','휴지통','trash',0,cur.v==='trash',tr,'trash');
    $('used').textContent=`${mb(me.used)} / ${mb(me.limit)} · ${I.length.toLocaleString()}장`;$('gauge').style.width=Math.min(100,me.used/me.limit*100)+'%'}
  const where=id=>path(id).map(f=>f.name).join(' / ')||'내 이미지';
  function card(m){const bad=m.state==='hidden',s=sel.has(m.id),far=cur.v!=='dir';
    return`<div class="cardx${s?' sel':''}" data-k="${m.id}" draggable="${cur.v==='trash'?'false':'true'}"><label class="ck"><input type="checkbox"${s?' checked':''}${bad?' disabled':''} aria-label="${esc(m.name)} 고르기"></label><button class="open" type="button"${bad?' disabled':''}><span class="pic">${bad?ic('image'):`<img ${cur.v==='trash'&&!m.show?`data-peek="${m.id}"`:`src="${esc(src(m))}"`} alt="" loading="lazy" draggable="false">`}</span><span class="tx"><span class="nm" title="${esc(m.name)}">${esc(m.name)}</span><span class="meta${bad?' bad':''}">${bad?'신고가 들어와 확인할 때까지 숨겼어요':esc(cur.v==='trash'?`${where(m.folder)} · ${new Date(m.changed).toLocaleDateString('ko-KR',{month:'long',day:'numeric'})} 지움`:far?where(m.folder):`${m.w?m.w+'×'+m.h+' · ':''}${mb(m.bytes)}`)}</span></span></button><span class="bd">${m.kind==='thumb'&&!m.common?`<b>${mainOf(inF(m.folder))===m?'대표':'추가'}</b>`:''}${m.common?`<b>공통 ${m.common==='top'?'위':'아래'}</b>`:''}${m.star?ic('star-fill'):''}</span></div>`}
  function fcard(f){const s=sel.has(f.id),all=down(f.id).flatMap(inF),n=all.length,p=mainOf(inF(f.id))||mainOf(all);
    return`<div class="cardx${s?' sel':''}" data-k="${f.id}" data-drop="${f.id}" draggable="true"><label class="ck"><input type="checkbox"${s?' checked':''} aria-label="${esc(f.name)} 폴더 고르기"></label><button class="open" type="button"><span class="pic">${p?`<img src="${esc(src(p))}" alt="" loading="lazy" draggable="false">`:ic('folder')}</span><span class="tx"><span class="nm" title="${esc(f.name)}">${esc(f.name)}</span><span class="meta">폴더 · ${n}장</span></span></button>${p?`<span class="bd">${ic('folder')}</span>`:''}</div>`}
  const b=(a,icon,t,x='')=>`<button class="btn sm" type="button" data-a="${a}"${x}>${icon?ic(icon):''}${t}</button>`;
  function acts(L){const k=sel.size,T=target(),tr=cur.v==='trash',el=$('acts'),n=L.fs.length+L.ms.filter(m=>m.state!=='hidden').length;
    if(tr){el.innerHTML=`<span class="what">${k?k+'장 고름':'지운 이미지는 60일 뒤 완전히 지워져요'}</span>`+(n?b('all','',k?'고르기 풀기':'모두 고르기')+(k?b('restore','arrow-counter-clockwise','되살리기')+b('purge','trash','완전히 지우기'):''):'');el.hidden=!n;return}
    const c=common('top').length+common('bottom').length;
    el.innerHTML=`<span class="what">${k?k+'개 고름':cur.v==='dir'?`이 폴더 전체 ${T.all.length}장`:`${n}개`}</span>`+(c&&T.prods.length+T.ms.length?`<label class="chk"><input type="checkbox" id="wc"${withC?' checked':''}> HTML에 공통 이미지 ${c}장 넣기</label>`:'')
      +(n?b('all','',k?'고르기 풀기':'모두 고르기'):'')+(T.all.length?b('html','code','HTML 복사')+b('url','link','주소 복사')+(T.prods.length?b('xls','file-xls','상품별 엑셀'):'')+b('zip','download-simple','ZIP'):'')
      +(k?b('star','star','중요 표시')+b('move','folder','옮기기')+(T.ms.length?b('kind','tag','종류'):'')+(k===1&&T.fs.length?b('name','pencil-simple','이름 바꾸기'):'')+b('trash','trash','지우기'):'');
    el.hidden=!n}
  function draw(){idx();const L=listed(),n=L.fs.length+L.ms.length;tree();
    const p=cur.v==='dir'?path(cur.id):[];$('crumbs').innerHTML=cur.v==='dir'?[`<button type="button" data-nav="dir" data-id="">내 이미지</button>`,...p.map(f=>`<button type="button" data-nav="dir" data-id="${f.id}">${esc(f.name)}</button>`)].join('<span>/</span>'):`<button type="button">${cur.v==='star'?'중요 표시':cur.v==='trash'?'휴지통':`'${esc(cur.q)}' 찾기 ${n}개`}</button>`;
    $('vw').innerHTML=ic(rows?'squares-four':'list');$('vw').setAttribute('aria-label',rows?'그림으로 보기':'목록으로 보기');$('sort').hidden=cur.v==='trash';acts(L);
    $('items').innerHTML=n?`<div class="grid${rows?' rows':''}">${[...L.fs.map(f=>()=>fcard(f)),...L.ms.map(m=>()=>card(m))].slice(0,show).map(f=>f()).join('')}</div>${n>show?`<p><button class="btn" type="button" id="moreI">${n-show}개 더 보기</button></p>`:''}`
      :`<div class="none">${cur.v==='trash'?cur.q?'<b>휴지통에 찾는 이름이 없어요</b>':'<b>휴지통이 비어 있어요</b>':cur.v==='star'?'<b>중요 표시한 이미지가 없어요</b>':cur.v==='find'?'<b>찾는 이름이 없어요</b><span>상품 폴더 이름과 파일 이름에서 찾아요.</span>':'<b>이미지나 폴더를 여기로 끌어다 놓으세요</b><span>상품 폴더 여러 개를 한 번에 놓아도 돼요. 큰 이미지는 알아서 줄이거나 나눠요.</span>'}</div>`;
    for(const x of $('items').querySelectorAll('[data-peek]'))eye.observe(x)}
  /* 휴지통 그림은 공개 주소가 닫혀 있어 코드로 받아 온다. 화면에 보일 때만 */
  const eye=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){eye.unobserve(e.target);const m=I.find(m=>m.id===e.target.dataset.peek);if(m)fetch(`${API}/api/peek?id=${m.id}`,{headers:{'x-code':code}}).then(r=>r.ok?r.blob():Promise.reject()).then(b=>{m.show=URL.createObjectURL(b);e.target.src=m.show}).catch(()=>{})}},{rootMargin:'200px'});
  function nav(v,id=''){const same=cur.v===v&&(cur.id||'')===id&&!cur.q;cur={v,id};if(!same)mark(1);seen()}
  const seen=()=>{sel.clear();show=200;const q=cur.q||'';if($('find').value.trim()!==q)$('find').value=q;if(cur.v==='dir')for(const f of path(cur.id).slice(0,-1))open.add(f.id);draw()};
  /* 마우스와 브라우저의 뒤로·앞으로: 폴더, 찾기, 중요 표시, 휴지통을 옮길 때마다 방문 기록에 남긴다. at은 몇 번째 기록인지 */
  let hist=history.state?.iu?.at||0,skip=false;
  function mark(push){if(push)hist++;history[push?'pushState':'replaceState']({iu:{at:hist,v:cur.v,id:cur.id||'',q:cur.q||''}},'')}
  const near=id=>{while(id&&!F.has(id))id=gone.get(id)?.parent||ROOT;return id||ROOT};
  addEventListener('popstate',e=>{const h=e.state?.iu;if(!h||$('fm').hidden)return;const d=h.at-hist;if(skip){skip=false;return}
    /* 창이 열려 있으면 폴더는 그대로 두고 창만 닫는다. 올릴 이미지를 골라 둔 창은 닫지 않는다 */
    if(d&&($('doD').open||$('upD').open)){skip=true;history.go(-d);if($('doD').open)$('doD').close();else if(Q.length||up)S.toast('올릴 이미지가 있어서 창을 닫지 않았어요');else closeUp();return}
    hist=h.at;say('');const lost=h.v==='dir'&&h.id&&!F.has(h.id);cur=h.v==='dir'?{v:'dir',id:near(h.id)}:{v:h.v,id:'',q:h.q};seen();
    if(lost&&!gone.has(h.id)&&d)history.go(d)});
  const say=t=>{$('note').hidden=!t;$('note').textContent=t||''};
  const patch=ms=>{for(const m of ms){const o=I.find(x=>x.id===m.id);if(o)Object.assign(o,m)}},addF=fs=>{for(const f of fs||[]){F.set(f.id,f);gone.delete(f.id)}idx()};
  async function run(f){if(busy)return;busy=true;document.body.style.cursor='progress';try{await f()}catch(e){S.toast(e.message);await load().catch(()=>{});say(e.message)}busy=false;document.body.style.cursor=''}

  $('side').onclick=$('crumbs').onclick=e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.tw){const id=t.dataset.tw;open.has(id)?open.delete(id):open.add(id);S.store.set('iu_open',[...open].slice(-200));return tree()}
    if(t.dataset.nav){if(t.dataset.nav==='dir'&&t.dataset.id)open.add(t.dataset.id);say('');nav(t.dataset.nav,t.dataset.id)}};
  $('vw').onclick=()=>{rows=!rows;S.store.set('iu_rows',rows);draw()};$('sort').onchange=e=>{sort=e.target.value;draw()};
  $('find').oninput=e=>{const q=e.target.value.trim();sel.clear();show=200;if(cur.v==='trash'){cur.q=q;mark()}else if(q){const first=cur.v!=='find';cur={v:'find',q};mark(first)}else if(cur.v==='find')return history.back();draw()};
  let last=null;
  $('items').onclick=e=>{if(e.target.closest('#moreI')){show+=300;return draw()}
    const c=e.target.closest('.cardx');if(!c)return;const k=c.dataset.k;
    if(e.target.matches('.ck input')){const ks=[...$('items').querySelectorAll('.cardx')].map(x=>x.dataset.k),a=ks.indexOf(last),z=ks.indexOf(k),on=e.target.checked;
      for(const x of e.shiftKey&&a>=0?ks.slice(Math.min(a,z),Math.max(a,z)+1):[k])if(I.find(m=>m.id===x)?.state!=='hidden')on?sel.add(x):sel.delete(x);last=k;
      for(const x of $('items').querySelectorAll('.cardx')){const s=sel.has(x.dataset.k);x.classList.toggle('sel',s);x.querySelector('.ck input').checked=s}return acts(listed())}
    if(e.target.closest('.open')){if(F.has(k)){open.add(F.get(k).parent);say('');nav('dir',k)}else if(cur.v==='trash')c.querySelector('.ck input').click();else detail(I.find(m=>m.id===k))}};

  /* ---- 묻는 창 ---- */
  function ask(title,body,yes,ok){$('doB').innerHTML=`<div class="dh"><h2 id="doT">${esc(title)}</h2></div>${body}<div class="two"><button class="btn" type="button" id="no">그만두기</button><button class="btn pri" type="button" id="yes">${yes}</button></div>`;
    $('no').onclick=()=>$('doD').close();$('yes').onclick=()=>{const v=$('doB').querySelector('input,select')?.value.trim();if(v===''&&$('doB').querySelector('input'))return;$('doD').close();run(()=>ok(v))};
    const i=$('doB').querySelector('input');$('doD').showModal();if(i){i.select();i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('yes').click()}}}
  $('mk').onclick=()=>{const at=cur.v==='dir'?cur.id:ROOT;ask('새 폴더','<input class="txt" maxlength="60" placeholder="예: 린넨 원피스" aria-label="폴더 이름">','만들기',async v=>{const r=await post('folder',{parent:at,paths:[[v]]});addF(r.folders);open.add(at);draw()})};

  /* 휴지통, 되살리기, 완전히 지우기: 10장씩 나눠 보낸다 */
  async function batch(p,ids,word){let n=0,stale=false;for(let i=0;i<ids.length;i+=10){say(ids.length>10?`${ids.length}장 중 ${i}장 ${word}`:'');const r=await post(p,{ids:ids.slice(i,i+10)});addF(r.folders);me=r.me;n+=r.done.length;stale=stale||r.fresh===false;
      if(p==='purge')I=I.filter(m=>!r.done.includes(m.id));else for(const m of I)if(r.done.includes(m.id)){m.state=p==='trash'?'trash':'on';m.changed=Date.now()}}
    idx();
    say(stale?'지웠지만 이미 만들어진 사본이 최대 7일 동안 보일 수 있어요. 급하면 contact@tteokdogu.com 으로 알려 주세요.':'');return n}

  /* ---- 복사와 받기 ---- */
  const A={
    all(){if(sel.size)sel.clear();else{const L=listed();for(const x of[...L.fs,...L.ms.filter(m=>m.state!=='hidden')])sel.add(x.id)}draw()},
    html(){const T=target();if(!T.ms.length&&T.prods.length>1)return say(`상품 폴더가 ${T.prods.length}개라 HTML이 섞여요. 상품 폴더 하나를 열어 복사하거나, '상품별 엑셀'을 받으면 상품마다 따로 들어 있어요.`);
      const ms=T.ms.length?T.ms:T.prods.length?details(T.prods[0].ms):T.all;if(!ms.length)return say('대표 이미지만 있고 상세 이미지가 없어요. 이미지를 눌러 종류를 바꿀 수 있어요.');S.copy(html(ms));const out=T.ms.length||!T.prods.length?0:thumbs(T.prods[0].ms).length;say(out?`상세 ${ms.length}장을 복사했어요. 대표·추가 이미지 ${out}장은 뺐어요.`:'')},
    url(){say('');S.copy(target().all.map(m=>m.url).join('\n'))},
    /* 다른 사람이 지운 이미지가 엑셀에 섞이지 않게 만들기 직전에 목록을 새로 읽는다 */
    xls:()=>run(async()=>{const keep=[...sel];if(!TRIAL){await load();for(const k of keep)if(F.has(k)||I.some(m=>m.id===k&&live(m)))sel.add(k);draw()}
      const P=target().prods.map(p=>{const m=mainOf(p.ms),d=details(p.ms);return{q:path(p.id),main:m||p.ms[0],no:!m,ex:thumbs(p.ms).filter(x=>x!==m),d,h:d.length?html(d):''}});if(!P.length)return;const n=Math.min(20,Math.max(1,...P.map(p=>p.ex.length))),none=P.filter(p=>p.no).length;
      await xlsx(['폴더','상품 이름','대표 이미지 주소',...Array.from({length:n},(_,i)=>`추가 이미지 ${i+1}`),'상세 HTML','상세 이미지 주소','상세 장수'],P.map(p=>[p.q.slice(0,-1).map(f=>f.name).join(' / '),p.q.at(-1)?.name||'(폴더 없음)',p.main.url,...Array.from({length:n},(_,i)=>p.ex[i]?.url||''),p.h.length>32000?'너무 길어서 뺐어요. 상품 폴더에서 HTML 복사를 써 주세요':p.h,p.d.map(m=>m.url).join('\n').slice(0,32000),p.d.length]));
      say(`상품 ${P.length}개를 엑셀로 받았어요.${none?` 그중 ${none}개는 대표 이미지가 없어서 첫 이미지를 대표 칸에 넣었어요.`:''}`)}),
    zip:()=>run(async()=>{const ms=target().all,out=[],used=new Set;let miss=0;for(const[i,m]of ms.entries()){say(`${ms.length}장 중 ${i+1}장 받는 중`);
        try{const bl=m.blob||await fetch(src(m),{cache:'reload'}).then(r=>{if(!r.ok)throw 0;return r.blob()});const e=(bl.type.split('/')[1]||'jpg').replace('jpeg','jpg'),base=[...path(m.folder).map(f=>safe(f.name)),safe(stem(m.name))].join('/');let nm=base;for(let k=2;used.has(nm);k++)nm=`${base} (${k})`;used.add(nm);out.push({blob:bl,name:`${nm}.${e}`})}catch{miss++}}
      say(miss?`${miss}장은 받지 못했어요. 잠시 뒤 다시 해 주세요.`:'');if(out.length)await S.zip(out,'내_이미지')}),
    star:()=>run(async()=>{const ids=target().ms.map(m=>m.id);if(!ids.length)return S.toast('중요 표시는 이미지에만 할 수 있어요');const on=I.filter(m=>ids.includes(m.id)).every(m=>m.star)?0:1;for(let i=0;i<ids.length;i+=500)patch((await post('edit',{images:ids.slice(i,i+500),star:on})).images.map(({id,star})=>({id,star})));draw()}),
    kind(){const ids=target().ms.map(m=>m.id);ask(`${ids.length}장의 종류`,'<select aria-label="종류"><option value="detail">상세 이미지 (HTML에 들어감)</option><option value="thumb">대표·추가 이미지 (HTML에서 빠짐)</option></select>','바꾸기',async v=>{for(let i=0;i<ids.length;i+=500)await post('edit',{images:ids.slice(i,i+500),kind:v,common:''});for(const m of I)if(ids.includes(m.id)){m.kind=v;m.common=''}sel.clear();draw()})},
    move(){const T=target(),no=new Set(T.fs.flatMap(down)),opt=(id,d)=>kids(id).filter(f=>!no.has(f.id)).map(f=>`<option value="${f.id}">${'\u00a0\u00a0'.repeat(d)}${esc(f.name)}</option>${opt(f.id,d+1)}`).join('');
      ask('어디로 옮길까요?',`<select aria-label="옮길 폴더"><option value="">내 이미지</option>${opt('',1)}</select><p class="hint">옮겨도 이미지 주소는 그대로예요.</p>`,'옮기기',v=>mv(v,T))},
    name(){const f=F.get([...sel][0]);ask('폴더 이름 바꾸기',`<input class="txt" maxlength="60" value="${esc(f.name)}" aria-label="폴더 이름"><p class="hint">이름을 바꿔도 이미지 주소는 그대로예요.</p>`,'바꾸기',async v=>{addF((await post('edit',{folder:f.id,name:v})).folders);draw()})},
    trash(){const T=target(),ids=T.all.map(m=>m.id),hid=T.fs.flatMap(down).flatMap(inF).some(m=>m.state==='hidden');ask('휴지통으로 보낼까요?',`<p>${T.fs.length?`폴더 ${T.fs.length}개와 `:''}이미지 ${ids.length}장을 지워요.${ids.length?' 이 이미지를 쓰는 <b>상품 페이지에서 그림이 안 보이게 돼요.</b>':''} 60일 안에는 휴지통에서 같은 주소로 되살릴 수 있어요.</p>`,'휴지통으로',async()=>{const n=await batch('trash',ids,'지우는 중');
        if(hid)say('신고를 확인하는 중인 이미지가 있는 폴더는 남겨 뒀어요.');for(const id of T.fs)if(!down(id).flatMap(inF).length){await post('rmdir',{id});for(const d of down(id)){gone.set(d,F.get(d));F.delete(d)}idx()}
        sel.clear();draw();S.toast(`${n}장을 휴지통으로 보냈어요`)})},
    restore:()=>run(async()=>{const ids=[...sel],n=await batch('restore',ids,'되살리는 중');sel.clear();draw();S.toast(`${n}장을 같은 주소로 되살렸어요`);if(n<ids.length)say(`${ids.length-n}장은 신고로 내려간 이미지라 되살릴 수 없어요.`)}),
    purge(){const ids=[...sel];ask('완전히 지울까요?',`<p>${ids.length}장을 지워요. <b>다시 되돌릴 수 없어요.</b></p>`,'완전히 지우기',async()=>{const n=await batch('purge',ids,'지우는 중');sel.clear();draw();if(n<ids.length)say(`${ids.length-n}장은 신고를 확인하는 중이라 남겨 뒀어요.`)})}};
  $('acts').onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a&&!busy)A[a]()};$('acts').onchange=e=>{if(e.target.id==='wc')withC=e.target.checked};
  async function mv(to,T){const im=T.ms.map(m=>m.id);for(let i=0;i<T.fs.length;i+=8)addF((await post('move',{to,folders:T.fs.slice(i,i+8)})).folders);
    for(let i=0;i<im.length;i+=1000)await post('move',{to,images:im.slice(i,i+1000)});for(const m of T.ms)m.folder=to;sel.clear();draw();S.toast(`'${where(to)}' 폴더로 옮겼어요`)}

  /* 엑셀: 글자만 든 가장 단순한 xlsx. 주소와 태그가 수식으로 바뀌지 않게 모두 글자 칸으로 쓴다 */
  async function xlsx(H,data){const Z=new(await S.loadZip()),x=s=>esc(s).replace(/&#39;/g,"'"),W=H.map(h=>h==='폴더'?18:h==='상품 이름'?28:h==='상세 장수'?10:h==='상세 HTML'?60:46);
    const cell=(v,s)=>typeof v==='number'?`<c><v>${v}</v></c>`:`<c t="inlineStr"${s?` s="${s}"`:''}><is><t xml:space="preserve">${x(v)}</t></is></c>`;
    const N='http://schemas.openxmlformats.org/',M=N+'spreadsheetml/2006/main',R=N+'officeDocument/2006/relationships',T='application/vnd.openxmlformats-officedocument.spreadsheetml.',X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    Z.file('[Content_Types].xml',`${X}<Types xmlns="${N}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${T}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/></Types>`);
    Z.file('_rels/.rels',`${X}<Relationships xmlns="${N}package/2006/relationships"><Relationship Id="r1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
    Z.file('xl/workbook.xml',`${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets><sheet name="상품별 주소" sheetId="1" r:id="r1"/></sheets></workbook>`);
    Z.file('xl/_rels/workbook.xml.rels',`${X}<Relationships xmlns="${N}package/2006/relationships"><Relationship Id="r1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Type="${R}/styles" Target="styles.xml"/></Relationships>`);
    Z.file('xl/styles.xml',`${X}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/></cellXfs></styleSheet>`);
    Z.file('xl/worksheets/sheet1.xml',`${X}<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${W.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData><row>${H.map(h=>cell(h,1)).join('')}</row>${data.map(r=>`<row ht="18" customHeight="1">${r.map(v=>cell(v)).join('')}</row>`).join('')}</sheetData></worksheet>`);
    await S.save(await Z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),`상품별_이미지_주소_${data.length}개.xlsx`)}

  /* ---- 이미지 하나 자세히 ---- */
  function detail(m){$('doB').innerHTML=`<div class="dh"><h2 id="doT">${esc(m.name)}</h2><button class="btn sm" type="button" id="no">닫기</button></div><div class="one"><div class="pv"><img src="${esc(src(m))}" alt=""></div><div class="ctl">
      <p class="u">${esc(m.url)}</p><div class="two"><button class="btn sm" type="button" id="d1">${ic('link')}주소 복사</button><button class="btn sm" type="button" id="d2">${ic('code')}HTML 복사</button></div>
      <div class="field"><label for="dn">이름</label><div class="cd"><input class="txt" id="dn" maxlength="80" value="${esc(m.name)}"><button class="btn" type="button" id="d3">바꾸기</button></div></div>
      <div class="field"><label for="dk">종류</label><select id="dk"><option value="detail">상세 이미지 (HTML에 들어감)</option><option value="thumb">대표·추가 이미지 (HTML에서 빠짐)</option><option value="top">공통 이미지 (모든 상품 HTML 맨 위)</option><option value="bottom">공통 이미지 (모든 상품 HTML 맨 아래)</option></select></div>
      <button class="btn" type="button" id="d4">${ic('swap')}이미지 바꾸기 (주소 그대로)</button>
      ${cur.v==='dir'&&sort==='ord'?`<div class="two"><button class="btn sm" type="button" id="d5">${ic('arrow-up')}앞으로</button><button class="btn sm" type="button" id="d6">${ic('arrow-down')}뒤로</button></div>`:''}
      <p class="hint">${m.w?`${m.w}×${m.h} · `:''}${mb(m.bytes)} · ${new Date(m.created).toLocaleDateString('ko-KR')} 올림<br>${esc(where(m.folder))}</p></div></div>`;
    $('dk').value=m.common||m.kind;$('no').onclick=()=>$('doD').close();$('d1').onclick=()=>S.copy(m.url);$('d2').onclick=()=>S.copy(tag(m));
    $('d3').onclick=()=>run(async()=>{const v=$('dn').value.trim();if(!v)return;await post('edit',{images:[m.id],name:v});m.name=tidy(v,80);$('doT').textContent=m.name;draw();S.toast('이름을 바꿨어요. 주소는 그대로예요')});
    $('dk').onchange=e=>run(async()=>{const v=e.target.value,c=v==='top'||v==='bottom'?v:'',q={common:c,...(c?{}:{kind:v})};await post('edit',{images:[m.id],...q});Object.assign(m,q);draw();S.toast(c?'이제 상품 HTML에 저절로 들어가요':'종류를 바꿨어요')});
    $('d4').onclick=()=>{$('swap').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)run(async()=>{const q=(await fit(f,'x'))[0];if(q.err)throw new Error(q.err);if(q.n>1)throw new Error('아주 긴 이미지는 여러 장으로 나뉘어서 한 장과 바꿀 수 없어요. 새로 올려 주세요');
        const r=await call('upload',{body:q.blob,head:{name:m.name,replace:m.id,size:q.size}});patch([r.image]);me=r.me;draw();detail(m);S.toast('주소는 그대로 두고 그림만 바꿨어요')})};$('swap').click()};
    const step=d=>run(async()=>{const a=inF(cur.id).sort(SORT.ord),i=a.indexOf(m),j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];await setOrder(a);S.toast(`${j+1}번째로 옮겼어요`)});
    if($('d5')){$('d5').onclick=()=>step(-1);$('d6').onclick=()=>step(1)}
    if(!$('doD').open)$('doD').showModal()}
  async function setOrder(a){let from=0;for(let i=0;i<a.length;i+=1000){const p=a.slice(i,i+1000),r=await post('order',{ids:p.map(m=>m.id),...(from?{from}:{})});p.forEach((m,k)=>m.ord=r.from+k);from=r.from+1000}draw()}

  /* ---- 끌어서 옮기기와 순서 바꾸기 ---- */
  let drag=null;const over=t=>{document.querySelectorAll('.over').forEach(x=>x.classList.remove('over'));t?.classList.add('over')};
  $('items').addEventListener('dragstart',e=>{const c=e.target.closest?.('.cardx');if(!c)return;const k=c.dataset.k;if(I.find(m=>m.id===k)?.state==='hidden')return e.preventDefault();if(!sel.has(k)){sel.clear();sel.add(k)}drag=k;e.dataTransfer.setData('text/plain','');e.dataTransfer.effectAllowed='move'});
  document.addEventListener('dragend',()=>{if(drag){drag=null;over();draw()}});
  const spot=e=>{const t=e.target.closest?.('[data-drop]');if(t&&!sel.has(t.dataset.drop))return t;const c=e.target.closest?.('.cardx');return c&&sort==='ord'&&cur.v==='dir'&&!sel.has(c.dataset.k)&&!F.has(c.dataset.k)&&F.has(drag)===false?c:null};
  const files=e=>e.dataTransfer?.types.includes('Files');
  document.addEventListener('dragover',e=>{if(drag){const t=spot(e);over(t);if(t)e.preventDefault()}else if(files(e)&&!$('fm').hidden){e.preventDefault();document.body.classList.add('drag')}});
  document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag')});
  document.addEventListener('drop',e=>{document.body.classList.remove('drag');
    if(drag){const t=spot(e);e.preventDefault();const T=target();drag=null;over();if(!t)return draw();if(t.dataset.drop!==undefined)return run(()=>mv(t.dataset.drop,T));
      const a=inF(cur.id).sort(SORT.ord).filter(m=>!sel.has(m.id)),i=a.findIndex(m=>m.id===t.dataset.k);a.splice(i,0,...T.ms);sel.clear();return run(()=>setOrder(a))}
    if(!files(e))return;e.preventDefault();if($('fm').hidden)return;
    /* 폴더를 놓으면 안쪽까지 읽는다. 여러 폴더도 한 번에 */
    const es=[...e.dataTransfer.items].map(i=>i.webkitGetAsEntry?.()).filter(Boolean),fs=[...e.dataTransfer.files];if(!es.some(x=>x.isDirectory))return add(fs.map(f=>({f,p:[]})));
    (async()=>{const out=[],walk=async(x,p)=>{if(x.isFile)out.push({f:await new Promise((y,n)=>x.file(y,n)),p});else{const r=x.createReader();for(;;){const c=await new Promise((y,n)=>r.readEntries(y,n));if(!c.length)break;for(const z of c)await walk(z,[...p,x.name])}}};for(const x of es)await walk(x,[]);add(out)})().catch(()=>S.toast('폴더를 읽지 못했어요. 폴더째 올리기 버튼으로 해 주세요'))});

  /* ---- 올리기 창 ---- */
  let Q=[],up=false,typed=false,at=ROOT;
  /* 휴대폰 사진의 방향 값(EXIF). 서버가 촬영 정보를 지우므로 돌아간 사진은 미리 바로 세워서 보낸다 */
  async function turned(f){if(f.type!=='image/jpeg')return false;const v=new DataView(await f.slice(0,131072).arrayBuffer());let i=2;
    try{while(i+4<v.byteLength){if(v.getUint8(i)!==255)return false;const m=v.getUint8(i+1),n=v.getUint16(i+2);
      if(m===0xe1&&v.getUint32(i+4)===0x45786966){const t=i+10,le=v.getUint16(t)===0x4949,d=t+v.getUint32(t+4,le),c=v.getUint16(d,le);
        for(let k=0;k<c;k++)if(v.getUint16(d+2+k*12,le)===0x112)return v.getUint16(d+10+k*12,le)>1;return false}
      if(m===0xda)return false;i+=2+n}}catch{}return false}
  /* 큰 이미지 맞추기: 5MB가 넘으면 JPG로 다시 저장하고, 아주 긴 것은 나눈다. 투명한 곳이 있으면 WEBP로 남긴다. 결과는 [{blob,name,size,n}] */
  async function fit(f,name){let bm;try{bm=await createImageBitmap(f)}catch{return[{name,err:'열 수 없는 이미지예요'}]}
    const w=bm.width,h=bm.height,size=`${w}x${h}`;
    try{if(f.type==='image/gif')return[f.size>MAX?{name,err:`움직이는 GIF는 10MB까지예요(${mb(f.size)})`}:{blob:f,name,size,n:1}];
      if(f.size<=FIT&&!(h>TALL&&h>w*2.5)&&!await turned(f))return[{blob:f,name,size,n:1}];
      const cv=document.createElement('canvas'),x=cv.getContext('2d',{willReadFrequently:true}),n=h>w*2.5&&(f.size>FIT||h>TALL)?Math.min(60,Math.max(1,Math.ceil(f.size/4e6),Math.ceil(h/8000))):1,out=[];
      const shot=(y0,y1,k)=>{cv.width=Math.round(w*k);cv.height=Math.round((y1-y0)*k);x.drawImage(bm,0,y0,w,y1-y0,0,0,cv.width,cv.height)},blob=(t,q)=>new Promise(r=>cv.toBlob(r,t,q));
      for(let i=0;i<n;i++){const y0=Math.round(h*i/n),y1=Math.round(h*(i+1)/n);let bl,k=1;
        for(let t=0;t<8;t++){shot(y0,y1,k);let type='image/jpeg';if(f.type!=='image/jpeg'){const d=x.getImageData(0,0,cv.width,cv.height).data;for(let j=3;j<d.length;j+=4)if(d[j]<250){type='image/webp';break}}
          bl=await blob(type,t?.85:.92);if(bl&&bl.size<=FIT)break;if(t)k*=.8}
        if(!bl||bl.size>MAX)return[{name,err:'너무 커서 줄이지 못했어요. 크기를 줄여 다시 넣어 주세요'}];
        out.push({blob:bl,name:n>1?`${stem(name)}_${String(i+1).padStart(2,'0')}`:name,size:`${cv.width}x${cv.height}`,n,was:f.size})}
      return out}finally{bm.close()}}
  /* 종류 짐작: 이름이 먼저다. 이름으로 모르면 상품마다 맨 앞 정사각형 한 장만 대표로 본다. 상세 이미지가 HTML에서 말없이 빠지는 것이 제일 위험해서 애매하면 상세로 둔다 */
  function kinds(){const g=new Map;for(const q of Q){if(q.err)continue;const k=dest(q).join('/');if(!g.has(k))g.set(k,[]);g.get(k).push(q)}
    for(const[k,a]of g){for(const q of a)q.kind=/상세|detail/i.test(q.name)?'detail':MAIN.test(q.name)||/추가/.test(q.name)?'thumb':'';const id=find(k?k.split('/'):[]);
      if(!a.some(q=>q.kind==='thumb'&&MAIN.test(q.name))&&!(id!==null&&mainOf(inF(id)))){const q=a.find(q=>{const[w,h]=q.size.split('x').map(Number);return!q.kind&&w>=300&&Math.abs(w/h-1)<.02});if(q)q.kind='thumb'}for(const q of a)q.kind=q.kind||'detail'}}
  /* 새로 고쳐도 안 사라지게 올리기 전 목록을 이 브라우저에 담아 둔다(100MB까지만) */
  let kt;const keepQ=()=>{clearTimeout(kt);kt=setTimeout(()=>{const ok=Q.filter(q=>q.blob);DGOut.put(ok.reduce((a,q)=>a+q.blob.size,0)<1e8?ok.map(q=>({q:1,blob:q.blob,name:q.name,p:q.p,size:q.size})):[]).catch(()=>{})},300)};
  async function add(list,keep){let skip2=0;const ok=list.filter(({f})=>/^image\/(jpeg|png|webp|gif)$/.test(f.type)),skip=list.filter(({f})=>!/^(\.|Thumbs\.db|desktop\.ini)/i.test(f.name)).length-ok.length;
    if(!$('upD').open){at=cur.v==='dir'?cur.id:ROOT;if(!Q.length){typed=false;$('own').checked=false;for(const x of $('same').querySelectorAll('input'))x.checked=false;$('grp').value=''}$('upD').showModal();$('goMsg').textContent=''}
    if(!keep)ok.sort((a,b)=>(a.p.join('/')+'/'+a.f.name).localeCompare(b.p.join('/')+'/'+b.f.name,'ko',{numeric:true}));
    up=true;try{for(const[i,{f,p}]of ok.entries()){if(ok.length>3)$('goMsg').textContent=`${ok.length}장 중 ${i+1}번째 확인하는 중`;for(const q of await fit(f,f.name||'이미지'))Q.push({...q,name:tidy(q.name,80)||'이미지',p:p.map(s=>tidy(s,60)).filter(Boolean),view:q.blob&&URL.createObjectURL(q.blob)})}}catch{skip2=1}finally{up=false}
    if(skip2)S.toast('읽지 못한 파일이 있어요. 다시 넣어 주세요');drawQ(skip>0?`이미지가 아닌 파일 ${skip}개는 뺐어요`:'');keepQ()}
  /* 상품 이름은 첫 이미지의 파일 이름으로 채운다. 우리 도구가 붙인 크기·조각 번호는 떼고, 이미 있는 폴더 이름이면 섞이지 않게 (2)를 붙인다. 폴더 안에서 올릴 때는 비워 둔다 */
  function autoName(){if(typed||at||Q.some(q=>q.p.length))return;const f=Q.find(q=>!q.err);if(!f){$('grp').value='';return}
    const raw=stem(f.name).trim();let s=raw.replace(/_(\d{3,4}_\d{2}|640|750|780|860|1000|\d+x\d+|[\d.]+[KM]B)$/i,'');if(Q.length>1)s=s.replace(/[\s_-]*(\(\d{1,3}\)|(?<!\d)\d{1,3})$/,'');
    s=s.replace(/[\s_-]+(상세|대표|썸네일|detail|thumb)\s*\d*$/i,'');s=(s.trim()||raw||'이미지').slice(0,50);const has=new Set(kids(at).map(f=>f.name));let v=s;for(let i=2;has.has(v);i++)v=`${s} (${i})`;$('grp').value=v}
  /* 올릴 자리: 폴더째 넣었으면 그 폴더들, 아니면 상품 이름 폴더, 비우면 지금 폴더 */
  const dest=q=>q.p.length?q.p:tidy($('grp').value,60)?[tidy($('grp').value,60)]:[];
  const find=p=>{let id=at;for(const n of p){id=kids(id).find(f=>f.name===n)?.id;if(!id)return null}return id};
  /* 같은 폴더에 같은 이름(확장자 빼고)이 있으면 바꿀 수 있는 이미지 */
  function twins(){const m=new Map,cache=new Map,taken=new Set;for(const q of Q){if(q.err)continue;const p=dest(q),k=p.join('/');if(!cache.has(k)){const id=find(p);cache.set(k,id===null?[]:inF(id).filter(live))}const o=cache.get(k).find(m=>stem(m.name)===stem(q.name)&&!taken.has(m.id));if(o){m.set(q,o);taken.add(o.id)}}return m}
  function drawQ(msg){autoName();kinds();const ok=Q.filter(q=>!q.err),dirs=[...new Set(Q.filter(q=>q.p.length).map(q=>q.p.join(' / ')))],T2=twins(),tw=T2.size,loose=Q.some(q=>!q.p.length);
    $('nameF').hidden=!loose;$('grp').placeholder=at?'비우면 지금 폴더에 바로 올려요':'예: 린넨 원피스';$('grpH').textContent=at?`'${where(at)}' 안에 올려요. 이름을 적으면 그 안에 새 폴더를 만들어요.`:'이 이름으로 상품 폴더를 만들어요. 파일 이름으로 채웠으니 고쳐도 돼요.';
    $('treeH').hidden=!dirs.length;$('treeH').textContent=dirs.length?`폴더 ${dirs.length}개를 그대로 만들어요: ${dirs.slice(0,4).join(', ')}${dirs.length>4?' 등':''}`:'';
    $('qCnt').textContent=`올릴 이미지 ${ok.length}장${ok.length?' · '+mb(ok.reduce((a,q)=>a+q.blob.size,0)):''}`;
    const meta=q=>q.err||`${q.p.length?q.p.at(-1)+' · ':''}${q.kind==='thumb'?(MAIN.test(q.name)||!/추가/.test(q.name)?'대표 · ':'추가 · '):'상세 · '}${T2.has(q)?'이름 겹침 · ':''}${q.n>1?`긴 이미지라 ${q.n}장으로 나눔 · `:q.was>FIT?mb(q.was)+'에서 줄임 · ':''}${mb(q.blob.size)}`;
    $('queue').innerHTML=Q.slice(0,300).map((q,i)=>`<li>${q.view?`<img src="${q.view}" alt="" loading="lazy">`:'<span class="ph"></span>'}<div><div class="nm">${esc(q.name)}</div><div class="meta${q.err?' bad':''}">${esc(meta(q))}</div></div><div class="mv"><button class="btn sm" type="button" data-mv="${i},-1" aria-label="위로"${i?'':' disabled'}>${ic('arrow-up')}</button><button class="btn sm" type="button" data-mv="${i},1" aria-label="아래로"${i<Q.length-1?'':' disabled'}>${ic('arrow-down')}</button><button class="btn sm" type="button" data-x="${i}" aria-label="빼기">${ic('trash')}</button></div></li>`).join('')+(Q.length>300?`<li><span></span><div class="nm">그 밖에 ${Q.length-300}장</div></li>`:'');
    $('same').hidden=!tw;$('sameT').textContent=`같은 이름의 이미지가 ${tw}장 있어요`;
    const why=!ok.length?'올릴 수 있는 이미지가 없어요':loose&&!at&&!$('grp').value.trim()?'상품 이름을 적어 주세요':tw&&!$('same').querySelector(':checked')?'이름이 겹치는 이미지를 어떻게 할지 골라 주세요':!$('own').checked?'위 확인란을 눌러 주세요':'';$('go').disabled=up||!!why;if(!up)$('goMsg').textContent=msg||why}
  $('upBtn').onclick=$('more').onclick=()=>{if(!up)$('file').click()};$('upDir').onclick=$('moreD').onclick=()=>{if(!up)$('dir').click()};
  $('file').onchange=$('dir').onchange=e=>{const fs=[...e.target.files].map(f=>({f,p:(f.webkitRelativePath||'').split('/').slice(0,-1)}));e.target.value='';if(fs.length)add(fs)};
  document.addEventListener('paste',e=>{const fs=[...(e.clipboardData?.items||[])].filter(i=>i.type.startsWith('image/')).map(i=>i.getAsFile()).filter(Boolean);if(fs.length&&!$('fm').hidden&&!up){e.preventDefault();add(fs.map(f=>({f,p:[]})))}});
  $('grp').oninput=()=>{typed=!!$('grp').value;if(typed||at)drawQ();else $('go').disabled=true};$('grp').onblur=()=>{if(!up)drawQ()};$('own').onchange=$('same').onchange=()=>drawQ();
  $('queue').onclick=e=>{const t=e.target.closest('button');if(!t||up)return;if(t.dataset.x)URL.revokeObjectURL(Q.splice(+t.dataset.x,1)[0].view);else{const[i,d]=t.dataset.mv.split(',').map(Number);[Q[i+d],Q[i]]=[Q[i],Q[i+d]]}drawQ();keepQ()};
  const closeUp=()=>{if(up)return S.toast('올리는 중이에요. 끝날 때까지 기다려 주세요');Q.forEach(q=>q.view&&URL.revokeObjectURL(q.view));Q=[];keepQ();$('upD').close()};
  $('upX').onclick=closeUp;$('upD').addEventListener('cancel',e=>{e.preventDefault();closeUp()});addEventListener('beforeunload',e=>{if(up&&$('upD').open)e.preventDefault()});
  $('go').onclick=async()=>{if(up)return;up=true;$('go').disabled=true;const rep=$('same').querySelector('[value=rep]').checked&&!$('same').hidden?twins():new Map,todo=Q.filter(q=>!q.err),base=Date.now();let n=0,stop='',first=null;
    try{const ps=[...new Map(todo.map(q=>[JSON.stringify(dest(q)),dest(q)])).values()].filter(p=>p.length),ids=new Map([['[]',at]]);
      for(let i=0;i<ps.length;i+=20){const c=ps.slice(i,i+20),r=await post('folder',{parent:at,paths:c});addF(r.folders);c.forEach((p,k)=>ids.set(JSON.stringify(p),r.ids[k]))}
      const jobs=todo.map((q,i)=>({q,i,to:ids.get(JSON.stringify(dest(q)))}));first=jobs[0]?.to;
      const work=async()=>{for(let j;!stop&&(j=jobs.shift());){const{q,i,to}=j,o=rep.get(q);
          try{const r=await call('upload',{body:q.blob,head:{name:q.name,folder:to,kind:q.kind,size:q.size,ord:base+i,replace:o?.id||''}});if(o)patch([r.image]);else I.push(r.image);me=r.me;n++;q.done=true;$('goMsg').textContent=`${todo.length}장 중 ${n}장 올렸어요`}
          catch(e){if([403,413,415].includes(e.status)||o&&[404,409].includes(e.status))q.err=e.message;else stop=e.message}}};
      await Promise.all([work(),work(),work()])}catch(e){stop=e.message}
    up=false;for(const q of Q)if(q.done)URL.revokeObjectURL(q.view);Q=Q.filter(q=>!q.done);keepQ();const left=Q.length,same=new Set([...todo.filter(q=>q.done).map(q=>dest(q).join('/'))]).size;typed=typed||!!left;
    if(n){const p=first&&F.get(first);if(same===1&&first!==undefined)nav('dir',first);else nav('dir',at);if(p)open.add(p.parent);tree()}
    if(left)drawQ(stop?`${stop} ${n?`${n}장은 올렸고, `:''}남은 ${left}장은 그대로 있으니 다시 누르면 이어서 올라가요.`:`${n}장은 올렸고, ${left}장은 위에 적힌 이유로 못 올렸어요.`);
    else{$('upD').close();say(`${n}장을 올렸어요. ${same>1?"'상품별 엑셀'을 받으면 상품마다 주소가 한 줄씩 정리돼 있어요.":"'HTML 복사'를 눌러 상세페이지에 붙여넣으세요."}`)}};

  /* 다른 직원이 같은 코드로 바꾼 것을 반영한다: 1분 넘게 지나 창으로 돌아오면 다시 읽는다 */
  addEventListener('focus',()=>{if(!TRIAL&&at0&&Date.now()-at0>60000&&!busy&&!up&&!sel.size&&!document.querySelector('dialog[open]')&&!$('fm').hidden)load().catch(()=>{})});

  /* ---- 시작 ---- */
  async function login(v){code=v.trim();if(!code){S.store.set('iu_code','');return}
    const h=history.state?.iu;if(h)cur={v:h.v,id:h.id,q:h.q};
    try{await load();$('find').value=cur.q||'';S.store.set('iu_code',code);$('codeBox').hidden=true;$('fm').hidden=false;pending()}
    catch(e){if(e.status===401){code='';S.store.set('iu_code','')}$('codeMsg').textContent=e.message}}
  async function pending(){const fs=await DGOut.take();if(fs.length){await add(fs.map(x=>x.q?{f:new File([x.blob],x.name,{type:x.blob.type}),p:x.p}:{f:x,p:[]}),true);S.toast(`${fs.length}장을 가져왔어요`)}}
  if(TRIAL){$('trial').hidden=false;$('codeBox').hidden=true;$('fm').hidden=false;(async()=>{await sample();await load();await pending()})()}
  else{$('rep').href=API+'/';
    /* 코드가 든 링크(#c=...)로 들어오면 입력을 건너뛴다. 주소창에서는 바로 지운다 */
    const m=/^#c=([a-z0-9-]+)$/i.exec(location.hash);if(m){history.replaceState(null,'',location.pathname);code=m[1]}
    $('code').value=code;if(code)login(code);$('codeOk').onclick=()=>login($('code').value);$('code').onkeydown=e=>{if(e.key==='Enter')login($('code').value)}}

  /* 연습용 예시: 화면에서 바로 그려서 넣는다 */
  async function sample(){const pic=(w,h,c,t,sub,mark)=>new Promise(r=>{const v=document.createElement('canvas');v.width=w;v.height=h;const x=v.getContext('2d');x.fillStyle=c[0];x.fillRect(0,0,w,h);
      const g=(cx,cy,s)=>{x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle=c[1];mark(x);x.restore()};x.textAlign='center';x.fillStyle='#26282c';
      if(h>w*1.3){x.font=`700 ${w*.07}px "IBM Plex Sans KR",sans-serif`;x.fillText(t,w/2,w*.17);x.font=`400 ${w*.036}px "IBM Plex Sans KR",sans-serif`;x.fillText(sub,w/2,w*.25);g(w/2,w*.78,w/260);x.fillStyle='rgb(255 255 255/.55)';for(let i=0;i<3;i++)x.fillRect(w*.12,w*1.32+i*w*.17,w*.76,w*.11)}
      else if(h<w){x.font=`700 ${h*.17}px "IBM Plex Sans KR",sans-serif`;x.fillText(t,w/2,h*.45);x.font=`400 ${h*.09}px "IBM Plex Sans KR",sans-serif`;x.fillText(sub,w/2,h*.66)}else g(w/2,h/2,w/230);v.toBlob(r,'image/jpeg',.9)});
    const P=d=>x=>x.fill(new Path2D(d)),dress=P('M-28-80 L-14-80 Q0-62 14-80 L28-80 L34-20 L64 84 Q0 100-64 84 L-34-20Z'),shirt=P('M-30-70 Q0-52 30-70 L78-40 L60-4 L42-14 L42 74 L-42 74 L-42-14 L-60-4 L-78-40Z'),bag=x=>{x.lineWidth=9;x.strokeStyle=x.fillStyle;x.beginPath();x.arc(0,-26,32,Math.PI,0);x.stroke();x.beginPath();x.roundRect(-62,-26,124,94,14);x.fill()},none=()=>{};
    const D=[['린넨 원피스',['#efe6da','#b98d62'],dress,3],['오버핏 셔츠',['#dfe7ee','#5f7f9c'],shirt,2],['데일리 가방 (신상)',['#e6eadf','#71805a'],bag,2]],mk=async paths=>(await fake.call('folder',{json:{paths}})).ids;let o=0;
    const put=async(folder,name,kind,blob,w,h)=>(await fake.call('upload',{body:blob,head:{name,folder,kind,size:w+'x'+h,ord:++o}})).image.id;
    const ids=await mk([...D.map(d=>['봄 신상',d[0]]),['공통 안내']]);
    for(const[i,[t,c,m,n]]of D.entries()){await put(ids[i],'대표.jpg','thumb',await pic(640,640,c,t,'',m),640,640);for(let k=1;k<=n;k++)await put(ids[i],`상세_${k}.jpg`,'detail',await pic(860,1500,k%2?c:[c[0],'#4a4d53'],k===1?t:['','소재와 디테일','크기 안내'][k-1],k===1?'가볍게 매일 쓰기 좋은 기본':'예시 이미지예요',m),860,1500)}
    const c=await put(ids[3],'배송_교환_안내.jpg','detail',await pic(860,420,['#24272c','#fff'].map((x,i)=>i?x:'#d9dce1'),'배송 · 교환 안내','평일 오후 2시 전 주문은 당일 출고해요',none),860,420);await fake.call('edit',{json:{images:[c],common:'bottom'}});open.add([...fake.F.values()].find(f=>f.name==='봄 신상').id)}
});
