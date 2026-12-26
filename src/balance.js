// === NEON SPACE SURVIVOR - MERKEZİ DENGE, STİL DNA'SI VE EKONOMİ ANAYASASI (BalanceConfig) ===
// KURAL 1 (Stil DNA'sı & 60-30-10 Renk Paleti), KURAL 2 (AI Görsel Prompt Şablonları),
// KURAL 3 (Süre Çapalı Matematiksel Ekonomi & Gemi Al-Ver Dengesi), KURAL 4 (Veri Odaklı Mimari)

import balanceConfig from './balance_config.json' with { type: 'json' };

export const BALANCE_CONFIG = balanceConfig;
export const HARD_CAPS = balanceConfig.hardCaps;
export const COMBAT_CONFIG = balanceConfig.combat;
export const WAVE_DIRECTOR_CONFIG = balanceConfig.waveDirector;
export const RNG_CONFIG = balanceConfig.rngAndSlots;
export const JUICE_CONFIG = balanceConfig.juiceAndUx;

export const THEME_PALETTE = {
  // %60 Ana Uzay / Göz Yormayan Koyu Lacivert Zemin (Çiğ siyah #000000 yasak)
  bgDeepSpace: '#070B19',
  bgVoidNavy: '#070B19',
  // %30 Kart ve Panel Gövdesi + Çerçeve Konturu
  cardSurface: '#111827',
  cardBorder: '#1E293B',
  // %10 Birincil CTA / Ödül / Tehdit Vurguları
  primaryCyan: '#00F0FF',
  primaryElectricCyan: '#00F0FF',
  rewardGold: '#FFBE0B',
  secondarySolarGold: '#FFBE0B',
  threatCrimson: '#FF0055',
  // Metin & Parlak Kenar Işığı (Çiğ beyaz #FFFFFF yerine sıcak krem beyazı)
  textCream: '#F8FAFC',
  textWarmCream: '#F8FAFC'
};

// KURAL 2: Sabit Yapay Zeka Görsel Üretim (Image Prompting) Şablonu
export const ART_BIBLE_PROMPT_TEMPLATE = {
  styleDnaLock: 'casual mobile game icon style, Supercell and Habby arcade art style, stylized 3D resin toy texture with retro neon pixel-art accents, soft glossy gradients, thick dark navy clean outline (#070B19), vibrant saturated colors',
  cameraAndLight: 'Centered, single isolated object, slight 15-degree front-top tilt, warm top-left key light, bright cyan/gold bottom-right rim light, readable at small mobile icon size',
  backgroundIsolation: 'Solid flat pure white background (#FFFFFF), no ground shadow spilling outside',
  negativeRules: 'No text, no letters, no realistic photo textures, no thin messy lines, no cluttered background, no sharp/scary edges, no complex micro-details',
  buildPrompt(subjectDescription) {
    return `${subjectDescription}, ${this.styleDnaLock}, ${this.cameraAndLight}, ${this.backgroundIsolation}. --no ${this.negativeRules}`;
  }
};

// KURAL 3: Süre Çapası & Standart Matematiksel Formüller
// Ortalama 1 el = 90 saniye (~120 Kristal).
export const ECONOMY_FORMULAS = {
  anchorRunSeconds: 90,
  avgCrystalsPerRun: 120,
  costExponent: 1.25,
  // Maliyet = TemelFiyat * (1.25)^(Seviye - 1)
  calcExponentialCost(baseCost, level, mult = 1.25) {
    return Math.round(baseCost * Math.pow(mult, Math.max(0, level - 1)));
  },
  // Doğrusal Güç Artışı: Güç = TemelGüç + (Seviye * SabitArtış)
  calcLinearPower(basePower, level, stepPerLevel) {
    return basePower + (level * stepPerLevel);
  },
  calcInterest(crystals, rate = 0.05, maxCap = 300) {
    if (!crystals || crystals <= 0) return 0;
    return Math.min(maxCap, Math.floor(crystals * rate));
  },
  generateCostLadder(baseCost, maxLevel = 10, mult = 1.25) {
    const ladder = [];
    for (let lvl = 1; lvl <= maxLevel; lvl++) {
      ladder.push(this.calcExponentialCost(baseCost, lvl, mult));
    }
    return ladder;
  }
};

// === ROGUELITE MATEMATİKSEL İLERLEME VE DENGE MERKEZİ ===
export const XP_CURVE = {
  base: balanceConfig.xpCurve.tier1Base,
  linear: balanceConfig.xpCurve.tier1Step,
  gemVariance: [0.7, 1.3],
  // Parcali lineer XP egrisi (balance_config.json): Lv.1-14 hizli FTUE, Lv.15 (+180) ve Lv.30 (+420) barajlari
  calcLevelXp(level) {
    const cfg = balanceConfig.xpCurve || {};
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    const t1Max = cfg.tier1MaxLevel || 14;
    const t1Base = cfg.tier1Base || 15;
    const t1Step = cfg.tier1Step || 10;
    const t2Max = cfg.tier2MaxLevel || 29;
    const t2Base = cfg.tier2Base || 155;
    const t2Step = cfg.tier2Step || 18;
    const t2SpikeLv = cfg.tier2SpikeLevel || 15;
    const t2SpikeBonus = cfg.tier2SpikeBonus || 180;
    const t3Base = cfg.tier3Base || 425;
    const t3Step = cfg.tier3Step || 28;
    const t3SpikeLv = cfg.tier3SpikeLevel || 30;
    const t3SpikeBonus = cfg.tier3SpikeBonus || 420;

    if (lv <= t1Max) {
      return Math.round(t1Base + (lv - 1) * t1Step);
    }
    if (lv <= t2Max) {
      return Math.round(t2Base + (lv - t2SpikeLv) * t2Step + (lv === t2SpikeLv ? t2SpikeBonus : 0));
    }
    return Math.round(t3Base + (lv - t3SpikeLv) * t3Step + (lv === t3SpikeLv ? t3SpikeBonus : 0));
  }
};

export const DIFFICULTY_CURVE = {
  lin: 0.70,
  quad: 0.08,
  stageGrowth: 1.075, // Yumusatilmis bolum tirmanisi (Stage 10-38 adil olceklenir)
  calcDifficulty(gameMinutes, stage = 1, isStorm = false) {
    const m = Math.max(0, gameMinutes);
    const timeScale = 1 + this.lin * m + this.quad * m * m;
    // Her 60 saniyede bir yumusak "Zorluk Duvari" carpani (5. dk ~10-11x suru olceklenmesi)
    const wallTier = Math.floor((m * 60) / 60);
    const wallMult = Math.pow(1.08, wallTier);
    const stageScale = isStorm ? 1.15 : Math.pow(this.stageGrowth, Math.max(0, stage - 1));
    return timeScale * wallMult * stageScale;
  }
};

export function calcEnemyDamageScale(elapsedMin = 0, loopCount = 0) {
  const m = Math.max(0, Number(elapsedMin) || 0);
  const loops = Math.max(0, Math.floor(Number(loopCount) || 0));
  const perMin = (WAVE_DIRECTOR_CONFIG && Number.isFinite(WAVE_DIRECTOR_CONFIG.enemyDmgPerMinute))
    ? WAVE_DIRECTOR_CONFIG.enemyDmgPerMinute
    : 0.22;
  const loopAdd = (WAVE_DIRECTOR_CONFIG && Number.isFinite(WAVE_DIRECTOR_CONFIG.endlessLoopDmgAdd))
    ? WAVE_DIRECTOR_CONFIG.endlessLoopDmgAdd
    : 0.25;
  const maxScale = (HARD_CAPS && Number.isFinite(HARD_CAPS.enemyDamageScaleMax))
    ? HARD_CAPS.enemyDamageScaleMax
    : 8.0;
  const raw = (1 + perMin * m) * (1 + loopAdd * loops);
  return Math.min(maxScale, Math.max(1.0, raw));
}

// Sert Hasar (Might) Tavan Kelepcesi (11.0x normal / 15.0x Limit Break)
export function clampDamageMultiplier(val, isLimitBreak = false) {
  const n = Number(val);
  const safe = Number.isFinite(n) ? n : 1.0;
  const cap = isLimitBreak
    ? ((HARD_CAPS && Number.isFinite(HARD_CAPS.mightLimitBreakMax)) ? HARD_CAPS.mightLimitBreakMax : 15.0)
    : ((HARD_CAPS && Number.isFinite(HARD_CAPS.mightMax)) ? HARD_CAPS.mightMax : 11.0);
  return Math.max(0.1, Math.min(cap, safe));
}

// Sert Alan (Area) Tavan Kelepcesi (3.5x)
export function clampAreaMultiplier(val) {
  const n = Number(val);
  const safe = Number.isFinite(n) ? n : 1.0;
  const cap = (HARD_CAPS && Number.isFinite(HARD_CAPS.areaMax)) ? HARD_CAPS.areaMax : 3.5;
  return Math.max(0.5, Math.min(cap, safe));
}

// Luck Olcekli Kart Nadirligi (74/20/5/1 + mythic destegi) + 4-Seviye Rare+ Pity Timer
export function rollCardRarity(luck = 1.0, rarePityCounter = 0, rng = Math.random) {
  const luckMin = (HARD_CAPS && Number.isFinite(HARD_CAPS.luckMin)) ? HARD_CAPS.luckMin : 0.5;
  const luckMax = (HARD_CAPS && Number.isFinite(HARD_CAPS.luckMax)) ? HARD_CAPS.luckMax : 3.0;
  const clampedLuck = Math.max(luckMin, Math.min(luckMax, Number(luck) || 1.0));
  const luckScale = (RNG_CONFIG && Number.isFinite(RNG_CONFIG.luckRarityScale)) ? RNG_CONFIG.luckRarityScale : 0.45;
  const pityThreshold = (RNG_CONFIG && Number.isFinite(RNG_CONFIG.rarePityLevels)) ? RNG_CONFIG.rarePityLevels : 4;
  const weights = (RNG_CONFIG && RNG_CONFIG.rarityBaseWeights) || { common: 74, rare: 20, epic: 5, mythic: 1 };
  const totalW = Math.max(1, (weights.common || 0) + (weights.rare || 0) + (weights.epic || 0) + (weights.mythic || 0));
  const baseMythic = (weights.mythic || 0) / totalW;
  const baseEpic = (weights.epic || 0) / totalW;
  const baseRare = (weights.rare || 0) / totalW;

  const luckBoost = 1 + luckScale * Math.max(0, clampedLuck - 1.0);
  const mythicChance = Math.min(0.08, baseMythic * luckBoost);
  const epicChance = Math.min(0.25, baseEpic * luckBoost);
  const rareChance = Math.min(0.55, baseRare * luckBoost);
  const roll = Math.max(0, Math.min(0.999999999, Number(rng())));

  if (roll < mythicChance) return 'mythic';
  if (roll < mythicChance + epicChance) return 'epic';
  if (roll < mythicChance + epicChance + rareChance) return 'rare';
  if ((Number(rarePityCounter) || 0) >= pityThreshold) return 'rare';
  return 'normal';
}

export function calcFourthCardChance(luck = 1.0) {
  const threshold = (RNG_CONFIG && Number.isFinite(RNG_CONFIG.fourthCardLuckThreshold)) ? RNG_CONFIG.fourthCardLuckThreshold : 1.5;
  const maxChance = (RNG_CONFIG && Number.isFinite(RNG_CONFIG.fourthCardMaxChance)) ? RNG_CONFIG.fourthCardMaxChance : 0.45;
  const clampedLuck = Math.max(0.5, Math.min(3.0, Number(luck) || 1.0));
  if (clampedLuck < threshold) return 0;
  const ratio = (clampedLuck - threshold) / Math.max(0.1, 3.0 - threshold);
  return Math.min(maxChance, 0.22 + ratio * (maxChance - 0.22));
}

export function getStormMinutePool(elapsedSeconds = 0) {
  const minutes = Math.max(0, (Number(elapsedSeconds) || 0) / 60);
  const pools = (WAVE_DIRECTOR_CONFIG && Array.isArray(WAVE_DIRECTOR_CONFIG.stormMinutePools))
    ? WAVE_DIRECTOR_CONFIG.stormMinutePools
    : [];
  let active = pools[0] || { minute: 0, minEnemies: 12, maxEnemies: 28, asteroidRatio: 0.25, pool: ['cosmic_swarmer', 'scout'], event: null };
  for (let i = 0; i < pools.length; i++) {
    if (minutes >= (pools[i].minute || 0)) active = pools[i];
  }
  return active;
}

export function calcHyperbolicFireInterval(baseInterval, effectiveSpeedMult = 1.0, zone = 'rear', isFever = false) {
  const base = Math.max(4, Number(baseInterval) || 28);
  const cdrMax = (HARD_CAPS && Number.isFinite(HARD_CAPS.cdrMax)) ? HARD_CAPS.cdrMax : 0.85;
  const minRear = (HARD_CAPS && Number.isFinite(HARD_CAPS.minFireFramesRear)) ? HARD_CAPS.minFireFramesRear : 4;
  const minFront = (HARD_CAPS && Number.isFinite(HARD_CAPS.minFireFramesFront)) ? HARD_CAPS.minFireFramesFront : 7;
  const floor = isFever ? minRear : (zone === 'front' ? minFront : minRear);
  const spd = Math.max(0.5, Number(effectiveSpeedMult) || 1.0);
  const rawCdr = Math.max(0, Math.min(cdrMax, 1 - (1 / spd)));
  return Math.max(floor, Math.round(base * (1 - rawCdr)));
}

// Segment-Cember CCD (Hizli dusman mermilerinin oyuncu hitbox'indan tunellemesini onler)
export function segmentCircleIntersects(x1, y1, x2, y2, cx, cy, radius) {
  const r = Math.max(0, Number(radius) || 0);
  const rSq = r * r;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let closeX = x2;
  let closeY = y2;
  if (lenSq > 0) {
    let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    closeX = x1 + t * dx;
    closeY = y1 + t * dy;
  }
  const ox = cx - closeX;
  const oy = cy - closeY;
  return (ox * ox + oy * oy) < rSq;
}

// Brotato Lineer EHP Zirh Formulu: puan basina +%5 EHP, olumsuzluk acigi yok
export function calcArmorTaken(rawDmg, armor = 0) {
  const raw = Math.max(0, Number(rawDmg) || 0);
  if (raw <= 0) return 0;
  const divisor = (COMBAT_CONFIG && Number.isFinite(COMBAT_CONFIG.armorDivisor)) ? COMBAT_CONFIG.armorDivisor : 20;
  const armorMax = (HARD_CAPS && Number.isFinite(HARD_CAPS.armorMax)) ? HARD_CAPS.armorMax : 60;
  const minTaken = (COMBAT_CONFIG && Number.isFinite(COMBAT_CONFIG.minDamageTaken)) ? COMBAT_CONFIG.minDamageTaken : 1;
  const a = Math.min(armorMax, Number(armor) || 0);
  const mult = a >= 0 ? (divisor / (divisor + a)) : (1 + Math.abs(a) * 0.05);
  return Math.max(minTaken, Math.round(raw * mult));
}

// Vampire Survivors Tarzi Sans Olcekli 1 / 3 / 5 Odullu Sandik Dagitimi (balance_config.json)
export function rollChestItemCount(luck = 1.0, rng = Math.random) {
  const luckMin = (HARD_CAPS && Number.isFinite(HARD_CAPS.luckMin)) ? HARD_CAPS.luckMin : 0.5;
  const luckMax = (HARD_CAPS && Number.isFinite(HARD_CAPS.luckMax)) ? HARD_CAPS.luckMax : 3.0;
  const clampedLuck = Math.max(luckMin, Math.min(luckMax, Number(luck) || 1.0));
  const cfg = (RNG_CONFIG && RNG_CONFIG.chestMultiRoll) || { fiveBase: 0.02, fiveCap: 0.18, threeBase: 0.18, threeCap: 0.45 };
  const fiveChance = Math.min(cfg.fiveCap, cfg.fiveBase * clampedLuck);
  const threeChance = Math.min(cfg.threeCap, cfg.threeBase * clampedLuck);
  const r = rng();
  if (r <= fiveChance) return 5;
  if (r <= fiveChance + threeChance) return 3;
  return 1;
}

// Yanli .sort() Yerine Gercek Agirlikli Iadesiz Ornekleme (Weighted Sampling Without Replacement)
export function sampleWeightedWithoutReplacement(items, count, getWeight, rng = Math.random) {
  if (!Array.isArray(items) || items.length === 0 || count <= 0) return [];
  const pool = items.slice();
  const picks = [];
  while (picks.length < count && pool.length > 0) {
    let total = 0;
    for (let i = 0; i < pool.length; i++) {
      total += Math.max(0.01, Number(getWeight ? getWeight(pool[i]) : 1) || 0.01);
    }
    let roll = rng() * total;
    let chosen = pool.length - 1;
    for (let i = 0; i < pool.length; i++) {
      roll -= Math.max(0.01, Number(getWeight ? getWeight(pool[i]) : 1) || 0.01);
      if (roll <= 0) {
        chosen = i;
        break;
      }
    }
    picks.push(pool.splice(chosen, 1)[0]);
  }
  return picks;
}

// Yanli .sort(() => 0.5 - Math.random()) Yerine Tarafsiz Fisher-Yates Karistirma
export function fisherYatesShuffle(items, rng = Math.random) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const raw = Number(rng());
    const r = Number.isFinite(raw) ? Math.min(0.9999999999999999, Math.max(0, raw)) : 0;
    const j = Math.floor(r * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

// 4+4 Yuvalari Doldugunda Sonsuz Seviye / Sandik Olceklenmesi (In-Run Limit Break)
export const LIMIT_BREAK_CARDS = [
  {
    id: 'lb_might',
    nameKey: 'lb_might_name',
    descKey: 'lb_might_desc',
    stat: '+8% MIGHT',
    color: '#ff3d00',
    isLimitBreak: true,
    isBonus: true
  },
  {
    id: 'lb_firerate',
    nameKey: 'lb_firerate_name',
    descKey: 'lb_firerate_desc',
    stat: '+5% FIRE RATE',
    color: '#ffbe0b',
    isLimitBreak: true,
    isBonus: true
  },
  {
    id: 'lb_area',
    nameKey: 'lb_area_name',
    descKey: 'lb_area_desc',
    stat: '+10% AREA',
    color: '#00f0ff',
    isLimitBreak: true,
    isBonus: true
  },
  {
    id: 'lb_hull_repair',
    nameKey: 'lb_hull_repair_name',
    descKey: 'lb_hull_repair_desc',
    stat: '+20% HULL',
    color: '#05ffa1',
    isLimitBreak: true,
    isBonus: true
  }
];

export const ENEMY_BASE_HP = {
  asteroid_s: 5,
  asteroid_m: 14,
  asteroid_l: 32,
  scout: 18,
  escort_fighter: 28,
  kamikaze: 20,
  dive_bomber: 30,
  tether_drone: 24,
  cruiser: 130,          // was 75 -> 130
  shield_vanguard: 110,   // was 58 -> 110
  elite_scout: 140,       // was 85 -> 140
  siphon_carrier: 115,
  prism_splitter: 52,
  railgun_sniper: 64,
  gravity_pulsar: 76,
  cargo_freighter: 50,
  cosmic_swarmer: 1,
  swarmer: 1
};

export const BOSS_ROSTER_HP = {
  boss_vanguard: 360,      // Bolum 1 Boss taban cani FTUE retention icin dengelendi
  boss_dreadnought: 1050,  // Dengeli sektor boss cani (adil savas suresi)
  boss_nebula: 1650,
  boss_titan: 2500,
  boss_chrono: 3600,
  boss_apex: 5200
};

// === BOSS ADİL SALDIRI RİTMİ VE KAÇIŞ KORİDORU DENGESİ (Sky Force / Ikaruga / Archero Standardı) ===
export const BOSS_COMBAT_TUNING = {
  // Mermi hızları oyuncunun taban hızından (4.2) okunaklı şekilde yavaş tutulur
  bulletSpeedPhase1: 2.75,
  bulletSpeedPhase2: 3.15,
  rageSalvoSpeed: 3.05,
  chargeBurstSpeed: 2.75,
  // Saldırılar arası nefes alma ve yeniden konumlanma pencereleri (60fps kare)
  recoveryAfterLaserFrames: 50,
  recoveryAfterRageFrames: 45,
  recoveryAfterChargeFrames: 48,
  // Özel saldırı bekleme süreleri (üst üste binmeyi önlemek için karşılıklı dışlamalı)
  laserCooldownPhase1: 320,
  laserCooldownPhase2: 270,
  laserLockFrames: 32,          // Son 0.53s ve aktif ışın boyunca boss yatay kilitlenir
  preLaserHoldFrames: 40,       // Lazer telegrafından 0.67s önce ana silah susar (mermi-lazer çakışmasını önler)
  rageSalvoResetValue: -155,    // 85 eşiğine ulaşması toplam 240 kare (~4.0s) sürer
  chargeRushCooldown: 420,
  chargeRushWindup: 48,
  // Dar dikey arenada adil lazer isabet genişliği ve hasar aralığı
  beamBaseHalfWidth: 17,
  beamPlayerRadiusFactor: 0.45,
  beamHitCooldownFrames: 28,
  bossBulletBaseDmg: 13,
  bossLaserBaseDmg: 14
};

export const CARD_RARITY = {
  normal: 0.74,
  rare: 0.20,
  epic: 0.05,
  mythic: 0.01,
  rareMult: 1.35,
  epicLevels: 2,
  mythicLevels: 3,
  mythicMult: 1.75
};

// 6 Geminin Rol, Fiyat Kademesi ve Güç Dengesi (Chrono Apex Zirvede 9.5/10)
export const SHIP_BALANCE = {
  cyberpunk: {
    id: 'cyberpunk',
    name: 'SİBERPUNK',
    title: 'Dengeli Çevik Avcı',
    primary: '#00f0ff', secondary: '#ff0077', cockpit: '#ff007f', flame: '#00f0ff',
    cost: 0,
    stats: { dmg: 100, shield: 100, speed: 110, magnet: 100 },
    dmgMult: 1.00,
    shieldMult: 1.00,
    speedMult: 1.10,
    magnetMult: 1.00,
    comboAdrenalineDurationFrames: 180, // 3 sn (+%20 seri atış hızı)
    comboAdrenalineFireRateBoost: 0.20,
    grazeFireRateBoost: 0.20,
    grazeDurationFrames: 120,
    perkTitle: 'ADRENALİN İTKİSİ',
    perk: 'Hafif V açılı ikiz plazma koridor kontrolü! Her 10 kombo öldürmede 3 sn boyunca +%20 seri atış hızı kazanır.'
  },
  solar: {
    id: 'solar',
    name: 'GÜNEŞ FIRTINASI',
    title: 'Ağır Topçu Kruvazörü',
    primary: '#ffbe0b', secondary: '#ff5722', cockpit: '#ff9100', flame: '#ff3d00',
    cost: 350,
    stats: { dmg: 112, shield: 120, speed: 96, magnet: 100 },
    dmgMult: 1.12,
    shieldMult: 1.20,
    speedMult: 0.96,
    magnetMult: 1.00,
    solarFlareEveryNShots: 8,
    solarFlareDmgMult: 1.25,
    solarFlareBaseDmg: 2.3,
    reactiveShockRadius: 180,
    reactiveShockDamage: 25,
    perkTitle: 'REAKTİF GÜNEŞ ZIRHI',
    perk: '+%12 Hasar ve +%20 Zırhlı Kalkan! Kalkan darbe aldığında dışarıya doğru 180px altın şok dalgası saçar.'
  },
  toxic: {
    id: 'toxic',
    name: 'ZEHİR NEON',
    title: 'Hızlı Hasatçı & Biyo-Avcı',
    primary: '#05ffa1', secondary: '#7209b7', cockpit: '#b5179e', flame: '#05ffa1',
    cost: 750,
    stats: { dmg: 105, shield: 95, speed: 125, magnet: 160 },
    dmgMult: 1.05,
    shieldMult: 0.95,
    speedMult: 1.25,
    magnetMult: 1.60,
    sporeDurationFrames: 120, // 2 saniyelik asit sporu
    sporeRadius: 44,
    sporeDps: 14,
    perkTitle: 'ZEHİR ZİNCİRİ',
    perk: '+%60 Kristal Çekim Alanı, +%25 Hız! Öldürülen her düşman arkasında 2 sn asit sporu bırakır, düşmanları zincirleme eritir.'
  },
  vortex: {
    id: 'vortex',
    name: 'VORTEX NEBULA',
    title: 'Alan Kontrol & Tekillik Avcısı',
    primary: '#bf5af2', secondary: '#38bdf8', cockpit: '#f0abfc', flame: '#c084fc',
    cost: 1350,
    stats: { dmg: 115, shield: 105, speed: 108, magnet: 130 },
    dmgMult: 1.15,
    shieldMult: 1.05,
    speedMult: 1.08,
    magnetMult: 1.30,
    pulseIntervalFrames: 360, // Her 6 saniyede bir Graviton Şok Dalgası
    pulseSlowRatio: 0.40,     // %40 yavaşlatma
    pulseSlowDuration: 90,    // 1.5 sn
    perkTitle: 'GRAVİTON ŞOK DALGASI',
    perk: 'Her 6 saniyede bir gemiden yayılan mor gravitasyon halkası ekrandaki mermileri yok eder, düşmanları 1.5 sn %40 yavaşlatır ve kristalleri çeker.'
  },
  phantom: {
    id: 'phantom',
    name: 'HAYALET PLAZMA',
    title: 'Kuantum Kalkan Siperi',
    primary: '#e0f7fa', secondary: '#00e5ff', cockpit: '#80deea', flame: '#00e5ff',
    cost: 2200,
    stats: { dmg: 118, shield: 120, speed: 108, magnet: 105 },
    dmgMult: 1.18,
    shieldMult: 1.20,
    speedMult: 1.08,
    magnetMult: 1.05,
    spectralDecoyDurationFrames: 60, // 1 sn hedef saptıran Spektral Gölge
    phaseShiftDistance: 30,          // 30px faz kayması
    phaseDurationFrames: 24,
    phaseInvulnFrames: 24,
    phaseCooldownFrames: 600, // 10 sn bekleme süresi
    perkTitle: 'SPEKTRAL GÖLGE & FAZ KAYMASI',
    perk: '+%20 Kalkan! Darbe anında 30px faz kayması yapar ve arkasında 1 sn hedef saptıran Spektral Gölge bırakır.'
  },
  chrono: {
    id: 'chrono',
    name: 'CHRONO APEX',
    title: 'Altın Zaman Taktisyeni (Zirve Kruvazör)',
    primary: '#ffd700', secondary: '#ffffff', cockpit: '#fef08a', flame: '#ffbe0b',
    cost: 3500,
    stats: { dmg: 130, shield: 125, speed: 115, magnet: 135 },
    dmgMult: 1.30,
    shieldMult: 1.25,
    speedMult: 1.15,
    magnetMult: 1.35,
    chronoDilationIntervalFrames: 510, // 8.5 saniyede bir
    chronoDilationDurationFrames: 120, // 2.0 saniye Matrix bullet-time
    chronoDilationSlowRatio: 0.55,     // %55 ağır çekim
    chronoNovaIntervalFrames: 510,     // geriye dönük uyumluluk
    chronoFreezeFrames: 72,
    chronoFreezeDurationFrames: 72,
    perkTitle: 'KRONO GENLEŞMESİ (MATRIX)',
    perk: '+%30 Üstün Hasar! Sekmeli 3 altın testere çakramı atar ve her 8.5 sn düşmanları ve mermilerini 2 sn %55 ağır çekime sokar.'
  },
  nexus: {
    id: 'nexus',
    name: 'NEXUS PHOENIX',
    title: 'Kozmik İttifak Kruvazörü (Arkadaş Gemisi)',
    primary: '#ff0055', secondary: '#00f0ff', cockpit: '#ffd700', flame: '#ff0055',
    cost: null,
    unpurchasable: true,
    stats: { dmg: 104, shield: 105, speed: 112, magnet: 110 },
    dmgMult: 1.04,
    shieldMult: 1.05,
    speedMult: 1.12,
    magnetMult: 1.10,
    rebirthHpRatio: 0.40,
    phoenixRebirthHpRatio: 0.40,
    perkTitle: 'ANKA KUŞU DİRİLİŞİ',
    perk: 'YALNIZCA arkadaş davet kodu ile açılır! Koşuda 1 kez can 0\'a indiğinde tüm ekranı temizleyen anka aleviyle %40 can ile küllerinden doğar.'
  }
};

// 3 Pilotun Pasif ve Aktif Yetenek Dengesi
export const PILOT_BALANCE = {
  interceptor: {
    id: 'interceptor',
    name: 'VEGA',
    cost: 0,
    cooldownFrames: 600, // 10.0 sn (600 kare)
    speedMult: 1.10,     // +%10 manevra hızı
    fireRateMult: 1.08,  // +%8 seri atış hızı
    dashDistance: 130,
    dashInvulnFrames: 50,// 0.83 sn dokunulmazlık (i-frames)
    dashEmpDamage: 30
  },
  dreadnought: {
    id: 'dreadnought',
    name: 'TITAN',
    cost: 1500,
    cooldownFrames: 1440, // 24.0 sn (1440 kare)
    bonusMaxHp: 15,
    bonusMaxShield: 20,
    startingShield: 15,
    shieldRestoreRatio: 0.65,
    titanShieldTimer: 240, // 4s
    damageReduction: 0.40
  },
  technician: {
    id: 'technician',
    name: 'NOVA',
    cost: 3200,
    cooldownFrames: 1320, // 22.0 sn (1320 kare)
    bonusMagnetRange: 35,
    crystalMult: 1.12,
    singularityDuration: 180,
    singularityRadius: 95
  }
};

// Atölye (Tech Workshop) Hissedilir Güç Artışı & Üstel Maliyet Tablosu
// 25 Seviyeli Derin İlerleme & Her 5 Seviyede Alt-Kademe Çarpan Bonusu
export const TECH_WORKSHOP_CONFIG = {
  damageBoost: {
    baseCost: 50,
    costMult: 1.22,
    maxLevel: 25,
    stepPct: 6, // Her seviyede +%6 Hasar (Max +%150)
    perLevelMult: 0.06,
    costs: ECONOMY_FORMULAS.generateCostLadder(50, 25, 1.22),
    scoreImpact: '+%6'
  },
  critChance: {
    baseCost: 60,
    costMult: 1.22,
    maxLevel: 25,
    stepPct: 3, // Her seviyede +%3 Kritik Şansı (Max +%75)
    perLevelAdd: 0.03,
    costs: ECONOMY_FORMULAS.generateCostLadder(60, 25, 1.22),
    scoreImpact: '+%3'
  },
  shieldMax: {
    baseCost: 45,
    costMult: 1.22,
    maxLevel: 25,
    stepFlat: 15, // Her seviyede +15 Kalkan
    perLevelFlat: 15,
    costs: ECONOMY_FORMULAS.generateCostLadder(45, 25, 1.22),
    scoreImpact: '+15s'
  },
  hullMax: {
    baseCost: 40,
    costMult: 1.22,
    maxLevel: 25,
    stepFlat: 20, // Her seviyede +20 Maksimum Gövde Canı
    perLevelFlat: 20,
    costs: ECONOMY_FORMULAS.generateCostLadder(40, 25, 1.22),
    scoreImpact: '+20'
  },
  magnet: {
    baseCost: 40,
    costMult: 1.22,
    maxLevel: 20,
    stepFlat: 18, // Her seviyede +18px Çekim Alanı
    perLevelFlat: 18,
    costs: ECONOMY_FORMULAS.generateCostLadder(40, 20, 1.22),
    scoreImpact: '+18'
  },
  crystalBoost: {
    baseCost: 70,
    costMult: 1.22,
    maxLevel: 20,
    stepPct: 8, // Her seviyede +%8 Kristal Kazancı
    perLevelMult: 0.08,
    costs: ECONOMY_FORMULAS.generateCostLadder(70, 20, 1.22),
    scoreImpact: '+%8'
  },
  reactorCharge: {
    baseCost: 65,
    costMult: 1.22,
    maxLevel: 20,
    stepPct: 10, // Her seviyede +%10 Overdrive Şarj Hızı
    perLevelMult: 0.10,
    costs: ECONOMY_FORMULAS.generateCostLadder(65, 20, 1.22),
    scoreImpact: '+%10'
  },
  rerollCount: {
    baseCost: 150,
    costMult: 1.65,
    maxLevel: 4,
    stepFlat: 1, // Her seviyede +1 Kart Yenileme (Reroll)
    perLevelFlat: 1,
    costs: [150, 400, 1000, 2500],
    scoreImpact: '+1 ZAR'
  },
  phoenix: {
    baseCost: 500,
    costMult: 1.0,
    maxLevel: 3,
    stepFlat: 1,
    perLevelFlat: 1,
    costs: [500, 1800, 4500],
    scoreImpact: '+1 CAN'
  }
};

// Kesintisiz, Saldırgan ve Yoğun Düşman Doğum (Spawn) Akış Eğrisi
export const SPAWN_PACING = {
  getClassicPacing(gameTime, playerLevel) {
    const speedCap = (HARD_CAPS && Number.isFinite(HARD_CAPS.enemySpeedMultMax)) ? HARD_CAPS.enemySpeedMultMax : 1.45;
    if (gameTime < 15) return { interval: 38, speedMult: 1.00, maxEnemies: 5  };
    if (gameTime < 30) return { interval: 30, speedMult: Math.min(speedCap, 1.10), maxEnemies: 7  };
    if (gameTime < 55) return { interval: 22, speedMult: Math.min(speedCap, 1.20), maxEnemies: 10 };
    if (gameTime < 80) return { interval: 18, speedMult: Math.min(speedCap, 1.30), maxEnemies: 12 };
    return {
      interval: Math.max(10, 15 - Math.floor((gameTime - 80) * 0.05)),
      speedMult: Math.min(speedCap, 1.32 + (gameTime - 80) * 0.002),
      maxEnemies: 18
    };
  },
  getStormPacing(gameTime) {
    const speedCap = (HARD_CAPS && Number.isFinite(HARD_CAPS.enemySpeedMultMax)) ? HARD_CAPS.enemySpeedMultMax : 1.45;
    const pool = getStormMinutePool(gameTime);
    const maxCap = (HARD_CAPS && Number.isFinite(HARD_CAPS.maxActiveEnemies)) ? HARD_CAPS.maxActiveEnemies : 160;
    const poolMax = Math.min(maxCap, Math.max(24, pool.maxEnemies || 28));
    if (gameTime < 15) return { interval: 30, speedMult: 0.95, maxEnemies: Math.min(poolMax, 24), pool };
    if (gameTime < 30) return { interval: 22, speedMult: Math.min(speedCap, 1.12), maxEnemies: poolMax, pool };
    if (gameTime < 60) return { interval: 16, speedMult: Math.min(speedCap, 1.24), maxEnemies: poolMax, pool };
    if (gameTime < 180) return { interval: 12, speedMult: Math.min(speedCap, 1.34), maxEnemies: poolMax, pool };
    return {
      interval: Math.max(6, 11 - Math.floor((gameTime - 180) * 0.015)),
      speedMult: Math.min(speedCap, 1.36 + (gameTime - 180) * 0.0005),
      maxEnemies: poolMax,
      pool
    };
  }
};

// === TEMEL OYUNCU ERGONOMİSİ VE STAT YAPILANDIRMASI (BAŞLANGIÇ KIRILGANLIĞI) ===
export const PLAYER_BASE_CONFIG = {
  baseHp: 60,                // Eski: 100
  baseShield: 40,            // Eski: 100 (Toplam Başlangıç EHP: 100)
  baseSpeed: 4.2,
  baseMagnet: 130,
  touchYOffset: -46, // Parmağın gemiyi kapatmasını önleyen dikey ofset
  grazeRadiusBonus: 18,
  invulnerableTimeOnHit: 42, // ~0.70s base post-hit i-frames for fair dodging
  stage1EarlyInvulnBonus: 18 // +0.30s (~1.0s total) during Stage 1 early ramp (<90s)
};

// === MODÜLER GEMİ EKLENTİLERİ (SHIP AUGMENTS / PLUGINS — 12 EKLENTİ) ===
export const SHIP_AUGMENTS = [
  // 1. Hücum Çipleri (Offensive Slot)
  {
    id: 'overcharge_barrel',
    slot: 'offensive',
    name: 'Overcharge Namlu',
    desc: 'Ateş hızı +%35 artar, ancak geminin aldığı hasar +%15 artar.',
    statTag: '+%35 HIZ / +%15 HASAR',
    cost: 80,
    color: '#ff0055',
    icon: 'fire'
  },
  {
    id: 'kinetic_graze_coil',
    slot: 'offensive',
    name: 'Kinetik Sıyırma Bobini',
    desc: 'Mermi sıyırma (Graze) 0.8 sn boyunca ana silah hasarını 2 katına çıkarır.',
    statTag: '2x SIYIRMA HASARI',
    cost: 160,
    color: '#00f0ff',
    icon: 'speed'
  },
  {
    id: 'armor_piercing_plasma',
    slot: 'offensive',
    name: 'Zırh Delici Plazma',
    desc: 'Bosslara ve Elit düşman gemilerine karşı +%45 fazladan hasar verir.',
    statTag: '+%45 BOSS HASARI',
    cost: 250,
    color: '#ffd700',
    icon: 'target'
  },
  {
    id: 'supernova_accelerator',
    slot: 'offensive',
    name: 'Süpernova Hızlandırıcı',
    desc: 'Kritik vuruş hasar çarpanını 1.5x değerinden 2.2x değerine yükseltir.',
    statTag: '2.2x KRİTİK HASAR',
    cost: 320,
    color: '#bf5af2',
    icon: 'energy'
  },

  // 2. Çekirdek Modülleri (Core Slot)
  {
    id: 'cryo_core',
    slot: 'core',
    name: 'Kriyo-Çekirdek',
    desc: 'Kritik vuruşlar vurulan düşmanları 1.5 saniye boyunca %30 yavaşlatır.',
    statTag: '%30 DÜŞMAN YAVAŞLATMA',
    cost: 100,
    color: '#38bdf8',
    icon: 'shield'
  },
  {
    id: 'blood_harvester',
    slot: 'core',
    name: 'Kanlı Hasatçı',
    desc: 'Her 25 düşman imhasında +4 Gövde Canı tamir edilir, başlangıç kalkanı %50 azalır.',
    statTag: '+4 HP ONARIM / -%50 KALKAN',
    cost: 180,
    color: '#ff007f',
    icon: 'hull'
  },
  {
    id: 'hyper_magnet_core',
    slot: 'core',
    name: 'Hiper-Mıknatıs Çekirdeği',
    desc: 'Toplanan kristaller %40 daha fazla XP verir ve çekim menzili +35px artar.',
    statTag: '+%40 XP & +35px ÇEKİM',
    cost: 120,
    color: '#05ffa1',
    icon: 'magnet'
  },
  {
    id: 'reactive_last_stand',
    slot: 'core',
    name: 'Son Nefes Çekirdeği',
    desc: 'Ölümcül darbede 1 HP ile hayatta kal (koşu başına 1 kez) ve etrafındaki mermileri buharlaştır.',
    statTag: '1 HP SON NEFES SİGORTASI',
    cost: 350,
    color: '#ffbe0b',
    icon: 'shield'
  },

  // 3. İtki Eklentileri (Thruster Slot)
  {
    id: 'warp_thruster',
    slot: 'thruster',
    name: 'Warp İtki Bobini',
    desc: 'Gemi hareket hızı +%20 artar ve sıyırma (Graze) tespit menzili +15px genişler.',
    statTag: '+%20 HIZ & +15px SIYIRMA',
    cost: 90,
    color: '#00f0ff',
    icon: 'speed'
  },
  {
    id: 'afterburner_blast',
    slot: 'thruster',
    name: 'Art Yakıcı Plazması',
    desc: 'Gemi manevra yaparken motor alevi düşman mermilerini eriten mikroskobik plazma püskürtür.',
    statTag: 'MERMİ BUHARLAŞTIRAN ALEV',
    cost: 220,
    color: '#ff5500',
    icon: 'fire'
  },
  {
    id: 'defensive_phase_shifter',
    slot: 'thruster',
    name: 'Faz Kaydırıcı',
    desc: 'Her 5 mermi sıyırmada (Graze) gemi 0.8 sn boyunca hasarsız kuantum fazına girer.',
    statTag: 'SIYIRMA İLE FAZ KALKANI',
    cost: 280,
    color: '#a855f7',
    icon: 'shield'
  },
  {
    id: 'chronos_impeller',
    slot: 'thruster',
    name: 'Krono Çarkı',
    desc: 'Gövde hasarı alındığında uzay-zaman 1.2 sn boyunca %70 yavaşlar, kaçış koridoru açar.',
    statTag: 'HASARDA %70 SLOW-MO',
    cost: 380,
    color: '#ffd700',
    icon: 'freeze'
  }
];

// === MERKEZİ DÜŞME ORANLARI VE ŞANS ÇARPANLARI ===
export const DROP_RATES = {
  crystalChanceSmallAsteroid: 0.35,
  crystalChanceNormalEnemy: 0.75,
  crystalChanceElite: 1.00,
  crystalChanceBoss: 1.00,
  chestDropRateOnWaveClear: 0.22
};

// === KIDEMLİ OYUNCU HİPER DALGA (HYPER MODE) PROTOKOLÜ ===
export const HYPER_MODE_CONFIG = {
  speedMult: 1.35,
  spawnIntervalMult: 0.75,
  crystalRewardMult: 1.40,
  scoreMult: 1.50
};


// === 4 YENİ TAKTİKSEL SİLAH ARKETİPİ (WEAPON ARCHETYPES) ===
export const WEAPON_ARCHETYPES = {
  plasmaSaw: {
    id: 'plasmaSaw',
    name: 'Orbital Plasma Saw',
    maxLevel: 4,
    color: '#00f0ff'
  },
  proximityMines: {
    id: 'proximityMines',
    name: 'Quantum Proximity Mines',
    maxLevel: 4,
    color: '#ffbe0b'
  },
  thermalBeam: {
    id: 'thermalBeam',
    name: 'Thermal Focus Beam',
    maxLevel: 4,
    color: '#ff0055'
  },
  cryoShards: {
    id: 'cryoShards',
    name: 'Cryo Shards',
    maxLevel: 4,
    slowRatio: 0.35,
    color: '#38bdf8'
  }
};

// === DALLANAN EVRİM REÇETELERİ (BRANCHING EVOLUTIONS CONFIG) ===
export const BRANCHING_EVOLUTIONS = {
  void_saw: {
    id: 'void_saw',
    evoKey: 'voidSaw',
    choiceId: 'evo_void_saw',
    baseWeapon: 'plasmaSaw',
    supportRelic: 'magnet',
    reqBaseLvl: 3,
    reqSupportLvl: 1,
    item1: 'plasmaSaw',
    item1Lvl: 3,
    item2: 'magnet',
    item2Lvl: 1,
    branchGroup: 'plasmaSaw',
    isBranching: true,
    color: '#bf5af2',
    name: 'Void Gravity Saw'
  },
  solar_saw: {
    id: 'solar_saw',
    evoKey: 'solarVortexSaw',
    choiceId: 'evo_solar_saw',
    baseWeapon: 'plasmaSaw',
    supportRelic: 'fireRate',
    reqBaseLvl: 3,
    reqSupportLvl: 2,
    item1: 'plasmaSaw',
    item1Lvl: 3,
    item2: 'fireRate',
    item2Lvl: 2,
    branchGroup: 'plasmaSaw',
    isBranching: true,
    color: '#ffbe0b',
    name: 'Solar Vortex Saw'
  },
  singularity_mine: {
    id: 'singularity_mine',
    evoKey: 'singularityMine',
    choiceId: 'evo_singularity_mine',
    baseWeapon: 'proximityMines',
    supportRelic: 'emp',
    reqBaseLvl: 3,
    reqSupportLvl: 1,
    item1: 'proximityMines',
    item1Lvl: 3,
    item2: 'emp',
    item2Lvl: 1,
    branchGroup: 'proximityMines',
    isBranching: true,
    color: '#d946ef',
    name: 'Singularity Mines'
  },
  nano_mine: {
    id: 'nano_mine',
    evoKey: 'nanoClusterMine',
    choiceId: 'evo_nano_mine',
    baseWeapon: 'proximityMines',
    supportRelic: 'shield',
    reqBaseLvl: 3,
    reqSupportLvl: 1,
    item1: 'proximityMines',
    item1Lvl: 3,
    item2: 'shield',
    item2Lvl: 1,
    branchGroup: 'proximityMines',
    isBranching: true,
    color: '#05ffa1',
    name: 'Nanite Cluster Mines'
  },
  inferno_ray: {
    id: 'inferno_ray',
    evoKey: 'infernoRay',
    choiceId: 'evo_inferno_ray',
    baseWeapon: 'thermalBeam',
    supportRelic: 'laser',
    reqBaseLvl: 4,
    reqSupportLvl: 3,
    item1: 'thermalBeam',
    item1Lvl: 4,
    item2: 'laser',
    item2Lvl: 3,
    branchGroup: 'thermalBeam',
    isBranching: true,
    color: '#ff3d00',
    name: 'Inferno Ray'
  },
  plasma_prism: {
    id: 'plasma_prism',
    evoKey: 'plasmaPrism',
    choiceId: 'evo_plasma_prism',
    baseWeapon: 'thermalBeam',
    supportRelic: 'tesla',
    reqBaseLvl: 4,
    reqSupportLvl: 2,
    item1: 'thermalBeam',
    item1Lvl: 4,
    item2: 'tesla',
    item2Lvl: 2,
    branchGroup: 'thermalBeam',
    isBranching: true,
    color: '#00f0ff',
    name: 'Plasma Prism Beam'
  },
  absolute_zero: {
    id: 'absolute_zero',
    evoKey: 'absoluteZero',
    choiceId: 'evo_absolute_zero',
    baseWeapon: 'cryoShards',
    supportRelic: 'shield',
    reqBaseLvl: 4,
    reqSupportLvl: 2,
    item1: 'cryoShards',
    item1Lvl: 4,
    item2: 'shield',
    item2Lvl: 2,
    branchGroup: 'cryoShards',
    isBranching: true,
    color: '#38bdf8',
    name: 'Absolute Zero'
  },
  blizzard_volley: {
    id: 'blizzard_volley',
    evoKey: 'blizzardVolley',
    choiceId: 'evo_blizzard_volley',
    baseWeapon: 'cryoShards',
    supportRelic: 'missiles',
    reqBaseLvl: 4,
    reqSupportLvl: 2,
    item1: 'cryoShards',
    item1Lvl: 4,
    item2: 'missiles',
    item2Lvl: 2,
    branchGroup: 'cryoShards',
    isBranching: true,
    color: '#e0f2fe',
    name: 'Blizzard Volley'
  }
};

// === MERKEZİ KART & GELİŞTİRME PERFORMANS VE HİSSİYAT DENGESİ (PERCEIVED UPGRADE BALANCE) ===
export const UPGRADE_BALANCE_TUNING = {
  magnet: {
    baseRadiusStep: 20,
    pulseIntervalFrames: 270,
    pulseRadiusBase: 240,
    overflowConversionGems: 8,
    conversionRadius: 135,
    conversionBaseDmg: 20
  },
  hull: {
    hpPerLevel: 15,
    healOnPick: 25,
    reactiveShockRadius: 95,
    reactiveBaseDmg: 18,
    emergencyShellCooldown: 1320,
    emergencyShellDuration: 165,
    emergencyShellHpBase: 36
  },
  shield: {
    capacityPerLevel: 15,
    dischargeRadiusBase: 75,
    dischargeBaseDmg: 16,
    regenDelayFrames: 240,
    regenAmountBase: 10,
    regenIntervalFrames: 110
  },
  drones: {
    shotIntervalBase: 40,
    bulletSpeed: 17,
    tetherDpsBase: 2.1,
    phalanxCycle: 4,
    phalanxDmgMult: 1.45
  },
  tesla: {
    baseProcChance: 0.50,
    procPerLevel: 0.12,
    overchargeSoloMult: 1.45
  },
  emp: {
    preChargeTelegraphFrames: 40,
    transmuteScoreBonus: 10
  },
  evolutions: {
    matrixTetherDps: 1.20,
    matrixBurstDmg: 80,
    supernovaWellDps: 1.35,
    hyperPlasmaPierce: 8
  }
};

// === SIFIR-MERMİ SÜRÜ DALGALARI (ZERO-BULLET HORDE WAVES) & FİZİKSEL GERİ İTME ===
export const HORDE_WAVE_CONFIG = {
  intervalMin: 18,
  intervalMax: 22,
  countMin: 14,
  countMax: 26,
  maxActiveSwarmers: 32,
  totalActiveSoftCap: 42,
  formations: ['arc', 'pincer', 'v_wedge']
};

export const KNOCKBACK_CONFIG = {
  damping: 0.78,
  weights: {
    light: { impulse: 2.2, maxSpeed: 4.5, flash: 2, tremor: 1.8 },
    medium: { impulse: 4.2, maxSpeed: 7.5, flash: 2, tremor: 2.6 },
    heavy: { impulse: 7.8, maxSpeed: 13.0, flash: 3, tremor: 3.6 }
  },
  bossMultiplier: 0
};
