// Scene generation for THE TIDE DID IT: twelve chapter casts, seeded
// staging and the fair differences per scene (10 in the first chapters
// up to 15 in the last). Pure data and rules — no canvas, no DOM — so
// every one of the 384 scenes can be validated headlessly.
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const pick=(r,arr)=>arr[Math.floor(r()*arr.length)];
const CHAPTERS=[
 {name:'Harbor Dawn',short:'Harbor',scenes:['The Fish Market Pier','Gull Rock Landing','The Net-Menders Yard','Lantern Quay at Dawn','The Crab Pots','Sail Loft Row','The Tide Bell Steps','Herring Smoke Alley','The Oyster Beds','Compass Rose Corner','The Rope Walk','Mackerel Row at First Light','The Salt Store Steps','Low Tide at Gull Pier','The Chart Seller Stall','Anchor Chain Corner','The Morning Catch Scales','Beacon Keeper Cottage','The Net Loft Window','Harbor Master Door','The Fishwife Steps','Gull Feather Alley','The Brine Barrel Yard','Lantern Oil Store','The Mussel Beds at Dawn','Sailcloth Drying Green','The Harbor Bell Tower','Crab Basket Corner','The Tide Gauge Wall','Ropewalk End','The Herring Girls Bench','Oyster Shucking Shed','The Compass Maker Shop','Low Water Causeway','The Salt Pan Edge','Anchor Smith Forge','The Morning Ferry Queue','Beacon Oil Room','The Net Store Attic','Harbor Master Garden'],sky:['#f7c873','#f2a65a','#7fb5b5'],far:'#5b7f8c',ground:'#8a5a3b',water:'#2e7f86',accent:'#ffd166',props:['boat','lantern','crate','barrel','flag','gull','sign','cat','bucket','rope','fish','lamp'],signs:['FISH','PIER 9','OPEN','CRABS','TEA']},
 {name:'Night Market',short:'Market',scenes:['Lantern Row After Rain','The Noodle Stalls','Paper Umbrella Lane','The Sweet Sellers','Rain Barrel Corner','The Tea House Steps','Festival String Court','The Night Bazaar Gate','The Dumpling Steam Court','Moon Gate Alley','The Paper Kite Stall','Sesame Cake Corner','The Lantern Repair Bench','Ginger Soup Corner','The Ribbon Seller Row','Midnight Flower Stalls','The Paper Fan Court','Soy Sauce Alley','The Fortune Teller Tent','Steamed Bun Steps','The Paper Lantern Workshop','Chili Oil Corner','The Night Flower Seller','Umbrella Menders Row','The Sweet Soup Stall','Festival Drum Court','The Jade Trinket Lane','Mooncake Window','The Tea Brick Store','Rain Gutter Alley','The Puppet Theatre Steps','Sesame Oil Press','The Lantern Painters Bench','Ginger Candy Corner','The Ribbon Dyers Yard','Midnight Noodle Queue','The Paper Fan Workshop','Soy Sauce Jar Row','The Fortune Stick Temple','Steamed Dumpling Basket Row'],sky:['#2b2a5e','#4a3a78','#8a4a6b'],far:'#241f45',ground:'#4a3350',water:'#3a5a7c',accent:'#ffb703',props:['lantern','stall','sign','cat','plant','flag','crate','lamp','umbrella','bowl','bird','barrel'],signs:['NOODLES','LANTERN','OPEN','SWEETS','TEA']},
 {name:'Conservatory',short:'Glasshouse',scenes:['The Glasshouse at Noon','The Orchid Gallery','Fern Grotto','The Seed Library','Mist House Corner','The Butterfly Dome','Potting Bench Row','The Old Orangery','The Cactus Court','Rain Chain Terrace','The Moss Stair','Citrus House Nook','The Palm House Arcade','Water Lily Basin','The Herb Spiral','Glass Roof Rain','The Fern Collector Desk','Bamboo Screen Walk','The Pollinator Corner','Winter Garden Steps','The Orchid Mist Bench','Fern Shadow Walk','The Seed Packet Library','Mist Nozzle Corner','The Butterfly Feeding Table','Potting Soil Shed','The Old Orangery Steps','The Cactus Flower Court','Rain Chain Basin','The Moss Covered Stair','Citrus Blossom Nook','The Palm Frond Arcade','Water Lily Bridge','The Herb Drying Spiral','Glass Roof Drips','The Fern Press Desk','Bamboo Water Wheel','The Pollinator Hotel','Winter Jasmine Steps','The Glasshouse Potting Shed'],sky:['#a9dfba','#63b57e','#357a52'],far:'#24513a',ground:'#4c6b3a',water:'#4a9a8c',accent:'#ffe08a',props:['plant','bird','pot','sign','lamp','butterfly','crate','cat','flower','bench','flag','bucket'],signs:['ORCHIDS','FERNS','OPEN','SEEDS','MIST']},
 {name:'Night Train',short:'Train',scenes:['Platform Nine, Last Train','The Ticket Hall','Luggage Trolley Bay','The Station Cafe','Signal Box Steps','The Night Mail Van','Bench Row, Track Two','The Departures Board','The Clock Tower Steps','Parcel Office Window','The Velvet Waiting Room','Trackside Tea Trolley','The Porters Rest Bench','Signal Lamp Store','The Sleeper Car Window','Lost Property Office','The Dining Car Steps','Steam Cloud Platform','The Conductors Cabin','Midnight Post Sacks','The Ticket Punch Office','Luggage Label Bay','The Station Tea Urn','Signal Lamp Steps','The Night Mail Sorting Van','Bench Row, Track Five','The Departures Flap Board','The Clock Winder Steps','Parcel String Window','The Velvet Curtain Waiting Room','Trackside Soup Trolley','The Porters Lantern Rest','Signal Box Garden','The Sleeper Berth Window','Lost Umbrella Office','The Dining Car Pantry','Steam Whistle Platform','The Conductors Log Cabin','Midnight Newspaper Sacks','The Last Train Lantern'],sky:['#1d2a4a','#31456e','#6b7fa3'],far:'#16203a',ground:'#3d3a4a',water:'#2a4a6b',accent:'#ffd166',props:['lamp','sign','crate','cat','clock','bench','flag','suitcase','plant','bird','lantern','barrel'],signs:['TRACK 9','TICKETS','DEPARTS','CAFE','LUGGAGE']},
 {name:'Coral Reef',short:'Reef',scenes:['The Sunken Shell Market','Pearl Divers Reef','The Turtle Garden','Anchor Graveyard','Coral Arch Market','The Jellyfish Drift','Shell Collector Cove','The Sunken Chest','The Seahorse Nursery','Kelp Forest Gate','The Sand Dollar Bank','Octopus Reading Nook','The Starfish Steps','Eel Garden Gate','The Pearl Oyster Beds','Sunken Bell Tower','The Crab Market Stall','Anemone Alley','The Diver Trail Marker','Moon Jelly Lagoon','The Sunken Market Scales','Pearl Stringing Reef','The Turtle Nest Garden','Anchor Chain Graveyard','Coral Branch Market','The Jellyfish Bell Drift','Shell Polishing Cove','The Sunken Coin Chest','The Seahorse Hiding Nursery','Kelp Curtain Gate','The Sand Dollar Counting Bank','Octopus Ink Nook','The Starfish Lantern Steps','Eel Grass Gate','The Pearl Sorting Beds','Sunken Chapel Tower','The Crab Shell Stall','Anemone Bloom Alley','The Diver Rope Marker','Moonlit Pearl Lagoon'],sky:['#7fd4e8','#3a9ac4','#1668a0'],far:'#0f4a78',ground:'#e8d8a8',water:'#1a7fae',accent:'#ffb703',props:['fish','shell','coral','star','turtle','chest','plant','jelly','crab','sign','anchor','pearl'],signs:['SHELLS','PEARLS','OPEN','CORAL','TIDE']},
 {name:'Snow Village',short:'Snow',scenes:['First Snow on Baker Street','The Cocoa Stall','Bookshop Corner','Sled Hill Steps','The Village Inn Yard','Pine Lantern Lane','The Frozen Fountain','Market Square in Snow','The Ice Skate Pond','Gingerbread Row','The Post Box Corner','Lantern Sled Depot','The Toboggan Repair Shed','Candlelit Book Nook','The Frozen Mill Wheel','Pine Cone Market','The Skating Teachers Bench','Snow Lantern Steps','The Winter Post Office','Hot Chestnut Corner','First Snow on Miller Street','The Cocoa Tin Stall','Bookshop Window Corner','Sled Wax Hill Steps','The Village Inn Stable Yard','Pine Cone Lantern Lane','The Frozen Pump Fountain','Market Square Snowdrifts','The Ice Skate Sharpening Pond','Gingerbread Bakery Row','The Post Box in Snow','Lantern Sled Stable','The Toboggan Wax Shed','Candlelit Poetry Nook','The Frozen Waterwheel','Pine Resin Market','The Skating Teachers Hut','Snow Lantern Alley','The Winter Post Sorting Office','Hot Cocoa Lantern Corner'],sky:['#cfe4f5','#9fc2e0','#6b93b8'],far:'#5a7a9c',ground:'#eef4fa',water:'#7fb0cc',accent:'#e4572e',props:['tree','lamp','sign','cat','sled','crate','snowman','flag','plant','bird','barrel','lantern'],signs:['BAKERY','OPEN','COCOA','BOOKS','INN']},
 {name:'Autumn Orchard',short:'Orchard',scenes:['The Apple Rows at Dusk','Cider Press Corner','The Pear Tree Bench','Harvest Ladder Row','The Pumpkin Patch Gate','Orchard Bee Hives','The Windfall Basket Yard','Cider Barrel Steps','The Old Apple Store','Pear Blossom Lane','The Harvest Cart Track','Orchard Gate in Mist','The Cider House Window','Apple Picking Ladders','The Honey Stall Corner','Orchard Wall in Autumn','The Pear Store Steps','Harvest Festival Bunting','The Cider Orchard Path','Apple Barrel Row','The Orchard Cat Corner','Windfall Apple Steps','The Bee Keeper Bench','Orchard Lantern Lane','The Harvest Moon Gate','Cider Press in the Rain','The Apple Store Attic','Pear Tree Shade Bench','The Orchard Well Corner','Harvest Basket Steps','The Last Apple Tree','Orchard Dusk Lanterns'],sky:['#f6c177','#e88f5a','#a85b4a'],far:'#6b4232',ground:'#7a5a34',water:'#4a7a8c',accent:'#ffb703',props:['tree','crate','barrel','cat','bird','sign','bucket','flag','plant','lamp','bench','rope'],signs:['APPLES','CIDER','OPEN','PIES','HONEY']},
 {name:'Desert Oasis',short:'Oasis',scenes:['The Palm Shade Well','Caravan Rest Corner','The Date Palm Grove','Oasis Market Steps','The Water Jar Row','Camel Saddle Corner','The Silk Tent Lane','Oasis Lantern Court','The Desert Rose Stall','Palm Shadow Bench','The Caravan Gate','Oasis Spring Steps','The Date Seller Row','Desert Night Camp','The Water Skin Corner','Oasis Palm Nursery','The Silk Merchant Tent','Caravan Lantern Row','The Oasis Tea Corner','Desert Star Camp','The Palm Frond Shelter','Oasis Bucket Steps','The Date Harvest Yard','Caravan Drum Corner','The Oasis Mirror Pool','Desert Dawn Tents','The Palm Grove Path','Oasis Spice Stall','The Water Bearer Steps','Caravan Moon Gate','The Oasis Cat Corner','Desert Lantern Dunes'],sky:['#f9d976','#f2a65a','#c96f4a'],far:'#8a5a3b',ground:'#e8c88a',water:'#2e9a8c',accent:'#e4572e',props:['palm','tent','barrel','bucket','sign','cat','bird','crate','flag','lamp','pot','cactus'],signs:['OASIS','WATER','OPEN','DATES','SILK']},
 {name:'Bamboo Grove',short:'Bamboo',scenes:['The Bamboo Path at Dawn','Tea House in the Grove','The Stone Lantern Row','Bamboo Shoot Corner','The Grove Pond Steps','Mushroom Hollow','The Bamboo Bridge','Tea Ceremony Corner','The Grove Cat Bench','Bamboo Wind Chimes','The Misty Grove Gate','Stone Basin Corner','The Bamboo Nursery','Grove Butterfly Court','The Tea Seller Steps','Bamboo Fence Lane','The Grove Well Corner','Mushroom Ring Clearing','The Bamboo Tea Stall','Grove Lantern Path','The Stone Turtle Pond','Bamboo Basket Corner','The Grove Rain Shelter','Tea Garden Steps','The Bamboo Grove Shrine','Mushroom Seller Row','The Grove Mist Bench','Bamboo Water Wheel','The Tea House Window','Grove Firefly Corner','The Bamboo Cat Path','Mist Over the Grove Pond'],sky:['#b8e0c8','#6fb58a','#3a7a5c'],far:'#24513a',ground:'#5a7a4a',water:'#4a9a8c',accent:'#ffe08a',props:['plant','mushroom','sign','cat','bird','bucket','lamp','bench','flag','butterfly','pot','bowl'],signs:['BAMBOO','TEA','OPEN','MIST','POND']},
 {name:'Carnival Lights',short:'Carnival',scenes:['The Ferris Wheel Gate','Prize Stall Row','The Balloon Seller Corner','Carnival Drum Court','The Candy Floss Stall','Ticket Booth Lane','The Carousel Steps','Carnival Lantern Row','The Strongman Corner','Balloon Arch Gate','The Prize Wheel Court','Carnival Cat Alley','The Popcorn Stall','Drum Parade Corner','The Carnival Mirror Maze','Ticket Stub Corner','The Ferris Wheel Dusk','Candy Apple Row','The Carnival Game Booths','Balloon Seller Steps','The Prize Tent Lane','Carnival String Lights','The Carousel Horse Row','Drum Circle Corner','The Carnival Tea Stall','Balloon Arch Dusk','The Prize Lantern Court','Carnival Mask Stall','The Ticket Office Steps','Ferris Wheel Lanterns','The Carnival Closing Parade','Last Ride at Midnight'],sky:['#3a2a6b','#7b3a6b','#e86a92'],far:'#2a1f4a',ground:'#4a3350',water:'#3a5a7c',accent:'#ffd166',props:['tent','flag','sign','cat','balloon','drum','crate','lamp','stall','bird','bucket','umbrella'],signs:['RIDES','PRIZES','OPEN','CANDY','TICKETS']},
 {name:'Observatory Library',short:'Library',scenes:['The Star Chart Room','Moon Telescope Corner','The Map Library Steps','Observatory Cat Bench','The Comet Reading Room','Globe and Atlas Corner','The Night Sky Library','Telescope Dome Steps','The Astronomer Desk','Moon Phase Chart Wall','The Library Lantern Row','Star Atlas Corner','The Observatory Garden','Comet Watch Balcony','The Map Seller Steps','Library Clock Corner','The Telescope Repair Bench','Moon Garden Library','The Star Catalogue Room','Observatory Tea Corner','The Globe Collection','Night Reader Bench','The Comet Chart Steps','Library Cat Window','The Observatory Dome','Star Map Seller Row','The Moon Clock Corner','Library Lantern Steps','The Astronomer Garden','Telescope Night Watch','The Last Star Chart','Observatory Dawn Library'],sky:['#2b3a6b','#4a5a8c','#8aa0c4'],far:'#1d2a4a',ground:'#5a4a3a',water:'#2a4a6b',accent:'#ffe9a8',props:['book','clock','sign','cat','lamp','bench','crate','plant','butterfly','globe','suitcase','lantern'],signs:['BOOKS','STARS','OPEN','MAPS','QUIET']},
 {name:'Volcano Springs',short:'Springs',scenes:['The Hot Spring Steps','Steam Bath Corner','The Volcano View Terrace','Spring Lantern Row','The Ash Garden Gate','Hot Stone Bath Corner','The Steam Tea Stall','Volcano Cat Bench','The Spring Bucket Row','Ash Blossom Lane','The Hot Spring Market','Steam Lantern Court','The Volcano Path Steps','Spring Water Seller','The Ash Garden Bench','Hot Bath Lanterns','The Steam Mushroom Hollow','Volcano Dawn Terrace','The Spring Gate Corner','Ash Lantern Lane','The Hot Spring Tea House','Steam Bath Steps','The Volcano Garden','Spring Cat Corner','The Ash Market Row','Hot Stone Steps','The Steam Garden Gate','Volcano Night Springs','The Spring Lantern Path','Ash Blossom Steps','The Last Hot Spring','Volcano Moon Baths'],sky:['#e88f6b','#c45a4a','#6b3a4a'],far:'#4a2a32',ground:'#6b4a3a',water:'#4ab5c4',accent:'#ffb703',props:['plant','bucket','barrel','sign','cat','bird','crate','lamp','flag','pot','mushroom','tent'],signs:['SPRINGS','STEAM','OPEN','BATHS','ASH']},
];
const PALETTE=['#e4572e','#f2a65a','#ffd166','#7fc98f','#2e9a8c','#3a7bd5','#7b5ea7','#e86a92','#f4f1de','#8a5a3b'];
// A flip is only fair on a prop whose silhouette visibly turns; a repaint
// only counts where the main colour covers a large part of the prop.
const FLIPPABLE=new Set(['boat','flag','gull','bird','cat','fish','stall','butterfly','sled','sign','palm','tent','balloon']);
function colourDist(a,b){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
 return Math.hypot((x>>16)-(y>>16),((x>>8)&255)-((y>>8)&255),(x&255)-(y&255));}
function makeScene(chapter,variant){
 const ch=CHAPTERS[chapter],r=rng(1000+chapter*97+variant*131);
 const objs=[];const cols=6,rows=4,rowScale=[0.64,0.79,0.95,1.12];
 // grounded staging, not a shelf grid in the sky: four terraced rows
 // on the terrain below the horizon, staggered, wide jitter and scale
 // spread; prop types come from a shuffled double bag so every scene
 // shows the chapter's full cast exactly twice (signs included)
 const bag=[...ch.props,...ch.props];
 for(let i=bag.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
 const rowShift=[0.02,-0.035,0.03,-0.02],rowY=[0.395,0.545,0.70,0.855];
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const x=Math.min(0.945,Math.max(0.055,0.088+col*0.166+rowShift[row]+(r()-0.5)*0.072));
  const y=rowY[row]+(r()-0.5)*0.048;
  objs.push({type:bag[row*cols+col],x,y,row,s:rowScale[row]*(0.84+r()*0.36),c:pick(r,PALETTE),c2:pick(r,PALETTE),flip:r()<0.5,sign:pick(r,ch.signs),seed:Math.floor(r()*1e6)});
 }
 // fair diffs on distinct objects, every kind guaranteed visible;
 // later chapters hide more: 10 in Harbor Dawn up to 15 in Volcano
 // Springs, so depth is 32 scenes a chapter, 384 scenes and 4,800
 // differences in all
 const idx=[...objs.keys()];for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]];}
 // the kind mix varies per scene (seeded): a fixed 2/2/1/2/1/1/1 recipe
 // every scene taught players exactly what to hunt by scene three
 const nDiff=10+Math.floor(chapter/2); // 10,10,11,11,...15,15 across twelve chapters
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
   d.dx=sgn*0.065;d.dy=kind==='added'?0.032:-0.045; // extra copies stay on the front terrace, not in the water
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
