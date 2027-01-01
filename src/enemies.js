// === DÜŞMANLAR, METEORLAR, XP KRİSTALLERİ & MERMİLER ===
import { t } from './i18n.js';
import { gemPool, swarmerPool, enemyProjectilePool } from './pool-manager.js';
import { ENEMY_BASE_HP, BOSS_ROSTER_HP, BOSS_COMBAT_TUNING } from './balance.js';
import { BOSS_SIGNATURE_MECHANICS } from './campaign-director.js';
import { drawCachedNeonGlow } from './particles.js';

export const BOSS_ROSTER = {
  boss_vanguard: {
    id: 'boss_vanguard',
    name: 'ÖNCÜ KOMUTAN',
    subtitle: 'KORSAN ÖNCÜ GEMİSİ',
    title: 'PROLOG • ÖNCÜ BASKINI',
    color: '#ffbe0b',
    enragedColor: '#ff5500',
    coreColor: '#00f0ff',
    radius: 38,
    baseHp: BOSS_ROSTER_HP.boss_vanguard,
    speedX: 1.45,
    score: 1200
  },
  boss_dreadnought: {
    id: 'boss_dreadnought',
    name: 'KARA MUHAFIZ',
    subtitle: 'AĞIR DREADNOUGHT',
    title: 'SEKTÖR 1 • AMİRAL',
    color: '#ff0055',
    enragedColor: '#ff1744',
    coreColor: '#ffbe0b',
    radius: 52,
    baseHp: BOSS_ROSTER_HP.boss_dreadnought,
    speedX: 1.15,
    score: 2500
  },
  boss_nebula: {
    id: 'boss_nebula',
    name: 'NEBULA GÖZCÜSÜ',
    subtitle: 'SİBERNETİK ÇEKİRDEK',
    title: 'SEKTÖR 2 • GÖZCÜ',
    color: '#00f0ff',
    enragedColor: '#bf5af2',
    coreColor: '#05ffa1',
    radius: 56,
    baseHp: BOSS_ROSTER_HP.boss_nebula,
    speedX: 1.25,
    score: 3400
  },
  boss_titan: {
    id: 'boss_titan',
    name: 'DEMİR TİTAN',
    subtitle: 'MEKA SAVAŞ GEMİSİ',
    title: 'SEKTÖR 3 • YIKICI',
    color: '#05ffa1',
    enragedColor: '#10b981',
    coreColor: '#f59e0b',
    radius: 55,
    baseHp: BOSS_ROSTER_HP.boss_titan,
    speedX: 1.2,
    score: 4200
  },
  boss_chrono: {
    id: 'boss_chrono',
    name: 'KRONOS HÜKÜMDARI',
    subtitle: 'KADİM ALTIN AMİRAL',
    title: 'SEKTÖR 4 • HÜKÜMDAR',
    color: '#ffbe0b',
    enragedColor: '#ff5500',
    coreColor: '#ffffff',
    radius: 58,
    baseHp: BOSS_ROSTER_HP.boss_chrono,
    speedX: 1.35,
    score: 5200
  },
  boss_apex: {
    id: 'boss_apex',
    name: 'KUANTUM APEX',
    subtitle: 'BOYUTLAR ARASI AVCI',
    title: 'SEKTÖR 5 • UÇURUM HAKİMİ',
    color: '#c084fc',
    enragedColor: '#f43f5e',
    coreColor: '#38bdf8',
    radius: 60,
    baseHp: BOSS_ROSTER_HP.boss_apex,
    speedX: 1.45,
    score: 7000
  }
};

export const PIXEL_BOSSES = {
  boss_vanguard: {
    p: 3.5,
    palette: {
      1: '#150d1b',
      2: '#ffbe0b',
      3: '#ffffff',
      4: '#00f0ff',
      5: '#ff5500',
      6: '#ffd700'
    },
    rows: [
      [0,0,0,0,5,5,0,0,0,0],
      [0,0,0,2,2,2,2,0,0,0],
      [0,0,2,4,4,4,4,2,0,0],
      [0,2,2,1,3,3,1,2,2,0],
      [2,2,1,1,4,4,1,1,2,2],
      [2,1,1,2,2,2,2,1,1,2],
      [2,2,2,1,4,4,1,2,2,2],
      [1,2,1,1,2,2,1,1,2,1],
      [0,1,1,2,6,6,2,1,1,0],
      [0,0,1,1,6,6,1,1,0,0]
    ]
  },
  boss_dreadnought: {
    p: 4.2,
    palette: {
      1: '#150d1b',
      2: '#ff0055',
      3: '#ffffff',
      4: '#ffbe0b',
      5: '#ff3d00',
      6: '#ff0077'
    },
    rows: [
      [0,0,0,0,5,5,0,0,0,0,0,0],
      [0,0,0,0,5,5,0,0,0,0,0,0],
      [0,0,0,2,1,1,2,0,0,0,0,0],
      [0,0,2,2,4,4,2,2,0,0,0,0],
      [0,2,2,1,4,4,1,2,2,0,0,0],
      [2,2,1,1,3,3,1,1,2,2,0,0],
      [2,1,1,2,2,2,2,1,1,2,0,0],
      [2,1,2,2,4,4,2,2,1,2,2,0],
      [2,2,2,1,4,4,1,2,2,2,2,2],
      [1,2,1,1,2,2,1,1,2,1,2,2],
      [1,1,1,2,2,2,2,1,1,1,1,2],
      [0,1,1,2,1,1,2,1,1,0,1,2],
      [0,0,1,1,1,1,1,1,0,0,0,2],
      [0,0,1,2,2,2,2,1,0,0,0,1],
      [0,0,0,1,6,6,1,0,0,0,0,0],
      [0,0,0,0,6,6,0,0,0,0,0,0]
    ]
  },
  boss_nebula: {
    p: 4.2,
    palette: {
      1: '#071829',
      2: '#00f0ff',
      3: '#ffffff',
      4: '#05ffa1',
      5: '#bf5af2',
      6: '#00e5ff'
    },
    rows: [
      [0,0,0,2,2,2,2,2,0,0,0,0],
      [0,0,2,2,1,1,1,2,2,0,0,0],
      [0,2,2,1,5,5,1,1,2,2,0,0],
      [2,2,1,5,5,5,5,1,1,2,0,0],
      [2,1,5,5,2,2,5,5,1,2,2,0],
      [2,1,5,2,4,4,2,5,1,1,2,2],
      [2,1,5,2,4,3,2,5,1,1,2,2],
      [2,1,5,2,4,4,2,5,1,1,2,2],
      [2,1,5,5,2,2,5,5,1,2,2,0],
      [2,2,1,5,5,5,5,1,1,2,0,0],
      [0,2,2,1,5,5,1,1,2,2,0,0],
      [0,0,2,2,1,1,1,2,2,0,0,0],
      [0,0,0,2,2,6,6,2,0,0,0,0],
      [0,0,0,0,6,6,0,0,0,0,0,0]
    ]
  },
  boss_titan: {
    p: 4.3,
    palette: {
      1: '#0a1f18',
      2: '#05ffa1',
      3: '#ffffff',
      4: '#ffbe0b',
      5: '#10b981',
      6: '#34d399'
    },
    rows: [
      [0,0,0,0,0,0,2,2,0,0,2,2],
      [0,0,0,0,0,2,1,1,2,2,4,4],
      [0,0,0,2,2,1,2,1,1,2,4,4],
      [0,0,2,2,1,1,2,2,1,1,2,2],
      [0,2,2,1,1,1,1,1,1,1,1,2],
      [2,2,1,1,5,5,1,1,1,1,1,2],
      [2,1,1,5,5,5,5,1,1,1,1,2],
      [2,1,1,1,5,5,1,1,1,1,1,2],
      [2,2,1,1,1,1,1,1,2,2,2,2],
      [0,2,2,1,1,1,1,2,2,0,0,0],
      [0,0,2,3,3,3,3,2,0,0,0,0],
      [0,0,2,1,3,1,3,2,0,0,0,0],
      [0,0,2,2,5,5,2,2,0,0,0,0],
      [0,0,0,2,5,5,2,0,0,0,0,0],
      [0,0,0,0,6,6,0,0,0,0,0,0]
    ]
  },
  boss_chrono: {
    p: 4.4,
    palette: {
      1: '#261a06',
      2: '#ffbe0b',
      3: '#ffffff',
      4: '#ff5722',
      5: '#f59e0b',
      6: '#ff9100'
    },
    rows: [
      [0,0,0,0,3,3,0,0,0,0,0,0],
      [0,0,0,2,3,3,2,0,0,0,0,0],
      [0,0,2,2,1,1,2,2,0,0,0,0],
      [0,2,2,1,4,4,1,2,2,0,0,0],
      [2,2,1,4,3,3,4,1,2,2,0,0],
      [2,1,4,3,3,3,3,4,1,2,5,5],
      [2,1,4,3,3,3,3,4,1,2,5,5],
      [2,2,1,4,3,3,4,1,2,2,5,5],
      [1,2,2,1,4,4,1,2,2,1,5,5],
      [1,1,2,2,1,1,2,2,1,1,5,5],
      [1,1,1,2,2,2,2,1,1,1,1,5],
      [0,1,1,2,1,1,2,1,1,0,0,0],
      [0,0,1,2,6,6,2,1,0,0,0,0],
      [0,0,0,6,6,6,6,0,0,0,0,0]
    ]
  },
  boss_apex: {
    p: 4.4,
    palette: {
      1: '#130a24',
      2: '#c084fc',
      3: '#38bdf8',
      4: '#f43f5e',
      5: '#ec4899',
      6: '#818cf8'
    },
    rows: [
      [0,0,0,0,4,4,0,0,0,0,0,5],
      [0,0,0,2,4,4,2,0,0,0,5,5],
      [0,0,2,2,1,1,2,2,0,5,5,0],
      [0,2,2,1,3,3,1,2,2,5,0,0],
      [2,2,1,3,4,4,3,1,2,2,0,0],
      [2,1,3,4,4,4,4,3,1,2,0,0],
      [2,1,3,4,4,4,4,3,1,2,2,0],
      [2,2,1,3,4,4,3,1,2,2,2,2],
      [1,2,2,1,3,3,1,2,2,1,1,2],
      [1,1,2,2,1,1,2,2,1,1,1,1],
      [0,1,1,2,2,2,2,1,1,0,0,0],
      [0,0,1,2,6,6,2,1,0,0,0,0],
      [0,0,0,6,6,6,6,0,0,0,0,0]
    ]
  }
};


export const PIXEL_SHIPS = {
  // Symmetric half-rows (index 0 = center column, mirrored left/right).
  // Palette conventions: 1=dark hull, 2=primary neon/outline, 3=specular white, 4=cockpit/core, 5=mid armor, 6=thruster flame
  scout: {
    p: 3.1,
    palette: {
      1: '#0f172a',
      2: '#00f0ff',
      3: '#ffffff',
      4: '#38bdf8',
      5: '#1e3a5f',
      6: '#ff6b00'
    },
    rows: [
      [0, 6, 6, 0, 0, 0, 0],
      [0, 2, 1, 2, 0, 0, 0],
      [2, 5, 1, 5, 2, 0, 0],
      [1, 5, 1, 1, 5, 2, 0],
      [1, 4, 5, 1, 1, 5, 2],
      [4, 3, 4, 5, 1, 2, 2],
      [4, 3, 4, 2, 2, 0, 0],
      [5, 4, 5, 2, 0, 0, 0],
      [1, 2, 2, 0, 0, 0, 0],
      [2, 3, 0, 0, 0, 0, 0],
      [2, 0, 0, 0, 0, 0, 0]
    ]
  },
  cruiser: {
    p: 3.4,
    palette: {
      1: '#111827',
      2: '#ff0055',
      3: '#ffffff',
      4: '#ffbe0b',
      5: '#334155',
      6: '#ff4500'
    },
    rows: [
      [0, 6, 6, 0, 6, 6, 0, 0],
      [0, 2, 5, 2, 2, 5, 2, 0],
      [2, 5, 1, 5, 5, 1, 5, 2],
      [5, 1, 1, 5, 1, 1, 5, 2],
      [1, 4, 4, 1, 5, 1, 2, 2],
      [4, 3, 4, 5, 1, 5, 2, 0],
      [4, 3, 4, 1, 5, 2, 2, 0],
      [5, 1, 5, 1, 2, 2, 0, 0],
      [1, 5, 1, 2, 2, 0, 0, 0],
      [2, 3, 2, 2, 0, 0, 0, 0],
      [2, 2, 0, 0, 0, 0, 0, 0]
    ]
  },
  dive_bomber: {
    p: 3.1,
    palette: {
      1: '#240915',
      2: '#ff0055',
      3: '#ffffff',
      4: '#ffbe0b',
      5: '#881337',
      6: '#ff5500'
    },
    rows: [
      [0, 6, 6, 0, 0, 0, 0],
      [0, 2, 1, 2, 0, 0, 0],
      [2, 5, 1, 5, 2, 0, 0],
      [5, 1, 5, 1, 5, 2, 0],
      [4, 3, 4, 5, 1, 5, 2],
      [4, 4, 1, 2, 1, 5, 2],
      [5, 1, 2, 0, 2, 2, 2],
      [2, 5, 2, 0, 0, 2, 0],
      [2, 3, 0, 0, 0, 0, 0],
      [3, 2, 0, 0, 0, 0, 0],
      [2, 0, 0, 0, 0, 0, 0]
    ]
  },
  kamikaze: {
    p: 3.0,
    palette: {
      1: '#2b0a0a',
      2: '#ff1744',
      3: '#ffffff',
      4: '#ffbe0b',
      5: '#b91c1c',
      6: '#ffd700'
    },
    rows: [
      [6, 6, 0, 0, 0, 0],
      [2, 5, 2, 0, 0, 0],
      [5, 1, 5, 2, 0, 0],
      [4, 3, 1, 5, 2, 0],
      [4, 4, 5, 1, 5, 2],
      [5, 4, 1, 2, 2, 2],
      [2, 5, 2, 0, 0, 2],
      [2, 3, 0, 0, 0, 0],
      [3, 2, 0, 0, 0, 0],
      [2, 0, 0, 0, 0, 0]
    ]
  },
  escort_fighter: {
    p: 3.0,
    palette: {
      1: '#0a1f36',
      2: '#38bdf8',
      3: '#ffffff',
      4: '#05ffa1',
      5: '#0284c7',
      6: '#00f0ff'
    },
    rows: [
      [0, 6, 6, 0, 0, 0],
      [0, 2, 1, 2, 0, 0],
      [2, 5, 1, 5, 2, 0],
      [1, 4, 5, 1, 5, 2],
      [4, 3, 4, 5, 2, 2],
      [5, 4, 1, 2, 0, 0],
      [2, 5, 2, 0, 0, 0],
      [2, 3, 0, 0, 0, 0],
      [2, 0, 0, 0, 0, 0]
    ]
  },
  shield_vanguard: {
    p: 3.4,
    palette: {
      1: '#0b192c',
      2: '#38bdf8',
      3: '#ffffff',
      4: '#00f0ff',
      5: '#1e40af',
      6: '#0ea5e9'
    },
    rows: [
      [0, 6, 6, 0, 6, 0, 0, 0],
      [2, 5, 1, 5, 5, 2, 0, 0],
      [5, 1, 1, 5, 1, 5, 2, 0],
      [1, 4, 4, 1, 5, 1, 5, 2],
      [4, 3, 4, 5, 1, 5, 4, 2],
      [5, 4, 5, 1, 5, 4, 2, 2],
      [2, 5, 4, 4, 4, 2, 2, 0],
      [4, 3, 3, 4, 2, 2, 0, 0],
      [2, 4, 4, 2, 0, 0, 0, 0],
      [0, 2, 2, 0, 0, 0, 0, 0]
    ]
  },
  elite_scout: {
    p: 3.5,
    palette: {
      1: '#1f1608',
      2: '#ffbe0b',
      3: '#ffffff',
      4: '#00f0ff',
      5: '#d97706',
      6: '#ff5500'
    },
    rows: [
      [0, 6, 6, 0, 6, 0, 0, 0],
      [0, 2, 1, 2, 2, 2, 0, 0],
      [2, 5, 1, 5, 1, 5, 2, 0],
      [5, 1, 5, 1, 5, 1, 5, 2],
      [1, 4, 4, 5, 1, 5, 2, 2],
      [4, 3, 4, 1, 5, 2, 3, 0],
      [4, 3, 4, 5, 2, 2, 0, 0],
      [5, 1, 5, 2, 0, 0, 0, 0],
      [2, 5, 2, 0, 0, 0, 0, 0],
      [2, 3, 0, 0, 0, 0, 0, 0],
      [3, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  interceptor: {
    p: 2.9,
    palette: {
      1: '#0c192c',
      2: '#00f0ff',
      3: '#ffffff',
      4: '#38bdf8',
      5: '#0369a1',
      6: '#ff0055'
    },
    rows: [
      [0, 6, 0, 0, 0, 0],
      [2, 1, 2, 0, 0, 0],
      [5, 4, 5, 2, 0, 0],
      [4, 3, 4, 5, 2, 2],
      [4, 3, 4, 1, 4, 3],
      [5, 4, 5, 2, 2, 2],
      [2, 1, 2, 0, 0, 0],
      [0, 2, 0, 0, 0, 0]
    ]
  },
  cargo_freighter: {
    p: 3.3,
    palette: {
      1: '#1e1b4b',
      2: '#ffd700',
      3: '#ffffff',
      4: '#00f0ff',
      5: '#4338ca',
      6: '#ff9500'
    },
    rows: [
      [0, 6, 6, 0, 6, 0, 0],
      [2, 5, 5, 2, 5, 2, 0],
      [5, 1, 1, 5, 1, 5, 2],
      [1, 2, 2, 1, 5, 1, 2],
      [2, 4, 3, 2, 1, 5, 2],
      [2, 3, 4, 2, 1, 5, 2],
      [1, 2, 2, 1, 5, 1, 2],
      [5, 1, 1, 5, 1, 5, 2],
      [2, 5, 5, 2, 2, 2, 0],
      [0, 2, 2, 0, 0, 0, 0]
    ]
  },
  siphon_carrier: {
    p: 3.4,
    palette: {
      1: '#1e1033',
      2: '#a855f7',
      3: '#ffffff',
      4: '#e879f9',
      5: '#581c87',
      6: '#00f0ff'
    },
    rows: [
      [0, 0, 6, 6, 0, 0, 0, 0],
      [2, 2, 5, 5, 2, 0, 0, 0],
      [5, 1, 1, 1, 5, 2, 0, 0],
      [1, 5, 4, 1, 1, 5, 2, 0],
      [4, 3, 4, 5, 1, 1, 5, 2],
      [4, 3, 4, 5, 1, 1, 5, 2],
      [1, 5, 4, 1, 1, 5, 2, 0],
      [5, 1, 1, 1, 5, 2, 0, 0],
      [2, 2, 5, 5, 2, 0, 0, 0],
      [0, 0, 2, 2, 0, 0, 0, 0]
    ]
  },
  prism_splitter: {
    p: 3.0,
    palette: {
      1: '#082f49',
      2: '#22d3ee',
      3: '#ffffff',
      4: '#ffbe0b',
      5: '#0284c7',
      6: '#67e8f9'
    },
    rows: [
      [2, 0, 0, 0, 0, 0],
      [3, 2, 0, 0, 0, 0],
      [5, 1, 2, 0, 0, 0],
      [1, 5, 1, 2, 0, 0],
      [4, 3, 5, 1, 2, 0],
      [4, 3, 5, 1, 2, 2],
      [1, 5, 1, 2, 0, 0],
      [5, 1, 2, 0, 0, 0],
      [3, 2, 0, 0, 0, 0],
      [2, 0, 0, 0, 0, 0]
    ]
  },
  railgun_sniper: {
    p: 2.9,
    palette: {
      1: '#260811',
      2: '#ff1744',
      3: '#ffffff',
      4: '#ffbe0b',
      5: '#7f1d1d',
      6: '#ff5500'
    },
    rows: [
      [0, 6, 0, 0, 0, 0],
      [2, 5, 2, 0, 0, 0],
      [5, 1, 5, 2, 0, 0],
      [1, 4, 1, 5, 2, 0],
      [4, 3, 1, 1, 5, 2],
      [5, 1, 5, 2, 2, 0],
      [2, 1, 2, 0, 0, 0],
      [0, 2, 2, 0, 0, 0],
      [0, 2, 3, 0, 0, 0],
      [0, 2, 3, 0, 0, 0],
      [0, 3, 0, 0, 0, 0]
    ]
  },
  gravity_pulsar: {
    p: 3.1,
    palette: {
      1: '#17153b',
      2: '#818cf8',
      3: '#ffffff',
      4: '#f472b6',
      5: '#4338ca',
      6: '#c084fc'
    },
    rows: [
      [2, 2, 2, 0, 0, 0],
      [5, 1, 5, 2, 0, 0],
      [1, 4, 1, 5, 2, 0],
      [4, 3, 4, 1, 5, 2],
      [4, 3, 4, 1, 5, 2],
      [1, 4, 1, 5, 2, 0],
      [5, 1, 5, 2, 0, 0],
      [2, 2, 2, 0, 0, 0]
    ]
  },
  cosmic_swarmer: {
    p: 2.3,
    palette: {
      1: '#2d0618',
      2: '#ff0077',
      3: '#ffffff',
      4: '#00f0ff',
      5: '#9d174d',
      6: '#ffbe0b'
    },
    rows: [
      [6, 0, 0, 0, 0],
      [2, 5, 2, 0, 0],
      [5, 1, 5, 2, 2],
      [4, 3, 1, 5, 2],
      [2, 4, 2, 0, 0],
      [2, 2, 0, 0, 0],
      [3, 0, 0, 0, 0]
    ]
  }
};

export class Enemy {
  static currentSector = 'void';
  static getBossInfo(type) {
    const base = type === 'boss' ? BOSS_ROSTER.boss_dreadnought : (BOSS_ROSTER[type] || BOSS_ROSTER.boss_dreadnought);
    const pick = (suffix, fallback) => {
      const key = `boss_${base.id}_${suffix}`;
      const v = t(key);
      return v && v !== key ? v : fallback;
    };
    return {
      ...base,
      name: pick('name', base.name),
      subtitle: pick('sub', base.subtitle),
      title: pick('title', base.title)
    };
  }

  constructor(x, y, type, waveMultiplier = 1, speedMultiplier = 1, sector = null, affix = null) {
    this.x = x;
    this.y = y;
    this.type = type; // 'asteroid_l', 'asteroid_m', 'asteroid_s', 'scout', 'cruiser', 'boss_*'
    this.sector = sector || Enemy.currentSector || 'void';
    this.speedMultiplier = speedMultiplier || 1.0;
    this.cryoSlowTimer = 0;
    this.cryoSlowRatio = 0.35;
    this.toRemove = false;
    this.isBoss = type === 'boss' || type.startsWith('boss_');
    this.hitFlash = 0;
    this.kbVx = 0;
    this.kbVy = 0;
    this.knockX = 0;
    this.knockY = 0;
    this.hitTremor = 0;

    // Tip özelliklerine göre başlat
    switch (type) {
      case 'asteroid_l':
        this.radius = 28;
        this.hp = Math.round(ENEMY_BASE_HP.asteroid_l * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.60 + Math.random() * 0.30) * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.35 * speedMultiplier;
        this.score = 50;
        this.color = '#8b9bb4';
        this.shape = this.generatePolygon(7, 28);
        this.rotSpeed = (Math.random() - 0.5) * 0.02;
        this.rot = 0;
        break;

      case 'asteroid_m':
        this.radius = 18;
        this.hp = Math.round(ENEMY_BASE_HP.asteroid_m * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.75 + Math.random() * 0.35) * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.45 * speedMultiplier;
        this.score = 30;
        this.color = '#a0aec0';
        this.shape = this.generatePolygon(6, 18);
        this.rotSpeed = (Math.random() - 0.5) * 0.03;
        this.rot = 0;
        break;

      case 'asteroid_s':
        this.radius = 12;
        this.hp = Math.round(ENEMY_BASE_HP.asteroid_s * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.80 + Math.random() * 0.35) * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.5 * speedMultiplier;
        this.score = 25;
        this.color = '#a7f3d0';
        this.shape = this.generatePolygon(5, 12);
        this.rotSpeed = (Math.random() - 0.5) * 0.04;
        this.rot = 0;
        break;

      case 'scout':
        this.radius = 14;
        this.hp = Math.round(ENEMY_BASE_HP.scout * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (1.25 + Math.random() * 0.3) * speedMultiplier;
        this.speedX = 0;
        this.sineFreq = 0.03 + Math.random() * 0.02;
        this.sineAmp = 1.8;
        this.time = Math.random() * 100;
        this.score = 45;
        this.color = '#ff0077';
        this.shootTimer = 95 + Math.random() * 45; // Baştaki düşmanlar hemen kurşun yağdırmaz, oyuncuya kaçma fırsatı verir
        this.maxDamagePerHitRatio = 0.42;
        break;

      case 'cruiser':
        this.radius = 24;
        this.hp = Math.round(ENEMY_BASE_HP.cruiser * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = 0.65 * speedMultiplier;
        this.speedX = (Math.random() < 0.5 ? -1 : 1) * 0.42 * speedMultiplier;
        this.score = 150;
        this.color = '#ff3366';
        this.shootTimer = 80 + Math.random() * 40;
        this.maxDamagePerHitRatio = 0.25;
        break;

      case 'kamikaze':
        this.radius = 16;
        this.hp = Math.round(ENEMY_BASE_HP.kamikaze * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = 1.6 * (speedMultiplier || 1.0);
        this.speedX = 0;
        this.score = 250;
        this.color = '#ff0055';
        this.chargeTimer = 22;
        this.charging = false;
        this.chargeVx = 0;
        this.chargeVy = 0;
        this.lifeTimer = 0;
        break;

      case 'volatile_asteroid':
        this.radius = 22;
        this.hp = Math.round(12 * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.72 + Math.random() * 0.25) * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.35 * speedMultiplier;
        this.score = 120;
        this.color = '#ff4d00';
        this.shape = this.generatePolygon(6, 22);
        this.rotSpeed = (Math.random() - 0.5) * 0.04;
        this.rot = 0;
        this.isVolatile = true;
        this.isChainPlasmaBomb = true;
        break;

      case 'cargo_freighter':
        this.radius = 26;
        this.hp = Math.round(ENEMY_BASE_HP.cargo_freighter * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.55 + Math.random() * 0.20) * speedMultiplier;
        this.speedX = (Math.random() < 0.5 ? -1 : 1) * 0.45 * speedMultiplier;
        this.score = 250;
        this.color = '#ffd700';
        this.isCargo = true;
        this.maxDamagePerHitRatio = 0.35;
        break;

      case 'boss':
      case 'boss_vanguard':
      case 'boss_dreadnought':
      case 'boss_nebula':
      case 'boss_titan':
      case 'boss_chrono':
      case 'boss_apex': {
        const info = Enemy.getBossInfo(type);
        this.name = info.name;
        this.radius = info.radius;
        this.hp = Math.round(info.baseHp * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = 0.45 * (speedMultiplier || 1.0);
        this.speedX = info.speedX * (speedMultiplier || 1.0);
        this.score = info.score;
        this.color = info.color;
        this.shootTimer = 54;
        this.dirX = 1;
        this.phase = 1;
        this.isEnraged = false;
        this.justEnraged = false;
        this.enrageShieldTimer = 0;
        this.bossRecoveryTimer = 0;
        this.bossPatternToggle = 0;
        this.maxDamagePerHitRatio = 0.18; // Tek vuruşta makul tavan (Kritik, nükleer ve ağır darbeler ödüllendirilir)
        this.shieldPlateAngle = 0;
        this.spiralAngle = 0;
        this.bossAttackTick = 0;
        this.laserCooldown = BOSS_COMBAT_TUNING.laserCooldownPhase1; // İlk ağır lazer saldırısına kalan kare
        this.laserChargeTimer = 0; // 72 kare = 1.2s kırmızı telegraf uyarı süresi
        this.laserActiveTimer = 0; // 45 kare = 0.75s aktif ölüm ışını süresi
        this.laserTargetX = x;
        this.leftPodHp = Math.round(this.hp * 0.28);
        this.rightPodHp = Math.round(this.hp * 0.28);
        this.leftPodDestroyed = false;
        this.rightPodDestroyed = false;
        this.coreExposed = false;
        break;
      }

      case 'asteroid_gold':
        this.radius = 16;
        this.hp = 1;
        this.maxHp = 1;
        this.speedY = 0.85 * speedMultiplier;
        this.speedX = 0;
        this.score = 100;
        this.color = '#ffbe0b';
        this.shape = this.generatePolygon(6, 16);
        this.rotSpeed = 0.04;
        this.rot = 0;
        break;

      case 'volatile_core':
        this.radius = 20;
        this.hp = 5;
        this.maxHp = 5;
        this.speedY = 0.45 * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.25;
        this.score = 80;
        this.color = '#ff0055';
        this.pulseAngle = 0;
        break;

      case 'asteroid_bomb':
        this.radius = 20;
        this.hp = Math.round(8 * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.75 + Math.random() * 0.35) * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.4 * speedMultiplier;
        this.score = 80;
        this.color = '#ff4d00';
        this.shape = this.generatePolygon(6, 20);
        this.rotSpeed = (Math.random() - 0.5) * 0.04;
        this.rot = 0;
        this.isChainPlasmaBomb = true;
        break;

      case 'asteroid_purple':
        this.radius = 24;
        this.hp = Math.round(18 * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.70 + Math.random() * 0.25) * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.3 * speedMultiplier;
        this.score = 150;
        this.color = '#bf5af2';
        this.shape = this.generatePolygon(7, 24);
        this.rotSpeed = (Math.random() - 0.5) * 0.05;
        this.rot = 0;
        this.isPurple = true;
        break;

      case 'asteroid_vortex':
        this.radius = 23;
        this.hp = Math.round(14 * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.65 + Math.random() * 0.25) * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.25 * speedMultiplier;
        this.score = 85;
        this.color = '#9333ea';
        this.shape = this.generatePolygon(8, 23);
        this.rotSpeed = (Math.random() - 0.5) * 0.07;
        this.rot = 0;
        this.isVortexHazard = true;
        break;

      case 'asteroid_cryo':
        this.radius = 21;
        this.hp = Math.round(10 * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.72 + Math.random() * 0.3) * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.3 * speedMultiplier;
        this.score = 65;
        this.color = '#38bdf8';
        this.shape = this.generatePolygon(6, 21);
        this.rotSpeed = (Math.random() - 0.5) * 0.04;
        this.rot = 0;
        this.isCryoHazard = true;
        break;

      case 'asteroid_geode':
        this.radius = 19;
        this.hp = Math.round(8 * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.8 + Math.random() * 0.35) * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.35 * speedMultiplier;
        this.score = 90;
        this.color = '#05ffa1';
        this.shape = this.generatePolygon(7, 19);
        this.rotSpeed = (Math.random() - 0.5) * 0.05;
        this.rot = 0;
        this.isGeode = true;
        break;

      case 'shield_vanguard':
        this.radius = 20;
        this.hp = Math.round(ENEMY_BASE_HP.shield_vanguard * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = 0.85 * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.3 * speedMultiplier;
        this.score = 120;
        this.color = '#3b82f6';
        this.hasFrontShield = true;
        this.shootTimer = 55 + Math.random() * 35;
        this.maxDamagePerHitRatio = 0.28;
        break;

      case 'tether_drone':
        this.radius = 16;
        this.hp = Math.round(ENEMY_BASE_HP.tether_drone * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = 0.88 * speedMultiplier;
        this.speedX = 0;
        this.score = 80;
        this.color = '#00f0ff';
        this.isTetherDrone = true;
        this.tetherId = null;
        this.tetherPartner = null;
        this.sparkTimer = 0;
        break;

      case 'dive_bomber':
        this.radius = 14;
        this.hp = Math.round(ENEMY_BASE_HP.dive_bomber * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = 1.4 * (speedMultiplier || 1.0);
        this.speedX = 0;
        this.score = 250;
        this.color = '#ff9100';
        this.isDiving = false;
        this.diveTimer = 0;
        this.diveTargetAngle = 0;
        this.diveSpeed = 4.4 * (speedMultiplier || 1.0);
        this.lifeTimer = 0;
        break;

      case 'escort_fighter':
        this.radius = 14;
        this.hp = Math.round(ENEMY_BASE_HP.escort_fighter * waveMultiplier);
        this.maxHp = this.hp;
        this.speed = 2.0 * speedMultiplier;
        this.speedY = 0.9 * speedMultiplier;
        this.color = '#00f0ff';
        this.angle = Math.PI / 2;
        this.shootTimer = 90 + Math.random() * 40;
        this.score = 95;
        this.maxDamagePerHitRatio = 0.45;
        this.isGuardianEscort = true;
        this.escortOrbitAngle = Math.random() * Math.PI * 2;
        this.escortOrbitRadius = 72;
        this.shieldLinkTarget = null;
        this.shieldLinkActive = false;
        this.shieldLinkDamageMult = 0.72; // Linked boss/heavy takes 28% less damage until escort is destroyed
        break;

      case 'siphon_carrier':
        this.radius = 24;
        this.hp = Math.round((ENEMY_BASE_HP.siphon_carrier || 115) * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = 0.65 * speedMultiplier;
        this.speedX = (Math.random() < 0.5 ? -1 : 1) * 0.48 * speedMultiplier;
        this.hoverY = 82 + Math.random() * 54;
        this.spawnCooldown = 240; // 4.0s at 60fps
        this.spawnTimer = 90;
        this.pendingSwarmerBurst = 0;
        this.siphonLinkTarget = null;
        this.siphonLinkActive = false;
        this.shieldLinkDamageMult = 0.70;
        this.score = 220;
        this.color = '#a855f7';
        this.isPriorityTarget = true;
        this.maxDamagePerHitRatio = 0.30;
        break;

      case 'prism_splitter':
        this.radius = 16;
        this.hp = Math.round((ENEMY_BASE_HP.prism_splitter || 52) * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = 0.95 * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.75 * speedMultiplier;
        this.prismPattern = Math.random() < 0.5 ? 'plus' : 'cross';
        this.prismPhase = Math.random() * Math.PI * 2;
        this.score = 135;
        this.color = '#22d3ee';
        this.isPrismSplitter = true;
        this.maxDamagePerHitRatio = 0.45;
        break;

      case 'railgun_sniper':
        this.radius = 15;
        this.hp = Math.round((ENEMY_BASE_HP.railgun_sniper || 64) * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = 1.2 * speedMultiplier;
        this.speedX = 0;
        this.hoverY = 66 + Math.random() * 44;
        this.preferredSide = x < 200 ? 'left' : 'right';
        this.sniperState = 'enter'; // enter -> aim (84f = 1.4s) -> cooldown
        this.sniperTelegraphFrames = 84;
        this.sniperTelegraphTimer = 0;
        this.sniperCooldown = 140;
        this.sniperAimAngle = Math.PI / 2;
        this.justFiredRailgun = false;
        this.score = 175;
        this.color = '#ff1744';
        this.isRailgunSniper = true;
        this.maxDamagePerHitRatio = 0.40;
        break;

      case 'gravity_pulsar':
        this.radius = 19;
        this.hp = Math.round((ENEMY_BASE_HP.gravity_pulsar || 76) * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = 0.70 * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.4 * speedMultiplier;
        this.pulsarInterval = 180; // 3.0s at 60fps
        this.pulsarTimer = 110;
        this.pulsarTelegraphFrames = 42;
        this.pulsarMode = Math.random() < 0.5 ? 'pull' : 'push';
        this.pulsarRadius = 175;
        this.justPulsed = false;
        this.pulsarVisualTimer = 0;
        this.score = 165;
        this.color = '#818cf8';
        this.isGravityPulsar = true;
        this.maxDamagePerHitRatio = 0.35;
        break;

      case 'elite_scout':
        this.radius = 18;
        this.hp = Math.round(ENEMY_BASE_HP.elite_scout * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.75 + Math.random() * 0.25) * speedMultiplier;
        this.speedX = 0;
        this.sineFreq = 0.025;
        this.sineAmp = 2.2;
        this.time = Math.random() * 100;
        this.score = 260;
        this.color = '#ffbe0b';
        this.shootTimer = 38 + Math.random() * 22;
        this.maxDamagePerHitRatio = 0.22;
        break;

      case 'cosmic_swarmer':
      case 'swarmer':
        this.radius = 9;
        this.hp = 1;
        this.maxHp = 1;
        this.speedY = (2.2 + Math.random() * 0.8) * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 1.4 * speedMultiplier;
        this.sineFreq = 0.08 + Math.random() * 0.04;
        this.sineAmp = 2.4;
        this.time = Math.random() * 100;
        this.score = 15;
        this.color = '#ff0077';
        this.isSwarmer = true;
        this._balloonDone = true;
        this.maxDamagePerHitRatio = 1.0;
        break;
    }

    // Mini-Elit Şampiyon Düşman Sistemi (Arena İçi Özel Güçlü Düşmanlar: [Armored], [Blink/Teleport], [Cluster Swarm])
    this.isChampion = false;
    this.affix = null;
    const isStage1Classic = typeof window !== 'undefined' && window.game && window.game.currentMode === 'classic' && (window.game.selectedLevel || 1) === 1;
    if (affix) {
      this.applyAffix(affix);
    } else if (!isStage1Classic && !this.isBoss && !this.shape && !this.isSwarmer && this.type !== 'asteroid_s' && this.type !== 'asteroid_m' && this.type !== 'asteroid_l' && waveMultiplier >= 1.15) {
      if (Math.random() < 0.16) {
        const affixes = ['armored', 'blink', 'cluster_swarm', 'shielded', 'splitter', 'vortex_pull'];
        this.applyAffix(affixes[Math.floor(Math.random() * affixes.length)]);
      }
    }

    // Sektör görsel uyarlaması (Aşama Temaları)
    if (this.shape && this.type !== 'asteroid_bomb') {
      if (this.sector === 'magma') {
        this.color = this.type === 'asteroid_s' ? '#ff9100' : (this.type === 'asteroid_m' ? '#ff5500' : '#ff3d00');
      } else if (this.sector === 'toxic') {
        this.color = this.type === 'asteroid_s' ? '#05ffa1' : (this.type === 'asteroid_m' ? '#10b981' : '#059669');
      } else if (this.sector === 'quantum') {
        this.color = this.type === 'asteroid_s' ? '#e879f9' : (this.type === 'asteroid_m' ? '#c084fc' : '#a855f7');
      }
    }
  }

  applyAffix(affixType) {
    if (!affixType || this.isBoss) return this;
    const norm = affixType === 'teleporter' ? 'blink' : (affixType === 'split' ? 'cluster_swarm' : affixType);
    if (!this.isChampion) {
      this.isChampion = true;
      this.isElite = true;
      this.radius = Math.round(this.radius * 1.25);
      this.hp = Math.round(this.hp * 2.2);
      this.maxHp = this.hp;
      this.score = Math.round((this.score || 50) * 2.8);
    }
    this.affix = norm;
    if (norm === 'armored') {
      this.armorReduction = 0.35; // 35% damage reduction
      this.armorPlates = 2;
      this.hp = Math.round(this.hp * 1.45);
      this.maxHp = this.hp;
    } else if (norm === 'blink') {
      this.teleportInterval = 110;
      this.teleportTimer = 0;
      this.blinkCount = 0;
      this.justBlinked = false;
    } else if (norm === 'cluster_swarm') {
      this.clusterCount = 3;
      this.spawnsClusterOnDeath = true;
    } else if (norm === 'swift') {
      this.speedY *= 1.35;
      if (this.speedX) this.speedX *= 1.35;
    } else if (norm === 'shielded') {
      this.hasFrontShield = true;
      this.affixShieldMax = Math.max(20, Math.round(this.maxHp * 0.45));
      this.affixShield = this.affixShieldMax;
      this.affixShieldRegenDelay = 0;
      this.affixShieldRegenRate = Math.max(0.08, this.affixShieldMax / 360);
    } else if (norm === 'splitter') {
      this.spawnsMiniElitesOnDeath = true;
      this.miniEliteCount = 2;
    } else if (norm === 'vortex_pull') {
      this.vortexPullTimer = 90;
      this.vortexPullInterval = 180;
      this.vortexPullRadius = 165;
      this.justVortexPulled = false;
    }
    return this;
  }

  generatePolygon(points, baseRadius) {
    const vertices = [];
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const r = baseRadius * (0.75 + Math.random() * 0.5);
      vertices.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
    }
    return vertices;
  }

  update(playerX, playerY, enemyProjectiles, screenWidth, screenHeight, dt = 1.0) {
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt);
    }
    if (this.hitTremor > 0) {
      this.hitTremor = Math.max(0, this.hitTremor - 0.75 * dt);
    }
    if (this.bossHitRecoilY > 0) {
      this.bossHitRecoilY = Math.max(0, this.bossHitRecoilY - 0.45 * dt);
    }
    if (this._bossHitRipples && this._bossHitRipples.length > 0) {
      for (let rIdx = this._bossHitRipples.length - 1; rIdx >= 0; rIdx--) {
        const rip = this._bossHitRipples[rIdx];
        rip.life -= 0.085 * dt;
        if (rip.life <= 0) this._bossHitRipples.splice(rIdx, 1);
      }
    }
    const hadKnockback = !!(this.kbVx || this.kbVy || this.knockX || this.knockY);
    const prevY = this.y;
    if (this.kbVx || this.kbVy) {
      this.x += (this.kbVx || 0) * dt;
      this.y += (this.kbVy || 0) * dt;
      const damp = Math.pow(0.78, dt);
      this.kbVx *= damp;
      this.kbVy *= damp;
      if (Math.abs(this.kbVx) < 0.05) this.kbVx = 0;
      if (Math.abs(this.kbVy) < 0.05) this.kbVy = 0;
    }
    if (this.knockX || this.knockY) {
      this.x += (this.knockX || 0) * dt;
      this.y += (this.knockY || 0) * dt;
      this.knockX *= 0.65;
      this.knockY *= 0.65;
      if (Math.abs(this.knockX) < 0.04) this.knockX = 0;
      if (Math.abs(this.knockY) < 0.04) this.knockY = 0;
    }
    if (hadKnockback && !this.isRetreating && !this.isBoss && screenWidth > 0) {
      const margin = Math.max(14, this.radius || 12);
      if (this.x < margin) {
        this.x = margin;
        if (this.kbVx < 0) this.kbVx = 0;
      } else if (this.x > screenWidth - margin) {
        this.x = screenWidth - margin;
        if (this.kbVx > 0) this.kbVx = 0;
      }
      const topMin = Math.max(16, this.radius || 12);
      if (this.y < topMin) {
        if (prevY >= topMin) {
          this.y = topMin;
          if (this.kbVy < 0) this.kbVy = 0;
        } else if (this.y < prevY) {
          this.y = prevY;
          if (this.kbVy < 0) this.kbVy = 0;
        }
      }
      if (screenHeight > 0 && this.y > screenHeight - margin && this.kbVy > 0) {
        this.y = screenHeight - margin;
        this.kbVy = 0;
      }
    }
    if (this.freezeTimer > 0) {
      this.freezeTimer -= dt;
      return;
    }
    if (this.slowTimer > 0) {
      this.slowTimer -= dt;
      const sRatio = (typeof this.slowRatio === 'number') ? this.slowRatio : 0.6;
      dt *= Math.max(0.15, 1 - sRatio);
      if (this.slowTimer <= 0) this.slowRatio = null;
    }
    if (this.cryoSlowTimer > 0) {
      this.cryoSlowTimer -= dt;
      const slowRatio = this.cryoSlowRatio || 0.35;
      dt *= Math.max(0.2, 1 - slowRatio); // %35 yavaşlatma (Kriyo Parçacıkları) veya %50 (Tipi Salvosu)
    }
    if (this.isPrimedForDomino) {
      this.x += (Math.random() - 0.5) * 3.2 * dt;
      this.y += (Math.random() - 0.5) * 3.2 * dt;
    }
    if (this.frozen > 0) {
      this.frozen -= dt;
      dt *= 0.5;
    }
    if (this.shape) {
      this.rot += this.rotSpeed * dt;
    }
    if (this.isVortexHazard && playerX !== undefined && typeof window !== 'undefined' && window.game && window.game.player) {
      const vDx = this.x - playerX;
      const vDy = this.y - playerY;
      const vDist = Math.hypot(vDx, vDy);
      if (vDist < 165 && vDist > 25) {
        const pull = (1 - vDist / 165) * 1.35 * dt;
        window.game.player.targetX += (vDx / vDist) * pull;
        window.game.player.targetY += (vDy / vDist) * pull;
      }
    }

    if (this.isRetreating) {
      this.y -= 6.8 * dt;
      this.x += (this.retreatDirX || (this.x < screenWidth * 0.5 ? -1 : 1)) * 2.8 * dt;
      if (this.y < -80 || this.x < -90 || this.x > screenWidth + 90) {
        this.toRemove = true;
      }
      return;
    }

    if (this.isSwarmer || this.type === 'cosmic_swarmer') {
      this.time = (this.time || 0) + dt;
      this.lifeTimer = (this.lifeTimer || 0) + dt;
      const scrW = screenWidth || 420;
      const scrH = screenHeight || 760;

      if (this.hordeFormation === 'pincer') {
        // Çift Taraflı Kıskaç: Ekran dışından pürüzsüz giriş -> merkeze kavis -> oyuncu koridoruna iniş (asla karşı kenardan boşuna kaybolmaz)
        if (!this.enteredScreen) {
          this.x += (this.speedX || 0) * dt;
          this.y += (this.speedY || 1.8) * 0.12 * dt;
          if (this.x >= 18 && this.x <= scrW - 18) {
            this.enteredScreen = true;
            this.pincerAge = 0;
            if (!this.pincerMaxSpeedY) {
              this.pincerMaxSpeedY = Math.min(3.35, Math.max(2.15, (this.speedY || 1.9) * 1.18));
            }
          }
        } else {
          this.pincerAge = (this.pincerAge || 0) + dt;
          // Merkeze/oyuncu koridoruna doğru kavis alıp yatay hızı sönümler, ardından aşağıya doğru sürüyü indirir
          const curveTargetX = (playerX !== undefined)
            ? Math.max(36, Math.min(scrW - 36, playerX * 0.55 + (this.pincerCurveX || scrW * 0.5) * 0.45))
            : (this.pincerCurveX || scrW * 0.5);
          const toTargetX = curveTargetX - this.x;
          const desiredVx = Math.max(-1.35, Math.min(1.35, toTargetX * 0.018));
          const blend = Math.min(1, 0.055 * dt);
          this.speedX = (this.speedX || 0) * (1 - blend) + desiredVx * blend;

          const maxDiveY = this.pincerMaxSpeedY || Math.min(3.35, Math.max(2.15, (this.speedY || 1.9) * 1.18));
          this.pincerMaxSpeedY = maxDiveY;
          this.speedY = Math.min(maxDiveY, (this.speedY || 1.8) + 0.025 * dt);

          const weave = Math.sin(this.time * (this.sineFreq || 0.06)) * (this.sineAmp || 0.7);
          this.x += (this.speedX + weave) * dt;
          this.y += this.speedY * dt;

          // Arenaya giren kıskaç sürüleri yatay sınırlarda kalır, oyuncunun savaş alanından geçer
          const margin = Math.max(14, this.radius || 9);
          if (this.x < margin) {
            this.x = margin;
            if (this.speedX < 0) this.speedX = Math.abs(this.speedX) * 0.6;
          } else if (this.x > scrW - margin) {
            this.x = scrW - margin;
            if (this.speedX > 0) this.speedX = -Math.abs(this.speedX) * 0.6;
          }
        }
        if (this.y > scrH + 45 || this.lifeTimer > 900) {
          this.toRemove = true;
        }
        return;
      }

      if (!this.enteredScreen && this.x >= 0 && this.x <= scrW && this.y >= 0 && this.y <= scrH) {
        this.enteredScreen = true;
      }
      this.x += (Math.sin(this.time * (this.sineFreq || 0.08)) * (this.sineAmp || 2.4) + (this.speedX || 0)) * dt;
      this.y += (this.speedY || 2.5) * dt;
      if (this.y > scrH + 45 || this.lifeTimer > 900 || (this.enteredScreen && (this.x < -70 || this.x > scrW + 70))) {
        this.toRemove = true;
      }
      return;
    }

    if (this.type === 'scout') {
      this.time += dt;
      if (this.isSideFlanker && !this.enteredScreen) {
        this.x += (this.speedX || 0) * dt;
        this.y += (this.speedY || 0.6) * dt;
      } else {
        // Oyuncuya doğru hafif yönelme (Aggressive tracking)
        const targetDx = playerX - this.x;
        this.x += Math.sin(this.time * this.sineFreq) * this.sineAmp * dt + Math.sign(targetDx) * Math.min(Math.abs(targetDx) * 0.02, 0.9) * dt;
        this.y += this.speedY * dt;
      }

      // Filo üyesi veya devriye avcısı üst-orta savaş alanında kalarak oyuncuyu zorlar
      const maxScoutY = this.isFleetMember ? screenHeight * 0.45 : screenHeight - 95;
      if (this.y > maxScoutY && this.speedY > 0) {
        if (this.isFleetMember) {
          this.fleetBounces = (this.fleetBounces || 0) + 1;
          if (this.fleetBounces >= 3) {
            this.isFleetMember = false;
            this.speedY = Math.abs(this.speedY) * 1.25;
          } else {
            this.speedY = -Math.abs(this.speedY);
          }
        } else {
          this.speedY = -Math.abs(this.speedY);
        }
      } else if (this.y < 70 && this.speedY < 0) {
        this.speedY = Math.abs(this.speedY);
      }
      // Avcı gemileri üst-orta bölgede okunaklı, kaçılabilir plazma mermisi ateşler
      if (this.y > 42 && this.y < screenHeight * 0.52 && !this.isRetreating) {
        this.shootTimer = (this.shootTimer === undefined ? (85 + Math.random() * 55) : this.shootTimer) - dt;
        if (this.shootTimer <= 0 && typeof onEnemyShoot === 'function') {
          this.shootTimer = 125 + Math.random() * 55;
          const aimAng = Math.atan2(playerY - this.y, playerX - this.x);
          onEnemyShoot(this.x, this.y + this.radius * 0.7, aimAng, 2.75, '#ff4d79', false);
        }
      }
    } else if (this.type === 'kamikaze') {
      this.lifeTimer = (this.lifeTimer || 0) + dt;
      if (!this.charging) {
        this.y += this.speedY * dt;
        this.chargeTimer -= dt;
        if (this.chargeTimer <= 0) {
          this.charging = true;
          const dx = playerX - this.x;
          const dy = Math.max(50, playerY - this.y);
          const dist = Math.hypot(dx, dy) || 1;
          const chargeSpeed = 4.8;
          this.chargeVx = (dx / dist) * chargeSpeed;
          this.chargeVy = Math.max(2.8, (dy / dist) * chargeSpeed);
        }
      } else {
        this.x += this.chargeVx * dt;
        this.y += this.chargeVy * dt;
      }
      // Ekranın altına geçince veya yanlardan çıkınca temizlenir, asla ortada asılı kalmaz
      if (this.y > screenHeight + 35 || this.x < -60 || this.x > screenWidth + 60 || this.lifeTimer > 300) {
        this.toRemove = true;
      }
    } else if (this.isBoss) {
      const info = Enemy.getBossInfo(this.type);
      const enrageThreshold = 0.50;
      const bossCfg = BOSS_COMBAT_TUNING;

      if (this.enrageShieldTimer > 0) {
        this.enrageShieldTimer -= dt;
      }
      if (this.bossRecoveryTimer > 0) {
        this.bossRecoveryTimer = Math.max(0, this.bossRecoveryTimer - dt);
      }

      // 2. Faz (Öfke Modu / Rage Mode) Kontrolü (<= %50 Can Barında Zırh Kırılması & Dönüşüm)
      if (this.phase === 1 && this.hp <= this.maxHp * enrageThreshold) {
        this.phase = 2;
        this.isEnraged = true;
        this.justEnraged = true;
        this.armorBroken = true;
        this.rageAuraActive = true;
        this.tempoMultiplier = 1.45;
        this.secondaryPatternActive = true;
        this.enrageShieldTimer = 45; // Faz geçişinde kısa zırh koruması
        this.hp = Math.max(this.hp, Math.round(this.maxHp * 0.40));
        this.speedX = info.speedX * 1.22;
        this.color = info.enragedColor;
      }

      // 3. Faz (Desperation / Signature Overdrive) Kontrolü (<= %30 Can Barı)
      const sigCfg = BOSS_SIGNATURE_MECHANICS[this.type] || BOSS_SIGNATURE_MECHANICS.boss_vanguard;
      this.signatureMechanic = sigCfg.mechanic;
      if (this.phase === 2 && this.hp <= this.maxHp * (sigCfg.phase3Threshold || 0.30)) {
        this.phase = 3;
        this.tempoMultiplier = 1.65;
        this.justEnteredPhase3 = true;
      }

      // Boss İmza Mekaniği (Telegraph -> Active -> Cooldown — adil kaçış penceresiyle)
      if (this.phase >= 2 && this.y >= (this.type === 'boss_apex' ? 105 : 92)) {
        this.signatureCooldown = (this.signatureCooldown !== undefined ? this.signatureCooldown : Math.round(sigCfg.cooldownFrames * 0.5)) - dt;
        if (this.signatureTelegraphTimer > 0) {
          this.signatureTelegraphTimer = Math.max(0, this.signatureTelegraphTimer - dt);
          if (this.signatureTelegraphTimer === 0) {
            this.signatureActiveTimer = this.phase === 3 ? 110 : 80;
            this.justTriggeredSignature = sigCfg.mechanic;
          }
        } else if (this.signatureActiveTimer > 0) {
          this.signatureActiveTimer = Math.max(0, this.signatureActiveTimer - dt);
          if (sigCfg.mechanic === 'shield_pylons') {
            this.shieldArcAngle = ((this.shieldArcAngle || 0) + 0.045 * dt) % (Math.PI * 2);
            this.gravityPullStrength = 0;
          } else if (sigCfg.mechanic === 'gravity_well_pull') {
            this.gravityPullStrength = this.phase >= 3 ? 1.55 : 1.15;
          } else if (sigCfg.mechanic === 'laser_sweep_telegraph') {
            this.laserSweepAngle = Math.sin((this.bossAttackTick || 0) * 1.4) * 0.42;
            this.gravityPullStrength = 0;
          } else if (sigCfg.mechanic === 'chrono_echo_burst') {
            this.chronoEchoPulse = (this.chronoEchoPulse || 0) + dt;
            this.gravityPullStrength = 0;
          }
        } else {
          this.gravityPullStrength = 0;
          if (this.signatureCooldown <= 0) {
            this.signatureTelegraphTimer = sigCfg.telegraphFrames || 55;
            this.signatureCooldown = Math.round((sigCfg.cooldownFrames || 260) * (this.phase >= 3 ? 0.78 : 1.0));
          }
        }
      } else {
        this.gravityPullStrength = 0;
      }

      const isLaserLocked = (this.laserActiveTimer > 0) || (this.laserChargeTimer > 0 && this.laserChargeTimer <= bossCfg.laserLockFrames);

      // Boss ekranın üst yarısında süzülür (Lazer kilitlenmesinde ve ateşlemesinde pozisyon sabitlenir -> dürüst kaçış koridoru!)
      const targetHoverY = this.type === 'boss_apex' ? 132 : 118;
      if (this.y < targetHoverY) {
        this.y += Math.max(0.85, this.speedY * 2.2) * dt;
      } else if (!this.chargeRushActive && !isLaserLocked) {
        const tickRate = this.phase >= 3 ? 0.033 : (this.phase === 2 ? 0.028 : 0.020);
        this.bossAttackTick = (this.bossAttackTick || 0) + tickRate * dt;
        const verticalWave = Math.sin(this.bossAttackTick) * 16 + Math.cos(this.bossAttackTick * 1.5) * 8;
        const phaseSwoop = this.phase >= 2 ? Math.max(0, Math.sin(this.bossAttackTick * 0.65)) * (this.phase >= 3 ? 24 : 20) : 0;
        this.y = targetHoverY + verticalWave + phaseSwoop;
      }

      if (!this.chargeRushActive && !isLaserLocked) {
        const speedMod = 1.0 + 0.16 * Math.sin((this.bossAttackTick || 0) * 1.2);
        this.x += this.speedX * this.dirX * speedMod * dt;
        if (this.x > screenWidth - this.radius - 16) {
          this.dirX = -1;
        } else if (this.x < this.radius + 16) {
          this.dirX = 1;
        }
      }

      if (this.leftPodDestroyed || this.rightPodDestroyed) {
        this.coreExposed = true;
      }

      const isLaserBusyNow = (this.laserChargeTimer > 0 || this.laserActiveTimer > 0);
      const bossEnteredArena = this.y >= targetHoverY - 25;

      // === FAZ 2+ ÖZEL SALDIRILAR (KARŞILIKLI DIŞLAMALI — ASLA LAZER / DÜZ VURUŞLA ÜST ÜSTE BİNMEZ) ===
      if (this.phase >= 2 && bossEnteredArena) {
        // 1. Ekran Ortası Şarj Hücumu (Mid-Screen Charging Rush)
        if (!this.chargeRushActive && !isLaserBusyNow && (this.bossRecoveryTimer || 0) <= 0) {
          this.chargeRushTimer = (this.chargeRushTimer || 0) + dt;
          if (this.chargeRushTimer >= bossCfg.chargeRushCooldown) {
            this.chargeRushActive = true;
            this.chargeRushPhase = 'windup';
            this.chargeRushStep = 0;
            this.chargeRushTargetX = playerX !== undefined ? Math.max(this.radius + 24, Math.min((screenWidth || 420) - this.radius - 24, playerX)) : this.x;
            this.chargeRushTargetY = Math.min((screenHeight || 700) * 0.42, 240);
            this.justStartedChargeRush = true;
          }
        }

        if (this.chargeRushActive) {
          this.chargeRushStep += dt;
          if (this.chargeRushPhase === 'windup') {
            this.hitTremor = 3.5;
            if (this.chargeRushStep >= bossCfg.chargeRushWindup) {
              this.chargeRushPhase = 'rush';
              this.chargeRushStep = 0;
            }
          } else if (this.chargeRushPhase === 'rush') {
            this.y += (this.chargeRushTargetY - this.y) * 0.14 * dt;
            this.x += (this.chargeRushTargetX - this.x) * 0.10 * dt;
            if (Math.abs(this.y - this.chargeRushTargetY) < 12 || this.chargeRushStep >= 42) {
              this.chargeRushPhase = 'burst';
              this.chargeRushStep = 0;
              if (Array.isArray(enemyProjectiles)) {
                for (let b = 0; b < 6; b++) {
                  const bAng = b * (Math.PI * 2 / 6) + 0.26;
                  enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y, bAng, bossCfg.chargeBurstSpeed, this.type));
                }
              }
            }
          } else if (this.chargeRushPhase === 'burst') {
            if (this.chargeRushStep >= 20) {
              this.chargeRushPhase = 'return';
            }
          } else if (this.chargeRushPhase === 'return') {
            this.y += (targetHoverY - this.y) * 0.08 * dt;
            if (Math.abs(this.y - targetHoverY) < 15 || this.chargeRushStep >= 55) {
              this.chargeRushActive = false;
              this.chargeRushTimer = 0;
              this.bossRecoveryTimer = Math.max(this.bossRecoveryTimer || 0, bossCfg.recoveryAfterChargeFrames);
            }
          }
        }

        // 2. Faz 2 İkincil Öfke Salvosu (Secondary Rage Attack Pattern - geniş kaçış aralıklı, düz vuruşla çakışmaz)
        if (!isLaserBusyNow && !this.chargeRushActive && (this.bossRecoveryTimer || 0) <= 0) {
          this.secondaryAttackTimer = (this.secondaryAttackTimer || 0) + dt;
          if (this.secondaryAttackTimer >= 85 && Array.isArray(enemyProjectiles)) {
            this.secondaryAttackTimer = bossCfg.rageSalvoResetValue;
            this.secondaryAttackCount = (this.secondaryAttackCount || 0) + 1;
            this.bossRecoveryTimer = Math.max(this.bossRecoveryTimer || 0, bossCfg.recoveryAfterRageFrames);
            const aimBase = Math.atan2((playerY || 500) - this.y, (playerX || this.x) - this.x);
            for (let k = -2; k <= 2; k++) {
              const p = EnemyProjectile.spawn(this.x + k * 12, this.y + 18, aimBase + k * 0.24, bossCfg.rageSalvoSpeed, this.type);
              p.isRageSalvo = true;
              enemyProjectiles.push(p);
            }
          }
        }
      }

      if (this.type === 'boss_nebula') {
        this.shieldPlateAngle += 0.04 * dt;
      }

      // === BOSS 1.2 SN LAZER TELEGRAFI & AKTİF ÖLÜM IŞINI DÖNGÜSÜ (NAMLU UCUNA KİLİTLİ) ===
      const muzzleY = this.y + this.radius * 0.65;
      if (this.laserActiveTimer > 0) {
        this.laserActiveTimer = Math.max(0, this.laserActiveTimer - dt);
        const lockedAng = this.laserAimAngle !== undefined ? this.laserAimAngle : (Math.PI / 2);
        this.laserTargetX = this.x + Math.cos(lockedAng) * 750;
        if (this.laserActiveTimer <= 0) {
          this.bossRecoveryTimer = Math.max(this.bossRecoveryTimer || 0, bossCfg.recoveryAfterLaserFrames);
        }
      } else if (this.laserChargeTimer > 0) {
        this.laserChargeTimer = Math.max(0, this.laserChargeTimer - dt);
        // İlk 0.67 saniye oyuncuyu yumuşakça takip eder, son 0.53 saniye açıyı VE boss konumunu kilitler (adil kaçış penceresi)
        if (this.laserChargeTimer > bossCfg.laserLockFrames && playerX !== undefined && playerY !== undefined) {
          const desiredAngle = Math.max(Math.PI * 0.30, Math.min(Math.PI * 0.70, Math.atan2(Math.max(80, playerY - muzzleY), playerX - this.x)));
          if (this.laserAimAngle === undefined) this.laserAimAngle = desiredAngle;
          else this.laserAimAngle += (desiredAngle - this.laserAimAngle) * 0.10 * dt;
          this.laserTargetX = this.x + Math.cos(this.laserAimAngle) * 750;
        }
        if (this.laserChargeTimer <= 0) {
          this.laserActiveTimer = 45; // 0.75s aktif lazer ateşlemesi
          if (this.laserAimAngle === undefined) this.laserAimAngle = Math.PI / 2;
          this.justFiredBossLaser = true;
        }
      } else if (!this.chargeRushActive && (this.bossRecoveryTimer || 0) <= 0) {
        this.laserCooldown = (this.laserCooldown === undefined ? bossCfg.laserCooldownPhase1 : this.laserCooldown) - dt;
        if (this.laserCooldown <= 0 && this.y >= targetHoverY - 15) {
          this.laserChargeTimer = 72; // Tam 1.2 saniye (72 kare @ 60fps) kırmızı telegraf uyarısı!
          this.laserMaxCharge = 72;
          const initAng = (playerX !== undefined && playerY !== undefined)
            ? Math.max(Math.PI * 0.30, Math.min(Math.PI * 0.70, Math.atan2(Math.max(80, playerY - muzzleY), playerX - this.x)))
            : (Math.PI / 2);
          this.laserAimAngle = initAng;
          this.laserTargetX = this.x + Math.cos(initAng) * 750;
          this.laserCooldown = this.phase >= 2 ? bossCfg.laserCooldownPhase2 : bossCfg.laserCooldownPhase1;
          this.justStartedLaserCharge = true;
        }
      }

      // === BOSS ANA SİLAH ATEŞLEMESİ (ÖZEL SALDIRI / LAZER / TOPARLANMA / GİRİŞ SIRASINDA KESİNLİKLE DURAKLAR) ===
      const preLaserHold = bossEnteredArena && !isLaserBusyNow && this.laserCooldown !== undefined && this.laserCooldown <= (bossCfg.preLaserHoldFrames || 40);
      const bossSpecialBusy = !bossEnteredArena || preLaserHold || (this.laserChargeTimer > 0) || (this.laserActiveTimer > 0) || this.chargeRushActive || ((this.bossRecoveryTimer || 0) > 0);
      if (!bossSpecialBusy) {
        this.shootTimer -= dt;
      }
      if (!bossSpecialBusy && this.shootTimer <= 0 && Array.isArray(enemyProjectiles)) {
        const baseAngle = Math.atan2(playerY - this.y, playerX - this.x);
        this.spiralAngle = (this.spiralAngle || 0) + (this.phase >= 2 ? 0.34 : 0.22);
        this.bossPatternToggle = ((this.bossPatternToggle || 0) + 1) % 2;
        const p1Spd = bossCfg.bulletSpeedPhase1;
        const p2Spd = bossCfg.bulletSpeedPhase2;

        if (this.type === 'boss_vanguard') {
          if (this.phase >= 2) {
            this.shootTimer = 64;
            if (this.bossPatternToggle === 0) {
              // Geniş aralıklı 4'lü yavaş spiral halka
              for (let s = 0; s < 4; s++) {
                const sAng = this.spiralAngle + (s * Math.PI / 2);
                enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 18, sAng, p2Spd - 0.15, this.type));
              }
            } else {
              // Geniş kaçış koridorlu 3'lü nişan yayılımı
              for (let offset of [-0.36, 0, 0.36]) {
                if (offset < 0 && this.leftPodDestroyed) continue;
                if (offset > 0 && this.rightPodDestroyed) continue;
                enemyProjectiles.push(EnemyProjectile.spawn(this.x + offset * 24, this.y + 18, baseAngle + offset, p2Spd, this.type));
              }
            }
          } else {
            this.shootTimer = 74;
            // Merkez kaçış boşluklu 2'li veya geniş 3'lü yayılım
            const offsets = this.bossPatternToggle === 0 ? [-0.36, 0, 0.36] : [-0.24, 0.24];
            for (let offset of offsets) {
              enemyProjectiles.push(EnemyProjectile.spawn(this.x + offset * 18, this.y + 18, baseAngle + offset, p1Spd - 0.1, this.type));
            }
          }
        } else if (this.type === 'boss_dreadnought' || this.type === 'boss') {
          if (this.phase >= 2) {
            this.shootTimer = 62;
            if (this.bossPatternToggle === 0) {
              this.spiralAngle += 0.32;
              for (let s = 0; s < 5; s++) {
                const ang = this.spiralAngle + (s * Math.PI * 2 / 5);
                if (Math.cos(ang) < -0.2 && this.leftPodDestroyed) continue;
                if (Math.cos(ang) > 0.2 && this.rightPodDestroyed) continue;
                enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 15, ang, p2Spd - 0.1, this.type));
              }
            } else {
              for (let offset of [-0.38, -0.13, 0.13, 0.38]) {
                if (offset < 0 && this.leftPodDestroyed) continue;
                if (offset > 0 && this.rightPodDestroyed) continue;
                enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 20, baseAngle + offset, p2Spd, this.type));
              }
            }
          } else {
            this.shootTimer = 70;
            for (let offset of [-0.36, 0, 0.36]) {
              if (offset < 0 && this.leftPodDestroyed) continue;
              if (offset > 0 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 20, baseAngle + offset, p1Spd, this.type));
            }
          }
        } else if (this.type === 'boss_nebula') {
          if (this.phase >= 2) {
            this.shootTimer = 60;
            if (this.bossPatternToggle === 0) {
              this.spiralAngle += 0.38;
              for (let s = 0; s < 5; s++) {
                const ang = this.spiralAngle + (s * Math.PI * 2 / 5);
                if (Math.cos(ang) < -0.2 && this.leftPodDestroyed) continue;
                if (Math.cos(ang) > 0.2 && this.rightPodDestroyed) continue;
                enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 15, ang, p2Spd - 0.05, this.type));
              }
            } else {
              for (let offset of [-0.40, -0.14, 0.14, 0.40]) {
                if (offset < 0 && this.leftPodDestroyed) continue;
                if (offset > 0 && this.rightPodDestroyed) continue;
                enemyProjectiles.push(EnemyProjectile.spawn(this.x + offset * 20, this.y + 20, baseAngle + offset, p2Spd, this.type));
              }
            }
          } else {
            this.shootTimer = 68;
            for (let offset of [-0.42, -0.14, 0.14, 0.42]) {
              if (offset < 0 && this.leftPodDestroyed) continue;
              if (offset > 0 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 20, baseAngle + offset, p1Spd + 0.05, this.type));
            }
          }
        } else if (this.type === 'boss_titan') {
          if (this.phase >= 2) {
            this.shootTimer = 58;
            if (this.bossPatternToggle === 0) {
              for (let s = 0; s < 6; s++) {
                const ang = this.spiralAngle + (s * Math.PI / 3);
                if (Math.cos(ang) < -0.2 && this.leftPodDestroyed) continue;
                if (Math.cos(ang) > 0.2 && this.rightPodDestroyed) continue;
                enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 15, ang, p2Spd, this.type));
              }
            } else {
              for (let offset of [-0.42, 0, 0.42]) {
                if (offset < 0 && this.leftPodDestroyed) continue;
                if (offset > 0 && this.rightPodDestroyed) continue;
                enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 20, baseAngle + offset, p2Spd + 0.1, this.type));
              }
            }
          } else {
            this.shootTimer = 66;
            for (let offset of [-0.38, 0, 0.38]) {
              if (offset < 0 && this.leftPodDestroyed) continue;
              if (offset > 0 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 20, baseAngle + offset, p1Spd + 0.1, this.type));
            }
          }
        } else if (this.type === 'boss_chrono') {
          if (this.phase >= 2) {
            this.shootTimer = 56;
            if (this.bossPatternToggle === 0) {
              this.spiralAngle += 0.42;
              for (let s = 0; s < 6; s++) {
                const ang = this.spiralAngle + (s * Math.PI / 3);
                if (Math.cos(ang) < -0.2 && this.leftPodDestroyed) continue;
                if (Math.cos(ang) > 0.2 && this.rightPodDestroyed) continue;
                enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 15, ang, p2Spd + 0.1, this.type));
              }
            } else {
              for (let offset of [-0.44, -0.15, 0.15, 0.44]) {
                if (offset < 0 && this.leftPodDestroyed) continue;
                if (offset > 0 && this.rightPodDestroyed) continue;
                enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 20, baseAngle + offset, p2Spd + 0.15, this.type));
              }
            }
          } else {
            this.shootTimer = 64;
            for (let offset of [-0.44, -0.15, 0.15, 0.44]) {
              if (offset < 0 && this.leftPodDestroyed) continue;
              if (offset > 0 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 20, baseAngle + offset, p1Spd + 0.15, this.type));
            }
          }
        } else if (this.type === 'boss_apex') {
          if (this.phase >= 2) {
            this.shootTimer = 54;
            if (this.bossPatternToggle === 0) {
              this.spiralAngle += 0.36;
              for (let s = 0; s < 6; s++) {
                const ang = this.spiralAngle + (s * Math.PI / 3);
                if (Math.cos(ang) < -0.2 && this.leftPodDestroyed) continue;
                if (Math.cos(ang) > 0.2 && this.rightPodDestroyed) continue;
                enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 15, ang, p2Spd + 0.2, this.type));
              }
            } else {
              for (let offset of [-0.46, -0.16, 0.16, 0.46]) {
                if (offset < 0 && this.leftPodDestroyed) continue;
                if (offset > 0 && this.rightPodDestroyed) continue;
                enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 20, baseAngle + offset, p2Spd + 0.2, this.type));
              }
            }
          } else {
            this.shootTimer = 62;
            for (let offset of [-0.42, -0.14, 0.14, 0.42]) {
              if (offset < 0 && this.leftPodDestroyed) continue;
              if (offset > 0 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 20, baseAngle + offset, p1Spd + 0.2, this.type));
            }
          }
        }
      }
    } else if (this.type === 'cargo_freighter') {
      this.y += this.speedY * dt;
      this.x += this.speedX * dt;
      if (this.x < 35) {
        this.x = 35;
        this.speedX = Math.abs(this.speedX);
      } else if (this.x > screenWidth - 35) {
        this.x = screenWidth - 35;
        this.speedX = -Math.abs(this.speedX);
      }
    } else if (this.type === 'cruiser') {
      this.y += this.speedY * dt;
      this.x += this.speedX * dt;

      // Kruvazör: Üst-orta savaş bölgesinde kalır, manevra yapar ve oyuncuya telgraflı plazma yaylım ateşi açar
      if (this.y > screenHeight * 0.44 && this.speedY > 0) {
        this.bounceCount = (this.bounceCount || 0) + 1;
        if (this.bounceCount >= 3) {
          this.isFleetMember = false;
          this.speedY = Math.abs(this.speedY) * 1.15;
        } else {
          this.speedY = -Math.abs(this.speedY);
        }
      } else if (this.y < 75 && this.speedY < 0) {
        this.speedY = Math.abs(this.speedY);
      }

      if (this.y > 25 && enemyProjectiles) {
        this.shootTimer = (this.shootTimer || 120) - dt;
        this.isTelegraphing = (this.shootTimer <= 20 && this.shootTimer > 0);
        this.targetAngle = Math.atan2(playerY - this.y, playerX - this.x);
        if (this.shootTimer <= 0) {
          if (enemyProjectiles.length >= 75) {
            this.shootTimer = 35 + Math.random() * 20;
          } else {
            this.shootTimer = 95 + Math.random() * 35; // 1.5 - 2.1 saniye hızlı dolum
            const spd = 3.8 * (this.speedMultiplier || 1.0);
            for (let offset of [-0.28, -0.14, 0, 0.14, 0.28]) {
              enemyProjectiles.push(EnemyProjectile.spawn(this.x + offset * 18, this.y + 18, this.targetAngle + offset, spd, this.type));
            }
          }
        }
      }
    } else if (this.type === 'shield_vanguard') {
      this.y += this.speedY * dt;
      this.x += this.speedX * dt;
      if (this.isFleetMember) {
        if (this.y > screenHeight * 0.48 && this.speedY > 0) {
          this.fleetBounces = (this.fleetBounces || 0) + 1;
          if (this.fleetBounces >= 3) {
            this.isFleetMember = false;
            this.speedY = Math.abs(this.speedY) * 1.15;
          } else {
            this.speedY = -Math.abs(this.speedY);
          }
        } else if (this.y < 80 && this.speedY < 0) {
          this.speedY = Math.abs(this.speedY);
        }
      }
      if (this.y > 25 && enemyProjectiles) {
        this.shootTimer = (this.shootTimer || 130) - dt;
        this.isTelegraphing = (this.shootTimer <= 20 && this.shootTimer > 0);
        this.targetAngle = Math.atan2(playerY - this.y, playerX - this.x);
        if (this.shootTimer <= 0) {
          if (enemyProjectiles.length >= 75) {
            this.shootTimer = 40 + Math.random() * 20;
          } else {
            this.shootTimer = 110 + Math.random() * 30; // 1.8 - 2.3 saniye hızlı dolum
            const spd = 3.6 * (this.speedMultiplier || 1.0);
            enemyProjectiles.push(EnemyProjectile.spawn(this.x - 10, this.y + 14, this.targetAngle - 0.08, spd, this.type));
            enemyProjectiles.push(EnemyProjectile.spawn(this.x + 10, this.y + 14, this.targetAngle + 0.08, spd, this.type));
          }
        }
      }
    } else if (this.type === 'dive_bomber') {
      this.lifeTimer = (this.lifeTimer || 0) + dt;
      if (!this.isDiving) {
        this.y += this.speedY * dt;
        if (this.y > 60 || this.lifeTimer > 35) {
          this.isDiving = true;
          this.diveTimer = 16;
          const dx = playerX - this.x;
          const dy = Math.max(60, playerY - this.y);
          this.diveTargetAngle = Math.atan2(dy, dx);
        }
      } else if (this.diveTimer > 0) {
        this.diveTimer -= dt;
        this.y += 0.8 * dt;
      } else {
        // Hızlı açılı dalış - daima aşağıya doğru iner (asla geri yukarı sekmez!)
        const vx = Math.cos(this.diveTargetAngle) * this.diveSpeed;
        const vy = Math.max(3.4, Math.abs(Math.sin(this.diveTargetAngle)) * this.diveSpeed);
        this.x += vx * dt;
        this.y += vy * dt;
      }
      // Dalış tamamlanıp ekranın altına veya yanlara geçtiğinde temizlenir (asla ortada kalmaz)
      if (this.y > screenHeight + 35 || this.x < -60 || this.x > screenWidth + 60 || this.lifeTimer > 300) {
        this.toRemove = true;
      }
    } else if (this.type === 'escort_fighter') {
      this.lifeTimer = (this.lifeTimer || 0) + dt;
      // Gercek Muhafiz Eskort: Boss veya agir gemi varsa etrafinda yorungede doner ve kalkan bagi kurar
      const anchor = this.shieldLinkTarget;
      if (anchor && !anchor.toRemove && anchor.hp > 0) {
        this.shieldLinkActive = true;
        this.escortOrbitAngle = (this.escortOrbitAngle || 0) + 0.032 * dt;
        const orbR = Math.max((anchor.radius || 28) + 34, this.escortOrbitRadius || 72);
        const tx = anchor.x + Math.cos(this.escortOrbitAngle) * orbR;
        const ty = anchor.y + Math.sin(this.escortOrbitAngle) * (orbR * 0.65);
        this.x += (tx - this.x) * Math.min(1, 0.10 * dt);
        this.y += (ty - this.y) * Math.min(1, 0.10 * dt);
        this.angle = Math.atan2(playerY - this.y, playerX - this.x);
      } else {
        this.shieldLinkTarget = null;
        this.shieldLinkActive = false;
        this.time = (this.time || 0) + dt;
        this.y += Math.max(0.55, this.speedY || 0.85) * dt;
        this.x += Math.sin(this.time * 0.04) * 1.4 * dt;
        this.angle = Math.atan2(playerY - this.y, playerX - this.x);
      }
      if (this.y > 24 && enemyProjectiles) {
        this.shootTimer = (this.shootTimer || 110) - dt;
        if (this.shootTimer <= 0) {
          this.shootTimer = 115 + Math.random() * 35;
          if (enemyProjectiles.length < 140) {
            const spd = 3.1 * Math.min(1.45, this.speedMultiplier || 1.0);
            enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 8, this.angle, spd, this.type));
          }
        }
      }
      if (!this.shieldLinkActive && (this.y > screenHeight + 40 || this.lifeTimer > 900)) {
        this.toRemove = true;
      }
    } else if (this.type === 'siphon_carrier') {
      this.lifeTimer = (this.lifeTimer || 0) + dt;
      this.time = (this.time || 0) + dt;
      const targetHover = this.hoverY || 100;
      if (this.y < targetHover) {
        this.y += Math.max(0.7, this.speedY || 0.65) * 1.8 * dt;
      } else {
        this.y += Math.sin(this.time * 0.03) * 0.35 * dt;
        this.x += (this.speedX || 0.45) * dt;
      }
      this.spawnTimer = (this.spawnTimer || 120) - dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = this.spawnCooldown || 240;
        this.pendingSwarmerBurst = 4 + Math.floor(Math.random() * 3); // 4-6 cosmic_swarmer
      }
      if (this.lifeTimer > 1600) {
        this.speedY = 1.6;
        this.y += this.speedY * dt;
      }
    } else if (this.type === 'prism_splitter') {
      this.time = (this.time || 0) + dt;
      this.prismPhase = (this.prismPhase || 0) + 0.04 * dt;
      this.x += (this.speedX || 0) * dt + Math.sin(this.time * 0.045) * 0.7 * dt;
      this.y += (this.speedY || 0.95) * dt;
    } else if (this.type === 'railgun_sniper') {
      this.lifeTimer = (this.lifeTimer || 0) + dt;
      this.time = (this.time || 0) + dt;
      const targetY = this.hoverY || 82;
      const cornerX = this.preferredSide === 'left'
        ? Math.max(34, (screenWidth || 400) * 0.14)
        : Math.min((screenWidth || 400) - 34, (screenWidth || 400) * 0.86);
      if (this.sniperState === 'enter') {
        this.y += (targetY - this.y) * Math.min(1, 0.06 * dt);
        this.x += (cornerX - this.x) * Math.min(1, 0.06 * dt);
        if (Math.abs(this.y - targetY) < 10 && Math.abs(this.x - cornerX) < 18) {
          this.sniperState = 'aim';
          this.sniperTelegraphTimer = this.sniperTelegraphFrames || 84; // 1.4s lock
          this.sniperAimAngle = Math.atan2(playerY - this.y, playerX - this.x);
        }
      } else if (this.sniperState === 'aim') {
        this.sniperTelegraphTimer -= dt;
        // Track gently during first 65% of telegraph, then lock angle for fair dodge
        if (this.sniperTelegraphTimer > (this.sniperTelegraphFrames || 84) * 0.35) {
          this.sniperAimAngle = Math.atan2(playerY - this.y, playerX - this.x);
        }
        if (this.sniperTelegraphTimer <= 0) {
          if (enemyProjectiles && enemyProjectiles.length < 180) {
            const boltSpeed = 11.5 * Math.min(1.45, this.speedMultiplier || 1.0);
            const bolt = EnemyProjectile.spawn(this.x, this.y + 10, this.sniperAimAngle, boltSpeed, 'railgun_sniper');
            bolt.radius = 5;
            bolt.color = '#ff1744';
            bolt.isRailgunBolt = true;
            bolt.damage = 18;
            enemyProjectiles.push(bolt);
          }
          this.justFiredRailgun = true;
          this.sniperState = 'cooldown';
          this.sniperCooldown = 140;
        }
      } else {
        this.sniperCooldown -= dt;
        this.x += Math.sin(this.time * 0.03) * 0.4 * dt;
        if (this.sniperCooldown <= 0) {
          this.sniperState = 'aim';
          this.sniperTelegraphTimer = this.sniperTelegraphFrames || 84;
          this.sniperAimAngle = Math.atan2(playerY - this.y, playerX - this.x);
        }
      }
      if (this.lifeTimer > 1500) {
        this.y += 2.0 * dt;
      }
    } else if (this.type === 'gravity_pulsar') {
      this.lifeTimer = (this.lifeTimer || 0) + dt;
      this.time = (this.time || 0) + dt;
      this.x += (this.speedX || 0) * dt + Math.sin(this.time * 0.03) * 0.4 * dt;
      this.y += Math.min(1.1, this.speedY || 0.70) * dt;
      if (this.pulsarVisualTimer > 0) this.pulsarVisualTimer = Math.max(0, this.pulsarVisualTimer - dt);
      this.pulsarTimer = (this.pulsarTimer || 120) - dt;
      this.isTelegraphing = this.pulsarTimer > 0 && this.pulsarTimer <= (this.pulsarTelegraphFrames || 42);
      if (this.pulsarTimer <= 0 && this.y > 24) {
        this.pulsarTimer = this.pulsarInterval || 180;
        this.justPulsed = true;
        this.pulsarVisualTimer = 24;
      }
    } else if (this.type === 'elite_scout') {
      // Altın Elit Avcı: Sinüsoidal süzülme ve telgraflı ikili mermi
      this.time += dt;
      this.x += Math.sin(this.time * this.sineFreq) * this.sineAmp * dt;
      this.y += this.speedY * dt;

      const maxEliteY = this.isFleetMember ? screenHeight * 0.42 : screenHeight - 80;
      if (this.y > maxEliteY && this.speedY > 0) {
        if (this.isFleetMember) {
          this.fleetBounces = (this.fleetBounces || 0) + 1;
          if (this.fleetBounces >= 3) {
            this.isFleetMember = false;
            this.speedY = Math.abs(this.speedY) * 1.15;
          } else {
            this.speedY = -Math.abs(this.speedY);
          }
        } else {
          this.speedY = -Math.abs(this.speedY);
        }
      } else if (this.y < 65 && this.speedY < 0) {
        this.speedY = Math.abs(this.speedY);
      }

      if (this.y > 20 && enemyProjectiles) {
        this.shootTimer = (this.shootTimer || 100) - dt;
        this.isTelegraphing = (this.shootTimer <= 20 && this.shootTimer > 0);
        this.targetAngle = Math.atan2(playerY - this.y, playerX - this.x);
        if (this.shootTimer <= 0) {
          if (enemyProjectiles.length >= 75) {
            this.shootTimer = 30 + Math.random() * 20;
          } else {
            this.shootTimer = 85 + Math.random() * 30; // 1.4 - 1.9 saniye yeniden dolum
            const spd = 4.2 * (this.speedMultiplier || 1.0);
            enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 14, this.targetAngle - 0.12, spd, this.type));
            enemyProjectiles.push(EnemyProjectile.spawn(this.x, this.y + 14, this.targetAngle + 0.12, spd, this.type));
          }
        }
      }
    } else {
      // Normal asteroidler ve açılış meteor kümesi
      if (this.isOpeningCluster && this.y < 90) {
        // Ekrana bir anda dökülür, görüş alanına girince yavaşlayıp parçalanmaya durur
        this.y += (this.speedY * 2.2) * dt;
      } else {
        this.y += this.speedY * dt;
      }
      this.x += this.speedX * dt;
    }

    if (this.affix === 'shielded' && this.affixShieldMax > 0) {
      if ((this.affixShieldRegenDelay || 0) > 0) {
        this.affixShieldRegenDelay = Math.max(0, this.affixShieldRegenDelay - dt);
      } else if ((this.affixShield || 0) < this.affixShieldMax) {
        this.affixShield = Math.min(this.affixShieldMax, (this.affixShield || 0) + (this.affixShieldRegenRate || 0.1) * dt);
      }
    }
    if (this.affix === 'vortex_pull') {
      this.vortexPullTimer = (this.vortexPullTimer || 120) - dt;
      if (this.vortexPullTimer <= 0 && this.y > 24) {
        this.vortexPullTimer = this.vortexPullInterval || 180;
        this.justVortexPulled = true;
      }
    }

    if (this.affix === 'blink' || this.affix === 'teleporter') {
      this.teleportTimer = (this.teleportTimer || 0) + dt;
      const interval = this.teleportInterval || 110;
      const lowHpTrigger = (this.hp < this.maxHp * 0.65 && !this._emergencyBlinked);
      if (this.teleportTimer >= interval || lowHpTrigger) {
        if (lowHpTrigger) this._emergencyBlinked = true;
        this.teleportTimer = 0;
        this.prevBlinkX = this.x;
        this.prevBlinkY = this.y;
        const w = screenWidth || 400;
        let nextX = 36 + Math.random() * Math.max(40, w - 72);
        if (Math.abs(nextX - this.x) < 40) {
          nextX = (this.x < w / 2) ? Math.min(w - 36, this.x + 80) : Math.max(36, this.x - 80);
        }
        this.x = nextX;
        this.blinkCount = (this.blinkCount || 0) + 1;
        this.justBlinked = true;
      }
    }

    // Düşmanların ve meteorların sağa sola kaçmasını engelle! (Arena Sınırları - Dalış yapan avcılar ve henüz ekrana girmemiş yan kanatçılar hariç)
    const isDiver = this.type === 'dive_bomber' || this.type === 'kamikaze';
    const isEnteringFlanker = this.isSideFlanker && !this.enteredScreen;
    const minX = this.radius + 8;
    const maxX = screenWidth - this.radius - 8;
    if (!isDiver && !isEnteringFlanker) {
      if (this.x < minX) {
        this.x = minX;
        if (this.speedX) this.speedX = Math.abs(this.speedX);
      } else if (this.x > maxX) {
        this.x = maxX;
        if (this.speedX) this.speedX = -Math.abs(this.speedX);
      }
    }
 
    if (this.isSideFlanker) {
      if (this.x >= minX && this.x <= maxX) {
        this.enteredScreen = true;
      }
      if (this.enteredScreen && (this.x < -60 || this.x > screenWidth + 60)) {
        this.toRemove = true;
      }
    }
    if (this.isLowerSweep) {
      this.y += (this.speedY || -1.8) * dt;
      if (this.y <= screenHeight * 0.65) {
        this.x += (this.sweepDir || 1) * 1.5 * dt;
        this.speedY = Math.min(1.2, (this.speedY || -1.8) + 0.04 * dt);
      }
      if (this.y <= screenHeight) {
        this.enteredScreen = true;
      }
    }

    // Ekranın altına inen düşmanlar ve mermiler temizlenir (Bosslar ve alt süpürme yapanlar hariç)
    if (this.y > screenHeight + 40 && !this.isBoss && !(this.type && this.type.startsWith('boss')) && (!this.isLowerSweep || this.enteredScreen)) {
      this.toRemove = true;
    }
  }

  draw(ctx) {
    if (!ctx) return;
    // Viewport Culling: Skip completely offscreen enemies
    const scrW = (typeof window !== 'undefined' ? window.innerWidth : 800);
    const scrH = (typeof window !== 'undefined' ? window.innerHeight : 1200);
    if (this.y < -70 || this.y > scrH + 70 || this.x < -70 || this.x > scrW + 70) {
      return;
    }

    // Fast-path for cosmic swarmers (crisp 8-bit pixel mini-wasp drone, 60fps)
    if (this.isSwarmer || this.type === 'cosmic_swarmer') {
      ctx.save();
      ctx.translate(this.x, this.y);
      if (this.hitTremor > 0) {
        ctx.translate((Math.random() - 0.5) * this.hitTremor, (Math.random() - 0.5) * this.hitTremor);
      }
      const moveX = (this.vx || (this.speedX ? this.speedX * (this.dirX || 1) : 0) || 0);
      const targetBank = Math.max(-0.24, Math.min(0.24, moveX * 0.08));
      this.bankAngle = (this.bankAngle || 0) * 0.84 + targetBank * 0.16;
      ctx.rotate(this.bankAngle);
      this.drawPixelShip(ctx, 'cosmic_swarmer');
      ctx.restore();
      return;
    }

    ctx.save();
    const bossRecoilOffset = (this.isBoss || (this.type && this.type.startsWith('boss'))) ? -(this.bossHitRecoilY || 0) : 0;
    ctx.translate(this.x, this.y + bossRecoilOffset);
    if (this.hitTremor > 0) {
      const sx = (Math.random() - 0.5) * this.hitTremor;
      const sy = (Math.random() - 0.5) * this.hitTremor;
      ctx.translate(sx, sy);
    }
    if (this._ballooning) {
      const swell = 1 + Math.min(1, (this.balloonT || 0) / 5) * 0.55;
      ctx.scale(swell, swell);
    }

    // Kriyojenik Donma Aurası
    if (this.frozen > 0) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Telgraflı Nişan Lazeri (Telegraphed Aiming Laser - Düşman ateş etmeden önce 0.6 sn kırmızı kesikli uyarı çizgisi çizer)
    if (this.isTelegraphing && this.targetAngle !== undefined) {
      const alpha = Math.min(0.85, 0.35 + (36 - (this.shootTimer || 0)) / 36 * 0.5);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 0, 85, ${alpha})`;
      ctx.lineWidth = 1.6;
      if (ctx.setLineDash) ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const lineLen = 380;
      ctx.lineTo(Math.cos(this.targetAngle) * lineLen, Math.sin(this.targetAngle) * lineLen);
      ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);
      // Namlu ağzında uyarı kıvılcımı
      ctx.fillStyle = '#ff0055';
      ctx.beginPath();
      ctx.arc(0, this.radius * 0.7, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Mini-Elit Şampiyon Aurası & Elit Affix Göstergesi
    if (this.isChampion || this.affix) {
      ctx.save();
      const auraColor = (this.affix === 'swift' || this.affix === 'armored')
        ? '#ffbe0b'
        : ((this.affix === 'shielded' || this.affix === 'blink' || this.affix === 'teleporter')
          ? '#00f0ff'
          : ((this.affix === 'cluster_swarm' || this.affix === 'split' || this.affix === 'splitter') ? '#05ffa1' : '#bf5af2'));
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = this.affix === 'armored' ? 3.2 : 2.2;
      if (this.affix !== 'armored' && this.affix !== 'shielded' && ctx.setLineDash) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.35, 0, Math.PI * 2);
      ctx.stroke();
      if (this.affix === 'shielded' && this.affixShieldMax > 0 && (this.affixShield || 0) > 0) {
        const sRatio = Math.max(0, Math.min(1, this.affixShield / this.affixShieldMax));
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 1.48, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sRatio);
        ctx.stroke();
      }
      if (ctx.setLineDash) ctx.setLineDash([]);
      if (this.affix && ctx.fillText) {
        const affixKey = this.affix === 'teleporter' ? 'affix_blink' : (this.affix === 'split' ? 'affix_cluster_swarm' : `affix_${this.affix}`);
        const affixLabel = t(affixKey);
        if (affixLabel && affixLabel !== affixKey) {
          ctx.fillStyle = auraColor;
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(affixLabel, 0, -this.radius * 1.55);
        }
      }
      ctx.restore();
    }

    // === CANLILAR & BALIKLAR DİNAMİK ORGANİK HAREKET (BIO-SWIMMING & UNDULATION) ===
    this.aliveTime = (this.aliveTime || 0) + 1;
    if (!this.shape && this.type !== 'volatile_core') {
      // 1. Organik Nefes Alma / Yüzme Sinüs Dalgası
      const swimCycle = Math.sin(this.aliveTime * 0.08 + (this.x * 0.03));
      const squashX = 1 + swimCycle * 0.045;
      const squashY = 1 - swimCycle * 0.035;
      ctx.scale(squashX, squashY);

      // 2. Manevra Dönüş Eğimi (Banking Tilt)
      const moveX = (this.vx || (this.speedX ? this.speedX * (this.dirX || 1) : 0) || 0);
      const targetBank = Math.max(-0.24, Math.min(0.24, moveX * 0.08));
      this.bankAngle = (this.bankAngle || 0) * 0.84 + targetBank * 0.16;
      if (this.type !== 'kamikaze' && this.type !== 'dive_bomber' && this.type !== 'escort_fighter') {
        ctx.rotate(this.bankAngle);
      }

      // 3. Vuruş Darbe Sıkışması (Hit Impact Squash - Juice 1. Adım)
      if (this.hitFlash > 0) {
        ctx.scale(1.12, 0.88);
      }
    }

    if (this.type === 'volatile_core') {
      this.pulseAngle = (this.pulseAngle || 0) + 0.05;
      const pulse = Math.sin(this.pulseAngle) * 3;
      // Dış Tehlike Çemberi
      ctx.save();
      ctx.strokeStyle = '#ff0055';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.rotate(this.pulseAngle);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Plazma Çekirdeği
      ctx.save();
      ctx.fillStyle = '#ff0055';
      ctx.beginPath();
      ctx.arc(0, 0, this.radius - 4 + pulse, 0, Math.PI * 2);
      ctx.fill();

      // 8-bit Retro Pixel Çekirdek İkonu
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -4, 4, 2);
      ctx.fillRect(-4, -2, 8, 4);
      ctx.fillRect(-2, 2, 4, 2);
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
      ctx.restore();
      return;
    }

    if (this.type === 'kamikaze') {
      const angle = this.charging ? Math.atan2(this.chargeVy, this.chargeVx) - Math.PI / 2 : 0;
      ctx.rotate(angle);
      if (this.charging) {
        drawCachedNeonGlow(ctx, 0, 0, this.radius * 0.9, '#ff0055', 0.55);
      }
      this.drawPixelShip(ctx, 'kamikaze');
      ctx.restore();
      return;
    }

    if (this.shape) {
      // Asteroid Çizimi (Yüksek Kontrastlı, Net ve Parlak Uzay Kayası)
      ctx.rotate(this.rot);

      let fillColor = '#1e293b';
      let crackColor = '#38bdf8';
      let strokeColor = '#94a3b8';

      if (this.type === 'asteroid_bomb') {
        fillColor = '#3b0d1a';
        crackColor = '#ff3d00';
        strokeColor = '#ff0055';
      } else if (this.type === 'asteroid_purple') {
        fillColor = '#240830';
        crackColor = '#f0abfc';
        strokeColor = '#c084fc';
      } else if (this.type === 'asteroid_vortex') {
        fillColor = '#150324';
        crackColor = '#c084fc';
        strokeColor = '#9333ea';
      } else if (this.type === 'asteroid_cryo') {
        fillColor = '#062033';
        crackColor = '#e0f2fe';
        strokeColor = '#38bdf8';
      } else if (this.type === 'asteroid_geode') {
        fillColor = '#241a0d';
        crackColor = '#6ee7b7';
        strokeColor = '#05ffa1';
      } else if (this.type === 'asteroid_gold') {
        fillColor = '#3d2e05';
        crackColor = '#ffd700';
        strokeColor = '#ffbe0b';
      } else if (this.sector === 'magma') {
        fillColor = '#381206';
        crackColor = '#ff9100';
        strokeColor = '#ff5500';
      } else if (this.sector === 'toxic') {
        fillColor = '#062c19';
        crackColor = '#05ffa1';
        strokeColor = '#10b981';
      } else if (this.sector === 'quantum') {
        fillColor = '#1e1438';
        crackColor = '#38bdf8';
        strokeColor = '#c084fc';
      }

      if (this.isPrimedForDomino) {
        const blink = Math.sin(Date.now() * 0.05) > 0;
        fillColor = blink ? '#ffffff' : '#9333ea';
        strokeColor = '#f0abfc';
        crackColor = '#ffffff';
      } else if (this.hitFlash > 0) {
        fillColor = '#ffffff';
        strokeColor = '#ffffff';
      }

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.4;

      // 3D Hacimsel Küresel Işık Gradyanı (Rule 1 Stil DNA Sabiti: Sol-Üst Işık, Sağ-Alt Gölge)
      if (!this.hitFlash && !this.isPrimedForDomino) {
        const radGrad = ctx.createRadialGradient(
          -this.radius * 0.35, -this.radius * 0.35, this.radius * 0.12,
          0, 0, this.radius * 1.15
        );
        radGrad.addColorStop(0, strokeColor);
        radGrad.addColorStop(0.38, fillColor);
        radGrad.addColorStop(1, '#070b19');
        ctx.fillStyle = radGrad;
      } else {
        ctx.fillStyle = fillColor;
      }

      ctx.beginPath();
      ctx.moveTo(this.shape[0].x, this.shape[0].y);
      for (let i = 1; i < this.shape.length; i++) {
        ctx.lineTo(this.shape[i].x, this.shape[i].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 3D Dokunsal Kraterler (Tactile Craters)
      if (this.radius >= 22 && !this.hitFlash) {
        const c1X = this.radius * 0.25;
        const c1Y = -this.radius * 0.2;
        const c1R = this.radius * 0.22;
        ctx.fillStyle = '#070b19';
        ctx.beginPath();
        ctx.arc(c1X, c1Y, c1R, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(c1X, c1Y, c1R, Math.PI * 0.75, Math.PI * 1.75);
        ctx.stroke();
      }

      // Nefes Alan Dinamik İç Enerji / Lav / Asit / Kuantum Çatlağı
      const veinPulse = 0.5 + Math.sin(Date.now() * 0.007 + (this.x * 0.02)) * 0.5;
      ctx.strokeStyle = crackColor;
      ctx.lineWidth = 1.6 + veinPulse * 1.3;
      ctx.beginPath();
      ctx.moveTo(this.shape[0].x * 0.35, this.shape[0].y * 0.35);
      ctx.lineTo(this.shape[2].x * 0.25, this.shape[2].y * 0.25);
      ctx.lineTo(this.shape[4].x * 0.45, this.shape[4].y * 0.45);
      ctx.stroke();

      // Yörüngede Dönen Mikro Kristaller / Çakıl Parçacıkları (Orbiting Debris)
      if (this.type === 'asteroid_gold' || this.type === 'asteroid_geode' || this.type === 'asteroid_purple') {
        const orbitAngle = (this.aliveTime || 0) * 0.055;
        const orbR = this.radius * 1.35;
        const sat1X = Math.cos(orbitAngle) * orbR;
        const sat1Y = Math.sin(orbitAngle) * (orbR * 0.6);
        ctx.fillStyle = crackColor;
        ctx.fillRect(sat1X - 2, sat1Y - 2, 4, 4);

        const sat2X = Math.cos(orbitAngle + Math.PI) * (orbR * 1.2);
        const sat2Y = Math.sin(orbitAngle + Math.PI) * (orbR * 0.65);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sat2X - 1.5, sat2Y - 1.5, 3, 3);
      }

      // Bomba Asteroid Çekirdeği & Tehlike İşareti
      if (this.type === 'asteroid_bomb') {
        const pulse = 0.5 + Math.sin(this.rot * 4) * 0.5;
        ctx.fillStyle = `rgba(255, 60, 0, ${0.4 + pulse * 0.5})`;
        ctx.beginPath();
        ctx.arc(0, 0, 8 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();

        // 8-bit Retro Pixel Elektrik Arkı
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1, -4, 3, 2);
        ctx.fillRect(-3, -2, 4, 2);
        ctx.fillRect(-1, 0, 3, 2);
        ctx.fillRect(0, 2, 2, 2);
      }

      // Mor Kozmik Domino Asteroidi (Kozmik TNT Çekirdeği)
      if (this.type === 'asteroid_purple') {
        const pulse = 0.5 + Math.sin(this.rot * 6) * 0.5;
        // Mor Plazma Hale Aurası
        ctx.fillStyle = `rgba(192, 132, 252, ${0.5 + pulse * 0.45})`;
        ctx.beginPath();
        ctx.arc(0, 0, 9 + pulse * 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Parlak Mor/Beyaz Kristal Çekirdek
        ctx.fillStyle = '#f0abfc';
        ctx.beginPath();
        ctx.arc(0, 0, 5 + pulse * 1.5, 0, Math.PI * 2);
        ctx.fill();

        // 8-bit Retro Pixel Çekirdek Yıldızı
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-2, -4, 4, 2);
        ctx.fillRect(-4, -1, 8, 2);
        ctx.fillRect(-2, 2, 4, 2);
      }

      // Altın İkram Asteroiti (Hızlı Başlangıç & Seviye 2 Dopingi)
      if (this.type === 'asteroid_gold') {
        const pulse = 0.5 + Math.sin(this.rot * 6) * 0.5;
        ctx.fillStyle = `rgba(255, 215, 0, ${0.8 + pulse * 0.2})`;
        ctx.beginPath();
        ctx.arc(0, 0, 7 + pulse * 2, 0, Math.PI * 2);
        ctx.fill();

        // 8-bit Retro Pixel Altın Yıldız
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1, -4, 2, 8);
        ctx.fillRect(-4, -1, 8, 2);
        ctx.fillRect(-2, -2, 4, 4);
        ctx.fillStyle = '#ffbe0b';
        ctx.fillRect(-1, -1, 2, 2);
      }

      // Girdap / Kara Delik Taşı (Singularity Vortex Core)
      if (this.type === 'asteroid_vortex') {
        const pulse = 0.5 + Math.sin(this.rot * 8) * 0.5;
        ctx.fillStyle = `rgba(147, 51, 234, ${0.45 + pulse * 0.45})`;
        ctx.beginPath();
        ctx.arc(0, 0, 9 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0a0014';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Kriyojenik / Buz Taşı (Cryo Frost Shards)
      if (this.type === 'asteroid_cryo') {
        const pulse = 0.5 + Math.sin(this.rot * 5) * 0.5;
        ctx.fillStyle = `rgba(56, 189, 248, ${0.5 + pulse * 0.4})`;
        ctx.beginPath();
        ctx.arc(0, 0, 8 + pulse * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-2, -2, 4, 4);
      }

      // Zümrüt Geod Taşı (Emerald Crystal Cluster)
      if (this.type === 'asteroid_geode') {
        const pulse = 0.5 + Math.sin(this.rot * 7) * 0.5;
        ctx.fillStyle = `rgba(5, 255, 161, ${0.7 + pulse * 0.3})`;
        ctx.beginPath();
        ctx.arc(0, 0, 7 + pulse * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1, -3, 2, 6);
        ctx.fillRect(-3, -1, 6, 2);
      }

      // Küçük Asteroit İçi Parıldayan Kristal Çekirdek (Yetenek / Zengin XP Kaynağı)
      if (this.type === 'asteroid_s') {
        const pulse = 0.5 + Math.sin(this.rot * 5) * 0.5;
        ctx.fillStyle = `rgba(5, 255, 161, ${0.65 + pulse * 0.35})`;
        ctx.beginPath();
        ctx.arc(0, 0, 4.5 + pulse * 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.type === 'cargo_freighter') {
      // 8-bit Retro Piksel Zırhlı Kozmik Kargo Taşıyıcı
      this.drawPixelShip(ctx, 'cargo_freighter');
    } else if (this.type === 'scout') {
      // 8-bit Retro Piksel Avcı Gemi
      this.drawPixelShip(ctx, 'scout');
    } else if (this.type === 'cruiser') {
      // 8-bit Retro Piksel Zırhlı Kruvazör
      this.drawPixelShip(ctx, 'cruiser');
    } else if (this.type === 'shield_vanguard') {
      this.drawPixelShip(ctx, 'shield_vanguard');
      // Ön Koruyucu Piksel Mavi Neon Kuvvet Kalkanı (Stepped Pixel Energy Forcefield)
      const shieldPulse = 0.65 + Math.sin(Date.now() * 0.008) * 0.35;
      ctx.save();
      drawCachedNeonGlow(ctx, 0, 4, this.radius * 1.2, '#00f0ff', 0.45);
      ctx.fillStyle = `rgba(56, 189, 248, ${shieldPulse})`;
      const sr = this.radius * 1.15;
      for (let i = -3; i <= 3; i++) {
        const bx = i * 5;
        const by = sr - Math.abs(i) * 1.6;
        ctx.fillRect(bx - 2, by, 4, 3);
      }
      ctx.restore();
    } else if (this.type === 'tether_drone') {
      this.drawPixelShip(ctx, 'interceptor');
      // Çift Rezonatörlü Elektrik Halesi
      const sparkPulse = 0.6 + Math.sin(Date.now() * 0.015) * 0.4;
      ctx.save();
      ctx.strokeStyle = `rgba(0, 240, 255, ${sparkPulse})`;
      ctx.lineWidth = 2.0;
      drawCachedNeonGlow(ctx, 0, 0, this.radius * 1.05, '#00f0ff', 0.45);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(-this.radius * 0.9, -2, 4, 4);
      ctx.fillRect(this.radius * 0.9 - 4, -2, 4, 4);
      ctx.restore();
    } else if (this.isBoss) {
      this.drawPixelArtBoss(ctx);
    } else if (this.type === 'dive_bomber') {
      // 8-bit Retro Piksel Kamikaze Avcı
      const angle = this.isDiving && this.diveTimer <= 0 ? this.diveTargetAngle - Math.PI / 2 : 0;
      ctx.rotate(angle);
      this.drawPixelShip(ctx, 'dive_bomber');
    } else if (this.type === 'escort_fighter') {
      // Kalkan Bagi Muhafizi
      ctx.rotate(this.angle - Math.PI / 2);
      this.drawPixelShip(ctx, 'escort_fighter');
      if (this.shieldLinkActive) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 1.28, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (this.type === 'siphon_carrier') {
      // 8-bit Retro Piksel Suru Tasiyici & Kalkan Baglayici
      this.drawPixelShip(ctx, 'siphon_carrier');
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
      ctx.lineWidth = 1.6;
      if (ctx.setLineDash) ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, (this.radius || 24) * 1.18, 0, Math.PI * 2);
      ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);
    } else if (this.type === 'prism_splitter') {
      // 8-bit Retro Piksel Graze Besleyen Prizma Avcisi
      ctx.rotate(this.prismPhase || 0);
      this.drawPixelShip(ctx, 'prism_splitter');
    } else if (this.type === 'railgun_sniper') {
      // 8-bit Retro Piksel Telgrafli Keskin Nisanci
      if (this.sniperState === 'aim' && this.sniperTelegraphTimer > 0) {
        const prog = 1 - Math.max(0, this.sniperTelegraphTimer / (this.sniperTelegraphFrames || 84));
        const aim = this.sniperAimAngle !== undefined ? this.sniperAimAngle : Math.PI / 2;
        ctx.save();
        ctx.strokeStyle = prog > 0.65 ? '#ff1744' : `rgba(255, 23, 68, ${0.35 + prog * 0.55})`;
        ctx.lineWidth = prog > 0.7 ? 2.4 : 1.2;
        if (prog < 0.7 && ctx.setLineDash) ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(aim) * 900, Math.sin(aim) * 900);
        ctx.stroke();
        if (ctx.setLineDash) ctx.setLineDash([]);
        ctx.restore();
      }
      if (this.sniperAimAngle !== undefined && this.sniperState === 'aim') {
        ctx.save();
        ctx.rotate(this.sniperAimAngle - Math.PI / 2);
        this.drawPixelShip(ctx, 'railgun_sniper');
        ctx.restore();
      } else {
        this.drawPixelShip(ctx, 'railgun_sniper');
      }
    } else if (this.type === 'gravity_pulsar') {
      // 8-bit Retro Piksel Cekim / Itim Nabiz Dronu
      const r = this.radius || 19;
      const isPull = this.pulsarMode === 'pull';
      const pCol = isPull ? '#818cf8' : '#f472b6';
      if (this.isTelegraphing) {
        const prog = 1 - Math.max(0, (this.pulsarTimer || 0) / (this.pulsarTelegraphFrames || 42));
        const ringR = isPull ? (this.pulsarRadius || 175) * (1 - prog * 0.75) : r + prog * (this.pulsarRadius || 175) * 0.85;
        ctx.save();
        ctx.strokeStyle = pCol;
        ctx.globalAlpha = 0.25 + prog * 0.45;
        ctx.lineWidth = 2.2;
        if (ctx.setLineDash) ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(r, ringR), 0, Math.PI * 2);
        ctx.stroke();
        if (ctx.setLineDash) ctx.setLineDash([]);
        ctx.restore();
      }
      this.drawPixelShip(ctx, 'gravity_pulsar');
    } else if (this.type === 'elite_scout') {
      // 8-bit Retro Piksel Altın Elit Avcı
      const pulse = 0.5 + Math.sin(this.time * 0.1) * 0.5;
      ctx.strokeStyle = `rgba(255, 190, 11, ${0.4 + pulse * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.35, 0, Math.PI * 2);
      ctx.stroke();
      this.drawPixelShip(ctx, 'elite_scout');
    }

    // Zırhlı Filo Gemileri, Avcılar ve Darbe Alan Karşı Gemiler İçin Net Can Barı
    const isShip = this.type === 'scout' || this.type === 'cruiser' || this.type === 'elite_scout' || this.type === 'shield_vanguard' || this.type === 'dive_bomber' || this.type === 'escort_fighter' || this.type === 'siphon_carrier' || this.type === 'prism_splitter' || this.type === 'railgun_sniper' || this.type === 'gravity_pulsar' || this.isFleetMember || this.isChampion;
    const isDamaged = this.hp < this.maxHp;
    if (!this.isBoss && !this.isIndestructible && ((isShip && (isDamaged || this.maxHp >= 20)) || (isDamaged && this.maxHp >= 30))) {
      const barW = Math.max(22, this.radius * 1.6);
      const barH = 3.5;
      const barX = -barW / 2;
      const barY = -this.radius - 12;
      const hpRatio = Math.max(0, Math.min(1, this.hp / this.maxHp));
      ctx.fillStyle = 'rgba(3, 8, 22, 0.9)';
      ctx.fillRect(barX - 1.5, barY - 1.5, barW + 3, barH + 3);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX - 1.5, barY - 1.5, barW + 3, barH + 3);
      ctx.fillStyle = this.isFleetCommander ? '#ffbe0b' : (hpRatio > 0.5 ? '#00f0ff' : (hpRatio > 0.25 ? '#ffbe0b' : '#ff0055'));
      ctx.fillRect(barX, barY, barW * hpRatio, barH);
    }

    ctx.restore();
  }

  
  drawPixelShip(ctx, spriteKey) {
    const sprite = PIXEL_SHIPS[spriteKey] || PIXEL_SHIPS.scout;
    const rows = sprite.rows;
    const h = rows.length;
    const halfCols = rows[0] ? rows[0].length : 6;
    const r = this.radius || 18;
    // Scale crisp pixel size proportionally to radius while keeping integer-like crisp blocks
    const targetSpan = r * 2.15;
    const p = Math.max(1.8, Math.min(sprite.p * 1.25, targetSpan / Math.max(h, halfCols * 2 - 1)));
    const isHit = this.hitFlash > 0;
    const flicker = ((this.aliveTime || 0) >> 2) & 1;
    const offsetY = -(h * p) / 2;

    ctx.save();
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      const py = offsetY + y * p;
      for (let x = 0; x < row.length; x++) {
        const val = row[x];
        if (val === 0) continue;

        let col;
        if (isHit) {
          col = val === 6 ? '#ffbe0b' : '#ffffff';
        } else if (val === 6) {
          // Animated crisp pixel thruster flame
          col = flicker ? '#ffffff' : (sprite.palette[6] || '#ff6b00');
        } else if (val === 2 && this.color && spriteKey === 'scout') {
          col = this.color;
        } else if (val === 2 && spriteKey === 'gravity_pulsar') {
          col = this.pulsarMode === 'pull' ? '#818cf8' : '#f472b6';
        } else if (val === 4 && spriteKey === 'kamikaze' && this.charging) {
          col = flicker ? '#ffffff' : '#ffbe0b';
        } else {
          col = sprite.palette[val] || '#00f0ff';
        }

        ctx.fillStyle = col;
        if (x === 0) {
          ctx.fillRect(-p * 0.5, py, p + 0.35, p + 0.35);
        } else {
          ctx.fillRect(x * p - p * 0.5, py, p + 0.35, p + 0.35);
          ctx.fillRect(-x * p - p * 0.5, py, p + 0.35, p + 0.35);
        }
      }
    }
    ctx.restore();
  }

  drawPixelArtBoss(ctx) {
    const info = Enemy.getBossInfo(this.type);
    const isEnraged = this.phase >= 2;
    const isPhase3 = this.phase >= 3;
    const bossType = (this.type === 'boss') ? 'boss_dreadnought' : this.type;
    const sprite = PIXEL_BOSSES[bossType] || PIXEL_BOSSES.boss_dreadnought;
    const p = sprite.p;

    const curNeon = isEnraged ? info.enragedColor : info.color;
    const curCore = isEnraged ? '#ff1744' : info.coreColor;

    ctx.save();

    const rows = sprite.rows;
    const h = rows.length;
    const offsetY = - (h * p) / 2;

    // 1. Simetrik Piksel Izgara Çizimi
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      const py = offsetY + y * p;

      for (let x = 0; x < row.length; x++) {
        const val = row[x];
        if (val === 0) continue;

        let col = sprite.palette[val];
        if (val === 2) col = curNeon;
        else if (val === 4) col = curCore;
        else if (val === 6) {
          col = Math.random() > 0.35 ? '#ffbe0b' : '#ff3d00';
        }

        ctx.fillStyle = col;
        // Sağ yarı
        ctx.fillRect(x * p, py, p, p);
        // Sol yarı (simetrik yansıma)
        if (x > 0) {
          ctx.fillRect(-x * p, py, p, p);
        }
      }
    }

    // 2. Bossa Özel Piksel ve Efekt Detayları:
    if (bossType === 'boss_nebula') {
      // Dönen 4 adet piksel uydu kalkanı
      ctx.save();
      ctx.rotate(this.shieldPlateAngle);
      for (let s = 0; s < 4; s++) {
        const ang = (s * Math.PI / 2);
        const orbitR = this.radius * 1.35;
        const px = Math.cos(ang) * orbitR;
        const py = Math.sin(ang) * orbitR;

        ctx.fillStyle = curNeon;
        ctx.fillRect(px - 5, py - 5, 10, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 2, py - 2, 4, 4);

        ctx.strokeStyle = 'rgba(0, 240, 255, 0.3)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      ctx.restore();

      // Canlı Biyolüminesans Denizanası Dokunaçları (Bioluminescent Jellyfish Tentacles)
      ctx.save();
      const tentacleCount = 5;
      const tentacleSpacing = (this.radius * 1.1) / (tentacleCount - 1);
      const tTime = Date.now() * 0.005;
      for (let tIdx = 0; tIdx < tentacleCount; tIdx++) {
        const startX = -this.radius * 0.55 + tIdx * tentacleSpacing;
        ctx.strokeStyle = tIdx % 2 === 0 ? curNeon : curCore;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(startX, this.radius * 0.45);
        for (let seg = 1; seg <= 4; seg++) {
          const segY = this.radius * 0.45 + seg * 12;
          const segX = startX + Math.sin(tTime + seg * 0.65 + tIdx) * (5 + seg * 2.5);
          ctx.lineTo(segX, segY);
        }
        ctx.stroke();
      }
      ctx.restore();
    } else if (bossType === 'boss_titan') {
      // Demir Titan: Göz yuvalarında parlayan yeşil scanline
      const pulse = Math.sin(Date.now() * 0.008) * 2;
      ctx.fillStyle = isEnraged ? '#ff1744' : '#05ffa1';
      ctx.fillRect(-14, -6 + pulse, 6, 2);
      ctx.fillRect(8, -6 + pulse, 6, 2);
    } else if (bossType === 'boss_chrono') {
      // Kronos: Solar enerji çemberi
      ctx.strokeStyle = `rgba(255, 190, 11, ${isEnraged ? 0.6 : 0.35})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (bossType === 'boss_apex') {
      // Kuantum Apex: Boyutsal faz halkası
      ctx.strokeStyle = `rgba(192, 132, 252, ${0.4 + Math.sin(Date.now() * 0.005) * 0.3})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2B. Boss İmza Mekaniği Telegraf & Aktif Efekt Çizimi (Faz 2 & Faz 3)
    if (this.signatureTelegraphTimer > 0) {
      const pulse = 0.45 + 0.45 * Math.sin(Date.now() * 0.025);
      ctx.save();
      ctx.strokeStyle = isPhase3 ? `rgba(255, 23, 68, ${pulse})` : `rgba(255, 190, 11, ${pulse})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (this.signatureActiveTimer > 0) {
      ctx.save();
      if (this.signatureMechanic === 'shield_pylons') {
        const ang = this.shieldArcAngle || 0;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 1.38, ang, ang + Math.PI * 0.65);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 1.38, ang + Math.PI, ang + Math.PI * 1.65);
        ctx.stroke();
      } else if (this.signatureMechanic === 'gravity_well_pull') {
        const rPulse = this.radius * (1.2 + ((Date.now() % 600) / 600) * 1.1);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, rPulse, 0, Math.PI * 2);
        ctx.stroke();
      } else if (this.signatureMechanic === 'laser_sweep_telegraph') {
        const sweepAng = (Math.PI / 2) + (this.laserSweepAngle || 0);
        ctx.strokeStyle = 'rgba(255, 23, 68, 0.72)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, this.radius * 0.5);
        ctx.lineTo(Math.cos(sweepAng) * 420, Math.sin(sweepAng) * 420);
        ctx.stroke();
      } else if (this.signatureMechanic === 'chrono_echo_burst') {
        const echoR = this.radius * 1.15 + ((this.chronoEchoPulse || 0) % 40) * 3.5;
        ctx.strokeStyle = 'rgba(255, 190, 11, 0.6)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, echoR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Öfke Modu (Phase 2/3) Elektrik Kıvılcımları & Kırmızı/Neon Öfke Aurası
    if (isEnraged) {
      ctx.save();
      const ragePulse = 0.45 + Math.sin(Date.now() * 0.012) * 0.25;
      ctx.strokeStyle = info.enragedColor || '#ff1744';
      ctx.globalAlpha = ragePulse;
      ctx.lineWidth = 2.8;
      if (ctx.setLineDash) ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.42, 0, Math.PI * 2);
      ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);
      ctx.restore();

      ctx.strokeStyle = '#ff1744';
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) {
        const rAng = Math.random() * Math.PI * 2;
        const rDist = this.radius * (0.8 + Math.random() * 0.4);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(rAng) * rDist, Math.sin(rAng) * rDist);
        ctx.stroke();
      }
    }

    // 4. Kırılabilir Pod Hasarı & Savunmasız Çekirdek (Weakpoint)
    if (this.leftPodDestroyed) {
      ctx.fillStyle = 'rgba(255, 23, 68, 0.85)';
      ctx.beginPath();
      ctx.arc(-this.radius * 0.72, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      if (Math.random() < 0.35) {
        ctx.strokeStyle = '#ffffff';
        ctx.strokeRect(-this.radius * 0.72 - 3, -3, 6, 6);
      }
    }
    if (this.rightPodDestroyed) {
      ctx.fillStyle = 'rgba(255, 23, 68, 0.85)';
      ctx.beginPath();
      ctx.arc(this.radius * 0.72, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      if (Math.random() < 0.35) {
        ctx.strokeStyle = '#ffffff';
        ctx.strokeRect(this.radius * 0.72 - 3, -3, 6, 6);
      }
    }
    // Her iki pod yoksa: Açık Savunmasız Çekirdek (2.5x Kritik Zayıf Nokta Hasarı)
    if (this.leftPodDestroyed && this.rightPodDestroyed) {
      this.coreExposed = true;
      const corePulse = 0.5 + Math.sin(Date.now() * 0.012) * 0.5;
      ctx.strokeStyle = '#ff0055';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.fillStyle = `rgba(255, 230, 0, ${0.45 + corePulse * 0.55})`;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      this.coreExposed = false;
    }

    // 4.6. Şarj Hücumu Uyarısı (Mid-Screen Charging Telegraph)
    if (this.chargeRushActive && this.chargeRushPhase === 'windup') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 190, 11, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(0, this.radius);
      ctx.lineTo((this.chargeRushTargetX || this.x) - this.x, (this.chargeRushTargetY || 240) - this.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 5. Boss Saldırı Nişanlama Telegrafı & Aktif Ölüm Işını (HER ZAMAN NAMLU UCUNDAN VE CANLI TAKİPLİ)
    const aimAngle = this.laserAimAngle !== undefined ? this.laserAimAngle : (Math.PI / 2);
    if (this.laserChargeTimer > 0) {
      const maxC = this.laserMaxCharge || 72;
      const prog = 1 - (this.laserChargeTimer / maxC); // 0 -> 1
      const pulse = 0.55 + Math.sin(Date.now() * 0.035) * 0.45;
      const coneHalfWidth = Math.max(4, (1 - prog) * 36);
      ctx.save();
      ctx.translate(0, this.radius * 0.65);
      ctx.rotate(aimAngle - Math.PI / 2);

      // Daralan kırmızı tehdit konisi (tam namlu ucundan)
      ctx.fillStyle = `rgba(255, 0, 85, ${0.08 + prog * 0.2})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-coneHalfWidth, 880);
      ctx.lineTo(coneHalfWidth, 880);
      ctx.closePath();
      ctx.fill();

      // Kesikli parlak kırmızı/altın kilitlenme kılavuz çizgisi
      ctx.strokeStyle = prog > 0.65 ? '#ffbe0b' : `rgba(255, 0, 85, ${0.55 + pulse * 0.45})`;
      ctx.lineWidth = 2 + prog * 2.2;
      if (ctx.setLineDash) ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 880);
      ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);

      // Namlu ucunda büyüyen enerji çekirdeği
      ctx.fillStyle = '#ff0055';
      ctx.beginPath();
      ctx.arc(0, 0, 6 + prog * 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3 + prog * 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (this.laserActiveTimer > 0) {
      // Aktif Boss Ölüm Lazeri: Her karede boss'un gerçek namlusundan (0, radius*0.65) ateşler
      const beamW = 24 + Math.sin(Date.now() * 0.06) * 4;
      ctx.save();
      ctx.translate(0, this.radius * 0.65);
      ctx.rotate(aimAngle - Math.PI / 2);

      // Dış kızıl plazma halesi
      ctx.fillStyle = 'rgba(255, 0, 85, 0.36)';
      ctx.fillRect(-beamW, 0, beamW * 2, 920);
      // Orta sıcak enerji katmanı
      ctx.fillStyle = '#ff0055';
      ctx.fillRect(-beamW * 0.55, 0, beamW * 1.1, 920);
      // İç kör edici beyaz çekirdek
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-beamW * 0.24, 0, beamW * 0.48, 920);

      // Namlu patlama parlaması (Muzzle flare)
      ctx.fillStyle = 'rgba(255, 0, 85, 0.7)';
      ctx.beginPath();
      ctx.arc(0, 0, beamW * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, beamW * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (this.shootTimer <= 12 && this.shootTimer > 0) {
      const alpha = (1 - this.shootTimer / 12) * 0.75;
      ctx.save();
      ctx.strokeStyle = isEnraged ? `rgba(255, 23, 68, ${alpha})` : `rgba(255, 190, 11, ${alpha})`;
      if (ctx.setLineDash) ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, this.radius * 0.7);
      ctx.lineTo(0, this.radius * 3.8);
      ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);

      ctx.fillStyle = isEnraged ? '#ff1744' : '#ffbe0b';
      ctx.beginPath();
      ctx.arc(0, this.radius * 0.7, 3 + (1 - this.shootTimer / 12) * 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5.5. Kırılabilir Kanat Taretleri (Wing Pods) Görünür Can Barları
    if (this.leftPodMaxHp > 0 && !this.leftPodDestroyed && this.leftPodHp > 0) {
      const lRatio = Math.max(0, Math.min(1, this.leftPodHp / this.leftPodMaxHp));
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(-this.radius * 0.95, -this.radius * 0.62, 22, 4);
      ctx.fillStyle = lRatio > 0.4 ? '#ffbe0b' : '#ff0055';
      ctx.fillRect(-this.radius * 0.95, -this.radius * 0.62, 22 * lRatio, 4);
    }
    if (this.rightPodMaxHp > 0 && !this.rightPodDestroyed && this.rightPodHp > 0) {
      const rRatio = Math.max(0, Math.min(1, this.rightPodHp / this.rightPodMaxHp));
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(this.radius * 0.95 - 22, -this.radius * 0.62, 22, 4);
      ctx.fillStyle = rRatio > 0.4 ? '#ffbe0b' : '#ff0055';
      ctx.fillRect(this.radius * 0.95 - 22, -this.radius * 0.62, 22 * rRatio, 4);
    }

    // Hit-Flash: Bosslarda düz beyaz daire yerine zırh enerji dalgası + darbe noktası parlaması
    const isBossEntity = !!(this.isBoss || (this.type && this.type.startsWith('boss')));
    if (isBossEntity) {
      if (this.hitFlash > 0) {
        const flashNorm = Math.min(1, this.hitFlash / 5);
        ctx.save();
        // Zırh enerji kalkanı kenar parlaması (boss detaylarını örtmeden net darbe hissi)
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.25 + flashNorm * 0.55;
        ctx.lineWidth = 2.4 + flashNorm * 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 1.04, 0, Math.PI * 2);
        ctx.stroke();

        // İnce iç enerji çemberi
        ctx.strokeStyle = this.color || '#00f0ff';
        ctx.globalAlpha = 0.22 + flashNorm * 0.45;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.88, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Darbe noktası enerji dalgaları ve kıvılcım parlaması (localized armor impact ripples)
      if (this._bossHitRipples && this._bossHitRipples.length > 0) {
        ctx.save();
        for (let rIdx = 0; rIdx < this._bossHitRipples.length; rIdx++) {
          const rip = this._bossHitRipples[rIdx];
          const prog = 1 - Math.max(0, Math.min(1, rip.life));
          const rad = 5 + prog * rip.maxRadius;
          const alpha = Math.max(0, rip.life);

          // Genişleyen altıgen/enerji şok halkası
          ctx.strokeStyle = rip.color || '#00f0ff';
          ctx.globalAlpha = alpha * 0.85;
          ctx.lineWidth = (rip.isHeavy ? 3.0 : 2.0) * (1 - prog * 0.55);
          ctx.beginPath();
          for (let h = 0; h < 6; h++) {
            const ang = (h * Math.PI) / 3 + prog * 0.45;
            const px = rip.rx + Math.cos(ang) * rad;
            const py = rip.ry + Math.sin(ang) * rad;
            if (h === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();

          // Merkezde sıcak beyaz darbe flaşı ve yıldız çaprazı
          if (alpha > 0.35) {
            const flareLen = (rip.isHeavy ? 18 : 11) * alpha;
            ctx.strokeStyle = '#ffffff';
            ctx.globalAlpha = alpha;
            ctx.lineWidth = rip.isHeavy ? 2.4 : 1.6;
            ctx.beginPath();
            ctx.moveTo(rip.rx - flareLen, rip.ry);
            ctx.lineTo(rip.rx + flareLen, rip.ry);
            ctx.moveTo(rip.rx, rip.ry - flareLen);
            ctx.lineTo(rip.rx, rip.ry + flareLen);
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(rip.rx, rip.ry, (rip.isHeavy ? 6.5 : 4.2) * alpha, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Boss kritik hasar gövde elektrik kıvılcımları (<%45 HP)
      if (this.maxHp > 0 && (this.hp / this.maxHp) < 0.45 && Math.random() < ((this.hp / this.maxHp) < 0.22 ? 0.38 : 0.16)) {
        ctx.save();
        const a1 = Math.random() * Math.PI * 2;
        const r1 = this.radius * (0.35 + Math.random() * 0.55);
        const x1 = Math.cos(a1) * r1;
        const y1 = Math.sin(a1) * r1;
        const x2 = x1 + (Math.random() - 0.5) * 18;
        const y2 = y1 + (Math.random() - 0.5) * 18;
        ctx.strokeStyle = (this.hp / this.maxHp) < 0.22 ? '#ff3d00' : '#ffbe0b';
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo((x1 + x2) * 0.5 + (Math.random() - 0.5) * 6, (y1 + y2) * 0.5 + (Math.random() - 0.5) * 6);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (this.hitFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.92, this.hitFlash * 0.28);
      ctx.fillStyle = '#ffffff';
      drawCachedNeonGlow(ctx, 0, 0, this.radius * 1.1, '#ffffff', 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.08, 0, Math.PI * 2);
      ctx.fill();
      // İç parlak çekirdek
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}

// === DÜŞMAN MERMİSİ ===
export class EnemyProjectile {
  constructor(x, y, angle, speed, sourceType = null, isPoolAlloc = false) {
    if (!isPoolAlloc && enemyProjectilePool && enemyProjectilePool.initialized) {
      return enemyProjectilePool.acquire(x, y, angle, speed, sourceType);
    }
    this.reset(x, y, angle, speed, sourceType);
  }

  reset(x, y, angle, speed, sourceType = null) {
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.angle = angle;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.radius = 4;
    this.toRemove = false;
    this.active = true;
    this.freezeTimer = 0;
    this.grazed = false;
    this.isDeflected = false;
    this.sourceType = sourceType || 'projectile';
    this.color = null;
    this.isLaser = false;
    this.isRageSalvo = false;
    return this;
  }

  update(screenWidth, screenHeight, dt = 1.0) {
    this.prevX = this.x;
    this.prevY = this.y;
    if (this.freezeTimer > 0) {
      this.freezeTimer -= dt;
      return;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y > screenHeight + 20 || this.y < -20 || this.x < -20 || this.x > screenWidth + 20) {
      this.toRemove = true;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // L4 Yüksek Kontrastlı Düşman Mermisi: #070B19 koyu çerçeve + #FF0055 gövde + #FFFFFF çekirdek
    ctx.fillStyle = '#070B19';
    ctx.fillRect(-8.5, -5, 17, 10);

    ctx.fillStyle = '#FF0055';
    ctx.fillRect(-7, -3.5, 14, 7);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-4, -1.5, 8, 3);

    ctx.restore();
  }
}

// === XP / ENERJİ KRİSTALİ ===
export class Gem {
  constructor(x = 0, y = 0, value = 1, isPoolAlloc = false) {
    if (!isPoolAlloc && gemPool && gemPool.initialized) {
      return gemPool.acquire(x, y, value);
    }
    this.reset(x, y, value);
  }

  reset(x = 0, y = 0, value = 1) {
    this.active = true;
    this.x = x;
    this.y = y;
    this.value = value;
    // 4 Kademeli Görsel & Fiziksel Ölçeklendirme
    this.radius = value >= 15 ? 7.5 : (value >= 8 ? 6.5 : (value >= 3 ? 5 : 3.5));
    this.color = value >= 15 ? '#bf5af2' : (value >= 8 ? '#ffbe0b' : (value >= 3 ? '#05ffa1' : '#00f0ff'));
    this.toRemove = false;
    this.pulse = Math.random() * Math.PI * 2;
    this.speedY = 0.55 + Math.random() * 0.3; // Arka planla birlikte yavaş ve akıcı süzülme
    this.vx = 0;
    this.vy = 0;
    this.isVacuumPulled = false;
    this.isHyperCrystal = false;
    this.vacuumSwirlDir = Math.random() < 0.5 ? -1 : 1;
    return this;
  }

  update(playerX, playerY, magnetDistance, dt = 1.0, screenHeight) {
    this.pulse += 0.06 * dt;
    const dx = playerX - this.x;
    const dy = playerY - this.y;
    const dist = Math.hypot(dx, dy);

    // Mıknatıs Reformu: Ekran tabanına yaklaşan (y > height - 120) kristaller toplanmadan silinmek yerine oyuncuya doğru süzülür
    const h = screenHeight || (typeof window !== 'undefined' && window.game ? window.game.height : 800);
    const isNearFloor = this.y > h - 120;
    const isFullVacuum = !!(this.isVacuumPulled || magnetDistance >= 9000);

    if (isFullVacuum || dist < magnetDistance || isNearFloor) {
      const safeDist = dist || 1;
      const nx = dx / safeDist;
      const ny = dy / safeDist;
      if (isFullVacuum) {
        // Kavisli vakum şelalesi (Curving cascade toward player)
        const pull = Math.min(14.5, Math.max(5.5, 6.0 + safeDist * 0.014));
        const swirlFactor = safeDist > 55 ? Math.min(0.45, (safeDist - 55) / 420) * (this.vacuumSwirlDir || 1) : 0;
        const dirX = nx - ny * swirlFactor;
        const dirY = ny + nx * swirlFactor;
        this.vx = (this.vx || 0) * 0.78 + dirX * pull * 0.42;
        this.vy = (this.vy || 0) * 0.78 + dirY * pull * 0.42;
      } else {
        const effectiveRange = isNearFloor ? Math.max(magnetDistance, 320) : magnetDistance;
        const pull = Math.min(10, Math.max(2.5, (effectiveRange - dist) * 0.08 + 2.4));
        this.vx = (this.vx || 0) * 0.82 + nx * pull * 0.55;
        this.vy = (this.vy || 0) * 0.82 + ny * pull * 0.55;
      }
      this.x += this.vx * dt;
      this.y += this.vy * dt;
    } else {
      this.vx = 0;
      this.vy = 0;
      this.x += Math.sin(this.pulse) * 0.35 * dt;
      this.y += this.speedY * dt;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const pulseOffset = Math.sin(this.pulse) * 0.4;
    const p = (this.value >= 15 ? 2.8 : (this.value >= 8 ? 2.3 : (this.value >= 3 ? 1.8 : 1.3))) + pulseOffset * 0.2;

    // Yüksek Değerli Kristaller & Birleştirilmiş Hiper-Kristal İçin Parlayan Neon Hale
    if (this.isHyperCrystal) {
      const pulseR = Math.sin(this.pulse * 2.0) * 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 5.5 + pulseR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(191, 90, 242, 0.28)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 2.5 + pulseR * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 190, 11, 0.42)';
      ctx.fill();
      ctx.strokeStyle = '#ffbe0b';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (this.value >= 8) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 2 + Math.sin(this.pulse * 1.5) * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = this.value >= 15 ? 'rgba(191, 90, 242, 0.24)' : 'rgba(255, 190, 11, 0.22)';
      ctx.fill();
    }

    // 8-bit Retro Piksel Kristal Deseni (Static array - 0 allocations)
    const gemRows = Gem._gemRows;
    const gh = gemRows.length;
    const gOffsetY = -(gh * p) / 2;

    for (let y = 0; y < gh; y++) {
      const row = gemRows[y];
      const py = gOffsetY + y * p;
      for (let x = 0; x < row.length; x++) {
        const val = row[x];
        if (val === 0) continue;
        ctx.fillStyle = val === 3 ? '#ffffff' : (val === 2 ? this.color : 'rgba(255, 255, 255, 0.75)');
        ctx.fillRect(x * p, py, p, p);
        if (x > 0) ctx.fillRect(-x * p, py, p, p);
      }
    }
    ctx.restore();
  }
}

Gem._gemRows = [
  [0, 1, 0],
  [1, 2, 1],
  [1, 3, 2],
  [1, 2, 1],
  [0, 1, 0]
];

// 120 Kapasiteli Gem ve EnemyProjectile Havuzlarını Başlat
gemPool.init(Gem);
swarmerPool.init(Enemy);
enemyProjectilePool.init(EnemyProjectile);
Enemy.spawnSwarmer = function(x, y, waveMult, speedMult) {
  return swarmerPool.acquire(x, y, waveMult, speedMult);
};
Enemy.releaseSwarmer = function(e) {
  swarmerPool.release(e);
};
EnemyProjectile.spawn = function(x, y, angle, speed, sourceType = null) {
  return enemyProjectilePool.acquire(x, y, angle, speed, sourceType);
};
EnemyProjectile.release = function(ep) {
  enemyProjectilePool.release(ep);
};
Gem.spawn = function(x, y, value = 1) {
  return gemPool.acquire(x, y, value);
};
Gem.release = function(gem) {
  gemPool.release(gem);
};

// === DÜŞEN GÜÇLENDİRME KAPSÜLÜ (LOOT / POWER-UP) ===
export class PowerUp {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type; // 'overcharge', 'shield', 'magnet', 'nuke'
    this.radius = 16;
    this.toRemove = false;
    this.pulse = Math.random() * Math.PI * 2;
    this.speedY = 0.85;
    this.life = 750; // ~12.5 saniye ekranda kalır

    switch (type) {
      case 'overcharge':
        this.color = '#bf5af2';
        this.icon = 'overcharge';
        this.name = t('pickup_overcharge');
        break;
      case 'shield':
        this.color = '#00f0ff';
        this.icon = 'shield';
        this.name = t('pickup_shield');
        break;
      case 'magnet':
        this.color = '#05ffa1';
        this.icon = 'magnet';
        this.name = t('pickup_magnet');
        break;
      case 'nuke':
        this.color = '#ffbe0b';
        this.icon = 'nuke';
        this.name = t('pickup_nuke');
        break;
      case 'nano_repair':
      default:
        this.color = '#05ffa1';
        this.icon = 'nano_repair';
        this.name = t('pickup_nano_repair') || 'NANO TAMİR';
        break;
    }
  }

  update(screenHeight, dt = 1.0) {
    this.pulse += 0.08 * dt;
    this.life -= dt;
    this.y += this.speedY * dt;
    if (this.life <= 0 || this.y > screenHeight + 40) {
      this.toRemove = true;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Kapsül yanıp sönme (ömrü azaldığında)
    if (this.life < 150 && Math.floor(this.life / 8) % 2 === 0) {
      ctx.restore();
      return;
    }

    const color = this.color || '#05ffa1';
    const scale = 1 + Math.sin(this.pulse) * 0.08;
    ctx.scale(scale, scale);

    // Dış parlak neon hale (Siyah arka planda asla kaybolmaz!)
    drawCachedNeonGlow(ctx, 0, 0, this.radius * 1.65, color, 0.55);

    // Dış Neon Altıgen Halka
    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(12, 24, 46, 0.92)';
    ctx.lineWidth = 2.6;

    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI / 3) + (this.pulse * 0.35);
      const px = Math.cos(angle) * this.radius;
      const py = Math.sin(angle) * this.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Güçlendirme Sembolleri (Sıfır Emoji!)
    if (this.type === 'overcharge') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -7, 4, 3);
      ctx.fillRect(-3, -4, 5, 4);
      ctx.fillRect(-1, 0, 4, 3);
      ctx.fillRect(0, 3, 2, 4);
    } else if (this.type === 'shield') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-5, -6, 10, 2);
      ctx.fillRect(-6, -4, 12, 5);
      ctx.fillRect(-4, 1, 8, 3);
      ctx.fillRect(-2, 4, 4, 2);
      ctx.fillStyle = color;
      ctx.fillRect(-3, -3, 6, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -1, 2, 2);
    } else if (this.type === 'magnet') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-5, -6, 3, 8);
      ctx.fillRect(2, -6, 3, 8);
      ctx.fillRect(-3, 0, 6, 2);
      ctx.fillStyle = '#ff0055';
      ctx.fillRect(-5, -6, 3, 3);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(2, -6, 3, 3);
    } else if (this.type === 'nuke') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -6, 4, 2);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.fillRect(-2, 4, 4, 2);
      ctx.fillStyle = '#030816';
      ctx.fillRect(-1, -2, 2, 4);
      ctx.fillRect(-3, -1, 6, 2);
      ctx.fillStyle = '#ffbe0b';
      ctx.fillRect(-1, -1, 2, 2);
    } else {
      // Nano Tamir (Parlak Zümrüt Yeşili + Beyaz Tıbbi Artı)
      ctx.fillStyle = color;
      ctx.fillRect(-3, -8, 6, 16);
      ctx.fillRect(-8, -3, 16, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -6, 3, 12);
      ctx.fillRect(-6, -1.5, 12, 3);
    }

    // Altında ne olduğu anlaşılsın diye net mini etiket
    const shortTag = this.type === 'overcharge' ? 'ŞARJ'
      : this.type === 'shield' ? 'KALKAN'
      : this.type === 'magnet' ? 'MIKNATIS'
      : this.type === 'nuke' ? 'BOMBA'
      : 'TAMİR';
    ctx.font = 'bold 8px Rajdhani, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(shortTag, 0, this.radius + 10);

    ctx.restore();
  }
}

// === ALTIN KOZMİK SANDIK (LUCKY CHEST - 4 KADEMELİ) ===
export class LuckyChest {
  constructor(x, y, tier = 'common') {
    this.x = x;
    this.y = y;
    this.tier = tier; // 'common' | 'rare' | 'epic' | 'legendary'
    this.radius = 20;
    this.toRemove = false;
    this.pulse = 0;
    this.speedY = 0.55;
    this.life = 900; // 15 saniye ekranda kalır
  }

  update(screenHeight, dt = 1.0) {
    const actualDt = (typeof screenHeight === 'number' && screenHeight < 10) ? screenHeight : dt;
    const actualScreenHeight = (typeof screenHeight === 'number' && screenHeight >= 100) ? screenHeight : 850;
    this.pulse += 0.07 * actualDt;
    this.life -= actualDt;
    this.y += this.speedY * actualDt;
    if (this.life <= 0 || this.y > actualScreenHeight + 40) {
      this.toRemove = true;
    }
  }

  draw(ctx) {
    ctx.save();
    // Yüzen sinüs dalgası salınımı (Floating bobbing)
    const bobY = Math.sin(this.pulse * 2) * 4.5;
    ctx.translate(this.x, this.y + bobY);

    // Kapsül yanıp sönme (ömrü azaldığında)
    if (this.life < 150 && Math.floor(this.life / 8) % 2 === 0) {
      ctx.restore();
      return;
    }

    const scale = 1 + Math.sin(this.pulse) * 0.08;
    ctx.scale(scale, scale);

    const isLegendary = this.tier === 'legendary';
    const isEpic = this.tier === 'epic';
    const isRare = this.tier === 'rare';

    const ringStroke = isLegendary
      ? 'rgba(255, 190, 11, 0.75)'
      : (isEpic ? 'rgba(5, 255, 161, 0.75)' : (isRare ? 'rgba(191, 90, 242, 0.7)' : 'rgba(0, 240, 255, 0.65)'));

    const haloFill = isLegendary
      ? 'rgba(255, 190, 11, 0.25)'
      : (isEpic ? 'rgba(5, 255, 161, 0.22)' : (isRare ? 'rgba(191, 90, 242, 0.22)' : 'rgba(0, 240, 255, 0.18)'));

    // Dönen Yörünge Enerji Halkası (Orbital Beacon Ring)
    ctx.save();
    const ringPulse = Math.sin(this.pulse * 1.5);
    ctx.strokeStyle = ringStroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 4, 22 + ringPulse * 3, 8, this.pulse * 0.7, 0, Math.PI * 2);
    ctx.stroke();

    // Yörüngede dönen mikro parıltı parçacıkları
    const sparkAngle = this.pulse * 2.2;
    const spX = Math.cos(sparkAngle) * (22 + ringPulse * 3);
    const spY = 4 + Math.sin(sparkAngle) * 8;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(spX - 1.5, spY - 1.5, 3, 3);
    if (isLegendary || isEpic) {
      const spX2 = Math.cos(sparkAngle + Math.PI) * (22 + ringPulse * 3);
      const spY2 = 4 + Math.sin(sparkAngle + Math.PI) * 8;
      ctx.fillStyle = isLegendary ? '#ff0055' : '#ffd700';
      ctx.fillRect(spX2 - 1.5, spY2 - 1.5, 3, 3);
    }
    ctx.restore();

    // Hacimsel Radyal Hale
    ctx.save();
    ctx.fillStyle = haloFill;
    ctx.beginPath();
    ctx.arc(0, 0, 20 + Math.sin(this.pulse * 3) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 8-bit Retro Piksel Chest (Kademeye göre stilize)
    const p = 2.4;
    let chestPalette;
    if (isLegendary) {
      chestPalette = { 1: '#1c1917', 2: '#ffbe0b', 3: '#ffffff', 4: '#00f0ff', 5: '#ff3d00', 6: '#ffe600' };
    } else if (isEpic) {
      chestPalette = { 1: '#0a1d13', 2: '#05ffa1', 3: '#ffffff', 4: '#ffd700', 5: '#10b981', 6: '#6ee7b7' };
    } else if (isRare) {
      chestPalette = { 1: '#1e0c2b', 2: '#bf5af2', 3: '#ffffff', 4: '#00f0ff', 5: '#7c3aed', 6: '#e9d5ff' };
    } else {
      chestPalette = { 1: '#071521', 2: '#00f0ff', 3: '#ffffff', 4: '#38bdf8', 5: '#0284c7', 6: '#bae6fd' };
    }

    const chestRows = [
      [0, 2, 2, 2, 2, 2, 0],
      [2, 3, 6, 6, 6, 3, 2],
      [2, 6, 1, 4, 1, 6, 2],
      [2, 2, 2, 4, 2, 2, 2],
      [2, 6, 1, 1, 1, 6, 2],
      [2, 5, 6, 6, 6, 5, 2],
      [0, 2, 2, 0, 2, 2, 0]
    ];
    const ch = chestRows.length;
    const cOffsetY = -(ch * p) / 2;

    ctx.save();
    for (let y = 0; y < ch; y++) {
      const row = chestRows[y];
      const py = cOffsetY + y * p;
      for (let x = 0; x < row.length; x++) {
        const val = row[x];
        if (val === 0) continue;
        ctx.fillStyle = chestPalette[val];
        ctx.fillRect(x * p, py, p, p);
        if (x > 0) ctx.fillRect(-x * p, py, p, p);
      }
    }
    ctx.restore();

    // Merkezdeki Kristal Parıldaması
    ctx.save();
    const gemPulse = Math.sin(this.pulse * 4);
    if (gemPulse > 0.4) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -2, 3, 3);
    }
    ctx.restore();

    ctx.restore();
  }
}
