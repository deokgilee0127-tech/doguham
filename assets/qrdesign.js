/* 찰떡도구 디자인 QR 그리기 엔진. qrcode-generator(qrcode.js)로 만든 무늬를 SVG로 그린다.
   QRD.svg(qr, opt) -> {svg, w, h}  (w, h는 칸 단위. 그림 크기는 px로 따로 정함)
   모든 처리는 브라우저 안에서만 한다. */
(function(){
  const f=v=>+v.toFixed(3);
  // 모서리마다 반지름이 다른 사각형 경로 [tl,tr,br,bl]
  function rr(x,y,w,h,r){const[a,b,c,d]=Array.isArray(r)?r:[r,r,r,r];
    let p=`M${f(x+a)} ${f(y)}H${f(x+w-b)}`;if(b)p+=`A${f(b)} ${f(b)} 0 0 1 ${f(x+w)} ${f(y+b)}`;
    p+=`V${f(y+h-c)}`;if(c)p+=`A${f(c)} ${f(c)} 0 0 1 ${f(x+w-c)} ${f(y+h)}`;
    p+=`H${f(x+d)}`;if(d)p+=`A${f(d)} ${f(d)} 0 0 1 ${f(x)} ${f(y+h-d)}`;
    p+=`V${f(y+a)}`;if(a)p+=`A${f(a)} ${f(a)} 0 0 1 ${f(x+a)} ${f(y)}`;return p+'Z'}
  // 정렬 패턴 위치(버전 1~40)
  const AP=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]];
  function aligns(n){const v=(n-17)/4,p=AP[v-1]||[],o=[];
    for(const r of p)for(const c of p){if((r<9&&c<9)||(r<9&&c>n-10)||(r>n-10&&c<9))continue;o.push([r,c])}return o}
  function eyeShape(kind,x,y,s){
    if(kind==='circle')return rr(x,y,s,s,s/2);
    if(kind==='rounded')return rr(x,y,s,s,s*.3);
    if(kind==='leaf')return rr(x,y,s,s,[s*.45,0,s*.45,0]);
    return rr(x,y,s,s,0)}
  function dotPath(kind,x,y,k,nb){ // k: 칸 안에서 차지하는 비율(1이면 꽉 참)
    const o=(1-k)/2,X=x+o,Y=y+o;
    if(kind==='dots')return rr(X+k*.05,Y+k*.05,k*.9,k*.9,k*.45);
    if(kind==='rounded')return rr(X+k*.04,Y+k*.04,k*.92,k*.92,k*.3);
    if(kind==='diamond'){const c=x+.5,d=y+.5,h=k*.56;return `M${f(c)} ${f(d-h)}L${f(c+h)} ${f(d)}L${f(c)} ${f(d+h)}L${f(c-h)} ${f(d)}Z`}
    if(kind==='smooth'&&nb){const[u,r,dn,l]=nb,R=k/2,e=.02;
      return rr(X-(l?e:0),Y-(u?e:0),k+(l?e:0)+(r?e:0),k+(u?e:0)+(dn?e:0),[!u&&!l?R:0,!u&&!r?R:0,!dn&&!r?R:0,!dn&&!l?R:0])}
    if(nb){const[u,r,dn,l]=nb,e=.02;return rr(X-(l?e:0),Y-(u?e:0),k+(l?e:0)+(r?e:0),k+(u?e:0)+(dn?e:0),0)}
    return rr(X,Y,k,k,0)}
  // 하트 모양 경로 (가운데 cx, 위아래 기준 cy, 배율 s)
  function heart(cx,cy,s){let p='';for(let i=0;i<=120;i++){const t=i/120*Math.PI*2,x=16*Math.pow(Math.sin(t),3),y=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));p+=(i?'L':'M')+f(cx+x*s)+' '+f(cy+y*s)}return p+'Z'}
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const FONT="'IBM Plex Sans KR','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR','Noto Sans CJK KR',sans-serif";

  function svg(qr,o){
    o=Object.assign({dot:'square',eyeO:'square',eyeI:'square',fg:'#111111',fg2:'#c4401a',grad:'none',eye:'',bg:'#ffffff',
      logo:null,logoSize:.22,logoPlate:true,photo:null,fade:0,tint:.3,frame:'none',fc:'#111111',text:'',tc:'#ffffff'},o||{});
    const n=qr.getModuleCount(),q=4,W=n+q*2,dark=(r,c)=>r>=0&&c>=0&&r<n&&c<n&&qr.isDark(r,c);
    const inEye=(r,c)=>(r<7&&c<7)||(r<7&&c>=n-7)||(r>=n-7&&c<7);
    const half=!!o.photo,k=half?(o.k||.45):1;
    // 로고 자리(칸 단위, 가운데). 사진 모드에서는 로고를 쓰지 않음
    let L=0,ls=0;if(o.logo&&!half){L=Math.floor(n*o.logoSize);if((n-L)%2)L--;ls=(n-L)/2}
    const underLogo=(r,c)=>L&&r>=ls&&r<ls+L&&c>=ls&&c<ls+L;
    const AL=aligns(n),inAl=(r,c)=>AL.some(([a,b])=>Math.abs(r-a)<=2&&Math.abs(c-b)<=2);
    let pD='',pL='',tD='',tL='';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(inEye(r,c)||underLogo(r,c)||inAl(r,c))continue;
      const d=dark(r,c),x=c+q,y=r+q;
      if(d){const nb=(o.dot==='smooth'||o.dot==='square')&&!half?[dark(r-1,c)&&!inEye(r-1,c)&&!underLogo(r-1,c),dark(r,c+1)&&!inEye(r,c+1)&&!underLogo(r,c+1),dark(r+1,c)&&!inEye(r+1,c)&&!underLogo(r+1,c),dark(r,c-1)&&!inEye(r,c-1)&&!underLogo(r,c-1)]:null;
        pD+=dotPath(half?'dots':o.dot,x,y,k,nb);if(half)tD+=`M${x} ${y}h1v1h-1z`}
      else if(half){pL+=dotPath('dots',x,y,k,null);tL+=`M${x} ${y}h1v1h-1z`}}  // 사진 위에서는 동그란 점이 가장 잘 읽혀서 고정
    let eO='',eI='',eB='';
    for(const[r,c]of[[0,0],[0,n-7],[n-7,0]]){const x=c+q,y=r+q;
      if(half)eB+=rr(x-(c?1:0),y-(r?1:0),8,8,0);
      eO+=eyeShape(o.eyeO,x,y,7)+eyeShape(o.eyeO,x+1,y+1,5);eI+=eyeShape(o.eyeI,x+2,y+2,3)}
    for(const[r,c]of AL){const x=c+q-2,y=r+q-2;if(half)eB+=rr(x,y,5,5,0);eO+=rr(x,y,5,5,0)+rr(x+1,y+1,3,3,0);eI+=rr(x+2,y+2,1,1,0)}
    // 그라데이션
    let defs='',paint=o.fg;
    if(o.grad!=='none'){const a=q,b=q+n;
      if(o.grad==='r')defs+=`<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${W/2}" cy="${W/2}" r="${f(n*.72)}"><stop offset="0" stop-color="${o.fg}"/><stop offset="1" stop-color="${o.fg2}"/></radialGradient>`;
      else{const[x1,y1,x2,y2]=o.grad==='h'?[a,0,b,0]:o.grad==='v'?[0,a,0,b]:[a,a,b,b];
        defs+=`<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${o.fg}"/><stop offset="1" stop-color="${o.fg2}"/></linearGradient>`}
      paint='url(#g)'}
    const eyePaint=o.eye||paint;
    // QR 본체(0,0 ~ W,W)
    let g=`<rect width="${W}" height="${W}" fill="${o.bg}"/>`;
    if(half){g+=`<image href="${o.photo}" xlink:href="${o.photo}" x="${q}" y="${q}" width="${n}" height="${n}" preserveAspectRatio="xMidYMid slice"/>`;
      if(o.fade>0)g+=`<rect x="${q}" y="${q}" width="${n}" height="${n}" fill="${o.bg}" fill-opacity="${o.fade}"/>`;
      const ta=o.tint??.3;  // 칸 전체를 무늬 색으로 옅게 물들여 흐리게 찍혀도 읽히게
      if(ta>0)g+=`<path d="${tD}" fill="${o.fg}" fill-opacity="${ta}"/><path d="${tL}" fill="${o.bg}" fill-opacity="${f(ta*1.3)}"/>`;
      g+=`<path d="${eB}" fill="${o.bg}"/><path d="${pL}" fill="${o.bg}"/>`}
    g+=`<path d="${pD}" fill="${paint}"/><path d="${eO}" fill="${eyePaint}" fill-rule="evenodd"/><path d="${eI}" fill="${eyePaint}"/>`;
    if(L){const x=ls+q,pad=.4;
      if(o.logoPlate)g+=`<path d="${rr(x,x,L,L,L*.18)}" fill="${o.bg}"/>`;
      g+=`<image href="${o.logo}" xlink:href="${o.logo}" x="${f(x+pad)}" y="${f(x+pad)}" width="${f(L-pad*2)}" height="${f(L-pad*2)}" preserveAspectRatio="xMidYMid meet"/>`}
    // 틀
    const txt=String(o.text||'').trim();let w=W,h=W,out='',ox=0,oy=0;
    const tw=[...txt].reduce((a,c)=>a+(c.charCodeAt(0)<128?.58:1),0)||1;
    const fs=Math.max(2,Math.min(W*.085,W*.86/tw)),t=Math.max(1,Math.round(W*.035));  // 칸 경계가 픽셀에 딱 맞도록 정수
    const label=(cx,cy,col)=>txt?`<text x="${f(cx)}" y="${f(cy)}" fill="${col}" font-family="${FONT}" font-weight="700" font-size="${f(fs)}" text-anchor="middle" dominant-baseline="central">${esc(txt)}</text>`:'';
    if(o.frame==='none'){out=g}
    else if(o.frame==='heart'){ // 분홍 하트 위에 QR 판을 올림
      const s=(W/2+1)/8.6,cx=Math.round(16*s+t),top=Math.round(11.92*s+t);ox=Math.round(cx-W/2);oy=Math.round(top+.2*s-W/2);
      w=cx*2;const hb=top+17*s+t;h=hb+(txt?fs*2.6:t);
      out=`<path d="${heart(cx,top,s)}" fill="${o.fc}" stroke="${o.fc}" stroke-width="${f(t*2)}" stroke-linejoin="round"/>`+
        `<path d="${rr(ox-1,oy-1,W+2,W+2,W*.1)}" fill="${o.bg}"/><g transform="translate(${ox} ${oy})">${g}</g>`+label(cx,hb+fs*1.45,o.fc)}
    else{ // band, cat, dog, bubble: 둥근 테두리 + 아래 띠
      const band=txt?fs*2.1:t,earT=Math.round(o.frame==='cat'?W*.26:o.frame==='dog'?W*.1:0),side=Math.round(o.frame==='dog'?W*.2:0),tail=o.frame==='bubble'?W*.12:0;
      const bx=side,by=earT,bw=W+t*2,bh=W+t+band,R=o.frame==='band'?t*2:W*.12;
      w=bw+side*2;h=by+bh+tail;ox=bx+t;oy=by+t;
      let deco='';
      if(o.frame==='cat'){const e=W*.3,y0=by+R*.6;
        for(const sx of[1,-1]){const x0=sx>0?bx+R*.35:bx+bw-R*.35,x1=x0+sx*e*.95,xm=x0+sx*e*.32;
          deco+=`<path d="M${f(x0)} ${f(y0)}L${f(xm)} ${f(y0-earT*.98)}L${f(x1)} ${f(y0)}Z" fill="${o.fc}" stroke="${o.fc}" stroke-width="${f(t)}" stroke-linejoin="round"/>`;
          const ix0=x0+sx*e*.2,ix1=x0+sx*e*.7,ixm=x0+sx*e*.34;
          deco+=`<path d="M${f(ix0)} ${f(y0-earT*.12)}L${f(ixm)} ${f(y0-earT*.68)}L${f(ix1)} ${f(y0-earT*.12)}Z" fill="#f6a5b8"/>`}}
      if(o.frame==='dog'){for(const sx of[1,-1]){const cx=sx>0?side*.9:w-side*.9,cy=by+W*.32;
          deco+=`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(side*.85)}" ry="${f(W*.34)}" transform="rotate(${sx*14} ${f(cx)} ${f(cy-W*.2)})" fill="${o.fc}"/>`}}
      if(o.frame==='bubble'){const x0=bx+bw*.22;deco+=`<path d="M${f(x0)} ${f(by+bh-1)}L${f(x0-tail*.3)} ${f(by+bh+tail)}L${f(x0+tail*1.2)} ${f(by+bh-1)}Z" fill="${o.fc}"/>`}
      const body=`<path d="${rr(bx,by,bw,bh,R)}" fill="${o.fc}"/><path d="${rr(bx+t,by+t,W,W,Math.min(R*.7,W*.08))}" fill="${o.bg}"/>`;
      out=deco+body+`<g transform="translate(${f(ox)} ${f(oy)})">${g}</g>`+label(bx+bw/2,by+t+W+band/2,o.tc)}
    return {w:f(w),h:f(h),svg:`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${Math.round(w*12)}" height="${Math.round(h*12)}" viewBox="0 0 ${f(w)} ${f(h)}">${defs?'<defs>'+defs+'</defs>':''}${out}</svg>`}}

  // SVG를 그림으로. px는 가로 픽셀
  function raster(res,px){const m=Math.max(1,Math.round(px/res.w));px=Math.round(res.w*m);  // 한 칸 = 정수 픽셀
    return new Promise((ok,no)=>{const im=new Image(),hh=Math.round(res.h*m);
    const s=res.svg.replace(/ width="\d+" height="\d+"/,` width="${px}" height="${hh}"`);
    im.onload=()=>{const c=document.createElement('canvas');c.width=px;c.height=hh;const x=c.getContext('2d');x.drawImage(im,0,0,px,hh);ok(c)};
    im.onerror=no;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)})}
  // 밝기 대비(WCAG)
  function lum(h){const v=h.replace('#','').match(/../g).map(x=>{x=parseInt(x,16)/255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]}
  function contrast(a,b){const A=lum(a),B=lum(b);return (Math.max(A,B)+.05)/(Math.min(A,B)+.05)}
  window.QRD={svg,raster,lum,contrast};
})();
