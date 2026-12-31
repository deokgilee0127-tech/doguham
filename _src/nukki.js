{
const $=id=>document.getElementById(id);
const stage=$('stage'),cv=$('cv'),ctx=cv.getContext('2d',{willReadFrequently:true});
let W=0,H=0,orig=null,mask=null,out=null,undoStack=[],mode='ai',tool=null,bg='',fmt='png',dl=null,running=false,comparing=false;
let srcBlob=null,col=null,autoNote='';

/* 설정 기억 */
const store={get(k,d){try{const v=localStorage.getItem('nk_'+k);return v===null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('nk_'+k,JSON.stringify(v))}catch{}}};

function status(t,cls=''){const s=$('status');s.textContent=t;s.className=cls;if(cls&&innerWidth<900&&window.Site)Site.toast(t)/* 폰은 안내 줄이 그림에서 멀다 */}
function seg(id,attr,val){for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset[attr]===val))}
function busy(on,text,p){$('busy').classList.toggle('on',on);if(text)$('busyText').textContent=text;$('barFill').style.width=(p==null?0:Math.round(p*100))+'%';$('barFill').parentNode.style.display=p==null?'none':'block'}
const frame=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,30)));

/* 모드, 도구, 형식 */
function setMode(m){mode=m;seg('modeSeg','mode',m);$('tolRow').style.display=m==='flat'?'flex':'none';$('holeRow').style.display=m==='flat'?'flex':'none';
  $('modeHint').textContent=m==='ai'?'사람, 상품 사진처럼 배경이 복잡할 때 써요. 처음 한 번 AI 모델(약 65MB)을 받아요.':'배경이 한 가지 색인 로고, 글자, 캡처 화면에 써요. 테두리에 배경색이 남지 않아요.'}
const TOOL_HINT={erase:'문지른 곳을 지워요.',restore:'문지른 곳을 원래대로 되살려요.',wand:'누른 곳과 비슷한 색으로 이어진 부분을 지워요.',lasso:'남길 물건을 한 번에 빙 둘러 그리면 안쪽이 원래대로 돌아와요. 배경과 색이 비슷해 지워진 흰 접시, 흰 상자에 써요.'};
function setTool(t){tool=tool===t?null:t;seg('toolSeg','tool',tool);stage.classList.remove('t-erase','t-restore','t-wand','t-lasso');if(tool)stage.classList.add('t-'+tool);if(!tool||tool==='wand'||tool==='lasso')$('brush').style.display='none';
  const h=$('toolHint');h.hidden=!tool;h.textContent=tool?TOOL_HINT[tool]:''}
function setBg(b){bg=b;seg('bgSeg','bg',b);stage.classList.remove('bw','bk');if(b)stage.classList.add(b);store.set('bg',b)}
function setFmt(f){fmt=f;seg('fmtSeg','fmt',f);$('jpgRow').style.display=f==='jpg'?'flex':'none';store.set('fmt',f)}
$('modeSeg').onclick=e=>{const b=e.target.closest('button');if(b){setMode(b.dataset.mode);if(orig&&!running)run()}};
$('holes').onchange=e=>{store.set('holes',e.target.checked);if(orig&&mode==='flat'&&!running)run()};
$('toolSeg').onclick=e=>{const b=e.target.closest('button');if(b)setTool(b.dataset.tool)};
$('bgSeg').onclick=e=>{const b=e.target.closest('button');if(b)setBg(b.dataset.bg)};
$('fmtSeg').onclick=e=>{const b=e.target.closest('button');if(b)setFmt(b.dataset.fmt)};
$('tol').oninput=e=>{$('tolV').textContent=e.target.value;store.set('tol',+e.target.value)};
$('tol').onchange=()=>{if(orig&&mode==='flat'&&!running)run()};
$('size').oninput=e=>{$('sizeV').textContent=e.target.value;store.set('size',+e.target.value)};
$('jbg').oninput=e=>store.set('jbg',e.target.value);
$('trim').onchange=e=>store.set('trim',e.target.checked);
$('rerun').onclick=()=>{if(orig&&!running)run()};

/* 이미지 받기: 붙여넣기, 끌어놓기, 파일 */
document.addEventListener('paste',e=>{const it=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'));if(it){e.preventDefault();load(it.getAsFile())}else if(document.activeElement?.tagName!=='INPUT')status('클립보드에 이미지가 없어요. 먼저 캡처해 주세요.','err')});
$('pick').onclick=$('again').onclick=()=>$('file').click();
$('file').onchange=e=>{if(e.target.files[0])load(e.target.files[0]);e.target.value=''};
document.addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('drag')});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag')});
document.addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('drag');const f=[...e.dataTransfer.files].find(f=>f.type.startsWith('image/'));if(f)load(f)});

async function load(blob){
  if(running)return;
  let bmp;try{bmp=await createImageBitmap(blob)}catch{status('이 이미지는 열 수 없어요.','err');return}
  W=bmp.width;H=bmp.height;cv.width=W;cv.height=H;ctx.clearRect(0,0,W,H);ctx.drawImage(bmp,0,0);
  orig=ctx.getImageData(0,0,W,H);mask=new Uint8ClampedArray(W*H).fill(255);out=new ImageData(W,H);undoStack=[];srcBlob=blob;
  col=new Uint8ClampedArray(W*H*3);{const o=orig.data;for(let i=0,n=W*H;i<n;i++){col[i*3]=o[i*4];col[i*3+1]=o[i*4+1];col[i*3+2]=o[i*4+2]}}
  stage.classList.add('has');for(const id of['rerun','save','copy','compare'])$(id).disabled=false;$('undo').disabled=true;
  $('fname').value='누끼_'+new Date().toLocaleString('sv').replace(/[-: ]/g,'').replace(/^(\d{8})(\d{6})$/,'$1_$2');
  $('fallback').style.display='none';
  /* 자동 판단: 테두리가 한 색이고, 배경 아닌 부분도 색 수가 적을 때만 로고·캡처 방식.
     배경이 단색이어도 그림자와 명암이 있는 상품 사진은 AI 방식으로 */
  autoNote=borderUniform()>=0.8&&fewColors()?'flat':'ai';setMode(autoNote);
  render();run(true);
}

function render(x0=0,y0=0,x1=W,y1=H){
  if(!orig)return;const o=orig.data,d=out.data;
  for(let y=y0;y<y1;y++){let i=y*W+x0;for(let x=x0;x<x1;x++,i++){const p=i*4,q=i*3;d[p]=col[q];d[p+1]=col[q+1];d[p+2]=col[q+2];d[p+3]=o[p+3]*mask[i]/255}}
  if(!comparing)ctx.putImageData(out,0,0,x0,y0,x1-x0,y1-y0);
}
function pushUndo(){undoStack.push({m:mask.slice(),c:col});if(undoStack.length>30)undoStack.shift();$('undo').disabled=false}
function undo(){if(!undoStack.length)return;const s=undoStack.pop();mask=s.m;col=s.c;$('undo').disabled=!undoStack.length;render();status('되돌렸어요.')}
$('undo').onclick=undo;

/* 원본 비교: 누르고 있는 동안 */
const cmpOn=()=>{if(!orig)return;comparing=true;ctx.putImageData(orig,0,0)},cmpOff=()=>{if(!comparing)return;comparing=false;ctx.putImageData(out,0,0)};
$('compare').addEventListener('pointerdown',cmpOn);for(const ev of['pointerup','pointerleave','pointercancel'])$('compare').addEventListener(ev,cmpOff);

/* 실행 */
async function run(fresh){
  pushUndo();running=true;
  try{
    if(mode==='flat'){busy(true,'배경색 지우는 중');await frame();flatRemove();
      /* 자동으로 고른 로고 방식이 배경과 비슷한 색의 상품까지 거의 다 지웠으면 AI로 다시 딴다 */
      if(fresh&&fadedOut()){setMode('ai');await aiRemove();status('상품과 배경색이 비슷해서 AI로 다시 땄어요. 빠진 곳은 올가미로 되살리세요.','ok');render();undoStack=[];$('undo').disabled=true;return}
      status(fresh?'배경이 단색이라 로고·캡처 방식으로 땄어요. 사진이면 AI 사진을 눌러 보세요.':'배경색과 테두리에 섞인 색까지 지웠어요.','ok')}
    else{await aiRemove();status(fresh?'사진으로 판단해 AI로 땄어요. 로고나 글자면 로고·캡처를 눌러 보세요.':'누끼 완료. 저장하거나 복사하세요.','ok')}
    render();if(fresh){undoStack=[];$('undo').disabled=true}/* 되돌리기로 자동 누끼까지 풀리지 않게 */
  }catch(err){console.error(err);const s=undoStack.pop();if(s){mask=s.m;col=s.c}render();
    status('AI 처리에 실패해서 로고·캡처 방식으로 땄어요.','err');setMode('flat');busy(true,'배경색 지우는 중');await frame();pushUndo();flatRemove();render()}
  finally{running=false;busy(false)}
}

/* 남은 부분이 1%도 안 되고 원본에도 배경과 뚜렷이 다른 색이 거의 없는지 (검은 글씨만 있는 캡처는 해당 없음) */
function fadedOut(){const o=orig.data,B=borderColor();let k=0,far=0;const n=W*H;for(let i=0;i<n;i++){if(mask[i]>127)k++;if(o[i*4+3]>9&&dist(o,i*4,...B)>110)far++}return k<n*.01&&far<n*.0002}
/* 명암이 있는 상품은 안쪽까지 반투명해질 수 있다. 배경에서 떨어진 안쪽이 넓게 비치면 원래 색으로 꽉 채운다 (로고는 거의 해당 없음) */
function fillInside(){const R=6,N=W*H,o=orig.data,dd=new Uint8Array(N),q=new Int32Array(N);let h=0,t=0,n=0,k=0;for(let i=0;i<N;i++)if(mask[i]<13){dd[i]=1;q[t++]=i}
  while(h<t){const i=q[h++];if(dd[i]>R)continue;const x=i%W,y=(i/W)|0;for(const m of[x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(m>=0&&!dd[m]){dd[m]=dd[i]+1;q[t++]=m}}
  for(let i=0;i<N;i++)if(!dd[i]){n++;if(mask[i]<245)k++}
  if(n<N*.005||k<n*.06)return;
  for(let i=0;i<N;i++)if((!dd[i]||dd[i]>4)&&o[i*4+3]>9){mask[i]=255;for(let c=0;c<3;c++)col[i*3+c]=o[i*4+c]}}
let aiReady=null;
function loadAI(){if(aiReady)return aiReady;aiReady=new Promise((res,rej)=>{const s=document.createElement('script');s.src='bg.js';s.onload=()=>window.ImglyRemoveBackground?res(window.ImglyRemoveBackground):rej(new Error('no lib'));s.onerror=()=>{aiReady=null;rej(new Error('script'))};document.head.appendChild(s)});return aiReady}
async function aiRemove(){
  busy(true,'AI 준비 중',0);const fn=await loadAI();const seen={};
  const res=await fn(srcBlob,{publicPath:new URL('m/',location.href).href,model:'small',proxyToWorker:false,output:{format:'image/png',quality:1},
    progress:(key,cur,total)=>{if(!total)return;seen[key]=[cur,total];let c=0,t=0;for(const k in seen){c+=seen[k][0];t+=seen[k][1]}
      if(/compute|inference/.test(key))busy(true,'누끼 따는 중',null);else busy(true,'AI 모델 받는 중 (처음 한 번만)',c/t)}});
  busy(true,'가장자리 다듬는 중',null);await frame();
  const bmp=await createImageBitmap(res);const c=new OffscreenCanvas(W,H),x=c.getContext('2d');x.drawImage(bmp,0,0,W,H);
  const a=x.getImageData(0,0,W,H).data;for(let i=0;i<W*H;i++)mask[i]=a[i*4+3];
  /* AI 결과는 가장 확실한 곳도 255에 못 미칠 때가 있어서 상위 1% 값을 기준으로 다시 맞춘다 */
  {const h=new Uint32Array(256);let n=0;for(let i=0;i<W*H;i++)if(mask[i]>8){h[mask[i]]++;n++}
    if(n){let c=0,hi=255;for(let v=255;v>0;v--){c+=h[v];if(c>=n*0.01){hi=v;break}}if(hi<255&&hi>60)for(let i=0;i<W*H;i++)mask[i]=Math.min(255,Math.round(mask[i]*255/hi))}}
  if(borderUniform()>=0.8)aiUniform();else aiCleanup();
}

/* 색 거리와 배경색 추정 */
const dist=(o,p,r,g,b)=>{const dr=o[p]-r,dg=o[p+1]-g,db=o[p+2]-b;return Math.sqrt(dr*dr+dg*dg+db*db)};
function borderStats(){const o=orig.data,cnt=new Map();let best=null,bn=0,n=0;
  const add=i=>{const p=i*4;n++;if(o[p+3]<10)return;const k=(o[p]>>4)<<8|(o[p+1]>>4)<<4|(o[p+2]>>4);const e=cnt.get(k)||[0,0,0,0];e[0]++;e[1]+=o[p];e[2]+=o[p+1];e[3]+=o[p+2];cnt.set(k,e);if(e[0]>bn){bn=e[0];best=e}};
  for(let x=0;x<W;x++){add(x);add((H-1)*W+x)}for(let y=0;y<H;y++){add(y*W);add(y*W+W-1)}
  return{B:best?[best[1]/best[0],best[2]/best[0],best[3]/best[0]]:[255,255,255],n}}
const borderColor=()=>borderStats().B;
/* 배경이 아닌 픽셀의 색이 소수(로고, 글자, 화면 캡처)에 몰려 있는지. 사진은 명암 때문에 색이 넓게 퍼진다 */
function fewColors(){const {B}=borderStats(),o=orig.data,N=W*H,step=Math.max(1,Math.floor(N/250000)),cnt=new Map();let n=0;
  for(let i=0;i<N;i+=step){const p=i*4;if(o[p+3]<10||dist(o,p,...B)<=30)continue;n++;const k=(o[p]>>3)<<10|(o[p+1]>>3)<<5|(o[p+2]>>3);cnt.set(k,(cnt.get(k)||0)+1)}
  if(n<200)return true;let top=0;for(const v of[...cnt.values()].sort((a,b)=>b-a).slice(0,64))top+=v;return top/n>=0.85}
function borderUniform(){const {B,n}=borderStats(),o=orig.data;let k=0;
  const t=i=>{const p=i*4;if(o[p+3]<10||dist(o,p,...B)<30)k++};
  for(let x=0;x<W;x++){t(x);t((H-1)*W+x)}for(let y=0;y<H;y++){t(y*W);t(y*W+W-1)}return k/n}

/* 핵심: 배경과 섞인 가장자리 픽셀을 '전경색 x 투명도 + 배경색'으로 분리해서
   투명도는 정확히, 색은 배경색을 걷어낸 순수 전경색으로 되돌린다 */
function refine(core,B,full,R=4){
  const o=orig.data,N=W*H,nc=col.slice(),[br,bg_,bb]=B;
  /* d: 배경색에서 얼마나 먼지 (배경으로 확정된 곳은 후보에서 제외) */
  const d=new Float32Array(N);for(let i=0;i<N;i++)d[i]=core[i]?-1:dist(o,i*4,br,bg_,bb);
  /* 주변 R칸 안에서 배경과 가장 먼 픽셀 = 그 자리의 진짜 글자색 (가로, 세로 두 번에 나눠 계산) */
  const hv=new Float32Array(N),hi=new Int32Array(N),fv=new Float32Array(N),fi=new Int32Array(N);
  for(let y=0;y<H;y++){const r=y*W;for(let x=0;x<W;x++){let m=-2,mi=-1;for(let k=Math.max(0,x-R);k<=Math.min(W-1,x+R);k++)if(d[r+k]>m){m=d[r+k];mi=r+k}hv[r+x]=m;hi[r+x]=mi}}
  for(let x=0;x<W;x++)for(let y=0;y<H;y++){let m=-2,mi=-1;for(let k=Math.max(0,y-R);k<=Math.min(H-1,y+R);k++){const j=k*W+x;if(hv[j]>m){m=hv[j];mi=hi[j]}}fv[y*W+x]=m;fi[y*W+x]=mi}
  /* 손볼 범위: 전체(글자 안쪽까지) 또는 배경에서 R칸 이내 */
  let todo;
  if(full)todo=null;else{todo=new Uint8Array(N);const q=new Int32Array(N),dd=new Uint8Array(N);let h=0,t=0;for(let i=0;i<N;i++)if(core[i]){dd[i]=1;q[t++]=i}
    while(h<t){const i=q[h++];if(dd[i]>R)continue;const x=i%W,y=(i/W)|0;for(const n of[x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(n>=0&&!dd[n]){dd[n]=dd[i]+1;todo[n]=1;q[t++]=n}}}
  /* 로고의 실제 색 팔레트: 굵은 획 안쪽(주변도 모두 진한 곳)의 색을 모아 대표색을 뽑는다 */
  const pal=[];{const mn=new Float32Array(N),tmp=new Float32Array(N),r2=2;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){let m=1e9;for(let k=Math.max(0,x-r2);k<=Math.min(W-1,x+r2);k++)m=Math.min(m,d[y*W+k]);tmp[y*W+x]=m}
    for(let x=0;x<W;x++)for(let y=0;y<H;y++){let m=1e9;for(let k=Math.max(0,y-r2);k<=Math.min(H-1,y+r2);k++)m=Math.min(m,tmp[k*W+x]);mn[y*W+x]=m}
    const cnt=new Map();let tot=0;
    for(let i=0;i<N;i++){if(d[i]<40||mn[i]<0.9*d[i])continue;const p=i*4,k=(o[p]>>4)<<8|(o[p+1]>>4)<<4|(o[p+2]>>4);const e=cnt.get(k)||[0,0,0,0];e[0]++;e[1]+=o[p];e[2]+=o[p+1];e[3]+=o[p+2];cnt.set(k,e);tot++}
    if(tot>=30)for(const e of[...cnt.values()].sort((a,b)=>b[0]-a[0]).slice(0,8))if(e[0]>=Math.max(15,tot*0.02))pal.push([e[1]/e[0],e[2]/e[0],e[3]/e[0]])}
  for(let i=0;i<N;i++){if(core[i]||mask[i]===0||(todo&&!todo[i]))continue;
    const p=i*4,pr=o[p]-br,pg=o[p+1]-bg_,pb=o[p+2]-bb;
    /* 1순위: 팔레트 색과 배경색을 섞어서 이 픽셀이 나오는지 */
    let bestR=1e9,bestA=0,bestP=null;
    for(const P of pal){const ur=P[0]-br,ug=P[1]-bg_,ub=P[2]-bb,uu=ur*ur+ug*ug+ub*ub;if(uu<400)continue;
      const a=Math.max(0,Math.min(1.25,(pr*ur+pg*ug+pb*ub)/uu)),rr=Math.hypot(pr-a*ur,pg-a*ug,pb-a*ub);
      if(rr<Math.max(18,Math.sqrt(uu)*0.12)&&rr<bestR){bestR=rr;bestA=a;bestP=P}}
    if(bestP){if(bestA>=.96)continue;const al=bestA<.05?0:bestA;mask[i]=Math.min(mask[i],Math.round(al*255));
      if(al>0){const c=i*3;nc[c]=bestP[0];nc[c+1]=bestP[1];nc[c+2]=bestP[2]}continue}
    /* 2순위: 주변에서 배경과 가장 먼 색 기준 */
    const F=fi[i],dF=fv[i];if(F<0||dF<12){mask[i]=0;continue}
    const fp=F*4,fr=o[fp]-br,fg=o[fp+1]-bg_,fb=o[fp+2]-bb;
    let al=(pr*fr+pg*fg+pb*fb)/(fr*fr+fg*fg+fb*fb);if(al>=.96)continue;if(al<.05)al=0;
    mask[i]=Math.min(mask[i],Math.round(al*255));
    if(al>0){const c=i*3;nc[c]=o[fp];nc[c+1]=o[fp+1];nc[c+2]=o[fp+2]}}
  col=nc;
}
function flatRemove(){
  const o=orig.data,B=borderColor(),tol=+$('tol').value*1.2,core=new Uint8Array(W*H);
  mask.fill(255);col=new Uint8ClampedArray(W*H*3);for(let i=0;i<W*H;i++){col[i*3]=o[i*4];col[i*3+1]=o[i*4+1];col[i*3+2]=o[i*4+2]}
  const isBg=i=>o[i*4+3]<10||dist(o,i*4,...B)<=tol;
  if($('holes').checked){for(let i=0;i<W*H;i++)if(isBg(i))core[i]=1}
  else{const q=new Int32Array(W*H);let h=0,t=0;const push=i=>{if(!core[i]&&isBg(i)){core[i]=1;q[t++]=i}};
    for(let x=0;x<W;x++){push(x);push((H-1)*W+x)}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1)}
    while(h<t){const i=q[h++],x=i%W,y=(i/W)|0;if(x>0)push(i-1);if(x<W-1)push(i+1);if(y>0)push(i-W);if(y<H-1)push(i+W)}}
  for(let i=0;i<W*H;i++)if(core[i])mask[i]=0;
  refine(core,B,$('holes').checked);fillInside();
}
/* 자잘하게 떨어져 남은 점 지우기 */
function dropIslands(min){const lab=new Int32Array(W*H),q=new Int32Array(W*H);let id=0;
  for(let s0=0;s0<W*H;s0++){if(lab[s0]||mask[s0]===0)continue;id++;let h=0,t=0;lab[s0]=id;q[t++]=s0;
    while(h<t){const i=q[h++],x=i%W,y=(i/W)|0;for(const n of[x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(n>=0&&!lab[n]&&mask[n]>0){lab[n]=id;q[t++]=n}}
    if(t<min)for(let k=0;k<t;k++)mask[q[k]]=0}}
/* AI가 애매하게 남긴 배경 얼룩과 그림자 지우기: 확실한 덩어리(심지)를 찾고, 거기서 가까운 옅은 부분만 남긴다 */
function dropHaze(){const N=W*H,lab=new Int32Array(N),q=new Int32Array(N),size=[0];let big=0;
  for(let s0=0;s0<N;s0++){if(lab[s0]||mask[s0]<200)continue;const id=size.length;let h=0,t=0;lab[s0]=id;q[t++]=s0;
    while(h<t){const i=q[h++],x=i%W,y=(i/W)|0;for(const n of[x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(n>=0&&!lab[n]&&mask[n]>=200){lab[n]=id;q[t++]=n}}
    size.push(t);if(t>big)big=t}
  if(big<N*.002)return;
  const D=Math.max(4,Math.round(Math.min(W,H)*.012)),dd=new Uint16Array(N);let h=0,t=0;
  for(let i=0;i<N;i++)if(lab[i]&&size[lab[i]]>=big*.01){dd[i]=1;q[t++]=i}
  while(h<t){const i=q[h++];if(dd[i]>D)continue;const x=i%W,y=(i/W)|0;for(const n of[x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(n>=0&&!dd[n]&&mask[n]>0){dd[n]=dd[i]+1;q[t++]=n}}
  for(let i=0;i<N;i++)if(!dd[i])mask[i]=0}
/* 배경이 단색인 상품 사진: AI 결과와 배경색을 함께 본다.
   테두리에서 출발해 '배경색에 가깝고, AI도 배경이라 보고, 경계선이 없는' 곳만 배경으로 채운다.
   흰 상품이 크림색 배경 위에 있어도 상품 안쪽까지 번지지 않는다 */
function aiUniform(){
  const o=orig.data,N=W*H,{B}=borderStats(),d=new Float32Array(N),g=new Float32Array(N),g3=new Float32Array(N),bgm=new Uint8Array(N),q=new Int32Array(N),ai=mask.slice();
  /* 큰 사진(고해상도 캡처)도 같은 기준이 되도록 거리 단위를 크기에 맞춘다 */
  const K=Math.max(2,Math.round(Math.min(W,H)/290)),RO=Math.max(2,Math.round(Math.min(W,H)/440));
  for(let i=0;i<N;i++)d[i]=dist(o,i*4,...B);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x,u=(i-W)*4,dn=(i+W)*4,l=(i-1)*4,r=(i+1)*4;
    g[i]=Math.max(Math.abs(o[u]-o[dn])+Math.abs(o[u+1]-o[dn+1])+Math.abs(o[u+2]-o[dn+2]),Math.abs(o[l]-o[r])+Math.abs(o[l+1]-o[r+1])+Math.abs(o[l+2]-o[r+2]))}
  /* 몇 칸 떨어진 곳끼리 비교한 경계: 흰 접시와 크림색 배경 사이처럼 흐릿한 윤곽도 잡는다 */
  for(let y=K;y<H-K;y++)for(let x=K;x<W-K;x++){const i=y*W+x,u=(i-K*W)*4,dn=(i+K*W)*4,l=(i-K)*4,r=(i+K)*4;
    g3[i]=Math.max(Math.abs(o[u]-o[dn])+Math.abs(o[u+1]-o[dn+1])+Math.abs(o[u+2]-o[dn+2]),Math.abs(o[l]-o[r])+Math.abs(o[l+1]-o[r+1])+Math.abs(o[l+2]-o[r+2]))}
  const cand=i=>g[i]<18&&g3[i]<22&&((mask[i]<64&&d[i]<70)||(mask[i]<128&&d[i]<25));
  let h=0,t=0;const push=i=>{if(!bgm[i]&&cand(i)){bgm[i]=1;q[t++]=i}};
  for(let x=0;x<W;x++){push(x);push((H-1)*W+x)}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1)}
  while(h<t){const i=q[h++],x=i%W,y=(i/W)|0;if(x>0)push(i-1);if(x<W-1)push(i+1);if(y>0)push(i-W);if(y<H-1)push(i+W)}
  /* 남은 덩어리 중 너무 작거나 AI가 배경이라 본 것(그림자 등)은 버린다 */
  const lab=new Int32Array(N),min=Math.max(30,N*0.002);
  for(let s0=0;s0<N;s0++){if(bgm[s0]||lab[s0])continue;let hh=0,tt=0,sa=0;lab[s0]=1;q[tt++]=s0;
    while(hh<tt){const i=q[hh++];sa+=mask[i];const x=i%W,y=(i/W)|0;for(const n of[x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(n>=0&&!bgm[n]&&!lab[n]){lab[n]=1;q[tt++]=n}}
    if(tt<min||sa/tt<90)for(let k=0;k<tt;k++)bgm[q[k]]=1}
  /* AI도 확신이 없는 곳에 남은 가느다란 배경 줄은 걷어낸다 (열림 연산) */
  {const fg=new Uint8Array(N);for(let i=0;i<N;i++)fg[i]=bgm[i]?0:1;
    const box=(src,isMin)=>{const t=new Uint8Array(N),r=new Uint8Array(N);
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=isMin?1:0;for(let k=Math.max(0,x-RO);k<=Math.min(W-1,x+RO);k++){const s2=src[y*W+k];if(isMin?!s2:s2){v=isMin?0:1;break}}t[y*W+x]=v}
      for(let x=0;x<W;x++)for(let y=0;y<H;y++){let v=isMin?1:0;for(let k=Math.max(0,y-RO);k<=Math.min(H-1,y+RO);k++){const s2=t[k*W+x];if(isMin?!s2:s2){v=isMin?0:1;break}}r[y*W+x]=v}return r};
    const op=box(box(fg,true),false);for(let i=0;i<N;i++)if(fg[i]&&!op[i]&&ai[i]<128)bgm[i]=1;
    lab.fill(0);for(let s0=0;s0<N;s0++){if(bgm[s0]||lab[s0])continue;let hh=0,tt=0;lab[s0]=1;q[tt++]=s0;
      while(hh<tt){const i=q[hh++],x=i%W,y=(i/W)|0;for(const n of[x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(n>=0&&!bgm[n]&&!lab[n]){lab[n]=1;q[tt++]=n}}
      if(tt<min)for(let k=0;k<tt;k++)bgm[q[k]]=1}}
  for(let i=0;i<N;i++)mask[i]=bgm[i]?0:255;
  /* 경계 2칸만 배경색과 상품색을 갈라 부드럽게 */
  const R=3,nc=col.slice(),edge=new Uint8Array(N);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!mask[i])continue;
    for(let yy=Math.max(0,y-2);yy<=Math.min(H-1,y+2)&&!edge[i];yy++)for(let xx=Math.max(0,x-2);xx<=Math.min(W-1,x+2);xx++)if(!mask[yy*W+xx]){edge[i]=1;break}}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!edge[i])continue;
    let fr=0,fg=0,fb=0,fn=0;
    for(let yy=Math.max(0,y-R);yy<=Math.min(H-1,y+R);yy++)for(let xx=Math.max(0,x-R);xx<=Math.min(W-1,x+R);xx++){const j=yy*W+xx;if(mask[j]&&!edge[j]){const p=j*4;fr+=o[p];fg+=o[p+1];fb+=o[p+2];fn++}}
    if(!fn)continue;const Fr=fr/fn-B[0],Fg=fg/fn-B[1],Fb=fb/fn-B[2],ff=Fr*Fr+Fg*Fg+Fb*Fb;if(ff<900)continue;
    const p=i*4,pr=o[p]-B[0],pg=o[p+1]-B[1],pb=o[p+2]-B[2];let al=(pr*Fr+pg*Fg+pb*Fb)/ff;al=Math.max(0,Math.min(1,al));
    if(al>=.97)continue;mask[i]=al<.06?0:Math.round(al*255);
    if(al>=.5){const c=i*3;nc[c]=B[0]+pr/al;nc[c+1]=B[1]+pg/al;nc[c+2]=B[2]+pb/al}else if(al>0){const c=i*3;nc[c]=fr/fn;nc[c+1]=fg/fn;nc[c+2]=fb/fn}}
  col=nc;
}
/* AI 결과 다듬기: 흐릿하게 남은 배경 얼룩 제거 + 가장자리 배경색 걷어내기 */
function aiCleanup(){
  const o=orig.data,R=4,{B}=borderStats(),uni=borderUniform()>=0.6,nc=col.slice();
  for(let i=0;i<W*H;i++){const m=mask[i];if(m<20||(uni&&m<250&&dist(o,i*4,...B)<40))mask[i]=0;else if(m>235)mask[i]=255}
  dropHaze();
  dropIslands(Math.max(20,W*H*0.0002));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,m=mask[i];if(m===0||m===255)continue;
    let sr=0,sg=0,sb=0,sn=0,fr=0,fg=0,fb=0,fn=0;
    for(let yy=Math.max(0,y-R);yy<=Math.min(H-1,y+R);yy++)for(let xx=Math.max(0,x-R);xx<=Math.min(W-1,x+R);xx++){const j=yy*W+xx,p=j*4;
      if(mask[j]===0){sr+=o[p];sg+=o[p+1];sb+=o[p+2];sn++}else if(mask[j]===255){fr+=o[p];fg+=o[p+1];fb+=o[p+2];fn++}}
    if(!sn||!fn)continue;const br=sr/sn,bg2=sg/sn,bb=sb/sn,Fr=fr/fn-br,Fg=fg/fn-bg2,Fb=fb/fn-bb,ff=Fr*Fr+Fg*Fg+Fb*Fb;
    const p=i*4,pr=o[p]-br,pg=o[p+1]-bg2,pb=o[p+2]-bb;
    if(ff<=1600)continue;let a=(pr*Fr+pg*Fg+pb*Fb)/ff;a=Math.max(0,Math.min(1,a));a=Math.min(a,m/255*1.15);mask[i]=a<.06?0:Math.round(a*255);
    if(a>=.5){const c=i*3;nc[c]=br+pr/a;nc[c+1]=bg2+pg/a;nc[c+2]=bb+pb/a}else if(a>0){const c=i*3;nc[c]=fr/fn;nc[c+1]=fg/fn;nc[c+2]=fb/fn}}
  col=nc;
}

/* 색 클릭: 누른 색과 비슷하게 이어진 영역 + 그 가장자리 */
function wand(s){const o=orig.data,C=[o[s*4],o[s*4+1],o[s*4+2]],tol=Math.max(14,+$('tol').value*1.2),core=new Uint8Array(W*H),q=new Int32Array(W*H);let h=0,t=0;
  const push=i=>{if(!core[i]&&dist(o,i*4,...C)<=tol){core[i]=1;q[t++]=i}};push(s);
  while(h<t){const i=q[h++],x=i%W,y=(i/W)|0;mask[i]=0;if(x>0)push(i-1);if(x<W-1)push(i+1);if(y>0)push(i-W);if(y<H-1)push(i+W)}
  if(t)refine(core,C,false)}

/* 손보기: 붓과 색 클릭 */
let drawing=false,last=null;
function pt(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height,s:W/r.width}}
function dab(x,y,rad){const val=tool==='erase'?0:255,x0=Math.max(0,Math.floor(x-rad-1)),x1=Math.min(W,Math.ceil(x+rad+1)),y0=Math.max(0,Math.floor(y-rad-1)),y1=Math.min(H,Math.ceil(y+rad+1));
  for(let yy=y0;yy<y1;yy++)for(let xx=x0;xx<x1;xx++){const d=Math.hypot(xx+.5-x,yy+.5-y),cov=Math.max(0,Math.min(1,rad-d+.5));if(!cov)continue;const i=yy*W+xx;
    if(val){mask[i]=Math.max(mask[i],cov*255);if(cov>.5){const o=orig.data;col[i*3]=o[i*4];col[i*3+1]=o[i*4+1];col[i*3+2]=o[i*4+2]}}else mask[i]=Math.min(mask[i],(1-cov)*255)}
  return[x0,y0,x1,y1]}
function stroke(a,b){const rad=+$('size').value/2*b.s,steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/(rad/3)));let bx=[W,H,0,0];
  for(let k=1;k<=steps;k++){const r=dab(a.x+(b.x-a.x)*k/steps,a.y+(b.y-a.y)*k/steps,rad);bx=[Math.min(bx[0],r[0]),Math.min(bx[1],r[1]),Math.max(bx[2],r[2]),Math.max(bx[3],r[3])]}
  if(bx[2]>bx[0])render(...bx)}
function moveBrush(e){const b=$('brush');if(!tool||tool==='wand'||tool==='lasso'||!orig){b.style.display='none';return}const sr=stage.getBoundingClientRect(),s=+$('size').value;
  b.style.cssText=`display:block;width:${s}px;height:${s}px;left:${e.clientX-sr.left}px;top:${e.clientY-sr.top}px`}
cv.addEventListener('pointerdown',e=>{if(!orig||running)return;
  if(!tool){status('지우개, 복원 붓, 색 클릭 중 하나를 고르면 직접 손볼 수 있어요.');return}
  const p=pt(e);
  if(tool==='wand'){const x=Math.floor(p.x),y=Math.floor(p.y);if(x<0||y<0||x>=W||y>=H)return;pushUndo();wand(y*W+x);render();return}
  if(tool==='lasso'){pushUndo();lasso=[p];drawing=true;last=p;cv.setPointerCapture(e.pointerId);return}
  pushUndo();if(tool==='restore')col=col.slice();drawing=true;last=p;cv.setPointerCapture(e.pointerId);stroke(p,p)});
/* 올가미: 그리는 동안 선을 보여주고, 손을 떼면 안쪽을 원본으로 되살린다 */
let lasso=null;
function lassoLine(a,b){ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash([]);
  ctx.strokeStyle='rgba(0,0,0,.65)';ctx.lineWidth=4*b.s;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  ctx.strokeStyle='#fff';ctx.lineWidth=2*b.s;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore()}
function lassoEnd(){const pts=lasso;lasso=null;if(!pts||pts.length<3){render();return}
  const c=new OffscreenCanvas(W,H),x=c.getContext('2d');x.fillStyle='#000';x.beginPath();x.moveTo(pts[0].x,pts[0].y);for(const q of pts)x.lineTo(q.x,q.y);x.closePath();x.fill();
  const a=x.getImageData(0,0,W,H).data,o=orig.data;col=col.slice();let n=0;
  for(let i=0;i<W*H;i++){const v=a[i*4+3];if(!v)continue;if(v>mask[i]){mask[i]=v;n++}if(v>127){col[i*3]=o[i*4];col[i*3+1]=o[i*4+1];col[i*3+2]=o[i*4+2]}}
  render();status(n?'둘러 그린 안쪽을 되살렸어요. 넘친 곳은 지우개로 다듬으세요.':'바뀐 곳이 없어요. 지워진 부분을 둘러 그려 보세요.')}
cv.addEventListener('pointermove',e=>{moveBrush(e);if(!drawing)return;const p=pt(e);if(lasso){if(Math.hypot(p.x-last.x,p.y-last.y)<1.5*p.s)return;lasso.push(p);lassoLine(last,p);last=p;return}stroke(last,p);last=p});
for(const ev of['pointerup','pointercancel'])cv.addEventListener(ev,()=>{if(drawing&&lasso)lassoEnd();drawing=false});
cv.addEventListener('pointerleave',()=>{$('brush').style.display='none'});

/* 내보내기 */
let sq=0;function setSq(v){sq=+v;seg('sqSeg','sq',String(sq));$('sqHint').hidden=!sq;$('trimRow').style.display=sq?'none':'flex';store.set('sq',sq)}
$('sqSeg').onclick=e=>{const b=e.target.closest('button');if(b)setSq(b.dataset.sq)};
function exportCanvas(){
  let x0=0,y0=0,x1=W,y1=H;
  if($('trim').checked||sq){x0=W;y0=H;x1=0;y1=0;const d=out.data;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>8){if(x<x0)x0=x;if(x>=x1)x1=x+1;if(y<y0)y0=y;if(y>=y1)y1=y+1}
    if(x1<=x0){x0=0;y0=0;x1=W;y1=H}}
  const c=document.createElement('canvas');c.width=sq||x1-x0;c.height=sq||y1-y0;const x=c.getContext('2d');
  const tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;tmp.getContext('2d').putImageData(out,0,0);
  if(fmt==='jpg'){x.fillStyle=$('jbg').value;x.fillRect(0,0,c.width,c.height)}
  if(sq){/* 정사각 대표이미지: 가운데, 둘레 8% 여백. 작은 원본을 키우면 흐려져서 1.5배까지만 키운다 */
    const w=x1-x0,h=y1-y0,k=Math.min(sq*.84/w,sq*.84/h,1.5),dw=Math.round(w*k),dh=Math.round(h*k);
    const cut=document.createElement('canvas');cut.width=w;cut.height=h;cut.getContext('2d').drawImage(tmp,x0,y0,w,h,0,0,w,h);
    const src=k<1?Site.shrink(cut,dw):cut;x.imageSmoothingQuality='high';x.drawImage(src,0,0,src.width,src.height,Math.round((sq-dw)/2),Math.round((sq-dh)/2),dw,dh);return c}
  x.drawImage(tmp,x0,y0,c.width,c.height,0,0,c.width,c.height);return c}
const toBlob=(c,type,q)=>new Promise(r=>c.toBlob(r,type,q));
async function save(){
  if(!orig)return;const c=exportCanvas(),type={png:'image/png',jpg:'image/jpeg',webp:'image/webp'}[fmt];
  const blob=await toBlob(c,type,.95);const name=($('fname').value.trim()||'누끼').replace(/[\\/:*?"<>|]/g,'_')+'.'+fmt;
  try{const ok=await Site.save(blob,name);status(ok?name+' 저장했어요.':'저장을 취소했어요.',ok?'ok':'')}
  catch{status('여기서는 바로 저장이 안 돼요. 아래 이미지를 우클릭해서 저장하세요.','err');showFallback(blob)}
}
let fbUrl=null;
function showFallback(blob){if(fbUrl)URL.revokeObjectURL(fbUrl);fbUrl=URL.createObjectURL(blob);$('fbImg').src=fbUrl;$('fallback').style.display='block'}
async function copy(){
  if(!orig)return;
  try{const pending=toBlob(exportCanvas(),'image/png');await navigator.clipboard.write([new ClipboardItem({'image/png':pending})]);status('복사했어요. 카톡, 문서 등에 Ctrl+V 하세요.','ok')}
  catch{status('여기서는 복사가 막혀 있어요. 저장 버튼을 써 주세요.','err')}
}
$('save').onclick=save;$('copy').onclick=copy;

/* 단축키 */
document.addEventListener('keydown',e=>{const typing=document.activeElement?.tagName==='INPUT'&&document.activeElement.type==='text';
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!typing){e.preventDefault();undo()}
  else if(e.key==='Escape'&&tool)setTool(tool)});

/* 저장한 설정 복원 */
setMode('ai');$('holes').checked=store.get('holes',true);setBg(store.get('bg',''));setFmt(store.get('fmt','png'));
$('tol').value=store.get('tol',28);$('tolV').textContent=$('tol').value;$('size').value=store.get('size',30);$('sizeV').textContent=$('size').value;
$('jbg').value=store.get('jbg','#ffffff');$('trim').checked=store.get('trim',true);setSq(store.get('sq',0));


/* 샘플: 흰 배경 위 두 색 로고를 그려서 바로 처리 */
$('sample').onclick=async()=>{try{await document.fonts.load('700 120px "IBM Plex Sans KR"')}catch{}
  const c=document.createElement('canvas');c.width=960;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,960,420);
  x.fillStyle='#d8432b';x.beginPath();x.arc(170,210,78,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(170,210,34,0,7);x.fill();
  x.fillStyle='#233046';x.font='700 112px "IBM Plex Sans KR",sans-serif';x.textBaseline='middle';x.fillText('모래알',290,196);
  x.font='500 34px "IBM Plex Sans KR",sans-serif';x.fillStyle='#5b6474';x.fillText('생활 도구 상점',294,296);
  c.toBlob(b=>b&&load(b),'image/png')};


}
