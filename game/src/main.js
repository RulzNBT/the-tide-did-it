// THE TIDE DID IT — One Wave Later. A spot-the-difference investigation:
// the tide passed through each scene and quietly changed things.
// 6 chapters x 40 scenes = 240 scenes; chapters hide 10 to 15 fair
// differences a scene, 3,000 in all. Three modes (Story, Zen, Blitz)
// and a tide atlas of all 240 scenes. Click either picture; in Story
// a wrong click raises the water and costs 8 seconds.
import { CHAPTERS, makeScene, diffPos, rng } from './scenes.js';
const cv=document.getElementById('game');let ctx=cv.getContext('2d');
const W=1280,H=720;let DPR=1;
function fit(){DPR=Math.min(devicePixelRatio||1,2);cv.width=W*DPR;cv.height=H*DPR;}
fit();addEventListener('resize',fit);
const qs=new URLSearchParams(location.search);
const SHOT=qs.get('shot');
// ---------- state ----------
let sceneIdx=0,scene=makeScene(0,0),score=0,streak=0,wrong=0,timeLeft=150,playing=true,paused=false;
let muted=localStorage.getItem('tide-muted')==='1';
let hints=3,sceneTime=170,loupe=false,atlasOpen=false,mode=localStorage.getItem('tide-mode')||'story',mouse={x:640,y:360},aim={x:0.3,y:0.45,panel:0},hintMark=null,toast='',toastT=0,shake=0,splashes=[],won=false;
// chapters raise the difficulty three ways at once: more differences
// hidden (10 up to 15), less tide-clock per difference (170s down to
// 150s) and fewer compass hints (3 down to 1)
const chapterClock=ch=>170-ch*4, chapterHints=ch=>ch<2?3:ch<4?2:1;
// three real modes: Story (clock and costs), Zen (no clock, no costs,
// unhurried proving) and Blitz (half the clock, double gains, wrong
// clicks cost 12s) — G or the MODE button cycles them
const MODES=['story','zen','blitz'];
const wrongCost=()=>mode==='zen'?0:mode==='blitz'?12:8;
const hintCost=()=>mode==='zen'?0:10;
// the keyboard crosshair appears only once the keyboard is used, and the
// loupe then follows the aim instead of a mouse that may not exist
let aimVisible=false,lastTickSec=150;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const setStatus=s=>{document.getElementById('status').textContent=s;};
let cleared=new Set(JSON.parse(localStorage.getItem('tide-cleared-v3')||'[]'));
const foundCount=()=>scene.diffs.filter(d=>d.found).length;
const TOTAL_SCENES=240, PER_CHAPTER=40;
function loadScene(i){sceneIdx=((i%TOTAL_SCENES)+TOTAL_SCENES)%TOTAL_SCENES;scene=makeScene(Math.floor(sceneIdx/PER_CHAPTER),sceneIdx%PER_CHAPTER);
 sceneTime=chapterClock(scene.chapter)*(mode==='blitz'?0.5:1);timeLeft=sceneTime;lastTickSec=sceneTime;
 wrong=0;streak=0;score=0;hints=chapterHints(scene.chapter);hintMark=null;won=false;playing=true;paused=false;
 if(!SHOT)localStorage.setItem('tide-scene-v3',String(sceneIdx));
 toast=`Scene ${sceneIdx+1} of 240 — ${scene.diffs.length} changes hide here`;toastT=3;
 setStatus(`${scene.ch.name}: ${scene.name}. Scene ${sceneIdx+1} of 240, ${scene.diffs.length} changes hidden.`);}
// ---------- audio ----------
let AC=null;function beep(f,d=0.12,type='sine',g=0.05){if(muted)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();
 const o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.value=f;
 gn.gain.setValueAtTime(g,AC.currentTime);gn.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+d);
 o.connect(gn).connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}}
const sfx={found(){beep(880,.15);setTimeout(()=>beep(1320,.2),70);},wrong(){beep(160,.25,'sawtooth',.04);},
 win(){[660,880,1100,1320].forEach((f,i)=>setTimeout(()=>beep(f,.25),i*110));},hint(){beep(990,.15,'triangle');}};
// ---------- drawing helpers ----------
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function shadeAny(col,f){let r,g,b;
 if(col.startsWith('#')){const n=parseInt(col.slice(1),16);r=n>>16;g=n>>8&255;b=n&255;}
 else{const m=col.match(/\d+/g);if(!m)return col;[r,g,b]=m.map(Number);}
 const q=v=>Math.min(255,Math.max(0,Math.round(v*f)));return `rgb(${q(r)},${q(g)},${q(b)})`;}
function paintFill(x,y,rad,c){if(c.startsWith('rgba')||rad<8){ctx.fillStyle=c;return;}
 const g=ctx.createRadialGradient(x-rad*0.45,y-rad*0.55,rad*0.15,x,y,rad*1.25);
 g.addColorStop(0,shadeAny(c,1.22));g.addColorStop(0.55,c);g.addColorStop(1,shadeAny(c,0.68));
 ctx.fillStyle=g;}
function circ(x,y,r,c){paintFill(x,y,r,c);ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
function ell(x,y,rx,ry,c){paintFill(x,y,Math.max(rx,ry),c);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();}
function tri(x,y,w,h,c){paintFill(x,y-h/2,Math.max(w,h)/2,c);ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x-w/2,y);ctx.lineTo(x+w/2,y);ctx.closePath();ctx.fill();}
function line(x1,y1,x2,y2,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function txt(s,x,y,size,c,align='center',weight=700,font='Georgia,serif'){ctx.fillStyle=c;ctx.font=`${weight} ${size}px ${font}`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y);}
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;
 r=Math.min(255,Math.max(0,Math.round(r*f)));g=Math.min(255,Math.max(0,Math.round(g*f)));b=Math.min(255,Math.max(0,Math.round(b*f)));
 return `rgb(${r},${g},${b})`;}
// ---------- scene background ----------
function drawBG(x,y,w,h,sc,side){
 const ch=sc.ch,g=ctx.createLinearGradient(0,y,0,y+h);
 g.addColorStop(0,ch.sky[0]);g.addColorStop(0.55,ch.sky[1]);g.addColorStop(1,ch.sky[2]);
 ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
 // painterly wash: seeded brush dabs + grain over the flat gradient,
 // identical in both panels (same seed), under everything readable
 const tr=rng(sc.chapter*101+sc.variant*17+3);
 const wash=[ch.sky[0],ch.sky[1],ch.sky[2],ch.accent,ch.far,'#ffffff','#201812'];
 for(let i=0;i<240;i++){const bx=x+tr()*w,by=y+tr()*h;
  ctx.globalAlpha=0.035+tr()*0.055;ctx.fillStyle=wash[Math.floor(tr()*wash.length)];
  ctx.beginPath();ctx.ellipse(bx,by,14+tr()*64,3+tr()*8,(tr()-0.5)*0.55,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 // visible directional brush strokes, same seed both panels
 for(let i=0;i<90;i++){const bx=x+tr()*w,by=y+tr()*h,len=22+tr()*58,ang=(tr()-0.5)*0.7;
  ctx.strokeStyle=tr()<0.5?'rgba(255,244,214,0.07)':'rgba(10,24,30,0.07)';
  ctx.lineWidth=2+tr()*4;ctx.beginPath();ctx.moveTo(bx,by);
  ctx.quadraticCurveTo(bx+Math.cos(ang)*len/2,by+Math.sin(ang)*len/2-4,bx+Math.cos(ang)*len,by+Math.sin(ang)*len);ctx.stroke();}
 for(let i=0;i<420;i++){ctx.fillStyle=tr()<0.5?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.05)';
  ctx.fillRect(x+tr()*w,y+tr()*h,2,2);}
 // painted sky: broad horizontal brush bands, seeded identical
 for(let i=0;i<52;i++){const by=y+tr()*h*0.62,bw2=w*(0.25+tr()*0.75),bx=x+tr()*w*0.5;
  ctx.globalAlpha=0.05+tr()*0.07;ctx.fillStyle=wash[Math.floor(tr()*wash.length)];
  ctx.beginPath();ctx.ellipse(bx+bw2/2,by,bw2/2,2.5+tr()*6,(tr()-0.5)*0.06,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 const r=rng(sc.chapter*31+sc.variant*7+5);
 // three receding painted ridges behind the landmark layer: depth the
 // flat silhouette never had, same seed in both panels
 for(let layer=0;layer<3;layer++){const base=y+h*(0.5+layer*0.055),amp=h*(0.1-layer*0.022);
  ctx.fillStyle=shadeAny(ch.far,1.55-layer*0.28);ctx.globalAlpha=0.34+layer*0.2;
  ctx.beginPath();ctx.moveTo(x,base);
  for(let i=0;i<=12;i++){const px=x+w*i/12;
   ctx.quadraticCurveTo(px-w/24,base-amp*(0.4+((i*41+layer*17+sc.variant*3)%10)/9),px,base-amp*((i*29+layer*11)%7)/10);}
  ctx.lineTo(x+w,y+h*0.64);ctx.lineTo(x,y+h*0.64);ctx.closePath();ctx.fill();}
 ctx.globalAlpha=1;
 // atmospheric haze band where land meets sky
 const hz=ctx.createLinearGradient(0,y+h*0.42,0,y+h*0.66);
 hz.addColorStop(0,'rgba(255,246,224,0)');hz.addColorStop(0.7,'rgba(255,246,224,0.20)');hz.addColorStop(1,'rgba(255,246,224,0)');
 ctx.fillStyle=hz;ctx.fillRect(x,y+h*0.42,w,h*0.24);
 // sun / moon with halo
 const sx=x+w*(0.7+(sc.variant%4)*0.08),sy=y+h*(0.13+(sc.variant%3)*0.035);
 const halo=ctx.createRadialGradient(sx,sy,4,sx,sy,90);halo.addColorStop(0,'rgba(255,240,200,0.85)');halo.addColorStop(1,'rgba(255,240,200,0)');
 ctx.fillStyle=halo;ctx.fillRect(sx-90,sy-90,180,180);circ(sx,sy,24,'#fff3d6');circ(sx-8,sy-5,4,'rgba(220,190,150,.6)');circ(sx+9,sy+8,3,'rgba(220,190,150,.5)');
 // clouds / bubbles / snow
 ctx.fillStyle='rgba(255,255,255,0.55)';
 for(let i=0;i<7;i++){const cx=x+r()*w,cy=y+r()*h*0.3;ell(cx,cy,34+r()*30,10+r()*7,'rgba(255,255,255,0.45)');ell(cx+24,cy+4,24,8,'rgba(255,255,255,0.4)');}
 // distant silhouette: rooftops / hills / masts
 ctx.fillStyle=ch.far;ctx.beginPath();ctx.moveTo(x,y+h*0.62);
 for(let i=0;i<=8;i++){const px=x+w*i/8;ctx.lineTo(px,y+h*(0.4+((i*37+sc.chapter*13)%10)/38));ctx.lineTo(px+w/16,y+h*0.62);}
 ctx.lineTo(x+w,y+h*0.62);ctx.closePath();ctx.globalAlpha=0.75;ctx.fill();ctx.globalAlpha=1;
 // chapter landmark layer: each chapter its own place, not one backdrop
 if(sc.chapter===4){ // reef: rock arches, coral, bubbles, light rays — no houses
  ctx.fillStyle='rgba(255,255,255,0.10)';
  for(let k=0;k<4;k++){ctx.beginPath();const rx=x+w*(0.12+k*0.24);
   ctx.moveTo(rx,y);ctx.lineTo(rx+46,y);ctx.lineTo(rx+120,y+h*0.62);ctx.lineTo(rx+40,y+h*0.62);ctx.closePath();ctx.fill();}
  ctx.fillStyle=shade(ch.far,1.3);
  for(let k=0;k<5;k++){const bx=x+w*(0.02+k*0.21),bh=h*(0.16+((k*29)%4)*0.03);
   ctx.beginPath();ctx.ellipse(bx+w*0.08,y+h*0.62,w*0.1,bh,0,Math.PI,0);ctx.fill();}
 } else if(sc.chapter===2){ // conservatory: glass arches
  ctx.strokeStyle='rgba(24,84,54,0.5)';ctx.lineWidth=5;
  for(let k=0;k<4;k++){const ax=x+w*(0.14+k*0.24);
   ctx.beginPath();ctx.arc(ax,y+h*0.62,w*0.115,Math.PI,0);ctx.stroke();
   ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(ax,y+h*0.62,w*0.085,Math.PI,0);ctx.stroke();ctx.lineWidth=5;
   line(ax-w*0.115,y+h*0.62,ax-w*0.115,y+h*0.34,'rgba(24,84,54,0.38)',3);
   line(ax+w*0.115,y+h*0.62,ax+w*0.115,y+h*0.34,'rgba(24,84,54,0.38)',3);}
  for(let k=0;k<26;k++){ctx.fillStyle=r()<0.7?'rgba(255,233,168,0.85)':'rgba(255,255,255,0.4)';
   ctx.fillRect(x+r()*w,y+h*(0.4+r()*0.18),5,7);}
 } else if(sc.chapter===3){ // night train: long train with lit windows + canopy
  const ty=y+h*0.34;const tgr=ctx.createLinearGradient(0,ty,0,ty+h*0.24);
  tgr.addColorStop(0,shadeAny(ch.far,1.9));tgr.addColorStop(0.5,shadeAny(ch.far,1.45));tgr.addColorStop(1,shadeAny(ch.far,0.9));
  ctx.fillStyle=tgr;ctx.fillRect(x+6,ty,w-12,h*0.24);
  ctx.fillStyle='rgba(255,240,205,0.16)';ctx.fillRect(x+6,ty,w-12,h*0.035);
  ctx.fillStyle=ch.accent;ctx.fillRect(x+6,ty+h*0.17,w-12,5);
  for(let k=0;k<9;k++){ctx.fillStyle=k%3?'rgba(255,233,168,0.95)':'rgba(180,210,240,0.8)';
   ctx.fillRect(x+w*(0.05+k*0.105),ty+h*0.045,w*0.07,h*0.09);}
  for(let k=0;k<6;k++)circ(x+w*(0.1+k*0.16),ty+h*0.26,11,'rgba(10,16,30,0.9)');
  ctx.strokeStyle='rgba(255,209,102,0.8)';ctx.lineWidth=4;ctx.beginPath();
  ctx.moveTo(x+4,y+h*0.3);ctx.quadraticCurveTo(x+w/2,y+h*0.22,x+w-4,y+h*0.3);ctx.stroke();
 } else if(sc.chapter===1){ // night market: stall row under lantern strings, no houses
  for(let i2=0;i2<4;i2++){const bx=x+w*(0.03+i2*0.25),bw=w*0.22,by=y+h*0.62;
   ctx.fillStyle=shadeAny(ch.far,1.6);ctx.fillRect(bx,by-h*0.2,bw,h*0.2);
   for(let sIdx=0;sIdx<6;sIdx++){ctx.fillStyle=sIdx%2?'#f4f1de':ch.accent;
    ctx.beginPath();ctx.moveTo(bx+sIdx*bw/6,by-h*0.2);ctx.lineTo(bx+(sIdx+1)*bw/6,by-h*0.2);
    ctx.lineTo(bx+bw/2,by-h*0.34);ctx.closePath();ctx.fill();}
   ctx.fillStyle='rgba(255,233,168,0.92)';ctx.fillRect(bx+bw*0.14,by-h*0.14,bw*0.72,h*0.09);
   circ(bx+bw*0.2,by-h*0.38,7,'#ffb703');circ(bx+bw*0.8,by-h*0.38,7,'#ff9e6b');}
 } else { // harbor / snow: houses with lit windows and awnings
  for(let k=0;k<26;k++){ctx.fillStyle=r()<0.7?'rgba(255,209,102,0.9)':'rgba(255,255,255,0.35)';
   ctx.fillRect(x+r()*w,y+h*(0.44+r()*0.15),5,7);}
  for(let i2=0;i2<5;i2++){const bx=x+w*(0.04+i2*0.2),bw=w*0.16,bh=h*(0.2+((i2*29+sc.chapter*7)%5)*0.022),by=y+h*0.62-bh;
   const hg=ctx.createLinearGradient(bx,by,bx+bw,by+bh);
   hg.addColorStop(0,shadeAny(ch.far,1.5+((i2%3)*0.12)));hg.addColorStop(1,shadeAny(ch.far,0.95));
   ctx.fillStyle=hg;ctx.fillRect(bx,by,bw,bh);
   ctx.fillStyle='rgba(255,240,205,0.14)';ctx.fillRect(bx,by,bw*0.3,bh);
   ctx.fillStyle='rgba(10,16,24,0.18)';ctx.fillRect(bx+bw*0.78,by,bw*0.22,bh);
   tri(bx+bw/2,by+4,bw*1.14,bh*0.34,sc.chapter===5?'#fdfdff':shade(ch.accent,0.72));
   ctx.fillStyle='rgba(255,233,168,0.92)';
   for(let wy=0;wy<2;wy++)for(let wx=0;wx<2;wx++)ctx.fillRect(bx+bw*(0.16+wx*0.44),by+bh*(0.3+wy*0.34),bw*0.24,bh*0.2);
   for(let sIdx=0;sIdx<5;sIdx++){ctx.fillStyle=sIdx%2?'#f4f1de':ch.accent;
    ctx.beginPath();ctx.moveTo(bx+sIdx*bw/5,by+bh*0.82);ctx.lineTo(bx+(sIdx+1)*bw/5,by+bh*0.82);
    ctx.lineTo(bx+(sIdx+0.8)*bw/5,by+bh*0.95);ctx.lineTo(bx+(sIdx+0.2)*bw/5,by+bh*0.95);ctx.closePath();ctx.fill();}}
  if(sc.chapter===0){ // harbor lighthouse + masts
   const lx=x+w*0.93;ctx.fillStyle='#f4f1de';ctx.fillRect(lx-9,y+h*0.3,18,h*0.32);
   ctx.fillStyle='#e4572e';ctx.fillRect(lx-9,y+h*0.38,18,h*0.07);ctx.fillRect(lx-9,y+h*0.52,18,h*0.07);
   circ(lx,y+h*0.27,9,'#ffe9a8');tri(lx,y+h*0.22,30,16,'#0a3542');
   [0.18,0.42,0.66].forEach(f=>{line(x+w*f,y+h*0.62,x+w*f,y+h*0.3,'rgba(40,30,20,0.6)',3);
    line(x+w*f,y+h*0.32,x+w*f+34,y+h*0.58,'rgba(40,30,20,0.4)',2);});}
  if(sc.chapter===5){ // snow pines between houses
   [0.02,0.22,0.42,0.62,0.82].forEach(f=>{const px=x+w*f;
    tri(px,y+h*0.62,44,h*0.3,'#2f6d4f');tri(px,y+h*0.5,34,h*0.24,'#3a8560');
    tri(px,y+h*0.4,22,h*0.16,'#fdfdff');});}
 }
 // ground / water bands
 const gy=y+h*0.62;const gg=ctx.createLinearGradient(0,gy,0,y+h);
 gg.addColorStop(0,shade(ch.ground,1.12));gg.addColorStop(1,shade(ch.ground,0.76));
 ctx.fillStyle=gg;ctx.fillRect(x,gy,w,h*0.38);
 ctx.fillStyle=shade(ch.ground.startsWith('#')?ch.ground:'#8a5a3b',0.82);
 for(let i=0;i<5;i++)ctx.fillRect(x,gy+8+i*h*0.075,w,3);
 // plank / stone texture
 ctx.fillStyle='rgba(0,0,0,0.10)';
 for(let i=0;i<40;i++)ctx.fillRect(x+r()*w,gy+r()*h*0.36,14+r()*26,3);
 // painted ground: perspective strokes converging to a vanishing point,
 // worn light patches and puddle glints, seeded identical
 for(let i=0;i<64;i++){const gx=x+r()*w,gyy=gy+r()*h*0.36,len=18+r()*54;
  ctx.strokeStyle=r()<0.55?'rgba(255,240,205,0.10)':'rgba(20,14,8,0.12)';
  ctx.lineWidth=2+r()*4;ctx.beginPath();ctx.moveTo(gx,gyy);
  ctx.lineTo(gx+(gx-(x+w/2))*0.12+len,gyy+3+r()*5);ctx.stroke();}
 for(let i=0;i<10;i++){const px=x+r()*w,py=gy+h*(0.06+r()*0.28);
  ell(px,py,16+r()*38,3+r()*5,'rgba(255,244,214,0.16)');}
 // water strip at bottom with wave crests (the tide)
 const wy=y+h*0.93;ctx.fillStyle=ch.water;ctx.globalAlpha=0.9;ctx.fillRect(x,wy,w,h*0.07);ctx.globalAlpha=1;
 ctx.strokeStyle='rgba(255,255,255,0.75)';ctx.lineWidth=2;ctx.beginPath();
 // identical crest in both panels: a per-side phase was a real visual
 // difference that no click could ever prove, in every scene
 for(let px=0;px<=w;px+=8){const py=wy+3+Math.sin(px/26)*2.5;px===0?ctx.moveTo(x+px,py):ctx.lineTo(x+px,py);}ctx.stroke();
 for(let i=0;i<36;i++){const rx=x+r()*w;ctx.fillStyle='rgba(255,240,200,0.35)';
  ctx.fillRect(rx,wy+4+r()*h*0.04,2+r()*3,4+r()*7);}
 // string lights across the top (bubbles in the reef instead)
 if(sc.chapter===4){for(let i=0;i<30;i++){const bx=x+r()*w,by=y+r()*h*0.8;
   ctx.strokeStyle='rgba(255,255,255,0.65)';ctx.lineWidth=1.6;
   ctx.beginPath();ctx.arc(bx,by,2.5+r()*5,0,7);ctx.stroke();}}
 else{ctx.strokeStyle='rgba(40,30,20,0.55)';ctx.lineWidth=2;ctx.beginPath();
 ctx.moveTo(x+8,y+14);ctx.quadraticCurveTo(x+w/2,y+52,x+w-8,y+14);ctx.stroke();
 for(let i=1;i<12;i++){const t=i/12,bx=x+8+(w-16)*t,by=y+14+38*2*t*(1-t);
  circ(bx,by+7,5,i%3?'#ffd166':'#ff9e6b');circ(bx,by+7,10,'rgba(255,209,102,0.18)');}}
}
// ---------- props (each drawn with shading + outline + shadow) ----------
function drawProp(o,x,y,s){
 const c=o.c,c2=o.c2,dark='rgba(30,25,20,0.85)';
 ell(x+7*s,y+27*s,30*s,6.5*s,'rgba(12,10,16,0.20)');
 ell(x+3*s,y+26*s,24*s,5*s,'rgba(12,10,16,0.24)');
 ctx.save();ctx.translate(x,y);if(o.flip)ctx.scale(-1,1);ctx.scale(s,s);ctx.lineWidth=2.4;ctx.strokeStyle=dark;
 ctx.shadowColor='rgba(20,16,10,0.28)';ctx.shadowBlur=5;ctx.shadowOffsetY=3;
 let fi=0;
 const F=(col)=>{fi++;
  if(col.startsWith('rgba')){ctx.fillStyle=col;ctx.fill();ctx.stroke();return;}
  const g=ctx.createLinearGradient(-34,-40,30,34);
  g.addColorStop(0,shadeAny(col,1.24));g.addColorStop(0.5,col);g.addColorStop(1,shadeAny(col,0.64));
  ctx.fillStyle=g;ctx.fill();
  ctx.save();ctx.clip();
  const hr=rng(o.seed*7+fi*131);
  for(let i=0;i<16;i++){const hx=-38+hr()*76,hy=-40+hr()*76,len=10+hr()*24;
   ctx.strokeStyle=hr()<0.55?'rgba(255,246,220,0.13)':'rgba(24,16,10,0.13)';
   ctx.lineWidth=1.6+hr()*3;ctx.beginPath();ctx.moveTo(hx,hy);
   ctx.quadraticCurveTo(hx+len/2,hy-3+hr()*6,hx+len,hy+(hr()-0.5)*8);ctx.stroke();}
  const lg2=ctx.createLinearGradient(0,-44,0,6);
  lg2.addColorStop(0,'rgba(255,244,205,0.28)');lg2.addColorStop(1,'rgba(255,244,205,0)');
  ctx.fillStyle=lg2;ctx.fillRect(-44,-46,88,54);
  ctx.restore();
  ctx.strokeStyle='rgba(38,28,20,0.35)';ctx.lineWidth=4.6;ctx.stroke();
  ctx.strokeStyle=dark;ctx.lineWidth=2.2;ctx.stroke();};
 switch(o.type){
 case 'boat':ctx.beginPath();ctx.moveTo(-34,14);ctx.lineTo(34,14);ctx.lineTo(22,28);ctx.lineTo(-22,28);ctx.closePath();F(c);
  line(0,14,0,-34,dark,3);ctx.beginPath();ctx.moveTo(2,-34);ctx.lineTo(2,10);ctx.lineTo(26,10);ctx.closePath();F('#f4f1de');
  ctx.beginPath();ctx.moveTo(-2,-28);ctx.lineTo(-2,10);ctx.lineTo(-20,10);ctx.closePath();F(c2);circ(0,-38,4,c2);break;
 case 'lantern':line(0,-34,0,-22,dark,2);rr(-13,-22,26,40,9);F(c);rr(-13,-22,26,10,5);F(shade(c.startsWith('#')?c:'#e4572e',0.75));
  circ(0,-2,8,'#fff3d6');line(-13,-8,13,-8,dark,1.6);line(-13,6,13,6,dark,1.6);rr(-8,18,16,6,2);F(dark);break;
 case 'crate':rr(-24,-18,48,42,3);F(c);line(-24,-18,24,24,dark,2.4);line(24,-18,-24,24,dark,2.4);rr(-24,-18,48,9,3);F(shade(c.startsWith('#')?c:'#8a5a3b',0.8));break;
 case 'barrel':ctx.beginPath();ctx.ellipse(0,2,20,26,0,0,7);F(c);ell(0,-24,17,6,shade(c.startsWith('#')?c:'#8a5a3b',1.15));
  ctx.strokeStyle=dark;[-12,4,18].forEach(yy=>{ctx.beginPath();ctx.ellipse(0,yy,20.5,7,0,0.15,Math.PI-0.15);ctx.stroke();});break;
 case 'flag':line(-4,28,-4,-36,dark,3.4);ctx.beginPath();ctx.moveTo(-4,-36);ctx.quadraticCurveTo(18,-32,30,-24);ctx.quadraticCurveTo(16,-18,-4,-14);ctx.closePath();F(c);circ(-4,-40,4,c2);break;
 case 'gull':case 'bird':tri(-30,6,22,16,c);ell(0,2,24,15,'#f7f5ee');circ(18,-10,10,'#f7f5ee');tri(32,-9,14,7,'#f2a65a');
  ctx.beginPath();ctx.ellipse(-3,1,17,10,-0.45,0,7);F(c);circ(20,-12,2.4,dark);line(-4,16,-4,26,dark,2);line(6,16,6,26,dark,2);break;
 case 'cat':ell(0,10,22,14,c);circ(16,-6,12,c);tri(9,-20,10,12,c);tri(23,-20,10,12,c);
  circ(13,-8,2.2,dark);circ(21,-8,2.2,dark);ctx.strokeStyle=c;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-20,12);ctx.quadraticCurveTo(-36,2,-32,-18);ctx.stroke();
  ctx.strokeStyle=dark;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-32,-18);ctx.lineTo(-28,-24);ctx.stroke();break;
 case 'sign':line(0,28,0,-4,dark,4);rr(-48,-40,96,36,4);F(c);rr(-48,-40,96,36,4);ctx.stroke();
  ctx.save();if(o.flip)ctx.scale(-1,1);
  // ink follows the board: white text on a cream/yellow board was
  // unreadable on 105 of 240 signs, including sign differences
  const bn=parseInt(c.slice(1),16),lum=(0.2126*(bn>>16)+0.7152*(bn>>8&255)+0.0722*(bn&255))/255;
  txt(o.sign,0,-21,o.sign.length<=4?19:o.sign.length===5?18:o.sign.length===6?17:16,
   lum>0.5?'#1d2a24':'#fff8e7','center',800,'Georgia,serif');
  ctx.restore();break;
 case 'lamp':line(0,28,0,-26,c,5);ctx.beginPath();ctx.moveTo(-15,-24);ctx.lineTo(15,-24);ctx.lineTo(9,-42);ctx.lineTo(-9,-42);ctx.closePath();F(c);
  circ(0,-15,11,'#ffe9a8');circ(0,-15,21,'rgba(255,233,168,0.25)');rr(-11,26,22,6,2);F(c);break;
 case 'bucket':ctx.beginPath();ctx.moveTo(-18,-14);ctx.lineTo(18,-14);ctx.lineTo(13,24);ctx.lineTo(-13,24);ctx.closePath();F(c);
  ell(0,-14,18,5,shade(c.startsWith('#')?c:'#3a7bd5',1.2));ctx.beginPath();ctx.arc(0,-14,17,Math.PI,0);ctx.stroke();break;
 case 'rope':[20,14,8].forEach((r,i)=>{ctx.strokeStyle=i%2?c2:c;ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,8,r,0,7);ctx.stroke();});break;
 case 'fish':ell(0,0,28,14,c);tri(-34,0,20,26,c2);circ(16,-4,3.4,'#fff');circ(17,-4,1.8,dark);
  ctx.strokeStyle=shade(c.startsWith('#')?c:'#e4572e',0.7);ctx.lineWidth=3;
  [-6,4].forEach(xx=>{ctx.beginPath();ctx.arc(xx,0,11,-1.1,1.1);ctx.stroke();});break;
 case 'stall':rr(-32,-2,64,30,3);F(c2);[-32,-11,11].forEach(xx=>{ctx.beginPath();ctx.moveTo(xx,-2);ctx.lineTo(xx+21,-2);ctx.lineTo(xx+10,-30);ctx.closePath();F(xx===-11?'#f4f1de':c);});
  circ(-16,12,7,c);circ(0,10,7,'#ffd166');circ(16,12,7,c2);break;
 case 'plant':case 'flower':case 'coral':ctx.beginPath();ctx.moveTo(-15,10);ctx.lineTo(15,10);ctx.lineTo(11,28);ctx.lineTo(-11,28);ctx.closePath();F(c);
  ctx.strokeStyle=o.type==='coral'?c:'#2f7d4f';ctx.lineWidth=4;[-16,-6,4,14].forEach((dx,i)=>{ctx.beginPath();ctx.moveTo(0,10);ctx.quadraticCurveTo(dx,-8,dx*1.4,-24-(i%2)*8);ctx.stroke();
   ell(dx*1.4,-26-(i%2)*8,8,5,i%2?c:'#3f9d63');});if(o.type==='flower'){circ(-14,-30,7,c);circ(12,-34,7,c2);circ(0,-40,7,'#ffd166');}break;
 case 'pot':ctx.beginPath();ctx.moveTo(-18,-16);ctx.lineTo(18,-16);ctx.lineTo(12,26);ctx.lineTo(-12,26);ctx.closePath();F(c);
  ell(0,-16,18,6,shade(c.startsWith('#')?c:'#e4572e',1.2));circ(0,4,7,c2);break;
 case 'umbrella':ctx.beginPath();ctx.arc(0,-4,34,Math.PI,0);ctx.closePath();F(c);
  ctx.fillStyle='#f4f1de';ctx.beginPath();ctx.moveTo(0,-38);ctx.arc(0,-4,34,-Math.PI/2,-Math.PI/2+0.9);ctx.closePath();ctx.fill();
  line(0,-4,0,24,dark,3.4);ctx.beginPath();ctx.arc(5,24,5,0,Math.PI);ctx.stroke();break;
 case 'bowl':ctx.beginPath();ctx.arc(0,-6,26,0.15,Math.PI-0.15);ctx.closePath();F(c);ell(0,-6,26,6,c2);
  line(-8,-16,14,-34,dark,3);line(2,-16,24,-30,dark,3);break;
 case 'butterfly':ell(-13,-8,14,9,c);ell(13,-8,14,9,c2);ell(-11,8,11,7,c2);ell(11,8,11,7,c);
  ell(0,0,4,16,dark);line(0,-14,-10,-26,dark,2);line(0,-14,10,-26,dark,2);break;
 case 'bench':rr(-34,-8,68,9,3);F(c);rr(-34,6,68,8,3);F(shade(c.startsWith('#')?c:'#8a5a3b',0.85));
  line(-26,14,-26,28,dark,4);line(26,14,26,28,dark,4);line(-26,-8,-26,-24,dark,3);line(26,-8,26,-24,dark,3);rr(-34,-28,68,7,3);F(c);break;
 case 'clock':circ(0,-6,25,c);circ(0,-6,19,'#f7f5ee');ctx.strokeStyle=dark;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-6,25,0,7);ctx.stroke();
  line(0,-6,0,-22,dark,3.4);line(0,-6,13,0,dark,3.4);circ(0,-6,3,c);line(-12,16,-12,28,dark,4);line(12,16,12,28,dark,4);break;
 case 'suitcase':rr(-28,-16,56,42,6);F(c);line(-28,-2,28,-2,dark,2.4);rr(-10,-26,20,11,5);ctx.stroke();
  rr(-28,-16,12,42,4);F(c2);rr(16,-16,12,42,4);F(c2);break;
 case 'shell':ctx.beginPath();ctx.arc(0,12,24,Math.PI,0);ctx.closePath();F(c);
  ctx.strokeStyle=shade(c.startsWith('#')?c:'#e86a92',0.7);ctx.lineWidth=2.6;
  [-0.8,-0.4,0,0.4,0.8].forEach(a=>line(0,12,Math.sin(a)*24,12-Math.cos(a)*24,ctx.strokeStyle,2.6));ell(0,14,10,5,c2);break;
 case 'star':ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rad=i%2?13:30;
  const px=Math.cos(a)*rad,py=Math.sin(a)*rad;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();F(c);circ(0,0,5,c2);break;
 case 'turtle':ell(0,4,30,18,c);ctx.beginPath();ctx.ellipse(0,2,22,13,0,Math.PI,0);F(c2);
  circ(34,-2,9,c);circ(37,-5,2,dark);ell(-20,20,10,6,c);ell(18,20,10,6,c);break;
 case 'chest':rr(-30,-8,60,34,4);F(c);ctx.beginPath();ctx.arc(0,-8,30,Math.PI,0);ctx.closePath();F(shade(c.startsWith('#')?c:'#8a5a3b',1.18));rr(-30,-8,60,7,3);F('#8a5a3b');
  rr(-6,-16,12,20,3);F('#ffd166');circ(0,-4,4,dark);circ(-16,-14,5,'#ffd166');circ(14,-18,5,'#ffd166');break;
 case 'jelly':ctx.beginPath();ctx.arc(0,-8,22,Math.PI,0);ctx.closePath();F(c);circ(-8,-16,4,'rgba(255,255,255,.7)');
  ctx.strokeStyle=c;ctx.lineWidth=4;[-14,-5,5,14].forEach(dx=>{ctx.beginPath();ctx.moveTo(dx,-6);ctx.quadraticCurveTo(dx+6,8,dx,26);ctx.stroke();});break;
 case 'crab':ell(0,8,24,14,c);circ(-30,-8,11,c);circ(30,-8,11,c);line(-8,-4,-8,-16,dark,3);line(8,-4,8,-16,dark,3);
  circ(-8,-18,4,'#fff');circ(8,-18,4,'#fff');[-1,1].forEach(sg=>[-2,8,18].forEach(yy=>line(sg*20,yy,sg*36,yy+10,c,4)));break;
 case 'anchor':ctx.strokeStyle=c;ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,-26,8,0,7);ctx.stroke();
  line(0,-18,0,24,c,7);line(-18,-8,18,-8,c,6);ctx.beginPath();ctx.arc(0,2,26,0.3,Math.PI-0.3);ctx.stroke();
  tri(-26,10,16,14,c);tri(26,10,16,14,c);break;
 case 'pearl':ctx.beginPath();ctx.arc(0,14,28,Math.PI,0);ctx.closePath();F(c);circ(0,-2,13,'#fdf6ec');circ(-4,-7,4,'rgba(255,255,255,.95)');break;
 case 'tree':tri(0,-6,54,64,c);tri(0,-30,40,48,shade(c.startsWith('#')?c:'#2f7d4f',1.12));rr(-5,22,10,12,2);F('#8a5a3b');
  circ(-12,-16,4,'#ffd166');circ(10,-26,4,'#e4572e');circ(4,-4,4,'#e86a92');circ(0,-52,5,'#ffd166');break;
 case 'sled':rr(-32,12,64,8,4);F(c);line(-24,20,-24,28,dark,3.4);line(24,20,24,28,dark,3.4);
  ctx.strokeStyle=dark;ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(-36,30);ctx.lineTo(30,30);ctx.quadraticCurveTo(40,30,38,20);ctx.stroke();
  rr(-18,-8,36,20,4);F(c2);break;
 case 'snowman':circ(0,14,20,'#fdfdff');circ(0,-14,14,'#fdfdff');tri(14,-14,16,6,'#f2762e');
  circ(-5,-18,2.2,dark);circ(5,-18,2.2,dark);rr(-13,-32,26,6,3);F(c);rr(-9,-46,18,15,3);F(c);
  rr(-13,-4,26,9,4);F(c);rr(4,4,9,18,4);F(c);line(-18,6,-34,-8,'#8a5a3b',3.4);line(18,6,34,-10,'#8a5a3b',3.4);circ(0,8,3,dark);circ(0,18,3,dark);break;
 default:circ(0,0,22,c);circ(-7,-7,7,c2);
 }
 // impasto: one soft top-light stroke over every prop, same both panels
 ctx.shadowBlur=0;ctx.globalAlpha=0.07;ctx.fillStyle='#fff6dd';
 ctx.beginPath();ctx.ellipse(-8,-20,20,7,-0.35,0,7);ctx.fill();ctx.globalAlpha=1;
 // aerial perspective: back rows sit in haze, front rows stay saturated
 if(o.row<2){ctx.globalAlpha=(2-o.row)*0.055;ctx.fillStyle='#e8f2ee';
  ctx.beginPath();ctx.ellipse(0,-4,42,40,0,0,7);ctx.fill();ctx.globalAlpha=1;}
 ctx.restore();
}
// ---------- panels ----------
const PANELS=[{x:26,y:118,w:602,h:452},{x:652,y:118,w:602,h:452}];
// The painted panel is static per scene: render it once to an offscreen
// canvas at 2x and blit it each frame. Repainting ~800 brush strokes,
// grain and hatching per panel per frame cost ~67ms/frame headless;
// the blit keeps the same picture at full frame rate (and the loupe
// magnifies a 2x raster instead of repainting a third panel).
const panelCache={key:'',imgs:[null,null]};
// keep every prop inside its picture: edge props (wide sign boards
// especially) were clipped by the panel frame in 22 differences
function clampX(p,fx,o){const hw=46*Math.max(o.s*0.92,o.type==='sign'?0.66:0);
 return Math.max(p.x+hw+2,Math.min(p.x+p.w-hw-2,p.x+fx*p.w));}
function paintPanel(p,side){
 drawBG(p.x,p.y,p.w,p.h,scene,side);
 // tiered decks: every row of props stands on a plank shelf, back rows
 // smaller — a staged diorama instead of icons floating in a grid
 // each prop stands on its own worn plank/stone pad at its own height —
 // staged ground, not four continuous shelf lines
 const diffByObj={};scene.diffs.forEach(d=>diffByObj[d.oi]=d);
 // a prop's pad belongs to the prop: it shifts with a moved prop, an
 // extra copy stands on its own pad, and a washed-away prop takes its
 // pad with it — an empty pad left behind gave missing diffs away
 const pads=[];
 scene.objs.forEach((o,i)=>{const d=diffByObj[i];
  if(side===1&&d&&d.kind==='missing')return;
  if(side===1&&d&&d.kind==='moved')pads.push({o,x:o.x+d.dx,y:o.y+d.dy,k:1});
  else pads.push({o,x:o.x,y:o.y,k:side===1&&d&&d.kind==='resized'?1.28:1});
  if(side===1&&d&&d.kind==='added')pads.push({o,x:o.x+d.dx,y:o.y+d.dy,k:0.85});});
 pads.forEach(({o,x,y,k})=>{const px=clampX(p,x,o),sy=p.y+y*p.h+27*o.s*k;
  const pw=(74+(o.seed%44))*o.s*k;
  ctx.fillStyle='rgba(0,0,0,0.20)';rr(px-pw/2,sy+6,pw,7,3);ctx.fill();
  const pg=ctx.createLinearGradient(0,sy,0,sy+9);
  pg.addColorStop(0,shade(scene.ch.ground,1.22));pg.addColorStop(1,shade(scene.ch.ground,0.7));
  ctx.fillStyle=pg;rr(px-pw/2,sy,pw,9,3);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.22)';ctx.fillRect(px-pw/2+3,sy,pw-6,2);
  // posts carry each pad down to the waterline — a tiered pier/trellis,
  // not shelves floating in the sky; identical in both panels, drawn
  // before the props so lower rows occlude them and no diff is hidden
  const foot=p.y+p.h*0.93;
  // posts only where a pier makes sense (harbor, market, reef); in the
  // glasshouse, station and snow a pad is a stone plinth, not a pier
  if(![0,1,4].includes(scene.chapter))return;
  ctx.globalAlpha=0.34;ctx.fillStyle=scene.chapter===4?shade(scene.ch.far,1.25):shade(scene.ch.ground,0.5);
  ctx.fillRect(px-pw/2+8,sy+9,5,foot-sy-9);ctx.fillRect(px+pw/2-13,sy+9,5,foot-sy-9);
  ctx.globalAlpha=0.16;ctx.fillStyle='#0a1c22';
  ctx.beginPath();ctx.ellipse(px,foot+3,pw*0.42,4,0,0,7);ctx.fill();ctx.globalAlpha=1;});
 scene.objs.forEach((o,i)=>{
  const d=diffByObj[i];let oo=o,dx=0,dy=0,skip=false,extra=false;
  if(side===1&&d){
   if(d.kind==='colour')oo={...o,c:d.to};
   if(d.kind==='sign')oo={...o,sign:d.to};
   if(d.kind==='missing')skip=true;
   if(d.kind==='added')extra=true;
   if(d.kind==='moved'){dx=d.dx;dy=d.dy;}
   if(d.kind==='resized')oo={...o,s:o.s*((o.x<0.12||o.x>0.88)?1.32:1.45)};
   if(d.kind==='flipped')oo={...o,flip:!o.flip};
  }
  const px=clampX(p,o.x+dx,o),py=p.y+(o.y+dy)*p.h;
  // signs never shrink below readable: back-row sign text was 7.5px
  let s=o.s*(oo.s/o.s)*0.92;if(o.type==='sign')s=Math.max(s,0.66);
  if(!skip)drawProp(oo,px,py,s);
  if(extra)drawProp(o,clampX(p,o.x+d.dx,o),p.y+(o.y+d.dy)*p.h,s*0.85);
 });
 // dappled painted light over the props: seeded, identical both panels,
 // faint enough that no difference is hidden or faked by it
 const dr=rng(scene.chapter*101+scene.variant*17+3);
 for(let i=0;i<70;i++){const bx=p.x+dr()*p.w,by=p.y+dr()*p.h;
  ctx.globalAlpha=0.028+dr()*0.04;ctx.fillStyle=dr()<0.6?'#fff0c8':'#10242c';
  ctx.beginPath();ctx.ellipse(bx,by,16+dr()*46,3+dr()*6,(dr()-0.5)*0.5,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 // foreground framing: painted leaves intruding from the top corners,
 // seeded identical, kept above the prop rows so no difference hides
 const fr=rng(scene.chapter*57+scene.variant*13+9);
 [[p.x,p.y,1],[p.x+p.w,p.y,-1]].forEach(([fx,fy,dir])=>{
  for(let i=0;i<16;i++){const lx=fx+dir*fr()*140,ly=fy+fr()*56;
   ctx.globalAlpha=0.10+fr()*0.22;
   ctx.fillStyle=scene.chapter===4?(fr()<0.6?'#0f5a52':'#083a44'):(fr()<0.6?scene.ch.far:'#14231c');
   ctx.beginPath();ctx.ellipse(lx,ly,9+fr()*20,3.5+fr()*7,dir*(0.4+fr()*0.8),0,7);ctx.fill();}
  ctx.globalAlpha=0.38;ctx.strokeStyle=scene.chapter===4?'#083a44':'#14231c';ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(fx,fy+2);ctx.quadraticCurveTo(fx+dir*76,fy+14,fx+dir*146,fy+4);ctx.stroke();});
 ctx.globalAlpha=1;
 // warm light from above + soft vignette + dark foreground corners:
 // depth over the flat fills, kept faint so differences stay readable
 const lg=ctx.createRadialGradient(p.x+p.w*0.72,p.y+30,40,p.x+p.w*0.72,p.y+30,p.w*0.95);
 lg.addColorStop(0,'rgba(255,236,190,0.16)');lg.addColorStop(1,'rgba(255,236,190,0)');
 ctx.fillStyle=lg;ctx.fillRect(p.x,p.y,p.w,p.h);
 const vg=ctx.createRadialGradient(p.x+p.w/2,p.y+p.h/2,p.h*0.42,p.x+p.w/2,p.y+p.h/2,p.w*0.72);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(4,20,28,0.30)');
 ctx.fillStyle=vg;ctx.fillRect(p.x,p.y,p.w,p.h);
 ctx.fillStyle=scene.ch.far;ctx.globalAlpha=0.32;
 ctx.beginPath();ctx.ellipse(p.x+6,p.y+p.h+16,120,52,-0.25,0,7);ctx.fill();
 ctx.beginPath();ctx.ellipse(p.x+p.w-6,p.y+p.h+16,120,52,0.25,0,7);ctx.fill();
 ctx.globalAlpha=1;
 // label chip
 rr(p.x+14,p.y+12,side?196:150,30,8);ctx.fillStyle='rgba(6,34,43,0.88)';ctx.fill();
 txt(side?'ONE WAVE LATER':'BEFORE THE TIDE',p.x+14+(side?98:75),p.y+28,14,'#ffe9a8');
}
function panelImg(p,side){
 const key=sceneIdx+'';
 if(panelCache.key!==key){panelCache.key=key;panelCache.imgs=[null,null];}
 if(!panelCache.imgs[side]){
  const c=document.createElement('canvas');c.width=p.w*2;c.height=p.h*2;
  const main=ctx;ctx=c.getContext('2d');
  ctx.scale(2,2);ctx.translate(-p.x,-p.y);
  rr(p.x,p.y,p.w,p.h,10);ctx.clip();paintPanel(p,side);
  ctx=main;panelCache.imgs[side]=c;}
 return panelCache.imgs[side];
}
function drawPanel(p,side){
 ctx.save();rr(p.x-5,p.y-5,p.w+10,p.h+10,14);ctx.fillStyle='#0a2e3a';ctx.fill();
 ctx.strokeStyle='#ffd166';ctx.lineWidth=3;ctx.stroke();
 rr(p.x,p.y,p.w,p.h,10);ctx.clip();
 ctx.drawImage(panelImg(p,side),p.x,p.y,p.w,p.h);
 // the tide itself rises inside both pictures as the clock drains:
 // time pressure you can feel in the frame, identical in both panels
 // and translucent, so it never hides or fakes a difference
 const rise=(1-Math.max(0,timeLeft/sceneTime))*46;
 if(rise>2){const wg=ctx.createLinearGradient(0,p.y+p.h-rise,0,p.y+p.h);
  wg.addColorStop(0,'rgba(46,154,184,0.30)');wg.addColorStop(1,'rgba(16,90,120,0.52)');
  ctx.fillStyle=wg;ctx.beginPath();ctx.moveTo(p.x,p.y+p.h);
  for(let px=0;px<=p.w;px+=10)ctx.lineTo(p.x+px,p.y+p.h-rise+Math.sin(px/30+performance.now()/700)*2.4);
  ctx.lineTo(p.x+p.w,p.y+p.h);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(220,248,255,0.8)';ctx.lineWidth=2;ctx.beginPath();
  for(let px=0;px<=p.w;px+=10){const py=p.y+p.h-rise+Math.sin(px/30+performance.now()/700)*2.4;
   px===0?ctx.moveTo(p.x+px,py):ctx.lineTo(p.x+px,py);}ctx.stroke();}
 // found markers on BOTH panels
 scene.diffs.forEach((d,i)=>{if(!d.found)return;
  const o=scene.objs[d.oi],dp=diffPos(d,side);
  const mx=clampX(p,dp.x,o),my=p.y+dp.y*p.h;
  // ring fits the prop and badges sit outside it: a fixed 40px ring
  // with badges on the diagonal covered the sign text it was proving
  // a fresh find pops: the ring lands oversized and settles in ~0.4s
  const pop=d.foundAt?1+0.4*Math.exp(-(performance.now()-d.foundAt)/160):1;
  const mr=Math.max(24,Math.min(38,44*Math.max(o.s*0.92,o.type==='sign'?0.66:0)))*pop; // 15 finds must not bury the picture
  ctx.strokeStyle='rgba(255,209,102,0.35)';ctx.lineWidth=10;ctx.beginPath();ctx.arc(mx,my,mr,0,7);ctx.stroke();
  ctx.strokeStyle='#ffd166';ctx.lineWidth=4.5;ctx.beginPath();ctx.arc(mx,my,mr,0,7);ctx.stroke();
  const bx2=Math.min(p.x+p.w-13,mx+mr+8),bx1=Math.max(p.x+12,mx-mr-8);
  circ(bx2,my-mr*0.66,11,'#2e9a5b');txt('✓',bx2,my-mr*0.66+1,13,'#fff');
  circ(bx1,my-mr*0.66,10,'#0a2e3a');txt(String(i+1),bx1,my-mr*0.66+1,11,'#ffd166');});
 if(hintMark&&side===1){
  const mx=Math.max(p.x+62,Math.min(p.x+p.w-62,p.x+hintMark.x*p.w));
  const my=Math.max(p.y+62,Math.min(p.y+p.h-62,p.y+hintMark.y*p.h));
  ctx.strokeStyle='#ff5d5d';ctx.lineWidth=4;ctx.setLineDash([10,8]);
  ctx.beginPath();ctx.arc(mx,my,50,0,7);ctx.stroke();ctx.setLineDash([]);
  const lx=Math.max(p.x+70,Math.min(p.x+p.w-70,mx));
  const ly=my<p.y+120?my+72:my-88;
  rr(lx-62,ly,124,26,13);ctx.fillStyle='rgba(90,16,16,0.92)';ctx.fill();
  txt('🧭 HINT −10s',lx,ly+14,14,'#ffd9d9');}
 ctx.restore();
}
function fmtTime(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function draw(){
 ctx.setTransform(DPR,0,0,DPR,0,0);
 const shx=shake>0?(Math.random()-0.5)*10*shake:0;
 ctx.translate(shx,0);
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a3542');g.addColorStop(1,'#06222b');
 ctx.fillStyle=g;ctx.fillRect(-12,0,W+24,H);
 // header
 txt('THE TIDE DID IT',26,30,30,'#ffe9a8','left',800);
 txt('one wave later · spot what the tide changed',28,58,15,'#9fd4d8','left',600,'Georgia,serif');
 txt(`Chapter ${scene.chapter+1} · ${scene.ch.name}`,640,28,21,'#ffffff');
 txt(`${scene.name} · Scene ${sceneIdx+1} of 240 · ${scene.diffs.length} diffs · ${mode==='zen'?'zen, no clock':fmtTime(sceneTime)+' clock'}`,640,54,15,'#9fd4d8');
 const left=scene.diffs.length-foundCount();
 txt(`${left} STILL HIDDEN`,1032,30,26,left?'#ffd166':'#7fe0a8','right',800);
 txt(`${foundCount()} of ${scene.diffs.length} found`,1032,58,15,'#cfe8ea','right');
 txt('SCENE SCORE '+score.toLocaleString(),1254,30,21,'#ffffff','right',800);
 txt(streak>1?`streak ×${streak}`:'',1254,58,15,'#ffd166','right');
 // tide clock bar
 rr(26,76,1228,26,13);ctx.fillStyle='rgba(255,255,255,0.12)';ctx.fill();
 const frac=Math.max(0,timeLeft/sceneTime);
 rr(26,76,1228*frac,26,13);const tg=ctx.createLinearGradient(26,0,1254,0);
 tg.addColorStop(0,'#2e9a8c');tg.addColorStop(1,frac<0.25?'#e4572e':'#3a9ac4');ctx.fillStyle=tg;ctx.fill();
 txt(mode==='zen'?`🌊 ZEN — no tide clock, no costs · ${left} changes still hide here`
  :`🌊 TIDE CLOCK ${fmtTime(timeLeft)} · wrong click −${wrongCost()}s · compass hint −${hintCost()}s${wrong?` · ${wrong} wrong so far`:''}`,640,90,16,'#ffffff');
 PANELS.forEach((p,i)=>drawPanel(p,i));
 // splashes
 splashes.forEach(s=>{ctx.strokeStyle=`rgba(${s.c||'160,220,255'},${s.a})`;ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.stroke();});
 // keyboard aim
 if(!SHOT&&aimVisible){const p=PANELS[aim.panel],ax=p.x+aim.x*p.w,ay=p.y+aim.y*p.h;
  ctx.strokeStyle='rgba(255,255,255,0.9)';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(ax,ay,17,0,7);ctx.stroke();
  line(ax-24,ay,ax-9,ay,'#fff',2);line(ax+9,ay,ax+24,ay,'#fff',2);
  line(ax,ay-24,ax,ay-9,'#fff',2);line(ax,ay+9,ax,ay+24,'#fff',2);}
 // evidence log + controls
 const found=scene.diffs.filter(d=>d.found);
 txt('EVIDENCE',26,592,14,'#ffd166','left',800);
 if(found.length){ // past ten finds the log wraps to two rows: one row
  // of 15 chips ran off the right edge in Snow Village
  const rows=found.length>10?[found.slice(0,8),found.slice(8)]:[found];
  rows.forEach((row,ri)=>{let fs=rows.length>1?12:14;
   const widths=()=>row.map(d=>{ctx.font=`600 ${fs}px Georgia,serif`;
    return ctx.measureText('✓ '+d.label).width+16;});
   while(widths().reduce((a,b)=>a+b+6,112)>1254&&fs>9)fs-=0.5;
   let bx=112;const by=rows.length>1?572+ri*24:578,bh=rows.length>1?22:28;
   row.forEach((d,i)=>{const wdt=widths()[i];
    rr(bx,by,wdt,bh,bh/2);ctx.fillStyle='rgba(46,154,92,0.25)';ctx.fill();
    ctx.strokeStyle='rgba(127,224,168,0.6)';ctx.lineWidth=1.4;ctx.stroke();
    txt('✓ '+d.label,bx+wdt/2,by+bh/2+1,fs,'#c9f2d8');bx+=wdt+6;});});}
 else txt('click either picture where the tide changed something',112,592,15,'#9fd4d8','left',600);
 // chapter strip
 CHAPTERS.forEach((ch,i)=>{
  const bx=26+i*132,bw=124,active=i===scene.chapter;
  rr(bx,618,bw,44,10);ctx.fillStyle=active?'#ffd166':'rgba(255,255,255,0.09)';ctx.fill();
  if(active){ctx.strokeStyle='#fff3d6';ctx.lineWidth=2;ctx.stroke();}
  const done=Array.from({length:PER_CHAPTER},(_,v)=>v).filter(v=>cleared.has(i*PER_CHAPTER+v)).length;
  txt(`${i+1}. ${ch.name}`,bx+bw/2,634,13.5,active?'#06222b':'#e8f4f4');
  txt(done?`${done}/40 proven`:`40 scenes · ${40*(10+i)} diffs`,bx+bw/2,652,11.5,active?'#5a4a1a':'#9fd4d8');});
 // buttons right
 const btns=[['MODE: '+mode.toUpperCase()+' [G]',818,118],['🗺 ATLAS [A]',942,84],
  ['🧭 HINT ×'+hints+(hintCost()?' −10s':''),1032,118],['🔍 LOUPE '+(loupe?'ON':'[L]'),1156,98]];
 btns.forEach(([label,bx,bw])=>{rr(bx,618,bw,44,10);ctx.fillStyle='rgba(255,255,255,0.12)';ctx.fill();
  ctx.strokeStyle='rgba(255,209,102,0.7)';ctx.lineWidth=1.6;ctx.stroke();txt(label,bx+bw/2,641,12,'#ffe9a8');});
 txt(`240 scenes · 6 chapters · 3,000 fair differences · Story/Zen/Blitz · click either picture · arrows + Enter · Tab picture · A atlas · P pause · M sound ${muted?'off':'on'}`,640,690,14,'#7fb5ba');
 if(toastT>0&&toast){ctx.font='700 16px Georgia,serif';
  const tw=Math.min(760,ctx.measureText(toast).width+44);
  rr(640-tw/2,532,tw,32,16);ctx.fillStyle='rgba(6,34,43,0.92)';ctx.fill();
  ctx.strokeStyle='#ffd166';ctx.lineWidth=1.6;ctx.stroke();txt(toast,640,549,16,'#ffe9a8');}
 if(atlasOpen)drawAtlas();
 if(loupe&&!atlasOpen)drawLoupe();
 if(paused)overlay('PAUSED','The tide waits for no one — except now.','Press P to resume');
 if(won&&!atlasOpen)overlay('CASE PROVEN 🌊',`All ${scene.diffs.length} changes found · score ${score.toLocaleString()}${mode==='zen'?'':' · '+fmtTime(timeLeft)+' to spare'}`,
  sceneIdx<239?'Press Enter for the next scene':'Every scene proven — press Enter to play again');
 if(playing&&mode!=='zen'&&timeLeft<=0&&!won&&!atlasOpen)overlay('THE TIDE TOOK IT',`${foundCount()} of ${scene.diffs.length} proven before the water rose`,'Press R to retry this scene');
}
function drawLoupe(){
 // keyboard players get the loupe on their aim, mouse players on the cursor
 const side=aimVisible?aim.panel:(mouse.x<640?0:1),p=PANELS[side];
 const cx=aimVisible?p.x+aim.x*p.w:mouse.x,cy=aimVisible?p.y+aim.y*p.h:mouse.y;
 if(cx<p.x||cx>p.x+p.w||cy<p.y||cy>p.y+p.h)return;
 const R=84,mx=Math.max(R+6,Math.min(W-R-6,cx)),my=Math.max(R+64,Math.min(H-R-6,cy));
 ctx.save();ctx.beginPath();ctx.arc(mx,my,R,0,7);ctx.clip();
 ctx.translate(mx,my);ctx.scale(2.2,2.2);ctx.translate(-cx,-cy);
 drawPanel(p,side);ctx.restore();
 ctx.strokeStyle='#ffd166';ctx.lineWidth=5;ctx.beginPath();ctx.arc(mx,my,R,0,7);ctx.stroke();
 rr(mx-74,my-R-30,148,26,13);ctx.fillStyle='rgba(6,34,43,0.92)';ctx.fill();txt('🔍 LOUPE 2.2×',mx,my-R-16,14,'#ffe9a8');
}
function overlay(title,sub,foot){
 // near-opaque: at 0.72 the pictures stayed readable through PAUSED,
 // so the clock could be stopped while still hunting differences
 ctx.fillStyle='rgba(4,24,32,0.96)';ctx.fillRect(0,0,W,H);
 rr(340,250,600,210,20);ctx.fillStyle='#0a3542';ctx.fill();ctx.strokeStyle='#ffd166';ctx.lineWidth=3;ctx.stroke();
 txt(title,640,315,40,'#ffe9a8','center',800);txt(sub,640,362,18,'#cfe8ea');txt(foot,640,410,16,'#9fd4d8');
}
// ---------- tide atlas: all 240 scenes, proven or waiting ----------
// One screen proves the depth the footer only claims: a painted
// thumbnail of every chapter (all six, including the two no gameplay
// screenshot reaches) and a numbered cell for every one of the 240
// scenes. Click a cell to play that scene; A or Esc returns.
let atlasThumbs=null;
function atlasCell(ch,v){return{x:140+(v%20)*55,y:248+ch*62+Math.floor(v/20)*27,w:52,h:24};}
function drawAtlas(){
 ctx.fillStyle='#06222b';ctx.fillRect(0,0,W,H);
 txt('THE TIDE ATLAS — 240 SCENES',26,34,28,'#ffe9a8','left',800);
 const proven=cleared.size;
 txt(`${proven} of 240 scenes proven · 3,000 fair differences · click a scene to play it · A or Esc to return`,26,62,15,'#9fd4d8','left',600);
 if(!atlasThumbs){atlasThumbs=CHAPTERS.map((ch,i)=>{
   const keep=scene;scene=makeScene(i,5+i*3);
   const c=document.createElement('canvas');c.width=602;c.height=452;
   const main=ctx;ctx=c.getContext('2d');
   paintPanel({x:0,y:0,w:602,h:452},0);ctx=main;scene=keep;return c;});}
 CHAPTERS.forEach((ch,i)=>{const bx=26+i*204;
  // crop the panel's heart so props read at thumbnail size instead of
  // a pale miniature of the whole picture
  ctx.save();rr(bx,76,196,118,10);ctx.clip();
  ctx.drawImage(atlasThumbs[i],80,54,442,266,bx,76,196,118);ctx.restore();
  rr(bx,76,196,118,10);ctx.strokeStyle=i===scene.chapter?'#ffd166':'rgba(255,209,102,0.45)';
  ctx.lineWidth=i===scene.chapter?3:1.6;ctx.stroke();
  txt(`${i+1}. ${ch.name}`,bx+98,206,14,'#ffe9a8');
  txt(`${10+i} diffs a scene · ${40*(10+i)} in chapter`,bx+98,224,11.5,'#9fd4d8');});
 CHAPTERS.forEach((ch,i)=>{
  txt(ch.name,26,266+i*62,13,'#e8f4f4','left');
  txt(`${Array.from({length:40},(_,v)=>v).filter(v=>cleared.has(i*40+v)).length}/40`,26,284+i*62,12,'#7fe0a8','left');
  for(let v=0;v<40;v++){const c=atlasCell(i,v),idx=i*40+v;
   rr(c.x,c.y,c.w,c.h,5);
   ctx.fillStyle=cleared.has(idx)?'rgba(46,154,92,0.85)':idx===sceneIdx?'#ffd166':'rgba(255,255,255,0.10)';
   ctx.fill();
   txt(cleared.has(idx)?'✓ '+(idx+1):String(idx+1),c.x+c.w/2,c.y+c.h/2+1,11,
    idx===sceneIdx&&!cleared.has(idx)?'#06222b':'#e8f4f4');}});
 txt('Green is proven, gold is where you stand. Every cell is a real scene with its own name, cast and fair differences.',640,648,14,'#7fb5ba');
 txt(`Mode: ${mode.toUpperCase()} — G cycles Story (clock and costs), Zen (no clock) and Blitz (half clock, double gains)`,640,674,14,'#9fd4d8');
}
// ---------- interaction ----------
function trySpot(panel,fx,fy,px,py){
 if(paused||won||atlasOpen||(mode!=='zen'&&timeLeft<=0))return;
 // only the clicked picture counts: the empty spot a prop moved from
 // (or where an extra copy is not) used to score as a find
 const d=scene.diffs.find(d=>{if(d.found)return false;const q=diffPos(d,panel);
  return Math.hypot(q.x-fx,(q.y-fy)*1.3)<0.075;});
 if(d){d.found=true;d.foundAt=performance.now();streak++;const gain=(100+25*(streak-1))*(mode==='blitz'?2:1);score+=gain;
  splashes.push({x:px,y:py,r:8,a:0.95,c:'255,209,102'});
  const hp=diffPos(d,1);
  if(hintMark&&Math.hypot(hintMark.x-hp.x,hintMark.y-hp.y)<0.2)hintMark=null;
  toast=`✓ ${d.label} +${gain}`;toastT=2.4;sfx.found();
  setStatus(`${toast}. ${scene.diffs.length-foundCount()} still hidden.`);
  if(foundCount()===scene.diffs.length){won=true;if(mode!=='zen')score+=Math.ceil(timeLeft)*5;cleared.add(sceneIdx);
   localStorage.setItem('tide-cleared-v3',JSON.stringify([...cleared]));sfx.win();
   setStatus(`Case proven. All ${scene.diffs.length} changes found, score ${score}. Press Enter for the next scene.`);}
 }else{wrong++;streak=0;timeLeft=Math.max(0,timeLeft-wrongCost());if(!reducedMotion)shake=1;sfx.wrong();
  splashes.push({x:px,y:py,r:6,a:0.9});
  toast=mode==='zen'?'🌊 Not there — zen, no cost':`🌊 Wrong — the water rises, −${wrongCost()} seconds`;toastT=2;
  setStatus(mode==='zen'?'Wrong. No cost in zen mode.':`Wrong. Minus ${wrongCost()} seconds, ${fmtTime(timeLeft)} left.`);}
}
function panelAt(x,y){for(let i=0;i<2;i++){const p=PANELS[i];
 if(x>=p.x&&x<=p.x+p.w&&y>=p.y&&y<=p.y+p.h)return{panel:i,fx:(x-p.x)/p.w,fy:(y-p.y)/p.h};}return null;}
function toGame(e){const r=cv.getBoundingClientRect();
 return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};}
cv.addEventListener('pointermove',e=>{mouse=toGame(e);aimVisible=false;});
cv.addEventListener('pointerdown',e=>{const m=toGame(e);mouse=m;aimVisible=false;cv.focus();
 if(atlasOpen){for(let i=0;i<6;i++)for(let v=0;v<40;v++){const c=atlasCell(i,v);
   if(m.x>=c.x&&m.x<=c.x+c.w&&m.y>=c.y&&m.y<=c.y+c.h){atlasOpen=false;loadScene(i*40+v);return;}}
  atlasOpen=false;return;}
 // chapter strip + buttons: a chapter opens at its first unproven scene
 if(m.y>=618&&m.y<=662){for(let i=0;i<6;i++)if(m.x>=26+i*132&&m.x<=150+i*132){
   const first=Array.from({length:PER_CHAPTER},(_,v)=>i*PER_CHAPTER+v).find(v=>!cleared.has(v));
   loadScene(first===undefined?i*PER_CHAPTER:first);return;}
  if(m.x>=818&&m.x<=936){cycleMode();return;}
  if(m.x>=942&&m.x<=1026){atlasOpen=true;return;}
  if(m.x>=1032&&m.x<=1150){useHint();return;}if(m.x>=1156&&m.x<=1254){loupe=!loupe;return;}}
 const hit=panelAt(m.x,m.y);if(hit){aim={x:hit.fx,y:hit.fy,panel:hit.panel};trySpot(hit.panel,hit.fx,hit.fy,m.x,m.y);}});
function cycleMode(){mode=MODES[(MODES.indexOf(mode)+1)%3];
 localStorage.setItem('tide-mode',mode);loadScene(sceneIdx);
 toast=mode==='zen'?'🌊 Zen — no clock, no costs':mode==='blitz'?'⚡ Blitz — half clock, double gains, wrong −12s':'🌊 Story — clock and costs';
 toastT=2.6;setStatus(`Mode ${mode}. ${toast}`);}
function useHint(){if(hints<=0||paused||won||atlasOpen||(mode!=='zen'&&timeLeft<=0)){toast='No compass hints left this scene';toastT=2;return;}
 if(mode!=='zen'&&timeLeft<=10){toast='Not enough tide-clock left for a hint (−10s)';toastT=2;return;}
 const left=scene.diffs.filter(d=>!d.found);if(!left.length)return;
 const d=left[Math.floor(Math.random()*left.length)];hints--;timeLeft=Math.max(0,timeLeft-hintCost());
 // circle where the change is in the second picture, not where a
 // moved prop used to stand
 hintMark=diffPos(d,1);toast=hintCost()?'🧭 The compass circles one change (−10s)':'🧭 The compass circles one change';toastT=2.6;sfx.hint();
 setStatus(`Compass hint used, ${hints} left, ${fmtTime(timeLeft)} on the tide clock.`);}
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(k==='p'){if(won||timeLeft<=0)return;paused=!paused;setStatus(paused?'Paused. Press P to resume.':'Resumed.');return;}
 if(k==='m'){muted=!muted;localStorage.setItem('tide-muted',muted?'1':'0');
  toast=muted?'Sound off':'Sound on';toastT=1.4;return;}
 if(k==='h'){useHint();return;}if(k==='l'){loupe=!loupe;return;}
 if(k==='a'){atlasOpen=!atlasOpen;setStatus(atlasOpen?'Tide atlas: 240 scenes. Click a scene to play it, A or Escape to return.':'Atlas closed.');return;}
 if(k==='escape'){atlasOpen=false;return;}
 if(k==='g'){cycleMode();return;}
 if(k==='r'){loadScene(sceneIdx);return;}
 if(k==='tab'){e.preventDefault();aimVisible=true;aim.panel=1-aim.panel;return;}
 if(k==='enter'){if(won){loadScene(sceneIdx+1);return;}
  if(mode!=='zen'&&timeLeft<=0){loadScene(sceneIdx);return;}
  aimVisible=true;
  const p=PANELS[aim.panel];trySpot(aim.panel,aim.x,aim.y,p.x+aim.x*p.w,p.y+aim.y*p.h);return;}
 const step=0.035;
 if(k.startsWith('arrow')||['w','a','s','d'].includes(k))aimVisible=true;
 if(k==='arrowleft'||k==='a')aim.x=Math.max(0.02,aim.x-step);
 if(k==='arrowright'||k==='d')aim.x=Math.min(0.98,aim.x+step);
 if(k==='arrowup'||k==='w')aim.y=Math.max(0.03,aim.y-step);
 if(k==='arrowdown'||k==='s')aim.y=Math.min(0.97,aim.y+step);
 if(k>='1'&&k<='6'){const base=(+k-1)*PER_CHAPTER;
  const first=Array.from({length:PER_CHAPTER},(_,v)=>base+v).find(v=>!cleared.has(v));
  loadScene(first===undefined?base:first);}
});
// ---------- screenshot staging (real game states) ----------
if(SHOT){
 // one consistent story: scene score is this scene only (100 + 25 per
 // streak step), earlier chapters proven in the strip
 const conf={'1':[0,4,475,3,118,0],'2':[80,5,650,4,96,80],'3':[40,4,450,2,132,40],'4':[160,6,850,5,74,137]}[SHOT]||[0,4,475,3,118,0];
 loadScene(conf[0]);score=conf[2];streak=conf[3];timeLeft=conf[4];
 cleared=new Set([...Array(conf[5]).keys()]);
 scene.diffs.slice(0,conf[1]).forEach(d=>d.found=true);
 toast=`✓ ${scene.diffs[conf[1]-1].label} +${100+25*(conf[3]-1)}`;toastT=9;
 if(SHOT==='2'){loupe=true;const p=PANELS[1];
  // centre the loupe on a prop, not a sign board: a magnified board
  // filled the whole lens and read as an overlay bug, not inspection
  const d=scene.diffs.slice(conf[1]).find(d=>['colour','resized','flipped','moved','added'].includes(d.kind)&&d.x>0.22&&d.x<0.72&&d.y>0.34&&d.y<0.74)
   ||scene.diffs.slice(conf[1]).find(d=>d.kind!=='missing'&&d.kind!=='sign')||scene.diffs[conf[1]];
  const dp=diffPos(d,1);mouse={x:p.x+dp.x*p.w,y:p.y+dp.y*p.h};
  toast='🔍 Loupe 2.2× — compare with the left picture';}
 if(SHOT==='4'){atlasOpen=true;toast='';toastT=0;}
 if(SHOT==='3'){hints=2;
  const left=scene.diffs.filter(d=>!d.found&&['colour','sign','resized','flipped'].includes(d.kind)&&d.x<0.84&&d.y>0.16);
  const d=left.sort((a,b)=>Math.min(...scene.diffs.filter(f=>f.found).map(f=>Math.hypot(f.x-b.x,f.y-b.y)))
   -Math.min(...scene.diffs.filter(f=>f.found).map(f=>Math.hypot(f.x-a.x,f.y-a.y))))[0];
  hintMark=diffPos(d,1);toast='🧭 The compass circles one change (−10s)';}
 draw();
}else{
 // resume where the player left off; cleared scenes already persisted
 loadScene(Math.min(239,Math.max(0,parseInt(localStorage.getItem('tide-scene-v3')||'0',10)||0)));
 let last=performance.now();
 (function loop(now){const dt=Math.min(0.05,(now-last)/1000);last=now;
  if(playing&&!paused&&!won&&!atlasOpen&&mode!=='zen'&&timeLeft>0){timeLeft=Math.max(0,timeLeft-dt);
   const sec=Math.ceil(timeLeft);
   if(sec!==lastTickSec){lastTickSec=sec;
    if(sec<=10&&sec>0)beep(1175,0.07,'sine',0.03);
    if(sec===0)setStatus(`The tide took it. ${foundCount()} of ${scene.diffs.length} proven. Press R to retry.`);}}
  if(toastT>0)toastT-=dt;if(shake>0)shake=Math.max(0,shake-dt*3);
  splashes=splashes.filter(s=>(s.r+=dt*90,s.a-=dt*1.6,s.a>0));
  draw();requestAnimationFrame(loop);})(last);
}
window.__tide={get scene(){return scene;},loadScene,trySpot,totalScenes:TOTAL_SCENES,get score(){return score;}};
