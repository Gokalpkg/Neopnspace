// Unified Crisp 16x16 Pixel-Art SVG Sprite Library for Neon Space Survivor
// Matches PIXEL_PLAYER_SKINS (shape-rendering="crispEdges", stepped pixel blocks, neon palette).

export function renderPixelGridSvg(rows, palette, options = {}) {
  const size = options.size || 44;
  const gridW = options.width || (rows[0] ? rows[0].length : 16);
  const gridH = options.height || rows.length || 16;
  const bg = options.bg || 'none';
  const border = options.border || 'none';
  const cls = options.className ? ` class="${options.className}"` : '';
  const responsive = options.responsive === true;
  const dimAttrs = responsive
    ? 'width="100%" height="100%" style="display:block;image-rendering:pixelated;"'
    : `width="${size}" height="${size}" style="display:block;image-rendering:pixelated;"`;

  let rects = '';
  if (bg !== 'none') {
    rects += `<rect x="0" y="0" width="${gridW}" height="${gridH}" fill="${bg}"/>`;
  }
  if (border !== 'none') {
    rects += `<rect x="0" y="0" width="${gridW}" height="1" fill="${border}" opacity="0.55"/>`;
    rects += `<rect x="0" y="${gridH - 1}" width="${gridW}" height="1" fill="${border}" opacity="0.55"/>`;
    rects += `<rect x="0" y="0" width="1" height="${gridH}" fill="${border}" opacity="0.55"/>`;
    rects += `<rect x="${gridW - 1}" y="0" width="1" height="${gridH}" fill="${border}" opacity="0.55"/>`;
  }

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = ch && ch !== '.' && ch !== ' ' ? palette[ch] : null;
      if (!fill) {
        x++;
        continue;
      }
      // Run-length merge horizontal identical pixels for minimal DOM/SVG nodes
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) {
        run++;
      }
      rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${fill}"/>`;
      x += run;
    }
  }

  return `<svg${cls} viewBox="0 0 ${gridW} ${gridH}" ${dimAttrs} shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

// ---------------------------------------------------------------------------
// 1. HANGAR DRONES (16x16 Crisp Pixel Art)
// ---------------------------------------------------------------------------
const PIXEL_DRONES = {
  striker: {
    rows: [
      '.......W........',
      '......WCW.......',
      '......CCC.......',
      '.....CDCDC......',
      '..C..CDWDC..C...',
      '..CC.CDCDC.CC...',
      '..CDCCDDDCCDC...',
      '..CDDCWWWCDDC...',
      '..CDDCWCWCDDC...',
      '..CDCCDDDCCDC...',
      '..CC.CDCDC.CC...',
      '..C...CCC...C...',
      '.....C.C.C......',
      '.....O...O......',
      '.....W...W......',
      '................'
    ],
    palette: (c) => ({ C: c, D: '#0c1b33', W: '#ffffff', O: '#38bdf8' })
  },
  missile: {
    rows: [
      '.......R........',
      '...R..RYR..R....',
      '..RYR.YYY.RYR...',
      '..DDD.DDD.DDD...',
      '..CCCCCCCCCCC...',
      '.CDDDCCCCCDDDc..',
      '.CDCCDDDDDCCDC..',
      '.CDCCDWWDCCCDC..',
      '.CDCCDRRDCCCDC..',
      '.CDCCDDDDDCCDC..',
      '.CDDDCCCCCDDDc..',
      '..CCCCCCCCCCC...',
      '....DD...DD.....',
      '....OO...OO.....',
      '....YY...YY.....',
      '................'
    ],
    palette: (c) => ({ C: c, c: c, D: '#1f150a', W: '#ffffff', R: '#ff0055', Y: '#ffd700', O: '#ff5500' })
  },
  medic: {
    rows: [
      '.....CCCCC......',
      '...CCDDDDDCC....',
      '..CDDDDDDDDDC...',
      '.CDDDDCCCDDDDC..',
      '.CDDDDCWCDDDDC..',
      '.CDDDDCWCDDDDC..',
      '.CDCCCWWWCCCDC..',
      '.CDCWWWWWWWCDC..',
      '.CDCCCWWWCCCDC..',
      '.CDDDDCWCDDDDC..',
      '.CDDDDCWCDDDDC..',
      '.CDDDDCCCDDDDC..',
      '..CDDDDDDDDDC...',
      '...CCDDDDDCC....',
      '.....CCCCC......',
      '................'
    ],
    palette: (c) => ({ C: c, D: '#06211a', W: '#ffffff' })
  },
  tesla: {
    rows: [
      '.......WW.......',
      '......WCC.......',
      '.....WCC........',
      '....WCCC...C....',
      '...WCCCC..CC....',
      '..WCCCCCC..C....',
      '..WWWWWWCC......',
      '.....CCWWWCC....',
      '....CCWCCCWW....',
      '...CC.CCCCW.....',
      '..CC..CCCW......',
      '..C...CCW.......',
      '......CW........',
      '.....WW.........',
      '.....C..........',
      '................'
    ],
    palette: (c) => ({ C: c, W: '#ffffff' })
  },
  clone: {
    rows: [
      '.......C........',
      '......CWC.......',
      '.....CCWCC......',
      '.....CDWDC......',
      '....CCDWDC......',
      '...CCDDWDDCC....',
      '..CCDDWWWDDCC...',
      '..CDDDWWWDDDC...',
      '.CCDDDDWDDDDCC..',
      '.CDCCDDDDDCCDC..',
      '.CC..CDCDC..CC..',
      '.C...CDYDC...C..',
      '.....CYYYC......',
      '......YOY.......',
      '.......W........',
      '................'
    ],
    palette: (c) => ({ C: c, D: '#0d1b38', W: '#ffffff', Y: '#ffd700', O: '#ffbe0b' })
  },
  twin: {
    rows: [
      '................',
      '...C.......C....',
      '..CWC.....CWC...',
      '..CDC.....CDC...',
      '.CCDDC...CDDCC..',
      '.CDWDC...CDWDC..',
      '.CDWDC...CDWDC..',
      '.CDDDCCCCCddDC..',
      '.CDDDCCCCCddDC..',
      '.CDCDC...CDCDC..',
      '.CDCDC...CDCDC..',
      '..CCC.....CCC...',
      '..O.O.....O.O...',
      '..W.W.....W.W...',
      '................',
      '................'
    ],
    palette: (c) => ({ C: c, D: '#082032', d: '#082032', W: '#ffffff', O: '#38bdf8' })
  }
};

export function getDronePixelSvg(droneId, color = '#00f0ff', size = 46) {
  const def = PIXEL_DRONES[droneId] || PIXEL_DRONES.striker;
  return renderPixelGridSvg(def.rows, def.palette(color), {
    size,
    className: 'hangar-hq-svg pixel-sprite-svg',
    bg: '#070f21',
    border: color
  });
}

// ---------------------------------------------------------------------------
// 2. HANGAR TRAILS (16x16 Crisp Pixel Art)
// ---------------------------------------------------------------------------
const PIXEL_TRAILS = {
  default: {
    rows: [
      '.......W........',
      '......WWW.......',
      '.....WCCCW......',
      '....CCCCCCC.....',
      '....CCWWWCC.....',
      '....CCWWWCC.....',
      '...CCCWWWCCC....',
      '...CC.WWW.CC....',
      '...CC.CCC.CC....',
      '...C..CCC..C....',
      '...C..C.C..C....',
      '......C.C.......',
      '......C.C.......',
      '.......C........',
      '................',
      '................'
    ],
    palette: (c) => ({ C: c, W: '#ffffff' })
  },
  flame: {
    rows: [
      '.......R........',
      '......RRR.......',
      '.....RROOR......',
      '.....ROOOR......',
      '....ROYYOOR.....',
      '....ROYYOOR.....',
      '...RROYYOORR....',
      '...ROYYWYYOR....',
      '...ROYYWYYOR....',
      '...ROYWWWYOR....',
      '...ROYYWYYOR....',
      '....ROYYYOR.....',
      '....RROOORR.....',
      '.....RRRRR......',
      '......RRR.......',
      '................'
    ],
    palette: (c) => ({ R: c || '#ff3d00', O: '#ff7b00', Y: '#ffd700', W: '#ffffff' })
  },
  electric: {
    rows: [
      '........WW......',
      '.......WCC......',
      '......WCC.......',
      '..C..WCC........',
      '...CWCCC........',
      '....WCCCCC......',
      '...WWWWWWCC.....',
      '......CCWWW.....',
      '.....CCWCC......',
      '....CCWC...C....',
      '...CCWC...C.....',
      '....CW..........',
      '....WW..........',
      '...CC...........',
      '................',
      '................'
    ],
    palette: (c) => ({ C: c || '#00f0ff', W: '#ffffff' })
  },
  toxic: {
    rows: [
      '................',
      '....GG..........',
      '...GWWG....GG...',
      '...GGGG...GWG...',
      '....GG.....GG...',
      '......GGGG......',
      '....GGLLLLGG....',
      '...GLLWWLLLLG...',
      '...GLWWWWLLLG...',
      '...GLLWWLLLLG...',
      '...GLLLLLLLLG...',
      '....GGLLLLGG....',
      '......GGGG......',
      '..GG........GG..',
      '..GG........GG..',
      '................'
    ],
    palette: (c) => ({ G: c || '#05ffa1', L: '#84cc16', W: '#ecfccb' })
  },
  rainbow: {
    rows: [
      '.......W........',
      '......WWW.......',
      '.....WWWWW......',
      '...R.O.G.C.P....',
      '...R.O.G.C.P....',
      '..RROOGGCCPP....',
      '..RROOGGCCPP....',
      '..RROOGGCCPP....',
      '..RROOGGCCPP....',
      '..RROOGGCCPP....',
      '..RR.OOGG.PP....',
      '..R..O.GG..P....',
      '..R....G...P....',
      '.......G........',
      '................',
      '................'
    ],
    palette: () => ({ R: '#ff0055', O: '#ffbe0b', G: '#05ffa1', C: '#00f0ff', P: '#bf5af2', W: '#ffffff' })
  },
  supernova: {
    rows: [
      '.......Y........',
      '.......Y........',
      '..O...YYY...O...',
      '...O..YYY..O....',
      '....OYYYYYO.....',
      '....YYWWWYY.....',
      '..YYYYWWWYYYY...',
      'YYYYYWWWWWYYYYY.',
      '..YYYYWWWYYYY...',
      '....YYWWWYY.....',
      '....OYYYYYO.....',
      '...O..YYY..O....',
      '..O...YYY...O...',
      '.......Y........',
      '.......Y........',
      '................'
    ],
    palette: (c) => ({ Y: c || '#ffd700', O: '#ff5500', W: '#ffffff' })
  },
  void: {
    rows: [
      '.....PPPPP......',
      '...PP.....PP....',
      '..P..MMMMM..P...',
      '.P..MMDDDMM..P..',
      '.P.MMDDWDDMM.P..',
      'P..MDWDDDWDM..P.',
      'P..MDDPPPDDM..P.',
      'P..MDDPPPDDM..P.',
      'P..MDWDDDWDM..P.',
      '.P.MMDDWDDMM.P..',
      '.P..MMDDDMM..P..',
      '..P..MMMMM..P...',
      '...PP.....PP....',
      '.....PPPPP......',
      '................',
      '................'
    ],
    palette: (c) => ({ P: c || '#bf5af2', M: '#e879f9', D: '#09071a', W: '#ffffff' })
  },
  spark: {
    rows: [
      '.......Y........',
      '..Y....Y....Y...',
      '......YYY.......',
      '......YOY.......',
      '.....YYWYY......',
      '....YYWWWYY.....',
      '.YYYWWWWWWWYYY..',
      '....YYWWWYY.....',
      '.....YYWYY......',
      '......YOY.......',
      '......YYY.......',
      '..Y....Y....Y...',
      '.......Y........',
      '....O.....O.....',
      '................',
      '................'
    ],
    palette: (c) => ({ O: c || '#ff5500', Y: '#ffd700', W: '#ffffff' })
  }
};

export function getTrailPixelSvg(trailId, color = '#00f0ff', size = 46) {
  const def = PIXEL_TRAILS[trailId] || PIXEL_TRAILS.default;
  return renderPixelGridSvg(def.rows, def.palette(color), {
    size,
    className: 'hangar-hq-svg pixel-sprite-svg',
    bg: '#070f21',
    border: color
  });
}

// ---------------------------------------------------------------------------
// 3. HANGAR BOOSTERS / AMMO (16x16 Crisp Pixel Art)
// ---------------------------------------------------------------------------
const PIXEL_BOOSTERS = {
  revive: {
    rows: [
      '....GGGGGGGG....',
      '..GGDDDDDDDDGG..',
      '..GDDDDDDDDDDG..',
      '..GDDDDWWDDDDG..',
      '..GDDDDWWDDDDG..',
      '..GDDWWWWWWDDG..',
      '..GDDWWWWWWDDG..',
      '..GDDDDWWDDDDG..',
      '..GDDDDWWDDDDG..',
      '...GDDDDDDDDG...',
      '...GGDDDDDDGG...',
      '....GGDDDDGG....',
      '.....GGDDGG.....',
      '......GGGG......',
      '.......GG.......',
      '................'
    ],
    palette: (c) => ({ G: c || '#05ffa1', D: '#06261d', W: '#ffffff' })
  },
  damage: {
    rows: [
      '.......RR.......',
      '......RWR.......',
      '.....RRWRR......',
      '.....RWWWR......',
      '....RRWWWRR.....',
      '....RYYYYYR.....',
      '...RRYYYYYRR....',
      '...RRRRRRRRR....',
      '...RDDDDDDDR....',
      '...RDYYRYYDR....',
      '...RDDDDDDDR....',
      '....RRRRRRR.....',
      '.....O.Y.O......',
      '.....W...W......',
      '................',
      '................'
    ],
    palette: (c) => ({ R: c || '#ff0055', D: '#260814', Y: '#ffbe0b', O: '#ff5500', W: '#ffffff' })
  },
  magnet: {
    rows: [
      '................',
      '..RRR......CCC..',
      '..RWR......CWC..',
      '..RRR......CCC..',
      '..PPP......PPP..',
      '..PPP......PPP..',
      '..PPP......PPP..',
      '..PPP......PPP..',
      '..PPPP....PPPP..',
      '...PPPPPPPPPP...',
      '....PPPPPPPP....',
      '.....PPPPPP.....',
      '......W..W......',
      '.......WW.......',
      '................',
      '................'
    ],
    palette: (c) => ({ P: c || '#a855f7', R: '#ff0055', C: '#00f0ff', W: '#ffffff' })
  },
  overdrive: {
    rows: [
      '.......YY.......',
      '......YWW.......',
      '.....YWW........',
      '....YWWY........',
      '...YWWYY........',
      '..YWWYYYYYY.....',
      '..WWWWWWWWY.....',
      '......YYWWY.....',
      '.....YYWWY......',
      '....YYWWY.......',
      '...YYWWY........',
      '....WWY.........',
      '...YYY..........',
      '..YY............',
      '................',
      '................'
    ],
    palette: (c) => ({ Y: c || '#ffd700', W: '#ffffff' })
  },
  reroll: {
    rows: [
      '................',
      '..CCCCCCCCCCCC..',
      '.CDDDDDDDDDDDDC.',
      '.CDWWDDDDDDWWDC.',
      '.CDWWDDDDDDWWDC.',
      '.CDDDDDDDDDDDDC.',
      '.CDDDDDWWDDDDDC.',
      '.CDDDDDWWDDDDDC.',
      '.CDDDDDDDDDDDDC.',
      '.CDWWDDDDDDWWDC.',
      '.CDWWDDDDDDWWDC.',
      '.CDDDDDDDDDDDDC.',
      '..CCCCCCCCCCCC..',
      '................',
      '................',
      '................'
    ],
    palette: (c) => ({ C: c || '#38bdf8', D: '#0b1e36', W: '#ffffff' })
  },
  crystal: {
    rows: [
      '.......P........',
      '......PPP.......',
      '.....PPWPP......',
      '....PPWWWPP.....',
      '...PPWWWWWPP....',
      '..PPWWCCCWWPP...',
      '..PPWCCCCCWPP...',
      '...PPCCCCCPP....',
      '....PPCCCPP.....',
      '.....PPCPP......',
      '......PPP.......',
      '.......P........',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: (c) => ({ P: c || '#bf5af2', C: '#e879f9', W: '#ffffff' })
  },
  shield: {
    rows: [
      '......CCCC......',
      '....CCDDDDCC....',
      '..CCDDDDDDDDCC..',
      '..CDDDCCCCDDDC..',
      '..CDDCWWWWCDDC..',
      '..CDDCWCCWCDDC..',
      '..CDDCWCCWCDDC..',
      '..CDDCWWWWCDDC..',
      '..CDDDCCCCDDDC..',
      '..CCDDDDDDDDCC..',
      '...CCDDDDDDCC...',
      '....CCDDDDCC....',
      '.....CCDDCC.....',
      '......CCCC......',
      '................',
      '................'
    ],
    palette: (c) => ({ C: c || '#00f0ff', D: '#071c33', W: '#ffffff' })
  }
};

export function getBoosterPixelSvg(boosterId, color = '#00f0ff', size = 38) {
  const def = PIXEL_BOOSTERS[boosterId] || PIXEL_BOOSTERS.shield;
  return renderPixelGridSvg(def.rows, def.palette(color), {
    size,
    className: 'hangar-hq-svg pixel-sprite-svg',
    bg: '#070f21',
    border: color
  });
}

// ---------------------------------------------------------------------------
// 4. HANGAR AUGMENT CHIPS (16x16 Crisp Pixel Art)
// ---------------------------------------------------------------------------
export function getAugmentSlotPixelSvg(slotKey, color = '#00f0ff', size = 32) {
  const rows = slotKey === 'offensive'
    ? [
        '....C..C..C.....',
        '...CCCCCCCCCC...',
        '..CDDDDDDDDDDC..',
        '.CCDDDDWWDDDDCC.',
        '..CDDDWWWWDDDC..',
        '.CCDDWWCCWWDDCC.',
        '..CDDWCCCCWDDC..',
        '.CCDDWWCCWWDDCC.',
        '..CDDDWWWWDDDC..',
        '.CCDDDDWWDDDDCC.',
        '..CDDDDDDDDDDC..',
        '...CCCCCCCCCC...',
        '....C..C..C.....',
        '................',
        '................',
        '................'
      ]
    : slotKey === 'thruster'
      ? [
          '....C..C..C.....',
          '...CCCCCCCCCC...',
          '..CDDDDDDDDDDC..',
          '.CCDDDDWWDDDDCC.',
          '..CDDDWCCWDDDC..',
          '.CCDDWCCCCWDDCC.',
          '..CDDWCCCCWDDC..',
          '.CCDDDDWWDDDDCC.',
          '..CDDDWCCWDDDC..',
          '.CCDDWCCCCWDDCC.',
          '..CDDDDDDDDDDC..',
          '...CCCCCCCCCC...',
          '....C..C..C.....',
          '................',
          '................',
          '................'
        ]
      : [
          '....C..C..C.....',
          '...CCCCCCCCCC...',
          '..CDDDDDDDDDDC..',
          '.CCDDCCCCCCDDCC.',
          '..CDDCWWWWCDDC..',
          '.CCDDWCCCCWDDCC.',
          '..CDDWCCCCWDDC..',
          '.CCDDWCCCCWDDCC.',
          '..CDDCWWWWCDDC..',
          '.CCDDCCCCCCDDCC.',
          '..CDDDDDDDDDDC..',
          '...CCCCCCCCCC...',
          '....C..C..C.....',
          '................',
          '................',
          '................'
        ];
  return renderPixelGridSvg(rows, { C: color, D: '#091428', W: '#ffffff' }, {
    size,
    className: 'pixel-sprite-svg',
    bg: '#060c1a',
    border: color
  });
}

// ---------------------------------------------------------------------------
// 5. LEVEL-UP, RELIC & ARCHIVE CODEX SPRITES (16x16 High-Craft Shaded Pixel Art)
// ---------------------------------------------------------------------------
const PIXEL_UPGRADES = {
  // Twin-barrel neon plasma cannon
  laser: {
    color: '#00f0ff',
    rows: [
      '....W......W....',
      '...WCW....WCW...',
      '...BCB....BCB...',
      '...BCB....BCB...',
      '..BBCB....BCBB..',
      '..BDOB....BODB..',
      '..BDOCBBBBOCDB..',
      '..BDOCWWWWOCDB..',
      '..BDOCWCCWOCDB..',
      '..BDOCCCCCCODB..',
      '...BDOOOOOODB...',
      '...BDDDDDDDDB...',
      '....BB.OO.BB....',
      '.......YY.......',
      '.......W........',
      '................'
    ],
    palette: { C: '#00f0ff', B: '#0284c7', O: '#1e3a5f', D: '#091428', W: '#ffffff', Y: '#ffbe0b' }
  },
  // Overclocked twin lightning bolt (Aşırı Yükleme / Fire Rate)
  fireRate: {
    color: '#ffbe0b',
    rows: [
      '........OYY.....',
      '.......OYYW.....',
      '......OYYW......',
      '.....OYYWO......',
      '....OYYWYO......',
      '...OYYWYYYYO....',
      '..OYYWWWWWWYO...',
      '..OOYYYYYYWYO...',
      '.......OYWWYO...',
      '......OYWWYO....',
      '.....OYWWYO.....',
      '....OYWWYO......',
      '...OYWYYO.......',
      '...OYYYO........',
      '...OO...........',
      '................'
    ],
    palette: { Y: '#ffbe0b', O: '#d97706', W: '#ffffff' }
  },
  // Sleek homing warhead missile
  missiles: {
    color: '#ff5500',
    rows: [
      '.......RR.......',
      '......RWRR......',
      '.....RRWWRR.....',
      '.....RWWWWB.....',
      '.....BWWSSB.....',
      '.....BWWSSB.....',
      '....OBWWSSBO....',
      '...OOBWWSSBOO...',
      '..OOOBWWSSBOOO..',
      '..OO.BBBBBB.OO..',
      '.....OYYYYO.....',
      '.....ROWWOR.....',
      '......ROOR......',
      '.......YY.......',
      '.......W........',
      '................'
    ],
    palette: { R: '#ff0055', O: '#ff5500', Y: '#ffd700', W: '#f1f5f9', S: '#94a3b8', B: '#334155' }
  },
  // High-voltage Tesla coil tower with crackling electric arcs
  tesla: {
    color: '#38bdf8',
    rows: [
      '..C..........C..',
      '...CC..WW..CC...',
      '....C.WCCW.C....',
      '.....WCWWCW.....',
      '..C..WCCCCW..C..',
      '...CC.BBBB.CC...',
      '....C.BWWB.C....',
      '......BCCB......',
      '.....BBCCBB.....',
      '.....BWWWWB.....',
      '.....BBBBBB.....',
      '....BBDDDDDB....',
      '...BBDCCCCDBB...',
      '...BBBBBBBBBB...',
      '....DDDDDDDD....',
      '................'
    ],
    palette: { C: '#00f0ff', B: '#0284c7', D: '#0c1b33', W: '#ffffff' }
  },
  // Sleek twin-wing emerald combat drone
  drones: {
    color: '#05ffa1',
    rows: [
      '.......GG.......',
      '......GWWG......',
      '.....GGDDGG.....',
      '..GG.GDGGDG.GG..',
      '.GDGGDDWWDDGGDG.',
      '.GDGDDWCCWDDGDG.',
      '.GDGDDWCCWDDGDG.',
      '.GDGGDDWWDDGGDG.',
      '..GG.GDGGDG.GG..',
      '.....GGDDGG.....',
      '....GG.GG.GG....',
      '....C......C....',
      '....W......W....',
      '................',
      '................',
      '................'
    ],
    palette: { G: '#05ffa1', C: '#00f0ff', D: '#06261d', W: '#ffffff' }
  },
  // Concentric crimson EMP shockwave pulse
  emp: {
    color: '#ff0055',
    rows: [
      '.....RRRRRR.....',
      '...RR......RR...',
      '..R...OOOO...R..',
      '.R..OO....OO..R.',
      '.R.O..RWWWR.O.R.',
      'R..O.RWDDWR.O..R',
      'R.O..WDWWDW..O.R',
      'R.O..WDWWDW..O.R',
      'R..O.RWDDWR.O..R',
      '.R.O..RWWWR.O.R.',
      '.R..OO....OO..R.',
      '..R...OOOO...R..',
      '...RR......RR...',
      '.....RRRRRR.....',
      '................',
      '................'
    ],
    palette: { R: '#ff0055', O: '#fb7185', D: '#3b0718', W: '#ffffff' }
  },
  // Faceted hexagonal energy shield crest
  shield: {
    color: '#00f0ff',
    rows: [
      '....CCCCCCCC....',
      '..CCBBBBBBBBCC..',
      '.CBDDDDDDDDDDBC.',
      '.CBDWWCCCCCCDBC.',
      '.CBDWBBBBBBBCBC.',
      '.CBDWBCCCCBBCBC.',
      '.CBDWBCWWCBBCBC.',
      '.CBDWBCWWCBBCBC.',
      '..CBWBCCCCBBBC..',
      '..CBWBBBBBBBBC..',
      '...CBDDDDDDDC...',
      '....CCBBBBCC....',
      '.....CCBBCC.....',
      '......CCCC......',
      '.......CC.......',
      '................'
    ],
    palette: { C: '#00f0ff', B: '#0284c7', D: '#071c33', W: '#ffffff' }
  },
  // Kuantum Çekici: Crisp U-Shaped Quantum Horseshoe Magnet (Red N / Cyan S poles + violet spark)
  magnet: {
    color: '#a855f7',
    rows: [
      '......W..W......',
      '..RRR..PP..CCC..',
      '..RWR......CWC..',
      '..RRR......CCC..',
      '..SSS......SSS..',
      '..SDS......SDS..',
      '..SDS......SDS..',
      '..SDS......SDS..',
      '..SDSS....SSDS..',
      '...SDSSSSSSDS...',
      '...SDDDDDDDDS...',
      '....SSSSSSSS....',
      '.....SSSSSS.....',
      '................',
      '................',
      '................'
    ],
    palette: { R: '#ff1744', C: '#00f0ff', S: '#94a3b8', D: '#334155', P: '#c084fc', W: '#ffffff' }
  },
  // Armored emerald hull heart / nanite repair core
  hull: {
    color: '#10b981',
    rows: [
      '................',
      '...GGG....GGG...',
      '..GWWGG..GGGGG..',
      '.GWGGGGGGGGGGGG.',
      '.GWGGGGWWGGGGGG.',
      '.GGGGGGWWGGGGGG.',
      '.GGGGWWWWWWGGGG.',
      '..GGGWWWWWWGGG..',
      '...GGGGWWGGGG...',
      '....GGGWWGGG....',
      '.....GGGGGG.....',
      '......GGGG......',
      '.......GG.......',
      '................',
      '................',
      '................'
    ],
    palette: { G: '#10b981', W: '#ecfdf5' }
  },
  // Escort wingman fighter formation
  wingman: {
    color: '#38bdf8',
    rows: [
      '.......W........',
      '......WCW.......',
      '.....CCWCC......',
      '..C..CBWBC..C...',
      '.CWC.CBDBC.CWC..',
      '.CBCCBDDDCCBBC..',
      '.CBBBCWWWCBBBC..',
      '.CC..CBDBC..CC..',
      '.....CC.CC......',
      '....OO...OO.....',
      '....YY...YY.....',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#38bdf8', B: '#0284c7', D: '#0c1f3a', W: '#ffffff', O: '#ff6b00', Y: '#ffbe0b' }
  },
  // Razor-toothed crimson plasma circular saw
  plasmaSaw: {
    color: '#f43f5e',
    rows: [
      '.......RR.......',
      '...R...RRR..R...',
      '..RRR.RRRR.RRR..',
      '...RRRRWWRRRR...',
      '..RRRWDDDDWRRR..',
      '.RRRWDDWWDDWRRR.',
      'RRRRWDWSSWDWRRRR',
      'RRRRWDWSSWDWRRRR',
      '.RRRWDDWWDDWRRR.',
      '..RRRWDDDDWRRR..',
      '...RRRRWWRRRR...',
      '..RRR.RRRR.RRR..',
      '...R..RRR...R...',
      '.......RR.......',
      '................',
      '................'
    ],
    palette: { R: '#f43f5e', W: '#ffffff', D: '#260814', S: '#ffbe0b' }
  },
  // Spiked proximity naval/space mine with glowing red trigger
  proximityMines: {
    color: '#f97316',
    rows: [
      '.......O........',
      '..O....O....O...',
      '...O..SSS..O....',
      '....SSDDDSS.....',
      '...SDDRRRDDS....',
      '..SDDRWWWRDDS...',
      'OOSDDRWWRWDDSOO.',
      '..SDDRWWWRDDS...',
      '...SDDRRRDDS....',
      '....SSDDDSS.....',
      '...O..SSS..O....',
      '..O....O....O...',
      '.......O........',
      '................',
      '................',
      '................'
    ],
    palette: { O: '#f97316', S: '#64748b', R: '#ff0055', D: '#1e293b', W: '#ffffff' }
  },
  // Focused solar thermal beam emitter
  thermalBeam: {
    color: '#fb923c',
    rows: [
      '......OYYO......',
      '.....OYYYYO.....',
      '.....OYWWYO.....',
      '.....OYWWYO.....',
      '.....OYWWYO.....',
      '....OOYWWYOO....',
      '....ORYWWYRO....',
      '...ORRYWWYRRO...',
      '..OORRYWWYRROO..',
      '..ORRRYWWYRRRO..',
      '...OOOYWWYOOO...',
      '.....OYYYYO.....',
      '......OYYO......',
      '.......YY.......',
      '................',
      '................'
    ],
    palette: { O: '#ff5500', Y: '#ffd700', R: '#ff0055', W: '#ffffff' }
  },
  // Faceted six-point crystalline cryo snowflake shard
  cryoShards: {
    color: '#67e8f9',
    rows: [
      '.......W........',
      '......WCW.......',
      '..W...CCC...W...',
      '...C..CBC..C....',
      '....CCWWWCC.....',
      '....CWWBWWC.....',
      '..CCCWBWBWCCC...',
      'WWCCCCWWWCCCCWW.',
      '..CCCWBWBWCCC...',
      '....CWWBWWC.....',
      '....CCWWWCC.....',
      '...C..CBC..C....',
      '..W...CCC...W...',
      '......WCW.......',
      '.......W........',
      '................'
    ],
    palette: { C: '#38bdf8', B: '#0284c7', W: '#ecfeff' }
  },
  // Glowing golden nuclear power core (hexagon reactor, NOT a plain box!)
  power_core: {
    color: '#ffbe0b',
    rows: [
      '.....YYYYYY.....',
      '...YYOOOOOOYY...',
      '..YODDDDDDDDOY..',
      '.YODDYYYYYYDDOY.',
      '.YODYWWWWWWYDOY.',
      'YODYYWYYYYWYYDOY',
      'YODYWYYWWYYWYDOY',
      'YODYWYYWWYYWYDOY',
      'YODYYWYYYYWYYDOY',
      '.YODYWWWWWWYDOY.',
      '.YODDYYYYYYDDOY.',
      '..YODDDDDDDDOY..',
      '...YYOOOOOOYY...',
      '.....YYYYYY.....',
      '................',
      '................'
    ],
    palette: { Y: '#ffbe0b', O: '#d97706', D: '#1c1507', W: '#ffffff' }
  },
  // Cryo-vented hourglass / turbine cooldown module (NOT a plain box!)
  cooldown_cooler: {
    color: '#38bdf8',
    rows: [
      '..CCCCCCCCCCCC..',
      '..CDDDDDDDDDDC..',
      '...CCWWCCWWCC...',
      '....CCWWWWCC....',
      '.....CCWWCC.....',
      '......CWWC......',
      '.......WW.......',
      '......CWWC......',
      '.....CCWWCC.....',
      '....CCWWWWCC....',
      '...CCWWCCWWCC...',
      '..CDDDDDDDDDDC..',
      '..CCCCCCCCCCCC..',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#38bdf8', D: '#081b33', W: '#ffffff' }
  },
  // Shimmering crystal shrapnel cluster
  crystal_shrapnel: {
    color: '#bf5af2',
    rows: [
      '.......W........',
      '..P...PWP...C...',
      '...P.PPWPP.C....',
      '....PPWWWCC.....',
      '...PPWWWWWCC....',
      '..PPWWCCCWWCC...',
      '..PPWCCCCCWCC...',
      '...PPCCCCCCC....',
      '....PPCCCCC.....',
      '...P.PPCCC.C....',
      '..P...PPP...C...',
      '.......P........',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { P: '#bf5af2', C: '#00f0ff', W: '#ffffff' }
  },
  // === DEDICATED COSMIC RELIC SPRITES (ALL 20 UNIQUE!) ===
  // Manyetik Aşırı Yük: Radial Electromagnetic Vortex Burst + Lightning Core (ZERO horseshoe!)
  magnetic_overdrive: {
    color: '#c084fc',
    rows: [
      '....PP....CC....',
      '..PP..W..W..CC..',
      '.P..CCYYYYCC..C.',
      '.P.C..YWWY..C.C.',
      'P..C.YWYYWY.C..C',
      '..PC.YWWWWY.CP..',
      '.W.C.YYWWYY.C.W.',
      '....PPWWWWPP....',
      '....PPWWWWPP....',
      '.W.C.YYWWYY.C.W.',
      '..PC.YWWWWY.CP..',
      'C..C.YWYYWY.C..P',
      '.C.C..YWWY..C.P.',
      '.C..CCYYYYCC..P.',
      '..CC..W..W..PP..',
      '....CC....PP....'
    ],
    palette: { P: '#c084fc', C: '#00f0ff', Y: '#ffbe0b', W: '#ffffff' }
  },
  // Astral Harvester: Golden Crescent Scythe + Emerald Star Crystal
  astral_harvester: {
    color: '#05ffa1',
    rows: [
      '.....YYYYYY.....',
      '...YYWWWWWWYY...',
      '..YYWW....YYYO..',
      '.YYW....G...OO..',
      '.YW....GWG......',
      'YYW...GWWWG.....',
      'YY....GWWWG.....',
      'YY.....GWG......',
      'YYW.....G.......',
      '.YW.............',
      '.YYW.........O..',
      '..YYWW.....YYO..',
      '...YYWWWWWWYY...',
      '.....YYYYYY.....',
      '................',
      '................'
    ],
    palette: { Y: '#ffd700', O: '#d97706', G: '#05ffa1', W: '#ffffff' }
  },
  reactive_overload: {
    color: '#00f0ff',
    rows: [
      '.......CC.......',
      '..C...CWWC...C..',
      '...C.CWYYWC.C...',
      '....CWYWWYWC....',
      '..CCWYYWWYYWCC..',
      '.CWWYYWWWWYYWWC.',
      'CCWYYWWWWWWYYWCC',
      'CCWYYWWWWWWYYWCC',
      '.CWWYYWWWWYYWWC.',
      '..CCWYYWWYYWCC..',
      '....CWYWWYWC....',
      '...C.CWYYWC.C...',
      '..C...CWWC...C..',
      '.......CC.......',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', Y: '#ffbe0b', W: '#ffffff' }
  },
  quantum_mirror: {
    color: '#bf5af2',
    rows: [
      '.......PP.......',
      '......PWWP......',
      '.....PWCCWP.....',
      '....PWCWWCWP....',
      '...PWCWPPWCWP...',
      '..PWCWPWWPWCWP..',
      '.PWCWPWWWWPWCWP.',
      'PWCWPWWWWWWPWCWP',
      '.PWCWPWWWWPWCWP.',
      '..PWCWPWWPWCWP..',
      '...PWCWPPWCWP...',
      '....PWCWWCWP....',
      '.....PWCCWP.....',
      '......PWWP......',
      '.......PP.......',
      '................'
    ],
    palette: { P: '#bf5af2', C: '#00f0ff', W: '#ffffff' }
  },
  graze_mines: {
    color: '#ffbe0b',
    rows: [
      '.......Y........',
      '..Y....Y....Y...',
      '...Y..YYY..Y....',
      '....YYDDDYY.....',
      '...YDDRRRDDY....',
      '..YDDRWWWRDDY...',
      'YYYDDRWWRWDDYYY.',
      '..YDDRWWWRDDY...',
      '...YDDRRRDDY....',
      '....YYDDDYY.....',
      '...Y..YYY..Y....',
      '..Y....Y....Y...',
      '.......Y........',
      '................',
      '................',
      '................'
    ],
    palette: { Y: '#ffbe0b', R: '#ff0055', D: '#1f150a', W: '#ffffff' }
  },
  glass_annihilator: {
    color: '#ff0055',
    rows: [
      '............RR..',
      '...........RWR..',
      '..........RWWR..',
      '.........RWWCR..',
      '........RWWCR...',
      '.......RWWCR....',
      '......RWWCR.....',
      '.....RWWCR......',
      '..RR.RWCR.......',
      '...RRRCR........',
      '....RRR.........',
      '...RRYRR........',
      '..RYY..RR.......',
      '.RYY............',
      '................',
      '................'
    ],
    palette: { R: '#ff0055', C: '#00f0ff', Y: '#ffbe0b', W: '#ffffff' }
  },
  chrono_drift: {
    color: '#38bdf8',
    rows: [
      '....CCCCCCCC....',
      '..CCDDDDDDDDCC..',
      '.CDDDWWCCWWDDDC.',
      '.CDDWCCYYCCWDDC.',
      'CDDWCCCYYCCCWDDC',
      'CDDWCCCYYCCCWDDC',
      'CDDWCCCWWYYYWDDC',
      'CDDWCCCWWYYYWDDC',
      'CDDWCCCCCCCCWDDC',
      '.CDDWCCCCCCWDDC.',
      '.CDDDWWWWWWDDDC.',
      '..CCDDDDDDDDCC..',
      '....CCCCCCCC....',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#38bdf8', Y: '#ffbe0b', D: '#071c33', W: '#ffffff' }
  },
  plasma_leech: {
    color: '#05ffa1',
    rows: [
      '.......GG.......',
      '......GWWG......',
      '.....GWWWWG.....',
      '....GWWGGWWG....',
      '...GWWGGGGWWG...',
      '..GWWGGWWGGWWG..',
      '..GWGGWWWWGGWG..',
      '..GWGWWGGWWGWG..',
      '..GWGWWGGWWGWG..',
      '..GWGGWWWWGGWG..',
      '...GWWGGGGWWG...',
      '....GWWWWWWG....',
      '.....GGGGGG.....',
      '................',
      '................',
      '................'
    ],
    palette: { G: '#05ffa1', W: '#ffffff' }
  },
  orbital_familiar: {
    color: '#ffd700',
    rows: [
      '.......YY.......',
      '....YYY..YYY....',
      '..YY........YY..',
      '.Y.....CC.....Y.',
      '.Y....CWWC....Y.',
      'Y....CWYYWC....Y',
      'Y....CWYYWC....Y',
      'Y.....CWWC.....Y',
      '.Y.....CC.....Y.',
      '.Y............Y.',
      '..YY........YY..',
      '....YYY..YYY....',
      '.......YY.......',
      '................',
      '................',
      '................'
    ],
    palette: { Y: '#ffd700', C: '#00f0ff', W: '#ffffff' }
  },
  chain_lightning: {
    color: '#00f0ff',
    rows: [
      '....CC....CC....',
      '...CWW...CWW....',
      '..CWW...CWW.....',
      '.CWWCCC.CWWCC...',
      '.WWWWWC.WWWWWC..',
      '....WWC....WWC..',
      '...WWC....WWC...',
      '..WWC....WWC....',
      '.WWC....WWC.....',
      '.CC.....CC......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', W: '#ffffff' }
  },
  void_singularity: {
    color: '#a855f7',
    rows: [
      '....PPPPPPPP....',
      '..PP........PP..',
      '.P..CCCCCCCC..P.',
      '.P.CCDDDDDDCC.P.',
      'P..CDDDDDDDDC..P',
      'P.CCDDWWWWDDCC.P',
      'P.CDDWDDDDWDDC.P',
      'P.CDDWDDDDWDDC.P',
      'P.CCDDWWWWDDCC.P',
      'P..CDDDDDDDDC..P',
      '.P.CCDDDDDDCC.P.',
      '.P..CCCCCCCC..P.',
      '..PP........PP..',
      '....PPPPPPPP....',
      '................',
      '................'
    ],
    palette: { P: '#a855f7', C: '#00f0ff', D: '#05020d', W: '#ffffff' }
  },
  supercharged_dash: {
    color: '#ff5500',
    rows: [
      '................',
      '........OO......',
      '.......OYYO.....',
      '..OOOOOYYWYO....',
      '.OYYYYYWWWWWYO..',
      'OYYYYWWWWWWWWYO.',
      'OYYYYWWWWWWWWYO.',
      '.OYYYYYWWWWWYO..',
      '..OOOOOYYWYO....',
      '.......OYYO.....',
      '........OO......',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { O: '#ff5500', Y: '#ffbe0b', W: '#ffffff' }
  },
  berserker_core: {
    color: '#ff0055',
    rows: [
      '....RRRRRRRR....',
      '..RRDDDDDDDDRR..',
      '.RRDDDDDDDDDDRR.',
      '.RDDWWDDDDWWDDR.',
      '.RDDWWDDDDWWDDR.',
      '.RDDDDDDDDDDDDR.',
      '..RDDDDWWDDDDR..',
      '..RRDDDDDDDDRR..',
      '...RRDRRDRRRR...',
      '...RRDRRDRRRR...',
      '....RRRRRRRR....',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { R: '#ff0055', D: '#1f050e', W: '#ffbe0b' }
  },
  titan_bulkhead: {
    color: '#94a3b8',
    rows: [
      '..SSSSSSSSSSSS..',
      '.SDDDDDDDDDDDDS.',
      '.SDWSSSSSSSSWDS.',
      '.SDSDDDDDDDDSDS.',
      '.SDSDWCCCCWDSDS.',
      '.SDSDWCCCCWDSDS.',
      '.SDSDDDDDDDDSDS.',
      '.SDWSSSSSSSSWDS.',
      '..SDDDDDDDDDDS..',
      '...SSSSSSSSSS...',
      '....SDDDDDDS....',
      '.....SSSSSS.....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { S: '#94a3b8', D: '#1e293b', C: '#00f0ff', W: '#ffffff' }
  },
  photon_accelerator: {
    color: '#ffbe0b',
    rows: [
      '................',
      '.....YY...YY....',
      '....YWW..YWW....',
      '...YWWY.YWWY....',
      '..YWWYY.YWWYY...',
      '.YWWYYYYYWWYYY..',
      '.WWWWWWWWWWWWWY.',
      '..YWWYYYYYWWYY..',
      '...YWWY.YWWY....',
      '....YWW..YWW....',
      '.....YY...YY....',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { Y: '#ffbe0b', W: '#ffffff' }
  },
  frostbite_shards: {
    color: '#38bdf8',
    rows: [
      '.......W........',
      '......WCW.......',
      '.....WCCCW......',
      '..W..WCCCW..W...',
      '.WCW.WCCCW.WCW..',
      '..CC.WCCCW.CC...',
      '...CCWWWWWCC....',
      '....CWWWWWCC....',
      '.....CWWWC......',
      '......CWC.......',
      '.......C........',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#38bdf8', W: '#ecfeff' }
  },
  cosmic_catalyst: {
    color: '#00f0ff',
    rows: [
      '.....CCCCCC.....',
      '.....CWWWWC.....',
      '......CCCC......',
      '......CWWC......',
      '.....CCWWCC.....',
      '....CCPPPPCC....',
      '...CCPPWWPPCC...',
      '..CCPPWWWWPPCC..',
      '..CCPPWWWWPPCC..',
      '..CCPPPPPPPPCC..',
      '...CCCCCCCCCC...',
      '....CCCCCCCC....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', P: '#c084fc', W: '#ffffff' }
  },
  nano_repair: {
    color: '#10b981',
    rows: [
      '.....GGGGGG.....',
      '....GDDDDDDG....',
      '....GDWWWWGG....',
      '....GDWWWWGG....',
      '.GGGGDWWWWGGGGG.',
      'GDDDDWWWWWWDDDDG',
      'GDWWWWWWWWWWWWDG',
      'GDWWWWWWWWWWWWDG',
      'GDDDDWWWWWWDDDDG',
      '.GGGGDWWWWGGGGG.',
      '....GDWWWWGG....',
      '....GDWWWWGG....',
      '....GDDDDDDG....',
      '.....GGGGGG.....',
      '................',
      '................'
    ],
    palette: { G: '#10b981', D: '#06261d', W: '#ffffff' }
  },
  hyper_thrusters: {
    color: '#00f0ff',
    rows: [
      '....CC....CC....',
      '...CWWC..CWWC...',
      '...CDDC..CDDC...',
      '...CDDC..CDDC...',
      '..CCDDCCCCDDCC..',
      '..CDDDDDDDDDDC..',
      '...CCDDCCDDCC...',
      '....OO....OO....',
      '...OYYO..OYYO...',
      '...OWWO..OWWO...',
      '....YY....YY....',
      '....W......W....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', D: '#0c1b33', O: '#ff5500', Y: '#ffbe0b', W: '#ffffff' }
  },
  solar_flair: {
    color: '#ff3d00',
    rows: [
      '.......R........',
      '..R....O....R...',
      '...O..OYY..O....',
      '....OYYYYYO.....',
      '...OYYWWWYYO....',
      '..OYYWWWWWYYO...',
      '.RYYWWWWWWWYYR..',
      'ROYYWWWWWWWYYOR.',
      '.RYYWWWWWWWYYR..',
      '..OYYWWWWWYYO...',
      '...OYYWWWYYO....',
      '....OYYYYYO.....',
      '...O..YYO..O....',
      '..R....O....R...',
      '.......R........',
      '................'
    ],
    palette: { R: '#ff0055', O: '#ff5500', Y: '#ffd700', W: '#ffffff' }
  },
  // Evolutions (distinct legendary pixel art!)
  evo_vortex: {
    color: '#bf5af2',
    rows: [
      '....PPPPPPPP....',
      '..PP........PP..',
      '.P..CCCCCCCC..P.',
      '.P.CCDDDDDDCC.P.',
      'P..CDDDWWDDDC..P',
      'P.CCDDWWWWDDCC.P',
      'P.CDDWPPPPWDDC.P',
      'P.CDDWPPPPWDDC.P',
      'P.CCDDWWWWDDCC.P',
      'P..CDDDWWDDDC..P',
      '.P.CCDDDDDDCC.P.',
      '.P..CCCCCCCC..P.',
      '..PP........PP..',
      '....PPPPPPPP....',
      '................',
      '................'
    ],
    palette: { P: '#bf5af2', C: '#00f0ff', D: '#0a071c', W: '#ffffff' }
  },
  evo_cluster: {
    color: '#ff3d00',
    rows: [
      '..R....RR....R..',
      '.RYR..RYYR..RYR.',
      '.WWW..WWWW..WWW.',
      '.WYW..WYYW..WYW.',
      '.WWW..WWWW..WWW.',
      '..O..OYYYYO..O..',
      '..Y..OYYYYO..Y..',
      '....OOYYYYOO....',
      '...OORYWWYROO...',
      '...OORYWWYROO...',
      '....OOYYYYOO....',
      '.....RRRRRR.....',
      '......OYYO......',
      '.......WW.......',
      '................',
      '................'
    ],
    palette: { R: '#ff0055', O: '#ff5500', Y: '#ffd700', W: '#ffffff' }
  },
  evo_ion_storm: {
    color: '#00f0ff',
    rows: [
      '....W......W....',
      '...WCW....WCW...',
      '..WCCCW..WCCCW..',
      '....WWCCCCWW....',
      '...CCWWWWWWCC...',
      '..CCWWYYYYWWCC..',
      '.CCWWYYWWYYWWCC.',
      '.CCWWYYWWYYWWCC.',
      '..CCWWYYYYWWCC..',
      '...CCWWWWWWCC...',
      '....WWCCCCWW....',
      '..WCCCW..WCCCW..',
      '...WCW....WCW...',
      '....W......W....',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', Y: '#ffbe0b', W: '#ffffff' }
  },
  evo_bastion: {
    color: '#05ffa1',
    rows: [
      '....GGGGGGGG....',
      '..GGCCCCCCCCGG..',
      '.GGCDDDDDDDDCGG.',
      '.GCDDDWWWWDDDCG.',
      '.GCDDWWGGWWDDGG.',
      '.GCDDWGGGGWDDGG.',
      '.GCDDWGGGGWDDGG.',
      '.GCDDWWGGWWDDGG.',
      '.GCDDDWWWWDDDCG.',
      '.GGCDDDDDDDDCGG.',
      '..GGCCCCCCCCGG..',
      '....GGGGGGGG....',
      '......GGGG......',
      '.......GG.......',
      '................',
      '................'
    ],
    palette: { G: '#05ffa1', C: '#00f0ff', D: '#062024', W: '#ffffff' }
  },
  evo_cryo: {
    color: '#38bdf8',
    rows: [
      '.......W........',
      '..W...WCW...W...',
      '...C..CCC..C....',
      '.W..CCWWWCC..W..',
      '..CCWWCCCWWCC...',
      '..CWWCCWCCWWC...',
      'WWWCCWWWWWCCWWW.',
      '..CWWCCWCCWWC...',
      '..CCWWCCCWWCC...',
      '.W..CCWWWCC..W..',
      '...C..CCC..C....',
      '..W...WCW...W...',
      '.......W........',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', W: '#ffffff' }
  },
  evo_saws: {
    color: '#ffd700',
    rows: [
      '.......YY.......',
      '...Y...YY...Y...',
      '..YYY.YYYY.YYY..',
      '...YYYYYYYYYY...',
      '....YYWWWWYY....',
      '..YYYWWRRWWYYY..',
      '.YYYYWRWWRWYYYY.',
      '.YYYYWRWWRWYYYY.',
      '..YYYWWRRWWYYY..',
      '....YYWWWWYY....',
      '...YYYYYYYYYY...',
      '..YYY.YYYY.YYY..',
      '...Y...YY...Y...',
      '.......YY.......',
      '................',
      '................'
    ],
    palette: { Y: '#ffd700', R: '#ff0055', W: '#ffffff' }
  },
  evo_supernova: {
    color: '#ffd700',
    rows: [
      '.......Y........',
      '..R....Y....R...',
      '...O..YYY..O....',
      '....OYYYYYO.....',
      '...OYYWWWYYO....',
      '..OYYWWWWWYYO...',
      '.RYYWWWRWWWYYR..',
      'YYYYWWWWWWWYYYY.',
      '.RYYWWWRWWWYYR..',
      '..OYYWWWWWYYO...',
      '...OYYWWWYYO....',
      '....OYYYYYO.....',
      '...O..YYY..O....',
      '..R....Y....R...',
      '.......Y........',
      '................'
    ],
    palette: { Y: '#ffd700', O: '#ff5500', R: '#ff0055', W: '#ffffff' }
  },
  evo_matrix: {
    color: '#05ffa1',
    rows: [
      '.GGGGGGGGGGGGGG.',
      '.GDDDDDDDDDDDDG.',
      '.GDWWDDGGDDWWDG.',
      '.GDWWDDGGDDWWDG.',
      '.GDDDDDGGDDDDDG.',
      '.GDGGGGWWGGGGDG.',
      '.GDGGWWWWWWGGDG.',
      '.GDGGWWWWWWGGDG.',
      '.GDGGGGWWGGGGDG.',
      '.GDDDDDGGDDDDDG.',
      '.GDWWDDGGDDWWDG.',
      '.GDWWDDGGDDWWDG.',
      '.GDDDDDDDDDDDDG.',
      '.GGGGGGGGGGGGGG.',
      '................',
      '................'
    ],
    palette: { G: '#05ffa1', D: '#051f18', W: '#ffffff' }
  },
  evo_hyper_plasma: {
    color: '#ff0055',
    rows: [
      '......W..W......',
      '.....WC..CW.....',
      '....WCR..RCW....',
      '....CRRWWRC.....',
      '...CCRRWWRCC....',
      '...CCRRWWRCC....',
      '..CCCRRWWRCCC...',
      '..CCCRRWWRCCC...',
      '...CCRRWWRCC....',
      '...CCRRWWRCC....',
      '....CRRWWRC.....',
      '....WCR..RCW....',
      '.....WC..CW.....',
      '......W..W......',
      '................',
      '................'
    ],
    palette: { R: '#ff0055', C: '#00f0ff', W: '#ffffff' }
  },
  evo_void_drones: {
    color: '#bf5af2',
    rows: [
      '.......PP.......',
      '......PDDP......',
      '..PP.PDDDDP.PP..',
      '.PDDPPWWWWPPDDP.',
      '.PDDPPWPPWPPDDP.',
      '.PDDPPWPPWPPDDP.',
      '.PDDPPWWWWPPDDP.',
      '..PP.PDDDDP.PP..',
      '.....PDDDDP.....',
      '....PP.PP.PP....',
      '...P...PP...P...',
      '.......WW.......',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { P: '#bf5af2', D: '#130826', W: '#ffffff' }
  },
  corrupted_overdrive: {
    color: '#ff0055',
    rows: [
      '.....RRRRRR.....',
      '...RRDDDDDDRR...',
      '..RDRRWWWRRDR...',
      '.RDRWYYYYYWRDR..',
      '.RDWYYRRRYYWDR..',
      'RDRWYRWWWRYWDR..',
      'RDWYRRWWWRRYWDR.',
      'RDWYRRWWWRRYWDR.',
      'RDRWYRWWWRYWDR..',
      '.RDWYYRRRYYWDR..',
      '.RDRWYYYYYWRDR..',
      '..RDRRWWWRRDR...',
      '...RRDDDDDDRR...',
      '....R..RR..R....',
      '...R...RR...R...',
      '................'
    ],
    palette: { R: '#ff0055', D: '#2a0512', Y: '#ffbe0b', W: '#ffffff' }
  },
  corrupted_glass_cannon: {
    color: '#ff0055',
    rows: [
      '..........CCCC..',
      '.........CCWWCC.',
      '........CCRRWCC.',
      '.......CCRRRCC..',
      '......CCRRRCC...',
      '.....CCRRRCC....',
      '....CCWWRCC.....',
      '...CCWWCCC......',
      '..DDRRCCC.......',
      '.DDRRRR.........',
      'DDRR.RRR........',
      'DRR...RR........',
      'RR....R.........',
      '................',
      '................',
      '................'
    ],
    palette: { R: '#ff0055', C: '#38bdf8', D: '#1f0713', W: '#ffffff' }
  },
  corrupted_hyper_magnet: {
    color: '#ff0055',
    rows: [
      '..PPPP....RRRR..',
      '.PWWWWP..RWWWWR.',
      '.PDDDDP..RDDDDR.',
      '..PPPP....RRRR..',
      '...P..YYYY..R...',
      '..P..YWWWWY..R..',
      '..P..YWPPWY..R..',
      '..P..YWRRWY..R..',
      '...P..YYYY..R...',
      '....PP....RR....',
      '.....PP..RR.....',
      '......PPPP......',
      '.....PDDDDP.....',
      '......PPPP......',
      '................',
      '................'
    ],
    palette: { P: '#c084fc', R: '#ff0055', Y: '#ffbe0b', D: '#1b0724', W: '#ffffff' }
  },
  repair: {
    color: '#05ffa1',
    rows: [
      '................',
      '.....GGGGGG.....',
      '....GWWWWWWG....',
      '....GWGGGGWG....',
      '....GWGGGGWG....',
      '.GGGGWGGGGWGGGG.',
      'GWWWWGGGGGGWWWWG',
      'GWGGGGWWWWGGGGWG',
      'GWGGGGWWWWGGGGWG',
      'GWWWWGGGGGGWWWWG',
      '.GGGGWGGGGWGGGG.',
      '....GWGGGGWG....',
      '....GWGGGGWG....',
      '....GWWWWWWG....',
      '.....GGGGGG.....',
      '................'
    ],
    palette: { G: '#05ffa1', W: '#ffffff' }
  },
  bonus_crystals: {
    color: '#00f0ff',
    rows: [
      '.......CC.......',
      '......CWWC......',
      '.....CWWWWC.....',
      '....CCWWWWCC....',
      '...CCWWBBWWCC...',
      '..CCWWBBBBWWCC..',
      '.CCWWBBBBBBWWCC.',
      '..CCWWBBBBWWCC..',
      '...CCWWBBWWCC...',
      '....CCWWWWCC....',
      '.....CCWWCC.....',
      '......CCCC......',
      '.......CC.......',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', B: '#0284c7', W: '#ffffff' }
  }
};

const UPGRADE_ALIASES = {
  vortex: 'evo_vortex',
  cluster: 'evo_cluster',
  ion_storm: 'evo_ion_storm',
  bastion: 'evo_bastion',
  evo_nano_bastion: 'evo_bastion',
  cryo: 'evo_cryo',
  evo_absolute_zero: 'evo_cryo',
  absolute_zero: 'evo_cryo',
  evo_blizzard_volley: 'evo_cryo',
  blizzard_volley: 'evo_cryo',
  saws: 'evo_saws',
  evo_void_saw: 'evo_saws',
  void_saw: 'evo_saws',
  evo_solar_saw: 'evo_saws',
  solar_saw: 'evo_saws',
  supernova: 'evo_supernova',
  matrix: 'evo_matrix',
  hyper_plasma: 'evo_hyper_plasma',
  evo_hyper_saber: 'evo_hyper_plasma',
  void_drones: 'evo_void_drones',
  evo_singularity_mine: 'proximityMines',
  singularity_mine: 'proximityMines',
  evo_nano_mine: 'proximityMines',
  nano_mine: 'proximityMines',
  evo_inferno_ray: 'thermalBeam',
  inferno_ray: 'thermalBeam',
  evo_plasma_prism: 'thermalBeam',
  plasma_prism: 'thermalBeam',
  overload_reactor: 'fireRate',
  apex_overdrive: 'evo_supernova',
  apex_wiper: 'emp',
  lb_might: 'power_core',
  lb_firerate: 'fireRate',
  lb_area: 'emp',
  lb_heal: 'repair',
  lb_hull_repair: 'repair',
  lb_crystals: 'bonus_crystals'
};

export function getUpgradePixelSvg(id) {
  const key = PIXEL_UPGRADES[id] ? id : (UPGRADE_ALIASES[id] || null);
  const def = key ? PIXEL_UPGRADES[key] : PIXEL_UPGRADES.power_core;
  return renderPixelGridSvg(def.rows, def.palette, {
    responsive: true,
    className: 'pixel-sprite-svg',
    bg: '#070f21',
    border: def.color || '#00f0ff'
  });
}

// ---------------------------------------------------------------------------
// 6. UNIFIED 16x16 CRISP PIXEL-ART UI & DOCK ICONS (ZERO SMOOTH VECTORS)
// ---------------------------------------------------------------------------
const PIXEL_UI_ICONS = {
  dock_hangar: {
    rows: [
      '........CCCC....',
      '.......CCWWCC...',
      '......CCDDDDCC..',
      '......CCD..DCC..',
      '......CC....CC..',
      '.....CCC...CCC..',
      '....CCCC..CCC...',
      '...CCCCCCCCC....',
      '..CCCCDCCCC.....',
      '.CCCC.CCCC......',
      'CCCC..CCC.......',
      'CCW..CCC........',
      'CCC.CCC.........',
      '.CCCCC..........',
      '..CCC...........',
      '................'
    ],
    palette: (c) => ({ C: c || '#00f0ff', D: '#071428', W: '#ffffff' })
  },
  dock_missions: {
    rows: [
      '.......YY.......',
      '.......YY.......',
      '....YYYYYYYY....',
      '...YYDDDDDDYY...',
      '..YYDDYYYYDDYY..',
      '..YDDYYDDYYDDY..',
      '..YDDYDRRDYDDY..',
      'YYYYDYRWWYDYDYYY',
      'YYYYDYRWWYDYDYYY',
      '..YDDYDRRDYDDY..',
      '..YDDYYDDYYDDY..',
      '..YYDDYYYYDDYY..',
      '...YYDDDDDDYY...',
      '....YYYYYYYY....',
      '.......YY.......',
      '.......YY.......'
    ],
    palette: (c) => ({ Y: c || '#ffbe0b', R: '#ff0055', D: '#071428', W: '#ffffff' })
  },
  dock_menu: {
    rows: [
      '.......GG.......',
      '......GWWG......',
      '.....GGGGGG.....',
      '....GGDDDDGG....',
      '...GGDDDDDDGG...',
      '..GGDDDDDDDDGG..',
      '.GGDDDDWWDDDDGG.',
      'GGGDDDDWWDDDDGGG',
      '..GDDDDDDDDDDG..',
      '..GDDDDCCDDDDG..',
      '..GDDDDCCDDDDG..',
      '..GDDDDCCDDDDG..',
      '..GDDDDCCDDDDG..',
      '..GGGGGGGGGGGG..',
      '................',
      '................'
    ],
    palette: (c) => ({ G: c || '#05ffa1', C: '#00f0ff', D: '#06261d', W: '#ffffff' })
  },
  dock_supply: {
    rows: [
      '....YY....YY....',
      '...YYYY..YYYY...',
      '....YYYYYYYY....',
      '.GGGGGGYYGGGGGG.',
      '.GWWWWGYYGWWWWG.',
      '.GGGGGGYYGGGGGG.',
      '..GDDDGYYGDDDG..',
      '..GDDDGYYGDDDG..',
      '..GYYYYYYYYYYG..',
      '..GDDDGYYGDDDG..',
      '..GDDDGYYGDDDG..',
      '..GDDDGYYGDDDG..',
      '..GDDDGYYGDDDG..',
      '..GGGGGGGGGGGG..',
      '................',
      '................'
    ],
    palette: (c) => ({ G: c || '#05ffa1', Y: '#ffbe0b', D: '#064e3b', W: '#ffffff' })
  },
  dock_leaderboard: {
    rows: [
      '................',
      '...YYYYYYYYYY...',
      '.YYYWWWWWWWWYYY.',
      '.YDYWWWWWWWWYDY.',
      '.YDYDDDDDDDDYDY.',
      '.YDYYYYYYYYYYDY.',
      '..YYYYYYYYYYYY..',
      '...YYYYYYYYYY...',
      '....YYYYYYYY....',
      '......YYYY......',
      '......YYYY......',
      '.....YYYYYY.....',
      '....YYYYYYYY....',
      '...OOOOOOOOOO...',
      '................',
      '................'
    ],
    palette: (c) => ({ Y: c || '#ffd700', O: '#f59e0b', D: '#92400e', W: '#ffffff' })
  },
  clock: {
    rows: [
      '.....CCCCCC.....',
      '...CCDDDDDDCC...',
      '..CDDDDDDDDDDC..',
      '.CDDDDDYYDDDDDC.',
      '.CDDDDDYYDDDDDC.',
      'CDDDDDDYYDDDDDDC',
      'CDDDDDDYYDDDDDDC',
      'CDDDDDDWWYYYYDDC',
      'CDDDDDDWWYYYYDDC',
      'CDDDDDDDDDDDDDDC',
      '.CDDDDDDDDDDDDC.',
      '.CDDDDDDDDDDDDC.',
      '..CDDDDDDDDDDC..',
      '...CCDDDDDDCC...',
      '.....CCCCCC.....',
      '................'
    ],
    palette: (c) => ({ C: c || '#00f0ff', Y: '#ffbe0b', D: '#071428', W: '#ffffff' })
  },
  gear: {
    rows: [
      '......CCCC......',
      '......CCCC......',
      '..CC..CCCC..CC..',
      '.CCCC.CCCC.CCCC.',
      '..CCCCCCCCCCCC..',
      '...CCDDDDDDCC...',
      'CCCCDDWWWWDDCCCC',
      'CCCCDDWDDWDDCCCC',
      'CCCCDDWDDWDDCCCC',
      'CCCCDDWWWWDDCCCC',
      '...CCDDDDDDCC...',
      '..CCCCCCCCCCCC..',
      '.CCCC.CCCC.CCCC.',
      '..CC..CCCC..CC..',
      '......CCCC......',
      '......CCCC......'
    ],
    palette: (c) => ({ C: c || '#00f0ff', D: '#071428', W: '#ffffff' })
  },
  sound_on: {
    rows: [
      '................',
      '.......CC.......',
      '......CCC...C...',
      '.....CCCC....C..',
      '..CCCCCC..C...C.',
      '..CCCCCC...C..C.',
      '..CCWWCC...C..C.',
      '..CCWWCC...C..C.',
      '..CCWWCC...C..C.',
      '..CCCCCC...C..C.',
      '..CCCCCC..C...C.',
      '.....CCCC....C..',
      '......CCC...C...',
      '.......CC.......',
      '................',
      '................'
    ],
    palette: (c) => ({ C: c || '#00f0ff', W: '#ffffff' })
  },
  sound_off: {
    rows: [
      '................',
      '.......GG.......',
      '......GGG.......',
      '.....GGGG.......',
      '..GGGGGG..R...R.',
      '..GGGGGG...R.R..',
      '..GGGGGG....R...',
      '..GGGGGG...R.R..',
      '..GGGGGG..R...R.',
      '..GGGGGG........',
      '..GGGGGG........',
      '.....GGGG.......',
      '......GGG.......',
      '.......GG.......',
      '................',
      '................'
    ],
    palette: () => ({ G: '#64748b', R: '#ff0055' })
  },
  vibrate_on: {
    rows: [
      '................',
      '.....CCCCCC.....',
      '....CDDDDDDC....',
      '..C.CDWWWWDC.C..',
      '.C..CDWWWWDC..C.',
      '.C..CDDDDDDC..C.',
      '.C..CDDDDDDC..C.',
      '.C..CDDDDDDC..C.',
      '.C..CDDDDDDC..C.',
      '.C..CDDDDDDC..C.',
      '.C..CDDDDDDC..C.',
      '..C.CDDCCDDC.C..',
      '....CDDDDDDC....',
      '.....CCCCCC.....',
      '................',
      '................'
    ],
    palette: (c) => ({ C: c || '#00f0ff', D: '#071428', W: '#ffffff' })
  },
  vibrate_off: {
    rows: [
      '................',
      '.....GGGGGG.....',
      '....GDDDDDDG....',
      '....GDDDDDDG..R.',
      '....GDDDDDDG.R..',
      '....GDDDDDDGR...',
      '....GDDDDDDR....',
      '....GDDDDDRG....',
      '....GDDDDRDG....',
      '....GDDDRDDG....',
      '....GDDRDDDG....',
      '....GDRDDDDG....',
      '...RGDDDDDDG....',
      '..R..GGGGGG.....',
      '................',
      '................'
    ],
    palette: () => ({ G: '#64748b', D: '#0f172a', R: '#ff0055' })
  },
  music_note: {
    rows: [
      '................',
      '......PPPPPPPP..',
      '......PPPPPPPP..',
      '......PP....PP..',
      '......PP....PP..',
      '......PP....PP..',
      '......PP....PP..',
      '......PP....PP..',
      '....PPPP..PPPP..',
      '...PPWWP.PPWWP..',
      '...PPPPP.PPPPP..',
      '....PPP...PPP...',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: (c) => ({ P: c || '#d946ef', W: '#ffffff' })
  },
  play: {
    rows: [
      '................',
      '...CC...........',
      '...CCCC.........',
      '...CCCCCC.......',
      '...CCCCCCCC.....',
      '...CCCCCCCCCC...',
      '...CCCCCCCCCCCC.',
      '...CCCCCCCCCCCCC',
      '...CCCCCCCCCCCCC',
      '...CCCCCCCCCCCC.',
      '...CCCCCCCCCC...',
      '...CCCCCCCC.....',
      '...CCCCCC.......',
      '...CCCC.........',
      '...CC...........',
      '................'
    ],
    palette: (c) => ({ C: c || '#030816' })
  },
  reactor: {
    rows: [
      '.......CC.......',
      '.....CCCCCC.....',
      '...CCDDDDDDCC...',
      '..CDDDPPPPDDDC..',
      '..CDDPDDDDPDDC..',
      '.CDDPDDWWDDPDDC.',
      '.CDDPDWWWWDPDDC.',
      'CCDDPDWWWWDPDDCC',
      'CCDDPDWWWWDPDDCC',
      '.CDDPDWWWWDPDDC.',
      '.CDDPDDWWDDPDDC.',
      '..CDDPDDDDPDDC..',
      '..CDDDPPPPDDDC..',
      '...CCDDDDDDCC...',
      '.....CCCCCC.....',
      '.......CC.......'
    ],
    palette: (c) => ({ C: c || '#00f0ff', P: '#c084fc', D: '#071428', W: '#ffffff' })
  }
};

export function getUiPixelIconSvg(name, options = {}) {
  const def = PIXEL_UI_ICONS[name] || PIXEL_UI_ICONS.dock_missions;
  return renderPixelGridSvg(def.rows, def.palette(options.color), {
    size: options.size || 18,
    className: options.className || 'pixel-icon pixel-sprite-svg',
    bg: options.bg || 'none',
    border: options.border || 'none'
  });
}

// ---------------------------------------------------------------------------
// 7. HIGH-CRAFT 16x16 BADGE & MINI ICON LIBRARY (REPLACES CRUDE 12x12 ICONS)
// ---------------------------------------------------------------------------
const PIXEL_BADGE_ICONS = {
  crystal: {
    rows: [
      '.......CC.......',
      '......CWWC......',
      '.....CWCCWC.....',
      '....CWCCCCWC....',
      '...CWWCCCCBWC...',
      '..CWWCCCCCCBBC..',
      '.CWWCCCCCCCCBBC.',
      '.CCCCCCCCCCBBBC.',
      '..CCCCCCCCBBBC..',
      '...CCCCCCBBBC...',
      '....CCCCBBBC....',
      '.....CCBBBC.....',
      '......CBBB......',
      '.......BB.......',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', B: '#0284c7', W: '#ffffff' }
  },
  energy: {
    rows: [
      '........YY......',
      '.......YWW......',
      '......YWW.......',
      '.....YWWY.......',
      '....YWWYY.......',
      '...YWWYYYYY.....',
      '..YWWWWWWWWY....',
      '.......YYWWY....',
      '......YYWWY.....',
      '.....YYWWY......',
      '....YYWWY.......',
      '....YWWY........',
      '...YYY..........',
      '...Y............',
      '................',
      '................'
    ],
    palette: { Y: '#ffbe0b', W: '#ffffff' }
  },
  overload: {
    rows: [
      '.......OO.......',
      '......OYYO......',
      '.....OYYWYO.....',
      '..R..OYWWYO..R..',
      '.RO..OYYYYO..OR.',
      'ROO.OYYWWYYO.OOR',
      '.RO.OYYWWYYO.OR.',
      '..R..OYYYYO..R..',
      '.....OYWWYO.....',
      '......OYYO......',
      '.......OO.......',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { R: '#ff0055', O: '#ff5500', Y: '#ffbe0b', W: '#ffffff' }
  },
  target: {
    rows: [
      '.......RR.......',
      '.......RR.......',
      '....RRRRRRRR....',
      '...RR......RR...',
      '..R...RRRR...R..',
      '..R..R....R..R..',
      '..R..R.WW.R..R..',
      'RRRR.R.WW.R.RRRR',
      'RRRR.R.WW.R.RRRR',
      '..R..R.WW.R..R..',
      '..R..R....R..R..',
      '..R...RRRR...R..',
      '...RR......RR...',
      '....RRRRRRRR....',
      '.......RR.......',
      '.......RR.......'
    ],
    palette: { R: '#ff0055', W: '#ffffff' }
  },
  speed: {
    rows: [
      '................',
      '........GG......',
      '.......GWWG.....',
      '..GGGGGWWWG.....',
      '.GGGGWWWWWWG....',
      '....GWWWWWWWG...',
      '..GGGWWWWWWWWG..',
      '.GGGGWWWWWWWWWG.',
      '....GWWWWWWWG...',
      '..GGGGGWWWG.....',
      '.......GWWG.....',
      '........GG......',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { G: '#05ffa1', W: '#ffffff' }
  },
  dice: {
    rows: [
      '..BBBBBBBBBBBB..',
      '.BDDDDDDDDDDDDB.',
      '.BDWWDDDDDDWWDB.',
      '.BDWWDDDDDDWWDB.',
      '.BDDDDDDDDDDDDB.',
      '.BDDDDDRRDDDDDB.',
      '.BDDDDDRRDDDDDB.',
      '.BDDDDDDDDDDDDB.',
      '.BDCCDDDDDDCCDB.',
      '.BDCCDDDDDDCCDB.',
      '.BDDDDDDDDDDDDB.',
      '..BBBBBBBBBBBB..',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { B: '#6366f1', D: '#1e1b4b', C: '#00f0ff', R: '#ff0055', W: '#ffffff' }
  },
  fire: {
    rows: [
      '.......R........',
      '......RRR.......',
      '.....RRORR......',
      '....RROOORR.....',
      '...RROOYOORR....',
      '..RROOYYYOORR...',
      '..ROOYYWYYOOR...',
      '..ROOYYWYYOOR...',
      '..ROOYYYYYOOR...',
      '...ROOYYYOOR....',
      '....ROOOOOR.....',
      '.....RRRRR......',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { R: '#ff1744', O: '#ff6b00', Y: '#ffbe0b', W: '#ffffff' }
  },
  skull: {
    rows: [
      '....RRRRRRRR....',
      '..RRWWWWWWWWRR..',
      '.RWWWWWWWWWWWWR.',
      '.RWWDDWWWWDDWWR.',
      '.RWWDDWWWWDDWWR.',
      '.RWWWWWWWWWWWWR.',
      '..RWWWWDDWWWWR..',
      '..RRWWWWWWWWRR..',
      '...RRWRRWRRRR...',
      '...RRWRRWRRRR...',
      '....RRRRRRRR....',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { R: '#ff0055', W: '#f8fafc', D: '#090d1a' }
  },
  bomb: {
    rows: [
      '.........YYW....',
      '........YYWW....',
      '.......OO.......',
      '.....SSSSSS.....',
      '....SDDDDDDS....',
      '...SDWDDDDDDS...',
      '..SDWWDDDDDDDS..',
      '..SDWDDDDDDDDS..',
      '..SDDDDDDDDDDS..',
      '..SDDDDDDDDDDS..',
      '...SDDDDDDDDS...',
      '....SDDDDDDS....',
      '.....SSSSSS.....',
      '................',
      '................',
      '................'
    ],
    palette: { S: '#64748b', D: '#0f172a', O: '#ff5500', Y: '#ffbe0b', W: '#ffffff' }
  },
  gift: {
    rows: [
      '....YY....YY....',
      '...YWWY..YWWY...',
      '....YYYYYYYY....',
      '.RRRRRRYYRRRRRR.',
      '.RWWWWRYYRWWWWR.',
      '.RRRRRRYYRRRRRR.',
      '..RDDDRYYRDDDR..',
      '..RDDDRYYRDDDR..',
      '..RYYYYYYYYYYR..',
      '..RDDDRYYRDDDR..',
      '..RDDDRYYRDDDR..',
      '..RDDDRYYRDDDR..',
      '..RRRRRRRRRRRR..',
      '................',
      '................',
      '................'
    ],
    palette: { R: '#f43f5e', D: '#881337', Y: '#ffbe0b', W: '#ffffff' }
  },
  crown: {
    rows: [
      '................',
      '................',
      '..Y....YY....Y..',
      '..YY..YWWY..YY..',
      '..YYY.YWWY.YYY..',
      '..YYYYYYYYYYYY..',
      '..YOOYWWWWYOOY..',
      '..YYYYYYYYYYYY..',
      '..YROYYYYYYORY..',
      '..YYYYYYYYYYYY..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { Y: '#ffd700', O: '#d97706', R: '#ff0055', W: '#ffffff' }
  },
  sword: {
    rows: [
      '............CC..',
      '...........CWC..',
      '..........CWWC..',
      '.........CWWC...',
      '........CWWC....',
      '.......CWWC.....',
      '......CWWC......',
      '.....CWWC.......',
      '..RR.CWC........',
      '...RRRC.........',
      '....RRR.........',
      '...RRYRR........',
      '..RYY..RR.......',
      '.RYY............',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', W: '#ffffff', R: '#f43f5e', Y: '#ffbe0b' }
  },
  ship: {
    rows: [
      '.......W........',
      '......WCW.......',
      '.....CCWCC......',
      '....CCDWDC......',
      '...CCDDWDDCC....',
      '..CCDDWWWDDCC...',
      '.CCDDDWCCWDDCC..',
      '.CDCCDDDDDCCDC..',
      '.CC..CDCDC..CC..',
      '.....CC.CC......',
      '....OO...OO.....',
      '....YY...YY.....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', D: '#0c1f3a', W: '#ffffff', O: '#ff5500', Y: '#ffbe0b' }
  },
  pilot: {
    rows: [
      '....CCCCCCCC....',
      '...CDDDDDDDDC...',
      '..CDDDDDDDDDDC..',
      '..CDWWWWWWWWDC..',
      '..CDWBBBBBBWDC..',
      '..CDWBBBBBBWDC..',
      '..CDWWWWWWWWDC..',
      '...CDDDDDDDDC...',
      '....CCCCCCCC....',
      '...CCDDDDDDCC...',
      '..CDDDDDDDDDDC..',
      '..CCCCCCCCCCCC..',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#38bdf8', B: '#0284c7', D: '#0c1b33', W: '#ffffff' }
  },
  freeze: {
    rows: [
      '.......W........',
      '......WCW.......',
      '..W...CCC...W...',
      '...C..CCC..C....',
      '....CCWWWCC.....',
      '....CWWCWWC.....',
      '..CCCWCCCWCCC...',
      'WWCCCCWWWCCCCWW.',
      '..CCCWCCCWCCC...',
      '....CWWCWWC.....',
      '....CCWWWCC.....',
      '...C..CCC..C....',
      '..W...CCC...W...',
      '......WCW.......',
      '.......W........',
      '................'
    ],
    palette: { C: '#38bdf8', W: '#ecfeff' }
  },
  lock: {
    rows: [
      '.....RRRRRR.....',
      '....R......R....',
      '...R........R...',
      '...R........R...',
      '...R........R...',
      '..RRRRRRRRRRRR..',
      '..RDDDDDDDDDDR..',
      '..RDDDRRRRDDDR..',
      '..RDDDRWWRDDDR..',
      '..RDDDRRRRDDDR..',
      '..RDDDDWWDDDDR..',
      '..RDDDDWWDDDDR..',
      '..RRRRRRRRRRRR..',
      '................',
      '................',
      '................'
    ],
    palette: { R: '#ff4d4d', D: '#1f0810', W: '#ffffff' }
  },
  check: {
    rows: [
      '................',
      '................',
      '............GG..',
      '...........GWG..',
      '..........GWWG..',
      '.........GWWG...',
      '..GG....GWWG....',
      '.GWWG..GWWG.....',
      '..GWWGGWWG......',
      '...GWWWWG.......',
      '....GWWG........',
      '.....GG.........',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { G: '#05ffa1', W: '#ffffff' }
  },
  coin: {
    rows: [
      '....YYYYYYYY....',
      '...YOOOOOOOOY...',
      '..YOYYYYYYYYOY..',
      '..YOYWWWWWWYOY..',
      '..YOYWYYYYWYOY..',
      '..YOYWYWWYWYOY..',
      '..YOYWYWWYWYOY..',
      '..YOYWYWWYWYOY..',
      '..YOYWYYYYWYOY..',
      '..YOYWWWWWWYOY..',
      '..YOYYYYYYYYOY..',
      '...YOOOOOOOOY...',
      '....YYYYYYYY....',
      '................',
      '................',
      '................'
    ],
    palette: { Y: '#ffd700', O: '#d97706', W: '#ffffff' }
  },
  trophy: {
    rows: [
      '...YYYYYYYYYY...',
      '.YYYWWWWWWWWYYY.',
      '.YOYWWWWWWWWYOY.',
      '.YOYOYYYYYYOYOY.',
      '.YOYOYYYYYYOYOY.',
      '..YYOYYYYYYOYY..',
      '...YYYYYYYYYY...',
      '....YYYYYYYY....',
      '......YYYY......',
      '......YYYY......',
      '.....YYYYYY.....',
      '....YYYYYYYY....',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................'
    ],
    palette: { Y: '#ffd700', O: '#d97706', W: '#ffffff' }
  },
  chart: {
    rows: [
      '................',
      '..........YY....',
      '..........YW....',
      '..........YY....',
      '......GG..YY....',
      '......GW..YY....',
      '......GG..YY....',
      '..CC..GG..YY....',
      '..CW..GG..YY....',
      '..CC..GG..YY....',
      '..CC..GG..YY....',
      '.SSSSSSSSSSSSSS.',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', G: '#05ffa1', Y: '#ffd700', S: '#64748b', W: '#ffffff' }
  },
  medal_gold: {
    rows: [
      '.....BBBBBB.....',
      '.....BWWWWB.....',
      '......BBBB......',
      '....YYYYYYYY....',
      '...YOOOOOOOOY...',
      '..YOYYYYYYYYOY..',
      '..YOYWWYYWWYOY..',
      '..YOYWYYYYWYOY..',
      '..YOYWWYYWWYOY..',
      '..YOYYYYYYYYOY..',
      '...YOOOOOOOOY...',
      '....YYYYYYYY....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { B: '#3b82f6', Y: '#ffd700', O: '#d97706', W: '#ffffff' }
  },
  medal_silver: {
    rows: [
      '.....BBBBBB.....',
      '.....BWWWWB.....',
      '......BBBB......',
      '....SSSSSSSS....',
      '...SDDDDDDDDS...',
      '..SDSSSSSSSSDS..',
      '..SDSWWSSWWSDS..',
      '..SDSWSSSSWSDS..',
      '..SDSWWSSWWSDS..',
      '..SDSSSSSSSSDS..',
      '...SDDDDDDDDS...',
      '....SSSSSSSS....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { B: '#3b82f6', S: '#cbd5e1', D: '#64748b', W: '#ffffff' }
  },
  medal_bronze: {
    rows: [
      '.....BBBBBB.....',
      '.....BWWWWB.....',
      '......BBBB......',
      '....OOOOOOOO....',
      '...ODDDDDDDDO...',
      '..ODOOOOOOOODO..',
      '..ODOWWOOWWODO..',
      '..ODOWOOOOWODO..',
      '..ODOWWOOWWODO..',
      '..ODOOOOOOOODO..',
      '...ODDDDDDDDO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { B: '#3b82f6', O: '#cd7f32', D: '#7c2d12', W: '#ffffff' }
  },
  rocket: {
    rows: [
      '.......RR.......',
      '......RWWC......',
      '.....RWWWWC.....',
      '.....RCCCCR.....',
      '....RCWWWWCR....',
      '....RCCBBCCR....',
      '....RCCCCCC.....',
      '...RRCCCCCCRR...',
      '..RRRCCCCCCRRR..',
      '..RR.RCCCCR.RR..',
      '.....RR..RR.....',
      '.....YY..YY.....',
      '....YYYYYYYY....',
      '.....YYWWYY.....',
      '......YYYY......',
      '.......YY.......'
    ],
    palette: { R: '#ff0055', C: '#00f0ff', B: '#0284c7', Y: '#ffbe0b', W: '#ffffff' }
  },
  sparkles: {
    rows: [
      '.......YY.......',
      '.......YY.......',
      '......YWWY......',
      '.....YWWWWY.....',
      '..YY..YWWY..CC..',
      '.YWWY..YY..CWWC.',
      '..YY........CC..',
      '........YY......',
      '.......YWWY.....',
      '......YWWWWY....',
      '.....YWWYYWWY...',
      '......YWWWWY....',
      '.......YWWY.....',
      '........YY......',
      '................',
      '................'
    ],
    palette: { Y: '#ffbe0b', C: '#00f0ff', W: '#ffffff' }
  },
  magma: {
    rows: [
      '.......OO.......',
      '......OOOO......',
      '.....OYYYYO.....',
      '....OYYWWYYO....',
      '...OOYWWWWYOO...',
      '..RROYYWWYYORR..',
      '..RROOYYYYOORR..',
      '.RRDDROOOORDDRR.',
      '.RRDDRRRRRRDDRR.',
      '..RRDDRRRRDDRR..',
      '...RRDDDDDDRR...',
      '....RRRRRRRR....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { R: '#ff1744', O: '#ff6b00', Y: '#ffbe0b', D: '#3b0a0a', W: '#ffffff' }
  },
  quantum: {
    rows: [
      '.....CCCCCC.....',
      '...CC......CC...',
      '..C...PPPP...C..',
      '.C...PWWWWP...C.',
      '.C..PWCCCCWP..C.',
      'C...WCCWWCCW...C',
      'C...WCCWWCCW...C',
      '.C..PWCCCCWP..C.',
      '.C...PWWWWP...C.',
      '..C...PPPP...C..',
      '...CC......CC...',
      '.....CCCCCC.....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', P: '#c084fc', W: '#ffffff' }
  },
  toxic: {
    rows: [
      '.....GGGGGG.....',
      '....GWWWWWWG....',
      '....GDDDDDDG....',
      '.....GGGGGG.....',
      '....GGDDDDGG....',
      '...GGDGGGGDGG...',
      '..GGDGWWWWGDGG..',
      '..GGDGGGGGGDGG..',
      '..GGDGGWWGGDGG..',
      '..GGDGGGGGGDGG..',
      '...GGDDDDDDGG...',
      '....GGGGGGGG....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { G: '#05ffa1', D: '#063320', W: '#ffffff' }
  },
  void: {
    rows: [
      '....PPPPPPPP....',
      '..PPDDDDDDDDPP..',
      '.PPDDPPPPPDDPP..',
      '.PDDPDDDDDDPDDP.',
      'PDDPDDWWWWDDPDDP',
      'PDDPDDWDDWDDPDDP',
      'PDDPDDWDDWDDPDDP',
      'PDDPDDWWWWDDPDDP',
      '.PDDPDDDDDDPDDP.',
      '.PPDDPPPPPDDPP..',
      '..PPDDDDDDDDPP..',
      '....PPPPPPPP....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { P: '#a855f7', D: '#0f051d', W: '#e879f9' }
  }
};

export function getBadgePixelSvg(name, sizeClass = 'sm') {
  const def = PIXEL_UPGRADES[name] || PIXEL_BADGE_ICONS[name] || null;
  if (!def) return '';
  const sizeMap = { xs: 12, sm: 15, md: 20, lg: 28 };
  const px = sizeMap[sizeClass] || 15;
  return renderPixelGridSvg(def.rows, def.palette, {
    size: px,
    className: `pixel-icon pixel-icon-${sizeClass}`,
    bg: 'none',
    border: 'none'
  });
}
