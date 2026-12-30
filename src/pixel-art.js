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
// 5. LEVEL-UP & ARCHIVE CODEX SPRITES (16x16 Crisp Pixel Art)
// ---------------------------------------------------------------------------
const PIXEL_UPGRADES = {
  laser: {
    color: '#00f0ff',
    rows: [
      '....W......W....',
      '...WCW....WCW...',
      '...WCW....WCW...',
      '...CCC....CCC...',
      '...CDC....CDC...',
      '...CDC....CDC...',
      '...CDCCCCCCDC...',
      '...CDCCWWCCDC...',
      '...CDCCWWCCDC...',
      '...CDCCCCCCDC...',
      '...CDC....CDC...',
      '...CDC....CDC...',
      '...CCC....CCC...',
      '....D......D....',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', D: '#072442', W: '#ffffff' }
  },
  fireRate: {
    color: '#ffbe0b',
    rows: [
      '........YY......',
      '.......YWW......',
      '......YWW.......',
      '.....YWWY.......',
      '....YWWYY.......',
      '...YWWYYYYYY....',
      '...WWWWWWWWY....',
      '.......YYWWY....',
      '......YYWWY.....',
      '.....YYWWY......',
      '....YYWWY.......',
      '.....WWY........',
      '....YYY.........',
      '...YY...........',
      '................',
      '................'
    ],
    palette: { Y: '#ffbe0b', W: '#ffffff' }
  },
  missiles: {
    color: '#ff5500',
    rows: [
      '.......RR.......',
      '......RRRR......',
      '......RWW R.....'.replace(/ /g, 'R'),
      '.....WWWWWW.....',
      '.....WWDDWW.....',
      '.....WWDDWW.....',
      '....OWWWWWWO....',
      '...OOWWWWWWO....',
      '..OOOWWWWWWO....',
      '..OO.WWWWWW.OO..',
      '.....OYYYYO.....',
      '......OYYO......',
      '.......WW.......',
      '.......YY.......',
      '................',
      '................'
    ],
    palette: { R: '#ff0055', O: '#ff5500', Y: '#ffd700', W: '#e2e8f0', D: '#334155' }
  },
  tesla: {
    color: '#38bdf8',
    rows: [
      '..C..........C..',
      '...CC......CC...',
      '....C..CC..C....',
      '.....CCWWCC.....',
      '....CCWWWWCC....',
      '...CCWWCCWWCC...',
      '..CCWWCCCCWWCC..',
      '..CCWWCCCCWWCC..',
      '...CCWWCCWWCC...',
      '....CCWWWWCC....',
      '.....CCWWCC.....',
      '....C..CC..C....',
      '...CC......CC...',
      '..C..........C..',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', W: '#ffffff' }
  },
  drones: {
    color: '#05ffa1',
    rows: [
      '.......GG.......',
      '......GDDG......',
      '.....GDDDDG.....',
      '..GG.GDDDDG.GG..',
      '.GDDGGWWWWGGDDG.',
      '.GDDGGWGGWGGDDG.',
      '.GDDGGWGGWGGDDG.',
      '.GDDGGWWWWGGDDG.',
      '..GG.GDDDDG.GG..',
      '.....GDDDDG.....',
      '......GDDG......',
      '.......GG.......',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { G: '#05ffa1', D: '#06261d', W: '#ffffff' }
  },
  emp: {
    color: '#ff0055',
    rows: [
      '.......RR.......',
      '....RRR..RRR....',
      '..RR........RR..',
      '.R....RRRR....R.',
      '.R..RRWWWWWR..R.',
      'R..RWW....WWR..R',
      'R..RW..RR..WR..R',
      'R..RW..WW..WR..R',
      'R..RW..RR..WR..R',
      'R..RWW....WWR..R',
      '.R..RRWWWWWR..R.',
      '.R....RRRR....R.',
      '..RR........RR..',
      '....RRR..RRR....',
      '.......RR.......',
      '................'
    ],
    palette: { R: '#ff0055', W: '#ffffff' }
  },
  shield: {
    color: '#00f0ff',
    rows: [
      '.....CCCCCC.....',
      '...CCDDDDDDCC...',
      '..CDDDDDDDDDDC..',
      '..CDDDCCCCDDDC..',
      '..CDDCWWWWCDDC..',
      '..CDDCWCCWCDDC..',
      '..CDDCWCCWCDDC..',
      '..CDDCWWWWCDDC..',
      '..CDDDCCCCDDDC..',
      '...CDDDDDDDDC...',
      '....CCDDDDCC....',
      '.....CCDDCC.....',
      '......CCCC......',
      '.......CC.......',
      '................',
      '................'
    ],
    palette: { C: '#00f0ff', D: '#071c33', W: '#ffffff' }
  },
  magnet: {
    color: '#a855f7',
    rows: [
      '....W......W....',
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
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { P: '#a855f7', R: '#ff0055', C: '#00f0ff', W: '#ffffff' }
  },
  hull: {
    color: '#10b981',
    rows: [
      '................',
      '...GG......GG...',
      '..GGGG....GGGG..',
      '.GGWWGG..GGGGGG.',
      '.GGWWGGGGGGGGGG.',
      '.GGGGGGGGGGGGGG.',
      '.GGGGGGGGGGGGGG.',
      '..GGGGGGGGGGGG..',
      '...GGGGGGGGGG...',
      '....GGGGGGGG....',
      '.....GGGGGG.....',
      '......GGGG......',
      '.......GG.......',
      '................',
      '................',
      '................'
    ],
    palette: { G: '#10b981', W: '#a7f3d0' }
  },
  wingman: {
    color: '#38bdf8',
    rows: [
      '.......C........',
      '......CWC.......',
      '.....CCWCC......',
      '..C..CDWDC..C...',
      '.CWC.CDCDC.CWC..',
      '.CDCCCDDDCCCDC..',
      '.CDDDCCWCCDDDC..',
      '..CC.CDCDC.CC...',
      '.....CC.CC......',
      '.....O...O......',
      '.....W...W......',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#38bdf8', D: '#0c1f3a', W: '#ffffff', O: '#00f0ff' }
  },
  plasmaSaw: {
    color: '#f43f5e',
    rows: [
      '.......RR.......',
      '...R...RR...R...',
      '..RRR.RRRR.RRR..',
      '...RRRRRRRRRR...',
      '....RRWWWWRR....',
      '..RRRWWDDWWRRR..',
      '.RRRRWDWWDWRRRR.',
      '.RRRRWDWWDWRRRR.',
      '..RRRWWDDWWRRR..',
      '....RRWWWWRR....',
      '...RRRRRRRRRR...',
      '..RRR.RRRR.RRR..',
      '...R...RR...R...',
      '.......RR.......',
      '................',
      '................'
    ],
    palette: { R: '#f43f5e', W: '#ffffff', D: '#260814' }
  },
  proximityMines: {
    color: '#f97316',
    rows: [
      '.......O........',
      '..O....O....O...',
      '...O..OOO..O....',
      '....OODDDDOO....',
      '...OODDRRDDOO...',
      '..OODDRWWRDDOO..',
      'OOOODDRWWRDDOOOO',
      '..OODDRWWRDDOO..',
      '...OODDRRDDOO...',
      '....OODDDDOO....',
      '...O..OOO..O....',
      '..O....O....O...',
      '.......O........',
      '................',
      '................',
      '................'
    ],
    palette: { O: '#f97316', R: '#ff0055', D: '#1f150a', W: '#ffffff' }
  },
  thermalBeam: {
    color: '#fb923c',
    rows: [
      '......OYYO......',
      '.....OYYYYO.....',
      '.....OYWWYO.....',
      '.....OYWWYO.....',
      '.....OYWWYO.....',
      '.....OYWWYO.....',
      '.....OYWWYO.....',
      '....OOYWWYOO....',
      '...OORYWWYROO...',
      '...ORRYWWYRRO...',
      '...OORYWWYROO...',
      '....OOYWWYOO....',
      '.....OYYYYO.....',
      '......OYYO......',
      '................',
      '................'
    ],
    palette: { O: '#ff5500', Y: '#ffd700', R: '#ff0055', W: '#ffffff' }
  },
  cryoShards: {
    color: '#67e8f9',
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
  power_core: {
    color: '#ffbe0b',
    rows: [
      '....YYYYYYYY....',
      '...YDDDDDDDDY...',
      '..YDDYYYYYYDDY..',
      '..YDYWWWWWWYDY..',
      '..YDYWYYYYWYDY..',
      '..YDYWYWWYWYDY..',
      '..YDYWYWWYWYDY..',
      '..YDYWYYYYWYDY..',
      '..YDYWWWWWWYDY..',
      '..YDDYYYYYYDDY..',
      '...YDDDDDDDDY...',
      '....YYYYYYYY....',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { Y: '#ffbe0b', D: '#1c1507', W: '#ffffff' }
  },
  cooldown_cooler: {
    color: '#38bdf8',
    rows: [
      '....CCCCCCCC....',
      '..CCDDDDDDDDCC..',
      '..CDDDWWWWDDDC..',
      '..CDDWCCCCWDDC..',
      '..CDDWCDDCWDDC..',
      '..CDDWCDDCWDDC..',
      '..CDDWCCCCWDDC..',
      '..CDDDWWWWDDDC..',
      '..CDDDDDDDDDDC..',
      '...CCDDDDDDCC...',
      '....CCCCCCCC....',
      '......C..C......',
      '.....WW..WW.....',
      '................',
      '................',
      '................'
    ],
    palette: { C: '#38bdf8', D: '#081b33', W: '#ffffff' }
  },
  crystal_shrapnel: {
    color: '#bf5af2',
    rows: [
      '.......P........',
      '..P...PPP...P...',
      '...P.PPWPP.P....',
      '....PPWWWPP.....',
      '...PPWWWWWPP....',
      '..PPWWCCCWWPP...',
      '..PPWCCCCCWPP...',
      '...PPCCCCCPP....',
      '....PPCCCPP.....',
      '...P.PPCPP.P....',
      '..P...PPP...P...',
      '.......P........',
      '................',
      '................',
      '................',
      '................'
    ],
    palette: { P: '#bf5af2', C: '#00f0ff', W: '#ffffff' }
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
  lb_heal: 'hull',
  lb_crystals: 'crystal_shrapnel'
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
