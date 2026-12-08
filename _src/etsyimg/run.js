const S='09d712badc05e07b4fbda481fbd27125d492b8b5',RAW='https://raw.githubusercontent.com/deokgilee0127-tech/doguham/';
const W=ms=>new Promise(r=>setTimeout(r,ms));
const set=(el,v)=>{const p=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.dispatchEvent(new Event('blur',{bubbles:true}));};
const D=await (await fetch(RAW+S+'/_src/etsyimg/data.json')).json();const x=D.find(d=>d.key===KEY);
for(let i=0;i<20&&!document.querySelector('#listing-title-input');i++){const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Switch to standard list'));if(b)b.click();await W(500);}
let dt=new DataTransfer();for(const n of x.img){const b=await (await fetch(RAW+'claude/project-thread-cy6sgw/_src/etsyimg/'+x.key+'/'+n)).blob();dt.items.add(new File([b],x.key+'-'+n,{type:'image/jpeg'}));}
let inp=document.querySelector('#field-listingImages input[type=file]');inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));await W(4000);
const cat=document.querySelector('[role=combobox][placeholder="Type to search"], input[aria-label="Category"]')||[...document.querySelectorAll('input')].find(e=>e.labels?.[0]?.innerText.trim()==='Category');
let opt;for(let t=0;t<4&&!opt;t++){cat.focus();set(cat,'');await W(300);set(cat,CATQ);await W(2000);opt=[...document.querySelectorAll('[role=listbox] [role=option]')].find(o=>o.textContent.trim().startsWith(CATN));}
if(!opt){return 'no cat: '+[...document.querySelectorAll('[role=listbox] [role=option]')].map(o=>o.textContent).join('|');}
opt.click();await W(2000);
const tb=document.querySelector('#category-mixed-listing-type');
if(tb){tb.click();await W(600);const lb=document.getElementById(tb.getAttribute('aria-controls'));const dg=[...(lb||document).querySelectorAll('[role=option]')].find(o=>o.textContent.trim()==='Digital');dg&&dg.click();await W(1500);}
// files
const kb=new Uint8Array(K.match(/../g).map(h=>parseInt(h,16)));const key=await crypto.subtle.importKey('raw',kb,'AES-GCM',false,['decrypt']);
dt=new DataTransfer();for(const [h,n] of x.enc){const buf=new Uint8Array(await (await fetch(RAW+'claude/project-thread-cy6sgw/_src/etsyenc/'+h+'.bin')).arrayBuffer());const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12));dt.items.add(new File([pt],n,{type:n.endsWith('.pdf')?'application/pdf':n.endsWith('.zip')?'application/zip':n.endsWith('.docx')?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));}
inp=document.querySelector('#field-digitalFiles input[type=file]');inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));await W(3000);
set(document.querySelector('#listing-title-input'),x.t);set(document.querySelector('#listing-description-textarea'),x.d);
const tg=document.querySelector('#listing-tags-input');for(const t of x.tags){set(tg,t);await W(150);[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Add').click();await W(250);}
set(document.querySelector('#listing-price-input'),String(x.p));set(document.querySelector('#listing-quantity-input'),'999');
const r=(n,txt)=>[...document.querySelectorAll(`input[name=${n}]`)].find(e=>(e.labels?.[0]?.innerText||'').startsWith(txt)||e.value===txt);
r('whoMade','I did').click();await W(400);r('isSupply','A finished product').click();await W(400);const ai=r('whatContent','ai_gen');ai&&ai.click();await W(1000);
const m=document.querySelector('main').innerText;
const chk={title:document.querySelector('#listing-title-input').value.length,tags:(m.match(/All 13 used/)||['?'])[0],files:x.enc.every(([h,n])=>m.includes(n)),imgs:document.querySelectorAll('#field-listingImages img').length,type:m.includes('What type of item is it? \nDigital')||m.includes('Digital files')};
if(!PUBLISH) return chk;
[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Publish').pop().click();await W(1500);
const c=[...document.querySelectorAll('[role=alertdialog] button')].find(b=>b.textContent.trim()==='Publish'&&b.offsetParent);if(c)c.click();await W(6000);
return JSON.stringify(chk)+' -> '+location.pathname+' '+[...document.querySelectorAll('[role=alert],[role=alertdialog]')].filter(d=>d.offsetParent).map(d=>d.innerText.slice(0,200)).join('#');
