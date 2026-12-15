/* 은하수 배경 (찰떡도구 자체 구현). 홈은 index.html의 .fx 요소를 쓰고, 다른 페이지는 여기서 만들어 은은하게 깐다 */
(()=>{if(!document.getElementById('fxcss')){const st=document.createElement('style');st.id='fxcss';st.textContent=`:where(.has-fx) body>:where(:not(.fx):not(script)){position:relative;z-index:1}
body>.fx{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;transition:opacity .4s}
.fx canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.fx .neb{position:absolute;left:50%;top:50%;width:170vmax;height:34vmax;margin:-17vmax 0 0 -85vmax;will-change:transform}
.fx .neb i{position:absolute;inset:0;border-radius:50%;background:radial-gradient(closest-side,rgba(255,196,70,.07),rgba(255,196,70,.028) 55%,transparent);filter:blur(18px)}
.fx .neb i+i{inset:30% 22% 30% 38%;background:radial-gradient(closest-side,rgba(255,230,160,.08),transparent)}
@media print{body>.fx{display:none}}`;document.head.appendChild(st)}
if(!document.getElementById('bgfx')){const d=document.createElement('div');d.className='fx soft';d.setAttribute('aria-hidden','true');d.innerHTML='<div class="neb"><i></i><i></i></div><canvas id="bgfx"></canvas><canvas id="bgmet"></canvas>';document.body.prepend(d)}
document.documentElement.classList.add('has-fx')})();
(()=>{const cv=document.getElementById('bgfx'),g=cv.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true});
const RM=matchMedia('(prefers-reduced-motion: reduce)'),DK=matchMedia('(prefers-color-scheme: dark)'),FINE=matchMedia('(pointer: fine)');
const dark=()=>{const a=document.documentElement.dataset.theme;return a?a==='dark':DK.matches};
const fxw=document.querySelector('.fx'),neb=document.querySelector('.fx .neb'),ANG=-0.42,SOFT=fxw.classList.contains('soft'),K=SOFT?.6:1;
let clock=0,last=performance.now(),raf=0,run=!document.hidden,scy=scrollY,sy=scrollY,mx=-1,my=-1,mon=0,mwant=0;
const bandOff=()=>.28*Math.sin(sy/innerHeight*.55);
/* 별 (WebGL) */
let draw=()=>{};
if(g){
const V=`attribute vec4 p;attribute vec3 r;uniform vec2 R,L;uniform float T,S,Y,O,A;varying float b;varying float w;
void main(){float k=R.x/R.y,d=mix(.55,1.35,p.z);vec2 v;float band=0.;
if(r.z>.5){float u=fract(p.x+T*.0035*d);vec2 dir=vec2(cos(A),sin(A)),nr=vec2(-dir.y,dir.x);float span=2.2*sqrt(k*k+1.);
 v=dir*(u-.5)*span+nr*(p.y*.55+O*1.6);band=exp(-p.y*p.y*6.);}
else{vec2 q=vec2(fract(p.x+T*.002*d),fract(p.y+T*.0008*d+Y*.06*d));v=(q-.5)*2.06*vec2(k,1.);}
float tw=pow(.5+.5*sin(T*(.5+1.8*r.y)+r.x*6.28),8.);
float a=T*(.3+r.y)+r.x*6.28,t=1.6*p.w*p.w;vec3 n=normalize(vec3(t*cos(a),t*sin(a),1.));
vec3 l=vec3(L,1.4)-vec3(v,0.);vec3 h=normalize(normalize(l)+vec3(0,0,1));float gl=pow(max(dot(n,h),0.),16.)/(1.+dot(l,l)*1.2);
b=.10+band*.22+tw*.55+gl*1.3;w=band;
gl_PointSize=S*(.55+.75*fract(r.x*7.1))*d*(1.+.8*tw+gl);gl_Position=vec4(v/vec2(k,1.),0.,1.);}`;
const F=`precision mediump float;varying float b;varying float w;uniform vec3 C,H;uniform float G;void main(){float m=1.-smoothstep(.35,1.,length(gl_PointCoord-.5)*2.);
vec3 c=mix(C,H,clamp(b-.3,0.,1.));float a=m*clamp(b*G,0.,.75);gl_FragColor=vec4(c*a,a);}`;
const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o},pr=g.createProgram();
g.attachShader(pr,sh(g.VERTEX_SHADER,V));g.attachShader(pr,sh(g.FRAGMENT_SHADER,F));g.linkProgram(pr);
if(g.getProgramParameter(pr,g.LINK_STATUS)){g.useProgram(pr);
const U=n=>g.getUniformLocation(pr,n);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const gau=()=>{let s=0;for(let i=0;i<4;i++)s+=rnd();return (s-2)/1.2};
let N=0;function build(){const w=cv.clientWidth,h=cv.clientHeight,n=Math.round(Math.min(2100,w*h/(w<640?820:1120)));if(Math.abs(n-N)<50)return;
 const nb=Math.round(n*.55),nu=n-nb,P=new Float32Array(n*4),Q=new Float32Array(n*3);seed=7;
 const c=Math.round(Math.sqrt(nu*w/h)),rows=Math.ceil(nu/c);let i=0;
 for(let y=0;y<rows&&i<nu;y++)for(let x=0;x<c&&i<nu;x++,i++){P.set([(x+rnd())/c,(y+rnd())/rows,rnd(),rnd()],i*4);Q.set([rnd(),rnd(),0],i*3)}
 for(;i<n;i++){P.set([rnd(),gau(),rnd(),rnd()],i*4);Q.set([rnd(),rnd(),1],i*3)}N=n;
 for(const[nm,arr,sz]of[['p',P,4],['r',Q,3]]){const bf=g.createBuffer(),loc=g.getAttribLocation(pr,nm);g.bindBuffer(g.ARRAY_BUFFER,bf);g.bufferData(g.ARRAY_BUFFER,arr,g.STATIC_DRAW);g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,sz,g.FLOAT,false,0,0)}}
draw=(sz)=>{if(sz){const D=Math.min(devicePixelRatio||1,2);cv.width=Math.max(1,cv.clientWidth*D);cv.height=Math.max(1,cv.clientHeight*D);g.viewport(0,0,cv.width,cv.height);build()}
 const k=cv.width/cv.height,dk=dark();
 const lx=(.75*k*Math.cos(clock*.11))*(1-mon)+(mx/innerWidth-.5)*2.06*k*mon,ly=(.6*Math.sin(clock*.17))*(1-mon)+(.5-my/innerHeight)*2.06*mon;
 g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
 g.uniform2f(U('R'),cv.width,cv.height);g.uniform2f(U('L'),lx,ly);g.uniform1f(U('T'),clock*1.6);{const D=Math.min(devicePixelRatio||1,2);g.uniform1f(U('S'),D*Math.max(2.4,Math.min(cv.clientWidth,cv.clientHeight)/1080*3.4))}
 g.uniform1f(U('Y'),sy/innerHeight);g.uniform1f(U('O'),bandOff());g.uniform1f(U('A'),ANG);
 if(dk){g.uniform3f(U('C'),1,.8,.3);g.uniform3f(U('H'),1,.96,.78);g.uniform1f(U('G'),.8)}else{g.uniform3f(U('C'),.72,.5,.05);g.uniform3f(U('H'),.86,.6,.04);g.uniform1f(U('G'),.7)}
 g.drawArrays(g.POINTS,0,N)}}}
/* 가끔 지나가는 별똥별 (배경) */
const mc=document.getElementById('bgmet'),mx2=mc.getContext('2d');let met=null,nextMet=4;
function meteors(dt,sz){const D=Math.min(devicePixelRatio||1,2);if(sz){mc.width=innerWidth*D;mc.height=innerHeight*D}
 mx2.setTransform(D,0,0,D,0,0);mx2.clearRect(0,0,innerWidth,innerHeight);if(RM.matches)return;
 nextMet-=dt;if(!met&&nextMet<=0){const a=Math.PI*(.12+Math.random()*.14);met={x:innerWidth*(.15+Math.random()*.8),y:innerHeight*Math.random()*.45,vx:-Math.cos(a)*720,vy:Math.sin(a)*720,t:0,life:1.1};nextMet=6+Math.random()*9}
 if(!met)return;met.t+=dt;const p=met.t/met.life;if(p>=1){met=null;return}
 const hx=met.x+met.vx*met.t,hy=met.y+met.vy*met.t,L=.16,tx=hx-met.vx*L,ty=hy-met.vy*L,al=Math.sin(p*Math.PI)*(dark()?.75:.55);
 const gr=mx2.createLinearGradient(hx,hy,tx,ty),col=dark()?'255,226,140':'196,140,20';gr.addColorStop(0,`rgba(${col},${al})`);gr.addColorStop(1,`rgba(${col},0)`);
 mx2.strokeStyle=gr;mx2.lineWidth=1.4;mx2.lineCap='round';mx2.beginPath();mx2.moveTo(hx,hy);mx2.lineTo(tx,ty);mx2.stroke();
 mx2.fillStyle=`rgba(${dark()?'255,248,220':'214,150,10'},${al})`;mx2.beginPath();mx2.arc(hx,hy,1.4,0,7);mx2.fill()}
/* 마우스를 따라오는 별똥별 꼬리 (내용 위, 클릭 방해 없음) */
const tc=document.getElementById('bgtrail'),t2=tc&&tc.getContext('2d'),pts=[],spk=[];let tdirty=false;
function trail(dt,sz){if(!tc)return false;const D=Math.min(devicePixelRatio||1,2);if(sz){tc.width=innerWidth*D;tc.height=innerHeight*D}
 if(!pts.length&&!spk.length){if(tdirty){t2.setTransform(1,0,0,1,0,0);t2.clearRect(0,0,tc.width,tc.height);tdirty=false}return false}
 tdirty=true;t2.setTransform(D,0,0,D,0,0);t2.clearRect(0,0,innerWidth,innerHeight);const now=performance.now(),LIFE=420,dk=dark();
 while(pts.length&&now-pts[0].t>LIFE)pts.shift();const col=dk?'255,214,110':'214,140,0';
 t2.lineCap='round';for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],f=1-(now-b.t)/LIFE;if(f<=0)continue;
  t2.strokeStyle=`rgba(${col},${(f*f*(dk?.85:.7)).toFixed(3)})`;t2.lineWidth=.4+f*2.6;t2.beginPath();t2.moveTo(a.x,a.y);t2.lineTo(b.x,b.y);t2.stroke()}
 const h=pts[pts.length-1];if(h&&now-h.t<LIFE){const f=1-(now-h.t)/LIFE,rg=t2.createRadialGradient(h.x,h.y,0,h.x,h.y,9);
  rg.addColorStop(0,`rgba(${dk?'255,250,225':'240,170,20'},${(.9*f).toFixed(3)})`);rg.addColorStop(1,`rgba(${col},0)`);t2.fillStyle=rg;t2.beginPath();t2.arc(h.x,h.y,9,0,7);t2.fill()}
 for(let i=spk.length-1;i>=0;i--){const s=spk[i];s.l-=dt;if(s.l<=0){spk.splice(i,1);continue}s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=40*dt;
  t2.fillStyle=`rgba(${col},${(s.l/s.L*.8).toFixed(3)})`;t2.beginPath();t2.arc(s.x,s.y,s.r,0,7);t2.fill()}
 return true}
let lp=null;addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;mwant=1;
 if(tc&&e.pointerType==='mouse'&&FINE.matches&&!RM.matches){const now=performance.now();pts.push({x:mx,y:my,t:now});if(pts.length>60)pts.shift();
  if(lp){const sp=Math.hypot(mx-lp.x,my-lp.y);if(sp>6&&Math.random()<Math.min(.7,sp/60)){const L=.4+Math.random()*.4;spk.push({x:mx,y:my,vx:(Math.random()-.5)*50,vy:(Math.random()-.5)*50,r:.6+Math.random()*1.1,l:L,L})}}
  lp={x:mx,y:my}}go()},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{mwant=0;lp=null;go()});
addEventListener('scroll',()=>{scy=scrollY;go()},{passive:true});
function frame(now,sz){raf=0;if(!run)return;const dt=Math.min(.05,(now-last)/1000);last=now;if(!RM.matches)clock+=dt;
 const e=1-Math.exp(-4*dt);mon+=(mwant-mon)*e;sy+=(scy-sy)*(RM.matches?1:1-Math.exp(-6*dt));
 draw(sz);meteors(dt,sz);const tr=trail(dt,sz);
 fxw.style.opacity=(K*(1-.6*Math.min(1,Math.max(0,(sy-innerHeight*.35)/(innerHeight*.6))))).toFixed(3);if(neb)neb.style.transform=`translateY(${(bandOff()*50).toFixed(2)}vh) rotate(${(-ANG*57.3).toFixed(1)}deg)`;
 if(!RM.matches||tr||Math.abs(scy-sy)>.5)raf=requestAnimationFrame(frame)}
function go(sz){if(sz){last=performance.now();frame(last,true);return}if(!raf&&run)raf=requestAnimationFrame(t=>{last=t;frame(t)})}
go(true);addEventListener('resize',()=>go(true));
document.addEventListener('visibilitychange',()=>{run=!document.hidden;go()});})();
