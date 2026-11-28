import * as THREE from 'three';import gsap from 'gsap';import {slides,sim,artURI} from './slides.js';import './style.css';
window.gsap=gsap;
const N=4500,$=id=>document.getElementById(id),rn=(a=1)=>(Math.random()-.5)*a;
const fib=(i,n,r)=>{const y=1-2*(i+.5)/n,q=Math.sqrt(1-y*y),a=i*2.39996;return[Math.cos(a)*q*r,y*r,Math.sin(a)*q*r]};
const fill=f=>{const a=new Float32Array(N*3);for(let i=0;i<N;i++)a.set(f(i,i/N),i*3);return a};
const GEN={
 core:()=>fill(i=>fib(i,N,2.6+rn(.8))),
 cons:()=>fill(i=>fib(i,N,5+Math.random()*7)),
 grid:()=>fill(()=>[Math.round(rn(16)/.8)*.8,Math.round(rn(9)/.8)*.8,Math.round(rn(6)/.8)*.8-1]),
 tunnel:()=>fill(()=>{const a=Math.random()*6.283,r=3.5+rn(1.4);return[Math.cos(a)*r,Math.sin(a)*r,rn(34)-6]}),
 orbit:()=>fill((i,u)=>{if(u<.1)return fib(i,N*.1,1.2);const r=1.8+Math.pow(Math.random(),.8)*6,a=Math.random()*6.283;return[Math.cos(a)*r,rn(.25),Math.sin(a)*r]}),
 galaxy:()=>fill((i,u)=>{if(u<.12)return fib(i,N*.12,1.3);const r=Math.pow(Math.random(),.6)*7+.5,a=r*1.1+(i%3)*2.094;return[Math.cos(a)*r+rn(.5),rn(.5)*(1-r/9),Math.sin(a)*r+rn(.5)]})
};
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'});let pr=Math.min(devicePixelRatio,1.25);R.setPixelRatio(pr);
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.1,100),world=new THREE.Group();sc.add(world);cam.position.set(0,0,22);
const geo=new THREE.BufferGeometry(),pos=new Float32Array(N*3),col=new Float32Array(N*3),sp=new Float32Array(N),pal=[[.18,.42,1],[.15,.88,1],[1,.31,.85],[.8,.9,1]];
for(let i=0;i<N;i++){pos.set(fib(i,N,8+Math.random()*8),i*3);const c=pal[Math.random()<.55?0:Math.random()<.6?1:Math.random()<.5?2:3],k=.6+Math.random()*.4;col.set([c[0]*k,c[1]*k,c[2]*k],i*3);sp[i]=.012+Math.random()*.05}
geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
const pm_=new THREE.PointsMaterial({size:.055,vertexColors:true,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}),pts=new THREE.Points(geo,pm_);world.add(pts);
function label(t,c='#27e1ff'){const k=document.createElement('canvas');k.width=512;k.height=96;const x=k.getContext('2d');x.font='700 38px sans-serif';x.textAlign='center';x.fillStyle=c;x.shadowColor=c;x.shadowBlur=14;x.fillText(t,256,60);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(k),transparent:true,depthTest:false}));s.scale.set(4.4,.82,1);return s}
const bm=(c,o=1)=>new THREE.MeshBasicMaterial({color:c,transparent:o<1,opacity:o});
// quantum core
const core=new THREE.Group();[[2.1,0],[1.7,1],[2.6,2]].forEach(([r,a])=>{const t=new THREE.Mesh(new THREE.TorusGeometry(r,.018,6,90),bm(a?0x27e1ff:0x2f6bff));t.userData.a=a;core.add(t)});
const ico=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.8}));core.add(ico);world.add(core);
// constellation
const cons=new THREE.Group(),CP=[[-6,1.5,0],[-3,-1.6,2],[0,1.3,-1],[3,-1.2,2],[6,1.5,0]];
cons.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(CP.map(p=>new THREE.Vector3(...p))),new THREE.LineBasicMaterial({color:0x27e1ff,transparent:true,opacity:.5})));
const cn=['I · Data','II · Code vs Systems','III · Surfers','IV · Build & Pitch','V · Human'].map((n,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.4,20,14),bm([0xff4fd8,0x27e1ff,0x2f6bff,0xffffff,0xff4fd8][i]));m.position.set(...CP[i]);m.userData.node=i;const l=label(n);l.position.set(0,.9,0);m.add(l);cons.add(m);return m});
// orbit
const orbit=new THREE.Group(),OR=[3,4.3,5.6,6.9],pl=[];let ospd=1;
['System ownership','Fast shipping','Visible building','High-trust judgment'].forEach((n,i)=>{const pv=new THREE.Group();pv.rotation.y=i*1.6;const m=new THREE.Mesh(new THREE.SphereGeometry(.45,20,14),bm([0x2f6bff,0xff4fd8,0x27e1ff,0xffffff][i]));m.position.x=OR[i];m.userData.pil=i;const l=label(n);l.position.set(0,.95,0);m.add(l);pv.add(m);pv.userData.s=.5-i*.08;orbit.add(pv);pl.push(m);const c=new THREE.Mesh(new THREE.TorusGeometry(OR[i],.006,4,100),bm(0x93a6c9,.35));c.rotation.x=Math.PI/2;orbit.add(c)});
world.add(cons,orbit);
const mk=new THREE.Mesh(new THREE.ConeGeometry(.22,.7,10),bm(0xffffff));world.add(mk);
const size=()=>{R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',size);size();
let cur=-1,tg=new Float32Array(N*3),gb=null,M=N,W='',time=0,wt=0,rot=0,mx=0,my=0,pulse=0;const U={b:0},ray=new THREE.Raycaster(),at0=new THREE.Vector3(),drag={d:false};
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;if(drag.d){world.rotation.y+=e.movementX*.005;world.rotation.x=Math.max(-.6,Math.min(.6,world.rotation.x+e.movementY*.003))}});
addEventListener('pointerup',()=>drag.d=false);
addEventListener('pointerdown',e=>{if(e.target.id!=='gl')return;drag.d=true;ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1),cam);
 const L=W==='cons'?cn:W==='orbit'?pl:W==='core'?core.children:[];const h=ray.intersectObjects(L,false)[0];if(!h)return;const d=h.object.userData;
 if(d.node!=null){const p=new THREE.Vector3();h.object.getWorldPosition(p);gsap.to(at0,{x:p.x*.5,y:p.y*.5,z:0,duration:1.2,ease:'power2.inOut'});dispatchEvent(new CustomEvent('node',{detail:d.node}))}
 else if(d.pil!=null)dispatchEvent(new CustomEvent('pillar',{detail:d.pil}));else{pulse=1;gsap.fromTo(U,{b:1.6},{b:0,duration:2,ease:'power2.out'})}});
// presenter
const T0={s:performance.now(),sl:performance.now()},tot=slides.reduce((a,s)=>a+s.d,0),pmEl=$('pm');
const fmt=ms=>{const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const resetT=()=>{T0.s=T0.sl=performance.now()};
function drawPM(){const s=slides[cur],plan=slides.slice(0,cur).reduce((a,x)=>a+x.d,0);pmEl.innerHTML=`<small>PRESENTER · SLIDE ${cur+1}/${slides.length} · ${s.act}</small><h3 style="font-size:22px">${s.t}</h3><p>This slide <b>~${s.d} min</b> · whole talk <b>~${tot} min</b> · planned start <b>${plan} min</b></p><div class="tm"><div><small>SESSION</small><span id="ts">00:00</span></div><div><small>THIS SLIDE</small><span id="tl">00:00</span></div></div><h3>Talking points</h3><ul>${s.b.map(x=>`<li>${x}</li>`).join('')}</ul><h3>Say it like this</h3><p class="s">${s.s}</p><h3>Joke / story</h3><div class="j">${s.j}</div><small style="margin-top:12px">NEXT: ${slides[cur+1]?slides[cur+1].t:'Q&A'}</small><p style="margin-top:10px"><button class="btn" id="rt">Reset timers (T)</button></p>`;$('rt').onclick=resetT}
setInterval(()=>{const a=$('ts');if(!a)return;a.textContent=fmt(performance.now()-T0.s);const l=$('tl'),e=performance.now()-T0.sl;l.textContent=fmt(e);l.className=e>slides[cur].d*75000?'over':''},500);
const api={go:n=>go(n),restart(){resetT();go(0)},orbit:v=>ospd=v};
function go(n){n=Math.max(0,Math.min(slides.length-1,n));if(n===cur)return;cur=n;const s=slides[n];T0.sl=performance.now();W=s.w;
 if(W==='grid'){tg=GEN.grid();gb=tg.slice()}else if(W!=='wave'){tg=GEN[W]();gb=null}else gb=null;
 rot=s.r;gsap.to(cam.position,{x:s.cam[0],y:s.cam[1],z:s.cam[2],duration:2.2,ease:'power2.inOut',overwrite:true});gsap.to(at0,{x:0,y:0,z:0,duration:1.5});gsap.fromTo(U,{b:n?1.1:0},{b:0,duration:2,ease:'power2.out'});
 core.visible=W==='core'||W==='orbit';core.scale.setScalar(W==='orbit'?.45:1);cons.visible=W==='cons';orbit.visible=W==='orbit';mk.visible=W==='wave';
 const st=$('stage');st.innerHTML=s.html();s.init&&s.init(st,api);gsap.from('#stage .rise',{y:40,opacity:0,duration:1,stagger:.12,delay:.4,ease:'power3.out'});
 $('act').textContent=s.act;$('bar').style.width=(n+1)/slides.length*100+'%';[...$('dots').children].forEach((d,i)=>d.className=i===n?'on':'');drawPM()}
document.addEventListener('error',e=>{const i=e.target;if(i.tagName!=='IMG')return;const f=JSON.parse(i.dataset.f||'[]');if(f.length){i.dataset.f=JSON.stringify(f.slice(1));i.src=f[0]}else if(!i.dataset.art){i.dataset.art=1;i.src=artURI(i.alt)}},true);
$('dots').innerHTML=slides.map((s,i)=>`<b data-i="${i}" title="${s.t}"></b>`).join('');$('dots').onclick=e=>e.target.dataset.i&&go(+e.target.dataset.i);
$('ov').innerHTML=slides.map((s,i)=>`<div data-i="${i}"><em>${String(i+1).padStart(2,'0')} · ${s.d} MIN</em><p style="margin-top:6px">${s.t}</p></div>`).join('');$('ov').onclick=e=>{const d=e.target.closest('[data-i]');if(d){go(+d.dataset.i);$('ov').style.display='none'}};
const tog=(e,v='block')=>e.style.display=e.style.display===v?'none':v,fs=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(e){}};
$('bp').onclick=()=>go(cur-1);$('bn').onclick=()=>go(cur+1);$('bo').onclick=()=>tog($('ov'),'grid');$('bm').onclick=()=>tog(pmEl);$('bf').onclick=fs;
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();if(k==='arrowright'||k==='pagedown'||k===' '){e.preventDefault();go(cur+1)}else if(k==='arrowleft'||k==='pageup')go(cur-1);else if(k==='p')tog(pmEl);else if(k==='o')tog($('ov'),'grid');else if(k==='f')fs();else if(k==='t')resetT();else if(k==='escape'){pmEl.style.display=$('ov').style.display='none'}});
const wy=(x,z,E)=>Math.sin(x*.7-wt*1.5+z*.3)*E*.9+Math.sin(x*1.3-wt*2.1)*E*.3;
let last=performance.now(),fa=0,fc=0,tf=50;
R.setAnimationLoop(()=>{const now=performance.now(),dt=Math.min((now-last)/1000,.1);last=now;time+=dt;fa+=dt;fc++;
 if(fa>2.5){const f=fc/fa;fa=fc=0;if(f<26){if(M>2200){M=Math.floor(M*.8);geo.setDrawRange(0,M)}else if(pr>1){pr=1;R.setPixelRatio(1)}}}
 const surf=sim.mode==='surfer';
 if(W==='wave'){wt+=dt*(surf?sim.speed*1.8:0);const E=surf?sim.energy*1.1:.5;
  for(let i=0;i<M;i++){const x=(i%100)*.16-8,z=(i/100|0)*.2-4.5;tg[i*3]=x;tg[i*3+1]=wy(x,z,E)-1;tg[i*3+2]=z}
  if(surf){const x=Math.sin(time*.6)*5;mk.position.set(x,wy(x,0,E)-.65,.2);mk.rotation.z=-Math.cos(x*.7-wt*1.5)*.5;sim.skill+=dt*.012*sim.energy*sim.speed}else{mk.position.set(-7.2,-1.6+Math.sin(time*2)*.05,.2);mk.rotation.z=0;sim.skill+=dt*.0005;sim.seen+=dt*.012}
  if(surf)sim.seen+=dt*.003;sim.seen=Math.min(1,sim.seen);sim.skill=Math.min(1,sim.skill);tf=surf?64:46;pm_.size+=((surf?.08:.05)-pm_.size)*.05}else{tf=50;pm_.size+=(.055-pm_.size)*.05}
 cam.fov+=(tf-cam.fov)*.04;cam.updateProjectionMatrix();
 if(gb)for(let i=0;i<M;i+=4)tg[i*3]=((gb[i*3]+8+time*(.8+(i%3)*.5))%16)-8;
 const k=dt*60,b=U.b;for(let i=0;i<M*3;i++){let v=pos[i];v+=(tg[i]-v)*Math.min(1,sp[i/3|0]*k*(1+b*.5)*(W==='wave'?4:1));v+=Math.sin(time*1.2+i)*.003;if(b>.01)v+=rn(b*.35);pos[i]=v}
 geo.attributes.position.needsUpdate=true;
 if(W!=='wave')world.rotation.y+=dt*rot;else world.rotation.y*=.95;
 core.children.forEach(c=>{if(c.userData.a!=null){const a=c.userData.a;c.rotation.x+=dt*(.3+a*.2);c.rotation.y+=dt*(.5-a*.15)}});ico.rotation.y+=dt*.4;ico.scale.setScalar(1+Math.sin(time*2)*.06+pulse*.4);pulse*=.95;
 orbit.children.forEach(c=>{if(c.userData.s!=null)c.rotation.y+=dt*c.userData.s*ospd});
 cn.forEach((m,i)=>m.scale.setScalar(1+Math.sin(time*2+i)*.12));
 cam.lookAt(at0);R.render(sc,cam)});
go(0);
