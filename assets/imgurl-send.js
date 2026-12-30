/* 도구 결과를 '이미지 URL 만들기'로 넘긴다. 이 기기의 브라우저 저장소(IndexedDB)에 잠깐 담을 뿐 서버로 보내지 않는다.
   도구 페이지는 window.DG_OUT = () => [{blob,name}] 만 정해 두면 된다. */
window.DGOut=(()=>{
  const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('dg_out',1);r.onupgradeneeded=()=>r.result.createObjectStore('o');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const tx=async f=>{const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction('o','readwrite'),r=f(t.objectStore('o'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}};
  return{
    put:fs=>tx(s=>s.put({t:Date.now(),fs},'v')),
    /* 한 번 꺼내면 지운다. 하루 넘게 지난 것은 버린다 */
    async take(){try{const v=await tx(s=>{const r=s.get('v');s.delete('v');return r});return v&&Date.now()-v.t<864e5?v.fs:[]}catch{return[]}}
  }})();
/* 도구 페이지가 DG_OUT을 정한 다음에 확인하려고 한 박자 늦춘다 */
addEventListener('DOMContentLoaded',()=>setTimeout(()=>{const b=document.getElementById('toUrl');if(!b||!window.DG_OUT)return;
  if(!b.dataset.live&&/^(www\.)?tteokdogu\.com$/.test(location.hostname))return;
  b.hidden=false;b.onclick=async()=>{let o=[];try{o=(await window.DG_OUT())||[]}catch{}if(!o.length)return Site.toast('먼저 이미지를 넣어 주세요');
    try{await DGOut.put(o.map(x=>new File([x.blob],x.name,{type:x.blob.type})));location.href=b.dataset.to}catch{Site.toast('이 브라우저에서는 바로 넘길 수 없어요. 저장한 뒤 올려 주세요')}}}));
