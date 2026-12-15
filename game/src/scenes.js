// Scene generation for THE TIDE DID IT: thirty-two chapter casts, seeded
// staging and the fair differences per scene (16 in the first chapters
// up to 30 in the last). Pure data and rules — no canvas, no DOM — so
// every one of the 1,024 scenes can be validated headlessly.
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const pick=(r,arr)=>arr[Math.floor(r()*arr.length)];
const CHAPTERS=[
 {name:'Harbor Dawn',short:'Harbor',scenes:['The Fish Market Pier','Gull Rock Landing','The Net-Menders Yard','Lantern Quay at Dawn','The Crab Pots','Sail Loft Row','The Tide Bell Steps','Herring Smoke Alley','The Oyster Beds','Compass Rose Corner','The Rope Walk','Mackerel Row at First Light','The Salt Store Steps','Low Tide at Gull Pier','The Chart Seller Stall','Anchor Chain Corner','The Morning Catch Scales','Beacon Keeper Cottage','The Net Loft Window','Harbor Master Door','The Fishwife Steps','Gull Feather Alley','The Brine Barrel Yard','Lantern Oil Store','The Mussel Beds at Dawn','Sailcloth Drying Green','The Harbor Bell Tower','Crab Basket Corner','The Tide Gauge Wall','Ropewalk End','The Herring Girls Bench','Oyster Shucking Shed','The Compass Maker Shop','Low Water Causeway','The Salt Pan Edge','Anchor Smith Forge','The Morning Ferry Queue','Beacon Oil Room','The Net Store Attic','Harbor Master Garden'],sky:['#f7c873','#f2a65a','#7fb5b5'],far:'#5b7f8c',ground:'#8a5a3b',water:'#2e7f86',accent:'#ffd166',props:['boat','lantern','crate','barrel','flag','gull','sign','cat','bucket','rope','fish','lamp','kite','camera'],signs:['FISH','PIER 9','OPEN','CRABS','TEA']},
 {name:'Night Market',short:'Market',scenes:['Lantern Row After Rain','The Noodle Stalls','Paper Umbrella Lane','The Sweet Sellers','Rain Barrel Corner','The Tea House Steps','Festival String Court','The Night Bazaar Gate','The Dumpling Steam Court','Moon Gate Alley','The Paper Kite Stall','Sesame Cake Corner','The Lantern Repair Bench','Ginger Soup Corner','The Ribbon Seller Row','Midnight Flower Stalls','The Paper Fan Court','Soy Sauce Alley','The Fortune Teller Tent','Steamed Bun Steps','The Paper Lantern Workshop','Chili Oil Corner','The Night Flower Seller','Umbrella Menders Row','The Sweet Soup Stall','Festival Drum Court','The Jade Trinket Lane','Mooncake Window','The Tea Brick Store','Rain Gutter Alley','The Puppet Theatre Steps','Sesame Oil Press','The Lantern Painters Bench','Ginger Candy Corner','The Ribbon Dyers Yard','Midnight Noodle Queue','The Paper Fan Workshop','Soy Sauce Jar Row','The Fortune Stick Temple','Steamed Dumpling Basket Row'],sky:['#2b2a5e','#4a3a78','#8a4a6b'],far:'#241f45',ground:'#4a3350',water:'#3a5a7c',accent:'#ffb703',props:['lantern','stall','sign','cat','plant','flag','crate','lamp','umbrella','bowl','bird','barrel','teapot','kite'],signs:['NOODLES','LANTERN','OPEN','SWEETS','TEA']},
 {name:'Conservatory',short:'Glasshouse',scenes:['The Glasshouse at Noon','The Orchid Gallery','Fern Grotto','The Seed Library','Mist House Corner','The Butterfly Dome','Potting Bench Row','The Old Orangery','The Cactus Court','Rain Chain Terrace','The Moss Stair','Citrus House Nook','The Palm House Arcade','Water Lily Basin','The Herb Spiral','Glass Roof Rain','The Fern Collector Desk','Bamboo Screen Walk','The Pollinator Corner','Winter Garden Steps','The Orchid Mist Bench','Fern Shadow Walk','The Seed Packet Library','Mist Nozzle Corner','The Butterfly Feeding Table','Potting Soil Shed','The Old Orangery Steps','The Cactus Flower Court','Rain Chain Basin','The Moss Covered Stair','Citrus Blossom Nook','The Palm Frond Arcade','Water Lily Bridge','The Herb Drying Spiral','Glass Roof Drips','The Fern Press Desk','Bamboo Water Wheel','The Pollinator Hotel','Winter Jasmine Steps','The Glasshouse Potting Shed'],sky:['#a9dfba','#63b57e','#357a52'],far:'#24513a',ground:'#4c6b3a',water:'#4a9a8c',accent:'#ffe08a',props:['plant','bird','pot','sign','lamp','butterfly','crate','cat','flower','bench','flag','bucket','teapot','camera'],signs:['ORCHIDS','FERNS','OPEN','SEEDS','MIST']},
 {name:'Night Train',short:'Train',scenes:['Platform Nine, Last Train','The Ticket Hall','Luggage Trolley Bay','The Station Cafe','Signal Box Steps','The Night Mail Van','Bench Row, Track Two','The Departures Board','The Clock Tower Steps','Parcel Office Window','The Velvet Waiting Room','Trackside Tea Trolley','The Porters Rest Bench','Signal Lamp Store','The Sleeper Car Window','Lost Property Office','The Dining Car Steps','Steam Cloud Platform','The Conductors Cabin','Midnight Post Sacks','The Ticket Punch Office','Luggage Label Bay','The Station Tea Urn','Signal Lamp Steps','The Night Mail Sorting Van','Bench Row, Track Five','The Departures Flap Board','The Clock Winder Steps','Parcel String Window','The Velvet Curtain Waiting Room','Trackside Soup Trolley','The Porters Lantern Rest','Signal Box Garden','The Sleeper Berth Window','Lost Umbrella Office','The Dining Car Pantry','Steam Whistle Platform','The Conductors Log Cabin','Midnight Newspaper Sacks','The Last Train Lantern'],sky:['#1d2a4a','#31456e','#6b7fa3'],far:'#16203a',ground:'#3d3a4a',water:'#2a4a6b',accent:'#ffd166',props:['lamp','sign','crate','cat','clock','bench','flag','suitcase','plant','bird','lantern','barrel','camera','teapot'],signs:['TRACK 9','TICKETS','DEPARTS','CAFE','LUGGAGE']},
 {name:'Coral Reef',short:'Reef',scenes:['The Sunken Shell Market','Pearl Divers Reef','The Turtle Garden','Anchor Graveyard','Coral Arch Market','The Jellyfish Drift','Shell Collector Cove','The Sunken Chest','The Seahorse Nursery','Kelp Forest Gate','The Sand Dollar Bank','Octopus Reading Nook','The Starfish Steps','Eel Garden Gate','The Pearl Oyster Beds','Sunken Bell Tower','The Crab Market Stall','Anemone Alley','The Diver Trail Marker','Moon Jelly Lagoon','The Sunken Market Scales','Pearl Stringing Reef','The Turtle Nest Garden','Anchor Chain Graveyard','Coral Branch Market','The Jellyfish Bell Drift','Shell Polishing Cove','The Sunken Coin Chest','The Seahorse Hiding Nursery','Kelp Curtain Gate','The Sand Dollar Counting Bank','Octopus Ink Nook','The Starfish Lantern Steps','Eel Grass Gate','The Pearl Sorting Beds','Sunken Chapel Tower','The Crab Shell Stall','Anemone Bloom Alley','The Diver Rope Marker','Moonlit Pearl Lagoon'],sky:['#7fd4e8','#3a9ac4','#1668a0'],far:'#0f4a78',ground:'#e8d8a8',water:'#1a7fae',accent:'#ffb703',props:['fish','shell','coral','star','turtle','chest','plant','jelly','crab','sign','anchor','pearl','camera','kite'],signs:['SHELLS','PEARLS','OPEN','CORAL','TIDE']},
 {name:'Snow Village',short:'Snow',scenes:['First Snow on Baker Street','The Cocoa Stall','Bookshop Corner','Sled Hill Steps','The Village Inn Yard','Pine Lantern Lane','The Frozen Fountain','Market Square in Snow','The Ice Skate Pond','Gingerbread Row','The Post Box Corner','Lantern Sled Depot','The Toboggan Repair Shed','Candlelit Book Nook','The Frozen Mill Wheel','Pine Cone Market','The Skating Teachers Bench','Snow Lantern Steps','The Winter Post Office','Hot Chestnut Corner','First Snow on Miller Street','The Cocoa Tin Stall','Bookshop Window Corner','Sled Wax Hill Steps','The Village Inn Stable Yard','Pine Cone Lantern Lane','The Frozen Pump Fountain','Market Square Snowdrifts','The Ice Skate Sharpening Pond','Gingerbread Bakery Row','The Post Box in Snow','Lantern Sled Stable','The Toboggan Wax Shed','Candlelit Poetry Nook','The Frozen Waterwheel','Pine Resin Market','The Skating Teachers Hut','Snow Lantern Alley','The Winter Post Sorting Office','Hot Cocoa Lantern Corner'],sky:['#cfe4f5','#9fc2e0','#6b93b8'],far:'#5a7a9c',ground:'#eef4fa',water:'#7fb0cc',accent:'#e4572e',props:['tree','lamp','sign','cat','sled','crate','snowman','flag','plant','bird','barrel','lantern','teapot','camera'],signs:['BAKERY','OPEN','COCOA','BOOKS','INN']},
 {name:'Autumn Orchard',short:'Orchard',scenes:['The Apple Rows at Dusk','Cider Press Corner','The Pear Tree Bench','Harvest Ladder Row','The Pumpkin Patch Gate','Orchard Bee Hives','The Windfall Basket Yard','Cider Barrel Steps','The Old Apple Store','Pear Blossom Lane','The Harvest Cart Track','Orchard Gate in Mist','The Cider House Window','Apple Picking Ladders','The Honey Stall Corner','Orchard Wall in Autumn','The Pear Store Steps','Harvest Festival Bunting','The Cider Orchard Path','Apple Barrel Row','The Orchard Cat Corner','Windfall Apple Steps','The Bee Keeper Bench','Orchard Lantern Lane','The Harvest Moon Gate','Cider Press in the Rain','The Apple Store Attic','Pear Tree Shade Bench','The Orchard Well Corner','Harvest Basket Steps','The Last Apple Tree','Orchard Dusk Lanterns'],sky:['#f6c177','#e88f5a','#a85b4a'],far:'#6b4232',ground:'#7a5a34',water:'#4a7a8c',accent:'#ffb703',props:['tree','crate','barrel','cat','bird','sign','bucket','flag','plant','lamp','bench','rope','kite','guitar'],signs:['APPLES','CIDER','OPEN','PIES','HONEY']},
 {name:'Desert Oasis',short:'Oasis',scenes:['The Palm Shade Well','Caravan Rest Corner','The Date Palm Grove','Oasis Market Steps','The Water Jar Row','Camel Saddle Corner','The Silk Tent Lane','Oasis Lantern Court','The Desert Rose Stall','Palm Shadow Bench','The Caravan Gate','Oasis Spring Steps','The Date Seller Row','Desert Night Camp','The Water Skin Corner','Oasis Palm Nursery','The Silk Merchant Tent','Caravan Lantern Row','The Oasis Tea Corner','Desert Star Camp','The Palm Frond Shelter','Oasis Bucket Steps','The Date Harvest Yard','Caravan Drum Corner','The Oasis Mirror Pool','Desert Dawn Tents','The Palm Grove Path','Oasis Spice Stall','The Water Bearer Steps','Caravan Moon Gate','The Oasis Cat Corner','Desert Lantern Dunes'],sky:['#f9d976','#f2a65a','#c96f4a'],far:'#8a5a3b',ground:'#e8c88a',water:'#2e9a8c',accent:'#e4572e',props:['palm','tent','barrel','bucket','sign','cat','bird','crate','flag','lamp','pot','cactus','guitar','kite'],signs:['OASIS','WATER','OPEN','DATES','SILK']},
 {name:'Bamboo Grove',short:'Bamboo',scenes:['The Bamboo Path at Dawn','Tea House in the Grove','The Stone Lantern Row','Bamboo Shoot Corner','The Grove Pond Steps','Mushroom Hollow','The Bamboo Bridge','Tea Ceremony Corner','The Grove Cat Bench','Bamboo Wind Chimes','The Misty Grove Gate','Stone Basin Corner','The Bamboo Nursery','Grove Butterfly Court','The Tea Seller Steps','Bamboo Fence Lane','The Grove Well Corner','Mushroom Ring Clearing','The Bamboo Tea Stall','Grove Lantern Path','The Stone Turtle Pond','Bamboo Basket Corner','The Grove Rain Shelter','Tea Garden Steps','The Bamboo Grove Shrine','Mushroom Seller Row','The Grove Mist Bench','Bamboo Water Wheel','The Tea House Window','Grove Firefly Corner','The Bamboo Cat Path','Mist Over the Grove Pond'],sky:['#b8e0c8','#6fb58a','#3a7a5c'],far:'#24513a',ground:'#5a7a4a',water:'#4a9a8c',accent:'#ffe08a',props:['plant','mushroom','sign','cat','bird','bucket','lamp','bench','flag','butterfly','pot','bowl','teapot','guitar'],signs:['BAMBOO','TEA','OPEN','MIST','POND']},
 {name:'Carnival Lights',short:'Carnival',scenes:['The Ferris Wheel Gate','Prize Stall Row','The Balloon Seller Corner','Carnival Drum Court','The Candy Floss Stall','Ticket Booth Lane','The Carousel Steps','Carnival Lantern Row','The Strongman Corner','Balloon Arch Gate','The Prize Wheel Court','Carnival Cat Alley','The Popcorn Stall','Drum Parade Corner','The Carnival Mirror Maze','Ticket Stub Corner','The Ferris Wheel Dusk','Candy Apple Row','The Carnival Game Booths','Balloon Seller Steps','The Prize Tent Lane','Carnival String Lights','The Carousel Horse Row','Drum Circle Corner','The Carnival Tea Stall','Balloon Arch Dusk','The Prize Lantern Court','Carnival Mask Stall','The Ticket Office Steps','Ferris Wheel Lanterns','The Carnival Closing Parade','Last Ride at Midnight'],sky:['#3a2a6b','#7b3a6b','#e86a92'],far:'#2a1f4a',ground:'#4a3350',water:'#3a5a7c',accent:'#ffd166',props:['tent','flag','sign','cat','balloon','drum','crate','lamp','stall','bird','bucket','umbrella','guitar','camera'],signs:['RIDES','PRIZES','OPEN','CANDY','TICKETS']},
 {name:'Observatory Library',short:'Library',scenes:['The Star Chart Room','Moon Telescope Corner','The Map Library Steps','Observatory Cat Bench','The Comet Reading Room','Globe and Atlas Corner','The Night Sky Library','Telescope Dome Steps','The Astronomer Desk','Moon Phase Chart Wall','The Library Lantern Row','Star Atlas Corner','The Observatory Garden','Comet Watch Balcony','The Map Seller Steps','Library Clock Corner','The Telescope Repair Bench','Moon Garden Library','The Star Catalogue Room','Observatory Tea Corner','The Globe Collection','Night Reader Bench','The Comet Chart Steps','Library Cat Window','The Observatory Dome','Star Map Seller Row','The Moon Clock Corner','Library Lantern Steps','The Astronomer Garden','Telescope Night Watch','The Last Star Chart','Observatory Dawn Library'],sky:['#2b3a6b','#4a5a8c','#8aa0c4'],far:'#1d2a4a',ground:'#5a4a3a',water:'#2a4a6b',accent:'#ffe9a8',props:['book','clock','sign','cat','lamp','bench','crate','plant','butterfly','globe','suitcase','lantern','camera','kite'],signs:['BOOKS','STARS','OPEN','MAPS','QUIET']},
 {name:'Volcano Springs',short:'Springs',scenes:['The Hot Spring Steps','Steam Bath Corner','The Volcano View Terrace','Spring Lantern Row','The Ash Garden Gate','Hot Stone Bath Corner','The Steam Tea Stall','Volcano Cat Bench','The Spring Bucket Row','Ash Blossom Lane','The Hot Spring Market','Steam Lantern Court','The Volcano Path Steps','Spring Water Seller','The Ash Garden Bench','Hot Bath Lanterns','The Steam Mushroom Hollow','Volcano Dawn Terrace','The Spring Gate Corner','Ash Lantern Lane','The Hot Spring Tea House','Steam Bath Steps','The Volcano Garden','Spring Cat Corner','The Ash Market Row','Hot Stone Steps','The Steam Garden Gate','Volcano Night Springs','The Spring Lantern Path','Ash Blossom Steps','The Last Hot Spring','Volcano Moon Baths'],sky:['#e88f6b','#c45a4a','#6b3a4a'],far:'#4a2a32',ground:'#6b4a3a',water:'#4ab5c4',accent:'#ffb703',props:['plant','bucket','barrel','sign','cat','bird','crate','lamp','flag','pot','mushroom','tent','teapot','guitar'],signs:['SPRINGS','STEAM','OPEN','BATHS','ASH']},
 {name:'Waterfall Grotto',short:'Falls',scenes:['The Falls at First Mist','Rainbow Pool Steps','The Fern Cliff Market','Waterfall Lantern Row','The Mist Tea Stall','Grotto Shell Corner','The Cascade Bridge','Falls Keeper Cottage','The Spray Garden','Rain Chain Grotto','The Pool of Echoes','Waterfall Cat Bench','The Mist Bell Steps','Cascade Flower Stall','The Grotto Reading Nook','Falls Market After Rain','The Rainbow Mist Gate','Waterfall Basket Row','The Cliff Fern Nursery','Mist Lantern Court','The Echo Pool Market','Waterfall Tea Corner','The Grotto Bell Tower','Cascade Lantern Steps','The Falls Post Box','Rainbow Spray Alley','The Mist Garden Bench','Waterfall Umbrella Row','The Grotto Cat Corner','Cascade Dawn Market','The Last Mist Lantern','Waterfall Moon Pool'],sky:['#b8e6e0','#5ab5b0','#2a7a8c'],far:'#1d5a6b',ground:'#4a7a5c',water:'#2e9ab5',accent:'#ffe08a',props:['plant','umbrella','bucket','sign','cat','bird','flower','lamp','crate','butterfly','pot','flag','teapot','kite'],signs:['FALLS','MIST','OPEN','POOL','TEA']},
 {name:'Aurora Tundra',short:'Aurora',scenes:['Aurora Over the Ice Lake','The Reindeer Lantern Row','Ice Fisher Cottage','The Aurora Watch Bench','Frozen River Market','The Star Ice Steps','Tundra Tea Tent','Aurora Cat Corner','The Ice Lantern Court','Frozen Waterfall Gate','The Aurora Post Office','Ice Skate Rental Row','The Tundra Book Tent','Aurora Soup Stall','The Ice Bell Tower','Frozen Lake Lanterns','The Aurora Market Gate','Tundra Drum Corner','The Ice Crystal Stall','Aurora Reading Tent','The Frozen River Bridge','Ice Lantern Workshop','The Aurora Tea Corner','Tundra Cat Bench','The Ice Market Steps','Aurora Dawn Watch','The Frozen Fountain Court','Ice Crystal Lantern Row','The Aurora Basket Stall','Tundra Moon Market','The Last Aurora Lantern','Aurora Over the Village'],sky:['#14264a','#2a4a6b','#3a7a6b'],far:'#1d3550',ground:'#d8e8f2',water:'#5a9ab5',accent:'#7fe0a8',props:['tree','lamp','sign','cat','sled','crate','snowman','flag','tent','bird','barrel','lantern','camera','drum'],signs:['AURORA','ICE','OPEN','TEA','STARS']},
 {name:'Jungle Temple',short:'Temple',scenes:['The Vine Covered Steps','Temple Market at Dawn','The Stone Elephant Court','Jungle Lantern Row','The Temple Tea Stall','Moss Stone Corner','The Idol Garden Gate','Temple Cat Bench','The Vine Bridge Market','Stone Lantern Court','The Temple Basket Row','Jungle Flower Stall','The Moss Bell Tower','Temple Rain Steps','The Stone Map Corner','Jungle Drum Court','The Temple Fruit Market','Vine Lantern Alley','The Stone Turtle Steps','Temple Umbrella Row','The Jungle Book Stall','Moss Lantern Court','The Temple Well Corner','Stone Flower Market','The Vine Gate Steps','Temple Dawn Lanterns','The Jungle Cat Corner','Stone Bell Market','The Temple Tea Garden','Vine Covered Market','The Last Temple Lantern','Jungle Temple Moonrise'],sky:['#f2d492','#d98a4a','#7a9a4a'],far:'#4a5a32',ground:'#6b7a42',water:'#3a8a7a',accent:'#ffd166',props:['plant','mushroom','sign','cat','bird','bucket','lamp','bench','flag','butterfly','pot','bowl','guitar','camera'],signs:['TEMPLE','VINES','OPEN','STONE','TEA']},
 {name:'Crystal Cavern',short:'Cavern',scenes:['The Crystal Gate','Cavern Lantern Market','The Amethyst Pool','Crystal Cat Corner','The Echo Chamber Steps','Cavern Tea Stall','The Quartz Garden','Crystal Basket Row','The Underground River','Cavern Bell Court','The Crystal Reading Nook','Amethyst Lantern Row','The Cavern Market Gate','Crystal Flower Stall','The Echo Pool Steps','Cavern Drum Corner','The Quartz Tea Corner','Crystal Umbrella Row','The Cavern Post Box','Amethyst Market Steps','The Crystal Well','Cavern Lantern Court','The Quartz Cat Bench','Crystal Dawn Market','The Underground Lanterns','Cavern Crystal Bridge','The Amethyst Tea Stall','Crystal Echo Alley','The Cavern Book Corner','Quartz Lantern Steps','The Last Crystal Lantern','Crystal Cavern Moon Pool'],sky:['#3a2a5e','#5a3a7a','#8a5a9c'],far:'#2a1f45',ground:'#5a4a6b',water:'#4ab5c4',accent:'#e8a8ff',props:['lamp','sign','cat','crate','plant','butterfly','mushroom','bucket','flag','pot','globe','lantern','camera','kite'],signs:['CRYSTAL','ECHO','OPEN','QUARTZ','TEA']},
 {name:'Mangrove Boardwalk',short:'Mangrove',scenes:['The Root Arch','Heron Perch at Low Water','Crab Nursery','Boardwalk Bend','Mudflat Market','Lantern Jetty','Oyster Roots','The Tide Channel','Root Cathedral','Ferry Landing','Salt Creek Bridge','Mangrove Bell','Mudskipper Bank','Canopy Gap','Low Tide Steps','Boardwalk Tea Stall','The Heron Market','Root Arch in Mist','Crab Pots Among Roots','The Boardwalk Lanterns','Mudflat at Dawn','The Oyster Seller','Tide Channel Ferry','Roots of the Old Tree','The Jetty Cat','Mangrove Honey Stall','The Salt Creek Market','Boardwalk After Rain','The Heron Nursery','Lanterns on the Roots','The Last Ferry','Mangrove Moonrise'],sky:['#f2c98a','#7fb59a','#2e6b6b'],far:'#1d4a44',ground:'#5a6b42',water:'#2e8a8c',accent:'#ffd166',props:['boat','lantern','sign','cat','bird','crate','bucket','flag','plant','fish','bridge','camera','kite','rope'],signs:['MANGROVE','ROOTS','OPEN','TIDE','CRABS']},
 {name:'Clockwork Arcade',short:'Clockwork',scenes:['The Gear Hall','Pendulum Court','Spring Winder Row','Brass Arcade','Chime Tower Steps','Escapement Alley','Clockmaker Bench','Tower Bell Loft','Minute Hand Market','Cogwheel Bridge','Alarm Clock Stall','Mainspring Corner','Hourglass Court','Ticking Gallery','Brass Key Row','Midnight Chime','The Winder\'s Window','Gear Teeth Alley','The Pendulum Market','Clockwork Cat Corner','The Bell Founder Yard','Spring Barrel Steps','The Arcade Lanterns','Cog and Cam Court','The Hour Hand Gate','Ticking Tea Stall','The Brass Pendulum','Gear Hall at Dusk','The Clockmaker\'s Cat','Escapement Market','The Last Chime','Clockwork Midnight'],sky:['#3a3a6b','#6b4a7a','#c98a5a'],far:'#241f45',ground:'#4a3a52',water:'#3a5a7c',accent:'#ffd166',props:['gear','clock','sign','lamp','cat','crate','flag','balloon','drum','camera','bench','suitcase','globe','kite'],signs:['CLOCKS','GEARS','OPEN','TICKETS','TIME']},
 {name:'Lavender Fields',short:'Lavender',scenes:['Lavender Rows','Windmill Hill','Bee Keeper Path','Drying Barn','Purple Horizon','Lavender Tea Stall','Harvest Basket Row','Field Lantern Lane','Scent Market','Lavender Oil Press','Stone Wall Bench','Bloom Festival','Lavender Cat','Dusk Field Path','Soap Maker Stall','Last Lavender Row','Rows After Rain','The Windmill Market','Lavender Honey Corner','Field of Bees','The Drying Shed Steps','Purple Dusk Market','Lavender Basket Gate','The Scent Seller','Rows in Bloom','Windmill Tea Corner','The Lavender Press Yard','Field Lantern Market','Bloom Seller Row','The Stone Wall Market','Lavender Moonrise','Harvest Festival Field'],sky:['#f6d8e8','#b58ac4','#7a6bb5'],far:'#5a4a7a',ground:'#7a8a5a',water:'#4a8a9a',accent:'#ffe9a8',props:['windmill','plant','flower','sign','cat','bird','bucket','crate','flag','bench','umbrella','teapot','kite','guitar'],signs:['LAVENDER','HONEY','OPEN','FIELDS','TEA']},
 {name:'Glacier Fjord',short:'Glacier',scenes:['Iceberg Landing','Fjord Market','Blue Ice Steps','Glacier Tea Hut','Frozen Waterfall','Ice Fisher Row','Calving Bay','Snow Bridge','Glacier Lantern Path','Ice Cave Mouth','Fjord Ferry Steps','Blue Crevasse','Ice Block Stall','Glacier Cat','Midnight Sun Dock','Last Iceberg','Fjord at Dawn','The Ice Market','Glacier View Terrace','Frozen Fjord Market','The Blue Ice Gate','Ice Fisher Lanterns','Calving Bay Market','The Snow Bridge Steps','Glacier Tea Market','Ice Cave Lanterns','The Fjord Cat Bench','Midnight Sun Market','Blue Hour Glacier','The Ice Seller Row','Fjord Moonrise','Glacier Dawn'],sky:['#d8ecf7','#8ab8d8','#4a7aa8'],far:'#2a4a6b',ground:'#cfe2ee',water:'#3a8ab5',accent:'#ffb703',props:['boat','sign','lamp','cat','tree','sled','crate','flag','lantern','bird','barrel','camera','bucket','rope'],signs:['GLACIER','ICE','OPEN','FIORD','TEA']},
 {name:'Rose Garden Maze',short:'Rose',scenes:['Rose Arch Gate','Fountain Court','Hedge Maze Heart','Climbing Rose Wall','Rose Tea Pavilion','Thornless Path','Garden Bench Row','Rose Petal Fountain','Maze Lantern Lane','Old Rose Nursery','Rose Window Hedge','Scent Garden Steps','Rose Cat Corner','Fountain Market','Dusk Rose Walk','Last Rose Arch','Maze Heart at Noon','The Rose Seller','Fountain of Petals','Hedge Maze Market','Rose Arch in Bloom','The Garden Cat','Petal Fountain Steps','Rose Tea Market','The Maze Gate','Climbing Roses at Dusk','Fountain Lantern Court','The Rose Nursery Row','Scent Garden Market','Rose Window at Dusk','The Last Fountain','Rose Garden Moonrise'],sky:['#f9d8d8','#e8a8b8','#8ab58a'],far:'#4a6b4a',ground:'#5a7a4a',water:'#4a9a8c',accent:'#ffd166',props:['fountain','flower','plant','sign','cat','bird','bench','pot','umbrella','bucket','flag','butterfly','teapot','camera'],signs:['ROSES','MAZE','OPEN','FOUNTAIN','TEA']},
 {name:'Sky Lantern Hill',short:'Lanterns',scenes:['Lantern Hill Gate','Wish Lantern Row','Hilltop Tea Stall','Lantern Workshop','Star Lantern Steps','Lantern Release Field','Moon Lantern Court','Hill Cat Bench','Lantern Painter Row','Festival String Path','Sky Wish Market','Lantern Repair Tent','Dusk Lantern Lane','Hilltop Drum Court','Last Lantern Stall','Midnight Wish Steps','Hill of Wishes','Lanterns Rising','The Wish Seller','Hilltop Lantern Market','Star Lantern Field','The Painter\'s Bench','Moonrise Lanterns','Festival Hill Gate','The Lantern Cat','Wish Field at Dusk','Hilltop Tea Market','Lantern String Court','The Release Field Steps','Sky Lantern Market','Last Wish Lantern','Midnight Lantern Hill'],sky:['#2b2a5e','#6b3a6b','#e88a6b'],far:'#241f45',ground:'#4a3a52',water:'#3a5a7c',accent:'#ffd166',props:['lantern','sign','cat','flag','kite','balloon','crate','bench','lamp','bird','bucket','drum','guitar','camera'],signs:['LANTERNS','SKY','OPEN','WISHES','TEA']},
 {name:'Mushroom Forest',short:'Mushroom',scenes:['Giant Cap Clearing','Spore Lantern Path','Mushroom Tea House','Fern Ring Court','Toadstool Market','Glow Cap Hollow','Mushroom Cat Bench','Forest Basket Row','Spore Print Stall','Old Cap Nursery','Mushroom Bridge','Dew Cap Corner','Forest Soup Stall','Cap Lantern Lane','Dusk Spore Drift','Last Giant Cap','Clearing at Dawn','The Mushroom Seller','Glow Hollow Market','Fern Ring Steps','Cap Market in Mist','The Forest Cat','Spore Drift Court','Mushroom Tea Market','The Old Cap Gate','Basket Row in the Forest','Dew Market Corner','Cap Lantern Market','The Soup Seller','Giant Cap at Dusk','Forest Moonrise','Mushroom Midnight'],sky:['#c8e0d8','#6b9a7a','#3a5a4a'],far:'#24402e',ground:'#5a6b42',water:'#4a8a7a',accent:'#ffb703',props:['mushroom','plant','sign','cat','bird','bucket','lamp','bench','flag','butterfly','pot','bowl','teapot','guitar'],signs:['MUSHROOM','FOREST','OPEN','SPORES','TEA']},
 {name:'Salt Flat Mirage',short:'Salt Flat',scenes:['Salt Polygon Field','Mirage Market','White Horizon','Salt Harvest Row','Mirage Tea Tent','Crystal Salt Steps','Salt Cat Corner','Mirror Flat Path','Salt Basket Stall','Dawn Mirage Court','Salt Lantern Lane','Brine Pool Edge','Salt Worker Bench','Mirage Ferry Post','Dusk Salt Field','Last Mirage','Polygons at Noon','The Salt Seller','Mirage of Water','White Flat Market','Crystal Salt Market','The Brine Pool Steps','Salt Harvest Gate','Mirror Sky Flat','The Mirage Cat','Salt Basket Market','Horizon of Salt','The Worker Lanterns','Dawn on the Flats','Mirage Market at Dusk','The Last Salt Row','Salt Flat Moonrise'],sky:['#f9e8c8','#f2b88a','#c98a7a'],far:'#8a6b52',ground:'#f2e8d8',water:'#7ab5c4',accent:'#e4572e',props:['tent','sign','cat','bird','bucket','crate','flag','lamp','pot','cactus','umbrella','camera','kite','guitar'],signs:['SALT','MIRAGE','OPEN','WATER','FLATS']},
 {name:'Firefly Marsh',short:'Firefly',scenes:['Firefly Bridge','Marsh Lantern Row','Reed Pond Steps','Glow Worm Bank','Marsh Tea Stall','Willow Shade Court','Firefly Cat Bench','Pond Lantern Path','Marsh Basket Market','Dusk Glow Gate','Reed Flute Corner','Marsh Boardwalk','Firefly Nursery','Pond Mirror Steps','Midnight Glow Row','Last Firefly','Bridge of Lights','The Marsh Seller','Glow Bank Market','Willow Court at Dusk','Reed Pond Market','The Firefly Cat','Boardwalk Lanterns','Marsh Tea Market','The Glow Gate Steps','Pond of Fireflies','Willow Shade Market','Dusk Marsh Market','The Lantern Reeds','Firefly Market Row','Last Glow Lantern','Marsh Moonrise'],sky:['#1d3a4a','#2a5a52','#6b9a6b'],far:'#16302a',ground:'#3a5a42',water:'#2e7a7a',accent:'#ffe98a',props:['lantern','plant','sign','cat','bird','bucket','bridge','flag','lamp','butterfly','pot','bowl','teapot','kite'],signs:['FIREFLY','MARSH','OPEN','GLOW','POND']},
 {name:'Ancient Aqueduct',short:'Aqueduct',scenes:['Great Arch Row','Water Channel Steps','Stone Arcade Market','Aqueduct Tea Stall','Fountain Basin Court','Arch Shadow Lane','Water Keeper Bench','Stone Channel Bridge','Aqueduct Cat','Old Sluice Gate','Arch Lantern Row','Water Jar Market','Aqueduct Garden','Dusk Arch Path','Stone Bell Tower','Last Arch','Arches at Dawn','The Water Seller','Stone Arcade Steps','Channel Market Row','The Keeper\'s Bench','Arch Market in Sun','Fountain Basin Steps','The Sluice Market','Garden Under Arches','Water Jar Row','The Bell Tower Steps','Dusk Aqueduct Market','Stone Channel Market','The Arch Cat Corner','Last Water Arch','Aqueduct Moonrise'],sky:['#f2d492','#d98a5a','#8a6b4a'],far:'#6b4a32',ground:'#8a7a52',water:'#3a9ab5',accent:'#ffd166',props:['bridge','sign','cat','bird','bucket','crate','flag','lamp','plant','pot','bench','barrel','camera','rope'],signs:['AQUEDUCT','WATER','OPEN','STONE','ARCHES']},
 {name:'Cherry Blossom Canal',short:'Cherry',scenes:['Blossom Canal Bridge','Petal Boat Landing','Cherry Tea House','Canal Lantern Row','Blossom Market Steps','Petal Drift Court','Cherry Cat Bench','Canal Umbrella Lane','Blossom Basket Stall','Old Cherry Gate','Petal Fountain','Canal Book Stall','Dusk Blossom Path','Blossom Ferry Steps','Cherry Garden Wall','Last Blossom','Canal of Petals','The Blossom Seller','Petal Boat Market','Cherry Tea Market','Bridge in Bloom','The Canal Cat','Lanterns on the Canal','Blossom Basket Market','The Old Cherry Steps','Petal Fountain Court','Dusk Canal Market','Cherry Garden Gate','The Ferry Lanterns','Blossom Market Row','Last Cherry Blossom','Canal Moonrise'],sky:['#f9e0e8','#e8a8c4','#8ab5c4'],far:'#6b4a5e',ground:'#7a8a6b',water:'#4a9ab5',accent:'#ffe9a8',props:['bridge','boat','sign','cat','bird','lantern','umbrella','flag','bench','plant','bucket','teapot','kite','camera'],signs:['CHERRY','BLOSSOM','OPEN','CANAL','TEA']},
 {name:'Sunflower Farm',short:'Sunflower',scenes:['Sunflower Rows','Barn Market Gate','Seed Press Corner','Farm Lantern Lane','Sunflower Tea Stall','Sunflower Cart Track','Field Cat Bench','Sunflower Maze Gate','Seed Basket Row','Old Barn Steps','Sunflower Oil Stall','Dusk Sunflower Path','Farm Well Corner','Sunflower Festival','Golden Hour Gate','Last Sunflower','Rows at Noon','The Seed Seller','Barn Market Row','Sunflower Honey Corner','Field of Gold','The Cart Track Steps','Maze of Sunflowers','Farm Tea Market','The Old Barn Market','Seed Press Market','Golden Field Gate','Dusk Farm Market','The Sunflower Cat','Festival Row at Dusk','Last Golden Row','Sunflower Moonrise'],sky:['#f9e08a','#f2b85a','#8ab55a'],far:'#6b5a2a',ground:'#8a7a3a',water:'#4a8a8c',accent:'#e4572e',props:['sunflower','tree','crate','barrel','sign','cat','bird','bucket','flag','bench','plant','windmill','kite','guitar'],signs:['SUNNY','SEEDS','OPEN','FARM','HONEY']},
 {name:'Velvet Theatre',short:'Theatre',scenes:['Velvet Curtain Gate','Marquee Light Row','Stage Door Alley','Prop Room Market','Theatre Tea Stall','Balcony Bench Court','Costume Rack Row','Footlight Steps','Theatre Cat','Ticket Window Lane','Orchestra Pit View','Backdrop Painter Stall','Intermission Court','Velvet Seat Row','Last Act Lanterns','Midnight Curtain Call','Marquee at Dusk','The Prop Seller','Stage Door Market','Velvet Tea Corner','Balcony Lantern Court','The Costume Market','Footlights at Midnight','Ticket Window Steps','The Backdrop Studio','Intermission Market','Velvet Curtain Steps','The Theatre Cat Corner','Last Act Market','Marquee Moonrise','Curtain Call Steps','Theatre Midnight'],sky:['#3a1f3a','#7a2a4a','#c45a6b'],far:'#241428',ground:'#4a2a3a',water:'#3a5a7c',accent:'#ffd166',props:['sign','lamp','cat','flag','drum','guitar','camera','suitcase','bench','crate','balloon','clock','teapot','kite'],signs:['THEATRE','VELVET','OPEN','STAGE','TICKETS']},
 {name:'Honeycomb Apiary',short:'Apiary',scenes:['Hive Row Gate','Honey Market Stall','Apiary Keeper Bench','Comb Press Corner','Apiary Tea Garden','Hive Lantern Lane','Honey Jar Row','Bee Meadow Path','Wax Candle Stall','Old Hive Nursery','Honey Cat Corner','Apiary Flower Court','Dusk Hive Walk','Honey Festival Gate','Bee Hotel Steps','Last Hive','Hives at Noon','The Honey Seller','Comb Market Row','Apiary Tea Market','Bee Meadow Market','The Keeper\'s Garden','Honey Jar Market','Wax Market Corner','The Old Hive Steps','Flower Court in Bloom','Dusk Apiary Market','Honey Festival Row','The Bee Hotel Garden','Last Honey Stall','Apiary Moonrise','Hive Midnight'],sky:['#f9e8a8','#f2c45a','#a8b55a'],far:'#6b5a2a',ground:'#7a8a4a',water:'#4a9a8c',accent:'#e4572e',props:['hive','flower','plant','sign','cat','bird','bucket','crate','flag','bench','pot','umbrella','teapot','kite'],signs:['HONEY','APIARY','OPEN','BEES','WAX']},
 {name:'Rainforest Canopy',short:'Canopy',scenes:['Canopy Bridge Gate','Treetop Market','Vine Ladder Row','Rain Leaf Court','Canopy Tea Platform','Orchid Branch Lane','Jungle Cat Bench','Mist Canopy Steps','Vine Basket Stall','Old Kapok Platform','Canopy Lantern Path','Rain Drum Court','Leaf Shelter Market','Dusk Canopy Walk','Firefly Branch Row','Last Canopy Bridge','Bridge in the Trees','The Treetop Seller','Vine Market Row','Canopy Tea Market','Orchid Branch Market','The Jungle Cat','Mist Platform Steps','Basket Stall in the Canopy','The Old Kapok Steps','Lantern Path in the Leaves','Rain Court Market','Dusk Treetop Market','The Leaf Shelter Steps','Firefly Canopy Row','Last Vine Bridge','Canopy Moonrise'],sky:['#b8e0c8','#4a9a6b','#1d5a44'],far:'#143a2a',ground:'#3a6b42',water:'#2e8a7a',accent:'#ffe98a',props:['bridge','plant','sign','cat','bird','butterfly','bucket','flag','lamp','mushroom','pot','bowl','guitar','camera'],signs:['CANOPY','JUNGLE','OPEN','MIST','VINES']},
 {name:'Starlight Vineyard',short:'Vineyard',scenes:['Vine Rows at Dusk','Barrel Cellar Gate','Grape Harvest Row','Pergola Tea Court','Star Lantern Lane','Vineyard Cat Bench','Press House Steps','Grape Basket Market','Old Vine Nursery','Vineyard Well','Dusk Harvest Path','Barrel Lantern Row','Vine Arch Gate','Starlight Tasting Court','Harvest Festival Row','Last Vine Row','Rows Under Stars','The Grape Seller','Cellar Gate Market','Pergola Lantern Court','Grape Basket Steps','The Vineyard Cat','Press House Market','Old Vine Market','Well Corner at Dusk','Dusk Vineyard Market','Barrel Row Lanterns','Vine Arch Market','Starlight Harvest','The Tasting Court Steps','Last Harvest Row','Vineyard Moonrise'],sky:['#2b2a5e','#6b4a7a','#a85a6b'],far:'#2a2438',ground:'#5a4a3a',water:'#3a5a7c',accent:'#ffd166',props:['barrel','crate','sign','cat','bird','lamp','bench','flag','bucket','plant','globe','lantern','guitar','teapot'],signs:['VINEYARD','GRAPES','OPEN','STARS','WINE']},
];
const PALETTE=['#e4572e','#f2a65a','#ffd166','#7fc98f','#2e9a8c','#3a7bd5','#7b5ea7','#e86a92','#f4f1de','#8a5a3b'];
// A flip is only fair on a prop whose silhouette visibly turns; a repaint
// only counts where the main colour covers a large part of the prop.
const FLIPPABLE=new Set(['boat','flag','gull','bird','cat','fish','stall','butterfly','sled','palm','tent','balloon','kite','camera','teapot','guitar','gear','windmill','sunflower','bridge','bowl','turtle','book','drum','globe','clock','plant','flower','coral','tree','mushroom']);
// a repaint only counts where the main colour covers most of the prop:
// on a flag, bird, lamp, rope, anchor, plant pot or pearl shell the
// painted area measured under 150 changed pixels — a rumour, not a find
const COLOUR_BAN=new Set(['snowman','clock','flag','bird','gull','lamp','rope','anchor','plant','flower','coral','pearl','sled']);
function colourDist(a,b){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
 return Math.hypot((x>>16)-(y>>16),((x>>8)&255)-((y>>8)&255),(x&255)-(y&255));}
// differences per chapter: 16 in Harbor Dawn rising to 30 in Starlight
// Vineyard, 736 a full set of chapters, 23,552 across 1,024 scenes —
// an average of exactly 23 fair differences a scene
const chapterDiffCount=ch=>16+Math.round(ch*14/31);
// Eight composition archetypes, one signature layout per chapter
// (chapter % 8), mirrored and phase-shifted per scene so no two
// chapters stage their props the same way and no scene reads as a
// ruled 6x8 shelf: terraces, a great arc, diagonals, village
// clusters, a shoreline, a ring clearing, a perspective avenue and
// open scatter. Foreground props stand larger and lower, background
// props smaller and higher, with hero props breaking the rhythm.
const LAYOUTS=['terraces','arc','diagonal','clusters','shore','ring','avenue','scatter'];
function layoutSlot(layout,i,variant,r){
 const col=i%8,row=Math.floor(i/8),t=i/47,mirror=variant%2?-1:1,phase=(variant%5)/5;
 let x=0.068+col*0.1235,y=0.375+row*0.098;
 if(layout===1){ // arc: rows bow like a harbour crescent
  y=0.40+row*0.088+Math.sin((col/7)*Math.PI)*(0.055-row*0.006);
  x=0.07+col*0.123+Math.sin(row*1.3+phase*3)*0.012;
 }else if(layout===2){ // diagonal: bands sweep corner to corner
  x=0.065+col*0.124;
  y=0.36+row*0.082+mirror*(col-3.5)*0.017;
 }else if(layout===3){ // clusters: six village knots of eight props
  const cl=Math.floor(i/8),k=i%8;
  const cx=0.16+(cl%3)*0.34+(variant%3)*0.02,cy=0.46+Math.floor(cl/3)*0.34;
  const a=k/8*Math.PI*2+phase*2;
  x=cx+Math.cos(a)*(0.055+(k%3)*0.035);
  y=cy+Math.sin(a)*(0.055+(k%2)*0.045);
 }else if(layout===4){ // shore: sparse horizon, dense foreground
  x=0.06+((i*0.618+phase)%1)*0.88;
  y=0.37+Math.pow(t,0.72)*0.5;
 }else if(layout===5){ // ring: a clearing ringed by props, heart inside
  if(i<32){const a=i/32*Math.PI*2+phase;
   x=0.5+Math.cos(a)*0.40;y=0.63+Math.sin(a)*0.235;}
  else{const a=(i-32)/16*Math.PI*2+phase+0.4;
   x=0.5+Math.cos(a)*0.21;y=0.63+Math.sin(a)*0.125;}
 }else if(layout===6){ // avenue: perspective columns converging centre
  const side=col<4?-1:1,depth=row/5;
  x=0.5+side*(0.07+Math.abs(col-3.5)*0.085)*(0.55+depth*0.62);
  y=0.38+depth*0.48+((col%2)?0.018:-0.01);
 }else if(layout===7){ // scatter: golden-ratio open ground
  x=0.06+((i*0.6180339+phase*0.37)%1)*0.88;
  y=0.37+((i*0.7548777+phase*0.53)%1)*0.5;
 }
 if(mirror<0&&(layout===1||layout===3||layout===6))x=1-x;
 return {x:Math.min(0.945,Math.max(0.055,x)),y:Math.min(0.885,Math.max(0.355,y))};
}
function makeScene(chapter,variant){
 const ch=CHAPTERS[chapter],r=rng(1000+chapter*97+variant*131);
 const layout=chapter%8;
 const objs=[];
 const extras=ch.props.filter(p=>p!=='sign');
 for(let i=extras.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[extras[i],extras[j]]=[extras[j],extras[i]];}
 const bag=[...ch.props,...ch.props,...ch.props,...extras.slice(0,6)];
 for(let i=bag.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
 const centreDist=(ax,ay,bx,by)=>Math.hypot((ax-bx)*602,(ay-by)*440);
 // three hero props a scene stand a quarter larger than their
 // neighbours — a landmark rhythm inside the picture, never a sign
 const heroes=new Set();
 while(heroes.size<3){const hi=Math.floor(r()*48);if(bag[hi]!=='sign')heroes.add(hi);}
 for(let i=0;i<48;i++){
  const type=bag[i],slot=layoutSlot(layout,i,variant,r);
  let best=null;
  for(let attempt=0;attempt<(type==="sign"?260:90);attempt++){
   const spread=0.045+Math.floor(attempt/15)*0.04;
   const x=Math.min(0.945,Math.max(0.055,slot.x+(r()-0.5)*spread*1.9));
   const y=Math.min(0.885,Math.max(0.355,slot.y+(r()-0.5)*spread*1.15));
   const minD=objs.length?Math.min(...objs.map(o=>centreDist(x,y,o.x,o.y))):999;
   // sign boards are 96px wide and drawn last: two signs 37px apart
   // meant one board buried the other's word change entirely
   const signD=type==='sign'
    ?Math.min(999,...objs.filter(o=>o.type==='sign').map(o=>centreDist(x,y,o.x,o.y))):999;
   const score=type==="sign"?Math.min(signD,130)*2+Math.min(minD,50):minD;
   if(!best||score>best.score)best={x,y,minD,score};
   if(minD>=44&&signD>=108)break;
  }
  const depth=(best.y-0.34)/0.56; // 0 horizon .. 1 foreground
  const row=Math.min(5,Math.max(0,Math.floor(depth*6)));
  // every prop carries its own silhouette variant and pose: six
  // variants and four poses per type, non-uniform squash/stretch and
  // a lean, so the same cast never stamps the same shape twice.
  // Signs stay near-true so their lettering is always readable.
  const isSign=type==='sign';
  objs.push({type,x:best.x,y:best.y,row,layout,
   s:(0.52+depth*0.5)*(0.85+r()*0.35)*(heroes.has(i)?1.22:1),
   rot:(r()-0.5)*(isSign?0.05:0.3),
   sx:isSign?0.95+r()*0.1:0.8+r()*0.44,
   sy:isSign?0.96+r()*0.08:0.84+r()*0.36,
   lean:isSign?0:(r()-0.5)*0.26,
   v:Math.floor(r()*6),pose:Math.floor(r()*4),
   layer:depth<0.34?0:depth<0.72?1:2,hero:heroes.has(i),
   c:pick(r,PALETTE),
   c2:r()<0.42?pick(r,[ch.accent,ch.sky[0],ch.sky[2],ch.far]):pick(r,PALETTE),
   flip:r()<0.5,sign:pick(r,ch.signs),seed:Math.floor(r()*1e6)});
 }
 const signWords=[...ch.signs];
 for(let i=signWords.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[signWords[i],signWords[j]]=[signWords[j],signWords[i]];}
 let signWordI=0;
 objs.forEach(o=>{if(o.type==='sign')o.sign=signWords[signWordI++%signWords.length];});
 // fair diffs on distinct objects, every kind guaranteed visible;
 // later chapters hide more: 16 in Harbor Dawn up to 30 in Starlight
 // Vineyard, so depth is 32 scenes a chapter, 1,024 scenes and
 // 23,552 differences in all
 const idx=[...objs.keys()];for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]];}
 // the kind mix varies per scene (seeded) and stays balanced: one or
 // two sign-text changes (only three sign boards stand in a scene),
 // the other six kinds cycling in shuffled order, so no kind dominates
 // and players cannot learn a fixed recipe
 const nDiff=chapterDiffCount(chapter);
 const kinds=['sign'];
 if(r()<0.55)kinds.push('sign');
 const cycle=['colour','missing','added','moved','resized','flipped'];
 while(kinds.length<nDiff){
  const round=[...cycle];
  for(let i=round.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[round[i],round[j]]=[round[j],round[i]];}
  for(const k of round){if(kinds.length<nDiff)kinds.push(k);}
 }
 for(let i=kinds.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]];}
 const used=new Set(),chosen=[];
 // where a moved prop or extra copy lands matters as much as that it
 // moved: search direction and step for a landing centre that clears
 // every other prop centre and every already chosen change in the
 // second picture, with a displacement big enough to see at a glance
 function landing(o,kind){
  let best=null;
  for(const sgn of[1,-1])for(let ax=0.04;ax<=0.071;ax+=0.005)
   for(let ay=kind==='added'?0.015:-0.06;ay<=(kind==='added'?0.051:-0.019);ay+=0.005){
    const dx=sgn*ax,dy=ay,lx=o.x+dx,ly=o.y+dy;
    if(lx<0.05||lx>0.95||ly<0.33||ly>0.905)continue;
    const disp=centreDist(lx,ly,o.x,o.y);
    if(disp<33||disp>54)continue;
    let minD=999;
    for(const q of objs){if(q===o)continue;minD=Math.min(minD,centreDist(lx,ly,q.x,q.y));}
    for(const d of chosen){const q=diffPos(d,1);minD=Math.min(minD,centreDist(lx,ly,q.x,q.y));}
    const score=minD-Math.abs(disp-43)*0.35;
    if(!best||score>best.score)best={dx,dy,minD,disp,score};
   }
  return best;
 }
 // assign hardest first — sign words claim sign boards before a
 // wash-away can take them, moves claim clear landings before the
 // easy kinds fill the scene — then shuffle, so marker numbers and
 // the evidence log never reveal the assignment order. A kind that
 // cannot be shown fairly downgrades; it never lands on a prop that
 // cannot display it (a sign word on a pot was an invisible diff).
 const priority={sign:0,moved:1,added:1,flipped:2,colour:2,resized:3,missing:3};
 const order=kinds.map((k,i)=>[priority[k],i,k]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const diffs=[];
 for(const[,,kind0]of order){
  let kind=kind0,land=null,oi;
  const canShow=(o,k)=>{
   if(k==='sign')return o.type==='sign';
   if(k==='missing')return true;
   if(o.type==='sign')return false;
   if(k==='flipped')return FLIPPABLE.has(o.type)&&(!['butterfly','stall'].includes(o.type)||colourDist(o.c,o.c2)>80);
   if(k==='colour')return !COLOUR_BAN.has(o.type)&&PALETTE.some(c=>colourDist(c,o.c)>190);
   if(k==='resized')return o.type!=='flag'; // a swelled pennant is a rumour
   if(k==='moved'||k==='added'){land=landing(o,k);return land&&land.minD>=30;}
   return true;};
  oi=idx.find(i=>!used.has(i)&&canShow(objs[i],kind));
  if(oi===undefined&&(kind==='moved'||kind==='added'))
   oi=idx.find(i=>{if(used.has(i)||objs[i].type==='sign')return false;
    land=landing(objs[i],kind);return land&&land.minD>=22;});
  if(oi===undefined){ // downgrade the kind, never the fairness
   kind=kind==='sign'?'missing':'resized';
   oi=idx.find(i=>!used.has(i)&&canShow(objs[i],kind));
   if(oi===undefined){kind='missing';oi=idx.find(i=>!used.has(i));}}
  used.add(oi);const o=objs[oi];
  const d={oi,kind,x:o.x,y:o.y,r:0.055,found:false,label:''};
  if(kind==='colour'){const far=PALETTE.filter(c=>colourDist(c,o.c)>190);
   d.to=pick(r,far.length?far:PALETTE.filter(c=>c!==o.c));d.label=`${cap(o.type)} repainted`;}
  if(kind==='missing')d.label=`${cap(o.type)} washed away`;
  if(kind==='added'||kind==='moved'){
   if(!land||land.minD<18)land=landing(o,kind);
   d.dx=land.dx;d.dy=land.dy;
   d.label=kind==='added'?`Extra ${o.type}`:`${cap(o.type)} shifted`;}
  if(kind==='resized')d.label=`${cap(o.type)} swelled`;
  if(kind==='sign'){ // the replacement word is the one least like the
   // original — length and letters — so the change reads at a glance
   const scored=ch.signs.filter(w=>w!==o.sign).map(w=>[w,
    Math.abs(w.length-o.sign.length)*3
    +[...new Set(w)].filter(c=>!o.sign.includes(c)).length+r()*0.5]);
   d.to=scored.sort((a,b)=>b[1]-a[1])[0][0];
   d.label=`Sign: ${d.to}`;}
  if(kind==='flipped')d.label=`${cap(o.type)} turned`;
  chosen.push(d);diffs.push(d);
 }
 for(let i=diffs.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[diffs[i],diffs[j]]=[diffs[j],diffs[i]];}
 // guarantee one readable sign-text change per scene
 if(!diffs.some(d=>d.kind==='sign')){
  let d=diffs.find(d=>objs[d.oi].type==='sign');
  if(!d){const si=objs.findIndex((o,i)=>o.type==='sign'&&!diffs.some(x=>x.oi===i));
   if(si>=0){d=diffs[diffs.length-1];d.oi=si;d.x=objs[si].x;d.y=objs[si].y;delete d.dx;delete d.dy;}}
  if(d){const o=objs[d.oi];d.kind='sign';delete d.dx;delete d.dy;
   d.to=ch.signs.filter(x=>x!==o.sign)[0];d.label=`Sign: ${d.to}`;}}
 // identical evidence chips ("Bowl washed away" twice) read as a bug,
 // not as two finds: repeats say so, however many there are
 const seenLabels=new Set();
 diffs.forEach(d=>{while(seenLabels.has(d.label))d.label+=' again';seenLabels.add(d.label);});
 return {chapter,variant,ch,objs,diffs,layout,name:ch.scenes[variant]};
}
// Where a difference sits in each picture: the changed spot in the second
// picture (moved/extra copy), the same spot in the first.
function diffPos(d,side){return side===1&&(d.kind==='moved'||d.kind==='added')
 ?{x:d.x+d.dx,y:d.y+d.dy}:{x:d.x,y:d.y};}
const cap=s=>s[0].toUpperCase()+s.slice(1);
export { CHAPTERS, makeScene, diffPos, rng, chapterDiffCount, LAYOUTS };
