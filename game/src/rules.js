// THE TIDE DID IT — the rules of the hunt, pure data and judgement:
// sixteen modes that change the rules (clock, costs, gains, tools,
// fog, fading pictures), twenty-four wager gambits staked in
// tide-clock seconds before the first find, Madame Brine's taunts,
// and the chapter ramp (more differences, less clock, fewer hints).
// chapters raise the difficulty three ways at once: more differences
// hidden (16 up to 30), less tide-clock (275s down to 235s, so seconds
// per difference fall from about 17 to about 8) and fewer compass hints
const chapterClock=ch=>275-Math.round(ch*40/31), chapterHints=ch=>ch<11?3:ch<22?2:1;
// sixteen real modes, each changing the rules, not just the label: clock,
// wrong/hint costs, score gain, click precision, tools, strikes, fog,
// a fading second picture, and an endless chain that carries its clock
const MODE_RULES={
 story:{label:'STORY',clock:1,wrong:8,hint:10,gain:1,radius:0.075,desc:'tide clock and costs, the investigation as written'},
 zen:{label:'ZEN',clock:1,wrong:0,hint:0,gain:1,radius:0.075,desc:'no clock, no costs, unhurried proving'},
 blitz:{label:'BLITZ',clock:0.5,wrong:12,hint:10,gain:2,radius:0.075,desc:'half the clock, double gains, wrong clicks cost 12s'},
 lantern:{label:'LANTERN',clock:1.25,wrong:8,hint:10,gain:2,radius:0.075,fog:true,desc:'both pictures in darkness except a lantern circle, double gains'},
 purist:{label:'PURIST',clock:1,wrong:8,hint:10,gain:3,radius:0.075,noTools:true,desc:'no compass hint, no loupe, triple gains'},
 precision:{label:'PRECISION',clock:1.25,wrong:8,hint:10,gain:3,radius:0.045,desc:'clicks must land close, triple gains'},
 strikes:{label:'3 STRIKES',clock:1.5,wrong:0,hint:10,gain:2,radius:0.075,strikes:3,desc:'three wrong clicks and the tide takes the scene, double gains'},
 memory:{label:'MEMORY',clock:1.5,wrong:8,hint:10,gain:2,radius:0.075,memory:true,desc:'the second picture fades in and out — prove it from memory'},
 endless:{label:'ENDLESS',clock:1,wrong:8,hint:10,gain:1,radius:0.075,endless:true,desc:'chain scenes, the clock carries over with a 45s bonus each case'},
 storm:{label:'STORM',clock:0.8,wrong:15,hint:10,gain:2,radius:0.075,drain:1.3,desc:'the clock drains 30% faster, wrong clicks cost 15s, double gains'},
 fragile:{label:'FRAGILE',clock:1.25,wrong:8,hint:10,gain:2,radius:0.075,loseHint:true,desc:'every wrong click also shatters a compass hint, double gains'},
 duo:{label:'DUO',clock:1.25,wrong:8,hint:10,gain:2,radius:0.075,alternate:true,desc:'finds must alternate pictures — left, right, left — double gains'},
 fading:{label:'FADING',clock:1.25,wrong:8,hint:10,gain:2,radius:0.075,fadeMarkers:true,desc:'gold markers fade to a whisper after four seconds, double gains'},
 veil:{label:'VEIL',clock:1.5,wrong:8,hint:10,gain:2,radius:0.075,veil:true,desc:'both pictures sink under the veil in turns — study, then remember'},
 golden:{label:'GOLDEN',clock:1,wrong:8,hint:10,gain:1,radius:0.075,goldenFirst:true,desc:'the first find of each scene pays five times — open well'},
 tidefall:{label:'TIDEFALL',clock:1.5,wrong:8,hint:10,gain:2,radius:0.075,drainPerFind:0.09,desc:'every find makes the tide drain faster, double gains'},
};
// twenty-four wager gambits: stake tide-clock seconds the moment you
// take one (B, or the GAMBIT button), and if its condition still holds
// when the case is proven, the scene score is multiplied. Lose the
// condition and the stake is simply gone — Madame Brine keeps it.
const GAMBITS=[
 ['Flawless Tide',15,3,'flawless','win with no wrong click'],
 ['No Compass',10,2,'nohint','win without a hint'],
 ['Swift Current',15,2.5,'swift','win with 40% of the clock left'],
 ['Long Streak',10,2,'streak6','reach a streak of six'],
 ['First Splash',8,2,'firstfast','first find inside 12 seconds'],
 ['Comeback Wave',8,2.5,'comeback','win after two or more wrong clicks'],
 ['Iron Nerves',20,4,'flawless','win with no wrong click'],
 ['Blind Compass',15,3,'nohint','win without a hint'],
 ['Racing Tide',20,3.5,'swift','win with 40% of the clock left'],
 ['Golden Chain',15,3,'streak6','reach a streak of six'],
 ['Opening Bell',12,2.5,'firstfast','first find inside 12 seconds'],
 ['Against the Water',12,3,'comeback','win after two or more wrong clicks'],
 ['Perfect Proof',25,5,'perfect','win flawless and unaided — no wrong click, no hint'],
 ['Unaided Eye',20,4,'pure','win with no hint and no loupe'],
 ['Half the Tide',25,4,'swift','win with 40% of the clock left'],
 ['Unbroken Chain',20,4,'streak6','reach a streak of six'],
 ['Lightning Open',18,3.5,'firstfast','first find inside 12 seconds'],
 ['Deep Water',18,4,'comeback','win after two or more wrong clicks'],
 ['Wardens Dare',30,6,'perfect','win flawless and unaided — no wrong click, no hint'],
 ['Silent Compass',25,5,'pure','win with no hint and no loupe'],
 ['Beating the Bell',30,5,'swift','win with 40% of the clock left'],
 ['Chain of Gold',25,5,'streak6','reach a streak of six'],
 ['First Wave',22,4,'firstfast','first find inside 12 seconds'],
 ['Last Stand',22,5,'comeback','win after two or more wrong clicks'],
].map(([name,stake,mult,cond,desc])=>({name,stake,mult,cond,desc}));
function gambitHolds(g,st){const{wrong,hintsUsed,timeLeft,sceneTime,maxStreak,firstFindAt,loupeUsed}=st;
 if(g.cond==='flawless')return wrong===0;
 if(g.cond==='nohint')return hintsUsed===0;
 if(g.cond==='swift')return timeLeft>=sceneTime*0.4;
 if(g.cond==='streak6')return maxStreak>=6;
 if(g.cond==='firstfast')return firstFindAt!==null&&firstFindAt<=12;
 if(g.cond==='comeback')return wrong>=2;
 if(g.cond==='perfect')return wrong===0&&hintsUsed===0;
 if(g.cond==='pure')return hintsUsed===0&&!loupeUsed;
 return false;}
// Madame Brine, the Tide Warden: she changed the scenes, she taunts
// from the tide bar, and every fifty seconds she calls a wave that
// steals five seconds of clock. Zen is the one mode she leaves alone.
const WARDEN_TAUNTS=['I changed a few things, darling.','The water is patient. Are you?','Every wrong click feeds my tide.','Tick, tock, little investigator.','I have all the time in the sea.','Prove it before I raise it again.'];
export { MODE_RULES, GAMBITS, WARDEN_TAUNTS, chapterClock, chapterHints, gambitHolds };
