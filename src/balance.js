// === NEON SPACE SURVIVOR - MERKEZİ DENGE, STİL DNA'SI VE EKONOMİ ANAYASASI (BalanceConfig) ===
// KURAL 1 (Stil DNA'sı & 60-30-10 Renk Paleti), KURAL 2 (AI Görsel Prompt Şablonları),
// KURAL 3 (Süre Çapalı Matematiksel Ekonomi & Gemi Al-Ver Dengesi), KURAL 4 (Veri Odaklı Mimari)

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
  base: 14,
  linear: 14,
  gemVariance: [0.7, 1.3],
  // Vampire Survivors & Survivor.io Kademeli Polinom Modeli:
  // Seviye 1->2 (14 XP), 2->3 (28 XP), 3->4 (50 XP) ile oyuncuyu bogmayan akici muharebe.
  // Seviye 4'ten itibaren katlanarak diklesir (Seviye 4: 73 XP, Seviye 5: 104 XP).
  calcLevelXp(level) {
    if (level <= 1) return 14;
    if (level === 2) return 28;
    if (level === 3) return 50;
    const step = level - 3;
    return Math.round(50 + step * 18 + Math.pow(step, 1.95) * 4.5);
  }
};

export const DIFFICULTY_CURVE = {
  lin: 1.35,        // Eski: 0.70
  quad: 0.55,       // Eski: 0.18
  cubic: 0.12,      // YENİ: 2. dakikadan sonra sert tırmanış
  stageGrowth: 1.22, // Eski: 1.10 (Her bölüm %22 daha ölümcül)
  calcDifficulty(gameMinutes, stage = 1, isStorm = false) {
    const m = Math.max(0, gameMinutes);
    const timeScale = 1 + this.lin * m + this.quad * m * m + this.cubic * Math.pow(m, 3);
    // Her 45 saniyede bir "Zorluk Duvarı" çarpanı (Gear Check)
    const wallTier = Math.floor((m * 60) / 45);
    const wallMult = Math.pow(1.18, wallTier);
    const stageScale = isStorm ? 1.15 : Math.pow(this.stageGrowth, Math.max(0, stage - 1));
    return timeScale * wallMult * stageScale;
  }
};

export const ENEMY_BASE_HP = {
  asteroid_s: 5,
  asteroid_m: 14,
  asteroid_l: 32,
  scout: 14,
  escort_fighter: 22,
  kamikaze: 16,
  dive_bomber: 24,
  tether_drone: 18,
  cruiser: 130,          // was 75 -> 130
  shield_vanguard: 110,   // was 58 -> 110
  elite_scout: 140,       // was 85 -> 140
  cargo_freighter: 50,
  cosmic_swarmer: 1,
  swarmer: 1
};

export const BOSS_ROSTER_HP = {
  boss_vanguard: 750,      // was 380 -> 750
  boss_dreadnought: 1400,  // was 650 -> 1400
  boss_nebula: 2200,       // was 980 -> 2200
  boss_titan: 3400,        // was 1350 -> 3400
  boss_chrono: 5000,       // was 1800 -> 5000
  boss_apex: 7500          // was 2400 -> 7500
};

export const CARD_RARITY = {
  normal: 0.72,
  rare: 0.23,
  epic: 0.05,
  rareMult: 1.5,
  epicLevels: 2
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
    grazeFireRateBoost: 0.25, // +%25 seri ateş hızı (2 sn)
    grazeDurationFrames: 120,
    perkTitle: 'AŞIRI İTKİ',
    perk: 'Mermi sıyırmada (graze) 2 sn boyunca +%25 seri atış hızı ve +%20 manevra kazanır.'
  },
  solar: {
    id: 'solar',
    name: 'GÜNEŞ FIRTINASI',
    title: 'Ağır Topçu Kruvazörü',
    primary: '#ffbe0b', secondary: '#ff5722', cockpit: '#ff9100', flame: '#ff3d00',
    cost: 550,
    stats: { dmg: 112, shield: 120, speed: 96, magnet: 100 },
    dmgMult: 1.12,
    shieldMult: 1.20,
    speedMult: 0.96,
    magnetMult: 1.00,
    solarFlareEveryNShots: 8,
    solarFlareDmgMult: 1.60,
    solarFlareBaseDmg: 5.5,
    perkTitle: 'GÜNEŞ PATLAMASI',
    perk: '+%12 Hasar ve +%20 Zırhlı Kalkan! Her 8. atışta alanı yakan dev güneş plazması fırlatır.'
  },
  toxic: {
    id: 'toxic',
    name: 'ZEHİR NEON',
    title: 'Hızlı Hasatçı & Biyo-Avcı',
    primary: '#05ffa1', secondary: '#7209b7', cockpit: '#b5179e', flame: '#05ffa1',
    cost: 1200,
    stats: { dmg: 105, shield: 95, speed: 125, magnet: 160 },
    dmgMult: 1.05,
    shieldMult: 0.95,
    speedMult: 1.25,
    magnetMult: 1.60,
    acidConeDps: 2.6,
    perkTitle: 'KOROZİF BİYO-KONİ',
    perk: '+%60 Kristal Çekim Alanı, +%25 Hız ve önünde düşmanları eriten korozif biyo-asit konisi saçar.'
  },
  vortex: {
    id: 'vortex',
    name: 'VORTEX NEBULA',
    title: 'Alan Kontrol & Tekillik Avcısı',
    primary: '#bf5af2', secondary: '#38bdf8', cockpit: '#f0abfc', flame: '#c084fc',
    cost: 2400,
    stats: { dmg: 115, shield: 105, speed: 108, magnet: 130 },
    dmgMult: 1.15,
    shieldMult: 1.05,
    speedMult: 1.08,
    magnetMult: 1.30,
    singularityIntervalFrames: 450, // 7.5 saniyede bir mini karadelik
    singularityDurationFrames: 90,
    singularityRadius: 78,
    perkTitle: 'GİRDAP ÇEKİMİ',
    perk: 'Her 7.5 sn düşmanları yavaşlatıp kristalleri vakumlayan kuantum tekillik girdabı açar.'
  },
  phantom: {
    id: 'phantom',
    name: 'HAYALET PLAZMA',
    title: 'Kuantum Kalkan Siperi',
    primary: '#e0f7fa', secondary: '#00e5ff', cockpit: '#80deea', flame: '#00e5ff',
    cost: 4200,
    stats: { dmg: 118, shield: 145, speed: 108, magnet: 105 },
    dmgMult: 1.18,
    shieldMult: 1.45,
    speedMult: 1.08,
    magnetMult: 1.05,
    phaseDurationFrames: 65, // ~1.08 sn dokunulmaz faz
    phaseInvulnFrames: 65,
    phaseCooldownFrames: 720, // 12 sn bekleme süresi
    perkTitle: 'FAZ KALKANI',
    perk: '+%45 Kalkan Kapasitesi! Darbe aldığında 1.1 sn kuantum fazına geçerek hasarsızlık kazanır.'
  },
  chrono: {
    id: 'chrono',
    name: 'CHRONO APEX',
    title: 'Altın Zaman Taktisyeni (Zirve Kruvazör)',
    primary: '#ffd700', secondary: '#ffffff', cockpit: '#fef08a', flame: '#ffbe0b',
    cost: 6800,
    stats: { dmg: 130, shield: 125, speed: 115, magnet: 135 },
    dmgMult: 1.30,
    shieldMult: 1.25,
    speedMult: 1.15,
    magnetMult: 1.35,
    chronoNovaIntervalFrames: 480, // 8 saniyede bir 1.3 sn zaman dondurma dalgası!
    chronoFreezeFrames: 78,
    chronoFreezeDurationFrames: 78,
    perkTitle: 'KRONO SÜPERNOVA (APEX)',
    perk: '+%30 Üstün Hasar! Sekmeli 3 altın testere çakramı atar ve her 8 sn tüm sahayı 1.3 sn dondurur.'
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
    if (gameTime < 10) return { interval: 13, speedMult: 1.05, maxEnemies: 55 };
    if (gameTime < 25) return { interval: 11, speedMult: 1.18, maxEnemies: 65 };
    if (gameTime < 45) return { interval: 9,  speedMult: 1.32, maxEnemies: 75 };
    if (gameTime < 75) return { interval: 8,  speedMult: 1.50, maxEnemies: 85 };
    return {
      interval: Math.max(5, 8 - Math.floor((gameTime - 75) * 0.08)),
      speedMult: Math.min(2.35, 1.55 + (gameTime - 75) * 0.008),
      maxEnemies: 95
    };
  },
  getStormPacing(gameTime) {
    if (gameTime < 10) return { interval: 11, speedMult: 1.15, maxEnemies: 55 };
    if (gameTime < 25) return { interval: 9, speedMult: 1.28, maxEnemies: 65 };
    if (gameTime < 45) return { interval: 7, speedMult: 1.45, maxEnemies: 75 };
    if (gameTime < 75) return { interval: 6, speedMult: 1.68, maxEnemies: 85 };
    return {
      interval: Math.max(4, 6 - Math.floor((gameTime - 75) * 0.08)),
      speedMult: Math.min(2.50, 1.75 + (gameTime - 75) * 0.008),
      maxEnemies: 95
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
  invulnerableTimeOnHit: 20  // Eski: 60 (~0.33 sn dokunulmazlık)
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
