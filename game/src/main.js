// THE TIDE DID IT — One Wave Later. A spot-the-difference investigation:
// the tide passed through each scene and quietly changed ten things.
// 6 chapters x 4 scenes = 24 scenes, 10 fair differences each = 240.
// Click either picture. Wrong clicks raise the water and cost 8 seconds.
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
const W=1280,H=720;let DPR=1;
function fit(){DPR=Math.min(devicePixelRatio||1,2);cv.width=W*DPR;cv.height=H*DPR;}
fit();addEventListener('resize',fit);
const qs=new URLSearchParams(location.search);
const SHOT=qs.get('shot');
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const pick=(r,arr)=>arr[Math.floor(r()*arr.length)];
const CHAPTERS=[
 {name:'Harbor Dawn',scene:'The Fish Market Pier',sky:['#f7c873','#f2a65a','#7fb5b5'],far:'#5b7f8c',ground:'#8a5a3b',water:'#2e7f86',accent:'#ffd166',props:['boat','lantern','crate','barrel','flag','gull','sign','cat','bucket','rope','fish','lamp'],signs:['FRESH FISH','PIER 9','OPEN','CRABS','TEA']},
 {name:'Night Market',scene:'Lantern Row After Rain',sky:['#2b2a5e','#4a3a78','#8a4a6b'],far:'#241f45',ground:'#4a3350',water:'#3a5a7c',accent:'#ffb703',props:['lantern','stall','sign','cat','plant','flag','crate','lamp','umbrella','bowl','bird','barrel'],signs:['NOODLES','LANTERNS','OPEN','SWEETS','TEA HOUSE']},
 {name:'Conservatory',scene:'The Glasshouse at Noon',sky:['#bfe8c9','#7fc98f','#3f7d5a'],far:'#2f5d46',ground:'#5d7a45',water:'#4a9a8c',accent:'#ffe08a',props:['plant','bird','pot','sign','lamp','butterfly','crate','cat','flower','bench','flag','bucket'],signs:['ORCHIDS','FERNS','OPEN','SEEDS','MIST']},
 {name:'Night Train',scene:'Platform Nine, Last Train',sky:['#1d2a4a','#31456e','#6b7fa3'],far:'#16203a',ground:'#3d3a4a',water:'#2a4a6b',accent:'#ffd166',props:['lamp','sign','crate','cat','clock','bench','flag','suitcase','plant','bird','lantern','barrel'],signs:['PLATFORM 9','TICKETS','DEPARTS','CAFE','LUGGAGE']},
 {name:'Coral Reef',scene:'The Sunken Shell Market',sky:['#7fd4e8','#3a9ac4','#1668a0'],far:'#0f4a78',ground:'#e8d8a8',water:'#1a7fae',accent:'#ffb703',props:['fish','shell','coral','star','turtle','chest','plant','jelly','crab','sign','anchor','pearl'],signs:['SHELLS','PEARLS','OPEN','CORAL','TIDE']},
 {name:'Snow Village',scene:'First Snow on Baker Street',sky:['#cfe4f5','#9fc2e0','#6b93b8'],far:'#5a7a9c',ground:'#eef4fa',water:'#7fb0cc',accent:'#e4572e',props:['tree','lamp','sign','cat','sled','crate','snowman','flag','plant','bird','barrel','lantern'],signs:['BAKERY','OPEN','COCOA','BOOKS','INN']},
];
const PALETTE=['#e4572e','#f2a65a','#ffd166','#7fc98f','#2e9a8c','#3a7bd5','#7b5ea7','#e86a92','#f4f1de','#8a5a3b'];
const DIFF_KINDS=['colour','missing','added','moved','resized','sign','flipped'];
function makeScene(chapter,variant){
 const ch=CHAPTERS[chapter],r=rng(1000+chapter*97+variant*131);
 const objs=[];const cols=6,rows=4;
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const x=0.09+col*0.165+(r()-0.5)*0.055,y=0.24+row*0.19+(r()-0.5)*0.04;
  objs.push({type:pick(r,ch.props),x,y,s:0.68+r()*0.62,c:pick(r,PALETTE),c2:pick(r,PALETTE),flip:r()<0.5,sign:pick(r,ch.signs),seed:Math.floor(r()*1e6)});
 }
 // 10 fair diffs on distinct objects
 const idx=[...objs.keys()];for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]];}
 const diffs=idx.slice(0,10).map((oi,k)=>{
  const o=objs[oi];let kind=DIFF_KINDS[k%DIFF_KINDS.length];
  if(o.type==='sign')kind='sign';else if(kind==='sign')kind='colour';
  const d={oi,kind,x:o.x,y:o.y,r:0.055,found:false,label:''};
  if(kind==='colour'){d.to=pick(r,PALETTE.filter(c=>c!==o.c));d.label=`${cap(o.type)} repainted`;}
  if(kind==='missing')d.label=`${cap(o.type)} washed away`;
  if(kind==='added')d.label=`Extra ${o.type} left by the tide`;
  if(kind==='moved'){d.dx=(r()<0.5?-1:1)*0.045;d.dy=-0.03;d.label=`${cap(o.type)} shifted`;}
  if(kind==='resized')d.label=`${cap(o.type)} swelled with seawater`;
  if(kind==='sign'){d.to=pick(r,ch.signs.filter(s=>s!==o.sign));d.label=`Sign now reads ${d.to}`;}
  if(kind==='flipped')d.label=`${cap(o.type)} turned around`;
  return d;
 });
 return {chapter,variant,ch,objs,diffs,name:ch.scene+(variant?` · Tide ${variant+1}`:'')};
}
const cap=s=>s[0].toUpperCase()+s.slice(1);
// ---------- state ----------
let sceneIdx=0,scene=makeScene(0,0),score=0,streak=0,wrong=0,timeLeft=150,playing=true,paused=false,muted=false;
let hints=3,loupe=false,mouse={x:640,y:360},aim={x:0.3,y:0.45,panel:0},hintMark=null,toast='',toastT=0,shake=0,splashes=[],won=false;
let cleared=new Set(JSON.parse(localStorage.getItem('tide-cleared')||'[]'));
const foundCount=()=>scene.diffs.filter(d=>d.found).length;
function loadScene(i){sceneIdx=((i%24)+24)%24;scene=makeScene(Math.floor(sceneIdx/4),sceneIdx%4);
 timeLeft=150;wrong=0;streak=0;hints=3;hintMark=null;won=false;playing=true;paused=false;
 toast=`Scene ${sceneIdx+1} of 24 — ten changes hide here`;toastT=3;}
// ---------- audio ----------
let AC=null;function beep(f,d=0.12,type='sine',g=0.05){if(muted)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();
 const o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.value=f;
 gn.gain.setValueAtTime(g,AC.currentTime);gn.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+d);
 o.connect(gn).connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}}
const sfx={found(){beep(880,.15);setTimeout(()=>beep(1320,.2),70);},wrong(){beep(160,.25,'sawtooth',.04);},
 win(){[660,880,1100,1320].forEach((f,i)=>setTimeout(()=>beep(f,.25),i*110));},hint(){beep(990,.15,'triangle');}};
// ---------- drawing helpers ----------
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function circ(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
function ell(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();}
function tri(x,y,w,h,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x-w/2,y);ctx.lineTo(x+w/2,y);ctx.closePath();ctx.fill();}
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
 const r=rng(sc.chapter*31+sc.variant*7+5);
 // sun / moon with halo
 const sx=x+w*0.82,sy=y+h*0.16;
 const halo=ctx.createRadialGradient(sx,sy,4,sx,sy,90);halo.addColorStop(0,'rgba(255,240,200,0.85)');halo.addColorStop(1,'rgba(255,240,200,0)');
 ctx.fillStyle=halo;ctx.fillRect(sx-90,sy-90,180,180);circ(sx,sy,24,'#fff3d6');circ(sx-8,sy-5,4,'rgba(220,190,150,.6)');circ(sx+9,sy+8,3,'rgba(220,190,150,.5)');
 // clouds / bubbles / snow
 ctx.fillStyle='rgba(255,255,255,0.55)';
 for(let i=0;i<7;i++){const cx=x+r()*w,cy=y+r()*h*0.3;ell(cx,cy,34+r()*30,10+r()*7,'rgba(255,255,255,0.45)');ell(cx+24,cy+4,24,8,'rgba(255,255,255,0.4)');}
 // distant silhouette: rooftops / hills / masts
 ctx.fillStyle=ch.far;ctx.beginPath();ctx.moveTo(x,y+h*0.62);
 for(let i=0;i<=8;i++){const px=x+w*i/8;ctx.lineTo(px,y+h*(0.4+((i*37+sc.chapter*13)%10)/38));ctx.lineTo(px+w/16,y+h*0.62);}
 ctx.lineTo(x+w,y+h*0.62);ctx.closePath();ctx.globalAlpha=0.75;ctx.fill();ctx.globalAlpha=1;
 // lit windows in silhouette
 for(let i=0;i<26;i++){ctx.fillStyle=r()<0.7?'rgba(255,209,102,0.9)':'rgba(255,255,255,0.35)';
  ctx.fillRect(x+r()*w,y+h*(0.44+r()*0.15),5,7);}
 // landmark row: houses / stalls / glasshouse arches with awnings
 for(let i=0;i<5;i++){const bx=x+w*(0.04+i*0.2),bw=w*0.16,bh=h*(0.2+((i*29+sc.chapter*7)%5)*0.022),by=y+h*0.62-bh;
  ctx.fillStyle=shade(ch.far,1.25+((i%3)*0.12));ctx.fillRect(bx,by,bw,bh);
  tri(bx+bw/2,by+4,bw*1.14,bh*0.34,shade(ch.accent.startsWith('#')?ch.accent:'#ffd166',0.72));
  ctx.fillStyle='rgba(255,233,168,0.92)';
  for(let wy=0;wy<2;wy++)for(let wx=0;wx<2;wx++)ctx.fillRect(bx+bw*(0.16+wx*0.44),by+bh*(0.3+wy*0.34),bw*0.24,bh*0.2);
  // striped awning
  for(let sIdx=0;sIdx<5;sIdx++){ctx.fillStyle=sIdx%2?'#f4f1de':ch.accent;
   ctx.beginPath();ctx.moveTo(bx+sIdx*bw/5,by+bh*0.82);ctx.lineTo(bx+(sIdx+1)*bw/5,by+bh*0.82);
   ctx.lineTo(bx+(sIdx+0.8)*bw/5,by+bh*0.95);ctx.lineTo(bx+(sIdx+0.2)*bw/5,by+bh*0.95);ctx.closePath();ctx.fill();}}
 // ground / water bands
 const gy=y+h*0.62;ctx.fillStyle=ch.ground;ctx.fillRect(x,gy,w,h*0.38);
 ctx.fillStyle=shade(ch.ground.startsWith('#')?ch.ground:'#8a5a3b',0.82);
 for(let i=0;i<5;i++)ctx.fillRect(x,gy+8+i*h*0.075,w,3);
 // plank / stone texture
 ctx.fillStyle='rgba(0,0,0,0.10)';
 for(let i=0;i<40;i++)ctx.fillRect(x+r()*w,gy+r()*h*0.36,14+r()*26,3);
 // water strip at bottom with wave crests (the tide)
 const wy=y+h*0.93;ctx.fillStyle=ch.water;ctx.globalAlpha=0.9;ctx.fillRect(x,wy,w,h*0.07);ctx.globalAlpha=1;
 ctx.strokeStyle='rgba(255,255,255,0.75)';ctx.lineWidth=2;ctx.beginPath();
 for(let px=0;px<=w;px+=8){const py=wy+3+Math.sin(px/26+side)*2.5;px===0?ctx.moveTo(x+px,py):ctx.lineTo(x+px,py);}ctx.stroke();
 // string lights across the top
 ctx.strokeStyle='rgba(40,30,20,0.55)';ctx.lineWidth=2;ctx.beginPath();
 ctx.moveTo(x+8,y+14);ctx.quadraticCurveTo(x+w/2,y+52,x+w-8,y+14);ctx.stroke();
 for(let i=1;i<12;i++){const t=i/12,bx=x+8+(w-16)*t,by=y+14+38*2*t*(1-t);
  circ(bx,by+7,5,i%3?'#ffd166':'#ff9e6b');circ(bx,by+7,10,'rgba(255,209,102,0.18)');}
}
// ---------- props (each drawn with shading + outline + shadow) ----------
function drawProp(o,x,y,s){
 const c=o.c,c2=o.c2,dark='rgba(30,25,20,0.85)';
 ell(x,y+26*s,26*s,6*s,'rgba(0,0,0,0.22)');
 ctx.save();ctx.translate(x,y);if(o.flip)ctx.scale(-1,1);ctx.scale(s,s);ctx.lineWidth=2.4;ctx.strokeStyle=dark;
 const F=(col)=>{ctx.fillStyle=col;ctx.fill();ctx.stroke();};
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
 case 'gull':case 'bird':ell(0,2,24,15,'#f7f5ee');circ(18,-10,10,'#f7f5ee');tri(32,-9,14,7,'#f2a65a');
  ctx.beginPath();ctx.ellipse(-4,0,15,8,-0.5,0,7);F(c);circ(20,-12,2.4,dark);line(-4,16,-4,26,dark,2);line(6,16,6,26,dark,2);break;
 case 'cat':ell(0,10,22,14,c);circ(16,-6,12,c);tri(9,-20,10,12,c);tri(23,-20,10,12,c);
  circ(13,-8,2.2,dark);circ(21,-8,2.2,dark);ctx.strokeStyle=c;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-20,12);ctx.quadraticCurveTo(-36,2,-32,-18);ctx.stroke();
  ctx.strokeStyle=dark;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-32,-18);ctx.lineTo(-28,-24);ctx.stroke();break;
 case 'sign':line(0,28,0,-6,dark,4);rr(-34,-34,68,30,4);F(c);rr(-34,-34,68,30,4);ctx.stroke();
  ctx.save();if(o.flip)ctx.scale(-1,1);txt(o.sign,0,-19,11,'#fff8e7','center',800,'Georgia,serif');ctx.restore();break;
 case 'lamp':line(0,28,0,-26,dark,4);ctx.beginPath();ctx.moveTo(-13,-26);ctx.lineTo(13,-26);ctx.lineTo(8,-40);ctx.lineTo(-8,-40);ctx.closePath();F(dark);
  circ(0,-18,11,'#ffe9a8');circ(0,-18,20,'rgba(255,233,168,0.25)');rr(-10,26,20,5,2);F(dark);break;
 case 'bucket':ctx.beginPath();ctx.moveTo(-18,-14);ctx.lineTo(18,-14);ctx.lineTo(13,24);ctx.lineTo(-13,24);ctx.closePath();F(c);
  ell(0,-14,18,5,shade(c.startsWith('#')?c:'#3a7bd5',1.2));ctx.beginPath();ctx.arc(0,-14,17,Math.PI,0);ctx.stroke();break;
 case 'rope':[20,14,8].forEach((r,i)=>{ctx.strokeStyle=i%2?c2:c;ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,8,r,0,7);ctx.stroke();});break;
 case 'fish':ell(0,0,28,14,c);tri(-34,0,20,26,c2);circ(16,-4,3.4,'#fff');circ(17,-4,1.8,dark);
  ctx.strokeStyle=shade(c.startsWith('#')?c:'#e4572e',0.7);ctx.lineWidth=3;
  [-6,4].forEach(xx=>{ctx.beginPath();ctx.arc(xx,0,11,-1.1,1.1);ctx.stroke();});break;
 case 'stall':rr(-32,-2,64,30,3);F(c2);[-32,-11,11].forEach(xx=>{ctx.beginPath();ctx.moveTo(xx,-2);ctx.lineTo(xx+21,-2);ctx.lineTo(xx+10,-30);ctx.closePath();F(xx===-11?'#f4f1de':c);});
  circ(-16,12,7,c);circ(0,10,7,'#ffd166');circ(16,12,7,c2);break;
 case 'plant':case 'flower':case 'coral':ctx.beginPath();ctx.moveTo(-14,10);ctx.lineTo(14,10);ctx.lineTo(10,28);ctx.lineTo(-10,28);ctx.closePath();F('#b5651d');
  ctx.strokeStyle='#2f7d4f';ctx.lineWidth=4;[-16,-6,4,14].forEach((dx,i)=>{ctx.beginPath();ctx.moveTo(0,10);ctx.quadraticCurveTo(dx,-8,dx*1.4,-24-(i%2)*8);ctx.stroke();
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
 case 'clock':circ(0,-6,24,'#f7f5ee');ctx.strokeStyle=dark;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,-6,24,0,7);ctx.stroke();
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
 case 'chest':rr(-30,-8,60,34,4);F('#8a5a3b');ctx.beginPath();ctx.arc(0,-8,30,Math.PI,0);ctx.closePath();F('#a06a42');
  rr(-6,-16,12,20,3);F('#ffd166');circ(0,-4,4,dark);circ(-16,-14,5,'#ffd166');circ(14,-18,5,'#ffd166');break;
 case 'jelly':ctx.beginPath();ctx.arc(0,-8,22,Math.PI,0);ctx.closePath();F(c);circ(-8,-16,4,'rgba(255,255,255,.7)');
  ctx.strokeStyle=c;ctx.lineWidth=4;[-14,-5,5,14].forEach(dx=>{ctx.beginPath();ctx.moveTo(dx,-6);ctx.quadraticCurveTo(dx+6,8,dx,26);ctx.stroke();});break;
 case 'crab':ell(0,8,24,14,c);circ(-30,-8,11,c);circ(30,-8,11,c);line(-8,-4,-8,-16,dark,3);line(8,-4,8,-16,dark,3);
  circ(-8,-18,4,'#fff');circ(8,-18,4,'#fff');[-1,1].forEach(sg=>[-2,8,18].forEach(yy=>line(sg*20,yy,sg*36,yy+10,c,4)));break;
 case 'anchor':ctx.strokeStyle=c;ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,-26,8,0,7);ctx.stroke();
  line(0,-18,0,24,c,7);line(-18,-8,18,-8,c,6);ctx.beginPath();ctx.arc(0,2,26,0.3,Math.PI-0.3);ctx.stroke();
  tri(-26,10,16,14,c);tri(26,10,16,14,c);break;
 case 'pearl':ctx.beginPath();ctx.arc(0,14,28,Math.PI,0);ctx.closePath();F(c2);circ(0,-2,13,'#fdf6ec');circ(-4,-7,4,'rgba(255,255,255,.95)');break;
 case 'tree':tri(0,-6,54,64,c);tri(0,-30,40,48,shade(c.startsWith('#')?c:'#2f7d4f',1.12));rr(-5,22,10,12,2);F('#8a5a3b');
  circ(-12,-16,4,'#ffd166');circ(10,-26,4,'#e4572e');circ(4,-4,4,'#e86a92');circ(0,-52,5,'#ffd166');break;
 case 'sled':rr(-32,12,64,8,4);F(c);line(-24,20,-24,28,dark,3.4);line(24,20,24,28,dark,3.4);
  ctx.strokeStyle=dark;ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(-36,30);ctx.lineTo(30,30);ctx.quadraticCurveTo(40,30,38,20);ctx.stroke();
  rr(-18,-8,36,20,4);F(c2);break;
 case 'snowman':circ(0,14,20,'#fdfdff');circ(0,-14,14,'#fdfdff');tri(14,-14,16,6,'#f2762e');
  circ(-5,-18,2.2,dark);circ(5,-18,2.2,dark);rr(-13,-32,26,6,3);F(c);rr(-9,-46,18,15,3);F(c);
  line(-18,6,-34,-8,'#8a5a3b',3.4);line(18,6,34,-10,'#8a5a3b',3.4);circ(0,8,3,dark);circ(0,18,3,dark);break;
 default:circ(0,0,22,c);circ(-7,-7,7,c2);
 }
 ctx.restore();
}
// ---------- panels ----------
const PANELS=[{x:26,y:118,w:602,h:452},{x:652,y:118,w:602,h:452}];
function drawPanel(p,side){
 ctx.save();rr(p.x-5,p.y-5,p.w+10,p.h+10,14);ctx.fillStyle='#0a2e3a';ctx.fill();
 ctx.strokeStyle='#ffd166';ctx.lineWidth=3;ctx.stroke();
 rr(p.x,p.y,p.w,p.h,10);ctx.clip();
 drawBG(p.x,p.y,p.w,p.h,scene,side);
 // shelf / street lines for structure
 ctx.fillStyle='rgba(0,0,0,0.14)';
 [0.36,0.55,0.74].forEach(f=>ctx.fillRect(p.x,p.y+p.h*f,p.w,4));
 const diffByObj={};scene.diffs.forEach(d=>diffByObj[d.oi]=d);
 scene.objs.forEach((o,i)=>{
  const d=diffByObj[i];let oo=o,dx=0,dy=0,skip=false,extra=false;
  if(side===1&&d){
   if(d.kind==='colour')oo={...o,c:d.to};
   if(d.kind==='sign')oo={...o,sign:d.to};
   if(d.kind==='missing')skip=true;
   if(d.kind==='added')extra=true;
   if(d.kind==='moved'){dx=d.dx;dy=d.dy;}
   if(d.kind==='resized')oo={...o,s:o.s*1.45};
   if(d.kind==='flipped')oo={...o,flip:!o.flip};
  }
  const px=p.x+(o.x+dx)*p.w,py=p.y+(o.y+dy)*p.h,s=o.s*(oo.s/o.s)*0.92;
  if(!skip)drawProp(oo,px,py,s);
  if(extra)drawProp({...o,x:o.x+0.055},p.x+(o.x+0.055)*p.w,py+16,s*0.8);
 });
 // found markers on BOTH panels
 scene.diffs.forEach((d,i)=>{if(!d.found)return;
  const mx=p.x+d.x*p.w,my=p.y+d.y*p.h;
  ctx.strokeStyle='#ffd166';ctx.lineWidth=5;ctx.beginPath();ctx.arc(mx,my,40,0,7);ctx.stroke();
  ctx.strokeStyle='rgba(255,209,102,0.35)';ctx.lineWidth=11;ctx.beginPath();ctx.arc(mx,my,40,0,7);ctx.stroke();
  circ(mx+30,my-30,13,'#2e9a5b');txt('✓',mx+30,my-29,15,'#fff');
  circ(mx-32,my-32,11,'#0a2e3a');txt(String(i+1),mx-32,my-31,11,'#ffd166');});
 if(hintMark&&side===1){const mx=p.x+hintMark.x*p.w,my=p.y+hintMark.y*p.h;
  ctx.strokeStyle='#ff5d5d';ctx.lineWidth=4;ctx.setLineDash([10,8]);
  ctx.beginPath();ctx.arc(mx,my,74,0,7);ctx.stroke();ctx.setLineDash([]);}
 // label chip
 rr(p.x+14,p.y+12,side?196:150,30,8);ctx.fillStyle='rgba(6,34,43,0.88)';ctx.fill();
 txt(side?'ONE WAVE LATER':'BEFORE THE TIDE',p.x+14+(side?98:75),p.y+28,14,'#ffe9a8');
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
 txt('one wave later · spot the ten changes',28,58,15,'#9fd4d8','left',600,'Georgia,serif');
 txt(`Chapter ${scene.chapter+1} · ${scene.ch.name}`,640,28,21,'#ffffff');
 txt(`${scene.name} · Scene ${sceneIdx+1} of 24`,640,54,15,'#9fd4d8');
 const left=10-foundCount();
 txt(`${left} STILL HIDDEN`,1032,30,26,left?'#ffd166':'#7fe0a8','right',800);
 txt(`${foundCount()} of 10 found`,1032,58,15,'#cfe8ea','right');
 txt('SCORE '+score.toLocaleString(),1254,30,22,'#ffffff','right',800);
 txt(streak>1?`streak ×${streak}`:'',1254,58,15,'#ffd166','right');
 // tide clock bar
 rr(26,76,1228,26,13);ctx.fillStyle='rgba(255,255,255,0.12)';ctx.fill();
 const frac=Math.max(0,timeLeft/150);
 rr(26,76,1228*frac,26,13);const tg=ctx.createLinearGradient(26,0,1254,0);
 tg.addColorStop(0,'#2e9a8c');tg.addColorStop(1,frac<0.25?'#e4572e':'#3a9ac4');ctx.fillStyle=tg;ctx.fill();
 txt(`🌊 TIDE CLOCK ${fmtTime(timeLeft)}${wrong?` · ${wrong} wrong click${wrong>1?'s':''} raised the water`:''}`,640,90,16,'#ffffff');
 PANELS.forEach((p,i)=>drawPanel(p,i));
 // splashes
 splashes.forEach(s=>{ctx.strokeStyle=`rgba(160,220,255,${s.a})`;ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.stroke();});
 // keyboard aim
 if(!SHOT){const p=PANELS[aim.panel],ax=p.x+aim.x*p.w,ay=p.y+aim.y*p.h;
  ctx.strokeStyle='rgba(255,255,255,0.9)';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(ax,ay,17,0,7);ctx.stroke();
  line(ax-24,ay,ax-9,ay,'#fff',2);line(ax+9,ay,ax+24,ay,'#fff',2);
  line(ax,ay-24,ax,ay-9,'#fff',2);line(ax,ay+9,ax,ay+24,'#fff',2);}
 // evidence log + controls
 const found=scene.diffs.filter(d=>d.found);
 txt('EVIDENCE',26,592,14,'#ffd166','left',800);
 if(found.length)found.slice(-4).forEach((d,i)=>{
  const label=`✓ ${d.label}`;ctx.font='600 14px Georgia,serif';
  const wdt=ctx.measureText(label).width+22;let bx=112;
  found.slice(-4).slice(0,i).forEach(p=>{bx+=ctx.measureText('✓ '+p.label).width+34;});
  rr(bx,578,wdt,28,14);ctx.fillStyle='rgba(46,154,92,0.25)';ctx.fill();
  ctx.strokeStyle='rgba(127,224,168,0.6)';ctx.lineWidth=1.4;ctx.stroke();
  txt(label,bx+wdt/2,593,14,'#c9f2d8');});
 else txt('click either picture where the tide changed something',112,592,15,'#9fd4d8','left',600);
 // chapter strip
 CHAPTERS.forEach((ch,i)=>{
  const bx=26+i*172,bw=160,active=i===scene.chapter;
  rr(bx,618,bw,44,10);ctx.fillStyle=active?'#ffd166':'rgba(255,255,255,0.09)';ctx.fill();
  if(active){ctx.strokeStyle='#fff3d6';ctx.lineWidth=2;ctx.stroke();}
  const done=[0,1,2,3].filter(v=>cleared.has(i*4+v)).length;
  txt(`${i+1}. ${ch.name}`,bx+bw/2,634,15,active?'#06222b':'#e8f4f4');
  txt(done?`${done}/4 scenes proven`:'4 scenes · 40 diffs',bx+bw/2,652,12,active?'#5a4a1a':'#9fd4d8');});
 // buttons right
 const btns=[['HINT ×'+hints+'  [H]',1062],['LOUPE '+(loupe?'ON':'[L]'),1158]];
 btns.forEach(([label,bx])=>{rr(bx,618,92,44,10);ctx.fillStyle='rgba(255,255,255,0.12)';ctx.fill();
  ctx.strokeStyle='rgba(255,209,102,0.7)';ctx.lineWidth=1.6;ctx.stroke();txt(label,bx+46,641,13,'#ffe9a8');});
 txt('24 scenes · 6 chapters · 240 fair differences · click either picture · arrows + Enter aim · Tab switch picture · P pause · M mute',640,690,14,'#7fb5ba');
 if(toastT>0&&toast){rr(340,96,600,34,17);ctx.fillStyle='rgba(6,34,43,0.9)';ctx.fill();
  ctx.strokeStyle='#ffd166';ctx.lineWidth=1.6;ctx.stroke();txt(toast,640,114,16,'#ffe9a8');}
 if(loupe)drawLoupe();
 if(paused)overlay('PAUSED','The tide waits for no one — except now.','Press P to resume');
 if(won)overlay('CASE PROVEN 🌊',`All ten changes found · score ${score.toLocaleString()} · ${fmtTime(timeLeft)} to spare`,
  sceneIdx<23?'Press Enter for the next scene':'Every scene proven — press Enter to play again');
 if(playing&&timeLeft<=0&&!won)overlay('THE TIDE TOOK IT',`${foundCount()} of 10 proven before the water rose`,'Press R to retry this scene');
}
function drawLoupe(){
 const p=PANELS[mouse.x<640?0:1];
 if(mouse.x<p.x||mouse.x>p.x+p.w||mouse.y<p.y||mouse.y>p.y+p.h)return;
 const R=92;ctx.save();ctx.beginPath();ctx.arc(mouse.x,mouse.y,R,0,7);ctx.clip();
 ctx.translate(mouse.x,mouse.y);ctx.scale(2.2,2.2);ctx.translate(-mouse.x,-mouse.y);
 drawPanel(p,mouse.x<640?0:1);ctx.restore();
 ctx.strokeStyle='#ffd166';ctx.lineWidth=5;ctx.beginPath();ctx.arc(mouse.x,mouse.y,R,0,7);ctx.stroke();
 txt('2.2×',mouse.x,mouse.y-R-14,15,'#ffd166');
}
function overlay(title,sub,foot){
 ctx.fillStyle='rgba(4,24,32,0.72)';ctx.fillRect(0,0,W,H);
 rr(340,250,600,210,20);ctx.fillStyle='#0a3542';ctx.fill();ctx.strokeStyle='#ffd166';ctx.lineWidth=3;ctx.stroke();
 txt(title,640,315,40,'#ffe9a8','center',800);txt(sub,640,362,18,'#cfe8ea');txt(foot,640,410,16,'#9fd4d8');
}
// ---------- interaction ----------
function trySpot(panel,fx,fy,px,py){
 if(paused||won||timeLeft<=0)return;
 const d=scene.diffs.find(d=>!d.found&&Math.hypot(d.x-fx,(d.y-fy)*1.3)<0.075);
 if(d){d.found=true;streak++;const gain=100+25*(streak-1);score+=gain;
  if(hintMark&&Math.hypot(hintMark.x-d.x,hintMark.y-d.y)<0.2)hintMark=null;
  toast=`✓ ${d.label} +${gain}`;toastT=2.4;sfx.found();
  document.getElementById('status').textContent=toast;
  if(foundCount()===10){won=true;score+=Math.ceil(timeLeft)*5;cleared.add(sceneIdx);
   localStorage.setItem('tide-cleared',JSON.stringify([...cleared]));sfx.win();}
 }else{wrong++;streak=0;timeLeft=Math.max(0,timeLeft-8);shake=1;sfx.wrong();
  splashes.push({x:px,y:py,r:6,a:0.9});
  toast='🌊 Wrong — the water rises, −8 seconds';toastT=2;}
}
function panelAt(x,y){for(let i=0;i<2;i++){const p=PANELS[i];
 if(x>=p.x&&x<=p.x+p.w&&y>=p.y&&y<=p.y+p.h)return{panel:i,fx:(x-p.x)/p.w,fy:(y-p.y)/p.h};}return null;}
function toGame(e){const r=cv.getBoundingClientRect();
 return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};}
cv.addEventListener('pointermove',e=>{mouse=toGame(e);});
cv.addEventListener('pointerdown',e=>{const m=toGame(e);mouse=m;
 // chapter strip + buttons
 if(m.y>=618&&m.y<=662){for(let i=0;i<6;i++)if(m.x>=26+i*172&&m.x<=186+i*172){loadScene(i*4);return;}
  if(m.x>=1062&&m.x<=1154){useHint();return;}if(m.x>=1158&&m.x<=1250){loupe=!loupe;return;}}
 const hit=panelAt(m.x,m.y);if(hit){aim={x:hit.fx,y:hit.fy,panel:hit.panel};trySpot(hit.panel,hit.fx,hit.fy,m.x,m.y);}});
function useHint(){if(hints<=0||paused||won){toast='No compass hints left this scene';toastT=2;return;}
 const left=scene.diffs.filter(d=>!d.found);if(!left.length)return;
 const d=left[Math.floor(Math.random()*left.length)];hints--;timeLeft=Math.max(0,timeLeft-10);
 hintMark={x:d.x,y:d.y};toast='🧭 The compass circles one change (−10s)';toastT=2.6;sfx.hint();}
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(k==='p'){paused=!paused;return;}if(k==='m'){muted=!muted;toast=muted?'Muted':'Sound on';toastT=1.4;return;}
 if(k==='h'){useHint();return;}if(k==='l'){loupe=!loupe;return;}
 if(k==='r'){loadScene(sceneIdx);return;}
 if(k==='tab'){e.preventDefault();aim.panel=1-aim.panel;return;}
 if(k==='enter'){if(won){loadScene(sceneIdx+1);return;}
  const p=PANELS[aim.panel];trySpot(aim.panel,aim.x,aim.y,p.x+aim.x*p.w,p.y+aim.y*p.h);return;}
 const step=0.035;
 if(k==='arrowleft'||k==='a')aim.x=Math.max(0.02,aim.x-step);
 if(k==='arrowright'||k==='d')aim.x=Math.min(0.98,aim.x+step);
 if(k==='arrowup'||k==='w')aim.y=Math.max(0.03,aim.y-step);
 if(k==='arrowdown'||k==='s')aim.y=Math.min(0.97,aim.y+step);
 if(k>='1'&&k<='6')loadScene((+k-1)*4);
});
// ---------- screenshot staging (real game states) ----------
if(SHOT){
 const conf={'1':[0,4,1240,3,118],'2':[5,5,1475,4,96],'3':[17,4,1180,2,132],'4':[21,6,1890,5,74]}[SHOT]||[0,4,1240,3,118];
 loadScene(conf[0]);score=conf[2];streak=conf[3];timeLeft=conf[4];
 scene.diffs.slice(0,conf[1]).forEach(d=>d.found=true);
 toast=`✓ ${scene.diffs[conf[1]-1].label} +${100+25*(conf[3]-1)}`;toastT=9;
 if(SHOT==='3'){loupe=true;const p=PANELS[1],d=scene.diffs[conf[1]];
  mouse={x:p.x+d.x*p.w,y:p.y+d.y*p.h};}
 if(SHOT==='4'){hints=2;const d=scene.diffs[conf[1]];hintMark={x:d.x,y:d.y};}
 draw();
}else{
 loadScene(0);let last=performance.now();
 (function loop(now){const dt=Math.min(0.05,(now-last)/1000);last=now;
  if(playing&&!paused&&!won&&timeLeft>0)timeLeft=Math.max(0,timeLeft-dt);
  if(toastT>0)toastT-=dt;if(shake>0)shake=Math.max(0,shake-dt*3);
  splashes=splashes.filter(s=>(s.r+=dt*90,s.a-=dt*1.6,s.a>0));
  draw();requestAnimationFrame(loop);})(last);
}
window.__tide={get scene(){return scene;},loadScene,trySpot,get score(){return score;}};
