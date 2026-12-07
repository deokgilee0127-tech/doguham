const W=ms=>new Promise(r=>setTimeout(r,ms));const AF=Object.getPrototypeOf(async function(){}).constructor;
const out=[];
for(const [k,q,n] of JOBS){
  if(!location.pathname.includes('listing-editor/create')){const a=[...document.querySelectorAll('a')].find(a=>a.innerText.trim()==='Add a listing'||a.href.endsWith('/listing-editor/create'));if(a)a.click();else{out.push(k+': no add link');break;}
    for(let i=0;i<30&&!document.querySelector('#field-listingImages input[type=file]');i++)await W(500);await W(1500);}
  try{out.push(k+' '+await new AF('KEY','CATQ','CATN','PUBLISH','K',SRC)(k,q,n,true,K));}catch(e){out.push(k+' ERR '+e.message);break;}
  await W(2000);
}
return out.join('\n');
