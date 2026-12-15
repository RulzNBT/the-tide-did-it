// Scene generation for THE TIDE DID IT: chapter casts, seeded staging
// and the ten fair differences per scene. Pure data and rules — no
// canvas, no DOM — so every scene can be validated headlessly.
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const pick=(r,arr)=>arr[Math.floor(r()*arr.length)];
const CHAPTERS=[
 {name:'Harbor Dawn',scenes:['The Fish Market Pier','Gull Rock Landing','The Net-Menders Yard','Lantern Quay at Dawn','The Crab Pots','Sail Loft Row','The Tide Bell Steps','Herring Smoke Alley','The Oyster Beds','Compass Rose Corner','The Rope Walk','Mackerel Row at First Light','The Salt Store Steps','Low Tide at Gull Pier','The Chart Seller Stall','Anchor Chain Corner','The Morning Catch Scales','Beacon Keeper Cottage','The Net Loft Window','Harbor Master Door','The Fishwife Steps','Gull Feather Alley','The Brine Barrel Yard','Lantern Oil Store','The Mussel Beds at Dawn','Sailcloth Drying Green','The Harbor Bell Tower','Crab Basket Corner','The Tide Gauge Wall','Ropewalk End','The Herring Girls Bench','Oyster Shucking Shed','The Compass Maker Shop','Low Water Causeway','The Salt Pan Edge','Anchor Smith Forge','The Morning Ferry Queue','Beacon Oil Room','The Net Store Attic','Harbor Master Garden'],sky:['#f7c873','#f2a65a','#7fb5b5'],far:'#5b7f8c',ground:'#8a5a3b',water:'#2e7f86',accent:'#ffd166',props:['boat','lantern','crate','barrel','flag','gull','sign','cat','bucket','rope','fish','lamp'],signs:['FISH','PIER 9','OPEN','CRABS','TEA']},
 {name:'Night Market',scenes:['Lantern Row After Rain','The Noodle Stalls','Paper Umbrella Lane','The Sweet Sellers','Rain Barrel Corner','The Tea House Steps','Festival String Court','The Night Bazaar Gate','The Dumpling Steam Court','Moon Gate Alley','The Paper Kite Stall','Sesame Cake Corner','The Lantern Repair Bench','Ginger Soup Corner','The Ribbon Seller Row','Midnight Flower Stalls','The Paper Fan Court','Soy Sauce Alley','The Fortune Teller Tent','Steamed Bun Steps','The Paper Lantern Workshop','Chili Oil Corner','The Night Flower Seller','Umbrella Menders Row','The Sweet Soup Stall','Festival Drum Court','The Jade Trinket Lane','Mooncake Window','The Tea Brick Store','Rain Gutter Alley','The Puppet Theatre Steps','Sesame Oil Press','The Lantern Painters Bench','Ginger Candy Corner','The Ribbon Dyers Yard','Midnight Noodle Queue','The Paper Fan Workshop','Soy Sauce Jar Row','The Fortune Stick Temple','Steamed Dumpling Basket Row'],sky:['#2b2a5e','#4a3a78','#8a4a6b'],far:'#241f45',ground:'#4a3350',water:'#3a5a7c',accent:'#ffb703',props:['lantern','stall','sign','cat','plant','flag','crate','lamp','umbrella','bowl','bird','barrel'],signs:['NOODLES','LANTERN','OPEN','SWEETS','TEA']},
 {name:'Conservatory',scenes:['The Glasshouse at Noon','The Orchid Gallery','Fern Grotto','The Seed Library','Mist House Corner','The Butterfly Dome','Potting Bench Row','The Old Orangery','The Cactus Court','Rain Chain Terrace','The Moss Stair','Citrus House Nook','The Palm House Arcade','Water Lily Basin','The Herb Spiral','Glass Roof Rain','The Fern Collector Desk','Bamboo Screen Walk','The Pollinator Corner','Winter Garden Steps','The Orchid Mist Bench','Fern Shadow Walk','The Seed Packet Library','Mist Nozzle Corner','The Butterfly Feeding Table','Potting Soil Shed','The Old Orangery Steps','The Cactus Flower Court','Rain Chain Basin','The Moss Covered Stair','Citrus Blossom Nook','The Palm Frond Arcade','Water Lily Bridge','The Herb Drying Spiral','Glass Roof Drips','The Fern Press Desk','Bamboo Water Wheel','The Pollinator Hotel','Winter Jasmine Steps','The Glasshouse Potting Shed'],sky:['#a9dfba','#63b57e','#357a52'],far:'#24513a',ground:'#4c6b3a',water:'#4a9a8c',accent:'#ffe08a',props:['plant','bird','pot','sign','lamp','butterfly','crate','cat','flower','bench','flag','bucket'],signs:['ORCHIDS','FERNS','OPEN','SEEDS','MIST']},
 {name:'Night Train',scenes:['Platform Nine, Last Train','The Ticket Hall','Luggage Trolley Bay','The Station Cafe','Signal Box Steps','The Night Mail Van','Bench Row, Track Two','The Departures Board','The Clock Tower Steps','Parcel Office Window','The Velvet Waiting Room','Trackside Tea Trolley','The Porters Rest Bench','Signal Lamp Store','The Sleeper Car Window','Lost Property Office','The Dining Car Steps','Steam Cloud Platform','The Conductors Cabin','Midnight Post Sacks','The Ticket Punch Office','Luggage Label Bay','The Station Tea Urn','Signal Lamp Steps','The Night Mail Sorting Van','Bench Row, Track Five','The Departures Flap Board','The Clock Winder Steps','Parcel String Window','The Velvet Curtain Waiting Room','Trackside Soup Trolley','The Porters Lantern Rest','Signal Box Garden','The Sleeper Berth Window','Lost Umbrella Office','The Dining Car Pantry','Steam Whistle Platform','The Conductors Log Cabin','Midnight Newspaper Sacks','The Last Train Lantern'],sky:['#1d2a4a','#31456e','#6b7fa3'],far:'#16203a',ground:'#3d3a4a',water:'#2a4a6b',accent:'#ffd166',props:['lamp','sign','crate','cat','clock','bench','flag','suitcase','plant','bird','lantern','barrel'],signs:['TRACK 9','TICKETS','DEPARTS','CAFE','LUGGAGE']},
 {name:'Coral Reef',scenes:['The Sunken Shell Market','Pearl Divers Reef','The Turtle Garden','Anchor Graveyard','Coral Arch Market','The Jellyfish Drift','Shell Collector Cove','The Sunken Chest','The Seahorse Nursery','Kelp Forest Gate','The Sand Dollar Bank','Octopus Reading Nook','The Starfish Steps','Eel Garden Gate','The Pearl Oyster Beds','Sunken Bell Tower','The Crab Market Stall','Anemone Alley','The Diver Trail Marker','Moon Jelly Lagoon','The Sunken Market Scales','Pearl Stringing Reef','The Turtle Nest Garden','Anchor Chain Graveyard','Coral Branch Market','The Jellyfish Bell Drift','Shell Polishing Cove','The Sunken Coin Chest','The Seahorse Hiding Nursery','Kelp Curtain Gate','The Sand Dollar Counting Bank','Octopus Ink Nook','The Starfish Lantern Steps','Eel Grass Gate','The Pearl Sorting Beds','Sunken Chapel Tower','The Crab Shell Stall','Anemone Bloom Alley','The Diver Rope Marker','Moonlit Pearl Lagoon'],sky:['#7fd4e8','#3a9ac4','#1668a0'],far:'#0f4a78',ground:'#e8d8a8',water:'#1a7fae',accent:'#ffb703',props:['fish','shell','coral','star','turtle','chest','plant','jelly','crab','sign','anchor','pearl'],signs:['SHELLS','PEARLS','OPEN','CORAL','TIDE']},
 {name:'Snow Village',scenes:['First Snow on Baker Street','The Cocoa Stall','Bookshop Corner','Sled Hill Steps','The Village Inn Yard','Pine Lantern Lane','The Frozen Fountain','Market Square in Snow','The Ice Skate Pond','Gingerbread Row','The Post Box Corner','Lantern Sled Depot','The Toboggan Repair Shed','Candlelit Book Nook','The Frozen Mill Wheel','Pine Cone Market','The Skating Teachers Bench','Snow Lantern Steps','The Winter Post Office','Hot Chestnut Corner','First Snow on Miller Street','The Cocoa Tin Stall','Bookshop Window Corner','Sled Wax Hill Steps','The Village Inn Stable Yard','Pine Cone Lantern Lane','The Frozen Pump Fountain','Market Square Snowdrifts','The Ice Skate Sharpening Pond','Gingerbread Bakery Row','The Post Box in Snow','Lantern Sled Stable','The Toboggan Wax Shed','Candlelit Poetry Nook','The Frozen Waterwheel','Pine Resin Market','The Skating Teachers Hut','Snow Lantern Alley','The Winter Post Sorting Office','Hot Cocoa Lantern Corner'],sky:['#cfe4f5','#9fc2e0','#6b93b8'],far:'#5a7a9c',ground:'#eef4fa',water:'#7fb0cc',accent:'#e4572e',props:['tree','lamp','sign','cat','sled','crate','snowman','flag','plant','bird','barrel','lantern'],signs:['BAKERY','OPEN','COCOA','BOOKS','INN']},
];
const PALETTE=['#e4572e','#f2a65a','#ffd166','#7fc98f','#2e9a8c','#3a7bd5','#7b5ea7','#e86a92','#f4f1de','#8a5a3b'];
// A flip is only fair on a prop whose silhouette visibly turns; a repaint
// only counts where the main colour covers a large part of the prop.
const FLIPPABLE=new Set(['boat','flag','gull','bird','cat','fish','stall','butterfly','sled','sign']);
function colourDist(a,b){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
 return Math.hypot((x>>16)-(y>>16),((x>>8)&255)-((y>>8)&255),(x&255)-(y&255));}
function makeScene(chapter,variant){
 const ch=CHAPTERS[chapter],r=rng(1000+chapter*97+variant*131);
 const objs=[];const cols=6,rows=4,rowScale=[0.66,0.8,0.94,1.08];
 // organic staging, not a shelf grid: staggered rows, wide jitter and
 // scale spread; prop types come from a shuffled double bag so every
 // scene shows the chapter's full cast exactly twice (signs included)
 const bag=[...ch.props,...ch.props];
 for(let i=bag.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
 const rowShift=[0.012,-0.03,0.026,-0.014];
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const x=Math.min(0.94,Math.max(0.06,0.088+col*0.166+rowShift[row]+(r()-0.5)*0.064));
  const y=0.232+row*0.19+(r()-0.5)*0.052;
  objs.push({type:bag[row*cols+col],x,y,row,s:rowScale[row]*(0.87+r()*0.32),c:pick(r,PALETTE),c2:pick(r,PALETTE),flip:r()<0.5,sign:pick(r,ch.signs),seed:Math.floor(r()*1e6)});
 }
 // fair diffs on distinct objects, every kind guaranteed visible;
 // later chapters hide more: 10 in Harbor Dawn up to 15 in Snow Village,
 // so depth is 40 scenes a chapter and 3,000 differences in all
 const idx=[...objs.keys()];for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]];}
 // the kind mix varies per scene (seeded): a fixed 2/2/1/2/1/1/1 recipe
 // every scene taught players exactly what to hunt by scene three
 const nDiff=10+chapter;
 const KINDS10=['colour','missing','added','moved','resized','sign','flipped'];
 const EXTRAS=['colour','missing','moved','added','resized','flipped','colour','moved'];
 while(KINDS10.length<nDiff)KINDS10.push(EXTRAS[Math.floor(r()*EXTRAS.length)]);
 for(let i=KINDS10.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[KINDS10[i],KINDS10[j]]=[KINDS10[j],KINDS10[i]];}
 const used=new Set();
 const diffs=KINDS10.map((kind0,k)=>{
  let kind=kind0;
  // pick an object that can actually show this kind of change
  let oi=idx.find(i=>!used.has(i)&&(kind!=='sign'||objs[i].type==='sign')
    &&(kind!=='flipped'||(FLIPPABLE.has(objs[i].type)&&(!['butterfly','stall'].includes(objs[i].type)||colourDist(objs[i].c,objs[i].c2)>80)))
    &&(kind!=='colour'||(!['snowman','clock'].includes(objs[i].type)&&PALETTE.some(c=>colourDist(c,objs[i].c)>190))));
  if(oi===undefined){oi=idx.find(i=>!used.has(i));kind='resized';} // never fall back to a possibly low-contrast colour change
  used.add(oi);const o=objs[oi];
  // an extra sign board lands half over the original (96px board, 39px
  // step) and both texts become illegible: signs change words instead
  if(o.type==='sign'&&kind!=='missing')kind='sign';
  const d={oi,kind,x:o.x,y:o.y,r:0.055,found:false,label:''};
  if(kind==='colour'){const far=PALETTE.filter(c=>colourDist(c,o.c)>190);
   d.to=pick(r,far.length?far:PALETTE.filter(c=>c!==o.c));d.label=`${cap(o.type)} repainted`;}
  if(kind==='missing')d.label=`${cap(o.type)} washed away`;
  if(kind==='added'||kind==='moved'){
   // step into the wider gap: a bigger, clearer displacement that does
   // not shove the prop into its neighbour
   let lg=9,rg=9;objs.forEach((q,qi)=>{if(qi!==oi&&q.row===o.row){
    if(q.x<o.x)lg=Math.min(lg,o.x-q.x);else rg=Math.min(rg,q.x-o.x);}});
   let sgn=lg<rg?1:-1;if(o.x>0.85)sgn=-1;if(o.x<0.15)sgn=1;
   d.dx=sgn*0.065;d.dy=kind==='added'?0.05:-0.045;
   d.label=kind==='added'?`Extra ${o.type}`:`${cap(o.type)} shifted`;}
  if(kind==='resized')d.label=`${cap(o.type)} swelled`;
  if(kind==='sign'){d.to=pick(r,ch.signs.filter(s=>s!==o.sign));d.label=`Sign: ${d.to}`;}
  if(kind==='flipped')d.label=`${cap(o.type)} turned`;
  return d;
 });
 // guarantee one readable sign-text change per scene
 if(!diffs.some(d=>d.kind==='sign')){
  let d=diffs.find(d=>objs[d.oi].type==='sign');
  if(!d){const si=objs.findIndex(o=>o.type==='sign'&&!diffs.some(x=>x.oi===objs.indexOf(o)));
   if(si>=0){d=diffs[diffs.length-1];d.oi=si;d.x=objs[si].x;d.y=objs[si].y;delete d.dx;delete d.dy;}}
  if(d){const o=objs[d.oi];d.kind='sign';delete d.dx;delete d.dy;
   d.to=pick(r,ch.signs.filter(x=>x!==o.sign));d.label=`Sign: ${d.to}`;}}
 // two identical evidence chips ("Bowl washed away" twice) read as a
 // bug, not as two finds: the second one says so
 const seenLabels=new Set();
 diffs.forEach(d=>{if(seenLabels.has(d.label))d.label+=' again';seenLabels.add(d.label);});
 return {chapter,variant,ch,objs,diffs,name:ch.scenes[variant]};
}
// Where a difference sits in each picture: the changed spot in the second
// picture (moved/extra copy), the same spot in the first.
function diffPos(d,side){return side===1&&(d.kind==='moved'||d.kind==='added')
 ?{x:d.x+d.dx,y:d.y+d.dy}:{x:d.x,y:d.y};}
const cap=s=>s[0].toUpperCase()+s.slice(1);
export { CHAPTERS, makeScene, diffPos, rng };
