// THE TIDE DID IT — sound, all synthesised, no files: a find that
// climbs in pitch with the streak, a wrong click that thuds, the
// compass, Madame Brine's wave, gambit won and lost, and a quiet
// filtered-noise sea swelling under everything. M mutes it all.
function createAudio(getMuted){
let AC=null;function beep(f,d=0.12,type='sine',g=0.05){if(getMuted())return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
 const o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.value=f;
 gn.gain.setValueAtTime(g,AC.currentTime);gn.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+d);
 o.connect(gn).connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}}
const sfx={found(st=1){const base=760+Math.min(8,st)*60;beep(base,.15);setTimeout(()=>beep(base*1.5,.2),70);},
 wrong(){beep(160,.25,'sawtooth',.04);beep(90,.3,'sine',.05);},
 win(){[660,880,1100,1320,1760].forEach((f,i)=>setTimeout(()=>beep(f,.3,'triangle',.055),i*110));},
 hint(){beep(990,.15,'triangle');setTimeout(()=>beep(1480,.18,'triangle',.04),90);},
 ui(){beep(620,.08,'triangle',.035);},
 gambitWin(){[880,1175,1568,2093].forEach((f,i)=>setTimeout(()=>beep(f,.34,'triangle',.06),i*95));},
 gambitLose(){beep(392,.3,'triangle',.05);setTimeout(()=>beep(262,.45,'triangle',.05),160);},
 warden(){beep(196,.4,'sawtooth',.035);setTimeout(()=>beep(147,.5,'sine',.055),120);}};
// a quiet painted sea under everything: filtered noise swelling like
// waves, started on the first interaction (autoplay rules), M mutes it
let waveGain=null;
function startWaves(){if(waveGain||getMuted())return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();
 const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),data=buf.getChannelData(0);
 for(let i=0;i<len;i++)data[i]=Math.random()*2-1;
 const src=AC.createBufferSource();src.buffer=buf;src.loop=true;
 const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;
 waveGain=AC.createGain();waveGain.gain.value=0.012;
 const lfo=AC.createOscillator();lfo.frequency.value=0.09;
 const lfoGain=AC.createGain();lfoGain.gain.value=0.007;
 lfo.connect(lfoGain).connect(waveGain.gain);
 src.connect(lp).connect(waveGain).connect(AC.destination);src.start();lfo.start();}catch(e){}}
 return {beep,sfx,startWaves,
  setMuted(m){if(waveGain)waveGain.gain.value=m?0:0.012;}};}
export { createAudio };
