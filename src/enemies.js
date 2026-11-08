// === DÜŞMANLAR, METEORLAR, XP KRİSTALLERİ & MERMİLER ===
import { t } from './i18n.js';
import { gemPool, swarmerPool } from './pool-manager.js';
import { ENEMY_BASE_HP, BOSS_ROSTER_HP } from './balance.js';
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
  scout: {
    p: 4.2,
    palette: {
      1: '#1e293b',
      2: '#00f0ff',
      3: '#ffffff',
      4: '#00e5ff',
      5: '#38bdf8',
      6: '#ff5500'
    },
    rows: [
      [0, 6, 6, 0, 0],
      [0, 2, 1, 2, 0],
      [2, 1, 1, 2, 5],
      [2, 1, 4, 1, 5],
      [1, 3, 3, 2, 0],
      [2, 3, 2, 0, 0],
      [0, 2, 0, 0, 0]
    ]
  },
  cruiser: {
    p: 5.0,
    palette: {
      1: '#1e293b',
      2: '#ff0055',
      3: '#ffffff',
      4: '#ffbe0b',
      5: '#475569',
      6: '#ff3d00'
    },
    rows: [
      [0, 6, 6, 0, 6, 0],
      [0, 2, 5, 2, 5, 2],
      [2, 1, 1, 1, 5, 2],
      [5, 1, 4, 4, 1, 2],
      [5, 1, 4, 4, 1, 2],
      [1, 5, 1, 1, 5, 2],
      [1, 3, 3, 1, 2, 0],
      [2, 1, 1, 2, 0, 0],
      [0, 2, 2, 0, 0, 0],
      [0, 2, 0, 0, 0, 0]
    ]
  },
  dive_bomber: {
    p: 4.2,
    palette: {
      1: '#2d1222',
      2: '#ff0055',
      3: '#ffffff',
      4: '#ffbe0b',
      5: '#be123c',
      6: '#ff3d00'
    },
    rows: [
      [0, 6, 6, 0, 0],
      [0, 2, 1, 2, 0],
      [2, 1, 5, 1, 2],
      [2, 5, 4, 5, 2],
      [1, 5, 4, 2, 0],
      [2, 1, 2, 0, 0],
      [0, 3, 0, 0, 0]
    ]
  },
  escort_fighter: {
    p: 3.8,
    palette: {
      1: '#0f2942',
      2: '#00f0ff',
      3: '#ffffff',
      4: '#05ffa1',
      5: '#0284c7',
      6: '#38bdf8'
    },
    rows: [
      [0, 6, 6, 0],
      [0, 2, 1, 2],
      [2, 1, 4, 2],
      [5, 4, 4, 2],
      [1, 3, 2, 0],
      [0, 2, 0, 0]
    ]
  },
  elite_scout: {
    p: 4.8,
    palette: {
      1: '#362408',
      2: '#ffbe0b',
      3: '#ffffff',
      4: '#00f0ff',
      5: '#d97706',
      6: '#ff5500'
    },
    rows: [
      [0, 6, 6, 0, 6, 0],
      [0, 2, 1, 2, 1, 2],
      [2, 1, 5, 1, 5, 2],
      [5, 1, 4, 4, 1, 3],
      [1, 5, 4, 4, 2, 3],
      [1, 3, 3, 1, 2, 0],
      [2, 1, 1, 2, 0, 0],
      [0, 2, 2, 0, 0, 0],
      [0, 3, 0, 0, 0, 0]
    ]
  },
  interceptor: {
    p: 3.6,
    palette: {
      1: '#0f172a',
      2: '#00f0ff',
      3: '#ffffff',
      4: '#38bdf8',
      5: '#0284c7',
      6: '#ff0055'
    },
    rows: [
      [0, 6, 6, 0],
      [2, 1, 1, 2],
      [2, 4, 3, 2],
      [5, 1, 4, 2],
      [0, 2, 3, 0]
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

  constructor(x, y, type, waveMultiplier = 1, speedMultiplier = 1, sector = null) {
    this.x = x;
    this.y = y;
    this.type = type; // 'asteroid_l', 'asteroid_m', 'asteroid_s', 'scout', 'cruiser', 'boss_*'
    this.sector = sector || Enemy.currentSector || 'void';
    this.speedMultiplier = speedMultiplier || 1.0;
    this.cryoSlowTimer = 0;
    this.toRemove = false;
    this.isBoss = type === 'boss' || type.startsWith('boss_');
    this.hitFlash = 0;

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
        this.hp = Math.round(14 * waveMultiplier);
        this.maxHp = this.hp;
        this.speedY = (0.7 + Math.random() * 0.25) * speedMultiplier;
        this.speedX = (Math.random() - 0.5) * 0.4 * speedMultiplier;
        this.score = 140;
        this.color = '#c084fc';
        this.shape = this.generatePolygon(6, 22);
        this.rotSpeed = (Math.random() - 0.5) * 0.04;
        this.rot = 0;
        this.isVolatile = true;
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
        this.shootTimer = 32;
        this.dirX = 1;
        this.phase = 1;
        this.isEnraged = false;
        this.justEnraged = false;
        this.enrageShieldTimer = 0;
        this.maxDamagePerHitRatio = 0.18; // Tek vuruşta makul tavan (Kritik, nükleer ve ağır darbeler ödüllendirilir)
        this.shieldPlateAngle = 0;
        this.spiralAngle = 0;
        this.bossAttackTick = 0;
        this.laserCooldown = 190; // İlk ağır lazer saldırısına kalan kare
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
        this.score = 50;
        this.color = '#ff4d00';
        this.shape = this.generatePolygon(6, 20);
        this.rotSpeed = (Math.random() - 0.5) * 0.04;
        this.rot = 0;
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
        this.radius = 13;
        this.hp = Math.round(ENEMY_BASE_HP.escort_fighter * waveMultiplier);
        this.maxHp = this.hp;
        this.speed = 2.1 * speedMultiplier;
        this.color = '#00f0ff';
        this.angle = Math.PI / 2;
        this.shootTimer = 65 + Math.random() * 40;
        this.score = 60;
        this.maxDamagePerHitRatio = 0.5;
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

    // Mini-Elit Şampiyon Düşman Sistemi (Arena İçi Özel Güçlü Düşmanlar)
    this.isChampion = false;
    this.affix = null;
    if (!this.isBoss && !this.shape && !this.isSwarmer && this.type !== 'asteroid_s' && this.type !== 'asteroid_m' && this.type !== 'asteroid_l' && waveMultiplier >= 1.15) {
      if (Math.random() < 0.14) {
        this.isChampion = true;
        this.radius = Math.round(this.radius * 1.25);
        this.hp = Math.round(this.hp * 2.3);
        this.maxHp = this.hp;
        this.score = Math.round(this.score * 2.8);
        const affixes = ['swift', 'shielded', 'split', 'teleporter'];
        this.affix = affixes[Math.floor(Math.random() * affixes.length)];
        if (this.affix === 'swift') {
          this.speedY *= 1.35;
          if (this.speedX) this.speedX *= 1.35;
        }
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
    if (this.knockX || this.knockY) {
      this.x += (this.knockX || 0) * dt;
      this.y += (this.knockY || 0) * dt;
      this.knockX *= 0.65;
      this.knockY *= 0.65;
      if (Math.abs(this.knockX) < 0.04) this.knockX = 0;
      if (Math.abs(this.knockY) < 0.04) this.knockY = 0;
    }
    if (this.freezeTimer > 0) {
      this.freezeTimer -= dt;
      return;
    }
    if (this.slowTimer > 0) {
      this.slowTimer -= dt;
      dt *= 0.4;
    }
    if (this.cryoSlowTimer > 0) {
      this.cryoSlowTimer -= dt;
      dt *= 0.70; // %30 yavaşlatma (Kriyo-Çekirdek)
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

    if (this.isSwarmer || this.type === 'cosmic_swarmer') {
      this.time = (this.time || 0) + dt;
      this.x += (Math.sin(this.time * (this.sineFreq || 0.08)) * (this.sineAmp || 2.4) + (this.speedX || 0)) * dt;
      this.y += (this.speedY || 2.5) * dt;
      if (this.y > screenHeight + 40 || this.x < -60 || this.x > screenWidth + 60) {
        this.toRemove = true;
      }
      return;
    }

    if (this.type === 'scout') {
      this.time += dt;
      // Oyuncuya doğru hafif yönelme (Aggressive tracking)
      const targetDx = playerX - this.x;
      this.x += Math.sin(this.time * this.sineFreq) * this.sineAmp * dt + Math.sign(targetDx) * Math.min(Math.abs(targetDx) * 0.02, 0.9) * dt;
      this.y += this.speedY * dt;

      // Filo üyesi veya devriye avcısı üst-orta savaş alanında kalarak oyuncuyu zorlar
      const maxScoutY = this.isFleetMember ? screenHeight * 0.45 : screenHeight - 95;
      if (this.y > maxScoutY && this.speedY > 0) {
        this.speedY = -Math.abs(this.speedY);
      } else if (this.y < 70 && this.speedY < 0) {
        this.speedY = Math.abs(this.speedY);
      }
      // DİKKAT: Standart avcılar (scout) mermi atmaz; yalnızca sürü baskısı ve manevra sıkıştırması yapar.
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
      const enrageThreshold = 0.45;

      if (this.enrageShieldTimer > 0) {
        this.enrageShieldTimer -= dt;
      }

      // 2. Faz (Öfke Modu) Kontrolü (%45 Can Barında Acil Durum Dönüşümü)
      if (this.phase === 1 && this.hp <= this.maxHp * enrageThreshold) {
        this.phase = 2;
        this.isEnraged = true;
        this.justEnraged = true;
        this.enrageShieldTimer = 45; // Faz geçişinde kısa zırh koruması
        this.hp = Math.max(this.hp, Math.round(this.maxHp * enrageThreshold));
        this.speedX = info.speedX * 1.45;
        this.color = info.enragedColor;
      }

      // Boss ekranın üst yarısında süzülür (Dinamik dikey salınım, swoop dalışları ve taktiksel manevralar)
      const targetHoverY = this.type === 'boss_apex' ? 135 : 120;
      if (this.y < targetHoverY) {
        this.y += Math.max(0.85, this.speedY * 2.2) * dt;
      } else {
        this.bossAttackTick = (this.bossAttackTick || 0) + (this.phase === 2 ? 0.036 : 0.024) * dt;
        // Çift frekanslı dikey undülasyon ve 2. fazda agresif taktiksel dalışlar (swoop)
        const verticalWave = Math.sin(this.bossAttackTick) * 20 + Math.cos(this.bossAttackTick * 1.7) * 10;
        const phaseSwoop = this.phase === 2 ? Math.max(0, Math.sin(this.bossAttackTick * 0.75)) * 34 : 0;
        this.y = targetHoverY + verticalWave + phaseSwoop;
      }
      const speedMod = 1.0 + 0.22 * Math.sin((this.bossAttackTick || 0) * 1.4);
      this.x += this.speedX * this.dirX * speedMod * dt;
      if (this.x > screenWidth - this.radius - 12) {
        this.dirX = -1;
      } else if (this.x < this.radius + 12) {
        this.dirX = 1;
      }

      // === FAZ 2 YÜKSEK YOĞUNLUKLU PATTERNLER (MID-SCREEN CHARGE & ROTATING DUAL LASERS) ===
      if (this.leftPodDestroyed || this.rightPodDestroyed) {
        this.coreExposed = true;
      }
      if (this.phase === 2) {
        // 1. Ekran Ortası Şarj Hücumu (Mid-Screen Charging Rush)
        this.chargeRushTimer = (this.chargeRushTimer || 0) + dt;
        if (!this.chargeRushActive && this.chargeRushTimer >= 260) {
          this.chargeRushActive = true;
          this.chargeRushPhase = 'windup';
          this.chargeRushStep = 0;
          this.chargeRushTargetX = playerX !== undefined ? playerX : this.x;
          this.chargeRushTargetY = Math.min((screenHeight || 700) * 0.52, 280);
          this.justStartedChargeRush = true;
        }

        if (this.chargeRushActive) {
          this.chargeRushStep += dt;
          if (this.chargeRushPhase === 'windup') {
            this.hitTremor = 3.5;
            if (this.chargeRushStep >= 30) {
              this.chargeRushPhase = 'rush';
              this.chargeRushStep = 0;
            }
          } else if (this.chargeRushPhase === 'rush') {
            this.y += (this.chargeRushTargetY - this.y) * 0.16 * dt;
            this.x += (this.chargeRushTargetX - this.x) * 0.12 * dt;
            if (Math.abs(this.y - this.chargeRushTargetY) < 10 || this.chargeRushStep >= 40) {
              this.chargeRushPhase = 'burst';
              this.chargeRushStep = 0;
              for (let b = 0; b < 8; b++) {
                const bAng = b * (Math.PI * 2 / 8);
                enemyProjectiles.push(new EnemyProjectile(this.x, this.y, bAng, 3.4, this.type));
              }
            }
          } else if (this.chargeRushPhase === 'burst') {
            if (this.chargeRushStep >= 18) {
              this.chargeRushPhase = 'return';
            }
          } else if (this.chargeRushPhase === 'return') {
            this.y += (targetHoverY - this.y) * 0.08 * dt;
            if (Math.abs(this.y - targetHoverY) < 15 || this.chargeRushStep >= 55) {
              this.chargeRushActive = false;
              this.chargeRushTimer = 0;
            }
          }
        }

        // 2. Dönen Çift Lazer Süpürmesi (Rotating Dual Laser Sweeps)
        this.dualLaserAngle = (this.dualLaserAngle || 0) + 0.032 * dt;
        this.dualLaserTimer = (this.dualLaserTimer || 0) + dt;
        if (this.dualLaserTimer >= 180) {
          this.dualLaserActive = true;
          if (this.dualLaserTimer >= 250) {
            this.dualLaserActive = false;
            this.dualLaserTimer = 0;
          }
        }
      }

      if (this.type === 'boss_nebula') {
        this.shieldPlateAngle += 0.04 * dt;
      }

      // === BOSS 1.2 SN LAZER TELEGRAFI & AKTİF ÖLÜM IŞINI DÖNGÜSÜ ===
      if (this.laserActiveTimer > 0) {
        this.laserActiveTimer = Math.max(0, this.laserActiveTimer - dt);
        if (this.laserLockOffset !== undefined) {
          this.laserTargetX = this.x + this.laserLockOffset;
        }
      } else if (this.laserChargeTimer > 0) {
        this.laserChargeTimer = Math.max(0, this.laserChargeTimer - dt);
        // İlk 0.7 saniye oyuncuyu yavaşça takip eder, son 0.5 saniye kilitlenir (adil kaçış penceresi)
        if (this.laserChargeTimer > 30 && playerX !== undefined) {
          this.laserTargetX += (playerX - this.laserTargetX) * 0.12 * dt;
        }
        if (this.laserChargeTimer <= 0) {
          this.laserActiveTimer = 45; // 0.75s aktif lazer ateşlemesi
          this.laserLockOffset = (this.laserTargetX !== undefined) ? (this.laserTargetX - this.x) : 0;
          this.justFiredBossLaser = true;
        }
      } else {
        this.laserCooldown = (this.laserCooldown === undefined ? 180 : this.laserCooldown) - dt;
        if (this.laserCooldown <= 0 && this.y >= targetHoverY - 15) {
          this.laserChargeTimer = 72; // Tam 1.2 saniye (72 kare @ 60fps) kırmızı telegraf uyarısı!
          this.laserMaxCharge = 72;
          this.laserTargetX = playerX !== undefined ? playerX : this.x;
          this.laserCooldown = this.phase === 2 ? 185 : 240;
          this.justStartedLaserCharge = true;
        }
      }

      // Boss Özel Ateş Mekanikleri (Spiral Mermi Cehennemi + Radyal Yaylım)
      this.shootTimer -= dt;
      if (this.shootTimer <= 0) {
        const baseAngle = Math.atan2(playerY - this.y, playerX - this.x);
        this.spiralAngle = (this.spiralAngle || 0) + (this.phase === 2 ? 0.36 : 0.24);

        if (this.type === 'boss_vanguard') {
          if (this.phase === 2) {
            this.shootTimer = 35; // was 54
            for (let s = 0; s < 4; s++) {
              const sAng = this.spiralAngle + (s * Math.PI / 2);
              enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 18, sAng, 4.4, this.type));
            }
            for (let offset of [-0.28, 0, 0.28]) {
              if (offset < 0 && this.leftPodDestroyed) continue;
              if (offset > 0 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(new EnemyProjectile(this.x + offset * 28, this.y + 18, baseAngle + offset, 4.8, this.type));
            }
          } else {
            this.shootTimer = 42; // was 66
            for (let offset of [-0.22, 0, 0.22]) {
              enemyProjectiles.push(new EnemyProjectile(this.x + offset * 18, this.y + 18, baseAngle + offset + Math.sin(this.spiralAngle) * 0.08, 4.2, this.type));
            }
          }
        } else if (this.type === 'boss_dreadnought' || this.type === 'boss') {
          if (this.phase === 2) {
            this.shootTimer = 35; // was 54
            this.spiralAngle += 0.38;
            for (let s = 0; s < 5; s++) {
              const ang = this.spiralAngle + (s * Math.PI * 2 / 5);
              if (Math.cos(ang) < -0.2 && this.leftPodDestroyed) continue;
              if (Math.cos(ang) > 0.2 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 15, ang, 4.6, this.type));
            }
            enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 22, baseAngle, 4.8, this.type));
          } else {
            this.shootTimer = 42; // was 65
            for (let offset of [-0.24, 0, 0.24]) {
              if (offset < 0 && this.leftPodDestroyed) continue;
              if (offset > 0 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 20, baseAngle + offset, 4.4, this.type));
            }
          }
        } else if (this.type === 'boss_nebula') {
          if (this.phase === 2) {
            this.shootTimer = 34; // was 52
            this.spiralAngle += 0.45;
            for (let s = 0; s < 6; s++) {
              const ang = this.spiralAngle + (s * Math.PI / 3);
              if (Math.cos(ang) < -0.2 && this.leftPodDestroyed) continue;
              if (Math.cos(ang) > 0.2 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 15, ang, 4.6, this.type));
            }
            if (!this.leftPodDestroyed) {
              enemyProjectiles.push(new EnemyProjectile(this.x - 15, this.y + 20, baseAngle - 0.08, 5.0, this.type));
            }
            if (!this.rightPodDestroyed) {
              enemyProjectiles.push(new EnemyProjectile(this.x + 15, this.y + 20, baseAngle + 0.08, 5.0, this.type));
            }
          } else {
            this.shootTimer = 42; // was 66
            for (let offset of [-0.3, -0.1, 0.1, 0.3]) {
              if (offset < 0 && this.leftPodDestroyed) continue;
              if (offset > 0 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 20, baseAngle + offset, 4.4, this.type));
            }
          }
        } else if (this.type === 'boss_titan') {
          if (this.phase === 2) {
            this.shootTimer = 32; // was 50
            for (let s = 0; s < 8; s++) {
              const ang = (s * Math.PI / 4) + (Math.random() * 0.1);
              if (Math.cos(ang) < -0.2 && this.leftPodDestroyed) continue;
              if (Math.cos(ang) > 0.2 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 15, ang, 4.5, this.type));
            }
          } else {
            this.shootTimer = 42; // was 64
            for (let offset of [-0.35, 0, 0.35]) {
              if (offset < 0 && this.leftPodDestroyed) continue;
              if (offset > 0 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 20, baseAngle + offset, 4.4, this.type));
            }
          }
        } else if (this.type === 'boss_chrono') {
          if (this.phase === 2) {
            this.shootTimer = 30; // was 48
            this.spiralAngle += 0.52;
            for (let s = 0; s < 8; s++) {
              const ang = this.spiralAngle + (s * Math.PI / 4);
              if (Math.cos(ang) < -0.2 && this.leftPodDestroyed) continue;
              if (Math.cos(ang) > 0.2 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 15, ang, 4.8, this.type));
            }
          } else {
            this.shootTimer = 40; // was 62
            for (let offset of [-0.36, -0.18, 0, 0.18, 0.36]) {
              if (offset < 0 && this.leftPodDestroyed) continue;
              if (offset > 0 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 20, baseAngle + offset, 4.5, this.type));
            }
          }
        } else if (this.type === 'boss_apex') {
          if (this.phase === 2) {
            this.shootTimer = 28; // was 46
            this.spiralAngle += 0.42;
            for (let s = 0; s < 9; s++) {
              const ang = this.spiralAngle + (s * Math.PI * 2 / 9);
              if (Math.cos(ang) < -0.2 && this.leftPodDestroyed) continue;
              if (Math.cos(ang) > 0.2 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 15, ang, 5.0, this.type));
            }
          } else {
            this.shootTimer = 38; // was 60
            for (let offset of [-0.28, -0.1, 0.1, 0.28]) {
              if (offset < 0 && this.leftPodDestroyed) continue;
              if (offset > 0 && this.rightPodDestroyed) continue;
              enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 20, baseAngle + offset, 4.6, this.type));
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
        this.speedY = -Math.abs(this.speedY);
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
              enemyProjectiles.push(new EnemyProjectile(this.x + offset * 18, this.y + 18, this.targetAngle + offset, spd, this.type));
            }
          }
        }
      }
    } else if (this.type === 'shield_vanguard') {
      this.y += this.speedY * dt;
      this.x += this.speedX * dt;
      if (this.isFleetMember) {
        if (this.y > screenHeight * 0.48 && this.speedY > 0) {
          this.speedY = -Math.abs(this.speedY);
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
            enemyProjectiles.push(new EnemyProjectile(this.x - 10, this.y + 14, this.targetAngle - 0.08, spd, this.type));
            enemyProjectiles.push(new EnemyProjectile(this.x + 10, this.y + 14, this.targetAngle + 0.08, spd, this.type));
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
      // Güdümlü Muhafız / Kamikaze Avcısı: Oyuncunun yönüne doğru süzülür, doğrudan dalar
      const targetAngle = Math.atan2(playerY - this.y, playerX - this.x);
      let diff = targetAngle - this.angle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.angle += diff * Math.min(1, 0.055 * dt);

      this.x += Math.cos(this.angle) * this.speed * dt;
      this.y += Math.sin(this.angle) * this.speed * dt;

      // Ekran alt sınırı kaldırıldı: oyuncunun üzerine tam dalış yapar
      if (this.y > screenHeight + 40 || this.x < -60 || this.x > screenWidth + 60 || this.lifeTimer > 450) {
        this.toRemove = true;
      }
    } else if (this.type === 'elite_scout') {
      // Altın Elit Avcı: Sinüsoidal süzülme ve telgraflı ikili mermi
      this.time += dt;
      this.x += Math.sin(this.time * this.sineFreq) * this.sineAmp * dt;
      this.y += this.speedY * dt;

      const maxEliteY = this.isFleetMember ? screenHeight * 0.42 : screenHeight - 80;
      if (this.y > maxEliteY && this.speedY > 0) {
        this.speedY = -Math.abs(this.speedY);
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
            enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 14, this.targetAngle - 0.12, spd, this.type));
            enemyProjectiles.push(new EnemyProjectile(this.x, this.y + 14, this.targetAngle + 0.12, spd, this.type));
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

    if (this.affix === 'teleporter') {
      this.teleportTimer = (this.teleportTimer || 0) + dt;
      if (this.teleportTimer >= 180) {
        this.teleportTimer = 0;
        this.x = 30 + Math.random() * (screenWidth - 60);
      }
    }

    // Düşmanların ve meteorların sağa sola kaçmasını engelle! (Arena Sınırları - Dalış yapan avcılar hariç)
    const isDiver = this.type === 'dive_bomber' || this.type === 'kamikaze';
    if (!isDiver) {
      const minX = this.radius + 8;
      const maxX = screenWidth - this.radius - 8;
      if (this.x < minX) {
        this.x = minX;
        if (this.speedX) this.speedX = Math.abs(this.speedX);
      } else if (this.x > maxX) {
        this.x = maxX;
        if (this.speedX) this.speedX = -Math.abs(this.speedX);
      }
    }
 
    if (this.isSideFlanker) {
      if (this.x >= 0 && this.x <= screenWidth) {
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
    ctx.save();
    ctx.translate(this.x, this.y);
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

    // Mini-Elit Şampiyon Aurası
    if (this.isChampion) {
      ctx.save();
      const auraColor = this.affix === 'swift' ? '#ffbe0b' : (this.affix === 'shielded' ? '#00f0ff' : '#bf5af2');
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.35, 0, Math.PI * 2);
      ctx.stroke();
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
      const angle = this.charging ? Math.atan2(this.chargeVy, this.chargeVx) + Math.PI / 2 : Math.PI;
      ctx.rotate(angle);

      const blink = Math.sin(Date.now() * 0.025) > 0;
      ctx.fillStyle = this.hitFlash > 0 ? '#ffffff' : (this.charging ? (blink ? '#ff0055' : '#ffbe0b') : '#ff0055');
      if (this.charging) {
        drawCachedNeonGlow(ctx, 0, 0, this.radius * 0.9, '#ff0055', 0.6);
      }

      ctx.beginPath();
      ctx.moveTo(0, -this.radius * 1.3);
      ctx.lineTo(this.radius, this.radius);
      ctx.lineTo(0, this.radius * 0.4);
      ctx.lineTo(-this.radius, this.radius);
      ctx.closePath();
      ctx.fill();

      if (this.charging) {
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.moveTo(-5, this.radius * 0.5);
        ctx.lineTo(0, this.radius * 1.6 + Math.random() * 6);
        ctx.lineTo(5, this.radius * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (this.isSwarmer || this.type === 'cosmic_swarmer') {
      const flutter = Math.sin((this.time || 0) * 0.45) * 0.4;
      const r = this.radius || 9;
      ctx.fillStyle = this.hitFlash > 0 ? '#ffffff' : 'rgba(255, 0, 119, 0.75)';
      if (typeof ctx.ellipse === 'function') {
        ctx.beginPath();
        ctx.ellipse(-r * 0.7, 0, r * 0.65, Math.max(1, r * 0.35 + flutter * 2), -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(r * 0.7, 0, r * 0.65, Math.max(1, r * 0.35 - flutter * 2), 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(-r * 0.7, 0, Math.max(1, r * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(r * 0.7, 0, Math.max(1, r * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = this.hitFlash > 0 ? '#ffffff' : '#ff1744';
      ctx.beginPath();
      ctx.moveTo(0, r * 1.1);
      ctx.lineTo(r * 0.65, -r * 0.3);
      ctx.lineTo(0, -r * 1.0);
      ctx.lineTo(-r * 0.65, -r * 0.3);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.arc(0, r * 0.2, 2.2, 0, Math.PI * 2);
      ctx.fill();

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
      // Zırhlı Kozmik Kargo Taşıyıcı
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2.4;

      ctx.beginPath();
      ctx.moveTo(0, this.radius);
      ctx.lineTo(-this.radius * 0.9, this.radius * 0.4);
      ctx.lineTo(-this.radius * 0.9, -this.radius * 0.5);
      ctx.lineTo(0, -this.radius);
      ctx.lineTo(this.radius * 0.9, -this.radius * 0.5);
      ctx.lineTo(this.radius * 0.9, this.radius * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const cargoPulse = 0.5 + Math.sin((this.y || 0) * 0.1) * 0.5;
      ctx.fillStyle = `rgba(255, 215, 0, ${0.4 + cargoPulse * 0.6})`;
      ctx.fillRect(-this.radius * 0.45, -this.radius * 0.35, this.radius * 0.9, this.radius * 0.7);

      // 8-bit Retro Pixel Kargo Sandığı
      ctx.fillStyle = '#ffbe0b';
      ctx.fillRect(-5, -4, 10, 8);
      ctx.fillStyle = '#030816';
      ctx.fillRect(-3, -2, 6, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -2, 2, 4);
      ctx.fillRect(-3, -1, 6, 2);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(-1, -1, 2, 2);
    } else if (this.type === 'scout') {
      // 8-bit Retro Piksel Avcı Gemi
      this.drawPixelShip(ctx, 'scout');
    } else if (this.type === 'cruiser') {
      // 8-bit Retro Piksel Zırhlı Kruvazör
      this.drawPixelShip(ctx, 'cruiser');
    } else if (this.type === 'shield_vanguard') {
      this.drawPixelShip(ctx, 'cruiser');
      // Ön Koruyucu Mavi Neon Kuvvet Kalkanı (Frontal Energy Forcefield)
      const shieldPulse = 0.65 + Math.sin(Date.now() * 0.008) * 0.35;
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${shieldPulse})`;
      ctx.lineWidth = 3.5;
      drawCachedNeonGlow(ctx, 0, 4, this.radius * 1.25, '#00f0ff', 0.55);
      ctx.beginPath();
      ctx.arc(0, 4, this.radius * 1.35, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.restore();
    } else if (this.type === 'tether_drone') {
      this.drawPixelShip(ctx, 'interceptor');
      // Çift Rezonatörlü Elektrik Halesi
      const sparkPulse = 0.6 + Math.sin(Date.now() * 0.015) * 0.4;
      ctx.save();
      ctx.strokeStyle = `rgba(0, 240, 255, ${sparkPulse})`;
      ctx.lineWidth = 2.2;
      drawCachedNeonGlow(ctx, 0, 0, this.radius * 1.1, '#00f0ff', 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(-this.radius * 0.85, -2, 4, 4);
      ctx.fillRect(this.radius * 0.85 - 4, -2, 4, 4);
      ctx.restore();
    } else if (this.isBoss) {
      this.drawPixelArtBoss(ctx);
    } else if (this.type === 'dive_bomber') {
      // 8-bit Retro Piksel Kamikaze Avcı
      const angle = this.isDiving && this.diveTimer <= 0 ? this.diveTargetAngle - Math.PI / 2 : 0;
      ctx.rotate(angle);
      this.drawPixelShip(ctx, 'dive_bomber');
    } else if (this.type === 'escort_fighter') {
      // 8-bit Retro Piksel Boss Muhafızı
      ctx.rotate(this.angle - Math.PI / 2);
      this.drawPixelShip(ctx, 'escort_fighter');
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
    const isShip = this.type === 'scout' || this.type === 'cruiser' || this.type === 'elite_scout' || this.type === 'shield_vanguard' || this.type === 'dive_bomber' || this.type === 'escort_fighter' || this.isFleetMember || this.isChampion;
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
    const sprite = PIXEL_SHIPS[spriteKey];
    if (!sprite) return;
    const p = sprite.p;
    const rows = sprite.rows;
    const h = rows.length;
    const offsetY = -(h * p) / 2;

    ctx.save();

    for (let y = 0; y < h; y++) {
      const row = rows[y];
      const py = offsetY + y * p;
      for (let x = 0; x < row.length; x++) {
        const val = row[x];
        if (val === 0) continue;
        let col = sprite.palette[val];
        if (this.hitFlash > 0) {
          col = '#ffffff';
        } else {
          if (val === 2) col = this.color || col;
          if (val === 6 && Math.random() < 0.3) col = '#ffffff';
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

    // Organik Biyo-Plazma Yüzgeç / Egzoz Dalgalanması (Bio-Fin Flutter - Canlı Hissi)
    const finFlutter = Math.sin((this.aliveTime || 0) * 0.22) * 2.5;
    const finLen = 8 + Math.sin((this.aliveTime || 0) * 0.15) * 3;
    ctx.fillStyle = this.color || '#00f0ff';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(-3, offsetY + h * p);
    ctx.lineTo(finFlutter, offsetY + h * p + finLen);
    ctx.lineTo(3, offsetY + h * p);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1.0;

    ctx.restore();
  }

  drawPixelArtBoss(ctx) {
    const info = Enemy.getBossInfo(this.type);
    const isEnraged = this.phase === 2;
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

    // 3. Öfke Modu (Phase 2) Elektrik Kıvılcımları
    if (isEnraged) {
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

    // 4.6. Dönen Çift Lazer Süpürmesi (Rotating Dual Laser Sweeps)
    if (this.dualLaserActive) {
      const sw1 = -0.42 + Math.sin(this.dualLaserAngle || 0) * 0.35;
      const sw2 = 0.42 - Math.sin(this.dualLaserAngle || 0) * 0.35;
      for (const ang of [sw1, sw2]) {
        ctx.save();
        ctx.strokeStyle = '#ff0055';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.lineTo(Math.sin(ang) * 850, Math.cos(ang) * 850);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.lineTo(Math.sin(ang) * 850, Math.cos(ang) * 850);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4.7. Şarj Hücumu Uyarısı (Mid-Screen Charging Telegraph)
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

    // 5. Boss Saldırı Nişanlama Telegrafı (1.2s Kırmızı Lazer Telegraf Hattı & Aktif Ölüm Işını)
    if (this.laserChargeTimer > 0) {
      const maxC = this.laserMaxCharge || 72;
      const prog = 1 - (this.laserChargeTimer / maxC); // 0 -> 1
      const pulse = 0.55 + Math.sin(Date.now() * 0.035) * 0.45;
      const coneHalfWidth = Math.max(4, (1 - prog) * 38);
      const targetOffX = (this.laserTargetX !== undefined) ? (this.laserTargetX - this.x) : 0;
      ctx.save();
      // Daralan kırmızı tehdit konisi
      ctx.fillStyle = `rgba(255, 0, 85, ${0.08 + prog * 0.18})`;
      ctx.beginPath();
      ctx.moveTo(0, this.radius * 0.65);
      ctx.lineTo(targetOffX - coneHalfWidth, 820);
      ctx.lineTo(targetOffX + coneHalfWidth, 820);
      ctx.closePath();
      ctx.fill();

      // Kesikli parlak kırmızı/altın kilitlenme kılavuz çizgisi
      ctx.strokeStyle = prog > 0.72 ? '#ffbe0b' : `rgba(255, 0, 85, ${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 1.8 + prog * 2.2;
      if (ctx.setLineDash) ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(0, this.radius * 0.65);
      ctx.lineTo(targetOffX, 820);
      ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);

      // Namlu ucunda büyüyen enerji çekirdeği
      ctx.fillStyle = '#ff0055';
      ctx.beginPath();
      ctx.arc(0, this.radius * 0.65, 5 + prog * 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, this.radius * 0.65, 2.5 + prog * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (this.laserActiveTimer > 0) {
      // Aktif Boss Ölüm Lazeri (0.75s Boyunca Ekranı Boydan Boya Kesen Kızıl/Beyaz Sütun)
      const targetOffX = (this.laserTargetX !== undefined) ? (this.laserTargetX - this.x) : 0;
      const beamW = 28 + Math.sin(Date.now() * 0.06) * 5;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 0, 85, 0.38)';
      ctx.fillRect(targetOffX - beamW, this.radius * 0.6, beamW * 2, 840);
      ctx.fillStyle = '#ff0055';
      ctx.fillRect(targetOffX - beamW * 0.55, this.radius * 0.6, beamW * 1.1, 840);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(targetOffX - beamW * 0.25, this.radius * 0.6, beamW * 0.5, 840);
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

    // Hit-Flash: Güçlü, tok beyaz parıltı ve neon parlama katmanı
    if (this.hitFlash > 0) {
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
  constructor(x, y, angle, speed, sourceType = null) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.radius = 4;
    this.toRemove = false;
    this.sourceType = sourceType || 'projectile';
  }

  update(screenWidth, screenHeight, dt = 1.0) {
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

    // Yüksek Görünürlüklü Neon Magenta Mermisi (14x7 px, sarı XP kristallerinden net ayrışır)
    ctx.fillStyle = '#ff0055';
    ctx.fillRect(-7, -3.5, 14, 7);

    ctx.fillStyle = '#ffffff';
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

    if (dist < magnetDistance || isNearFloor) {
      const effectiveRange = isNearFloor ? Math.max(magnetDistance, 320) : magnetDistance;
      const pull = Math.min(10, Math.max(2.5, (effectiveRange - dist) * 0.08 + 2.4));
      this.vx = (this.vx || 0) * 0.82 + (dx / (dist || 1)) * pull * 0.55;
      this.vy = (this.vy || 0) * 0.82 + (dy / (dist || 1)) * pull * 0.55;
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

    // Yüksek Değerli Kristaller İçin Parlayan Neon Parıltı Halesi
    if (this.value >= 8) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 2 + Math.sin(this.pulse * 1.5) * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = this.value >= 15 ? 'rgba(191, 90, 242, 0.24)' : 'rgba(255, 190, 11, 0.22)';
      ctx.fill();
    }

    // 8-bit Retro Piksel Kristal Deseni
    const gemRows = [
      [0, 1, 0],
      [1, 2, 1],
      [1, 3, 2],
      [1, 2, 1],
      [0, 1, 0]
    ];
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

// 120 Kapasiteli Gem Havuzunu Başlat
gemPool.init(Gem);
swarmerPool.init(Enemy);
Enemy.spawnSwarmer = function(x, y, waveMult, speedMult) {
  return swarmerPool.acquire(x, y, waveMult, speedMult);
};
Enemy.releaseSwarmer = function(e) {
  swarmerPool.release(e);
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

    const scale = 1 + Math.sin(this.pulse) * 0.08;
    ctx.scale(scale, scale);

    // Dış Neon Altıgen Halka
    ctx.strokeStyle = this.color;
    ctx.fillStyle = 'rgba(10, 15, 30, 0.88)';
    ctx.lineWidth = 2.2;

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

    // 8-bit Retro-Pixel Güçlendirme Sembolleri (Sıfır Emoji!)
    if (this.type === 'overcharge') {
      // 8-bit Pixel Şimşek
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -7, 4, 3);
      ctx.fillRect(-3, -4, 5, 4);
      ctx.fillRect(-1, 0, 4, 3);
      ctx.fillRect(0, 3, 2, 4);
    } else if (this.type === 'shield') {
      // 8-bit Pixel Kalkan
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-5, -6, 10, 2);
      ctx.fillRect(-6, -4, 12, 5);
      ctx.fillRect(-4, 1, 8, 3);
      ctx.fillRect(-2, 4, 4, 2);
      ctx.fillStyle = this.color;
      ctx.fillRect(-3, -3, 6, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -1, 2, 2);
    } else if (this.type === 'magnet') {
      // 8-bit Pixel Mıknatıs
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-5, -6, 3, 8);
      ctx.fillRect(2, -6, 3, 8);
      ctx.fillRect(-3, 0, 6, 2);
      ctx.fillStyle = '#ff0055';
      ctx.fillRect(-5, -6, 3, 3);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(2, -6, 3, 3);
    } else if (this.type === 'nuke') {
      // 8-bit Pixel EMP Sismik Nükleer Çekirdek
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -6, 4, 2);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.fillRect(-2, 4, 4, 2);
      ctx.fillStyle = '#030816';
      ctx.fillRect(-1, -2, 2, 4);
      ctx.fillRect(-3, -1, 6, 2);
      ctx.fillStyle = '#ffbe0b';
      ctx.fillRect(-1, -1, 2, 2);
    }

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
