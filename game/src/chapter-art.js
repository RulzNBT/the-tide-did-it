// Unique chapter compositions for THE TIDE DID IT.
//
// The weakness this answers: every chapter was painted over the same
// terraced ground, the same receding ridges and the same corner
// foliage, so only the landmark strip and the palette told chapters
// apart and the picture read as one template re-coloured 32 times.
//
// Each chapter now owns a whole composition, hand-specified below:
//   motif  — one large free silhouette that belongs to the chapter
//            alone (a harbour wave, a glasshouse fern, a reef coral
//            fan, a clockwork gear…), painted big behind the landmark
//            layer and echoed cropped in the foreground corners;
//   curve  — the chapter's own horizon/ridge rhythm (frequency,
//            amplitude, phase, direction), so no two skylines or
//            ground contours repeat;
//   ground — the chapter's own ground material and mark-making
//            (pier planks, market cobbles, train rails, salt
//            polygons, honeycomb…), never the shared terrace bands;
//   path   — the chapter's own route through the picture (a pier
//            diagonal, converging rails, a spiral, a canal…);
//   light  — the chapter's own light position and temperature, used
//            for the sky rays, the grade and the vignette falloff.
//
// Everything here is seeded from chapter+variant only and painted
// identically into both pictures, so composition can never fake or
// hide a difference; the fair difference props stay on top, readable.
// Pure data — no canvas, no DOM — so the 32 compositions can be
// audited headlessly (every field unique across chapters).

// Free silhouettes in a unit box, drawn as smooth closed splines
// (fill) or open painted strokes (stroke). Points are hand-placed
// per motif; no motif is a scaled copy of another.
const SHAPES={
 wave:{mode:'fill',detail:'bands',pts:[[0.02,0.78],[0.1,0.52],[0.24,0.3],[0.42,0.14],[0.62,0.1],[0.78,0.2],[0.84,0.38],[0.74,0.34],[0.66,0.44],[0.7,0.6],[0.86,0.72],[0.98,0.8],[0.9,0.92],[0.5,0.98],[0.12,0.94]]},
 lantern:{mode:'fill',detail:'bands',pts:[[0.5,0.02],[0.62,0.1],[0.8,0.2],[0.92,0.42],[0.9,0.66],[0.76,0.86],[0.6,0.94],[0.5,0.98],[0.4,0.94],[0.24,0.86],[0.1,0.66],[0.08,0.42],[0.2,0.2],[0.38,0.1]]},
 fern:{mode:'stroke',detail:'veins',pts:[[0.5,0.98],[0.48,0.7],[0.52,0.42],[0.5,0.14],[0.58,0.03]]},
 train:{mode:'fill',detail:'bands',pts:[[0.04,0.62],[0.06,0.34],[0.18,0.24],[0.3,0.26],[0.34,0.12],[0.48,0.12],[0.52,0.26],[0.82,0.28],[0.94,0.4],[0.96,0.62],[0.88,0.72],[0.76,0.72],[0.72,0.62],[0.3,0.62],[0.26,0.72],[0.12,0.72]]},
 coral:{mode:'stroke',detail:'veins',pts:[[0.5,0.98],[0.48,0.66],[0.34,0.44],[0.16,0.3],[0.08,0.12]]},
 pine:{mode:'fill',detail:'bands',pts:[[0.5,0.02],[0.6,0.2],[0.54,0.2],[0.7,0.42],[0.6,0.42],[0.8,0.66],[0.62,0.66],[0.56,0.98],[0.44,0.98],[0.38,0.66],[0.2,0.66],[0.4,0.42],[0.3,0.42],[0.46,0.2],[0.4,0.2]]},
 appletree:{mode:'fill',detail:'dots',pts:[[0.44,0.98],[0.46,0.66],[0.3,0.58],[0.14,0.46],[0.16,0.28],[0.34,0.16],[0.52,0.08],[0.72,0.14],[0.88,0.3],[0.86,0.5],[0.7,0.6],[0.56,0.64],[0.56,0.98]]},
 palm:{mode:'stroke',detail:'veins',pts:[[0.38,0.98],[0.46,0.66],[0.58,0.4],[0.68,0.24]]},
 bamboo:{mode:'stroke',detail:'bands',pts:[[0.34,0.98],[0.36,0.66],[0.34,0.36],[0.38,0.04]]},
 ferris:{mode:'stroke',detail:'spokes',pts:[[0.5,0.06],[0.82,0.18],[0.94,0.5],[0.82,0.82],[0.5,0.94],[0.18,0.82],[0.06,0.5],[0.18,0.18],[0.5,0.06]]},
 telescope:{mode:'fill',detail:'bands',pts:[[0.08,0.78],[0.62,0.2],[0.78,0.06],[0.9,0.14],[0.42,0.62],[0.52,0.98],[0.4,0.98],[0.3,0.7],[0.18,0.98],[0.08,0.98],[0.16,0.66]]},
 volcano:{mode:'fill',detail:'bands',pts:[[0.02,0.96],[0.3,0.34],[0.42,0.16],[0.58,0.16],[0.7,0.34],[0.98,0.96],[0.7,0.9],[0.5,0.96],[0.28,0.9]]},
 waterfall:{mode:'stroke',detail:'bands',pts:[[0.3,0.02],[0.34,0.3],[0.3,0.58],[0.36,0.98]]},
 aurora:{mode:'stroke',detail:'bands',pts:[[0.02,0.3],[0.24,0.12],[0.46,0.3],[0.68,0.1],[0.98,0.26]]},
 temple:{mode:'fill',detail:'bands',pts:[[0.08,0.96],[0.12,0.78],[0.2,0.78],[0.24,0.6],[0.34,0.6],[0.38,0.42],[0.46,0.42],[0.5,0.18],[0.54,0.42],[0.62,0.42],[0.66,0.6],[0.76,0.6],[0.8,0.78],[0.88,0.78],[0.92,0.96]]},
 crystal:{mode:'fill',detail:'veins',pts:[[0.5,0.02],[0.66,0.3],[0.62,0.96],[0.38,0.96],[0.34,0.3]]},
 mangrove:{mode:'stroke',detail:'veins',pts:[[0.5,0.4],[0.42,0.66],[0.26,0.9],[0.08,0.98]]},
 gear:{mode:'stroke',detail:'spokes',pts:[[0.5,0.04],[0.62,0.14],[0.82,0.1],[0.86,0.3],[0.96,0.42],[0.88,0.58],[0.94,0.76],[0.76,0.82],[0.7,0.96],[0.54,0.88],[0.38,0.96],[0.3,0.8],[0.12,0.82],[0.14,0.64],[0.04,0.5],[0.14,0.36],[0.1,0.18],[0.28,0.16],[0.36,0.04]]},
 windmill:{mode:'fill',detail:'spokes',pts:[[0.4,0.98],[0.44,0.44],[0.36,0.34],[0.5,0.26],[0.64,0.34],[0.56,0.44],[0.6,0.98]]},
 iceberg:{mode:'fill',detail:'veins',pts:[[0.06,0.88],[0.2,0.5],[0.38,0.2],[0.52,0.42],[0.66,0.14],[0.84,0.48],[0.96,0.88],[0.7,0.96],[0.34,0.94]]},
 rose:{mode:'stroke',detail:'rings',pts:[[0.5,0.5],[0.66,0.38],[0.8,0.5],[0.72,0.68],[0.54,0.74],[0.4,0.62],[0.44,0.46],[0.58,0.42],[0.62,0.54],[0.54,0.62]]},
 skylant:{mode:'fill',detail:'dots',pts:[[0.34,0.06],[0.66,0.06],[0.78,0.3],[0.74,0.62],[0.6,0.8],[0.62,0.94],[0.38,0.94],[0.4,0.8],[0.26,0.62],[0.22,0.3]]},
 mushroom:{mode:'fill',detail:'dots',pts:[[0.08,0.44],[0.18,0.2],[0.4,0.08],[0.64,0.1],[0.84,0.24],[0.92,0.44],[0.72,0.5],[0.62,0.52],[0.64,0.96],[0.38,0.96],[0.38,0.52],[0.26,0.5]]},
 mirage:{mode:'fill',detail:'bands',pts:[[0.06,0.66],[0.24,0.44],[0.4,0.58],[0.52,0.36],[0.66,0.56],[0.82,0.42],[0.96,0.66],[0.84,0.78],[0.6,0.72],[0.4,0.8],[0.18,0.76]]},
 willow:{mode:'stroke',detail:'veins',pts:[[0.5,0.98],[0.5,0.62],[0.44,0.4],[0.3,0.24],[0.14,0.3]]},
 arch:{mode:'stroke',detail:'bands',pts:[[0.1,0.98],[0.12,0.5],[0.26,0.24],[0.5,0.14],[0.74,0.24],[0.88,0.5],[0.9,0.98]]},
 cherry:{mode:'fill',detail:'dots',pts:[[0.46,0.98],[0.48,0.64],[0.34,0.56],[0.16,0.5],[0.1,0.32],[0.26,0.16],[0.48,0.1],[0.7,0.14],[0.88,0.28],[0.9,0.46],[0.74,0.56],[0.58,0.6],[0.56,0.98]]},
 sunflower:{mode:'fill',detail:'rings',pts:[[0.5,0.04],[0.58,0.18],[0.74,0.12],[0.76,0.3],[0.92,0.34],[0.84,0.5],[0.94,0.62],[0.78,0.68],[0.8,0.84],[0.64,0.8],[0.56,0.94],[0.46,0.8],[0.3,0.88],[0.3,0.7],[0.14,0.68],[0.22,0.52],[0.08,0.4],[0.24,0.34],[0.24,0.16],[0.4,0.2]]},
 curtain:{mode:'fill',detail:'bands',pts:[[0.04,0.02],[0.2,0.1],[0.34,0.04],[0.5,0.12],[0.66,0.04],[0.8,0.1],[0.96,0.02],[0.92,0.98],[0.78,0.88],[0.64,0.98],[0.5,0.86],[0.36,0.98],[0.22,0.88],[0.08,0.98]]},
 hive:{mode:'fill',detail:'bands',pts:[[0.5,0.06],[0.72,0.16],[0.86,0.38],[0.84,0.64],[0.68,0.86],[0.5,0.96],[0.32,0.86],[0.16,0.64],[0.14,0.38],[0.28,0.16]]},
 canopy:{mode:'fill',detail:'veins',pts:[[0.06,0.5],[0.1,0.3],[0.3,0.16],[0.52,0.2],[0.7,0.08],[0.9,0.22],[0.96,0.44],[0.82,0.58],[0.62,0.52],[0.48,0.66],[0.3,0.58],[0.16,0.64]]},
 vine:{mode:'stroke',detail:'dots',pts:[[0.08,0.94],[0.24,0.66],[0.2,0.42],[0.4,0.26],[0.62,0.3],[0.78,0.14],[0.94,0.2]]},
};

// One composition per chapter, in CHAPTERS order. curve =
// [ridge frequency, ridge amplitude, phase, ground-contour slope];
// light = [x, y, temperature colour]; motifAt = [centre x, centre y,
// height as a fraction of panel height, tilt, alpha].
const CHAPTER_ART=[
 {motif:'wave',ground:'planks',path:'pier',curve:[3,0.5,0.1,0.35],light:[0.84,0.07,'#ffd9a0'],tint:'#2e7f86',motifAt:[0.24,0.2,0.62,-0.06,0.3]},
 {motif:'lantern',ground:'cobble',path:'alley',curve:[5,0.32,1.2,-0.2],light:[0.5,0.05,'#ffb703'],tint:'#8a4a6b',motifAt:[0.78,0.18,0.58,0.05,0.32]},
 {motif:'fern',ground:'leaf',path:'spiral',curve:[4,0.42,2.1,0.12],light:[0.38,0.04,'#eaffd8'],tint:'#357a52',motifAt:[0.16,0.34,0.85,-0.14,0.34]},
 {motif:'train',ground:'rails',path:'rails',curve:[2,0.22,0.4,0],light:[0.7,0.06,'#ffd166'],tint:'#31456e',motifAt:[0.5,0.16,0.44,0,0.3]},
 {motif:'coral',ground:'sandripple',path:'channel',curve:[6,0.55,3.0,0.22],light:[0.46,0.02,'#c8f4ff'],tint:'#1668a0',motifAt:[0.84,0.34,0.88,0.1,0.36]},
 {motif:'pine',ground:'snow',path:'drift',curve:[4,0.6,0.8,-0.3],light:[0.18,0.08,'#ffe9d8'],tint:'#6b93b8',motifAt:[0.86,0.24,0.66,0.03,0.3]},
 {motif:'appletree',ground:'orchardrows',path:'rows',curve:[3,0.44,1.7,0.42],light:[0.76,0.1,'#ffcf9a'],tint:'#a85b4a',motifAt:[0.14,0.26,0.7,-0.04,0.32]},
 {motif:'palm',ground:'dune',path:'crest',curve:[2,0.7,2.6,0.5],light:[0.62,0.05,'#ffe3a8'],tint:'#c96f4a',motifAt:[0.16,0.3,0.82,0.08,0.34]},
 {motif:'bamboo',ground:'bambooleaf',path:'stepping',curve:[7,0.38,0.2,0.08],light:[0.3,0.03,'#e2ffd2'],tint:'#3a7a5c',motifAt:[0.88,0.32,0.92,0.06,0.36]},
 {motif:'ferris',ground:'confetti',path:'parade',curve:[5,0.3,4.0,-0.14],light:[0.5,0.08,'#ffd166'],tint:'#7b3a6b',motifAt:[0.5,0.17,0.56,0,0.34]},
 {motif:'telescope',ground:'carpet',path:'rug',curve:[3,0.26,1.0,0.18],light:[0.82,0.06,'#ffe9a8'],tint:'#4a5a8c',motifAt:[0.2,0.22,0.62,-0.05,0.32]},
 {motif:'volcano',ground:'ash',path:'stream',curve:[2,0.8,0.6,0.3],light:[0.5,0.04,'#ffb08a'],tint:'#6b3a4a',motifAt:[0.5,0.18,0.58,0,0.3]},
 {motif:'waterfall',ground:'wetstone',path:'pool',curve:[6,0.48,2.2,-0.24],light:[0.42,0.03,'#d8fbff'],tint:'#2a7a8c',motifAt:[0.14,0.32,0.9,-0.03,0.34]},
 {motif:'aurora',ground:'icecrack',path:'frozenriver',curve:[4,0.52,3.4,0.26],light:[0.66,0.05,'#b8ffd8'],tint:'#2a4a6b',motifAt:[0.5,0.13,0.4,0.02,0.4]},
 {motif:'temple',ground:'mossstone',path:'steps',curve:[3,0.58,1.4,0.1],light:[0.24,0.07,'#ffe3ae'],tint:'#7a9a4a',motifAt:[0.5,0.2,0.62,0,0.3]},
 {motif:'crystal',ground:'facet',path:'glowriver',curve:[7,0.4,0.9,-0.34],light:[0.56,0.06,'#f0c8ff'],tint:'#5a3a7a',motifAt:[0.14,0.3,0.84,-0.08,0.38]},
 {motif:'mangrove',ground:'mudroot',path:'boardwalk',curve:[5,0.46,2.9,0.38],light:[0.72,0.08,'#ffdfae'],tint:'#2e6b6b',motifAt:[0.86,0.34,0.9,0.12,0.36]},
 {motif:'gear',ground:'brassplate',path:'arcade',curve:[6,0.28,1.9,0],light:[0.34,0.05,'#ffd9a0'],tint:'#6b4a7a',motifAt:[0.16,0.19,0.56,0.04,0.36]},
 {motif:'windmill',ground:'lavenderrows',path:'fieldrow',curve:[3,0.4,0.3,0.46],light:[0.8,0.07,'#ffe9c8'],tint:'#7a6bb5',motifAt:[0.18,0.24,0.68,-0.03,0.32]},
 {motif:'iceberg',ground:'iceshard',path:'fjord',curve:[4,0.72,2.4,-0.28],light:[0.28,0.06,'#e8f8ff'],tint:'#4a7aa8',motifAt:[0.82,0.26,0.7,0.05,0.34]},
 {motif:'rose',ground:'petal',path:'maze',curve:[5,0.36,3.8,0.16],light:[0.58,0.08,'#ffe3d8'],tint:'#8ab58a',motifAt:[0.14,0.2,0.54,-0.06,0.34]},
 {motif:'skylant',ground:'hillgrass',path:'hillpath',curve:[3,0.62,1.1,0.52],light:[0.46,0.1,'#ffd9a8'],tint:'#6b3a6b',motifAt:[0.84,0.2,0.6,0.04,0.36]},
 {motif:'mushroom',ground:'sporedot',path:'ring',curve:[6,0.44,2.7,-0.1],light:[0.36,0.05,'#eaffd8'],tint:'#3a5a4a',motifAt:[0.16,0.28,0.76,-0.05,0.34]},
 {motif:'mirage',ground:'saltpoly',path:'miragepool',curve:[2,0.3,0.5,0.2],light:[0.68,0.04,'#fff0c8'],tint:'#c98a7a',motifAt:[0.5,0.22,0.5,0,0.32]},
 {motif:'willow',ground:'marshwater',path:'marshwalk',curve:[5,0.5,3.2,0.3],light:[0.22,0.09,'#e8ffd2'],tint:'#2a5a52',motifAt:[0.86,0.3,0.86,0.09,0.36]},
 {motif:'arch',ground:'stoneslab',path:'channelwalk',curve:[4,0.34,1.6,0.06],light:[0.74,0.06,'#ffe3ae'],tint:'#8a6b4a',motifAt:[0.5,0.2,0.64,0,0.3]},
 {motif:'cherry',ground:'petalcanal',path:'canal',curve:[5,0.42,0.7,-0.36],light:[0.4,0.07,'#ffe9f2'],tint:'#8ab5c4',motifAt:[0.86,0.26,0.72,0.05,0.32]},
 {motif:'sunflower',ground:'seedrows',path:'farmrow',curve:[3,0.38,2.0,0.44],light:[0.84,0.05,'#fff0a8'],tint:'#8ab55a',motifAt:[0.14,0.22,0.62,-0.04,0.36]},
 {motif:'curtain',ground:'stageboards',path:'aisle',curve:[6,0.24,4.2,0],light:[0.5,0.04,'#ffd9a8'],tint:'#7a2a4a',motifAt:[0.5,0.16,0.52,0,0.34]},
 {motif:'hive',ground:'honeycomb',path:'meadow',curve:[5,0.4,1.3,0.24],light:[0.64,0.07,'#fff0b8'],tint:'#a8b55a',motifAt:[0.16,0.22,0.6,-0.03,0.34]},
 {motif:'canopy',ground:'canopyleaf',path:'bridgewalk',curve:[7,0.54,2.5,-0.18],light:[0.32,0.03,'#e2ffd8'],tint:'#1d5a44',motifAt:[0.5,0.15,0.48,0.02,0.36]},
 {motif:'vine',ground:'vinerows',path:'vinerow',curve:[4,0.46,3.6,0.4],light:[0.78,0.09,'#ffe9d8'],tint:'#5e3a6e',motifAt:[0.14,0.24,0.66,-0.07,0.36]},
];
export { CHAPTER_ART, SHAPES };
