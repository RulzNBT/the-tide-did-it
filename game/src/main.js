// THE TIDE DID IT — One Wave Later. A spot-the-difference investigation:
// Madame Brine, the Tide Warden, passed through each scene and quietly
// changed things, and she keeps raising the water while you hunt.
// 32 chapters x 32 scenes = 1,024 scenes; chapters hide 16 to 30 fair
// differences a scene (23 on average), 23,552 in all. Sixteen modes,
// twenty-four wager gambits (stake tide-clock seconds now for a score
// multiplier if the condition holds), and a tide atlas of all 1,024
// scenes. Click either
// picture; in Story a wrong click raises the water and costs 8 seconds.
import { CHAPTERS, makeScene, diffPos, rng, chapterDiffCount } from './scenes.js';
import { MODE_RULES, GAMBITS, WARDEN_TAUNTS, chapterClock, chapterHints, gambitHolds } from './rules.js';
import { createAudio } from './audio.js';
import { CHAPTER_ART, SHAPES } from './chapter-art.js';
const cv=document.getElementById('game');let ctx=cv.getContext('2d');
const W=1280,H=720;let DPR=1;
function fit(){DPR=Math.min(devicePixelRatio||1,2);cv.width=W*DPR;cv.height=H*DPR;}
fit();addEventListener('resize',fit);
const qs=new URLSearchParams(location.search);
const SHOT=qs.get('shot');
// ---------- state ----------
let sceneIdx=0,scene=makeScene(0,0),score=0,streak=0,wrong=0,timeLeft=150,playing=true,paused=false;
const store={get(k){try{return localStorage.getItem(k);}catch{return null;}},
 set(k,v){try{localStorage.setItem(k,v);}catch{}},
 json(k,fb){try{const v=JSON.parse(store.get(k));return v??fb;}catch{return fb;}}};
let muted=store.get('tide-muted')==='1';
let hints=3,hintsUsed=0,timeBonus=0,sceneTime=180,loupe=false,atlasOpen=false,helpOpen=false,mode=store.get('tide-mode')||'story',mouse={x:640,y:360},aim={x:0.3,y:0.45,panel:0},hintMark=null,toast='',toastT=0,shake=0,splashes=[],won=false;
let chainScore=0,chainScenes=0,carryClock=0;
let gambitOpen=false,activeGambit=null,gambitBonus=0,gambitWon=null;
let wardenTimer=50,wardenTaunt=0,nextPanel=null,sceneElapsed=0,firstFindAt=null,maxStreak=0,loupeUsed=false,newBest=false;
const MODES=Object.keys(MODE_RULES);
if(!MODE_RULES[mode])mode='story';
const rules=()=>MODE_RULES[mode];
const wrongCost=()=>rules().wrong;
const hintCost=()=>rules().hint;
// the keyboard crosshair appears only once the keyboard is used, and the
// loupe then follows the aim instead of a mouse that may not exist
let aimVisible=false,lastTickSec=150;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const setStatus=s=>{document.getElementById('status').textContent=s;};
const clearedRaw=store.json('tide-cleared-v6',[]);
let cleared=new Set(Array.isArray(clearedRaw)?clearedRaw.filter(v=>Number.isInteger(v)&&v>=0&&v<1024):[]);
const bestRaw=store.json('tide-best-v6',{});
let bestScores=(bestRaw&&typeof bestRaw==='object'&&!Array.isArray(bestRaw))?bestRaw:{};
const foundCount=()=>scene.diffs.filter(d=>d.found).length;
const TOTAL_SCENES=1024, PER_CHAPTER=32;
const chapterDiffs=chapterDiffCount;
function loadScene(i){sceneIdx=((i%TOTAL_SCENES)+TOTAL_SCENES)%TOTAL_SCENES;scene=makeScene(Math.floor(sceneIdx/PER_CHAPTER),sceneIdx%PER_CHAPTER);
 sceneTime=chapterClock(scene.chapter)*rules().clock;
 if(rules().endless&&carryClock>0){sceneTime=carryClock;carryClock=0;}
 timeLeft=sceneTime;lastTickSec=sceneTime;
 wrong=0;streak=0;maxStreak=0;score=0;timeBonus=0;hints=chapterHints(scene.chapter);hintsUsed=0;hintMark=null;won=false;playing=true;paused=false;
 activeGambit=null;gambitBonus=0;gambitWon=null;gambitOpen=false;wardenTimer=50;nextPanel=null;sceneElapsed=0;firstFindAt=null;loupeUsed=false;newBest=false;
 if(!SHOT)store.set('tide-scene-v6',String(sceneIdx));
 toast=`Scene ${sceneIdx+1} of 1,024 — Madame Brine hid ${scene.diffs.length} changes here`;toastT=3;
 setStatus(`${scene.ch.name}: ${scene.name}. Scene ${sceneIdx+1} of 1,024, ${scene.diffs.length} changes hidden, mode ${rules().label}. Press B for wager gambits.`);}
const audio=createAudio(()=>muted);
const {beep,sfx,startWaves}=audio;
// ---------- drawing helpers ----------
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function shadeAny(col,f){let r,g,b;
 if(col.startsWith('#')){const n=parseInt(col.slice(1),16);r=n>>16;g=n>>8&255;b=n&255;}
 else{const m=col.match(/\d+/g);if(!m)return col;[r,g,b]=m.map(Number);}
 const q=v=>Math.min(255,Math.max(0,Math.round(v*f)));return `rgb(${q(r)},${q(g)},${q(b)})`;}
function paintFill(x,y,rad,c){if(c.startsWith('rgba')||rad<8||paintDetail<0.5){ctx.fillStyle=c;return;}
 const g=ctx.createRadialGradient(x-rad*0.45,y-rad*0.55,rad*0.15,x,y,rad*1.25);
 g.addColorStop(0,shadeAny(c,1.22));g.addColorStop(0.55,c);g.addColorStop(1,shadeAny(c,0.68));
 ctx.fillStyle=g;}
// Raster-painterly rendering: a prop is not a flat vector shape with a
// black outline, it is built up from thick broken-colour brush dabs
// clipped inside its silhouette, with a dry-brush pigment edge. The
// dab pattern is seeded from the prop itself, so the same prop paints
// identically in both pictures and texture never fakes a difference.
let paintingProp=false,propSeed=0,propShape=0;
function dabPaint(cx,cy,rad,c){
 if(!paintingProp||paintDetail<0.5||rad<7||c.startsWith('rgba'))return;
 propShape++;const hr=rng(propSeed*31+propShape*977);
 ctx.save();ctx.clip();
 const n=Math.round(rad*0.22);
 for(let i=0;i<n;i++){const a=hr()*Math.PI*2,d=Math.sqrt(hr())*rad*0.92;
  const bx=cx+Math.cos(a)*d,by=cy+Math.sin(a)*d*0.82;
  const warm=hr();
  ctx.globalAlpha=0.13+hr()*0.17;
  ctx.fillStyle=warm<0.14?'#fff0c8':warm<0.26?'#1d2a3a':shadeAny(c,0.74+hr()*0.58);
  ctx.beginPath();ctx.ellipse(bx,by,4+hr()*rad*0.42,1.8+hr()*3.6,-0.45+hr()*0.9,0,7);ctx.fill();}
 // impasto ridges: light catching the top of thick paint, shadow below
 for(let i=0;i<Math.round(rad*0.16);i++){const bx=cx+(hr()-0.5)*rad*1.5,by=cy+(hr()-0.5)*rad*1.3,len=6+hr()*rad*0.7;
  ctx.globalAlpha=0.20+hr()*0.16;ctx.strokeStyle=shadeAny(c,1.38);ctx.lineWidth=1.7;
  ctx.beginPath();ctx.moveTo(bx,by);ctx.quadraticCurveTo(bx+len/2,by-2,bx+len,by+(hr()-0.5)*4);ctx.stroke();
  ctx.globalAlpha=0.16;ctx.strokeStyle=shadeAny(c,0.55);
  ctx.beginPath();ctx.moveTo(bx,by+2.2);ctx.lineTo(bx+len*0.85,by+2.6);ctx.stroke();}
 ctx.globalAlpha=1;ctx.restore();
 // broken pigment edge instead of a vector outline: dark where the
 // brush loaded, missing where it ran dry, light where it caught
 ctx.save();ctx.globalAlpha=0.55;ctx.strokeStyle=shadeAny(c,0.5);ctx.lineWidth=2.8;
 ctx.setLineDash([22,6,9,5]);ctx.stroke();ctx.setLineDash([]);
 ctx.globalAlpha=0.4;ctx.strokeStyle='rgba(255,248,231,0.8)';ctx.lineWidth=1.3;
 ctx.setLineDash([7,15]);ctx.stroke();ctx.setLineDash([]);ctx.restore();}
function circ(x,y,r,c){paintFill(x,y,r,c);ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();dabPaint(x,y,r,c);}
function ell(x,y,rx,ry,c){paintFill(x,y,Math.max(rx,ry),c);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();dabPaint(x,y,Math.max(rx,ry),c);}
function tri(x,y,w,h,c){paintFill(x,y-h/2,Math.max(w,h)/2,c);ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x-w/2,y);ctx.lineTo(x+w/2,y);ctx.closePath();ctx.fill();dabPaint(x,y-h/2,Math.max(w,h)/2,c);}
function line(x1,y1,x2,y2,c,w=2){
 if(paintingProp&&paintDetail>=0.5&&w>=2.4){ // a painted stroke, not a ruled line
  ctx.save();ctx.lineCap='round';
  [[0,0,0.85,w],[-1.4,1.2,0.35,w*0.7],[1.3,-1.1,0.3,w*0.55]].forEach(([ox,oy,al,lw])=>{
   ctx.globalAlpha=al;ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();
   ctx.moveTo(x1+ox,y1+oy);ctx.quadraticCurveTo((x1+x2)/2+ox,(y1+y2)/2+oy-1.5,x2+ox,y2+oy);ctx.stroke();});
  ctx.restore();return;}
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function txt(s,x,y,size,c,align='center',weight=700,font='Georgia,serif'){ctx.fillStyle=c;ctx.font=`${weight} ${size}px ${font}`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y);}
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;
 r=Math.min(255,Math.max(0,Math.round(r*f)));g=Math.min(255,Math.max(0,Math.round(g*f)));b=Math.min(255,Math.max(0,Math.round(b*f)));
 return `rgb(${r},${g},${b})`;}
// ---------- unique chapter composition ----------
// Each chapter paints its own stage (chapter-art.js): a large free
// motif silhouette behind the landmark, its own horizon rhythm, its
// own ground material and route, and its own light. All of it is
// seeded from chapter+variant and identical in both pictures, so the
// composition itself can never fake or hide a difference.
function smoothPath(pts,cx,cy,w,h,close){
 const P=pts.map(([px,py])=>[cx+(px-0.5)*w,cy+(py-0.5)*h]);
 ctx.beginPath();
 if(close){const n=P.length;
  ctx.moveTo((P[0][0]+P[n-1][0])/2,(P[0][1]+P[n-1][1])/2);
  for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n];
   ctx.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2);}
  ctx.closePath();
 }else{ctx.moveTo(P[0][0],P[0][1]);
  for(let i=1;i<P.length-1;i++)
   ctx.quadraticCurveTo(P[i][0],P[i][1],(P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2);
  ctx.lineTo(P[P.length-1][0],P[P.length-1][1]);}
}
function drawMotif(art,cx,cy,h,alpha,seed){
 const shape=SHAPES[art.motif],w=h*0.92;
 ctx.save();ctx.translate(cx,cy);ctx.rotate(art.motifAt[3]);ctx.translate(-cx,-cy);
 const g=ctx.createLinearGradient(cx,cy-h/2,cx,cy+h/2);
 g.addColorStop(0,shadeAny(art.tint,1.45));g.addColorStop(1,shadeAny(art.tint,0.62));
 ctx.globalAlpha=alpha;
 if(shape.mode==='fill'){
  // a dark offset shadow first, so the free silhouette reads as a
  // painted shape in the scene and not as a wash over the sky
  ctx.globalAlpha=alpha*0.75;smoothPath(shape.pts,cx+h*0.03,cy+h*0.04,w,h,true);
  ctx.fillStyle=shadeAny(art.tint,0.42);ctx.fill();
  ctx.globalAlpha=alpha;smoothPath(shape.pts,cx,cy,w,h,true);
  ctx.fillStyle=g;ctx.fill();
  ctx.globalAlpha=Math.min(0.95,alpha*1.7);ctx.strokeStyle=shadeAny(art.tint,0.45);
  ctx.lineWidth=Math.max(2.4,h*0.016);ctx.setLineDash([h*0.11,h*0.03,h*0.05,h*0.025]);
  ctx.stroke();ctx.setLineDash([]);
  ctx.globalAlpha=alpha*0.9;ctx.strokeStyle='rgba(255,246,220,0.85)';
  ctx.lineWidth=1.8;smoothPath(shape.pts,cx-3,cy-3,w,h,true);ctx.stroke();
  if(paintDetail<0.5){ctx.restore();ctx.globalAlpha=1;return;}
  ctx.save();smoothPath(shape.pts,cx,cy,w,h,true);ctx.clip();
  const r=rng(seed);
  if(shape.detail==='bands')for(let i=0;i<7;i++){
   ctx.globalAlpha=Math.min(0.9,alpha*1.5);ctx.strokeStyle=i%2?'rgba(255,246,220,0.8)':shadeAny(art.tint,0.55);
   ctx.lineWidth=h*0.02;ctx.beginPath();
   const by=cy-h*0.36+i*h*0.12;
   ctx.moveTo(cx-w*0.52,by);
   ctx.quadraticCurveTo(cx,by+((i%3)-1)*h*0.05,cx+w*0.52,by+((i%2)?h*0.03:-h*0.03));
   ctx.stroke();}
  else if(shape.detail==='dots')for(let i=0;i<46;i++){
   ctx.globalAlpha=alpha*(0.5+r()*0.6);
   ctx.fillStyle=r()<0.6?'rgba(255,246,220,0.9)':shadeAny(art.tint,1.7);
   ctx.beginPath();ctx.arc(cx+(r()-0.5)*w*0.86,cy+(r()-0.5)*h*0.86,1.6+r()*h*0.016,0,7);ctx.fill();}
  else if(shape.detail==='rings')for(let i=1;i<6;i++){
   ctx.globalAlpha=Math.min(0.9,alpha*1.5);ctx.strokeStyle=i%2?'rgba(255,246,220,0.85)':shadeAny(art.tint,0.55);
   ctx.lineWidth=h*0.018;ctx.beginPath();
   ctx.ellipse(cx,cy,w*0.09*i,h*0.09*i,0.2,0,7);ctx.stroke();}
  else if(shape.detail==='veins')for(let i=0;i<9;i++){
   ctx.globalAlpha=Math.min(0.9,alpha*1.5);ctx.strokeStyle='rgba(255,246,220,0.8)';
   ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(cx,cy+h*0.46);
   ctx.quadraticCurveTo(cx+(i-4)*w*0.09,cy,cx+(i-4)*w*0.13,cy-h*0.42);ctx.stroke();}
  else if(shape.detail==='spokes')for(let i=0;i<8;i++){const a=i*Math.PI/4+0.3;
   ctx.globalAlpha=Math.min(0.9,alpha*1.5);ctx.strokeStyle='rgba(255,246,220,0.85)';
   ctx.lineWidth=h*0.016;ctx.beginPath();ctx.moveTo(cx,cy);
   ctx.lineTo(cx+Math.cos(a)*w*0.48,cy+Math.sin(a)*h*0.48);ctx.stroke();}
  ctx.restore();
 }else{ // open painted stroke motif: fern, coral, bamboo, aurora…
  ctx.lineCap='round';
  const branches=shape.detail==='veins'?7:shape.detail==='spokes'?1:5;
  for(let b=0;b<branches;b++){
   const spread=branches===1?0:(b/(branches-1)-0.5);
   ctx.save();ctx.translate(cx,cy+h*0.48);ctx.rotate(spread*0.85);
   ctx.scale(1-spread*spread*0.55,1-spread*spread*0.4);ctx.translate(-cx,-(cy+h*0.48));
   ctx.globalAlpha=alpha*(1-Math.abs(spread)*0.45);
   ctx.strokeStyle=shadeAny(art.tint,b%2?1.25:0.78);
   ctx.lineWidth=Math.max(3,h*0.035*(1-Math.abs(spread)*0.5));
   smoothPath(shape.pts,cx,cy,w,h,false);ctx.stroke();
   ctx.globalAlpha=alpha*0.7;ctx.strokeStyle='rgba(255,246,220,0.75)';
   ctx.lineWidth=1.8;smoothPath(shape.pts,cx-3,cy-3,w,h,false);ctx.stroke();
   if(shape.detail==='veins'||shape.detail==='bands'){
    const r=rng(seed+b*17);
    for(let i=0;i<8;i++){const t=i/8,px=cx+(r()-0.5)*w*0.2,py=cy+h*(0.4-t*0.8);
     ctx.globalAlpha=alpha*0.75;ctx.fillStyle=shadeAny(art.tint,1.35);
     ctx.beginPath();ctx.ellipse(px+(i%2?w*0.09:-w*0.09),py,w*0.1*(1-t*0.5),h*0.02,(i%2?0.6:-0.6),0,7);ctx.fill();}}
   ctx.restore();}
  if(shape.detail==='spokes'){ctx.globalAlpha=alpha;
   ctx.strokeStyle=shadeAny(art.tint,1.2);ctx.lineWidth=h*0.02;
   ctx.beginPath();ctx.arc(cx,cy,w*0.16,0,7);ctx.stroke();
   for(let i=0;i<8;i++){const a=i*Math.PI/4;
    ctx.beginPath();ctx.moveTo(cx,cy);
    ctx.lineTo(cx+Math.cos(a)*w*0.46,cy+Math.sin(a)*h*0.46);ctx.stroke();}}
 }
 ctx.restore();ctx.globalAlpha=1;
}
// The chapter's ground: contour bands following its own curve, its
// own route through the picture, and its own material marks. This
// replaces the shared six terrace bands every chapter used to stand on.
function drawChapterGround(x,y,w,h,sc){
 const ch=sc.ch,art=CHAPTER_ART[sc.chapter],HZ=0.34,gy=y+h*HZ;
 const [freq,amp,phase,slope]=art.curve;
 const gg=ctx.createLinearGradient(0,gy,0,y+h);
 gg.addColorStop(0,shade(ch.ground,1.28));gg.addColorStop(0.55,shade(ch.ground,1.02));
 gg.addColorStop(1,shade(ch.ground,0.82));
 ctx.fillStyle=gg;ctx.fillRect(x,gy,w,h*(1-HZ));
 const contour=(f,seedOff)=>{ctx.beginPath();ctx.moveTo(x,y+h*f);
  for(let i=0;i<=14;i++){const px=x+w*i/14;
   const py=y+h*f+Math.sin(i/14*Math.PI*freq+phase+seedOff)*h*0.016*amp
    +slope*(i/14-0.5)*h*0.05;
   ctx.lineTo(px,py);} };
 // organic contour bands, rhythm and slope unique to the chapter
 [0.44,0.54,0.64,0.74,0.84,0.915].forEach((f,ri)=>{
  ctx.fillStyle=ri%2?'rgba(255,240,205,0.09)':'rgba(20,14,8,0.12)';
  contour(f,ri*0.7);ctx.lineTo(x+w,y+h*(f+0.055));ctx.lineTo(x,y+h*(f+0.055));
  ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(255,246,220,0.35)';ctx.lineWidth=1.8;
  contour(f,ri*0.7);ctx.stroke();});
 const r=rng(sc.chapter*131+sc.variant*29+11);
 // the chapter's route: pier, rails, spiral, canal, maze, ring…
 const route=art.path;
 ctx.save();ctx.beginPath();ctx.rect(x,gy,w,h*(1-HZ));ctx.clip();
 if(route==='rails'||route==='aisle'||route==='arcade'){
  for(const s of[-1,1]){ctx.strokeStyle='rgba(255,240,205,0.4)';ctx.lineWidth=3;
   ctx.beginPath();ctx.moveTo(x+w*(0.5+s*0.05),gy);
   ctx.lineTo(x+w*(0.5+s*0.42),y+h);ctx.stroke();}
  for(let i=0;i<9;i++){const t=i/8,py=gy+Math.pow(t,1.6)*h*0.62;
   ctx.strokeStyle='rgba(30,22,14,0.4)';ctx.lineWidth=2+t*4;
   ctx.beginPath();ctx.moveTo(x+w*(0.5-0.05-t*0.37),py);
   ctx.lineTo(x+w*(0.5+0.05+t*0.37),py);ctx.stroke();}
 }else if(route==='spiral'||route==='ring'||route==='maze'){
  ctx.strokeStyle='rgba(255,240,205,0.3)';
  for(let i=0;i<4;i++){ctx.lineWidth=5-i*0.7;ctx.beginPath();
   ctx.ellipse(x+w*0.5,y+h*0.68,w*(0.44-i*0.1),h*(0.26-i*0.055),slope*0.4,0,7);ctx.stroke();}
 }else if(route==='rows'||route==='fieldrow'||route==='farmrow'||route==='vinerow'){
  for(let i=0;i<9;i++){const fx=x+w*(0.06+i*0.11);
   ctx.strokeStyle=i%2?'rgba(255,240,205,0.26)':'rgba(20,30,16,0.3)';
   ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x+w*0.5+(fx-x-w*0.5)*0.24,gy);
   ctx.lineTo(fx+slope*w*0.2,y+h);ctx.stroke();}
 }else{ // a winding band: pier, alley, channel, drift, crest, canal…
  const bend=(phase%1-0.5)*w*0.5;
  ctx.fillStyle='rgba(255,240,205,0.13)';ctx.beginPath();
  ctx.moveTo(x+w*0.44,gy);
  ctx.bezierCurveTo(x+w*0.44+bend,y+h*0.55,x+w*0.56-bend,y+h*0.76,x+w*0.34,y+h);
  ctx.lineTo(x+w*0.72,y+h);
  ctx.bezierCurveTo(x+w*0.62-bend,y+h*0.76,x+w*0.58+bend,y+h*0.55,x+w*0.56,gy);
  ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(255,246,220,0.35)';ctx.lineWidth=2;ctx.stroke();}
 // material marks: each chapter's ground is worked differently
 const marks=Math.round(150*paintDetail);
 for(let i=0;i<marks;i++){
  const gx=x+r()*w,gyy=gy+6+r()*h*0.58,sz=3+r()*7,t=r();
  ctx.globalAlpha=0.24+r()*0.32;
  switch(art.ground){
   case 'planks':case 'stageboards':case 'boardwalk':case 'marshwalk':case 'bridgewalk':
    ctx.strokeStyle='rgba(40,26,14,0.8)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(gx,gyy);ctx.lineTo(gx+sz*3.2,gyy+sz*0.3);ctx.stroke();
    ctx.beginPath();ctx.moveTo(gx+sz,gyy-2);ctx.lineTo(gx+sz,gyy+3);ctx.stroke();break;
   case 'cobble':case 'stoneslab':case 'mossstone':case 'wetstone':
    ctx.strokeStyle='rgba(24,20,16,0.75)';ctx.lineWidth=1.7;
    ctx.beginPath();ctx.ellipse(gx,gyy,sz*1.7,sz*0.8,r()*0.6,0,7);ctx.stroke();break;
   case 'leaf':case 'bambooleaf':case 'canopyleaf':
    ctx.fillStyle=t<0.5?shadeAny(art.tint,1.5):'#ffe9a8';
    ctx.beginPath();ctx.ellipse(gx,gyy,sz*1.5,sz*0.5,r()*3,0,7);ctx.fill();break;
   case 'rails':
    ctx.fillStyle='rgba(210,220,230,0.9)';ctx.fillRect(gx,gyy,sz*0.5,2.4);break;
   case 'sandripple':case 'dune':case 'ash':
    ctx.strokeStyle='rgba(255,246,220,0.85)';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(gx,gyy,sz*1.8,Math.PI*1.08,Math.PI*1.92);ctx.stroke();break;
   case 'snow':case 'iceshard':case 'icecrack':
    ctx.strokeStyle='rgba(255,255,255,0.95)';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(gx-sz,gyy);ctx.lineTo(gx+sz,gyy+sz*0.4);
    ctx.moveTo(gx,gyy-sz*0.5);ctx.lineTo(gx+sz*0.4,gyy+sz*0.7);ctx.stroke();break;
   case 'orchardrows':case 'lavenderrows':case 'seedrows':case 'vinerows':
    ctx.fillStyle=t<0.55?shadeAny(art.tint,1.45):ch.accent;
    ctx.beginPath();ctx.arc(gx,gyy,2+r()*3.4,0,7);ctx.fill();
    ctx.strokeStyle='rgba(30,50,26,0.8)';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(gx,gyy+3);ctx.lineTo(gx,gyy+8);ctx.stroke();break;
   case 'confetti':case 'petal':case 'petalcanal':
    ctx.fillStyle=['#ffd166','#e86a92','#7fc98f','#f4f1de'][Math.floor(r()*4)];
    ctx.save();ctx.translate(gx,gyy);ctx.rotate(r()*3);
    ctx.fillRect(-sz*0.7,-1.6,sz*1.4,3.2);ctx.restore();break;
   case 'carpet':
    ctx.strokeStyle=ch.accent;ctx.lineWidth=1.8;
    ctx.beginPath();ctx.moveTo(gx,gyy-sz);ctx.lineTo(gx+sz,gyy);
    ctx.lineTo(gx,gyy+sz);ctx.lineTo(gx-sz,gyy);ctx.closePath();ctx.stroke();break;
   case 'facet':case 'saltpoly':case 'honeycomb':case 'brassplate':
    ctx.strokeStyle=art.ground==='honeycomb'?'rgba(140,90,20,0.85)':'rgba(255,246,220,0.8)';
    ctx.lineWidth=1.8;ctx.beginPath();
    for(let k=0;k<6;k++){const a=k*Math.PI/3+r()*0.3;
     const px=gx+Math.cos(a)*sz*1.5,py=gyy+Math.sin(a)*sz;
     k?ctx.lineTo(px,py):ctx.moveTo(px,py);}
    ctx.closePath();ctx.stroke();break;
   case 'sporedot':case 'hillgrass':
    ctx.fillStyle=ch.accent;ctx.beginPath();ctx.arc(gx,gyy,1.8+r()*2.6,0,7);ctx.fill();
    ctx.strokeStyle='rgba(30,60,36,0.8)';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(gx,gyy+4);ctx.lineTo(gx-3,gyy-4);
    ctx.moveTo(gx,gyy+4);ctx.lineTo(gx+3,gyy-5);ctx.stroke();break;
   case 'mudroot':case 'marshwater':
    ctx.strokeStyle='rgba(30,44,36,0.85)';ctx.lineWidth=2.4;
    ctx.beginPath();ctx.moveTo(gx,gyy+6);
    ctx.quadraticCurveTo(gx+sz,gyy-4,gx+sz*2.2,gyy+4);ctx.stroke();break;
   default:
    ctx.fillStyle='rgba(255,246,220,0.8)';
    ctx.beginPath();ctx.ellipse(gx,gyy,sz*1.5,sz*0.55,0,0,7);ctx.fill();
  }}
 ctx.globalAlpha=1;ctx.restore();
 // thick directional paint over the ground, following the chapter slope
 for(let i=0;i<(paintDetail<0.5?0:70);i++){const gx=x+r()*w,gyy=gy+r()*h*0.58,len=16+r()*52;
  ctx.globalAlpha=0.06+r()*0.1;
  ctx.fillStyle=r()<0.4?shade(ch.ground,1.32+r()*0.3):r()<0.72?shade(ch.ground,0.62+r()*0.25):art.tint;
  ctx.beginPath();ctx.ellipse(gx,gyy,len/2,2+r()*4,slope*0.55+(r()-0.5)*0.3,0,7);ctx.fill();}
 ctx.globalAlpha=1;
}
// ---------- scene background ----------
// The horizon sits high (0.34) so the six prop rows stand on terraced
// terrain instead of floating on piers in the sky. Every seeded layer
// is identical in both panels: texture must never fake a difference.
function drawBG(x,y,w,h,sc,side){
 const ch=sc.ch,art=CHAPTER_ART[sc.chapter],HZ=0.34,g=ctx.createLinearGradient(0,y,0,y+h);
 g.addColorStop(0,ch.sky[0]);g.addColorStop(0.4,ch.sky[1]);g.addColorStop(1,ch.sky[2]);
 ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
 const tr=rng(sc.chapter*101+sc.variant*17+3);
 const wash=[ch.sky[0],ch.sky[1],ch.sky[2],ch.accent,ch.far,'#ffffff','#201812'];
 for(let i=0;i<300*paintDetail;i++){const bx=x+tr()*w,by=y+tr()*h;
  ctx.globalAlpha=0.035+tr()*0.055;ctx.fillStyle=wash[Math.floor(tr()*wash.length)];
  ctx.beginPath();ctx.ellipse(bx,by,14+tr()*64,3+tr()*8,(tr()-0.5)*0.55,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 for(let i=0;i<150*paintDetail;i++){const bx=x+tr()*w,by=y+tr()*h,len=22+tr()*72,ang=(tr()-0.5)*0.7;
  ctx.strokeStyle=tr()<0.5?'rgba(255,244,214,0.07)':'rgba(10,24,30,0.07)';
  ctx.lineWidth=2+tr()*4;ctx.beginPath();ctx.moveTo(bx,by);
  ctx.quadraticCurveTo(bx+Math.cos(ang)*len/2,by+Math.sin(ang)*len/2-4,bx+Math.cos(ang)*len,by+Math.sin(ang)*len);ctx.stroke();}
 for(let i=0;i<350*paintDetail;i++){ctx.fillStyle=tr()<0.5?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.05)';
  ctx.fillRect(x+tr()*w,y+tr()*h,2,2);}
 for(let i=0;i<70*paintDetail;i++){const by=y+tr()*h*0.4,bw2=w*(0.25+tr()*0.75),bx=x+tr()*w*0.5;
  ctx.globalAlpha=0.05+tr()*0.07;ctx.fillStyle=wash[Math.floor(tr()*wash.length)];
  ctx.beginPath();ctx.ellipse(bx+bw2/2,by,bw2/2,2.5+tr()*6,(tr()-0.5)*0.06,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 // pigment pools: soft radial blooms of chapter colour soaking into
 // the sky and terrain, the way watercolour blooms on wet paper —
 // seeded, so both panels bloom in exactly the same places
 for(let i=0;i<12*paintDetail;i++){const bx=x+tr()*w,by=y+tr()*h,br=42+tr()*96;
  const pg=ctx.createRadialGradient(bx,by,4,bx,by,br);
  const pc=wash[Math.floor(tr()*wash.length)];
  pg.addColorStop(0,pc);pg.addColorStop(1,'rgba(0,0,0,0)');
  ctx.globalAlpha=0.05+tr()*0.07;ctx.fillStyle=pg;
  ctx.beginPath();ctx.ellipse(bx,by,br,br*0.55,(tr()-0.5)*0.6,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 // impasto sky strokes: short broken horizontal dabs with a light
 // top edge and a shadowed underside, thick paint catching light
 for(let i=0;i<55*paintDetail;i++){const bx=x+tr()*w,by=y+tr()*h*0.42,len=16+tr()*54;
  ctx.strokeStyle=tr()<0.55?'rgba(255,246,220,0.10)':'rgba(16,30,40,0.10)';
  ctx.lineWidth=2.4+tr()*3.6;ctx.beginPath();ctx.moveTo(bx,by);
  ctx.quadraticCurveTo(bx+len/2,by-2.5,bx+len,by+(tr()-0.5)*4);ctx.stroke();
  ctx.strokeStyle='rgba(255,252,240,0.07)';ctx.lineWidth=1.3;
  ctx.beginPath();ctx.moveTo(bx,by-2.6);ctx.lineTo(bx+len*0.8,by-3.4);ctx.stroke();}
 // broken-colour sky: short thick strokes of neighbouring hues laid
 // side by side instead of one smooth gradient — optical mixing, the
 // way a painted sky is actually built. Seeded identical both panels.
 for(let i=0;i<(paintDetail<0.5?0:100);i++){const bx=x+tr()*w,by=y+tr()*h*0.4,len=18+tr()*58;
  ctx.globalAlpha=0.06+tr()*0.1;
  ctx.fillStyle=wash[Math.floor(tr()*wash.length)];
  ctx.beginPath();ctx.ellipse(bx,by,len/2,2.2+tr()*4.6,(tr()-0.5)*0.22,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 const r=rng(sc.chapter*31+sc.variant*7+5);
 // three receding painted ridges behind the landmark layer, each
 // chapter with its own horizon rhythm: frequency, amplitude, phase
 // and slope from its composition, so no two skylines repeat
 for(let layer=0;layer<3;layer++){const base=y+h*(0.30+layer*0.035),
   amp=h*(0.11-layer*0.025)*art.curve[1]*1.6;
  ctx.fillStyle=shadeAny(layer===1?art.tint:ch.far,1.55-layer*0.28);
  ctx.globalAlpha=0.3+layer*0.2;
  ctx.beginPath();ctx.moveTo(x,base);
  for(let i=0;i<=24;i++){const t=i/24,px=x+w*t;
   const py=base-amp*(0.45+0.4*Math.sin(t*Math.PI*art.curve[0]+art.curve[2]+layer*1.3)
    +0.18*Math.sin(t*Math.PI*(art.curve[0]*2.7)+art.curve[2]*2))
    +art.curve[3]*(t-0.5)*h*0.06;
   ctx.lineTo(px,py);}
  ctx.lineTo(x+w,y+h*(HZ+0.04));ctx.lineTo(x,y+h*(HZ+0.04));ctx.closePath();ctx.fill();}
 ctx.globalAlpha=1;
 const hz=ctx.createLinearGradient(0,y+h*0.2,0,y+h*0.42);
 hz.addColorStop(0,'rgba(255,246,224,0)');hz.addColorStop(0.7,'rgba(255,246,224,0.20)');hz.addColorStop(1,'rgba(255,246,224,0)');
 ctx.fillStyle=hz;ctx.fillRect(x,y+h*0.2,w,h*0.22);
 const indoor=[3,10,15,17,28].includes(sc.chapter);
 // sun / moon with halo (never indoors: a library with weather is a bug)
 const sx=x+w*art.light[0],sy=y+h*art.light[1]; // the chapter's own light
 const halo=ctx.createRadialGradient(sx,sy,4,sx,sy,90);halo.addColorStop(0,'rgba(255,240,200,0.85)');halo.addColorStop(1,'rgba(255,240,200,0)');
 if(!indoor){ctx.fillStyle=halo;ctx.fillRect(sx-90,sy-90,180,180);circ(sx,sy,24,'#fff3d6');circ(sx-8,sy-5,4,'rgba(220,190,150,.6)');circ(sx+9,sy+8,3,'rgba(220,190,150,.5)');}
 for(let i=0;i<(indoor?0:7);i++){const cx=x+r()*w,cy=y+r()*h*0.22,cw=34+r()*34;
  // a painted cloud mass: shadowed belly, lit crown, warm rim where
  // the sun catches it — three tones, not one flat ellipse
  ell(cx+4,cy+7,cw,10+r()*6,'rgba(90,110,140,0.30)');
  ell(cx,cy,cw,11+r()*7,'rgba(255,255,255,0.5)');
  ell(cx-cw*0.3,cy-6,cw*0.55,8+r()*5,'rgba(255,252,244,0.65)');
  ell(cx+cw*0.42,cy-3,cw*0.42,7+r()*4,'rgba(255,240,214,0.55)');
  ell(cx,cy+8,cw*0.8,5,'rgba(255,214,170,0.28)');}
 // diagonal light shafts and distant birds: air between the layers,
 // seeded identical in both panels so neither can fake a difference
 ctx.fillStyle='rgba(255,240,200,0.055)';
 for(let k=0;k<4;k++){const rx=x+w*(0.08+k*0.26),lean=(0.5-art.light[0])*w*0.55;
  ctx.beginPath();ctx.moveTo(rx,y);ctx.lineTo(rx+52,y);
  ctx.lineTo(rx+58+lean,y+h*0.62);ctx.lineTo(rx-34+lean,y+h*0.62);ctx.closePath();ctx.fill();}
 ctx.strokeStyle='rgba(20,34,44,0.55)';ctx.lineWidth=2.2;
 for(let k=0;k<([2,3,4,10,15,17,28].includes(sc.chapter)?0:6);k++){const bx=x+w*(0.08+r()*0.84),by=y+h*(0.05+r()*0.16),bs=5+r()*6;
  ctx.beginPath();ctx.moveTo(bx-bs,by);ctx.quadraticCurveTo(bx-bs*0.4,by-bs*0.7,bx,by);
  ctx.quadraticCurveTo(bx+bs*0.4,by-bs*0.7,bx+bs,by);ctx.stroke();}
 // midground silhouette along the horizon, cut to the chapter's own
 // rhythm — smooth swell, sawtooth, or broken steps by its curve
 ctx.fillStyle=shadeAny(art.tint,0.8);ctx.beginPath();ctx.moveTo(x,y+h*HZ);
 for(let i=0;i<=28;i++){const t=i/28,px=x+w*t;
  const swell=0.5+0.5*Math.sin(t*Math.PI*art.curve[0]*1.7+art.curve[2]*1.6);
  const jag=art.curve[0]>=6?((i%2)?0.5:-0.5)*0.35:0;
  ctx.lineTo(px,y+h*(HZ-0.035-art.curve[1]*0.13*(swell+jag)-art.curve[3]*(t-0.5)*0.05));}
 ctx.lineTo(x+w,y+h*HZ);ctx.closePath();ctx.globalAlpha=0.55;ctx.fill();ctx.globalAlpha=1;
 // chapter landmark layer: each of the thirty-two chapters its own place
 const gy0=y+h*HZ;
 if(sc.chapter===4){ // reef: rock arches, coral heads, light rays
  ctx.fillStyle='rgba(255,255,255,0.10)';
  for(let k=0;k<4;k++){ctx.beginPath();const rx=x+w*(0.12+k*0.24);
   ctx.moveTo(rx,y);ctx.lineTo(rx+46,y);ctx.lineTo(rx+120,gy0);ctx.lineTo(rx+40,gy0);ctx.closePath();ctx.fill();}
  ctx.fillStyle=shade(ch.far,1.3);
  for(let k=0;k<5;k++){const bx=x+w*(0.02+k*0.21),bh=h*(0.1+((k*29)%4)*0.02);
   ctx.beginPath();ctx.ellipse(bx+w*0.08,gy0,w*0.1,bh,0,Math.PI,0);ctx.fill();}
 } else if(sc.chapter===2){ // conservatory: glass arches
  ctx.strokeStyle='rgba(24,84,54,0.5)';ctx.lineWidth=5;
  for(let k=0;k<4;k++){const ax=x+w*(0.14+k*0.24);
   ctx.beginPath();ctx.arc(ax,gy0,w*0.115,Math.PI,0);ctx.stroke();
   ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(ax,gy0,w*0.085,Math.PI,0);ctx.stroke();ctx.lineWidth=5;
   line(ax-w*0.115,gy0,ax-w*0.115,y+h*0.2,'rgba(24,84,54,0.38)',3);
   line(ax+w*0.115,gy0,ax+w*0.115,y+h*0.2,'rgba(24,84,54,0.38)',3);}
  for(let k=0;k<26;k++){ctx.fillStyle=r()<0.7?'rgba(255,233,168,0.85)':'rgba(255,255,255,0.4)';
   ctx.fillRect(x+r()*w,y+h*(0.2+r()*0.12),5,7);}
 } else if(sc.chapter===3){ // night train: long train with lit windows + canopy
  const ty=y+h*0.13;const tgr=ctx.createLinearGradient(0,ty,0,ty+h*0.2);
  tgr.addColorStop(0,shadeAny(ch.far,1.9));tgr.addColorStop(0.5,shadeAny(ch.far,1.45));tgr.addColorStop(1,shadeAny(ch.far,0.9));
  ctx.fillStyle=tgr;ctx.fillRect(x+6,ty,w-12,h*0.2);
  ctx.fillStyle='rgba(255,240,205,0.16)';ctx.fillRect(x+6,ty,w-12,h*0.03);
  ctx.fillStyle=ch.accent;ctx.fillRect(x+6,ty+h*0.145,w-12,5);
  for(let k=0;k<9;k++){ctx.fillStyle=k%3?'rgba(255,233,168,0.95)':'rgba(180,210,240,0.8)';
   ctx.fillRect(x+w*(0.05+k*0.105),ty+h*0.04,w*0.07,h*0.075);}
  for(let k=0;k<6;k++)circ(x+w*(0.1+k*0.16),ty+h*0.215,11,'rgba(10,16,30,0.9)');
  ctx.strokeStyle='rgba(255,209,102,0.8)';ctx.lineWidth=4;ctx.beginPath();
  ctx.moveTo(x+4,y+h*0.1);ctx.quadraticCurveTo(x+w/2,y+h*0.03,x+w-4,y+h*0.1);ctx.stroke();
 } else if(sc.chapter===1||sc.chapter===9){ // night market / carnival: stall row
  for(let i2=0;i2<4;i2++){const bx=x+w*(0.03+i2*0.25),bw=w*0.22;
   ctx.fillStyle=shadeAny(ch.far,1.6);ctx.fillRect(bx,gy0-h*0.15,bw,h*0.15);
   for(let sIdx=0;sIdx<6;sIdx++){ctx.fillStyle=sIdx%2?'#f4f1de':ch.accent;
    ctx.beginPath();ctx.moveTo(bx+sIdx*bw/6,gy0-h*0.15);ctx.lineTo(bx+(sIdx+1)*bw/6,gy0-h*0.15);
    ctx.lineTo(bx+bw/2,gy0-h*0.26);ctx.closePath();ctx.fill();}
   ctx.fillStyle='rgba(255,233,168,0.92)';ctx.fillRect(bx+bw*0.14,gy0-h*0.105,bw*0.72,h*0.07);
   circ(bx+bw*0.2,gy0-h*0.29,7,'#ffb703');circ(bx+bw*0.8,gy0-h*0.29,7,'#ff9e6b');}
  if(sc.chapter===9){ // carnival ferris wheel behind the stalls
   const fx=x+w*0.5,fy=y+h*0.16,fr2=h*0.15;
   ctx.strokeStyle='rgba(255,233,168,0.75)';ctx.lineWidth=3;
   ctx.beginPath();ctx.arc(fx,fy,fr2,0,7);ctx.stroke();
   for(let k=0;k<8;k++){const a=k*Math.PI/4;
    line(fx,fy,fx+Math.cos(a)*fr2,fy+Math.sin(a)*fr2,'rgba(255,233,168,0.5)',2);
    circ(fx+Math.cos(a)*fr2,fy+Math.sin(a)*fr2,6,k%2?'#ffd166':'#e86a92');}
   line(fx,fy,fx-fr2*0.5,gy0,'rgba(255,233,168,0.6)',4);
   line(fx,fy,fx+fr2*0.5,gy0,'rgba(255,233,168,0.6)',4);}
 } else if(sc.chapter===6){ // orchard: fruit trees and a fence
  for(let k=0;k<6;k++){const tx=x+w*(0.06+k*0.17),th=h*(0.2+((k*29)%3)*0.03);
   line(tx,gy0,tx,gy0-th*0.55,'#5a3a26',6);
   circ(tx,gy0-th*0.75,th*0.34,k%2?'#c46a3a':'#a85b4a');
   circ(tx-th*0.24,gy0-th*0.6,th*0.24,'#d98a4a');circ(tx+th*0.24,gy0-th*0.62,th*0.24,'#b85a3a');
   for(let f2=0;f2<7;f2++)circ(tx+(r()-0.5)*th*0.6,gy0-th*(0.55+r()*0.4),3.4,'#e4572e');}
  ctx.fillStyle='rgba(90,58,38,0.8)';
  for(let k=0;k<14;k++)ctx.fillRect(x+8+k*w/14,gy0-16,5,18);
  ctx.fillRect(x+4,gy0-13,w-8,4);
 } else if(sc.chapter===7){ // oasis: dunes and palms
  for(let k=0;k<4;k++){ctx.fillStyle=shadeAny('#e8c88a',1.05-k*0.09);ctx.globalAlpha=0.85;
   ctx.beginPath();ctx.ellipse(x+w*(0.1+k*0.27),gy0+6,w*0.2,h*(0.07+k*0.012),0,Math.PI,0);ctx.fill();}
  ctx.globalAlpha=1;
  [0.14,0.42,0.7,0.92].forEach((f,k)=>{const tx=x+w*f,th=h*(0.24+(k%2)*0.04);
   ctx.strokeStyle='#8a5a3b';ctx.lineWidth=6;ctx.beginPath();
   ctx.moveTo(tx,gy0);ctx.quadraticCurveTo(tx+10,gy0-th*0.6,tx+22,gy0-th);ctx.stroke();
   ctx.strokeStyle='#2f7d4f';ctx.lineWidth=4;
   for(let fr3=0;fr3<6;fr3++){const a=Math.PI*(0.08+fr3*0.17);
    ctx.beginPath();ctx.moveTo(tx+22,gy0-th);
    ctx.quadraticCurveTo(tx+22+Math.cos(a)*44,gy0-th-Math.sin(a)*30,tx+22+Math.cos(a)*62,gy0-th-Math.sin(a)*8+16);ctx.stroke();}});
 } else if(sc.chapter===8){ // bamboo grove: tall stalks with leaf sprays
  for(let k=0;k<16;k++){const bx=x+10+k*(w-20)/15+((k*37)%9)-4,bh=h*(0.24+((k*29)%4)*0.03);
   ctx.fillStyle=k%2?'#3a8560':'#2f7d4f';ctx.fillRect(bx,gy0-bh,7,bh);
   ctx.fillStyle='rgba(255,255,255,0.35)';
   for(let seg=1;seg<5;seg++)ctx.fillRect(bx,gy0-bh*seg/5,7,2.4);
   ctx.fillStyle='rgba(63,157,99,0.8)';
   for(let lf=0;lf<4;lf++){ctx.beginPath();
    ctx.ellipse(bx+3+(lf%2?18:-18),gy0-bh+lf*14,20,5,(lf%2?0.5:-0.5),0,7);ctx.fill();}}
 } else if(sc.chapter===10){ // observatory library: shelves and a dome
  for(let k=0;k<5;k++){const bx=x+w*(0.03+k*0.195),bw=w*0.17;
   ctx.fillStyle=shadeAny(ch.far,1.5);ctx.fillRect(bx,y+h*0.08,bw,gy0-y-h*0.08);
   for(let shelf=0;shelf<3;shelf++){const sy2=y+h*(0.13+shelf*0.07);
    for(let bk=0;bk<7;bk++){ctx.fillStyle=['#e4572e','#ffd166','#2e9a8c','#7b5ea7','#e86a92'][(bk+shelf+k)%5];
     ctx.fillRect(bx+6+bk*bw/7.4,sy2,bw/10,h*0.045);}
    ctx.fillStyle='rgba(20,14,8,0.7)';ctx.fillRect(bx+3,sy2+h*0.048,bw-6,3);}}
  const dx2=x+w*0.5;ctx.fillStyle='rgba(255,233,168,0.9)';
  ctx.beginPath();ctx.arc(dx2,y+h*0.1,w*0.07,Math.PI,0);ctx.fill();
  line(dx2,y+h*0.1,dx2+w*0.09,y+h*0.02,'#ffe9a8',7);
 } else if(sc.chapter===11){ // volcano springs: cone, smoke, steam
  const vx=x+w*0.5;
  ctx.fillStyle=shadeAny(ch.far,1.35);ctx.beginPath();
  ctx.moveTo(vx-w*0.3,gy0);ctx.lineTo(vx-w*0.05,y+h*0.06);ctx.lineTo(vx+w*0.05,y+h*0.06);ctx.lineTo(vx+w*0.3,gy0);ctx.closePath();ctx.fill();
  ctx.fillStyle='#e4572e';ctx.beginPath();ctx.ellipse(vx,y+h*0.06,w*0.05,h*0.016,0,0,7);ctx.fill();
  ctx.strokeStyle='rgba(255,140,60,0.85)';ctx.lineWidth=5;ctx.beginPath();
  ctx.moveTo(vx,y+h*0.07);ctx.quadraticCurveTo(vx+w*0.06,y+h*0.18,vx+w*0.03,gy0);ctx.stroke();
  for(let k=0;k<8;k++){ctx.fillStyle='rgba(255,255,255,0.4)';
   ell(vx+(r()-0.5)*60,y+h*(0.02+r()*0.05),16+r()*22,7+r()*6,'rgba(255,255,255,0.35)');}
  [0.12,0.3,0.72,0.9].forEach(f=>{for(let k=0;k<3;k++)
   ell(x+w*f+(r()-0.5)*24,gy0-8-k*13,13-k*3,5,'rgba(255,255,255,0.4)');});
 } else if(sc.chapter===12){ // waterfall grotto: cliff, falling ribbons, pool
  ctx.fillStyle=shadeAny(ch.far,1.25);
  ctx.beginPath();ctx.moveTo(x,gy0);ctx.lineTo(x+w*0.08,y+h*0.04);ctx.lineTo(x+w*0.42,y+h*0.04);
  ctx.lineTo(x+w*0.5,gy0);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(x+w,gy0);ctx.lineTo(x+w*0.92,y+h*0.06);ctx.lineTo(x+w*0.62,y+h*0.06);
  ctx.lineTo(x+w*0.56,gy0);ctx.closePath();ctx.fill();
  for(let k=0;k<5;k++){const fx=x+w*(0.44+k*0.03);
   const fg=ctx.createLinearGradient(0,y+h*0.05,0,gy0);
   fg.addColorStop(0,'rgba(230,250,255,0.95)');fg.addColorStop(1,'rgba(140,220,240,0.55)');
   ctx.fillStyle=fg;ctx.beginPath();ctx.moveTo(fx,y+h*0.05);
   ctx.quadraticCurveTo(fx+8,gy0-h*0.12,fx+3,gy0);ctx.lineTo(fx+13,gy0);
   ctx.quadraticCurveTo(fx+16,gy0-h*0.12,fx+12,y+h*0.05);ctx.closePath();ctx.fill();}
  for(let k=0;k<9;k++)ell(x+w*(0.42+r()*0.2),gy0-4-r()*12,13+r()*17,4.5,'rgba(255,255,255,0.55)');
  ctx.strokeStyle='rgba(255,209,102,0.65)';ctx.lineWidth=5;ctx.beginPath();
  ctx.arc(x+w*0.5,gy0,w*0.3,Math.PI*1.12,Math.PI*1.88);ctx.stroke();
  ctx.strokeStyle='rgba(232,106,146,0.5)';ctx.beginPath();
  ctx.arc(x+w*0.5,gy0,w*0.26,Math.PI*1.12,Math.PI*1.88);ctx.stroke();
 } else if(sc.chapter===13){ // aurora tundra: ribbons, ice, dark pines
  for(let band=0;band<3;band++){
   ctx.fillStyle=['rgba(127,224,168,0.30)','rgba(90,200,220,0.22)','rgba(190,140,255,0.18)'][band];
   ctx.beginPath();ctx.moveTo(x,y+h*(0.03+band*0.05));
   for(let i=0;i<=8;i++){const px=x+w*i/8;
    ctx.quadraticCurveTo(px-w/16,y+h*(0.1+band*0.05+((i*37+band*13)%5)*0.014),px,y+h*(0.05+band*0.05));}
   for(let i=8;i>=0;i--){const px=x+w*i/8;
    ctx.quadraticCurveTo(px+w/16,y+h*(0.16+band*0.05+((i*29+band*7)%5)*0.014),px,y+h*(0.11+band*0.05));}
   ctx.closePath();ctx.fill();}
  for(let k=0;k<40;k++){ctx.fillStyle='rgba(255,255,255,0.85)';
   ctx.fillRect(x+r()*w,y+r()*h*0.24,2,2);}
  [0.05,0.2,0.38,0.6,0.78,0.94].forEach(f=>{const px=x+w*f;
   tri(px,gy0,52,h*0.27,'#16324a');tri(px,gy0-h*0.12,38,h*0.2,'#1d4258');
   tri(px,gy0-h*0.21,24,h*0.13,'#eaf4fb');});
  ctx.fillStyle='rgba(220,240,250,0.75)';
  for(let k=0;k<7;k++){ctx.beginPath();
   ctx.moveTo(x+w*(0.04+k*0.14),gy0);ctx.lineTo(x+w*(0.09+k*0.14),gy0-h*0.07);
   ctx.lineTo(x+w*(0.14+k*0.14),gy0);ctx.closePath();ctx.fill();}
 } else if(sc.chapter===14){ // jungle temple: stepped stone, columns, vines
  const tx=x+w*0.5;
  for(let step=0;step<4;step++){const sw=w*(0.62-step*0.13),sy=gy0-h*0.055*(step+1);
   ctx.fillStyle=shadeAny('#8a7a5c',1.12-step*0.1);ctx.fillRect(tx-sw/2,sy,sw,h*0.055);
   ctx.fillStyle='rgba(255,240,205,0.18)';ctx.fillRect(tx-sw/2,sy,sw,3);}
  ctx.fillStyle=shadeAny('#8a7a5c',0.82);ctx.fillRect(tx-w*0.07,gy0-h*0.34,w*0.14,h*0.12);
  tri(tx,gy0-h*0.22,w*0.2,h*0.14,'#6b5a42');
  circ(tx,gy0-h*0.27,9,'#ffd166');
  [0.1,0.24,0.76,0.9].forEach(f=>{const cx2=x+w*f;
   ctx.fillStyle=shadeAny('#8a7a5c',1.05);ctx.fillRect(cx2-8,gy0-h*0.24,16,h*0.24);
   ctx.fillRect(cx2-12,gy0-h*0.27,24,8);
   ctx.strokeStyle='rgba(47,125,79,0.85)';ctx.lineWidth=3.4;ctx.beginPath();
   ctx.moveTo(cx2-8,gy0-h*0.24);ctx.quadraticCurveTo(cx2+12,gy0-h*0.14,cx2-6,gy0-4);ctx.stroke();});
  [0.03,0.97].forEach(f=>{const px=x+w*f;
   line(px,gy0,px,gy0-h*0.3,'#5a3a26',7);
   circ(px,gy0-h*0.34,h*0.09,'#3f7d4f');circ(px-24,gy0-h*0.28,h*0.06,'#4a9a5c');
   circ(px+24,gy0-h*0.29,h*0.06,'#357a52');});
 } else if(sc.chapter===15){ // crystal cavern: stalactites and glowing crystals
  for(let k=0;k<11;k++){const cx2=x+w*(0.03+k*0.095),cl=h*(0.1+((k*37)%4)*0.035);
   ctx.fillStyle=shadeAny(ch.far,1.5);ctx.beginPath();
   ctx.moveTo(cx2-13,y);ctx.lineTo(cx2+13,y);ctx.lineTo(cx2,y+cl);ctx.closePath();ctx.fill();}
  [[0.1,0.2,'#e8a8ff'],[0.26,0.13,'#7fd4e8'],[0.5,0.24,'#c49aff'],[0.74,0.15,'#8affd1'],[0.9,0.2,'#e8a8ff']]
  .forEach(([f,chh,col])=>{const cx2=x+w*f;
   const cg=ctx.createLinearGradient(cx2,gy0-h*chh,cx2,gy0);
   cg.addColorStop(0,'#ffffff');cg.addColorStop(0.35,col);cg.addColorStop(1,shadeAny(col,0.55));
   ctx.fillStyle=cg;ctx.beginPath();
   ctx.moveTo(cx2,gy0-h*chh);ctx.lineTo(cx2+17,gy0);ctx.lineTo(cx2-17,gy0);ctx.closePath();ctx.fill();
   ctx.beginPath();ctx.moveTo(cx2+22,gy0-h*chh*0.55);ctx.lineTo(cx2+34,gy0);ctx.lineTo(cx2+10,gy0);ctx.closePath();ctx.fill();
   circ(cx2,gy0-h*chh,26,'rgba(232,168,255,0.16)');});
  for(let k=0;k<34;k++){ctx.fillStyle='rgba(255,240,255,0.8)';
   ctx.fillRect(x+r()*w,y+r()*h*0.3,2,2);}
 } else if(sc.chapter===16){ // mangrove: root arches over still water
  for(let k=0;k<6;k++){const tx=x+w*(0.06+k*0.18),th=h*(0.22+((k*29)%3)*0.03);
   ctx.strokeStyle='#4a3a2a';ctx.lineWidth=5;
   for(let rt=-2;rt<=2;rt++){ctx.beginPath();ctx.moveTo(tx,gy0-th*0.42);
    ctx.quadraticCurveTo(tx+rt*17,gy0-th*0.2,tx+rt*26,gy0+4);ctx.stroke();}
   line(tx,gy0-th*0.42,tx,gy0-th*0.78,'#4a3a2a',7);
   circ(tx,gy0-th*0.88,th*0.3,k%2?'#2f7d5c':'#3f9d6b');
   circ(tx-th*0.26,gy0-th*0.74,th*0.2,'#357a52');circ(tx+th*0.26,gy0-th*0.76,th*0.2,'#2a6b4a');}
  ctx.fillStyle='rgba(120,90,60,0.9)';ctx.fillRect(x+4,gy0-9,w-8,7);
  for(let k=0;k<18;k++)ctx.fillRect(x+10+k*w/18,gy0-2,4,10);
 } else if(sc.chapter===17){ // clockwork arcade: great gears and arches
  [[0.2,0.17,52],[0.5,0.13,68],[0.8,0.18,46]].forEach(([f,fy,rad],gi)=>{
   const gx=x+w*f,gy2=y+h*fy;
   ctx.fillStyle=shadeAny(gi===1?'#c98a3a':'#8a6b4a',1.1);ctx.beginPath();
   for(let i=0;i<24;i++){const a=i*Math.PI/12,rr2=i%2?rad*0.84:rad;
    const px=gx+Math.cos(a)*rr2,py=gy2+Math.sin(a)*rr2;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}
   ctx.closePath();ctx.fill();circ(gx,gy2,rad*0.42,'#3a2a3a');circ(gx,gy2,rad*0.16,'#ffd166');});
  for(let k=0;k<5;k++){const ax=x+w*(0.1+k*0.2);
   ctx.strokeStyle='rgba(255,209,102,0.65)';ctx.lineWidth=4;
   ctx.beginPath();ctx.arc(ax,gy0,w*0.085,Math.PI,0);ctx.stroke();
   line(ax-w*0.085,gy0,ax-w*0.085,gy0-h*0.1,'rgba(255,209,102,0.5)',3.4);
   line(ax+w*0.085,gy0,ax+w*0.085,gy0-h*0.1,'rgba(255,209,102,0.5)',3.4);}
 } else if(sc.chapter===18){ // lavender fields: purple rows and a windmill
  for(let row2=0;row2<5;row2++){ctx.fillStyle=row2%2?'rgba(150,110,190,0.75)':'rgba(120,85,165,0.75)';
   ctx.beginPath();ctx.moveTo(x,gy0-h*0.02-row2*3);
   for(let i=0;i<=10;i++){const px=x+w*i/10;
    ctx.quadraticCurveTo(px-w/20,gy0-h*(0.05+row2*0.012),px,gy0-h*0.02-row2*3);}
   ctx.lineTo(x+w,gy0+2);ctx.lineTo(x,gy0+2);ctx.closePath();ctx.fill();}
  const wx=x+w*0.78;ctx.fillStyle='#f4ead8';ctx.beginPath();
  ctx.moveTo(wx-20,gy0);ctx.lineTo(wx-11,gy0-h*0.2);ctx.lineTo(wx+11,gy0-h*0.2);ctx.lineTo(wx+20,gy0);ctx.closePath();ctx.fill();
  tri(wx,gy0-h*0.17,34,h*0.07,'#8a5a7a');
  for(let k=0;k<4;k++){const a=0.6+k*Math.PI/2;
   line(wx,gy0-h*0.24,wx+Math.cos(a)*46,gy0-h*0.24+Math.sin(a)*46,'#f4ead8',7);}
  circ(wx,gy0-h*0.24,6,'#8a5a7a');
 } else if(sc.chapter===19){ // glacier fjord: blue icebergs, white peaks
  [0.08,0.3,0.55,0.82].forEach((f,k)=>{const px=x+w*f,ph=h*(0.24+((k*37)%3)*0.04);
   ctx.fillStyle=shadeAny('#5a7a9c',1.05);ctx.beginPath();
   ctx.moveTo(px-w*0.13,gy0);ctx.lineTo(px,gy0-ph);ctx.lineTo(px+w*0.13,gy0);ctx.closePath();ctx.fill();
   ctx.fillStyle='#f4fbff';ctx.beginPath();
   ctx.moveTo(px-w*0.045,gy0-ph*0.68);ctx.lineTo(px,gy0-ph);ctx.lineTo(px+w*0.045,gy0-ph*0.68);
   ctx.lineTo(px+w*0.015,gy0-ph*0.6);ctx.lineTo(px-w*0.015,gy0-ph*0.64);ctx.closePath();ctx.fill();});
  [[0.2,0.09],[0.46,0.13],[0.72,0.08],[0.93,0.11]].forEach(([f,hh])=>{
   const bx=x+w*f;ctx.fillStyle='rgba(190,230,248,0.92)';ctx.beginPath();
   ctx.moveTo(bx-w*0.07,gy0+3);ctx.lineTo(bx-w*0.03,gy0-h*hh);ctx.lineTo(bx+w*0.02,gy0-h*hh*0.7);
   ctx.lineTo(bx+w*0.07,gy0+3);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(255,255,255,0.85)';ctx.beginPath();
   ctx.moveTo(bx-w*0.03,gy0-h*hh);ctx.lineTo(bx+w*0.02,gy0-h*hh*0.7);ctx.lineTo(bx,gy0+3);
   ctx.lineTo(bx-w*0.035,gy0+3);ctx.closePath();ctx.fill();});
 } else if(sc.chapter===20){ // rose maze: hedge walls, fountain, arches
  for(let k=0;k<4;k++){const bx=x+w*(0.03+k*0.25),bw=w*0.21,bh=h*(0.13+((k*29)%3)*0.02);
   ctx.fillStyle=shadeAny('#2f6d44',1.05);rr(bx,gy0-bh,bw,bh,12);ctx.fill();
   ctx.fillStyle='rgba(255,255,255,0.12)';rr(bx,gy0-bh,bw,8,4);ctx.fill();
   for(let f2=0;f2<16;f2++)circ(bx+8+r()*(bw-16),gy0-bh+8+r()*(bh-14),3.2,
    ['#e86a92','#f2a8c4','#e4572e','#fff3d6'][f2%4]);}
  const fx=x+w*0.5;ell(fx,gy0-4,54,11,'#d8cfc0');ell(fx,gy0-9,46,8,'#bfe8f2');
  line(fx,gy0-9,fx,gy0-h*0.17,'#d8cfc0',7);ell(fx,gy0-h*0.18,24,6,'#d8cfc0');
  ctx.strokeStyle='rgba(190,235,250,0.9)';ctx.lineWidth=2.6;
  [-30,-14,14,30].forEach(dx=>{ctx.beginPath();ctx.moveTo(fx,gy0-h*0.22);
   ctx.quadraticCurveTo(fx+dx,gy0-h*0.26,fx+dx*1.5,gy0-10);ctx.stroke();});
 } else if(sc.chapter===21){ // sky lantern hill: lanterns rising
  ctx.fillStyle=shadeAny(ch.far,1.5);ctx.beginPath();
  ctx.ellipse(x+w*0.5,gy0+h*0.1,w*0.62,h*0.24,0,Math.PI,0);ctx.fill();
  for(let k=0;k<26;k++){const lx=x+r()*w,ly=y+h*(0.03+r()*0.24),lr=4+r()*8;
   circ(lx,ly,lr*2.1,'rgba(255,190,90,0.16)');
   ell(lx,ly,lr*0.78,lr,k%3?'#ffb703':'#ff9e6b');
   line(lx,ly+lr,lx,ly+lr+5,'rgba(255,209,102,0.8)',1.8);}
  [0.16,0.5,0.84].forEach(f=>{const px=x+w*f;
   line(px,gy0,px,gy0-h*0.13,'#241f45',5);
   circ(px,gy0-h*0.16,11,'#ffd166');circ(px,gy0-h*0.16,22,'rgba(255,209,102,0.2)');});
 } else if(sc.chapter===22){ // mushroom forest: giant caps, glow spots
  [[0.12,0.3],[0.34,0.22],[0.56,0.34],[0.78,0.24],[0.95,0.29]].forEach(([f,hh],k)=>{
   const mx=x+w*f,mh=h*hh;
   ctx.fillStyle='#f0e6d2';ctx.beginPath();
   ctx.moveTo(mx-11,gy0);ctx.quadraticCurveTo(mx-7,gy0-mh*0.6,mx-13,gy0-mh*0.82);
   ctx.lineTo(mx+13,gy0-mh*0.82);ctx.quadraticCurveTo(mx+7,gy0-mh*0.6,mx+11,gy0);ctx.closePath();ctx.fill();
   ctx.fillStyle=['#c4503a','#8a5ea7','#d98a4a','#b85a6b','#7a9a4a'][k];ctx.beginPath();
   ctx.arc(mx,gy0-mh*0.8,w*0.085,Math.PI,0);ctx.closePath();ctx.fill();
   for(let sp=0;sp<6;sp++)circ(mx+(r()-0.5)*w*0.12,gy0-mh*(0.84+r()*0.13),3+r()*3,'rgba(255,246,220,0.9)');});
  for(let k=0;k<20;k++)circ(x+r()*w,y+h*(0.14+r()*0.18),1.8,'rgba(255,240,180,0.8)');
 } else if(sc.chapter===23){ // salt flat: white polygons, a mirage
  ctx.fillStyle='rgba(250,244,230,0.9)';ctx.fillRect(x,gy0-h*0.06,w,h*0.06);
  ctx.strokeStyle='rgba(180,150,120,0.65)';ctx.lineWidth=2;
  for(let k=0;k<9;k++){const px=x+w*(0.04+k*0.115);
   ctx.beginPath();ctx.moveTo(px,gy0);ctx.lineTo(px+w*0.05,gy0-h*0.055);
   ctx.lineTo(px+w*0.1,gy0);ctx.stroke();}
  const mx=x+w*0.5;ctx.globalAlpha=0.4;
  ctx.fillStyle='#7ab5c4';ctx.beginPath();ctx.ellipse(mx,gy0-h*0.1,w*0.2,h*0.035,0,0,7);ctx.fill();
  tri(mx-w*0.08,gy0-h*0.1,44,h*0.13,'#5a7a8c');tri(mx+w*0.07,gy0-h*0.1,34,h*0.1,'#5a7a8c');
  ctx.globalAlpha=1;
  [0.1,0.88].forEach(f=>{const px=x+w*f;
   line(px,gy0,px,gy0-h*0.17,'#8a6b52',5);
   ctx.fillStyle='#e4572e';ctx.beginPath();ctx.moveTo(px,gy0-h*0.17);
   ctx.lineTo(px+30,gy0-h*0.145);ctx.lineTo(px,gy0-h*0.12);ctx.closePath();ctx.fill();});
 } else if(sc.chapter===24){ // firefly marsh: willows, reeds, glow
  [0.1,0.5,0.9].forEach(f=>{const tx=x+w*f;
   line(tx,gy0,tx,gy0-h*0.2,'#2a3a2a',8);
   ctx.strokeStyle='rgba(90,160,110,0.75)';ctx.lineWidth=3;
   for(let k=0;k<11;k++){const dx=(k-5)*11;
    ctx.beginPath();ctx.moveTo(tx+dx*0.4,gy0-h*0.27);
    ctx.quadraticCurveTo(tx+dx,gy0-h*0.18,tx+dx*1.15,gy0-h*0.05);ctx.stroke();}
   circ(tx,gy0-h*0.28,h*0.07,'rgba(63,140,95,0.85)');});
  for(let k=0;k<34;k++){const fx=x+r()*w,fy=y+h*(0.08+r()*0.24);
   circ(fx,fy,5.5,'rgba(255,240,150,0.18)');circ(fx,fy,1.9,'#fff0a8');}
  ctx.strokeStyle='rgba(120,190,140,0.7)';ctx.lineWidth=2.6;
  for(let k=0;k<22;k++){const rx=x+8+k*w/22;
   ctx.beginPath();ctx.moveTo(rx,gy0+3);ctx.quadraticCurveTo(rx+4,gy0-h*0.06,rx+(k%2?9:-7),gy0-h*0.11);ctx.stroke();}
 } else if(sc.chapter===25){ // aqueduct: two tiers of stone arches
  const stone=shadeAny('#a88a64',1.05);
  ctx.fillStyle=stone;ctx.fillRect(x+4,gy0-h*0.3,w-8,h*0.045);
  ctx.fillStyle='rgba(90,190,220,0.85)';ctx.fillRect(x+4,gy0-h*0.315,w-8,5);
  for(let k=0;k<6;k++){const ax=x+w*(0.09+k*0.165);
   ctx.strokeStyle=stone;ctx.lineWidth=9;
   ctx.beginPath();ctx.arc(ax,gy0-h*0.13,w*0.068,Math.PI,0);ctx.stroke();
   ctx.lineWidth=6;ctx.beginPath();ctx.arc(ax,gy0-h*0.235,w*0.05,Math.PI,0);ctx.stroke();
   line(ax-w*0.068,gy0,ax-w*0.068,gy0-h*0.13,stone,8);
   line(ax+w*0.068,gy0,ax+w*0.068,gy0-h*0.13,stone,8);}
  ctx.fillStyle='rgba(255,240,205,0.16)';ctx.fillRect(x+4,gy0-h*0.3,w-8,4);
 } else if(sc.chapter===26){ // cherry canal: blossom trees, arched bridge
  [0.08,0.3,0.7,0.92].forEach((f,k)=>{const tx=x+w*f,th=h*(0.23+(k%2)*0.03);
   ctx.strokeStyle='#5a3a3a';ctx.lineWidth=6;ctx.beginPath();
   ctx.moveTo(tx,gy0);ctx.quadraticCurveTo(tx+8,gy0-th*0.55,tx+14,gy0-th*0.8);ctx.stroke();
   circ(tx+14,gy0-th*0.9,th*0.3,k%2?'#f2b8d0':'#e89ec0');
   circ(tx-th*0.12,gy0-th*0.78,th*0.21,'#f7cfe0');
   circ(tx+th*0.34,gy0-th*0.8,th*0.2,'#e88ab2');
   for(let pt=0;pt<7;pt++)circ(tx+(r()-0.3)*th*0.7,gy0-th*(0.5+r()*0.4),2.4,'rgba(247,207,224,0.9)');});
  ctx.strokeStyle='#a83a4a';ctx.lineWidth=8;ctx.beginPath();
  ctx.moveTo(x+w*0.34,gy0);ctx.quadraticCurveTo(x+w*0.5,gy0-h*0.17,x+w*0.66,gy0);ctx.stroke();
  ctx.lineWidth=3.4;for(let k=0;k<7;k++){const bx2=x+w*(0.38+k*0.04);
   line(bx2,gy0-h*(0.045+Math.sin(k/6*Math.PI)*0.055),bx2,gy0-2,'#a83a4a',3.4);}
 } else if(sc.chapter===27){ // sunflower farm: barn and giant heads
  const bx=x+w*0.16,bw=w*0.24,bh=h*0.19;
  ctx.fillStyle='#a84a3a';ctx.fillRect(bx,gy0-bh,bw,bh);
  tri(bx+bw/2,gy0-bh+4,bw*1.12,bh*0.42,'#7a3a2e');
  ctx.fillStyle='#f4ead8';ctx.fillRect(bx+bw*0.36,gy0-bh*0.55,bw*0.28,bh*0.55);
  line(bx+bw*0.36,gy0-bh*0.55,bx+bw*0.64,gy0,'#a84a3a',4);
  line(bx+bw*0.64,gy0-bh*0.55,bx+bw*0.36,gy0,'#a84a3a',4);
  [0.52,0.68,0.84,0.96].forEach((f,k)=>{const fx=x+w*f,fh=h*(0.2+(k%2)*0.04);
   line(fx,gy0,fx,gy0-fh*0.72,'#2f7d4f',5);
   ell(fx-13,gy0-fh*0.4,13,6,'#3f9d63');
   for(let pt=0;pt<10;pt++){const a=pt*Math.PI/5;
    ell(fx+Math.cos(a)*19,gy0-fh*0.82+Math.sin(a)*19,10,5.5,'#f2b81e');}
   circ(fx,gy0-fh*0.82,13,'#6b4a26');});
 } else if(sc.chapter===28){ // velvet theatre: curtains and marquee
  ctx.fillStyle='#5a1f38';ctx.fillRect(x+6,y+h*0.04,w-12,gy0-y-h*0.04);
  for(let k=0;k<7;k++){const cx2=x+w*(0.06+k*0.145);
   ctx.fillStyle=k%2?'rgba(140,40,70,0.9)':'rgba(110,28,54,0.9)';
   ctx.beginPath();ctx.moveTo(cx2,y+h*0.04);
   ctx.quadraticCurveTo(cx2+w*0.07,y+h*0.16,cx2+w*0.05,gy0);
   ctx.lineTo(cx2-w*0.02,gy0);ctx.quadraticCurveTo(cx2-w*0.01,y+h*0.16,cx2,y+h*0.04);
   ctx.closePath();ctx.fill();}
  ctx.fillStyle='rgba(255,240,205,0.92)';
  ctx.beginPath();ctx.ellipse(x+w*0.5,gy0-h*0.13,w*0.17,h*0.1,0,0,7);ctx.fill();
  for(let k=0;k<16;k++){const a=k/16*Math.PI*2;
   circ(x+w*0.5+Math.cos(a)*w*0.185,gy0-h*0.13+Math.sin(a)*h*0.115,4.4,'#ffd166');}
  txt('★',x+w*0.5,gy0-h*0.13,34,'#c4503a');
 } else if(sc.chapter===29){ // apiary: hive stacks and bee meadow
  [0.1,0.28,0.46,0.68,0.86].forEach((f,k)=>{const hx=x+w*f,hh=h*(0.15+((k*29)%3)*0.025);
   for(let tier=0;tier<3;tier++){const tw=w*0.11-tier*7,ty=gy0-hh*(tier+1)/3;
    ctx.fillStyle=shadeAny(k%2?'#e8b45a':'#f2c97a',1-tier*0.08);
    rr(hx-tw/2,ty,tw,hh/3-2,5);ctx.fill();
    ctx.strokeStyle='rgba(120,80,30,0.5)';ctx.lineWidth=2;ctx.stroke();}
   tri(hx,gy0-hh+3,w*0.13,h*0.045,'#8a5a3b');
   ell(hx,gy0-7,8,4.5,'#3a2a1c');});
  for(let k=0;k<18;k++){const fx=x+r()*w,fy=y+h*(0.1+r()*0.16);
   ell(fx-4,fy-3,5,3,'rgba(255,255,255,0.75)');ell(fx+4,fy-3,5,3,'rgba(255,255,255,0.75)');
   ell(fx,fy,5.5,4,'#f2b81e');}
 } else if(sc.chapter===30){ // rainforest canopy: bridges between crowns
  [0.06,0.3,0.55,0.8,0.97].forEach((f,k)=>{const tx=x+w*f,th=h*(0.26+((k*37)%3)*0.03);
   line(tx,gy0,tx,gy0-th*0.72,'#3a2e22',9);
   circ(tx,gy0-th*0.86,th*0.32,k%2?'#2f8a5c':'#3fae6b');
   circ(tx-th*0.28,gy0-th*0.72,th*0.22,'#2a7a4f');
   circ(tx+th*0.28,gy0-th*0.74,th*0.22,'#357a52');});
  ctx.strokeStyle='rgba(160,120,80,0.95)';ctx.lineWidth=4;
  [[0.06,0.3],[0.3,0.55],[0.55,0.8]].forEach(([a,b])=>{
   ctx.beginPath();ctx.moveTo(x+w*a,gy0-h*0.19);
   ctx.quadraticCurveTo(x+w*(a+b)/2,gy0-h*0.13,x+w*b,gy0-h*0.19);ctx.stroke();
   ctx.beginPath();ctx.moveTo(x+w*a,gy0-h*0.155);
   ctx.quadraticCurveTo(x+w*(a+b)/2,gy0-h*0.095,x+w*b,gy0-h*0.155);ctx.stroke();});
  for(let k=0;k<24;k++)circ(x+r()*w,y+h*(0.05+r()*0.2),2,'rgba(255,240,180,0.75)');
 } else if(sc.chapter===31){ // starlight vineyard: vine rows, pergola
  for(let row2=0;row2<4;row2++){const ry2=gy0-h*(0.03+row2*0.045);
   ctx.strokeStyle='rgba(90,60,40,0.9)';ctx.lineWidth=3.4;
   ctx.beginPath();ctx.moveTo(x+6,ry2);ctx.lineTo(x+w-6,ry2-h*0.01);ctx.stroke();
   for(let k=0;k<11;k++){const vx=x+w*(0.05+k*0.09);
    circ(vx,ry2-7-row2*2,10-row2,'rgba(70,130,80,0.9)');
    circ(vx+6,ry2-2,3.4,'#7b5ea7');circ(vx-5,ry2-1,3,'#8a6bb5');}}
  const px=x+w*0.5;
  [px-w*0.16,px+w*0.16].forEach(cx2=>line(cx2,gy0,cx2,gy0-h*0.24,'#5a3a26',7));
  line(px-w*0.2,gy0-h*0.24,px+w*0.2,gy0-h*0.24,'#5a3a26',7);
  for(let k=0;k<9;k++){const lx=px-w*0.17+k*w*0.042;
   circ(lx,gy0-h*0.21,10,'rgba(70,140,85,0.9)');
   circ(lx,gy0-h*0.185,3.6,'#7b5ea7');}
  for(let k=0;k<30;k++)circ(x+r()*w,y+r()*h*0.2,1.8,'rgba(255,255,255,0.9)');
 } else { // harbor / snow: houses with lit windows and awnings
  for(let k=0;k<26;k++){ctx.fillStyle=r()<0.7?'rgba(255,209,102,0.9)':'rgba(255,255,255,0.35)';
   ctx.fillRect(x+r()*w,y+h*(0.16+r()*0.12),5,7);}
  for(let i2=0;i2<5;i2++){const bx=x+w*(0.04+i2*0.2),bw=w*0.16,bh=h*(0.16+((i2*29+sc.chapter*7)%5)*0.018),by=gy0-bh;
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
    ctx.lineTo(bx+(sIdx+0.8)*bw/5,by+bh*0.95);ctx.lineTo(bx+(sIdx+0.2)*bw/5,by+bh*0.95);ctx.closePath();ctx.fill();}
   // door, chimney with smoke, and painted wall strokes: a house, not a box
   ctx.fillStyle='rgba(40,26,18,0.85)';ctx.fillRect(bx+bw*0.42,by+bh*0.58,bw*0.17,bh*0.42);
   circ(bx+bw*0.55,by+bh*0.8,2.2,'#ffd166');
   ctx.fillStyle=shadeAny(ch.far,0.8);ctx.fillRect(bx+bw*0.72,by-bh*0.3,bw*0.13,bh*0.3);
   for(let sm=0;sm<3;sm++)ell(bx+bw*0.79+sm*5,by-bh*0.36-sm*9,6+sm*3,3.6+sm*1.4,'rgba(255,255,255,0.4)');
   ctx.strokeStyle='rgba(20,30,40,0.20)';ctx.lineWidth=1.6;
   for(let wl=0;wl<4;wl++){ctx.beginPath();ctx.moveTo(bx+4,by+bh*(0.18+wl*0.2));
    ctx.lineTo(bx+bw-4,by+bh*(0.16+wl*0.2));ctx.stroke();}}
  if(sc.chapter===0){ // harbor lighthouse + masts
   const lx=x+w*0.93;ctx.fillStyle='#f4f1de';ctx.fillRect(lx-9,y+h*0.08,18,h*0.26);
   ctx.fillStyle='#e4572e';ctx.fillRect(lx-9,y+h*0.15,18,h*0.06);ctx.fillRect(lx-9,y+h*0.26,18,h*0.06);
   circ(lx,y+h*0.055,9,'#ffe9a8');tri(lx,y+h*0.02,30,16,'#0a3542');
   [0.18,0.42,0.66].forEach(f=>{line(x+w*f,gy0,x+w*f,y+h*0.1,'rgba(40,30,20,0.6)',3);
    line(x+w*f,y+h*0.12,x+w*f+34,y+h*0.3,'rgba(40,30,20,0.4)',2);});}
  if(sc.chapter===5){ // snow pines between houses
   [0.02,0.22,0.42,0.62,0.82].forEach(f=>{const px=x+w*f;
    tri(px,gy0,44,h*0.24,'#2f6d4f');tri(px,gy0-h*0.1,34,h*0.19,'#3a8560');
    tri(px,gy0-h*0.18,22,h*0.13,'#fdfdff');});}
 }
 // midground rhythm between landmark and props: the chapter motif
 // itself at small scale along the horizon, varied in height, seeded
 // identical in both panels — a place, not a cut-out skyline
 for(let k=0;k<5;k++){const mx=x+w*(0.1+k*0.2)+(r()-0.5)*22;
  drawMotif(art,mx,gy0-h*0.045,h*(0.1+((k*37+sc.chapter*11)%4)*0.022),
   0.42,sc.chapter*613+k*41+sc.variant);}
 // the chapter's own ground — contour rhythm, route and material
 // from its composition, not the shared terrace bands
 const gy=gy0;drawChapterGround(x,y,w,h,sc);
 // scattered ground detail between the props: stones, tufts, blooms —
 // seeded identical in both panels, filling the empty terrain
 for(let i=0;i<130*paintDetail;i++){const gx=x+r()*w,gyy=gy+r()*h*0.56,sz=2+r()*5;
  if(r()<0.45){ctx.fillStyle='rgba(255,246,220,0.20)';
   ctx.beginPath();ctx.ellipse(gx,gyy,sz*1.6,sz*0.55,0,0,7);ctx.fill();}
  else if(r()<0.75){ctx.strokeStyle='rgba(24,40,24,0.35)';ctx.lineWidth=1.8;
   ctx.beginPath();ctx.moveTo(gx,gyy);ctx.lineTo(gx-3,gyy-sz*1.7);
   ctx.moveTo(gx,gyy);ctx.lineTo(gx+3,gyy-sz*1.9);ctx.stroke();}
  else if(r()<0.5){ctx.globalAlpha=0.5;circ(gx,gyy,1.8,ch.accent);ctx.globalAlpha=1;}}
 for(let i=0;i<90*paintDetail;i++){const gx=x+r()*w,gyy=gy+r()*h*0.56,len=18+r()*72;
  ctx.strokeStyle=r()<0.55?'rgba(255,240,205,0.10)':'rgba(20,14,8,0.12)';
  ctx.lineWidth=2+r()*4;ctx.beginPath();ctx.moveTo(gx,gyy);
  ctx.lineTo(gx+(gx-(x+w/2))*0.12+len,gyy+3+r()*5);ctx.stroke();}
 // thick terrain paint: directional impasto strokes following the
 // terraces, broken colour over the ground wash, identical both panels
 for(let i=0;i<(paintDetail<0.5?0:50);i++){const gx=x+r()*w,gyy=gy+r()*h*0.58,len=16+r()*56;
  ctx.globalAlpha=0.07+r()*0.11;
  ctx.fillStyle=r()<0.4?shade(ch.ground,1.3+r()*0.3):r()<0.7?shade(ch.ground,0.62+r()*0.25):ch.accent;
  ctx.beginPath();ctx.ellipse(gx,gyy,len/2,2+r()*4,(r()-0.5)*0.3,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 for(let i=0;i<22*paintDetail;i++){const px=x+r()*w,py=gy+h*(0.06+r()*0.44),pw2=16+r()*40;
  // a puddle of reflected sky on the terrain, shimmering at its edge
  ell(px,py,pw2,3.5+r()*5,'rgba(190,230,240,0.20)');
  ell(px-pw2*0.25,py-1,pw2*0.5,2.2,'rgba(255,244,214,0.22)');
  ctx.strokeStyle='rgba(255,252,240,0.35)';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(px-pw2*0.6,py+2.5);ctx.lineTo(px+pw2*0.45,py+2.5);ctx.stroke();}
 // the chapter's large free motif, painted over sky, landmark and
 // ground but behind every prop: the picture's signature silhouette
 // at a scale no prop can rival, identical in both panels
 drawMotif(art,x+w*art.motifAt[0],y+h*art.motifAt[1],h*art.motifAt[2],
  Math.min(0.5,art.motifAt[4]*1.35),sc.chapter*977+sc.variant*31+7);
 // a fainter echo across the ground plane, so the motif belongs to
 // the whole composition and not only to the sky
 drawMotif(art,x+w*(1-art.motifAt[0]),y+h*0.74,h*art.motifAt[2]*0.6,
  art.motifAt[4]*0.5,sc.chapter*977+sc.variant*31+101);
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
 else if([0,1,6,9,21,24,31].includes(sc.chapter)){ctx.strokeStyle='rgba(40,30,20,0.55)';ctx.lineWidth=2;ctx.beginPath();
 ctx.moveTo(x+8,y+14);ctx.quadraticCurveTo(x+w/2,y+52,x+w-8,y+14);ctx.stroke();
 for(let i=1;i<12;i++){const t=i/12,bx=x+8+(w-16)*t,by=y+14+38*2*t*(1-t);
  circ(bx,by+7,5,i%3?'#ffd166':'#ff9e6b');circ(bx,by+7,10,'rgba(255,209,102,0.18)');}}
}
// ---------- props (each drawn with shading + outline + shadow) ----------
function drawProp(o,x,y,s){
 const c=o.c,c2=o.c2,dark='rgba(30,25,20,0.85)';
 // soft cast shadow and a dark atmospheric halo: the prop separates
 // from the busy painted ground by tone, not by a black vector outline
 ell(x+8*s,y+28*s,32*s,7*s,'rgba(12,10,16,0.20)');
 ell(x+3*s,y+26*s,25*s,5*s,'rgba(12,10,16,0.26)');
 if(paintDetail>=0.5){const halo=ctx.createRadialGradient(x,y-4*s,6*s,x,y-4*s,48*s);
 halo.addColorStop(0,'rgba(14,20,24,0.16)');halo.addColorStop(0.75,'rgba(14,20,24,0.07)');
 halo.addColorStop(1,'rgba(14,20,24,0)');
 ctx.fillStyle=halo;ctx.beginPath();ctx.ellipse(x,y-4*s,48*s,44*s,0,0,7);ctx.fill();}
 ctx.save();ctx.translate(x,y);ctx.rotate(o.rot||0);if(o.flip)ctx.scale(-1,1);
 // silhouette morph: every prop is squashed, stretched and leaned by
 // its own seeded amounts, so the same cast never stamps one shape
 ctx.transform(1,0,o.lean||0,1,0,0);ctx.scale(s*(o.sx||1),s*(o.sy||1));
 ctx.lineWidth=2.4;ctx.strokeStyle=dark;
 ctx.shadowBlur=0;
 paintingProp=true;propSeed=o.seed;propShape=0;
 const v=o.v??(o.seed%6),pose=o.pose??(o.seed%4);
 const vr=rng(o.seed*17+v*331+pose*57);
 const VA=vr(),VB=vr(),VC=vr(),VD=vr();
 let fi=0;
 const F=(col)=>{fi++;
  if(col.startsWith('rgba')){ctx.fillStyle=col;ctx.fill();return;}
  // dry-brush silhouette: the shape is laid down offset in translucent
  // pigment first, so its edge is irregular paint, never a ruled line
  if(paintDetail>=0.5){ctx.save();ctx.globalAlpha=0.34;ctx.fillStyle=shadeAny(col,0.62);
   ctx.translate(-1.7,1.3);ctx.fill();ctx.translate(3.4,-2.4);
   ctx.globalAlpha=0.26;ctx.fillStyle=shadeAny(col,1.18);ctx.fill();ctx.restore();}
  const g=ctx.createLinearGradient(-34,-40,30,34);
  g.addColorStop(0,shadeAny(col,1.26));g.addColorStop(0.5,col);g.addColorStop(1,shadeAny(col,0.6));
  ctx.fillStyle=g;ctx.fill();
  ctx.save();ctx.clip();
  const hr=rng(o.seed*7+fi*131);
  // the surface itself: thick broken-colour dabs of the prop's own
  // pigment, warmed where light lands and cooled in shadow — this is
  // the raster-painterly body of the prop, seeded per prop and shape
  for(let i=0;i<(paintDetail<0.5?2:8);i++){
   const hx=-40+hr()*80,hy=-42+hr()*78,warm=hr();
   ctx.globalAlpha=0.13+hr()*0.18;
   ctx.fillStyle=warm<0.15?'#fff0c8':warm<0.27?'#1d2a3a':shadeAny(col,0.72+hr()*0.62);
   ctx.beginPath();ctx.ellipse(hx,hy,7+hr()*19,2.6+hr()*5,-0.45+hr()*0.9,0,7);ctx.fill();}
  ctx.globalAlpha=1;
  for(let i=0;i<(paintDetail<0.5?0:5);i++){const hx=-38+hr()*76,hy=-40+hr()*76,len=8+hr()*26;
   ctx.globalAlpha=0.22+hr()*0.18;ctx.strokeStyle=shadeAny(col,1.4);ctx.lineWidth=1.8;
   ctx.beginPath();ctx.moveTo(hx,hy);ctx.quadraticCurveTo(hx+len/2,hy-2.4,hx+len,hy+(hr()-0.5)*5);ctx.stroke();
   ctx.globalAlpha=0.17;ctx.strokeStyle=shadeAny(col,0.52);
   ctx.beginPath();ctx.moveTo(hx,hy+2.4);ctx.lineTo(hx+len*0.85,hy+2.8);ctx.stroke();}
  ctx.globalAlpha=1;
  const pg2=ctx.createRadialGradient(-16+hr()*20,-24+hr()*16,3,0,-6,52);
  pg2.addColorStop(0,'rgba(255,246,220,0.17)');pg2.addColorStop(0.6,'rgba(0,0,0,0)');
  pg2.addColorStop(1,'rgba(20,12,8,0.16)');
  ctx.fillStyle=pg2;ctx.fillRect(-46,-48,92,88);
  const lg2=ctx.createLinearGradient(0,-44,0,6);
  lg2.addColorStop(0,'rgba(255,244,205,0.3)');lg2.addColorStop(1,'rgba(255,244,205,0)');
  ctx.fillStyle=lg2;ctx.fillRect(-44,-46,88,54);
  ctx.restore();
  // broken pigment edge: loaded, dry, and light-caught in turns
  if(paintDetail>=0.5){ctx.save();ctx.globalAlpha=0.6;ctx.strokeStyle=shadeAny(col,0.48);ctx.lineWidth=3;
  ctx.setLineDash([24,6,10,5]);ctx.stroke();ctx.setLineDash([]);
  ctx.globalAlpha=0.42;ctx.strokeStyle='rgba(255,248,231,0.85)';ctx.lineWidth=1.4;
  ctx.setLineDash([8,16]);ctx.stroke();ctx.setLineDash([]);ctx.restore();}};
 switch(o.type){
 case 'boat':ctx.beginPath();ctx.moveTo(-34,14);ctx.lineTo(34,14);ctx.lineTo(22,28);ctx.lineTo(-22,28);ctx.closePath();F(c);
  line(-30,19,30,19,c2,3.4);
  line(0,14,0,-34,dark,3);
  if(v%3===0){ctx.beginPath();ctx.moveTo(2,-34);ctx.quadraticCurveTo(22,-14,27,10);ctx.lineTo(2,10);ctx.closePath();F('#f4f1de');}
  else if(v%3===1){rr(3,-32,23,40,3);F('#f4f1de');line(3,-18,26,-18,c2,3);line(3,-4,26,-4,c2,3);}
  else{ctx.beginPath();ctx.moveTo(2,-36);ctx.lineTo(30,8);ctx.lineTo(2,8);ctx.closePath();F('#f4f1de');
   circ(12,-12,5,c2);}
  ctx.beginPath();ctx.moveTo(-2,-28);ctx.lineTo(-2,10);ctx.lineTo(-20,10);ctx.closePath();F(c2);circ(0,-38,4,c2);break;
 case 'lantern':line(0,-36,0,-24,dark,2);
  if(v%3===0){ell(0,-2,17,23,c);}
  else if(v%3===1){ctx.beginPath();ctx.moveTo(-15,-24);ctx.lineTo(15,-24);ctx.lineTo(11,18);ctx.lineTo(-11,18);ctx.closePath();F(c);}
  else{rr(-13,-22,26,40,9);F(c);}
  rr(-13,-24,26,9,5);F(shade(c.startsWith('#')?c:'#e4572e',0.75));
  circ(0,-2,8,'#fff3d6');line(-13,-9,13,-9,dark,1.6);line(-13,5,13,5,dark,1.6);
  if(v%2)line(0,18,0,30,c2,3);
  rr(-8,18,16,6,2);F(dark);break;
 case 'crate':rr(-24,-18,48,42,3);F(c);line(-24,-18,24,24,dark,2.4);line(24,-18,-24,24,dark,2.4);rr(-24,-18,48,9,3);F(shade(c.startsWith('#')?c:'#8a5a3b',0.8));break;
 case 'barrel':ctx.beginPath();ctx.ellipse(0,2,20,26,0,0,7);F(c);ell(0,-24,17,6,shade(c.startsWith('#')?c:'#8a5a3b',1.15));
  ctx.strokeStyle=dark;[-12,4,18].forEach(yy=>{ctx.beginPath();ctx.ellipse(0,yy,20.5,7,0,0.15,Math.PI-0.15);ctx.stroke();});break;
 case 'flag':line(-4,28,-4,-36,dark,3.4);ctx.beginPath();ctx.moveTo(-4,-36);ctx.quadraticCurveTo(18,-32,30,-24);ctx.quadraticCurveTo(16,-18,-4,-14);ctx.closePath();F(c);circ(-4,-40,4,c2);break;
 case 'gull':case 'bird':tri(-30,6,22,16,c);ell(0,2,24,15,'#f7f5ee');circ(18,-10,10,'#f7f5ee');tri(32,-9,14,7,'#f2a65a');
  ctx.beginPath();ctx.ellipse(-3,1-pose*3,17,10,-0.45-pose*0.22,0,7);F(c);
  if(pose>=2){ctx.beginPath();ctx.ellipse(-8,-12,15,7,-0.9,0,7);F(c2);}
  circ(20,-12,2.4,dark);line(-4,16,-4,26,dark,2);line(6,16,6,26,dark,2);break;
 case 'cat':if(pose===2){ell(-2,14,26,11,c);circ(20,2,11,c);} // loaf
  else if(pose===3){ell(0,6,24,13,c);circ(18,-10,12,c);
   line(-12,16,-20,28,c,6);line(12,16,20,28,c,6);} // stretch
  else{ell(0,10,22,14,c);circ(16,-6,12,c);}
  tri(9,-20-(v%2)*4,10,12+(v%2)*5,c);tri(23,-20,10,12,c);
  circ(13,-8,2.2,dark);circ(21,-8,2.2,dark);
  ctx.strokeStyle=c;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-20,12);
  if(pose===0)ctx.quadraticCurveTo(-36,2,-32,-18);
  else if(pose===1)ctx.quadraticCurveTo(-38,16,-30,26);
  else if(pose===2)ctx.quadraticCurveTo(-34,20,-18,26);
  else ctx.quadraticCurveTo(-34,-6,-24,-26);
  ctx.stroke();
  ctx.strokeStyle=dark;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-32,-18);ctx.lineTo(-28,-24);ctx.stroke();break;
 case 'sign':line(v%2?-14:0,28,v%2?-14:0,-4,dark,4);
  if(v%2)line(16,28,16,-4,dark,3.4);
  const sbw=o.sign.length>=8?114:96;
  if(v%3===0){ctx.beginPath();ctx.moveTo(-sbw/2,-4);ctx.lineTo(-sbw/2,-34);
   ctx.quadraticCurveTo(0,-50,sbw/2,-34);ctx.lineTo(sbw/2,-4);ctx.closePath();F(c);}
  else if(v%3===1){ctx.beginPath();ctx.moveTo(-sbw/2,-40);ctx.lineTo(sbw/2-12,-40);
   ctx.lineTo(sbw/2,-22);ctx.lineTo(sbw/2-12,-4);ctx.lineTo(-sbw/2,-4);ctx.closePath();F(c);}
  else rr(-sbw/2,-40,sbw,36,4),F(c); // lettering stays crisp: the word is the difference
  ctx.strokeStyle='rgba(20,26,22,0.55)';ctx.lineWidth=2.6;
  rr(-sbw/2,-41,sbw,38,5);ctx.stroke();
  ctx.strokeStyle='rgba(255,248,231,0.5)';ctx.lineWidth=1.2;
  rr(-sbw/2+2.5,-38.5,sbw-5,33,4);ctx.stroke();
  ctx.save();if(o.flip)ctx.scale(-1,1);
  // ink follows the board: white text on a cream/yellow board was
  // unreadable on 105 of 240 signs, including sign differences
  const bn=parseInt(c.slice(1),16),lum=(0.2126*(bn>>16)+0.7152*(bn>>8&255)+0.0722*(bn&255))/255;
  txt(o.sign,0,-21,o.sign.length<=4?20:o.sign.length===5?19:o.sign.length===6?18:17,
   lum>0.5?'#1d2a24':'#fff8e7','center',800,'Georgia,serif');
  ctx.restore();break;
 case 'lamp':line(0,28,0,-26,c,5);ctx.beginPath();ctx.moveTo(-15,-24);ctx.lineTo(15,-24);ctx.lineTo(9,-42);ctx.lineTo(-9,-42);ctx.closePath();F(c);
  circ(0,-15,11,'#ffe9a8');circ(0,-15,21,'rgba(255,233,168,0.25)');rr(-11,26,22,6,2);F(c);break;
 case 'bucket':ctx.beginPath();ctx.moveTo(-18,-14);ctx.lineTo(18,-14);ctx.lineTo(13,24);ctx.lineTo(-13,24);ctx.closePath();F(c);
  ell(0,-14,18,5,shade(c.startsWith('#')?c:'#3a7bd5',1.2));ctx.beginPath();ctx.arc(0,-14,17,Math.PI,0);ctx.stroke();break;
 case 'rope':[20,14,8].forEach((r,i)=>{ctx.strokeStyle=i%2?c2:c;ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,8,r,0,7);ctx.stroke();});break;
 case 'fish':ell(0,0,28,14,c);tri(-34,pose%2?5:-2,20,22+pose*4,c2);
  if(v%2){ctx.beginPath();ctx.moveTo(-6,-12);ctx.quadraticCurveTo(4,-26,14,-12);ctx.closePath();F(c2);}circ(16,-4,3.4,'#fff');circ(17,-4,1.8,dark);
  ctx.strokeStyle=shade(c.startsWith('#')?c:'#e4572e',0.7);ctx.lineWidth=3;
  [-6,4].forEach(xx=>{ctx.beginPath();ctx.arc(xx,0,11,-1.1,1.1);ctx.stroke();});break;
 case 'stall':rr(-32,-2,64,30,3);F(c2);
  for(let k=0;k<3+(v%3);k++){const xx=-32+k*(64/(3+(v%3))),ww=64/(3+(v%3));
   ctx.beginPath();ctx.moveTo(xx,-2);ctx.lineTo(xx+ww,-2);ctx.lineTo(xx+ww/2,-30-(v%2)*6);ctx.closePath();F(k%2?'#f4f1de':c);}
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
 case 'butterfly':ell(-13,-8-pose*2,13+v,9,c);ell(13,-8-pose*2,13+v,9,c2);
  ell(-11,8,10+v*0.7,7,c2);ell(11,8,10+v*0.7,7,c);
  ell(0,0,4,16,dark);line(0,-14,-10,-26,dark,2);line(0,-14,10,-26,dark,2);break;
 case 'bench':rr(-34,-8,68,9,3);F(c);rr(-34,6,68,8,3);F(shade(c.startsWith('#')?c:'#8a5a3b',0.85));
  line(-26,14,-26,28,dark,4);line(26,14,26,28,dark,4);line(-26,-8,-26,-24,dark,3);line(26,-8,26,-24,dark,3);rr(-34,-28,68,7,3);F(c);break;
 case 'clock':circ(0,-6,25,c);circ(0,-6,19,'#f7f5ee');ctx.strokeStyle=dark;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-6,25,0,7);ctx.stroke();
  const ha=v*1.05+pose*0.6,ma=v*2.2;
  line(0,-6,Math.sin(ha)*15,-6-Math.cos(ha)*15,dark,3.4);
  line(0,-6,Math.sin(ma)*12,-6-Math.cos(ma)*12,dark,3);circ(0,-6,3,c);line(-12,16,-12,28,dark,4);line(12,16,12,28,dark,4);break;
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
 case 'tree':if(v%3===0){tri(0,-6,54,64,c);tri(0,-30,40,48,shade(c.startsWith('#')?c:'#2f7d4f',1.12));}
  else if(v%3===1){circ(0,-26,26,c);circ(-20,-12,18,shade(c.startsWith('#')?c:'#2f7d4f',1.1));
   circ(20,-14,19,shade(c.startsWith('#')?c:'#2f7d4f',0.88));circ(2,-42,17,c);}
  else{ell(0,-24,30,34,c);ell(-16,-8,18,14,shade(c.startsWith('#')?c:'#2f7d4f',1.12));}
  rr(-5,22,10,12,2);F('#8a5a3b');
  for(let k=0;k<3+v;k++)circ(-16+((k*37+v*11)%34),-8-((k*23)%34),3.6,['#ffd166','#e4572e','#e86a92'][k%3]);
  circ(0,-52,5,'#ffd166');break;
 case 'sled':rr(-32,12,64,8,4);F(c);line(-24,20,-24,28,dark,3.4);line(24,20,24,28,dark,3.4);
  ctx.strokeStyle=dark;ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(-36,30);ctx.lineTo(30,30);ctx.quadraticCurveTo(40,30,38,20);ctx.stroke();
  rr(-18,-8,36,20,4);F(c2);break;
 case 'snowman':circ(0,14,20,'#fdfdff');circ(0,-14,14,'#fdfdff');tri(14,-14,16,6,'#f2762e');
  circ(-5,-18,2.2,dark);circ(5,-18,2.2,dark);rr(-13,-32,26,6,3);F(c);rr(-9,-46,18,15,3);F(c);
  rr(-13,-4,26,9,4);F(c);rr(4,4,9,18,4);F(c);line(-18,6,-34,-8,'#8a5a3b',3.4);line(18,6,34,-10,'#8a5a3b',3.4);circ(0,8,3,dark);circ(0,18,3,dark);break;
 case 'tent':ctx.beginPath();ctx.moveTo(-36,26);ctx.lineTo(0,-34);ctx.lineTo(36,26);ctx.closePath();F(c);
  if(v%2){rr(-11,-6,22,32,9);F(c2);}
  else{ctx.beginPath();ctx.moveTo(-13,26);ctx.lineTo(0,-8);ctx.lineTo(13,26);ctx.closePath();F(c2);}
  line(0,-34,0,-46,dark,3);ctx.beginPath();ctx.moveTo(0,-46);ctx.lineTo(18,-40);ctx.lineTo(0,-34);ctx.closePath();F('#ffd166');
  line(-36,26,-44,32,dark,2.4);line(36,26,44,32,dark,2.4);break;
 case 'palm':ctx.strokeStyle='#8a5a3b';ctx.lineWidth=7;ctx.beginPath();
  ctx.moveTo(-6,28);ctx.quadraticCurveTo(2,0,14,-26);ctx.stroke();
  ctx.strokeStyle=c;ctx.lineWidth=5;
  for(let k=0;k<6;k++){const a=Math.PI*(0.05+k*0.18);ctx.beginPath();ctx.moveTo(14,-26);
   ctx.quadraticCurveTo(14+Math.cos(a)*30,-26-Math.sin(a)*22,14+Math.cos(a)*44,-26-Math.sin(a)*4+12);ctx.stroke();}
  circ(8,-20,6,c2);circ(20,-18,6,c2);break;
 case 'cactus':rr(-11,-38,22,66,11);F(c);rr(-30,-16,13,26,6);F(c);rr(17,-24,13,30,6);F(c);
  ctx.strokeStyle=shade(c.startsWith('#')?c:'#2f7d4f',0.7);ctx.lineWidth=2.4;
  [-5,3].forEach(xx=>line(xx,-34,xx,24,ctx.strokeStyle,2.4));
  circ(0,-42,6,c2);circ(-24,-20,4,'#e86a92');circ(24,-28,4,'#ffd166');break;
 case 'mushroom':if(v%3===0){ctx.beginPath();ctx.arc(0,-6,30,Math.PI,0);ctx.closePath();F(c);}
  else if(v%3===1){ctx.beginPath();ctx.moveTo(-34,-2);ctx.quadraticCurveTo(0,-52,34,-2);
   ctx.quadraticCurveTo(0,6,-34,-2);ctx.closePath();F(c);}
  else{ell(0,-16,27,17,c);ell(-20,-6,13,9,c2);ell(21,-8,12,8,c);}
  rr(-10,-6,20,34,6);F('#f4f1de');circ(-14,-20,5,'rgba(255,255,255,.85)');
  circ(8,-28,4,'rgba(255,255,255,.85)');circ(16,-14,3.4,'rgba(255,255,255,.8)');
  ell(0,28,22,5,'rgba(24,40,24,0.3)');break;
 case 'book':rr(-24,-30,48,58,4);F(c);rr(-24,-30,10,58,4);F(shade(c.startsWith('#')?c:'#7b5ea7',0.72));
  rr(-6,-18,24,16,2);F('#f4f1de');circ(6,-10,5,c2);
  line(-6,10,18,10,'rgba(255,248,231,0.85)',3);line(-6,18,14,18,'rgba(255,248,231,0.7)',3);break;
 case 'balloon':ell(0,-16,20,25,c);ell(-7,-26,6,9,'rgba(255,255,255,.55)');
  tri(0,14,10,8,c2);ctx.strokeStyle=dark;ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(0,16);ctx.quadraticCurveTo(8,24,0,32);ctx.stroke();break;
 case 'drum':rr(-26,-16,52,42,6);F(c);ell(0,-16,26,8,'#f4f1de');
  ctx.strokeStyle=c2;ctx.lineWidth=4;ctx.beginPath();
  ctx.moveTo(-26,-8);ctx.lineTo(0,10);ctx.lineTo(26,-8);ctx.stroke();
  line(-14,-30,4,-18,dark,3.4);line(16,-32,6,-18,dark,3.4);
  circ(-15,-31,4,c2);circ(17,-33,4,c2);break;
 case 'globe':circ(0,-8,24,c);ctx.fillStyle=c2;
  ctx.beginPath();ctx.ellipse(-9,-16,9,6,0.5,0,7);ctx.fill();
  ctx.beginPath();ctx.ellipse(10,-2,8,10,-0.4,0,7);ctx.fill();
  ctx.beginPath();ctx.ellipse(-4,6,7,4,0.2,0,7);ctx.fill();
  ctx.strokeStyle='#8a5a3b';ctx.lineWidth=4;ctx.beginPath();
  ctx.arc(0,-8,28,0.4,Math.PI-0.4);ctx.stroke();
  line(0,18,0,26,'#8a5a3b',5);rr(-16,26,32,6,3);F('#8a5a3b');break;
 case 'kite':ctx.beginPath();ctx.moveTo(0,-42);ctx.lineTo(24,-12);ctx.lineTo(0,20);ctx.lineTo(-24,-12);ctx.closePath();F(c);
  ctx.beginPath();ctx.moveTo(0,-42);ctx.lineTo(24,-12);ctx.lineTo(0,-12);ctx.closePath();F(c2);
  line(0,-42,0,20,dark,2);line(-24,-12,24,-12,dark,2);
  ctx.strokeStyle=dark;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,20);
  ctx.quadraticCurveTo(10,30,-2,38);ctx.stroke();
  tri(-6,28,12,9,c2);tri(4,36,12,9,c);break;
 case 'camera':rr(-30,-16,60,40,6);F(c);rr(-12,-27,24,12,4);F(shade(c.startsWith('#')?c:'#3a4a5c',0.8));
  circ(0,4,15,'#22303c');circ(0,4,10,'#7fd4e8');circ(-4,0,3.6,'rgba(255,255,255,.9)');
  circ(20,-8,4,'#ffd166');rr(-30,-16,60,8,4);F(c2);break;
 case 'teapot':ell(0,8,26,19,c);ell(0,-12,13,6,shade(c.startsWith('#')?c:'#e4572e',1.15));
  circ(0,-19,4.6,c2);
  ctx.beginPath();ctx.moveTo(22,-2);ctx.quadraticCurveTo(40,-14,42,-26);ctx.lineTo(30,-24);
  ctx.quadraticCurveTo(28,-12,20,4);ctx.closePath();F(c);
  ctx.strokeStyle=c;ctx.lineWidth=6;ctx.beginPath();ctx.arc(-27,4,11,Math.PI*0.5,Math.PI*1.55);ctx.stroke();
  circ(-8,6,5,c2);circ(7,13,4,c2);break;
 case 'guitar':ell(-8,12,20,16,c);ell(4,-2,15,12,c);circ(0,4,7,'#3a2a1c');
  ctx.save();ctx.translate(10,-8);ctx.rotate(-0.7);rr(-4,-38,8,36,3);F('#8a5a3b');
  rr(-6,-48,12,12,3);F(c2);ctx.restore();
  line(-14,20,16,-20,'rgba(255,248,231,0.8)',1.8);break;
 case 'gear':ctx.beginPath();
  const teeth=6+v;for(let i=0;i<teeth*2;i++){const a=i*Math.PI/teeth,rad=i%2?21:29;
   const px=Math.cos(a)*rad,py=-4+Math.sin(a)*rad;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}
  ctx.closePath();F(c);circ(0,-4,13,c2);circ(0,-4,6,'#2a2118');
  circ(17,-18,4.5,'#fff3d6');line(-24,24,24,24,dark,3.4);break;
 case 'windmill':ctx.beginPath();ctx.moveTo(-17,28);ctx.lineTo(-9,-16);ctx.lineTo(9,-16);ctx.lineTo(17,28);ctx.closePath();F(c2);
  rr(-6,8,12,20,3);F('#5a3a26');circ(0,-22,6,c);
  for(let k=0;k<4+(v%3);k++){const a=0.5+v*0.37+k*Math.PI*2/(4+(v%3));
   ctx.save();ctx.translate(0,-22);ctx.rotate(a);
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(7,-34);ctx.lineTo(15,-30);ctx.lineTo(4,0);ctx.closePath();F(c);
   ctx.restore();}
  break;
 case 'fountain':ell(0,22,32,9,c);ctx.beginPath();ctx.moveTo(-32,22);
  ctx.quadraticCurveTo(0,34,32,22);ctx.lineTo(26,12);ctx.lineTo(-26,12);ctx.closePath();F(c);
  ell(0,13,26,6,'#bfe8f2');rr(-4,-16,8,28,3);F(c2);ell(0,-18,15,5,c);
  ctx.strokeStyle='rgba(160,220,245,0.9)';ctx.lineWidth=2.6;
  [-16,-7,7,16].forEach(dx=>{ctx.beginPath();ctx.moveTo(0,-24);
   ctx.quadraticCurveTo(dx,-30,dx*1.5,8);ctx.stroke();});
  circ(0,-27,4,'#dff4fc');break;
 case 'hive':ctx.beginPath();ctx.moveTo(-20,26);ctx.quadraticCurveTo(-27,-6,0,-30);
  ctx.quadraticCurveTo(27,-6,20,26);ctx.closePath();F(c);
  ctx.strokeStyle=shade(c.startsWith('#')?c:'#f2a65a',0.68);ctx.lineWidth=3;
  [-16,-4,8,19].forEach(yy=>{ctx.beginPath();
   ctx.moveTo(-21+Math.abs(yy)*0.28,yy);ctx.quadraticCurveTo(0,yy+6,21-Math.abs(yy)*0.28,yy);ctx.stroke();});
  ell(0,20,7,5,'#3a2a1c');line(0,-30,0,-38,dark,3);
  circ(-24,-24,4,'#fff3d6');circ(25,-14,3.4,'#fff3d6');break;
 case 'sunflower':ctx.strokeStyle='#2f7d4f';ctx.lineWidth=5;ctx.beginPath();
  ctx.moveTo(0,28);ctx.quadraticCurveTo(3,4,0,-12);ctx.stroke();
  ell(-13,12,13,6,'#3f9d63');ell(12,20,11,5,'#357a52');
  for(let k=0;k<8+v;k++){const a=k*Math.PI*2/(8+v)+VA;
   ell(Math.cos(a)*17,-24+Math.sin(a)*17,9,5,k%2?c:'#f2b81e');}
  circ(0,-24,12,'#6b4a26');circ(-4,-27,2.2,'#3a2a1c');circ(4,-21,2.2,'#3a2a1c');
  circ(1,-29,2,'#3a2a1c');break;
 case 'bridge':const arch=10+v*4;
  ctx.beginPath();ctx.moveTo(-38,26);ctx.quadraticCurveTo(0,-6-arch,38,26);
  ctx.lineTo(30,26);ctx.quadraticCurveTo(0,4-arch*0.6,-30,26);ctx.closePath();F(c);
  ctx.strokeStyle=c2;ctx.lineWidth=4;ctx.beginPath();
  ctx.moveTo(-38,18);ctx.quadraticCurveTo(0,-24,38,18);ctx.stroke();
  [-26,-13,0,13,26].forEach(xx=>line(xx,8-Math.abs(xx)*0.32,xx,20-Math.abs(xx)*0.28,c2,3));
  line(34,8,34,-16,dark,3);circ(34,-20,5,'#ffe9a8');circ(34,-20,10,'rgba(255,233,168,0.25)');break;
 default:circ(0,0,22,c);circ(-7,-7,7,c2);
 }
 // variant dress: six silhouette variants and four poses per type.
 // Accessories, patterns and appendages are seeded from the prop, so
 // they paint identically in both pictures; a flip turns them, a
 // repaint keeps them, and no variant detail can fake a difference.
 if(paintDetail>=0.5){
  const acc=['#ffd166','#e86a92','#7fd4e8','#fff3d6','#e4572e','#7fc98f'][v];
  const ANIMAL=['cat','bird','gull','fish','turtle','crab','butterfly'];
  const PLANT=['plant','flower','coral','tree','palm','cactus','mushroom','sunflower'];
  const BUILT=['boat','stall','tent','bridge','windmill','fountain','hive','gear','sign'];
  if(ANIMAL.includes(o.type)){
   if(v===0){ // bow
    tri(8,-24,16,11,acc);tri(24,-24,16,11,acc);circ(16,-24,4,'#fff3d6');}
   else if(v===1){ // scarf with tails
    ctx.strokeStyle=acc;ctx.lineWidth=7;ctx.beginPath();
    ctx.moveTo(2,-12);ctx.quadraticCurveTo(14,-6,24,-12);ctx.stroke();
    ctx.beginPath();ctx.moveTo(20,-8);ctx.quadraticCurveTo(28,4,24,16);ctx.stroke();}
   else if(v===2){ // spots
    circ(-12,2,4.4,acc);circ(2,12,3.6,acc);circ(12,-2,3,acc);circ(-4,-8,2.8,acc);}
   else if(v===3){ // stripes
    ctx.strokeStyle=acc;ctx.lineWidth=3.4;
    [-14,-4,6].forEach(xx=>{ctx.beginPath();ctx.moveTo(xx,-12);
     ctx.quadraticCurveTo(xx+5,0,xx,14);ctx.stroke();});}
   else if(v===4){ // crest / plume
    for(let k=0;k<4;k++){ctx.strokeStyle=k%2?acc:c2;ctx.lineWidth=3.6;
     ctx.beginPath();ctx.moveTo(10+k*3,-18);
     ctx.quadraticCurveTo(4+k*5,-34-k*2,-4+k*7,-40-k*3);ctx.stroke();}}
   else{ // collar bell + cheek blush
    circ(14,-2,4.6,'#ffd166');circ(8,-8,3.4,'rgba(232,106,146,0.55)');
    circ(24,-8,3,'rgba(232,106,146,0.45)');}
   if(pose===1){ctx.strokeStyle=c2;ctx.lineWidth=4.4;ctx.beginPath();
    ctx.moveTo(-24,16);ctx.quadraticCurveTo(-40,8,-38,-10);ctx.stroke();}
   if(pose===3){circ(-26,-16,3.4,acc);circ(-18,-24,2.6,acc);circ(-32,-6,2.4,acc);}
  }else if(PLANT.includes(o.type)){
   const extra=3+v;
   for(let k=0;k<extra;k++){const a=VA*2+k*1.13;
    ell(Math.cos(a)*(16+VB*14),-18+Math.sin(a)*15,7.5,4.2,k%2?acc:'#3f9d63');}
   if(v%2===0)for(let k=0;k<4;k++)circ(-18+k*12+VC*6,-30+((k*37)%3)*9,3.2,k%2?acc:'#ffd166');
   if(pose===2){ctx.strokeStyle='rgba(255,240,180,0.85)';ctx.lineWidth=2;
    for(let k=0;k<5;k++){circ(-20+k*10,-36+((k*29)%3)*8,1.9,'#fff0a8');}}
  }else if(BUILT.includes(o.type)){
   if(v===0||v===3){ // bunting string
    ctx.strokeStyle='rgba(40,30,20,0.7)';ctx.lineWidth=1.8;ctx.beginPath();
    ctx.moveTo(-34,-30);ctx.quadraticCurveTo(0,-18,34,-30);ctx.stroke();
    for(let k=0;k<5;k++){const bx=-26+k*13,by=-27+Math.sin(k/4*Math.PI)*6;
     tri(bx,by+9,11,10,['#e4572e','#ffd166','#2e9a8c','#e86a92','#3a7bd5'][(k+v)%5]);}}
   else if(v===1){ // string lights
    for(let k=0;k<6;k++){const bx=-28+k*11,by=-32+Math.sin(k/5*Math.PI)*7;
     circ(bx,by,3,k%2?'#ffd166':'#ff9e6b');circ(bx,by,6.5,'rgba(255,209,102,0.2)');}}
   else if(v===2){ // painted stripes
    ctx.globalAlpha=0.5;ctx.fillStyle=acc;
    [-22,-8,6,20].forEach(xx=>ctx.fillRect(xx,-34,5,58));ctx.globalAlpha=1;}
   else if(v===4){ // round window / porthole
    circ(0,-12,8,'#ffe9a8');ctx.strokeStyle=dark;ctx.lineWidth=2.6;
    ctx.beginPath();ctx.arc(0,-12,8,0,7);ctx.stroke();
    line(-8,-12,8,-12,dark,2);line(0,-20,0,-4,dark,2);}
   else{ // hanging lantern pair
    line(-26,-34,-26,-18,dark,2);line(26,-34,26,-18,dark,2);
    ell(-26,-12,6,8,acc);ell(26,-12,6,8,'#ffd166');}
  }else{
   if(v===0){circ(-13,-6,4.2,acc);circ(4,8,3.6,acc);circ(15,-14,3,acc);circ(-2,-20,2.8,acc);}
   else if(v===1){ctx.strokeStyle=acc;ctx.lineWidth=3.6;
    [-16,0,16].forEach(yy=>{ctx.beginPath();ctx.moveTo(-26,yy);
     ctx.quadraticCurveTo(0,yy+5,26,yy);ctx.stroke();});}
   else if(v===2){tri(6,-26,17,12,acc);tri(22,-26,17,12,acc);circ(14,-26,4,'#fff3d6');}
   else if(v===3){rr(-16,-4,20,15,3);F(acc);
    ctx.strokeStyle='rgba(255,248,231,0.85)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-16,3);ctx.lineTo(4,3);ctx.stroke();}
   else if(v===4){for(let k=0;k<5;k++){const a=k*1.256+VA;
     circ(Math.cos(a)*17,-8+Math.sin(a)*15,3.1,k%2?acc:'#fff3d6');}}
   else{ctx.strokeStyle=acc;ctx.lineWidth=4;ctx.beginPath();
    ctx.moveTo(-24,18);ctx.quadraticCurveTo(0,4,24,18);ctx.stroke();
    circ(0,10,4.4,'#ffd166');}
  }
 }
 // impasto: one soft top-light stroke over every prop, same both panels
 ctx.shadowBlur=0;ctx.globalAlpha=0.1;ctx.fillStyle='#fff6dd';
 ctx.beginPath();ctx.ellipse(-8,-20,20,7,-0.35,0,7);ctx.fill();
 ctx.globalAlpha=0.09;ctx.fillStyle='#1d1410';
 ctx.beginPath();ctx.ellipse(10,18,19,6.5,-0.3,0,7);ctx.fill();ctx.globalAlpha=1;
 // aerial perspective: back rows sit in haze, front rows stay saturated
 if(o.row<2){ctx.globalAlpha=(2-o.row)*0.055;ctx.fillStyle='#e8f2ee';
  ctx.beginPath();ctx.ellipse(0,-4,42,40,0,0,7);ctx.fill();ctx.globalAlpha=1;}
 paintingProp=false;
 ctx.restore();
}
// ---------- panels ----------
const PANELS=[{x:26,y:108,w:602,h:440},{x:652,y:108,w:602,h:440}];
// The painted panel is static per scene: render it once to an offscreen
// canvas at 1.5x and blit it each frame. Repainting ~800 brush strokes,
// grain and hatching per panel per frame cost ~67ms/frame headless;
// the blit keeps the same picture at full frame rate (and the loupe
// magnifies the raster instead of repainting a third panel).
const panelCache=new Map(); // sceneIdx -> [left,right] painted panels
let paintDetail=1;
// keep every prop inside its picture: edge props (wide sign boards
// especially) were clipped by the panel frame in 22 differences
function clampX(p,fx,o){const hw=(o.type==='sign'?58:46)*Math.max(o.s*0.92,o.type==='sign'?0.74:0);
 return Math.max(p.x+hw+2,Math.min(p.x+p.w-hw-2,p.x+fx*p.w));}
function paintPanel(p,side){
 drawBG(p.x,p.y,p.w,p.h,scene,side);
 // every prop stands on a worn ground mound at its own height on the
 // terrace — staged ground, not shelves or piers floating in the sky.
 // A mound belongs to its prop: it shifts with a moved prop, an extra
 // copy stands on its own mound, and a washed-away prop takes its
 // mound with it — an empty pad left behind gave missing diffs away.
 const diffByObj={};scene.diffs.forEach(d=>diffByObj[d.oi]=d);
 const mounds=[];
 scene.objs.forEach((o,i)=>{const d=diffByObj[i];
  if(side===1&&d&&d.kind==='missing')return;
  if(side===1&&d&&d.kind==='moved')mounds.push({o,x:o.x+d.dx,y:o.y+d.dy,k:1});
  else mounds.push({o,x:o.x,y:o.y,k:side===1&&d&&d.kind==='resized'?1.2:1});
  if(side===1&&d&&d.kind==='added')mounds.push({o,x:o.x+d.dx,y:o.y+d.dy,k:0.85});});
 mounds.forEach(({o,x,y,k})=>{const px=clampX(p,x,o),sy=p.y+y*p.h+27*o.s*k;
  // each prop stands on its own worn patch of ground — an irregular
  // seeded blob, a stone slab, planks or a grass tuft ring — never a
  // row of identical pads; the patch follows the prop through every
  // difference kind, so it cannot leak an answer
  const pw=(58+(o.seed%44))*o.s*k,mr=rng(o.seed*3+7),kind=o.seed%4;
  ell(px+6,sy+6,pw/2,7*k,'rgba(10,16,12,0.22)');
  const mg=ctx.createRadialGradient(px,sy-3,4,px,sy,pw/2);
  mg.addColorStop(0,shade(scene.ch.ground,1.34));mg.addColorStop(1,shade(scene.ch.ground,0.78));
  ctx.fillStyle=mg;ctx.beginPath();
  for(let i=0;i<=9;i++){const a=i/9*Math.PI*2,rad=0.78+mr()*0.34;
   const vx=px+Math.cos(a)*pw/2*rad,vy=sy+Math.sin(a)*8.5*k*rad;
   i?ctx.lineTo(vx,vy):ctx.moveTo(vx,vy);}
  ctx.closePath();ctx.fill();
  if(kind===1){ctx.strokeStyle='rgba(30,22,14,0.35)';ctx.lineWidth=2;
   for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(px+i*pw/6,sy-6*k);
    ctx.lineTo(px+i*pw/6+4,sy+6*k);ctx.stroke();}}
  else if(kind===2){ctx.strokeStyle='rgba(24,44,24,0.55)';ctx.lineWidth=2;
   for(let i=0;i<9;i++){const gx=px+(mr()-0.5)*pw*0.9;
    ctx.beginPath();ctx.moveTo(gx,sy+3);ctx.lineTo(gx-3,sy-6-mr()*6);
    ctx.moveTo(gx,sy+3);ctx.lineTo(gx+3,sy-7-mr()*6);ctx.stroke();}}
  else if(kind===3){for(let i=0;i<6;i++)
   ell(px+(mr()-0.5)*pw*0.8,sy+(mr()-0.5)*7,4+mr()*6,2.4,'rgba(255,246,220,0.28)');}
  ctx.strokeStyle='rgba(255,246,220,0.30)';ctx.lineWidth=2;ctx.beginPath();
  ctx.ellipse(px,sy-1,pw/2-3,7*k,0,Math.PI*1.08,Math.PI*1.92);ctx.stroke();});
 // signs last: a sign board covered by the prop in front of it made
 // its text difference unreadable even when ringed as found
 const drawList=[];
 scene.objs.forEach((o,i)=>{const d=diffByObj[i];
  const dy=side===1&&d&&d.kind==='moved'?d.dy:0;
  drawList.push({i,extra:false,key:o.y+dy+(o.type==='sign'?10:0)});
  if(side===1&&d&&d.kind==='added')
   drawList.push({i,extra:true,key:o.y+d.dy});});
 drawList.sort((a,b)=>a.key-b.key);
 drawList.forEach(({i,extra})=>{const o=scene.objs[i];
  const d=diffByObj[i];let oo=o,dx=0,dy=0,skip=false;
  if(extra){dx=d.dx;dy=d.dy;}
  else if(side===1&&d){
   if(d.kind==='colour')oo={...o,c:d.to};
   if(d.kind==='sign')oo={...o,sign:d.to};
   if(d.kind==='missing')skip=true;
   if(d.kind==='moved'){dx=d.dx;dy=d.dy;}
   if(d.kind==='resized')oo={...o,s:o.s*((o.x<0.12||o.x>0.88)?1.26:1.34)};
   if(d.kind==='flipped')oo={...o,flip:!o.flip};
  }
  const px=clampX(p,o.x+dx,o),py=p.y+(o.y+dy)*p.h;
  // signs never shrink below readable: back-row sign text was 7.5px
  let s=o.s*(oo.s/o.s)*0.92;if(o.type==='sign')s=Math.max(s,0.74);
  if(extra)s*=0.85;
  if(!skip)drawProp(oo,px,py,s);
 });
 // dappled painted light over the props: seeded, identical both panels,
 // faint enough that no difference is hidden or faked by it
 const dr=rng(scene.chapter*101+scene.variant*17+3);
 for(let i=0;i<80*paintDetail;i++){const bx=p.x+dr()*p.w,by=p.y+dr()*p.h;
  ctx.globalAlpha=0.028+dr()*0.04;ctx.fillStyle=dr()<0.6?'#fff0c8':'#10242c';
  ctx.beginPath();ctx.ellipse(bx,by,16+dr()*46,3+dr()*6,(dr()-0.5)*0.5,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 // foreground framing: the chapter motif itself, cropped large into
 // the top and bottom corners in deep tint — nearest layer of the
 // chapter's own composition, identical in both panels and kept to
 // the corners so no difference centre hides behind it
 const art=CHAPTER_ART[scene.chapter];
 drawMotif(art,p.x+2,p.y+p.h-2,p.h*0.46,0.4,scene.chapter*733+scene.variant*17+111);
 drawMotif(art,p.x+p.w-2,p.y+p.h,p.h*0.4,0.36,scene.chapter*733+scene.variant*17+167);
 // chapter colour grade: each chapter's own light washes the whole
 // picture — warm dawn, violet night, green glasshouse, blue deep —
 // seeded by chapter, identical in both panels
 const cg=ctx.createLinearGradient(p.x+p.w*art.light[0],p.y,
  p.x+p.w*(1-art.light[0]),p.y+p.h);
 cg.addColorStop(0,art.light[2]);cg.addColorStop(0.55,'rgba(0,0,0,0)');
 cg.addColorStop(1,art.tint);
 ctx.globalAlpha=0.09;ctx.fillStyle=cg;ctx.fillRect(p.x,p.y,p.w,p.h);ctx.globalAlpha=1;
 // the chapter's own light, from its own position and temperature,
 // plus a soft vignette: depth kept faint so differences stay readable
 const lg=ctx.createRadialGradient(p.x+p.w*art.light[0],p.y+p.h*art.light[1],40,
  p.x+p.w*art.light[0],p.y+p.h*art.light[1],p.w*0.95);
 lg.addColorStop(0,art.light[2]);lg.addColorStop(1,'rgba(255,236,190,0)');
 ctx.globalAlpha=0.16;
 ctx.fillStyle=lg;ctx.fillRect(p.x,p.y,p.w,p.h);ctx.globalAlpha=1;
 const vg=ctx.createRadialGradient(p.x+p.w/2,p.y+p.h/2,p.h*0.42,p.x+p.w/2,p.y+p.h/2,p.w*0.72);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(4,20,28,0.23)');
 ctx.fillStyle=vg;ctx.fillRect(p.x,p.y,p.w,p.h);
 ctx.fillStyle=scene.ch.far;ctx.globalAlpha=0.2;
 ctx.beginPath();ctx.ellipse(p.x+6,p.y+p.h+16,120,52,-0.25,0,7);ctx.fill();
 ctx.beginPath();ctx.ellipse(p.x+p.w-6,p.y+p.h+16,120,52,0.25,0,7);ctx.fill();
 ctx.globalAlpha=1;
 // final painted surface over everything: canvas grain, directional
 // glaze strokes and a warm-to-cool colour grade, all seeded identical
 // in both panels and faint enough that no difference hides under it
 const gr=rng(scene.chapter*71+scene.variant*19+4);
 for(let i=0;i<400*paintDetail;i++){ctx.fillStyle=gr()<0.5?'rgba(255,250,235,0.05)':'rgba(12,18,22,0.045)';
  ctx.fillRect(p.x+gr()*p.w,p.y+gr()*p.h,1.8,1.8);}
 for(let i=0;i<60*paintDetail;i++){const bx=p.x+gr()*p.w,by=p.y+gr()*p.h,len=20+gr()*64;
  ctx.strokeStyle=gr()<0.55?'rgba(255,242,210,0.045)':'rgba(14,26,34,0.045)';
  ctx.lineWidth=2+gr()*4;ctx.beginPath();ctx.moveTo(bx,by);
  ctx.quadraticCurveTo(bx+len/2,by-3+gr()*6,bx+len,by+(gr()-0.5)*9);ctx.stroke();}
 const grade=ctx.createLinearGradient(0,p.y,0,p.y+p.h);
 grade.addColorStop(0,'rgba(255,214,150,0.09)');
 grade.addColorStop(0.55,'rgba(0,0,0,0)');
 grade.addColorStop(1,'rgba(20,60,90,0.11)');
 ctx.fillStyle=grade;ctx.fillRect(p.x,p.y,p.w,p.h);
 // label chip
 rr(p.x+14,p.y+12,side?196:150,30,8);ctx.fillStyle='rgba(6,34,43,0.88)';ctx.fill();
 txt(side?'ONE WAVE LATER':'BEFORE THE TIDE',p.x+14+(side?98:75),p.y+28,14,'#ffe9a8');
}
// The raster finish, applied per pixel to the pre-rendered panel:
// impasto relief (light raking across thick paint from the upper
// left), canvas weave, pigment grain and a warm saturation grade.
// Grain and weave are a pure function of panel coordinates, so both
// pictures receive byte-identical texture; relief follows the image
// itself, so it can only ever emphasise a real difference.
function rasterFinish(c){
 // processed at half resolution and blended back over the sharp 2x
 // painting: same relief, grain and grade for a quarter of the pixels,
 // and sign lettering keeps its edge under the blend
 const w=c.width>>1,h=c.height>>1;
 const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;
 const g=tmp.getContext('2d');g.drawImage(c,0,0,w,h);
 const img=g.getImageData(0,0,w,h),d=img.data;
 const lum=new Uint8Array(w*h);
 for(let i=0,j=0;i<d.length;i+=4,j++)
  lum[j]=(d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114)|0;
 const tile=rasterFinish.tile||(rasterFinish.tile=(()=>{const t=new Int8Array(256*256);
  for(let i=0;i<t.length;i++){let hash=(i*374761393)^0x5bf03635;
   hash=(hash^(hash>>13))*1274126177;hash^=hash>>16;t[i]=((hash&255)-128)/42;}return t;})());
 for(let y=0;y<h;y++){const y0=y>2?y-2:0,y1=y<h-3?y+2:h-1,row=y*w,row0=y0*w,row1=y1*w;
  const weaveY=(y%3===0)?-1:0,tileRow=(y&255)*256;
  for(let x=0;x<w;x++){
   const j=row+x,i=j*4;
   const x0=x>2?x-2:0,x1=x<w-3?x+2:w-1;
   const t=((lum[row0+x0]-lum[row1+x1])>>2)+tile[tileRow+(x&255)]+weaveY+((x%3===0)?-1:0);
   const avg=lum[j];
   d[i]=avg+((d[i]-avg)*9>>3)+t+3;
   d[i+1]=avg+((d[i+1]-avg)*9>>3)+t;
   d[i+2]=avg+((d[i+2]-avg)*9>>3)+t-3;}}
 g.putImageData(img,0,0);
 const main=c.getContext('2d');main.save();main.setTransform(1,0,0,1,0,0);main.globalAlpha=0.62;
 main.imageSmoothingEnabled=true;main.drawImage(tmp,0,0,c.width,c.height);main.restore();}
function panelImg(p,side,idx=sceneIdx,sc=scene){
 let imgs=panelCache.get(idx);
 if(!imgs){imgs=[null,null];panelCache.set(idx,imgs);
  for(const k of panelCache.keys())if(k!==idx&&k!==sceneIdx)panelCache.delete(k);}
 if(!imgs[side]){
  // painted at 1.5x: at 2x every dab and gradient rasterised four
  // times the pixels and a scene change hitched ~430ms headless;
  // 1.5x keeps the loupe crisp and the hitch near half
  const c=document.createElement('canvas');c.width=p.w*1.5;c.height=p.h*1.5;
  const main=ctx,keepScene=scene;ctx=c.getContext('2d');scene=sc;
  ctx.scale(1.5,1.5);ctx.translate(-p.x,-p.y);
  rr(p.x,p.y,p.w,p.h,10);ctx.clip();paintPanel(p,side);
  ctx=main;scene=keepScene;
  if(paintDetail>=0.5)rasterFinish(c);
  imgs[side]=c;}
 return imgs[side];
}
let prefetchFor=-1;
function maybePrefetch(){
 const next=sceneIdx+1;
 if(SHOT||next>=TOTAL_SCENES||prefetchFor===next)return;
 if(!won&&scene.diffs.length-foundCount()>3)return;
 prefetchFor=next;
 const sc=makeScene(Math.floor(next/PER_CHAPTER),next%PER_CHAPTER);
 setTimeout(()=>{panelImg(PANELS[0],0,next,sc);
  setTimeout(()=>panelImg(PANELS[1],1,next,sc),30);},60);}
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
  // fading mode: a proven marker whispers away after four seconds
  if(rules().fadeMarkers&&d.foundAt)
   ctx.globalAlpha=Math.max(0.22,1-Math.max(0,(performance.now()-d.foundAt)/1000-4)*0.35);
  const o=scene.objs[d.oi],dp=diffPos(d,side);
  const mx=clampX(p,dp.x,o),my=p.y+dp.y*p.h;
  // ring fits the prop and badges sit outside it: a fixed 40px ring
  // with badges on the diagonal covered the sign text it was proving
  // a fresh find pops: the ring lands oversized and settles in ~0.4s
  const pop=d.foundAt&&!reducedMotion?1+0.4*Math.exp(-(performance.now()-d.foundAt)/160):1;
  const mr=Math.max(19,Math.min(30,40*Math.max(o.s*0.92,o.type==='sign'?0.74:0)))*pop; // 30 finds must not bury the picture
  if(o.type==='sign'){ // a ring across a sign board covers the very
   // text it proves: outline the board instead, badges at its corners
   const ss=Math.max(o.s*0.92,0.74),word=(side===1&&d.kind==='sign')?d.to:o.sign,
   bw2=(word.length>=8?122:104)*ss,bh2=44*ss,by2=my-43*ss;
   ctx.strokeStyle='rgba(255,209,102,0.35)';ctx.lineWidth=9;rr(mx-bw2/2,by2,bw2,bh2,8);ctx.stroke();
   ctx.strokeStyle='#ffd166';ctx.lineWidth=4;rr(mx-bw2/2,by2,bw2,bh2,8);ctx.stroke();
   circ(Math.min(p.x+p.w-12,mx+bw2/2+4),by2-2,11,'#2e9a5b');
   txt('✓',Math.min(p.x+p.w-12,mx+bw2/2+4),by2-1,13,'#fff');
   circ(Math.max(p.x+12,mx-bw2/2-4),by2-2,10,'#0a2e3a');
   txt(String(i+1),Math.max(p.x+12,mx-bw2/2-4),by2-1,11,'#ffd166');ctx.globalAlpha=1;return;}
  ctx.strokeStyle='rgba(255,209,102,0.35)';ctx.lineWidth=10;ctx.beginPath();ctx.arc(mx,my,mr,0,7);ctx.stroke();
  ctx.strokeStyle='#ffd166';ctx.lineWidth=4.5;ctx.beginPath();ctx.arc(mx,my,mr,0,7);ctx.stroke();
  const bx2=Math.min(p.x+p.w-13,mx+mr+8),bx1=Math.max(p.x+12,mx-mr-8);
  circ(bx2,my-mr*0.66,11,'#2e9a5b');txt('✓',bx2,my-mr*0.66+1,13,'#fff');
  circ(bx1,my-mr*0.66,10,'#0a2e3a');txt(String(i+1),bx1,my-mr*0.66+1,11,'#ffd166');
  ctx.globalAlpha=1;});
 // after the tide takes a scene, the unproven changes are ringed in
 // red behind the card: the player learns what was missed, honestly
 if(mode!=='zen'&&timeLeft<=0&&!won&&!SHOT)scene.diffs.forEach(d=>{if(d.found)return;
  const o=scene.objs[d.oi],dp=diffPos(d,side);
  const mx=clampX(p,dp.x,o),my=p.y+dp.y*p.h;
  ctx.strokeStyle='#ff5d5d';ctx.lineWidth=3.4;ctx.setLineDash([7,6]);
  ctx.beginPath();ctx.arc(mx,my,34,0,7);ctx.stroke();ctx.setLineDash([]);});
 if(hintMark&&side===1){
  const mx=Math.max(p.x+62,Math.min(p.x+p.w-62,p.x+hintMark.x*p.w));
  const my=Math.max(p.y+62,Math.min(p.y+p.h-62,p.y+hintMark.y*p.h));
  ctx.strokeStyle='#ff5d5d';ctx.lineWidth=4;ctx.setLineDash([10,8]);
  ctx.beginPath();ctx.arc(mx,my,50,0,7);ctx.stroke();ctx.setLineDash([]);
  const lx=Math.max(p.x+70,Math.min(p.x+p.w-70,mx));
  const ly=my<p.y+120?my+72:my-88;
  rr(lx-62,ly,124,26,13);ctx.fillStyle='rgba(90,16,16,0.92)';ctx.fill();
  txt(hintCost()?'🧭 HINT −10s':'🧭 HINT',lx,ly+14,14,'#ffd9d9');}
 ctx.restore();
}
// Madame Brine herself, painted: wave-crest hat, teal coat, lantern.
// She watches from the tide bar and the case card, and her mood turns
// with the hunt — smug while changes hide, furious when proven.
function drawWarden(x,y,s,mood=0){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 ctx.beginPath();ctx.arc(0,0,26,0,7);ctx.clip();
 const bg=ctx.createRadialGradient(-8,-12,4,0,0,30);
 bg.addColorStop(0,'#2e7f86');bg.addColorStop(1,'#0a3542');
 ctx.fillStyle=bg;ctx.fillRect(-26,-26,52,52);
 // coat and scarf
 ctx.fillStyle='#14505e';ctx.beginPath();ctx.moveTo(-20,26);ctx.quadraticCurveTo(-14,4,0,2);
 ctx.quadraticCurveTo(14,4,20,26);ctx.closePath();ctx.fill();
 ctx.fillStyle='#e4572e';ctx.beginPath();ctx.moveTo(-9,4);ctx.lineTo(9,4);ctx.lineTo(4,16);
 ctx.lineTo(-5,15);ctx.closePath();ctx.fill();
 // face and hair
 circ(0,-6,12.5,'#f2c9a0');
 ctx.fillStyle='#274b5c';ctx.beginPath();ctx.arc(-11,-2,6.5,0,7);ctx.fill();
 ctx.beginPath();ctx.arc(11,-2,6.5,0,7);ctx.fill();
 ctx.beginPath();ctx.arc(0,-13,12,Math.PI,0);ctx.fill();
 // wave-crest hat with a gold bell
 ctx.fillStyle='#0e6b7a';ctx.beginPath();ctx.moveTo(-17,-15);
 ctx.quadraticCurveTo(-8,-30,2,-24);ctx.quadraticCurveTo(10,-32,17,-18);
 ctx.quadraticCurveTo(8,-13,0,-15);ctx.quadraticCurveTo(-9,-12,-17,-15);ctx.closePath();ctx.fill();
 circ(15,-19,3.4,'#ffd166');circ(-14,-17,2.6,'#ffd166');
 // eyes, brows, mouth by mood: 0 smug, 1 angry, 2 beaten
 circ(-4.6,-7,1.7,'#1d2a24');circ(4.6,-7,1.7,'#1d2a24');
 ctx.strokeStyle='#1d2a24';ctx.lineWidth=1.7;ctx.beginPath();
 if(mood===1){ctx.moveTo(-7.5,-12);ctx.lineTo(-2,-10);ctx.moveTo(7.5,-12);ctx.lineTo(2,-10);}
 else{ctx.moveTo(-7.5,-10.5);ctx.quadraticCurveTo(-4.6,-12,-2,-10.5);
  ctx.moveTo(7.5,-10.5);ctx.quadraticCurveTo(4.6,-12,2,-10.5);}
 ctx.stroke();
 ctx.lineWidth=2;ctx.beginPath();
 if(mood===2)ctx.arc(0,3.4,4.4,Math.PI*1.15,Math.PI*1.85);
 else if(mood===1){ctx.moveTo(-4,1.6);ctx.lineTo(4,1.6);}
 else ctx.arc(0,-1.4,4.6,Math.PI*0.18,Math.PI*0.82);
 ctx.stroke();
 circ(-8.6,-2.4,2.6,'rgba(232,106,146,0.55)');circ(8.6,-2.4,2.6,'rgba(232,106,146,0.55)');
 // her lantern, low right
 line(15,8,15,13,'#3a2a1c',2);rr(10,13,10,12,3);ctx.fillStyle='#ffd166';ctx.fill();
 ctx.strokeStyle='#3a2a1c';ctx.lineWidth=1.6;ctx.stroke();
 ctx.restore();
 ctx.strokeStyle='#ffd166';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(x,y,26*s,0,7);ctx.stroke();}
function fmtTime(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function draw(){
 ctx.setTransform(DPR,0,0,DPR,0,0);
 const shx=shake>0?(Math.random()-0.5)*10*shake:0;
 ctx.translate(shx,0);
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a3542');g.addColorStop(1,'#06222b');
 ctx.fillStyle=g;ctx.fillRect(-12,0,W+24,H);
 // header
 txt('THE TIDE DID IT',26,30,30,'#ffe9a8','left',800);
 txt('one wave later · Madame Brine did it',86,58,15,'#9fd4d8','left',600,'Georgia,serif');
 txt(`Chapter ${scene.chapter+1} · ${scene.ch.name}`,640,28,21,'#ffffff');
 txt(`${scene.name} · Scene ${sceneIdx+1} of 1,024 · ${scene.diffs.length} diffs · ${mode==='zen'?'zen, no clock':fmtTime(sceneTime)+' clock'} · ${rules().label}`,640,54,15,'#9fd4d8');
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
 const gambitTxt=activeGambit?` · 🎲 GAMBIT ${activeGambit.name} ×${activeGambit.mult} (stake ${activeGambit.stake}s paid)`:' · 🎲 B: wager a gambit';
 txt(mode==='zen'?`🌊 ZEN — no tide clock, no costs · Madame Brine waits · ${left} changes still hide here${gambitTxt}`
  :rules().strikes?`🌊 ${rules().label} ${fmtTime(timeLeft)} · ${rules().strikes-wrong} strikes left · compass hint −${hintCost()}s${gambitTxt}`
  :rules().endless?`🌊 ENDLESS TIDE ${fmtTime(timeLeft)} · chain ${chainScenes} cases · ${chainScore.toLocaleString()} pts · wrong −${wrongCost()}s${gambitTxt}`
  :`🌊 TIDE CLOCK ${fmtTime(timeLeft)} · ${rules().label} · wrong −${wrongCost()}s · hint −${hintCost()}s · Madame Brine steals 5s in ${Math.ceil(wardenTimer)}s${wrong?` · ${wrong} wrong`:''}${gambitTxt}`,668,90,15,'#ffffff');
 PANELS.forEach((p,i)=>drawPanel(p,i));
 drawWarden(47,89,0.52,won?2:wrong>=2?1:0);
 if(rules().fog&&!SHOT){ // lantern: darkness with one lit circle at the
  // same relative spot in both pictures, so comparing stays fair
  const hp=panelAt(mouse.x,mouse.y);
  const fx=aimVisible?aim.x:hp?hp.fx:0.5,fy=aimVisible?aim.y:hp?hp.fy:0.5;
  PANELS.forEach(pn=>{ctx.save();rr(pn.x,pn.y,pn.w,pn.h,10);ctx.clip();
   ctx.beginPath();ctx.rect(pn.x,pn.y,pn.w,pn.h);
   ctx.arc(pn.x+fx*pn.w,pn.y+fy*pn.h,118,0,7);
   ctx.fillStyle='rgba(3,14,24,0.82)';ctx.fill('evenodd');
   const lg3=ctx.createRadialGradient(pn.x+fx*pn.w,pn.y+fy*pn.h,60,pn.x+fx*pn.w,pn.y+fy*pn.h,118);
   lg3.addColorStop(0,'rgba(255,220,150,0)');lg3.addColorStop(1,'rgba(255,220,150,0.20)');
   ctx.fillStyle=lg3;ctx.beginPath();ctx.arc(pn.x+fx*pn.w,pn.y+fy*pn.h,118,0,7);ctx.fill();
   ctx.restore();});}
 if(rules().memory&&!SHOT&&!won){ // memory: the second picture fades
  // in and out on a slow tide; proving happens from memory
  const ph=(performance.now()/1000)%8;
  const veil=ph<3.4?0:ph<4.1?(ph-3.4)/0.7:ph<7.3?1:1-(ph-7.3)/0.7;
  if(veil>0.02){const pn=PANELS[1];ctx.save();rr(pn.x,pn.y,pn.w,pn.h,10);ctx.clip();
   ctx.fillStyle=`rgba(6,34,43,${0.94*veil})`;ctx.fillRect(pn.x,pn.y,pn.w,pn.h);
   if(veil>0.6)txt('🌊 MEMORY — the second picture is under water',pn.x+pn.w/2,pn.y+pn.h/2,19,'#ffe9a8');
   ctx.restore();}}
 if(rules().veil&&!SHOT&&!won){ // veil: both pictures sink in turns
  const ph=(performance.now()/1000)%9;
  const veil=ph<5.4?0:ph<6.1?(ph-5.4)/0.7:ph<8.3?1:1-(ph-8.3)/0.7;
  if(veil>0.02)PANELS.forEach(pn=>{ctx.save();rr(pn.x,pn.y,pn.w,pn.h,10);ctx.clip();
   ctx.fillStyle=`rgba(6,34,43,${0.94*veil})`;ctx.fillRect(pn.x,pn.y,pn.w,pn.h);
   if(veil>0.6)txt('🌊 THE VEIL — study, then remember',pn.x+pn.w/2,pn.y+pn.h/2,19,'#ffe9a8');
   ctx.restore();});}
 // splashes
 splashes.forEach(s=>{ctx.strokeStyle=`rgba(${s.c||'160,220,255'},${s.a})`;ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.stroke();});
 // keyboard aim
 if(!SHOT&&aimVisible){const p=PANELS[aim.panel],ax=p.x+aim.x*p.w,ay=p.y+aim.y*p.h;
  ctx.strokeStyle='rgba(255,255,255,0.9)';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(ax,ay,17,0,7);ctx.stroke();
  line(ax-24,ay,ax-9,ay,'#fff',2);line(ax+9,ay,ax+24,ay,'#fff',2);
  line(ax,ay-24,ax,ay-9,'#fff',2);line(ax,ay+9,ax,ay+24,'#fff',2);}
 // evidence log + controls: every proven change named, wrapped by
 // measured width into as many rows as thirty finds need
 const found=scene.diffs.filter(d=>d.found);
 txt('EVIDENCE',26,582,14,'#ffd166','left',800);
 if(found.length){
  let fs=found.length>14?10.5:found.length>7?12.5:14;
  const chipW=d=>{ctx.font=`600 ${fs}px Georgia,serif`;
   return ctx.measureText('✓ '+d.label).width+15;};
  const wrap=()=>{const rows=[[]];let w=112;
   for(const d of found){const cw=chipW(d);
    if(w+cw>1254&&rows[rows.length-1].length){rows.push([]);w=112;}
    rows[rows.length-1].push(d);w+=cw+5;}
   return rows;};
  let rows=wrap();
  while(rows.length>4&&fs>9.5){fs-=0.5;rows=wrap();}
  const bh=rows.length>2?14:rows.length>1?20:26;
  const y0=rows.length>2?554:rows.length>1?562:568;
  rows.forEach((row,ri)=>{let bx=112;const by=y0+ri*(bh+2);
   row.forEach(d=>{const wdt=chipW(d);
    rr(bx,by,wdt,bh,bh/2);ctx.fillStyle='rgba(46,154,92,0.25)';ctx.fill();
    ctx.strokeStyle='rgba(127,224,168,0.6)';ctx.lineWidth=1.4;ctx.stroke();
    txt('✓ '+d.label,bx+wdt/2,by+bh/2+1,fs,'#c9f2d8');bx+=wdt+5;});});}
 else txt('click either picture where the tide changed something',112,582,15,'#9fd4d8','left',600);
 // chapter strip: all thirty-two chapters in two rows of sixteen,
 // each opening at its first unproven scene; the bar under the name
 // is real progress through that chapter's 32 scenes
 CHAPTERS.forEach((ch,i)=>{
  const bx=26+(i%16)*49,bw=45,by=618+Math.floor(i/16)*27,active=i===scene.chapter;
  rr(bx,by,bw,24,7);ctx.fillStyle=active?'#ffd166':'rgba(255,255,255,0.09)';ctx.fill();
  if(active){ctx.strokeStyle='#fff3d6';ctx.lineWidth=2;ctx.stroke();}
  const done=Array.from({length:PER_CHAPTER},(_,v)=>v).filter(v=>cleared.has(i*PER_CHAPTER+v)).length;
  const label=`${i+1} ${ch.short}`;ctx.font='700 8.4px Georgia,serif';
  const lfs=Math.min(8.4,8.4*41/Math.max(41,ctx.measureText(label).width));
  txt(label,bx+bw/2,by+10,lfs,active?'#06222b':'#e8f4f4','center',700);
  rr(bx+4,by+18,bw-8,3,1.5);ctx.fillStyle=active?'rgba(6,34,43,0.25)':'rgba(255,255,255,0.15)';ctx.fill();
  if(done){rr(bx+4,by+18,(bw-8)*done/PER_CHAPTER,3,1.5);
   ctx.fillStyle=active?'#2e7a4f':'#7fe0a8';ctx.fill();}});
 // buttons right
 const btns=[['MODE '+rules().label,816,618,150],['🗺 ATLAS',972,618,138],
  ['🎲 GAMBIT',1116,618,138],['🧭 HINT ×'+hints,816,646,110],['🔍 LOUPE',932,646,110],
  ['? HELP',1048,646,64],['❚❚ PAUSE',1118,646,64],[muted?'🔇 SOUND':'🔊 SOUND',1188,646,66]];
 btns.forEach(([label,bx,by,bw])=>{rr(bx,by,bw,by===618?24:23,8);ctx.fillStyle='rgba(255,255,255,0.12)';ctx.fill();
  ctx.strokeStyle='rgba(255,209,102,0.7)';ctx.lineWidth=1.6;ctx.stroke();txt(label,bx+bw/2,by+12.5,11.5,'#ffe9a8');});
 txt(`1,024 scenes · 32 chapters · 23,552 fair differences (16–30 a scene) · 16 modes [G] · 24 gambits [B] · A atlas · ? help · P pause · M sound ${muted?'off':'on'}`,640,692,14,'#7fb5ba');
 if(toastT>0&&toast){ctx.font='700 16px Georgia,serif';
  const tw=Math.min(760,ctx.measureText(toast).width+44);
  rr(640-tw/2,532,tw,32,16);ctx.fillStyle='rgba(6,34,43,0.92)';ctx.fill();
  ctx.strokeStyle='#ffd166';ctx.lineWidth=1.6;ctx.stroke();txt(toast,640,549,16,'#ffe9a8');}
 if(gambitOpen)drawGambits();
 if(atlasOpen)drawAtlas();
 if(loupe&&!atlasOpen&&!rules().noTools)drawLoupe();
 if(helpOpen)drawHelp();
 if(paused)overlay('PAUSED','The tide waits for no one — except now.','Press P or tap to resume');
 if(won&&!atlasOpen&&!helpOpen)drawWin();
 if(playing&&mode!=='zen'&&timeLeft<=0&&!won&&!atlasOpen&&!helpOpen)
  overlay('MADAME BRINE WINS',`${foundCount()} of ${scene.diffs.length} proven — the missed changes are ringed in red`,'Press R, Enter, or tap to retry this scene',0.55);
}
function gambitCard(i){return{x:56+(i%4)*298,y:128+Math.floor(i/4)*84,w:286,h:74};}
function drawGambits(){
 ctx.fillStyle='#04202a';ctx.fillRect(0,0,W,H);
 txt('🎲 WAGER GAMBITS — STAKE THE TIDE CLOCK',26,36,27,'#ffe9a8','left',800);
 drawWarden(1216,44,1.15,0);
 txt('Madame Brine: “Stake seconds now. Hold the condition when the case is proven and I multiply your score. Fail, and the seconds are mine.”',26,66,15,'#cfe8ea','left',600);
 txt(activeGambit?`Active: ${activeGambit.name} ×${activeGambit.mult} — ${activeGambit.desc}. One gambit a scene. B or Esc to return.`
  :`Clock ${fmtTime(timeLeft)} · click a gambit to stake its seconds at once · B or Esc to return`,26,94,15,'#ffd166','left',700);
 GAMBITS.forEach((g,i)=>{const c=gambitCard(i),active=activeGambit===g;
  const afford=mode!=='zen'&&foundCount()===0&&timeLeft>g.stake+10;
  rr(c.x,c.y,c.w,c.h,12);
  ctx.fillStyle=active?'rgba(46,154,92,0.5)':afford?'rgba(255,255,255,0.09)':'rgba(255,255,255,0.04)';ctx.fill();
  ctx.strokeStyle=active?'#7fe0a8':'rgba(255,209,102,0.6)';ctx.lineWidth=active?2.6:1.5;ctx.stroke();
  txt(`${i+1}. ${g.name}`,c.x+14,c.y+19,15.5,afford?'#ffe9a8':'#7fb5ba','left',800);
  txt(g.desc,c.x+14,c.y+43,13.5,'#cfe8ea','left',600);
  txt(`stake ${g.stake}s → score ×${g.mult}`,c.x+c.w-14,c.y+62,14,'#7fe0a8','right',800);});
 txt('Stake before the first find — the stake leaves the tide clock at once, and the multiplier pays only on a proven case.',640,668,14,'#9fd4d8');}
function takeGambit(i){
 const g=GAMBITS[i];if(!g||activeGambit||won)return;
 // a wager is only a wager before the hunt proves anything: staking
 // after fifteen finds, or in zen where seconds are free, was a gift
 if(mode==='zen'){toast='🎲 Zen has no tide-clock to stake — gambits need a clock';toastT=2.6;return;}
 if(foundCount()>0){toast='🎲 Gambits are staked before the first find — next scene, wager early';toastT=2.6;return;}
 if(timeLeft<=g.stake+10){toast='Not enough tide-clock to stake that gambit';toastT=2.4;return;}
 timeLeft-=g.stake;
 activeGambit=g;gambitOpen=false;sfx.hint();
 toast=`🎲 Gambit taken: ${g.name} — stake ${g.stake}s, score ×${g.mult} if you ${g.desc}`;toastT=3.4;
 setStatus(`Gambit ${g.name} taken. Stake ${g.stake} seconds paid, score times ${g.mult} if you ${g.desc}.`);}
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
function overlay(title,sub,foot,alpha=0.96){
 // near-opaque: at 0.72 the pictures stayed readable through PAUSED,
 // so the clock could be stopped while still hunting differences
 ctx.fillStyle=`rgba(4,24,32,${alpha})`;ctx.fillRect(0,0,W,H);
 rr(340,250,600,210,20);ctx.fillStyle='#0a3542';ctx.fill();ctx.strokeStyle='#ffd166';ctx.lineWidth=3;ctx.stroke();
 txt(title,640,315,40,'#ffe9a8','center',800);txt(sub,640,362,18,'#cfe8ea');txt(foot,640,410,16,'#9fd4d8');
}
function drawWin(){
 // the case card: stars, score broken down honestly, the evidence
 // named, chapter progress and where the tide goes next
 ctx.fillStyle='rgba(4,24,32,0.88)';ctx.fillRect(0,0,W,H);
 const bx=250,by=82,bw=780,bh=556;
 rr(bx,by,bw,bh,22);const wg2=ctx.createLinearGradient(0,by,0,by+bh);
 wg2.addColorStop(0,'#0e4256');wg2.addColorStop(1,'#072a38');ctx.fillStyle=wg2;ctx.fill();
 ctx.strokeStyle='#ffd166';ctx.lineWidth=3;ctx.stroke();
 const wr=rng(sceneIdx*7+11);
 for(let i=0;i<46;i++){circ(bx+24+wr()*(bw-48),by+20+wr()*(bh-40),1.6+wr()*2.6,
  wr()<0.6?'rgba(255,209,102,0.5)':'rgba(159,212,216,0.45)');}
 txt('CASE PROVEN 🌊',640,by+52,42,'#ffe9a8','center',800);
 drawWarden(bx+bw-72,by+62,1.35,2);
 txt('Madame Brine concedes… this time.',bx+bw-72,by+108,12,'#9fd4d8');
 const stars=wrong===0&&hintsUsed===0?3:wrong<=2&&hintsUsed<=1?2:1;
 txt('★'.repeat(stars)+'☆'.repeat(3-stars),640,by+98,34,'#ffd166');
 txt(`${scene.ch.name} — ${scene.name} · scene ${sceneIdx+1} of 1,024 · ${rules().label}`,640,by+132,17,'#cfe8ea');
 const rows=[[`All ${scene.diffs.length} changes proven`,(score-timeBonus-gambitBonus).toLocaleString()],
  [mode==='zen'?'No tide clock in zen':'Time bonus · '+fmtTime(timeLeft)+' to spare',mode==='zen'?'—':'+'+timeBonus.toLocaleString()],
  [activeGambit?`🎲 Gambit ${activeGambit.name} ×${activeGambit.mult} — ${gambitWon?'condition held':'condition lost, stake kept by Brine'}`:`Wrong clicks ${wrong} · compass hints used ${hintsUsed}`,
   activeGambit?(gambitWon?'+'+gambitBonus.toLocaleString():'+0'):(stars===3?'flawless':'')],
  ['Scene score',score.toLocaleString()]];
 rows.forEach(([a,b],i)=>{const ry=by+172+i*34;
  txt(a,bx+90,ry,17,'#e8f4f4','left',600);txt(b,bx+bw-90,ry,17,i===3?'#ffd166':'#cfe8ea','right',800);
  if(i<3)line(bx+90,ry+17,bx+bw-90,ry+17,'rgba(159,212,216,0.25)',1.4);});
 const doneCh=Array.from({length:PER_CHAPTER},(_,v)=>v).filter(v=>cleared.has(scene.chapter*PER_CHAPTER+v)).length;
 txt(`Chapter progress ${doneCh}/32 proven · atlas ${cleared.size}/1,024 scenes proven · wrong ${wrong} · hints ${hintsUsed}`,640,by+318,16,'#9fd4d8');
 const clicks=scene.diffs.length+wrong;
 txt(`Accuracy ${Math.round(scene.diffs.length/clicks*100)}% · hunted ${fmtTime(sceneElapsed)} · best streak ×${maxStreak} · scene best ${(bestScores[sceneIdx]||score).toLocaleString()}${newBest?' — new best!':''}`,640,by+344,15,'#7fe0a8');
 // evidence named in full, wrapped by measured width: thirty labels
 // in the last chapters need six lines, not the old three
 const labels=scene.diffs.map(d=>'✓ '+d.label);
 ctx.font='600 13.5px Georgia,serif';
 let lineTxt='',ly=by+374;
 labels.forEach(l=>{if(lineTxt&&ctx.measureText(lineTxt+'   '+l).width>bw-110){
   txt(lineTxt,640,ly,13.5,'#c9f2d8');ly+=21;lineTxt=l;}
  else lineTxt=lineTxt?lineTxt+'   '+l:l;});
 if(lineTxt)txt(lineTxt,640,ly,13.5,'#c9f2d8');
 const next=sceneIdx<TOTAL_SCENES-1?makeScene(Math.floor((sceneIdx+1)/PER_CHAPTER),(sceneIdx+1)%PER_CHAPTER):null;
 txt(next?`Next: ${next.ch.name} — ${next.name} · press Enter or tap`:cleared.size>=TOTAL_SCENES?'Every scene proven — press Enter to play again, A for the atlas':'Last scene — press Enter to return to scene 1, A for the atlas',
  640,by+bh-34,17,'#ffe9a8');
}
function drawHelp(){
 ctx.fillStyle='#04202a';ctx.fillRect(0,0,W,H);
 txt('HOW THE TIDE WORKS',26,38,28,'#ffe9a8','left',800);
 txt('1,024 scenes · 32 chapters · 23,552 fair differences, 16 to 30 a scene · click either picture where Madame Brine changed something.',26,66,14.5,'#cfe8ea','left',600);
 txt('SIXTEEN MODES — G cycles, the MODE button too',26,102,17,'#ffd166','left',800);
 MODES.forEach((m,i)=>{const r2=MODE_RULES[m],cx2=i<8?26:656,ry=132+(i%8)*34;
  txt(r2.label,cx2,ry,14.5,m===mode?'#ffd166':'#ffffff','left',800);
  txt(r2.desc,cx2+118,ry,12.8,'#cfe8ea','left',600);});
 txt('🎲 TWENTY-FOUR GAMBITS [B] · MADAME BRINE, THE TIDE WARDEN',26,416,17,'#ffd166','left',800);
 drawWarden(1216,52,1.1,0);
 const controls=['B opens the gambit board: stake tide-clock seconds now, hold the condition to the proven case, and the scene score is multiplied — fail and Brine keeps the stake.',
  'Madame Brine changed every scene and calls a wave every 50 seconds that steals 5 seconds of clock (never in Zen). Wrong clicks raise the water inside both pictures.',
  'Click / tap either picture to prove a change · arrows or W/S/D aim, Enter marks, Tab switches picture · H hint · L loupe 2.2x · A atlas · P pause · M sound',
  '1–9, 0, -, =, Z, X, C, V open chapters 1–16 · [ and ] step through all 32 chapters · R retry scene · ? this help, Esc closes',
  'Progress, best scene scores, mode and sound persist; the game resumes where you left off.'];
 controls.forEach((c,i)=>txt(c,26,446+i*30,13.8,'#cfe8ea','left',600));
 txt('FAIR BY DESIGN · SCORING · THE RAMP',26,594,17,'#ffd166','left',800);
 const fair=['Every one of the 23,552 differences is measured visible before it ships: a sign word changes in every scene, repaints cover most of a prop,',
  'moves land clear of their neighbours, and the nearest change wins your click. Clicking an already-proven change never costs you.',
  'Finds pay 100 plus 25 per streak step (mode multipliers on top); spare tide-clock pays 5 a second; a held gambit multiplies the finds.',
  'Chapters hide 16 differences on a 275s clock with 3 hints, rising to 30 on 235s with 1 hint — about 17 seconds a find down to 8.'];
 fair.forEach((c,i)=>txt(c,26,620+i*21,13.8,'#cfe8ea','left',600));
 txt('Press ? or Esc to return to the scene.',640,706,14,'#9fd4d8');
}
// ---------- tide atlas: all 1,024 scenes, proven or waiting ----------
// One screen proves the depth the footer only claims: a painted
// thumbnail of every one of the thirty-two chapters (including the
// ones no gameplay screenshot reaches) and a numbered cell for every
// one of the 1,024 scenes. Click a cell to play that scene; A or Esc
// returns. Thumbnails render at half size — they are shown at a
// quarter of that, and thirty-two full panels would stall the atlas.
let atlasThumbs=null,resetArm=false;
function atlasCell(ch,v){return{x:150+v*34,y:158+ch*15,w:31,h:13};}
function drawAtlas(){
 ctx.fillStyle='#06222b';ctx.fillRect(0,0,W,H);
 txt('THE TIDE ATLAS — 1,024 SCENES',26,30,28,'#ffe9a8','left',800);
 drawWarden(1216,38,1.05,0);
 const proven=cleared.size;
 txt(`${proven} of 1,024 scenes proven (${Math.round(proven/1024*100)}%) · 32 chapters · 23,552 fair differences · 16 modes · 24 gambits · click a scene to play it · A or Esc to return`,26,56,15,'#9fd4d8','left',600);
 if(!atlasThumbs)atlasThumbs=CHAPTERS.map(()=>null);
 let thumbsMade=0;
 const makeThumb=i=>{const keep=scene;scene=makeScene(i,(5+i*3)%32);
  const c=document.createElement('canvas');c.width=301;c.height=220;
  const main=ctx;ctx=c.getContext('2d');ctx.scale(0.5,0.5);
  paintDetail=0.16;paintPanel({x:0,y:0,w:602,h:440},0);paintDetail=1;
  ctx=main;scene=keep;atlasThumbs[i]=c;};
 // thirty-two painted chapter thumbnails in two rows of sixteen:
 // every chapter is visible proof, including the ones no gameplay
 // screenshot reaches; the number at the right is its differences
 // hidden per scene, rising 16 to 30 across the atlas
 CHAPTERS.forEach((ch,i)=>{const bx=26+(i%16)*77,by=66+Math.floor(i/16)*46;
  if(!atlasThumbs[i]&&(SHOT||thumbsMade<1)){thumbsMade++;makeThumb(i);}
  ctx.save();rr(bx,by,72,42,7);ctx.clip();
  if(atlasThumbs[i])ctx.drawImage(atlasThumbs[i],20,36,261,118,bx,by,72,42);
  else{const tg2=ctx.createLinearGradient(0,by,0,by+42);
   tg2.addColorStop(0,ch.sky[0]);tg2.addColorStop(1,ch.sky[2]);
   ctx.fillStyle=tg2;ctx.fillRect(bx,by,72,42);}
  ctx.fillStyle='rgba(6,34,43,0.88)';ctx.fillRect(bx,by+28,72,14);ctx.restore();
  rr(bx,by,72,42,7);ctx.strokeStyle=i===scene.chapter?'#ffd166':'rgba(255,209,102,0.45)';
  ctx.lineWidth=i===scene.chapter?3:1.4;ctx.stroke();
  txt(`${i+1} ${ch.short}`,bx+4,by+35,8.2,'#ffe9a8','left',700);
  txt(`${chapterDiffs(i)}`,bx+68,by+35,8.2,'#9fd4d8','right',700);});
 CHAPTERS.forEach((ch,i)=>{
  const ry=158+i*15;
  const done=Array.from({length:PER_CHAPTER},(_,v)=>v).filter(v=>cleared.has(i*PER_CHAPTER+v)).length;
  txt(`${i+1}. ${ch.short}`,26,ry+7,10,'#e8f4f4','left',700);
  txt(`${done}/32`,118,ry+7,9.5,'#7fe0a8','right',700);
  for(let v=0;v<PER_CHAPTER;v++){const c=atlasCell(i,v),idx=i*PER_CHAPTER+v;
   rr(c.x,c.y,c.w,c.h,4);
   ctx.fillStyle=cleared.has(idx)?'rgba(46,154,92,0.85)':idx===sceneIdx?'#ffd166':'rgba(255,255,255,0.10)';
   ctx.fill();
   txt(String(idx+1),c.x+c.w/2,c.y+c.h/2+0.5,8.6,
    idx===sceneIdx&&!cleared.has(idx)?'#06222b':'#e8f4f4','center',600);
   if(bestScores[idx])circ(c.x+c.w-3.5,c.y+3.5,2.2,'#ffd166');}});
 txt(resetArm?'Click RESET again to erase all proven scenes and best scores':'Green is proven, gold is where you stand, a gold dot marks a best score. Every cell is a real named scene Madame Brine tampered with.',
  560,652,13.5,resetArm?'#ff9e9e':'#7fb5ba');
 rr(1152,640,102,24,8);ctx.fillStyle='rgba(255,255,255,0.08)';ctx.fill();
 ctx.strokeStyle=resetArm?'#ff5d5d':'rgba(255,209,102,0.5)';ctx.lineWidth=1.4;ctx.stroke();
 txt(resetArm?'⚠ RESET?':'RESET',1203,653,11.5,resetArm?'#ff9e9e':'#9fd4d8');
 txt(`Mode: ${rules().label} — ${rules().desc} · B wagers one of 24 gambits`,640,674,13.5,'#9fd4d8');
 txt('G cycles sixteen modes: Story · Zen · Blitz · Lantern · Purist · Precision · 3 Strikes · Memory · Endless · Storm · Fragile · Duo · Fading · Veil · Golden · Tidefall',640,696,13,'#9fd4d8');
}
// ---------- interaction ----------
function trySpot(panel,fx,fy,px,py){
 if(paused||won||atlasOpen||gambitOpen||helpOpen||(mode!=='zen'&&timeLeft<=0))return;
 // only the clicked picture counts: the empty spot a prop moved from
 // (or where an extra copy is not) used to score as a find
 // nearest change wins the click: with 28 props a wide radius can
 // cover two centres, and crediting the farther one reads as a bug
 let d=null,bestD=rules().radius,already=null,alreadyD=rules().radius;
 scene.diffs.forEach(cand=>{const q=diffPos(cand,panel);
  const dd=Math.hypot(q.x-fx,(q.y-fy)*1.3);
  if(cand.found){if(dd<alreadyD){alreadyD=dd;already=cand;}}
  else if(dd<bestD){bestD=dd;d=cand;}});
 if(already&&(!d||alreadyD<bestD)){toast=`✓ Already proven: ${already.label}`;toastT=1.6;return;}
 if(d&&rules().alternate&&nextPanel!==null&&panel!==nextPanel){
  toast=`🌊 Duo: prove the next change on the ${nextPanel===0?'left':'right'} picture`;toastT=2.2;
  setStatus(toast);return;}
 if(d){d.found=true;d.foundAt=performance.now();streak++;maxStreak=Math.max(maxStreak,streak);
  if(firstFindAt===null)firstFindAt=sceneElapsed;
  if(rules().alternate)nextPanel=1-panel;
  let gain=(100+25*(streak-1))*rules().gain;
  if(rules().goldenFirst&&foundCount()===1)gain*=5;
  score+=gain;
  if(!reducedMotion)splashes.push({x:px,y:py,r:8,a:0.95,c:'255,209,102'});
  const hp=diffPos(d,1);
  if(hintMark&&Math.hypot(hintMark.x-hp.x,hintMark.y-hp.y)<0.2)hintMark=null;
  toast=`✓ ${d.label} +${gain}`;toastT=2.4;sfx.found(streak);
  setStatus(`${toast}. ${scene.diffs.length-foundCount()} still hidden.`);
  if(foundCount()===scene.diffs.length){won=true;timeBonus=mode==='zen'?0:Math.ceil(timeLeft)*5;score+=timeBonus;
   if(activeGambit){gambitWon=gambitHolds(activeGambit,{wrong,hintsUsed,timeLeft,sceneTime,maxStreak,firstFindAt,loupeUsed});
    gambitBonus=gambitWon?Math.round((score-timeBonus)*(activeGambit.mult-1)):0;
    score+=gambitBonus;}
   cleared.add(sceneIdx);
   store.set('tide-cleared-v6',JSON.stringify([...cleared]));
   newBest=!bestScores[sceneIdx]||score>bestScores[sceneIdx];
   if(newBest){bestScores[sceneIdx]=score;
    store.set('tide-best-v6',JSON.stringify(bestScores));}
   if(rules().endless){chainScore+=score;chainScenes++;carryClock=Math.min(240,Math.ceil(timeLeft)+45);}
   sfx.win();if(activeGambit)setTimeout(()=>gambitWon?sfx.gambitWin():sfx.gambitLose(),620);
   setStatus(`Case proven. All ${scene.diffs.length} changes found, score ${score}. Press Enter for the next scene.`);}
  maybePrefetch();
 }else{wrong++;streak=0;timeLeft=Math.max(0,timeLeft-wrongCost());
  if(rules().loseHint&&hints>0)hints--;
  if(!reducedMotion)shake=1;sfx.wrong();
  if(!reducedMotion)splashes.push({x:px,y:py,r:6,a:0.9});
  if(rules().strikes&&wrong>=rules().strikes){timeLeft=0;
   toast='🌊 Three strikes — the tide takes this scene';toastT=3;
   setStatus('Three strikes. The tide took the scene. Press R to retry.');return;}
  toast=mode==='zen'?'🌊 Not there — zen, no cost':rules().strikes?`🌊 Strike ${wrong} of ${rules().strikes}`:rules().loseHint?`🌊 Wrong — −${wrongCost()}s and a hint shatters (${hints} left)`:`🌊 Madame Brine smiles — wrong, −${wrongCost()} seconds`;toastT=2;
  setStatus(mode==='zen'?'Wrong. No cost in zen mode.':`Wrong. Minus ${wrongCost()} seconds, ${fmtTime(timeLeft)} left.`);}
}
function panelAt(x,y){for(let i=0;i<2;i++){const p=PANELS[i];
 if(x>=p.x&&x<=p.x+p.w&&y>=p.y&&y<=p.y+p.h)return{panel:i,fx:(x-p.x)/p.w,fy:(y-p.y)/p.h};}return null;}
function toGame(e){const r=cv.getBoundingClientRect();
 return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};}
cv.addEventListener('pointermove',e=>{mouse=toGame(e);aimVisible=false;});
cv.addEventListener('pointerdown',e=>{const m=toGame(e);mouse=m;aimVisible=false;cv.focus();startWaves();
 if(helpOpen){helpOpen=false;return;}
 if(gambitOpen){for(let i=0;i<GAMBITS.length;i++){const c=gambitCard(i);
   if(m.x>=c.x&&m.x<=c.x+c.w&&m.y>=c.y&&m.y<=c.y+c.h){takeGambit(i);return;}}
  gambitOpen=false;return;}
 if(atlasOpen){if(m.x>=1152&&m.x<=1254&&m.y>=640&&m.y<=664){
   if(resetArm){cleared.clear();bestScores={};resetArm=false;
    store.set('tide-cleared-v6','[]');store.set('tide-best-v6','{}');
    toast='Progress erased — Madame Brine hides everything again';toastT=3;}
   else resetArm=true;
   return;}
  for(let i=0;i<32;i++)for(let v=0;v<PER_CHAPTER;v++){const c=atlasCell(i,v);
   if(m.x>=c.x&&m.x<=c.x+c.w&&m.y>=c.y&&m.y<=c.y+c.h){atlasOpen=false;loadScene(i*PER_CHAPTER+v);return;}}
  atlasOpen=false;return;}
 // chapter strip + buttons: a chapter opens at its first unproven scene
 if(m.y>=618&&m.y<=669){for(let i=0;i<32;i++){const bx=26+(i%16)*49,by=618+Math.floor(i/16)*27;
   if(m.x>=bx&&m.x<=bx+45&&m.y>=by&&m.y<=by+24){
   const first=Array.from({length:PER_CHAPTER},(_,v)=>i*PER_CHAPTER+v).find(v=>!cleared.has(v));
   loadScene(first===undefined?i*PER_CHAPTER:first);return;}}
  if(m.y<=642){if(m.x>=816&&m.x<=966){cycleMode();return;}
   if(m.x>=972&&m.x<=1110){atlasOpen=true;sfx.ui();return;}
   if(m.x>=1116&&m.x<=1254){gambitOpen=true;sfx.ui();return;}}
  else{if(m.x>=816&&m.x<=926){useHint();return;}
   if(m.x>=932&&m.x<=1042){toggleLoupe();return;}
   if(m.x>=1048&&m.x<=1112){helpOpen=true;sfx.ui();return;}
   if(m.x>=1118&&m.x<=1182){if(!won&&timeLeft>0)paused=!paused;return;}
   if(m.x>=1188&&m.x<=1254){toggleMute();return;}}}
 if(won){loadScene(sceneIdx+1);return;}
 if(paused){paused=false;setStatus('Resumed.');return;}
 if(mode!=='zen'&&timeLeft<=0){loadScene(sceneIdx);return;}
 const hit=panelAt(m.x,m.y);if(hit){aim={x:hit.fx,y:hit.fy,panel:hit.panel};trySpot(hit.panel,hit.fx,hit.fy,m.x,m.y);}});
function toggleMute(){muted=!muted;store.set('tide-muted',muted?'1':'0');
 audio.setMuted(muted);if(!muted){startWaves();sfx.ui();}
 toast=muted?'Sound off':'Sound on';toastT=1.4;}
function cycleMode(dir=1){mode=MODES[(MODES.indexOf(mode)+dir+MODES.length)%MODES.length];
 store.set('tide-mode',mode);
 if(!rules().endless){chainScore=0;chainScenes=0;carryClock=0;}
 loadScene(sceneIdx);sfx.ui();
 toast=`🌊 ${rules().label} — ${rules().desc}`;toastT=3.2;
 setStatus(`Mode ${rules().label}. ${rules().desc}`);}
function toggleLoupe(){if(rules().noTools){toast='🔍 Purist mode: no loupe, no hint — triple gains';toastT=2.4;return;}
 loupe=!loupe;if(loupe)loupeUsed=true;sfx.ui();}
function useHint(){if(rules().noTools){toast='🧭 Purist mode: no compass hint — triple gains';toastT=2.4;return;}
 if(hints<=0||paused||won||atlasOpen||(mode!=='zen'&&timeLeft<=0)){toast='No compass hints left this scene';toastT=2;return;}
 if(mode!=='zen'&&timeLeft<=10){toast='Not enough tide-clock left for a hint (−10s)';toastT=2;return;}
 const left=scene.diffs.filter(d=>!d.found);if(!left.length)return;
 const d=left[Math.floor(Math.random()*left.length)];hints--;hintsUsed++;timeLeft=Math.max(0,timeLeft-hintCost());
 // circle where the change is in the second picture, not where a
 // moved prop used to stand
 hintMark=diffPos(d,1);toast=hintCost()?'🧭 The compass circles one change (−10s)':'🧭 The compass circles one change';toastT=2.6;sfx.hint();
 setStatus(`Compass hint used, ${hints} left, ${fmtTime(timeLeft)} on the tide clock.`);}
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();startWaves();
 if(k==='?'||k==='f1'){e.preventDefault();helpOpen=!helpOpen;return;}
 if(helpOpen&&k==='escape'){helpOpen=false;return;}
 if(k==='p'){if(won||timeLeft<=0)return;paused=!paused;setStatus(paused?'Paused. Press P to resume.':'Resumed.');return;}
 if(k==='m'){toggleMute();return;}
 if(k==='h'){useHint();return;}if(k==='l'){toggleLoupe();return;}
 if(k==='a'){atlasOpen=!atlasOpen;gambitOpen=false;resetArm=false;sfx.ui();setStatus(atlasOpen?'Tide atlas: 1,024 scenes in 32 chapters. Click a scene to play it, A or Escape to return.':'Atlas closed.');return;}
 if(k==='b'){gambitOpen=!gambitOpen;atlasOpen=false;sfx.ui();setStatus(gambitOpen?'Wager gambits: 24 gambits. Click one to stake tide-clock seconds for a score multiplier. B or Escape to return.':'Gambit board closed.');return;}
 if(k==='escape'){atlasOpen=false;gambitOpen=false;return;}
 if(k==='g'){cycleMode(e.shiftKey?-1:1);return;}
 if(k==='r'){loadScene(sceneIdx);return;}
 if(k==='tab'){e.preventDefault();aimVisible=true;aim.panel=1-aim.panel;return;}
 if(k==='enter'){if(won){loadScene(sceneIdx+1);return;}
  if(mode!=='zen'&&timeLeft<=0){loadScene(sceneIdx);return;}
  if(!aimVisible){aimVisible=true;setStatus('Aim shown. Arrow keys move it, Enter marks, Tab switches picture.');return;}
  const p=PANELS[aim.panel];trySpot(aim.panel,aim.x,aim.y,p.x+aim.x*p.w,p.y+aim.y*p.h);return;}
 const step=e.shiftKey?0.008:0.035;
 if(k.startsWith('arrow')||['w','s','d'].includes(k))aimVisible=true;
 if(k==='arrowleft')aim.x=Math.max(0.02,aim.x-step);
 if(k==='arrowright'||k==='d')aim.x=Math.min(0.98,aim.x+step);
 if(k==='arrowup'||k==='w')aim.y=Math.max(0.03,aim.y-step);
 if(k==='arrowdown'||k==='s')aim.y=Math.min(0.97,aim.y+step);
 const chapterKeys={'1':0,'2':1,'3':2,'4':3,'5':4,'6':5,'7':6,'8':7,'9':8,'0':9,'-':10,'=':11,'z':12,'x':13,'c':14,'v':15};
 if(k in chapterKeys){const base=chapterKeys[k]*PER_CHAPTER;
  const first=Array.from({length:PER_CHAPTER},(_,v)=>base+v).find(v=>!cleared.has(v));
  loadScene(first===undefined?base:first);return;}
 if(k==='['||k===']'){const ch=(scene.chapter+(k===']'?1:31))%32,base=ch*PER_CHAPTER;
  const first=Array.from({length:PER_CHAPTER},(_,v)=>base+v).find(v=>!cleared.has(v));
  loadScene(first===undefined?base:first);}
});
// ---------- screenshot staging (real game states) ----------
if(SHOT){
 mode='story';bestScores={}; // screenshots must not inherit a profile
 // one consistent story: scene score is this scene only (100 + 25 per
 // streak step), earlier chapters proven in the strip
 const conf={'1':[0,5,650,4,212,0],'2':[768,6,850,5,196,768],'3':[928,12,1650,6,170,928],'4':[224,7,1075,6,176,192]}[SHOT]||[0,5,650,4,212,0];
 loadScene(conf[0]);score=conf[2];streak=conf[3];timeLeft=conf[4];
 cleared=new Set([...Array(conf[5]).keys()]);
 scene.diffs.slice(0,conf[1]).forEach(d=>d.found=true);
 maxStreak=conf[3];sceneElapsed=42;firstFindAt=9;wardenTimer=31;
 if(SHOT==='1')activeGambit=GAMBITS[0]; // cover shows a live wager
 toast=`✓ ${scene.diffs[conf[1]-1].label} +${100+25*(conf[3]-1)}`;toastT=9;
 if(SHOT==='2'){loupe=true;const p=PANELS[1];
  // centre the loupe on a prop, not a sign board: a magnified board
  // filled the whole lens and read as an overlay bug, not inspection
  const cand=scene.diffs.slice(conf[1]).filter(d=>['colour','resized','flipped','moved','added'].includes(d.kind)&&d.x>0.22&&d.x<0.72&&d.y>0.42&&d.y<0.8
   &&scene.diffs.slice(0,conf[1]).every(f=>Math.hypot(f.x-d.x,f.y-d.y)>0.2));
  const density=d=>scene.objs.filter(o=>Math.hypot(o.x-d.x,o.y-d.y)<0.16).length
   +(['cat','bird','butterfly','flower','fish','turtle','bowl','teapot'].includes(scene.objs[d.oi].type)?6:0);
  const d=cand.sort((a,b)=>density(b)-density(a))[0]
   ||scene.diffs.slice(conf[1]).find(d=>d.kind!=='missing'&&d.kind!=='sign')||scene.diffs[conf[1]];
  const dp=diffPos(d,1);mouse={x:p.x+dp.x*p.w,y:p.y+dp.y*p.h};
  toast='🔍 Loupe 2.2× — compare with the left picture';}
 if(SHOT==='4'){atlasOpen=true;toast='';toastT=0;}
 if(SHOT==='3'){hints=chapterHints(scene.chapter)-1;hintsUsed=1;
  const left=scene.diffs.filter(d=>!d.found&&['colour','sign','resized','flipped'].includes(d.kind)&&d.x>0.16&&d.x<0.8&&d.y>0.34&&d.y<0.72);
  const d=left.sort((a,b)=>Math.min(...scene.diffs.filter(f=>f.found).map(f=>Math.hypot(f.x-b.x,f.y-b.y)))
   -Math.min(...scene.diffs.filter(f=>f.found).map(f=>Math.hypot(f.x-a.x,f.y-a.y))))[0];
  hintMark=diffPos(d,1);toast='🧭 The compass circles one change (−10s)';}
 draw();
}else{
 // resume where the player left off; cleared scenes already persisted
 loadScene(Math.min(1023,Math.max(0,parseInt(store.get('tide-scene-v6')||'0',10)||0)));
 if(cleared.size===0){toast='Click either picture where Madame Brine changed something — ? for help';toastT=5;}
 let last=performance.now();
 (function loop(now){const dt=Math.min(0.05,(now-last)/1000);last=now;
  if(playing&&!paused&&!won&&!atlasOpen&&!gambitOpen&&!helpOpen&&mode==='zen')sceneElapsed+=dt;
  if(playing&&!paused&&!won&&!atlasOpen&&!gambitOpen&&!helpOpen&&mode!=='zen'&&timeLeft>0){
   const drain=(rules().drain||1)+(rules().drainPerFind?foundCount()*rules().drainPerFind:0);
   timeLeft=Math.max(0,timeLeft-dt*drain);sceneElapsed+=dt;
   // Madame Brine calls a wave every fifty seconds: five seconds gone,
   // announced in the tide bar countdown so it is pressure, not theft
   wardenTimer-=dt;
   if(wardenTimer<=0){wardenTimer=50;wardenTaunt++;
    if(timeLeft>8){timeLeft=Math.max(0,timeLeft-5);
     toast=`🌊 Madame Brine calls a wave — −5 seconds. “${WARDEN_TAUNTS[wardenTaunt%WARDEN_TAUNTS.length]}”`;toastT=3;
     if(!reducedMotion)shake=1;sfx.warden();
     setStatus(`Madame Brine called a wave. Minus 5 seconds, ${fmtTime(timeLeft)} left.`);}}
   const sec=Math.ceil(timeLeft);
   if(sec!==lastTickSec){lastTickSec=sec;
    if(sec<=10&&sec>0)beep(1175,0.07,'sine',0.03);
    if(sec===0)setStatus(`The tide took it. ${foundCount()} of ${scene.diffs.length} proven. Press R to retry.`);}}
  if(toastT>0)toastT-=dt;if(shake>0)shake=Math.max(0,shake-dt*3);
  splashes=splashes.filter(s=>(s.r+=dt*90,s.a-=dt*1.6,s.a>0));
  draw();requestAnimationFrame(loop);})(last);
}
window.__tide={get scene(){return scene;},loadScene,trySpot,takeGambit,cycleMode,useHint,toggleLoupe,
 totalScenes:TOTAL_SCENES,gambits:GAMBITS,modes:MODES,
 get score(){return score;},get timeLeft(){return timeLeft;},get mode(){return mode;},
 get activeGambit(){return activeGambit;},get gambitBonus(){return gambitBonus;},
 get won(){return won;},get wrong(){return wrong;},get hints(){return hints;},
 get clearedSize(){return cleared.size;},get sceneElapsed(){return sceneElapsed;},
 setMode(m){if(MODE_RULES[m]){mode=m;loadScene(sceneIdx);}},
 openGambits(){gambitOpen=true;},openAtlas(){atlasOpen=true;},openHelp(){helpOpen=true;}};
