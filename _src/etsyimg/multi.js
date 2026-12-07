const W=ms=>new Promise(r=>setTimeout(r,ms));const AF=Object.getPrototypeOf(async function(){}).constructor;
const out=[];
for(const [k,q,n] of JOBS){
  if(!location.pathname.includes('listing-editor/create')||document.querySelector('#listing-title-input')?.value){
    const b=[...document.querySelectorAll('button')].find(a=>a.textContent.trim()==='Add a listing');if(!b){out.push(k+': no add btn');break;}b.click();await W(2000);
    const d=[...document.querySelectorAll('[role=dialog]')].find(d=>d.offsetParent&&d.textContent.includes('Choose a listing method'));d.querySelector('a').click();
    for(let i=0;i<30&&!document.querySelector('#field-listingImages input[type=file]');i++)await W(500);await W(2000);}
  try{const r=await new AF('KEY','CATQ','CATN','PUBLISH','K',SRC)(k,q,n,true,K);out.push(k+' '+r);window.__prog=out.join('\n');if(String(r).startsWith('no cat')||!location.pathname.includes('/tools/listings'))break;}catch(e){out.push(k+' ERR '+e.message);break;}
  await W(2000);
}
return out.join('\n');
