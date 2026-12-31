/* 떡도구 공통 스크립트: 숫자 입력, 저장, 복사, 알림, 등장 모션 */
window.Site=(()=>{
  const L=window.SITE_T||{};
  const $=id=>document.getElementById(id);
  const won=n=>(Math.round(n)).toLocaleString('ko-KR');
  const num=el=>{const v=String(el.value).replace(/[^\d.-]/g,'');return v===''||v==='-'?0:Number(v)};
  /* 금액 입력칸: 천 단위 쉼표 자동 */
  function money(el,onChange){
    const fmt=()=>{const pos=el.value.length-el.selectionStart;const raw=el.value.replace(/[^\d]/g,'');el.value=raw?Number(raw).toLocaleString('ko-KR'):'';try{const p=Math.max(0,el.value.length-pos);el.setSelectionRange(p,p)}catch{}};
    el.addEventListener('input',()=>{fmt();onChange&&onChange()});fmt();
  }
  let tt;function toast(t){let el=$('toast');if(!el){el=document.createElement('div');el.id='toast';el.className='toast';el.setAttribute('role','status');document.body.appendChild(el)}el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),1800)}
  async function copy(text){try{await navigator.clipboard.writeText(text);toast(L.copied||'복사했어요')}catch{toast(L.copyFail||'복사가 막혀 있어요. 직접 선택해서 복사하세요')}}
  /* 파일 저장: Claude 미리보기에서는 저장 기능, 일반 사이트에서는 바로 내려받기 */
  let dlp=null;if(window.claude?.use)dlp=window.claude.use('downloads').catch(()=>null);
  async function save(blob,name){
    const dl=dlp?await dlp:null;
    if(dl){try{await dl.save({filename:name,data:blob});return true}catch(e){if(e?.code==='declined')return false}}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return true;
  }
  const store={get(k,d){try{const v=localStorage.getItem('dg_'+k);return v===null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('dg_'+k,JSON.stringify(v))}catch{}}};
  function seg(id,attr,val){for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset[attr]===val))}
  function bump(el){el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
  /* 휴대폰에서 메뉴가 넘칠 때 지금 페이지 메뉴를 가운데로 */
  addEventListener('DOMContentLoaded',()=>{const nav=document.querySelector('.top nav'),cur=nav?.querySelector('[aria-current]');if(nav&&cur&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft=cur.offsetLeft-nav.offsetLeft-(nav.clientWidth-cur.offsetWidth)/2});
  /* 아래 구역 등장 */
  if('IntersectionObserver' in window){document.documentElement.classList.add('js');
    const ro=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('in');ro.unobserve(e.target)}},{threshold:0});
    addEventListener('DOMContentLoaded',()=>{for(const el of document.querySelectorAll('.reveal'))ro.observe(el)});
    setTimeout(()=>{for(const el of document.querySelectorAll('.reveal'))el.classList.add('in')},4000)}
  /* 이미지 공용: 반씩 여러 번 줄여 계단 현상을 막는 축소, ZIP 저장 */
  function shrink(src,tw){let c=src,w=src.width,h=src.height;
    while(w/2>=tw){const n=document.createElement('canvas');n.width=Math.round(w/2);n.height=Math.round(h/2);const x=n.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,n.width,n.height);c=n;w=n.width;h=n.height}
    return c}
  let zipLib=null;
  const root=(document.currentScript?.src||'').replace(/assets\/site\.js.*$/,'');
  const loadZip=()=>zipLib||(zipLib=new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=root+'assets/jszip.min.js';sc.onload=()=>res(window.JSZip);sc.onerror=()=>{zipLib=null;rej()};document.head.appendChild(sc)}));
  async function zip(parts,name){try{const JSZip=await loadZip();const z=new JSZip();for(const p of parts)z.file(p.name,p.blob);const b=await z.generateAsync({type:'blob'});return save(b,`${name}.zip`)}catch{toast(L.zipFail||'ZIP을 만들지 못했어요. 한 장씩 저장해 주세요');return false}}
  /* 급여 계산 공용. 연말정산(2026년 귀속)처럼 연도를 안 넣으면 2026년 요율. 2027 고용보험 1.0%는 2026-12-29 국무회의 의결분. 근로자 부담분 기준, 보험료는 10원 미만 버림 */
  const R26={np:.0475,npMin:410000,npMax:6590000,hi:.03595,lt:.1314,ei:.009};
  const R27={...R26,np:.05,lt:.139,ei:.01},RATE={2026:R26,2027:R27},payYear=()=>new Date().getFullYear()>=2027?'2027':'2026';
  const f10=x=>Math.floor(x/10+1e-7)*10;
  function ins(taxable,y){const R=RATE[y]||R26,base=Math.min(Math.max(taxable,R.npMin),R.npMax);
    const np=taxable>0?f10(base*R.np):0,hi=f10(taxable*R.hi),lt=f10(hi*R.lt),ei=f10(taxable*R.ei);return{np,hi,lt,ei,sum:np+hi+lt+ei}}
  /* 근로소득 간이세액표(2026.2.27 시행) 값을 그대로 내는 식. 구간 가운데 금액, 표에 들어간 국민연금(4.5%, 상한 449만)과 세액공제 기준을 써야 표와 원 단위까지 맞음. 월 1천만 원부터는 표 끝의 계산식 */
  function incomeTax(monthTaxable,fam){
    if(monthTaxable<=0)return{it:0,lit:0};
    const m=Math.min(monthTaxable,1e7),w=m<15e5?5e3:m<3e6?1e4:2e4,mid=m<1e7?Math.floor(m/w)*w+w/2:m,g=mid*12,f=Math.max(1,fam);
    const ed=g<=5e6?g*.7:g<=15e6?3.5e6+(g-5e6)*.4:g<=45e6?7.5e6+(g-15e6)*.15:g<=1e8?12e6+(g-45e6)*.05:14.75e6+(g-1e8)*.02;
    const[sb,r1,r2,r3]=f>=3?[5e6,.07,.05,.03]:f>=2?[3.6e6,.04,.02,.01]:[3.1e6,.04,.015,.005];/* 특별소득공제: 가족 1명, 2명, 3명 이상 */
    const sp=sb+(g<=3e7?g*r1:g<=4.5e7?g*r1-(g-3e7)*.05:g<=7e7?g*r2:g*r3)+(f>=3?Math.max(0,g-4e7)*.04:0);
    const tb=Math.max(0,g-ed-1.5e6*f-f10(Math.min(mid,4.49e6)*.045)*12-sp);
    const B=[[14e6,.06],[5e7,.15],[8.8e7,.24],[1.5e8,.35]];let t=0,prev=0;for(const[cap,r]of B){if(tb>prev)t+=(Math.min(tb,cap)-prev)*r;prev=cap}
    const c=t<=5e5?t*.55:275000+(t-5e5)*.3,lim=g<=3.3e7?740000:g<=5.5e7?660000:g<=7e7?630000:500000;
    let it=f10(Math.max(0,t-Math.min(c,lim))/12);
    const x=monthTaxable;if(x>1e7)it=f10(it+(x<=14e6?25000+(x-1e7)*.98*.35:x<=28e6?1397000+(x-14e6)*.98*.38:x<=3e7?6610600+(x-28e6)*.98*.4:x<=45e6?7394600+(x-3e7)*.4:x<=87e6?13394600+(x-45e6)*.42:31034600+(x-87e6)*.45));
    return{it,lit:f10(it*.1)}}
  /* 다국어판 공용: 쉼표 소수점도 읽는 숫자 변환, 언어별 숫자 표시 */
  function pnum(v){let s=String(v).replace(/[\s\u00a0\u202f']/g,'');const c=s.includes(','),d=s.includes('.');
    if(c&&d)s=s.lastIndexOf(',')>s.lastIndexOf('.')?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
    else if(c)s=/^-?\d{1,3}(,\d{3})+$/.test(s)?s.replace(/,/g,''):s.replace(',','.');
    else if(d&&/^-?\d{1,3}(\.\d{3}){2,}$/.test(s))s=s.replace(/\./g,'');
    else if(d&&/^-?\d{1,3}\.\d{3}$/.test(s)&&/,/.test(new Intl.NumberFormat(document.documentElement.lang||'en').format(1.5)))s=s.replace('.','');
    const n=parseFloat(s.replace(/[^\d.-]/g,''));return isFinite(n)?n:NaN}
  const fmt=(n,d=2,min=0)=>new Intl.NumberFormat(document.documentElement.lang||'en',{maximumFractionDigits:d,minimumFractionDigits:min}).format(n);
  return {pnum,fmt,$,won,num,money,toast,copy,save,store,seg,bump,shrink,zip,R26,RATE,payYear,ins,incomeTax};
})();
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
