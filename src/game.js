// === NEON SPACE SURVIVOR - ANA OYUN MOTORU ===
import { sounds } from './audio.js';
import { COSMIC_RELICS, RELIC_TIERS, getRandomRelicChoices } from './relics.js';
import { vibrate } from './vibration.js';
import { ParticleSystem } from './particles.js';
import { Enemy, EnemyProjectile, Gem, PowerUp, LuckyChest } from './enemies.js';
import { gemPool, swarmerPool, PoolManager } from './pool-manager.js';
import { t, getCurrentLanguage, setLanguage, SUPPORTED_LANGUAGES, applyTranslationsToDOM } from './i18n.js';
import { analytics } from './analytics.js';
import { THEME_PALETTE, SHIP_BALANCE, TECH_WORKSHOP_CONFIG, SPAWN_PACING, ECONOMY_FORMULAS, ART_BIBLE_PROMPT_TEMPLATE, PLAYER_BASE_CONFIG, DROP_RATES, HYPER_MODE_CONFIG, XP_CURVE, DIFFICULTY_CURVE, CARD_RARITY, ENEMY_BASE_HP, BOSS_ROSTER_HP, SHIP_AUGMENTS } from './balance.js';
import { EventBus } from './events.js';
import { ChestVfxController, LegendaryChestOverlay, CHEST_TIERS } from './chest-vfx-controller.js';
import { notifications } from './notifications.js';
import { initLeaderboard, submitScoreToFirestore, fetchTopScoresFromFirestore, updatePlayerProfileInFirestore, PGS_CONFIG, getPlayerUid, unlockPlayGamesAchievement, incrementPlayGamesAchievement, showPlayGamesAchievements } from './leaderboard.js';
import { checkAppUpdate, showUpdateModal } from './update-checker.js';

if (typeof window !== 'undefined') {
  window.BalanceConfig = {
    THEME_PALETTE,
    SHIP_BALANCE,
    TECH_WORKSHOP_CONFIG,
    SPAWN_PACING,
    ECONOMY_FORMULAS,
    ART_BIBLE_PROMPT_TEMPLATE
  };
}

function txt(key, fallback) {
  const v = t(key);
  return v && v !== key ? v : (fallback || key);
}

function noteAdMiss(game, err) {
  if (!game || !game.showToast) return;
  if (err === 'loading') game.showToast(t('ad_still_loading'), '#ffbe0b');
  else if (err === 'unavailable' || err === 'ad_cancelled_or_unavailable') game.showToast(t('toast_ad_not_ready'), '#ffbe0b');
  else game.showToast(t('toast_ad_incomplete'), '#ff0055');
}

function trophyGoal(def) {
  const customDesc = t('trophy_' + def.id + '_desc');
  if (customDesc && customDesc !== 'trophy_' + def.id + '_desc') return customDesc;
  const key = 'trophy_goal_' + def.stat;
  const v = t(key, { n: Number(def.target).toLocaleString() });
  return v && v !== key ? v : def.desc;
}

// DOM Elemanları
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const hud = document.getElementById('hud');
const startScreen = document.getElementById('start-screen');
const levelModal = document.getElementById('level-modal');
const gameoverModal = document.getElementById('gameover-modal');
const cardsContainer = document.getElementById('cards-container');
const relicModal = document.getElementById('relic-modal');
const relicCardsContainer = document.getElementById('relic-cards-container');
const hudRelicsStrip = document.getElementById('hud-relics-strip');

// Altın Uzay Sandığı (Lucky Chest) Modalı
const luckyChestModal = document.getElementById('lucky-chest-modal');
const luckyChestContainer = document.getElementById('lucky-chest-container');
const luckyChestTitle = document.getElementById('lucky-chest-title');
const luckyChestSubtitle = document.getElementById('lucky-chest-subtitle');
const jackpotBadge = document.getElementById('jackpot-badge');
const btnClaimChest = document.getElementById('btn-claim-chest');

// Duraklatma & Hangar Modalları
const pauseModal = document.getElementById('pause-modal');
const btnPause = document.getElementById('btn-pause');
const btnResume = document.getElementById('btn-resume');
const btnPauseSound = document.getElementById('btn-pause-sound');
const btnQuitMenu = document.getElementById('btn-quit-menu');

const hangarModal = document.getElementById('hangar-modal');
const btnHangar = document.getElementById('btn-hangar');
const btnHangarClose = document.getElementById('btn-hangar-close');
const totalCrystalsDisplay = document.getElementById('total-crystals-display');
const hangarCrystalsVal = document.getElementById('hangar-crystals-val');
const skinsContainer = document.getElementById('skins-container');
const trailsContainer = document.getElementById('trails-container');
const dronesContainer = document.getElementById('drones-container');
const tabBtnSkins = document.getElementById('tab-btn-skins');
const tabBtnTrails = document.getElementById('tab-btn-trails');
const tabBtnDrones = document.getElementById('tab-btn-drones');
const tabBtnBoosters = document.getElementById('tab-btn-boosters');
const tabBtnTech = document.getElementById('tab-btn-tech');
const tabBtnAugments = document.getElementById('tab-btn-augments');
const tabBtnTrophies = document.getElementById('tab-btn-trophies');
const tabBtnCodex = document.getElementById('tab-btn-codex');
const codexTabView = document.getElementById('codex-tab-view');
const boostersContainer = document.getElementById('boosters-container');
const augmentsContainer = document.getElementById('augments-container');
const techContainer = document.getElementById('tech-container');
const techTabView = document.getElementById('tech-tab-view');
const btnResetTech = document.getElementById('btn-reset-tech');
const trophiesTabView = document.getElementById('trophies-tab-view');
const bossWarningOverlay = document.getElementById('boss-warning-overlay');
const bossWarningName = document.getElementById('boss-warning-name');

// Günlük Görevler Modalı
const missionsModal = document.getElementById('missions-modal');
const btnMissions = document.getElementById('btn-missions');
const btnMissionsClose = document.getElementById('btn-missions-close');
const missionsBadgeDot = document.getElementById('missions-badge-dot');
const missionsContainer = document.getElementById('missions-container');

// Pilot İstatistikleri Modalı & Olay Başlığı
const statsModal = document.getElementById('stats-modal');
const btnStats = document.getElementById('btn-stats');
const btnStatsClose = document.getElementById('btn-stats-close');
const statFlights = document.getElementById('stat-flights');
const statAsteroids = document.getElementById('stat-asteroids');
const statBosses = document.getElementById('stat-bosses');
const statCombo = document.getElementById('stat-combo');
const statTime = document.getElementById('stat-time');
const statCrystals = document.getElementById('stat-crystals');
const eventBanner = document.getElementById('event-banner');
const eventBannerText = document.getElementById('event-banner-text');
const eventBannerKicker = document.getElementById('event-banner-kicker');

function flashEventBanner(message, tone = 'info', duration = 3200) {
  if (!eventBanner || !eventBannerText) return;
  eventBanner.classList.remove('threat', 'info');
  void eventBanner.offsetWidth;
  eventBanner.classList.add(tone === 'threat' ? 'threat' : 'info');
  if (eventBannerKicker) eventBannerKicker.textContent = tone === 'threat' ? t('banner_threat') : '';
  eventBannerText.textContent = message;
  eventBanner.classList.remove('hidden');
  if (typeof window !== 'undefined') {
    if (window._eventBannerTimeout) clearTimeout(window._eventBannerTimeout);
    if (duration > 0) {
      window._eventBannerTimeout = setTimeout(() => {
        eventBanner.classList.add('hidden');
      }, duration);
    }
  }
}

// Yeni Arayüz & Oyun İçi Özellik Elemanları
const ultimateBtnContainer = document.getElementById('ultimate-btn-container');
const btnUltimate = document.getElementById('btn-ultimate');
const ultimateChargeFill = document.getElementById('ultimate-charge-fill');
const ultimateLabel = document.getElementById('ultimate-label');
const btnAbility = document.getElementById('btn-ability');
const abilityCooldownFill = document.getElementById('ability-cooldown-fill');
const abilityLabel = document.getElementById('ability-label');
const abilityIcon = document.getElementById('ability-icon');


const miniQuestCard = document.getElementById('mini-quest-card');
const questTitle = document.getElementById('quest-title');
const questBarFill = document.getElementById('quest-bar-fill');
const questReward = document.getElementById('quest-reward');

const pauseQuestSection = document.getElementById('pause-quest-section');
const pauseQuestTitle = document.getElementById('pause-quest-title');
const pauseQuestBarFill = document.getElementById('pause-quest-bar-fill');
const pauseQuestReward = document.getElementById('pause-quest-reward');

const anomalyBanner = document.getElementById('anomaly-banner');
const anomalyIcon = document.getElementById('anomaly-icon');
const anomalyText = document.getElementById('anomaly-text');

const merchantModal = document.getElementById('merchant-modal');
const merchantItemsContainer = document.getElementById('merchant-items-container');
const merchantCrystalsDisplay = document.getElementById('merchant-crystals-display');
const btnMerchantClose = document.getElementById('btn-merchant-close');

const routeModal = document.getElementById('route-modal');
const routeChoicesContainer = document.getElementById('route-choices-container');

// HUD Elemanları
const xpBarFill = document.getElementById('xp-bar-fill');
const levelBadge = document.getElementById('level-badge');
const scoreDisplay = document.getElementById('score-display');
const comboDisplay = document.getElementById('combo-display');
const hpBarFill = document.getElementById('hp-bar-fill');
const shieldBarFill = document.getElementById('shield-bar-fill');
const waveDisplay = document.getElementById('wave-display');
const timerDisplay = document.getElementById('timer-display');
const bossBarContainer = document.getElementById('boss-bar-container');
const bossBarFill = document.getElementById('boss-bar-fill');
const recordBadge = document.getElementById('record-badge');
const hudRecordTarget = document.getElementById('hud-record-target');

// Butonlar & Menü Elemanları
const btnStart = document.getElementById('btn-start');
const btnContinue = document.getElementById('btn-continue');
const btnRestart = document.getElementById('btn-restart');
const modeClassic = document.getElementById('mode-classic');
const modeStorm = document.getElementById('mode-storm');
const modeMutator = document.getElementById('mode-mutator');
const scoreValClassic = document.getElementById('score-val-classic');
const scoreValStorm = document.getElementById('score-val-storm');
const scoreValMutator = document.getElementById('score-val-mutator');
const btnShipStarup = document.getElementById('btn-ship-starup');
const shipStarupCost = document.getElementById('ship-starup-cost');
const lbMainTabLeague = document.getElementById('lb-main-tab-league');
const lbMainTabCareer = document.getElementById('lb-main-tab-career');
const lbLeagueView = document.getElementById('lb-league-view');
const lbCareerView = document.getElementById('lb-career-view');
const btnMenuCrystals = document.getElementById('btn-menu-crystals');
const btnPrevShip = document.getElementById('btn-prev-ship');
const btnNextShip = document.getElementById('btn-next-ship');
const menuShipCard = document.getElementById('menu-ship-card');
const menuShipName = document.getElementById('menu-ship-name');
const menuShipStatus = document.getElementById('menu-ship-status');
const btnMenuShipAction = document.getElementById('btn-menu-ship-action');
const menuShipActionText = document.getElementById('menu-ship-action-text');
const menuShipPerk = document.getElementById('menu-ship-perk');
const menuPilotRank = document.getElementById('menu-pilot-rank');
const menuPilotFlights = document.getElementById('menu-pilot-flights');
const btnDailyReward = document.getElementById('btn-daily-reward');
const dailyRewardDot = document.getElementById('daily-reward-dot');
const dailyRewardModal = document.getElementById('daily-reward-modal');
const btnClaimDaily = document.getElementById('btn-claim-daily');
const btnCloseDaily = document.getElementById('btn-close-daily');
const finalScore = document.getElementById('final-score');
const finalTime = document.getElementById('final-time');
const finalLevel = document.getElementById('final-level');
const finalHighScore = document.getElementById('final-high-score');
const finalCrystals = document.getElementById('final-crystals');
const btnGameOverHangar = document.getElementById('btn-gameover-hangar');
const btnGameOverMenu = document.getElementById('btn-gameover-menu');
const btnSoundToggle = document.getElementById('btn-sound-toggle');
const btnSoundMenu = document.getElementById('btn-sound-menu');
const btnVibrateMenu = document.getElementById('btn-vibrate-menu');

// 38 Seviyeli Sefer (Bölüm Seçim) & Zafer Modalı Elemanları
const levelSelectModal = document.getElementById('level-select-modal');
const levelGridContainer = document.getElementById('level-grid-container');
const btnCloseLevelSelect = document.getElementById('btn-close-level-select');
const levelCompleteModal = document.getElementById('level-complete-modal');
const victoryTitle = document.getElementById('victory-title');
const victorySubtitle = document.getElementById('victory-subtitle');
const victoryRewardCrystals = document.getElementById('victory-reward-crystals');
const victoryStarsRow = document.getElementById('victory-stars-row');
const btnNextLevel = document.getElementById('btn-next-level');
const btnVictoryHangar = document.getElementById('btn-victory-hangar');
const btnVictoryMenu = document.getElementById('btn-victory-menu');
const levelHudDisplay = document.getElementById('level-hud-display');
const modeStageDesc = document.getElementById('mode-stage-desc');
const levelDisplayCard = document.getElementById('level-display-card');

// === KOZMİK SEKTÖRLER (AŞAMA TEMALARI) ===
const SECTORS = {
  void: { id: 'void', name: 'SİBER NEON BOŞLUĞU', subtitle: 'SEKTÖR 1', color: '#00f0ff', accent: '#ff0077', icon: 'void' },
  magma: { id: 'magma', name: 'KIZIL MAGMA NEBULASI', subtitle: 'SEKTÖR 2', color: '#ff5500', accent: '#ffe600', icon: 'magma' },
  toxic: { id: 'toxic', name: 'ZÜMRÜT ASİT DİVRİĞİ', subtitle: 'SEKTÖR 3', color: '#05ffa1', accent: '#10b981', icon: 'toxic' },
  quantum: { id: 'quantum', name: 'KUANTUM AURORASI & UÇURUM', subtitle: 'SEKTÖR 4', color: '#c084fc', accent: '#00f0ff', icon: 'quantum' }
};

// === OYUN DURUMU ===
// === RETRO 8-BİT PİKSEL SVG İKON MOTORU ===
function getPixelIconSvg(name, size = 'sm') {
  const sClass = 'pixel-icon pixel-icon-' + size;
  const icons = {
    crystal: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M4 1h4v2H4zM2 3h8v2H2zM1 5h10v2H1zM2 7h8v2H2zM3 9h6v1H3zM4 10h4v1H4zM5 11h2v1H5z" fill="#00f0ff"/><rect x="4" y="3" width="2" height="2" fill="#fff"/></svg>',
    energy: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M6 0h4v3H6zM4 3h5v2H4zM2 5h6v2H2zM1 7h5v2H1zM3 9h2v1H3zM4 10h1v2H4z" fill="#ffbe0b"/></svg>',
    target: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M5 0h2v2H5zM5 10h2v2H5zM0 5h2v2H0zM10 5h2v2h-2zM3 3h6v1H3zM3 8h6v1H3zM3 4h1v4H3zM8 4h1v4H8zM5 5h2v2H5z" fill="#ff0055"/></svg>',
    shield: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M2 1h8v2H2zM1 3h10v4H1zM2 7h8v2H2zM3 9h6v1H3zM4 10h4v1H4zM5 11h2v1H5z" fill="#00f0ff"/><path d="M3 3h6v4H3z" fill="#0077ff"/></svg>',
    speed: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M0 4h7v1H0zM2 6h8v1H2zM0 8h6v1H0zM8 3h4v1H8zM9 5h3v2H9zM7 7h3v1H7z" fill="#05ffa1"/></svg>',
    magnet: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M1 1h4v4H1z" fill="#ff0055"/><path d="M7 1h4v4H7z" fill="#0077ff"/><path d="M1 5h4v3H1zM7 5h4v3H7zM2 8h8v2H2zM3 10h6v2H3z" fill="#94a3b8"/><rect x="2" y="2" width="2" height="1" fill="#fff"/><rect x="8" y="2" width="2" height="1" fill="#fff"/></svg>',
    dice: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M1 1h10v10H1z" fill="#1e1e38"/><rect x="2" y="2" width="8" height="8" fill="#2d2d5a"/><rect x="3" y="3" width="2" height="2" fill="#00f0ff"/><rect x="7" y="7" width="2" height="2" fill="#00f0ff"/><rect x="5" y="5" width="2" height="2" fill="#ff0055"/></svg>',
    fire: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M5 0c1 2 3 3 3 6 0 3-2 5-5 5s-5-2-5-5c0-3 3-4 3-6 0 2 1 3 2 3s2-1 2-3z" fill="#ff3d00"/><path d="M5 5c1 1 2 2 2 3 0 2-1 3-3 3s-3-1-3-3c0-1 1-2 2-3 0 1 1 1.5 1 1.5s1-0.5 1-1.5z" fill="#ffbe0b"/></svg>',
    skull: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M3 1h6v2H3zM2 3h8v4H2zM1 7h10v2H1zM3 9h6v1H3zM4 10h4v2H4z" fill="#ff0055"/><rect x="3" y="4" width="2" height="2" fill="#000"/><rect x="7" y="4" width="2" height="2" fill="#000"/></svg>',
    bomb: '<svg class="' + sClass + '" viewBox="0 0 12 12"><circle cx="6" cy="7" r="4" fill="#1e293b"/><path d="M6 1h2v2H6zM8 0h1v1H8z" fill="#ffbe0b"/><rect x="4" y="5" width="2" height="2" fill="#fff"/></svg>',
    gift: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M1 3h10v3H1z" fill="#e11d48"/><path d="M2 6h8v6H2z" fill="#be123c"/><rect x="5" y="3" width="2" height="9" fill="#fbbf24"/><path d="M3 1h3v2H3zM6 1h3v2H6z" fill="#f59e0b"/></svg>',
    crown: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M1 2l2 4 3-4 3 4 2-4v8H1z" fill="#ffd700"/><rect x="2" y="8" width="8" height="2" fill="#f59e0b"/></svg>',
    sword: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M9 1h2v2H9zM7 3h2v2H7zM5 5h2v2H5zM3 7h2v2H3zM1 10h2v2H1zM0 11h1v1H0zM4 8h1v1H4zM2 6h1v1H2z" fill="#00f0ff"/><path d="M2 9h2v1H2zM3 8h1v2H3z" fill="#e11d48"/></svg>',
    ship: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M5 1h2v2H5zM4 3h4v3H4zM3 6h6v3H3zM1 8h10v2H1zM0 10h3v2H0zM9 10h3v2H9z" fill="#00f0ff"/></svg>',
    pilot: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M3 2h6v2H3zM2 4h8v4H2zM3 8h6v2H3z" fill="#38bdf8"/><rect x="4" y="4" width="4" height="2" fill="#0369a1"/></svg>',
    hull: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M2 1h8v2H2zM1 3h10v5H1zM2 8h8v2H2zM4 10h4v2H4z" fill="#05ffa1"/><rect x="4" y="4" width="4" height="3" fill="#ffffff"/></svg>',
    freeze: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M5 0h2v12H5zM0 5h12v2H0zM2 2h2v2H2zM8 2h2v2H8zM2 8h2v2H2zM8 8h2v2H8z" fill="#00f0ff"/></svg>',
    lock: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M4 2h4v3H4z" fill="none" stroke="#ff4d4d" stroke-width="1.8"/><rect x="2" y="5" width="8" height="6" fill="#ff4d4d"/><rect x="5" y="7" width="2" height="2" fill="#030816"/></svg>',
    check: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M10 2L4 9 1 6l1.5-1.5L4 6l4.5-5.5z" fill="#05ffa1"/></svg>',
    coin: '<svg class="' + sClass + '" viewBox="0 0 12 12"><circle cx="6" cy="6" r="5" fill="#ffbe0b"/><rect x="5" y="3" width="2" height="6" fill="#ff3d00"/><path d="M4 2h4v1H4zM4 9h4v1H4z" fill="#fff"/></svg>',
    trophy: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M2 1h8v2H2zM1 3h10v3H9v2H7v1h2v1H3v-1h2V9H3V6H1z" fill="#ffd700"/><rect x="4" y="3" width="4" height="3" fill="#ffe600"/><rect x="0" y="3" width="1" height="2" fill="#ffd700"/><rect x="11" y="3" width="1" height="2" fill="#ffd700"/></svg>',
    chart: '<svg class="' + sClass + '" viewBox="0 0 12 12"><rect x="1" y="7" width="2" height="4" fill="#00f0ff"/><rect x="5" y="4" width="2" height="7" fill="#05ffa1"/><rect x="9" y="1" width="2" height="10" fill="#ffd700"/><line x1="0" y1="11" x2="12" y2="11" stroke="#64748b" stroke-width="1"/></svg>',
    medal_gold: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M4 0h4v3H4z" fill="#3b82f6"/><circle cx="6" cy="7" r="4.5" fill="#ffd700"/><circle cx="6" cy="7" r="3" fill="#f59e0b"/><rect x="5" y="5" width="2" height="4" fill="#ffffff"/></svg>',
    medal_silver: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M4 0h4v3H4z" fill="#3b82f6"/><circle cx="6" cy="7" r="4.5" fill="#cbd5e1"/><circle cx="6" cy="7" r="3" fill="#94a3b8"/><rect x="5" y="5" width="2" height="4" fill="#ffffff"/></svg>',
    medal_bronze: '<svg class="' + sClass + '" viewBox="0 0 12 12"><path d="M4 0h4v3H4z" fill="#3b82f6"/><circle cx="6" cy="7" r="4.5" fill="#cd7f32"/><circle cx="6" cy="7" r="3" fill="#b45309"/><rect x="5" y="5" width="2" height="4" fill="#ffffff"/></svg>'
  };
  return icons[name] || '';
}

export function getPixelFlagSvg(code = 'GLB') {
  const c = String(code).toUpperCase();
  const flags = {
    TUR: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect width="12" height="9" fill="#e11d48"/><path d="M4.2 2a2.4 2.4 0 100 5 1.9 1.9 0 110-3.8 2 2 0 010-1.2z" fill="#ffffff"/><polygon points="7.2,3.8 7.7,4.3 7.4,5 6.7,4.8 6.7,4.1" fill="#ffffff"/></svg>',
    USA: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect width="12" height="9" fill="#ffffff"/><rect y="0" width="12" height="1.8" fill="#e11d48"/><rect y="3.6" width="12" height="1.8" fill="#e11d48"/><rect y="7.2" width="12" height="1.8" fill="#e11d48"/><rect width="5" height="4.5" fill="#2563eb"/><rect x="1" y="1" width="1" height="1" fill="#fff"/><rect x="3" y="1" width="1" height="1" fill="#fff"/><rect x="2" y="2.5" width="1" height="1" fill="#fff"/></svg>',
    GER: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect y="0" width="12" height="3" fill="#0f172a"/><rect y="3" width="12" height="3" fill="#e11d48"/><rect y="6" width="12" height="3" fill="#ffd700"/></svg>',
    JPN: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect width="12" height="9" fill="#f8fafc"/><circle cx="6" cy="4.5" r="2.5" fill="#e11d48"/></svg>',
    GBR: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect width="12" height="9" fill="#1e3a8a"/><path d="M0 0l12 9M12 0L0 9" stroke="#ffffff" stroke-width="1.8"/><path d="M0 0l12 9M12 0L0 9" stroke="#e11d48" stroke-width="0.8"/><rect x="4.5" y="0" width="3" height="9" fill="#ffffff"/><rect x="0" y="3" width="12" height="3" fill="#ffffff"/><rect x="5.2" y="0" width="1.6" height="9" fill="#e11d48"/><rect x="0" y="3.7" width="12" height="1.6" fill="#e11d48"/></svg>',
    UK: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect width="12" height="9" fill="#1e3a8a"/><path d="M0 0l12 9M12 0L0 9" stroke="#ffffff" stroke-width="1.8"/><path d="M0 0l12 9M12 0L0 9" stroke="#e11d48" stroke-width="0.8"/><rect x="4.5" y="0" width="3" height="9" fill="#ffffff"/><rect x="0" y="3" width="12" height="3" fill="#ffffff"/><rect x="5.2" y="0" width="1.6" height="9" fill="#e11d48"/><rect x="0" y="3.7" width="12" height="1.6" fill="#e11d48"/></svg>',
    FRA: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect x="0" width="4" height="9" fill="#2563eb"/><rect x="4" width="4" height="9" fill="#ffffff"/><rect x="8" width="4" height="9" fill="#e11d48"/></svg>',
    AZE: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect y="0" width="12" height="3" fill="#0284c7"/><rect y="3" width="12" height="3" fill="#e11d48"/><rect y="6" width="12" height="3" fill="#16a34a"/><circle cx="6" cy="4.5" r="1.2" fill="#ffffff"/><circle cx="6.4" cy="4.5" r="0.9" fill="#e11d48"/></svg>',
    KOR: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect width="12" height="9" fill="#f8fafc"/><path d="M6 2.5a2 2 0 010 4 1 1 0 010-2 1 1 0 000-2z" fill="#e11d48"/><path d="M6 6.5a2 2 0 010-4 1 1 0 010 2 1 1 0 000 2z" fill="#2563eb"/></svg>',
    BRA: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect width="12" height="9" fill="#15803d"/><polygon points="6,1 11,4.5 6,8 1,4.5" fill="#facc15"/><circle cx="6" cy="4.5" r="1.8" fill="#1d4ed8"/></svg>',
    CAN: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect width="3" height="9" fill="#e11d48"/><rect x="3" width="6" height="9" fill="#ffffff"/><rect x="9" width="3" height="9" fill="#e11d48"/><polygon points="6,2 7,4 6.5,4 7.5,6 6.2,5.5 6.2,7 5.8,7 5.8,5.5 4.5,6 5.5,4 5,4" fill="#e11d48"/></svg>',
    ESP: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect y="0" width="12" height="2.2" fill="#e11d48"/><rect y="2.2" width="12" height="4.6" fill="#facc15"/><rect y="6.8" width="12" height="2.2" fill="#e11d48"/></svg>',
    ITA: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect x="0" width="4" height="9" fill="#15803d"/><rect x="4" width="4" height="9" fill="#ffffff"/><rect x="8" width="4" height="9" fill="#e11d48"/></svg>',
    NLD: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect y="0" width="12" height="3" fill="#e11d48"/><rect y="3" width="12" height="3" fill="#ffffff"/><rect y="6" width="12" height="3" fill="#1d4ed8"/></svg>',
    SWE: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect width="12" height="9" fill="#0284c7"/><rect x="3.5" y="0" width="1.8" height="9" fill="#facc15"/><rect x="0" y="3.6" width="12" height="1.8" fill="#facc15"/></svg>',
    AUS: '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect width="12" height="9" fill="#0f172a"/><rect width="5" height="4" fill="#1e3a8a"/><polygon points="2.5,0.5 3,3.5 1,1.5 4,1.5 2,3.5" fill="#fff"/><circle cx="9" cy="2" r="0.7" fill="#fff"/><circle cx="10" cy="4.5" r="0.7" fill="#fff"/><circle cx="8" cy="6" r="0.7" fill="#fff"/><circle cx="9.5" cy="7" r="0.7" fill="#fff"/></svg>'
  };
  return flags[c] || '<svg class="pixel-flag-svg" viewBox="0 0 12 9"><rect width="12" height="9" fill="#0f172a" stroke="#00f0ff" stroke-width="0.8"/><circle cx="6" cy="4.5" r="2.5" fill="none" stroke="#00f0ff" stroke-width="0.8"/><line x1="6" y1="2" x2="6" y2="7" stroke="#00f0ff" stroke-width="0.6"/><line x1="3.5" y1="4.5" x2="8.5" y2="4.5" stroke="#00f0ff" stroke-width="0.6"/></svg>';
}

function pixelPips(filled, total) {
  let html = '';
  for (let i = 0; i < total; i++) html += `<span class="px-star ${i < filled ? 'on' : ''}"></span>`;
  return html;
}


// === 8/16-BİT RETRO ARCADE OYUNCU GEMİ PİKSEL MOTORU ===
// === 8/16-BİT RETRO ARCADE OYUNCU GEMİ PİKSEL MOTORU ===
const PIXEL_PLAYER_SKINS = {
  // 1. SİBERPUNK: Klasik Vic Viper / Raiden tarzı sivri iğne burunlu, genişleyen delta kanatlı ve kanat ucu lazer namlulu saldırı jeti
  cyberpunk: {
    p: 2.8,
    palette: {
      1: '#070b19',
      2: '#00f0ff',
      3: '#ffffff',
      4: '#ff0077',
      5: '#0ea5e9',
      6: '#00f0ff'
    },
    rows: [
      [2, 0, 0, 0, 0, 0, 0], // y=0: Sivri iğne burun ucu
      [3, 0, 0, 0, 0, 0, 0], // y=1: Burun parlaması
      [1, 3, 0, 0, 0, 0, 0], // y=2: Kokpit tepe
      [1, 4, 2, 0, 0, 0, 0], // y=3: Kokpit neon kılıfı
      [1, 5, 4, 2, 0, 0, 0], // y=4: Kokpit tabanı
      [1, 5, 1, 2, 2, 0, 0], // y=5: Gövde & delta kanat kökü
      [1, 1, 5, 1, 2, 2, 4], // y=6: Delta kanat açılımı & kanat ucu namlu ucu
      [2, 1, 1, 5, 1, 2, 4], // y=7: Genişleyen delta kanatlar
      [2, 4, 1, 1, 5, 1, 2], // y=8: Dış kanat neon hattı
      [1, 4, 2, 1, 1, 5, 2], // y=9: Arka denge kanatçığı
      [0, 2, 1, 2, 0, 1, 2], // y=10: Kuyruk stabilizatörleri
      [0, 0, 2, 1, 6, 6, 0], // y=11: İkiz motor podları
      [0, 0, 0, 6, 6, 0, 0]  // y=12: İkiz itki çıkışı
    ]
  },
  // 2. GÜNEŞ FIRTINASI: Çift öne uzanan ağır plazma namlulu, masif omuz zırhlı ve geniş füzyon iticili ağır taarruz kruvazörü
  solar: {
    p: 2.8,
    palette: {
      1: '#1a0b04',
      2: '#ffbe0b',
      3: '#ffffff',
      4: '#ff3d00',
      5: '#d97706',
      6: '#ff9100'
    },
    rows: [
      [0, 0, 2, 0, 0, 0, 0], // y=0: İkiz öne fırlayan ağır plazma namluları (c=2)
      [4, 2, 3, 0, 0, 0, 0], // y=1: Namlu gövdesi ve ön ağır zırh koçbaşı
      [2, 2, 1, 2, 0, 0, 0], // y=2: Ön zırh plakası
      [3, 6, 2, 4, 2, 0, 0], // y=3: Ağır zırhlı vizör kokpit
      [1, 4, 6, 1, 2, 2, 0], // y=4: Genişleyen masif gövde
      [1, 5, 5, 1, 1, 2, 4], // y=5: Geniş omuz zırh blokları (c=6'ya kadar)
      [4, 5, 1, 5, 1, 1, 2], // y=6: Ağır silah istasyonları
      [2, 1, 5, 5, 5, 1, 2], // y=7: Masif yan kalkanlar
      [2, 4, 1, 5, 1, 1, 2], // y=8: Köşeli zırh panelleri
      [1, 4, 1, 1, 2, 2, 0], // y=9: Arka zırh sığınakları
      [1, 4, 1, 6, 6, 1, 0], // y=10: Geniş itici koruma kafesi
      [0, 1, 6, 6, 6, 0, 0], // y=11: Masif füzyon nozülü
      [0, 0, 6, 6, 0, 0, 0]  // y=12: Merkezi çekirdek alevi
    ]
  },
  // 3. ZEHİR NEON: Gövdenin önüne uzanan yırtıcı kıskaç bıçaklı (ileri açılı kanat), dar eşek arısı belli ve zehir iğneli avcı
  toxic: {
    p: 2.8,
    palette: {
      1: '#04140b',
      2: '#05ffa1',
      3: '#ffffff',
      4: '#7209b7',
      5: '#10b981',
      6: '#05ffa1'
    },
    rows: [
      [0, 0, 0, 0, 0, 2, 0], // y=0: Gövdeden İLERİ uzanan orak kıskaç uçları (c=5)
      [0, 0, 0, 0, 2, 4, 0], // y=1: İleri kanat bıçağı
      [2, 0, 0, 2, 1, 4, 0], // y=2: Merkez biyolojik iğne + orak kanat
      [2, 3, 0, 1, 5, 1, 2], // y=3: Böceksi asit kokpit gözleri
      [1, 4, 2, 1, 5, 1, 2], // y=4: Asit kanalları
      [1, 4, 2, 1, 1, 2, 0], // y=5: Daralan eşek arısı beli (wasp waist)
      [1, 5, 4, 1, 2, 0, 0], // y=6: Ultra ince orta gövde
      [1, 1, 5, 4, 1, 2, 0], // y=7: Arka sekonder iğne kanatçıkları
      [2, 1, 1, 5, 4, 1, 2], // y=8: Dış diken mahmuzları
      [0, 2, 1, 1, 5, 1, 2], // y=9: Zehir kesesi gövdesi
      [0, 0, 2, 1, 1, 2, 0], // y=10: Zehir iğnesi ucu
      [0, 0, 0, 6, 6, 0, 0], // y=11: Odaklanmış tekil iğne itici
      [0, 0, 0, 0, 6, 0, 0]  // y=12: Asit plazma iğne ucu
    ]
  },
  // 4. VORTEX NEBULA: Çift katamaran paralel gövdeli, ortası açık ve merkezde dönen mor yerçekimi tekillik çekirdekli girdap avcısı
  vortex: {
    p: 2.8,
    palette: {
      1: '#12041c',
      2: '#bf5af2',
      3: '#ffffff',
      4: '#38bdf8',
      5: '#7c3aed',
      6: '#e879f9'
    },
    rows: [
      [0, 0, 2, 0, 0, 0, 0], // y=0: İkiz paralel katamaran burunları (c=2)
      [0, 0, 3, 2, 0, 0, 0], // y=1: İkiz gövde sensör uçları
      [0, 2, 1, 4, 2, 0, 0], // y=2: Çift gövde kılıfları
      [0, 4, 3, 1, 2, 0, 0], // y=3: Çift ayrı kokpit vizörleri
      [2, 0, 1, 5, 1, 2, 0], // y=4: MERKEZİ BOŞLUK + Tekillik alanı başlangıcı
      [3, 2, 0, 1, 5, 1, 2], // y=5: MERKEZDE AÇIKTA DÖNEN TEKİLLİK ÇEKİRDEĞİ (c=0)
      [4, 3, 2, 1, 1, 5, 2], // y=6: Gövdeleri bağlayan yerçekimi kemeri
      [2, 4, 1, 1, 5, 1, 4], // y=7: Geniş dış yerçekimi nacelleri
      [0, 2, 1, 5, 1, 4, 2], // y=8: İkiz motor gövdeleri
      [0, 0, 2, 1, 5, 1, 2], // y=9: Motor gövdesi daralması
      [0, 0, 6, 1, 2, 2, 0], // y=10: İki ayrı gövdeden bağımsız çift motor çıkışı
      [0, 0, 6, 6, 0, 0, 0], // y=11: İkiz mor iyon nozülleri
      [0, 0, 0, 6, 0, 0, 0]  // y=12: İkiz plazma izi
    ]
  },
  // 5. HAYALET PLAZMA: Fiziksel gövdeden bağımsız havada asılı kuantum kristal şarapnelleri, hilal şeklinde spektral kanatları ve parlayan faz çekirdeği olan dünya dışı kuantum varlığı
  phantom: {
    p: 2.8,
    palette: {
      1: '#030712', // Hiçlik Siyahı (Void Black)
      2: '#38bdf8', // Kuantum Siyan
      3: '#ffffff', // Akkor Faz Beyazı
      4: '#c084fc', // Spektral Mor (Phase Shift)
      5: '#06b6d4', // Derin Kuantum
      6: '#a5f3fc'  // Işıltılı Ayaz (Frost White)
    },
    rows: [
      [3, 0, 0, 0, 0, 0, 0], // y=0: Havada asılı kuantum prizma zirvesi (Floating Apex Crystal)
      [3, 2, 0, 0, 0, 0, 0], // y=1: Prizma gövdesi
      [2, 0, 0, 0, 2, 4, 0], // y=2: BOŞLUK: Yanlarda havada asılı kuantum kristal şarapnelleri (c=4,5)
      [0, 0, 0, 2, 3, 2, 0], // y=3: Dış yüzen faz bıçakları, gövde ile sıfır temas!
      [3, 0, 2, 4, 1, 2, 0], // y=4: Merkez Faz Reaktör Yuvası + Yüzen Dış Kanatlar
      [3, 3, 1, 2, 0, 2, 4], // y=5: Akkor Kuantum Kalbi (c=0,1 beyaz akkor) + Geniş Hilal Bıçaklar (c=5,6)
      [2, 3, 1, 0, 0, 1, 2], // y=6: Enerji kırılma koridoru (Merkez kristal ile kanat arası boşluk!)
      [1, 2, 4, 1, 0, 2, 3], // y=7: Spektral hilal kıvrımı (Crescent Moon kavis)
      [0, 1, 2, 4, 1, 2, 0], // y=8: İçe kıvrılan kuantum faz kıskacı
      [0, 0, 1, 2, 4, 0, 0], // y=9: Alt spektral odaklama halkası
      [0, 0, 2, 3, 2, 0, 0], // y=10: Arka faz nozül halkaları (c=2,3)
      [0, 0, 6, 0, 6, 0, 0], // y=11: İkiz buz mavisi fısıltı kuantum iyon ışını
      [0, 0, 0, 6, 0, 0, 0]  // y=12: Merkez kuantum akışı
    ]
  },
  // 6. CHRONO APEX: Başının arkasında dönen kutsal Zaman Çarkı (Chrono Halo), zarif anka kanatları ve güneş meşaleli imparatorluk amiral gemisi
  chrono: {
    p: 2.8,
    palette: {
      1: '#1c1917', // Derin İmparatorluk Obsidyeni (Deep Royal Charcoal)
      2: '#ffd700', // Saf 24K Hükümdar Altını (Pure Imperial Gold)
      3: '#ffffff', // İlahi Elmas Beyazı (Celestial Diamond Glint)
      4: '#f59e0b', // Güneş Kehribarı / Temporal Hat (Warm Sun Amber)
      5: '#b45309', // Yanık Bronz / Zırh Gölgelendirmesi (Rich Bronze Shadow)
      6: '#fef08a'  // Açık Altın Parıltısı / Kokpit Camı (Radiant Pale Gold)
    },
    rows: [
      [3, 0, 0, 0, 0, 0, 0], // y=0: Elmas kesim zaman mızrağı ucu (x=6)
      [2, 3, 0, 0, 0, 0, 0], // y=1: Altın iğne burun
      [2, 1, 3, 0, 0, 0, 0], // y=2: Zırhlı omurga + elmas pah
      [3, 6, 2, 0, 0, 0, 3], // y=3: Kutsal Kronometre Kokpiti (c=0..2) + Kanat Ucu Mızrağı (c=6)
      [4, 3, 1, 2, 0, 3, 2], // y=4: Güneş Taşı Çekirdeği + Altın Ön Kanatçıklar (c=5,6)
      [2, 4, 1, 2, 3, 2, 0], // y=5: Zırhlı Gövde Kalkanları
      [1, 2, 4, 1, 2, 0, 0], // y=6: AERODİNAMİK DAR BEL (c=5,6 boşluk! Zarif ve estetik kavis)
      [2, 1, 2, 4, 1, 3, 0], // y=7: Ana Katedral Kanat Kökü Genişlemesi
      [4, 2, 1, 2, 4, 2, 3], // y=8: MAJESTİK TAM KANAT AÇIKLIĞI (c=6: jilet keskinliğinde altın elmas uç)
      [1, 4, 2, 1, 2, 5, 2], // y=9: Kademeli Anka Tüyü Kanat Bıçakları
      [2, 1, 5, 2, 1, 2, 0], // y=10: Arka Motor Kovanı & Aerodinamik Kademelenme
      [3, 6, 1, 0, 6, 3, 0], // y=11: ÜÇLÜ BAĞIMSIZ MOTOR NOZÜLLERİ (Merkez ve ayrık yan iticiler)
      [6, 3, 0, 0, 0, 6, 0]  // y=12: İyon Çıkış Alev Kanalları
    ]
  }
};

function getShipPixelSvg(skinId, size = 52) {
  const pSkin = PIXEL_PLAYER_SKINS[skinId] || PIXEL_PLAYER_SKINS.cyberpunk;
  const palette = pSkin.palette;
  const flameColors = {
    cyberpunk: '#00f0ff',
    solar: '#ff3d00',
    toxic: '#05ffa1',
    phantom: '#00e5ff',
    vortex: '#c084fc',
    chrono: '#ffd700'
  };
  const primaryGlows = {
    cyberpunk: '#00f0ff',
    solar: '#ffbe0b',
    toxic: '#05ffa1',
    phantom: '#38bdf8',
    vortex: '#bf5af2',
    chrono: '#ffd700'
  };
  const flameCol = flameColors[skinId] || '#00f0ff';
  const glowCol = primaryGlows[skinId] || '#00f0ff';

  let rects = '';
  pSkin.rows.forEach((row, y) => {
    const c0 = row[0];
    if (c0 && palette[c0]) {
      rects += `<rect x="6" y="${y}" width="1" height="1" fill="${palette[c0]}"/>`;
    }
    for (let c = 1; c < row.length; c++) {
      const val = row[c];
      if (val && palette[val]) {
        rects += `<rect x="${6 - c}" y="${y}" width="1" height="1" fill="${palette[val]}"/>`;
        rects += `<rect x="${6 + c}" y="${y}" width="1" height="1" fill="${palette[val]}"/>`;
      }
    }
  });

  // Her gemiye özel özgün itki motor ve alev mimarisi
  let customFlames = '';
  if (skinId === 'solar') {
    // Masif geniş füzyon alev bloğu
    customFlames = `
      <rect x="3" y="11" width="7" height="2" fill="#ff3d00" opacity="0.95"/>
      <rect x="4" y="12" width="5" height="1.5" fill="#ffbe0b"/>
      <rect x="5" y="13" width="3" height="1.5" fill="#ffffff"/>
    `;
  } else if (skinId === 'toxic') {
    // Odaklanmış sivri zehir iğnesi egzozu
    customFlames = `
      <rect x="5" y="11" width="3" height="1" fill="#05ffa1"/>
      <rect x="6" y="12" width="1" height="3" fill="#05ffa1" opacity="0.95"/>
      <rect x="6" y="12.5" width="1" height="1" fill="#ffffff"/>
    `;
  } else if (skinId === 'vortex') {
    // Çift katamaran gövdelerinden çıkan ikiz mor ion alevleri
    customFlames = `
      <rect x="3" y="11" width="2" height="2" fill="#c084fc" opacity="0.95"/>
      <rect x="7" y="11" width="2" height="2" fill="#c084fc" opacity="0.95"/>
      <rect x="3.5" y="12" width="1" height="1.5" fill="#ffffff"/>
      <rect x="7.5" y="12" width="1" height="1.5" fill="#ffffff"/>
    `;
  } else if (skinId === 'phantom') {
    // Kuantum Faz / Spektral Buzul Rezonansı: Havada asılı ikiz kristal plazma huzmeleri
    customFlames = `
      <rect x="4" y="11" width="1.5" height="2" fill="#a5f3fc" opacity="0.95"/>
      <rect x="7.5" y="11" width="1.5" height="2" fill="#a5f3fc" opacity="0.95"/>
      <rect x="4.25" y="12" width="1" height="2" fill="#38bdf8"/>
      <rect x="7.75" y="12" width="1" height="2" fill="#38bdf8"/>
      <rect x="4.5" y="12.5" width="0.5" height="1" fill="#ffffff"/>
      <rect x="8" y="12.5" width="0.5" height="1" fill="#ffffff"/>
    `;
  } else if (skinId === 'chrono') {
    // Üçlü Altın İmparatorluk Güneş İticileri: Merkezde kristal sarı/beyaz plazma ve yan nacellerde altın meşaleler
    customFlames = `
      <rect x="5.5" y="11" width="2" height="2" fill="#fef08a"/>
      <rect x="6" y="12" width="1" height="2.5" fill="#ffffff"/>
      <rect x="1.5" y="11" width="1" height="1.8" fill="#ffd700"/>
      <rect x="1.5" y="12.5" width="1" height="1" fill="#fef08a"/>
      <rect x="10.5" y="11" width="1" height="1.8" fill="#ffd700"/>
      <rect x="10.5" y="12.5" width="1" height="1" fill="#fef08a"/>
    `;
  } else {
    // Siberpunk: İkiz delta stabilizatör nozülleri
    customFlames = `
      <rect x="4" y="12" width="1" height="2" fill="#00f0ff" opacity="0.9"/>
      <rect x="8" y="12" width="1" height="2" fill="#00f0ff" opacity="0.9"/>
      <rect x="4" y="13" width="1" height="1" fill="#ffffff"/>
      <rect x="8" y="13" width="1" height="1" fill="#ffffff"/>
    `;
  }

  return `<svg viewBox="-1 -1 15 17" width="${size}" height="${size}" style="filter: drop-shadow(0 0 10px ${glowCol});">
    ${rects}
    ${customFlames}
  </svg>`;
}

class Game {
  constructor() {
    window.game = this;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.state = 'MENU'; // 'MENU', 'PLAYING', 'LEVEL_UP', 'GAME_OVER'

    this.particles = new ParticleSystem();
    this.chestVfx = new ChestVfxController({ sounds, vibrate, eventBus: EventBus });
    this.legendaryChestOverlay = this.chestVfx;
    this.currentSectorId = 'void';
    this.warpTimer = 0;
    
    // Çoklu Mod ve Skor Sistemi (Klasik Sefer Modu Varsayılan)
    this.currentMode = localStorage.getItem('neon_current_mode') || 'classic';
    this.highScores = {
      classic: parseInt(localStorage.getItem('neon_high_score_classic') || localStorage.getItem('neon_space_high_score') || '0', 10),
      storm: parseInt(localStorage.getItem('neon_high_score_storm') || '0', 10)
    };
    this.isNewRecordSet = false;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.updateHighScoreDisplay();

    this.screenShake = 0;
    this.barrierFlash = 0;
    this.grazePulse = 0;
    this._lastGrazeCalloutTime = 0;
    this.gameTime = 0; // Saniye cinsinden
    this.frames = 0;
    this.touchOffsetY = Number(localStorage.getItem('neon_touch_offset_y')) || -45;
    this.touchSensitivity = Number(localStorage.getItem('neon_touch_sens')) || 1.15;
    this.isMerchantActive = false;
    this.modalTransition = null;
    this.resumeRampTimer = 0;
    this.resumeRampDuration = 34;
    this.modalInputLockUntil = 0;

    // Oyuncu gemisi
    this.player = {
      x: this.width / 2,
      y: this.height * 0.8,
      targetX: this.width / 2,
      targetY: this.height * 0.8,
      radius: 16,
      visualRadius: 26,
      tilt: 0,
      maxHp: 100,
      hp: 100,
      shield: 0,
      maxShield: 40,
      shieldRegenTimer: 0,
      speed: 12,
      level: 1,
      xp: 0,
      nextXp: XP_CURVE.calcLevelXp(1), // 14 XP
      score: 0,
      magnetRange: 150,
      feverCharge: 0,
      isFever: false,
      feverTimer: 0,
      overchargeTimer: 0,
      elementalAuraTimer: 0,
      elementalAuraColor: '#00f0ff',
      vacuumTimer: 0,
      isStationary: false,
      stationaryTimer: 0,
      shootCooldown: 0,
      missileCooldown: 0,
      empCooldown: 0,
      tetherHitCooldown: 0,
      knockY: 0,
      droneAngle: 0,
      upgrades: {
        laser: 1,      // 1: Tekli, 2: Çift, 3: Üçlü, 4: Dörtlü, 5: Plazma
        fireRate: 1,   // Atış hızı çarpanı
        missiles: 0,   // Güdümlü füze sayısı
        drones: 0,     // Etrafta dönen koruyucu uydular
        emp: 0,        // Periyodik şok dalgası
        shield: 1,     // Kalkan kapasitesi
        magnet: 1,     // Kristal çekim gücü
        tesla: 0,      // Zincirleme yıldırım arkları
        hull: 0        // Gövde nanobot onarımı
      },
      evolutions: {
        vortexLaser: false,
        clusterMissiles: false,
        ionStorm: false,
        nanoBastion: false,
        cryoBlaster: false,
        orbitalSaws: false,
        supernova: false,
        doomsdayMatrix: false,
        hyperSaber: false,
        voidDrones: false
      },
      ionStormTimer: 0,
      dashCooldown: 0,
      isDashing: false,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: -1,
      afterimages: [],
      skinUltTick: 0,
      combatZone: 'rear'
    };

    // Yeni Sistem Değişkenleri
    this.temporalSlowTimer = 0;
    this.currentAnomaly = null;
    this.currentMiniQuest = null;
    this.nextMiniQuestTimer = 8;

    // Listeler & Efektler
    this.playerBullets = [];
    this.homingMissiles = [];
    this.enemies = [];
    if (swarmerPool) swarmerPool.releaseAll();
    this.nextSwarmTime = 18 + Math.random() * 6;
    this.dominoQueue = [];
    this.enemyProjectiles = [];
    this.gems = [];
    this.powerups = [];
    this.luckyChests = [];
    this.pendingChestRewards = [];
    this.supernovaOrbs = [];
    this.supernovaWells = [];
    this.supernovaTimer = 0;
    this.matrixChargeTimer = 0;
    this.tetheredEnemies = [];
    this.droneOverdriveTimer = 0;
    this.telegraphs = [];
    this.vortices = [];
    this.fireZones = [];
    this.currentBoss = null;
    this.introBossDefeated = false;
    this.introBossWarningTriggered = false;
    this.firstBossDefeated = false;
    this.bossDefeatedCount = 0;
    this.bossTimer = 0;
    this.intermissionEvents = {
      goldRush: false,
      merchantVisit: false,
      swarmStrike: false,
      cruiserRaid: false,
      hazardCore: false,
      eliteDuel: false
    };
    this.slowMoTimer = 0;
    this.whiteFlash = 0;
    this.activeEvent = null;
    this.nextEventTime = 45;

    // Pilot İstatistikleri
    this.pilotStats = this.loadPilotStats();

    // Geliştirici modu yalnız yerel derlemede. Mağaza AAB'sinde her zaman kapalı.
    if (import.meta.env.PROD) {
      this.devMode = false;
      try {
        localStorage.setItem('neon_dev_mode', 'false');
        const stored = parseInt(localStorage.getItem('neon_total_crystals') || '0', 10);
        if (!Number.isFinite(stored) || stored >= 999999999) {
          const prev = parseInt(localStorage.getItem('neon_pre_dev_crystals') || '0', 10);
          this.totalCrystals = Number.isFinite(prev) && prev < 999999999 ? prev : 0;
          localStorage.setItem('neon_total_crystals', String(this.totalCrystals));
          localStorage.removeItem('neon_pre_dev_crystals');
        } else {
          this.totalCrystals = stored;
        }
      } catch (e) {
        this.totalCrystals = parseInt(localStorage.getItem('neon_total_crystals') || '0', 10) || 0;
      }
      const devBox = document.getElementById('dev-mode-section');
      if (devBox) devBox.remove();
    } else {
      this.devMode = localStorage.getItem('neon_dev_mode') === 'true';
      if (this.devMode) {
        this.totalCrystals = 999999999;
      } else {
        this.totalCrystals = parseInt(localStorage.getItem('neon_total_crystals') || '0', 10);
      }
    }

    // Pilot Ustalık Ağacı (Mastery Tree)
    this.tabBtnTech = typeof tabBtnTech !== 'undefined' ? tabBtnTech : document.getElementById('tab-btn-tech');
    this.masteryTree = JSON.parse(localStorage.getItem('neon_mastery') || 'null') || {
      magnet: 0,    // Mıknatıs menzili +%10/lv (max 5)
      critDmg: 0,   // Kritik hasar +%8/lv (max 5)
      startShield: 0, // Başlangıç kalkan +10/lv (max 3)
      xpBonus: 0,   // XP kazancı +%10/lv (max 5)
      crystalBonus: 0, // Kristal kazancı +%12/lv (max 4)
      rerollStart: 0  // Başlangıç reroll hakkı +1/lv (max 2)
    };

    // 50 Kademeli Başarım Sistemi (10 Kategori x 5 Aşama - 4. ve 5. Usta/Efsane Kademeler Eklendi)
    this.trophies = JSON.parse(localStorage.getItem('neon_trophies') || '{}');
    this.trophyCategoryView = 'progressive';
    this.trophyDefs = [
      // 1. Düşman Avcısı (kill)
      { id: 'kill_1', category: 'kill', tier: 1, name: 'İlk Av', desc: 'Toplam 15 düşman yok et', icon: 'target', stat: 'totalKills', target: 15, reward: 15 },
      { id: 'kill_2', category: 'kill', tier: 2, name: 'Kozmik Avcı', desc: 'Toplam 120 düşman yok et', icon: 'sword', stat: 'totalKills', target: 120, reward: 35 },
      { id: 'kill_3', category: 'kill', tier: 3, name: 'Yıldız Katili', desc: 'Toplam 750 düşman yok et', icon: 'target', stat: 'totalKills', target: 750, reward: 80 },
      { id: 'kill_4', category: 'kill', tier: 4, name: 'Galaksi Kasırgası', desc: 'Toplam 2,500 düşman yok et', icon: 'sword', stat: 'totalKills', target: 2500, reward: 180 },
      { id: 'kill_5', category: 'kill', tier: 5, name: 'Hiçlik Yok Edici', desc: 'Toplam 8,000 düşman yok et', icon: 'crown', stat: 'totalKills', target: 8000, reward: 360 },

      // 2. Asteroit Kıran (asteroid)
      { id: 'asteroid_1', category: 'asteroid', tier: 1, name: 'Taş Kırıcı', desc: '50 asteroit parçala', icon: 'fire', stat: 'asteroidsDestroyed', target: 50, reward: 15 },
      { id: 'asteroid_2', category: 'asteroid', tier: 2, name: 'Meteor Yağmuru', desc: '350 asteroit parçala', icon: 'bomb', stat: 'asteroidsDestroyed', target: 350, reward: 35 },
      { id: 'asteroid_3', category: 'asteroid', tier: 3, name: 'Kuşak Temizleyici', desc: '1,800 asteroit parçala', icon: 'fire', stat: 'asteroidsDestroyed', target: 1800, reward: 80 },
      { id: 'asteroid_4', category: 'asteroid', tier: 4, name: 'Göktaşı Kıyameti', desc: '6,000 asteroit parçala', icon: 'bomb', stat: 'asteroidsDestroyed', target: 6000, reward: 180 },
      { id: 'asteroid_5', category: 'asteroid', tier: 5, name: 'Gezegen Parçalayıcı', desc: '18,000 asteroit parçala', icon: 'crown', stat: 'asteroidsDestroyed', target: 18000, reward: 380 },

      // 3. Boss Avcısı (boss)
      { id: 'boss_1', category: 'boss', tier: 1, name: 'Amiral Tehdidi', desc: 'İlk Amiral Boss\'unu yen', icon: 'skull', stat: 'bossesDefeated', target: 1, reward: 25 },
      { id: 'boss_2', category: 'boss', tier: 2, name: 'Filo Avcısı', desc: 'Toplam 8 Boss yok et', icon: 'skull', stat: 'bossesDefeated', target: 8, reward: 50 },
      { id: 'boss_3', category: 'boss', tier: 3, name: 'Kozmik Ecel', desc: 'Toplam 30 Boss yok et', icon: 'sword', stat: 'bossesDefeated', target: 30, reward: 120 },
      { id: 'boss_4', category: 'boss', tier: 4, name: 'Amiral Kabusu', desc: 'Toplam 80 Boss yok et', icon: 'skull', stat: 'bossesDefeated', target: 80, reward: 220 },
      { id: 'boss_5', category: 'boss', tier: 5, name: 'Kozmik Hükümdar', desc: 'Toplam 200 Boss yok et', icon: 'crown', stat: 'bossesDefeated', target: 200, reward: 400 },

      // 4. Kombo Ustası (combo)
      { id: 'combo_1', category: 'combo', tier: 1, name: 'Seri Darbe', desc: '15x kombo zincirine ulaş', icon: 'energy', stat: 'maxCombo', target: 15, reward: 20 },
      { id: 'combo_2', category: 'combo', tier: 2, name: 'Fırtına Ritmi', desc: '35x kombo zincirine ulaş', icon: 'energy', stat: 'maxCombo', target: 35, reward: 45 },
      { id: 'combo_3', category: 'combo', tier: 3, name: 'Apex Akışı', desc: '65x maksimum kombo zincirine ulaş', icon: 'energy', stat: 'maxCombo', target: 65, reward: 90 },
      { id: 'combo_4', category: 'combo', tier: 4, name: 'Kuantum Ritim', desc: '100x maksimum kombo zincirine ulaş', icon: 'energy', stat: 'maxCombo', target: 100, reward: 180 },
      { id: 'combo_5', category: 'combo', tier: 5, name: 'Işık Hızı Serisi', desc: '150x maksimum kombo zincirine ulaş', icon: 'crown', stat: 'maxCombo', target: 150, reward: 350 },

      // 5. Hayatta Kalma (survive)
      { id: 'survive_1', category: 'survive', tier: 1, name: 'Uçuş Başlangıcı', desc: 'Tek seferde 90 saniye (1.5 dk) hayatta kal', icon: 'speed', stat: 'maxTime', target: 90, reward: 20 },
      { id: 'survive_2', category: 'survive', tier: 2, name: 'Zaman Savaşçısı', desc: 'Tek seferde 240 saniye (4 dk) hayatta kal', icon: 'speed', stat: 'maxTime', target: 240, reward: 50 },
      { id: 'survive_3', category: 'survive', tier: 3, name: 'Sonsuz Direniş', desc: 'Tek seferde 420 saniye (7 dk) hayatta kal', icon: 'shield', stat: 'maxTime', target: 420, reward: 110 },
      { id: 'survive_4', category: 'survive', tier: 4, name: 'Demir İrade', desc: 'Tek seferde 660 saniye (11 dk) hayatta kal', icon: 'shield', stat: 'maxTime', target: 660, reward: 220 },
      { id: 'survive_5', category: 'survive', tier: 5, name: 'Kozmik Ölümsüz', desc: 'Tek seferde 900 saniye (15 dk) hayatta kal', icon: 'crown', stat: 'maxTime', target: 900, reward: 360 },

      // 6. Kristal Zengini (crystal)
      { id: 'crystal_1', category: 'crystal', tier: 1, name: 'Ganimet Avcısı', desc: 'Toplam 250 kristal topla', icon: 'crystal', stat: 'lifetimeCrystals', target: 250, reward: 20 },
      { id: 'crystal_2', category: 'crystal', tier: 2, name: 'Kozmik Madenci', desc: 'Toplam 2,500 kristal topla', icon: 'crystal', stat: 'lifetimeCrystals', target: 2500, reward: 50 },
      { id: 'crystal_3', category: 'crystal', tier: 3, name: 'Kristal Baronu', desc: 'Toplam 15,000 kristal topla', icon: 'crystal', stat: 'lifetimeCrystals', target: 15000, reward: 110 },
      { id: 'crystal_4', category: 'crystal', tier: 4, name: 'Elmas İmparatoru', desc: 'Toplam 50,000 kristal topla', icon: 'crystal', stat: 'lifetimeCrystals', target: 50000, reward: 220 },
      { id: 'crystal_5', category: 'crystal', tier: 5, name: 'Evrensel Hazine', desc: 'Toplam 150,000 kristal topla', icon: 'crown', stat: 'lifetimeCrystals', target: 150000, reward: 380 },

      // 7. Sıyırma / Graze Ası (graze)
      { id: 'graze_1', category: 'graze', tier: 1, name: 'Kıl Payı', desc: '25 kez mermi veya tehlike sıyır', icon: 'speed', stat: 'totalGraze', target: 25, reward: 20 },
      { id: 'graze_2', category: 'graze', tier: 2, name: 'Refleks Pilotu', desc: '120 kez tehlike sıyır', icon: 'speed', stat: 'totalGraze', target: 120, reward: 50 },
      { id: 'graze_3', category: 'graze', tier: 3, name: 'Gölge Hayalet', desc: '500 kez tehlike sıyır', icon: 'shield', stat: 'totalGraze', target: 500, reward: 110 },
      { id: 'graze_4', category: 'graze', tier: 4, name: 'Sonsuz Dansçı', desc: '1,500 kez tehlike sıyır', icon: 'speed', stat: 'totalGraze', target: 1500, reward: 220 },
      { id: 'graze_5', category: 'graze', tier: 5, name: 'Kuantum Hayalet', desc: '4,500 kez tehlike sıyır', icon: 'crown', stat: 'totalGraze', target: 4500, reward: 360 },

      // 8. Sefer Uçuşları (flight)
      { id: 'flight_1', category: 'flight', tier: 1, name: 'Acemi Kanatlar', desc: '5 uçuş seferine çık', icon: 'ship', stat: 'totalFlights', target: 5, reward: 15 },
      { id: 'flight_2', category: 'flight', tier: 2, name: 'Kıdemli Filo', desc: '25 uçuş seferine çık', icon: 'ship', stat: 'totalFlights', target: 25, reward: 40 },
      { id: 'flight_3', category: 'flight', tier: 3, name: 'Uzay Gazisi', desc: '80 uçuş seferine çık', icon: 'ship', stat: 'totalFlights', target: 80, reward: 90 },
      { id: 'flight_4', category: 'flight', tier: 4, name: 'Galaksi Kaşifi', desc: '200 uçuş seferine çık', icon: 'ship', stat: 'totalFlights', target: 200, reward: 180 },
      { id: 'flight_5', category: 'flight', tier: 5, name: 'Zaman Seyyahı', desc: '500 uçuş seferine çık', icon: 'crown', stat: 'totalFlights', target: 500, reward: 350 },

      // 9. Şanslı Uzay Sandığı (chest)
      { id: 'chest_1', category: 'chest', tier: 1, name: 'İlk Sandık', desc: '2 şanslı uzay sandığı aç', icon: 'gift', stat: 'totalChests', target: 2, reward: 20 },
      { id: 'chest_2', category: 'chest', tier: 2, name: 'Hazine Avcısı', desc: '10 şanslı uzay sandığı aç', icon: 'gift', stat: 'totalChests', target: 10, reward: 50 },
      { id: 'chest_3', category: 'chest', tier: 3, name: 'Kozmik Zenginlik', desc: '35 şanslı uzay sandığı aç', icon: 'gift', stat: 'totalChests', target: 35, reward: 110 },
      { id: 'chest_4', category: 'chest', tier: 4, name: 'Kadim Sandık Avcısı', desc: '80 şanslı uzay sandığı aç', icon: 'gift', stat: 'totalChests', target: 80, reward: 220 },
      { id: 'chest_5', category: 'chest', tier: 5, name: 'Gizemler Efendisi', desc: '180 şanslı uzay sandığı aç', icon: 'crown', stat: 'totalChests', target: 180, reward: 360 },

      // 10. Bomba Patlatıcı (bomb)
      { id: 'bomb_1', category: 'bomb', tier: 1, name: 'Fünye', desc: '10 bomba asteroit patlat', icon: 'bomb', stat: 'bombAsteroidsDestroyed', target: 10, reward: 15 },
      { id: 'bomb_2', category: 'bomb', tier: 2, name: 'Şok Dalgası', desc: '50 bomba asteroit patlat', icon: 'bomb', stat: 'bombAsteroidsDestroyed', target: 50, reward: 40 },
      { id: 'bomb_3', category: 'bomb', tier: 3, name: 'Süpernova Patlaması', desc: '200 bomba asteroit patlat', icon: 'fire', stat: 'bombAsteroidsDestroyed', target: 200, reward: 100 },
      { id: 'bomb_4', category: 'bomb', tier: 4, name: 'Atomik Patlama', desc: '600 bomba asteroit patlat', icon: 'bomb', stat: 'bombAsteroidsDestroyed', target: 600, reward: 200 },
      { id: 'bomb_5', category: 'bomb', tier: 5, name: 'Karadelik Çöküşü', desc: '1,800 bomba asteroit patlat', icon: 'crown', stat: 'bombAsteroidsDestroyed', target: 1800, reward: 350 }
    ];
    const trophyLadders = {
      kill: [25, 120, 500, 2500, 10000],
      asteroid: [50, 250, 1000, 4500, 20000],
      boss: [1, 5, 15, 45, 150],
      combo: [15, 30, 60, 100, 160],
      survive: [60, 120, 240, 480, 900],
      crystal: [500, 2000, 8000, 35000, 150000],
      graze: [30, 100, 350, 1200, 4000],
      flight: [5, 20, 60, 180, 500],
      chest: [2, 6, 18, 50, 150],
      bomb: [10, 35, 120, 400, 1500]
    };
    for (const def of this.trophyDefs) {
      const ladder = trophyLadders[def.category];
      if (ladder) def.target = ladder[(def.tier || 1) - 1];
      if (def.tier === 4) def.reward = Math.max(80, Math.round(def.reward * 1.2));
      if (def.tier === 5) def.reward = Math.max(150, Math.round(def.reward * 1.5));
    }
    this.sessionStats = { grazeCount: 0, deflectCount: 0, noDamageTimer: 0 };

    this.skins = {
      cyberpunk: {
        id: 'cyberpunk',
        name: 'SİBERPUNK',
        title: 'Dengeli Saldırı Jeti',
        primary: '#00f0ff', secondary: '#ff0077', cockpit: '#ff007f', flame: '#00f0ff',
        cost: SHIP_BALANCE.cyberpunk.cost,
        stats: { ...SHIP_BALANCE.cyberpunk.stats },
        dmgMult: SHIP_BALANCE.cyberpunk.dmgMult,
        shieldMult: SHIP_BALANCE.cyberpunk.shieldMult,
        speedMult: SHIP_BALANCE.cyberpunk.speedMult,
        magnetMult: SHIP_BALANCE.cyberpunk.magnetMult,
        perkTitle: 'AŞIRI İTKİ',
        perk: 'Mermi sıyırmada (graze) 2 sn boyunca +%25 seri atış hızı ve +%20 manevra kazanır.'
      },
      solar: {
        id: 'solar',
        name: 'GÜNEŞ FIRTINASI',
        title: 'Ağır Taarruz Jeti',
        primary: '#ffbe0b', secondary: '#ff5722', cockpit: '#ff9100', flame: '#ff3d00',
        cost: SHIP_BALANCE.solar.cost,
        stats: { ...SHIP_BALANCE.solar.stats },
        dmgMult: SHIP_BALANCE.solar.dmgMult,
        shieldMult: SHIP_BALANCE.solar.shieldMult,
        speedMult: SHIP_BALANCE.solar.speedMult,
        magnetMult: SHIP_BALANCE.solar.magnetMult,
        perkTitle: 'GÜNEŞ PATLAMASI',
        perk: 'Her 8 atışta bir alanı yakan ağır plazma bombası fırlatır.'
      },
      toxic: {
        id: 'toxic',
        name: 'ZEHİR NEON',
        title: 'Gözcü & Hasatçı',
        primary: '#05ffa1', secondary: '#7209b7', cockpit: '#b5179e', flame: '#05ffa1',
        cost: SHIP_BALANCE.toxic.cost,
        stats: { ...SHIP_BALANCE.toxic.stats },
        dmgMult: SHIP_BALANCE.toxic.dmgMult,
        shieldMult: SHIP_BALANCE.toxic.shieldMult,
        speedMult: SHIP_BALANCE.toxic.speedMult,
        magnetMult: SHIP_BALANCE.toxic.magnetMult,
        perkTitle: 'KOROZİF BİYO-KONİ',
        perk: '+%65 kristal çekim menzili ve önünde düşmanları eriten korozif biyo-asit konisi saçar.'
      },
      phantom: {
        id: 'phantom',
        name: 'HAYALET PLAZMA',
        title: 'Kuantum Savunma Jeti',
        primary: '#e0f7fa', secondary: '#00e5ff', cockpit: '#80deea', flame: '#00e5ff',
        cost: SHIP_BALANCE.phantom.cost,
        stats: { ...SHIP_BALANCE.phantom.stats },
        dmgMult: SHIP_BALANCE.phantom.dmgMult,
        shieldMult: SHIP_BALANCE.phantom.shieldMult,
        speedMult: SHIP_BALANCE.phantom.speedMult,
        magnetMult: SHIP_BALANCE.phantom.magnetMult,
        perkTitle: 'FAZ KALKANI',
        perk: 'Darbe aldığında 1.1 sn kuantum fazına geçerek mutlak hasarsızlık kazanır (12 sn dolum).'
      },
      vortex: {
        id: 'vortex',
        name: 'VORTEX NEBULA',
        title: 'Kozmik Girdap Avcısı',
        primary: '#bf5af2', secondary: '#38bdf8', cockpit: '#f0abfc', flame: '#c084fc',
        cost: SHIP_BALANCE.vortex.cost,
        stats: { ...SHIP_BALANCE.vortex.stats },
        dmgMult: SHIP_BALANCE.vortex.dmgMult,
        shieldMult: SHIP_BALANCE.vortex.shieldMult,
        speedMult: SHIP_BALANCE.vortex.speedMult,
        magnetMult: SHIP_BALANCE.vortex.magnetMult,
        perkTitle: 'GİRDAP ÇEKİMİ',
        perk: 'Her 7.5 sn düşmanları ve kristalleri merkeze çeken yerçekimi tekilliği açar.'
      },
      chrono: {
        id: 'chrono',
        name: 'CHRONO APEX',
        title: 'Altın Zaman Kruvazörü',
        primary: '#ffd700', secondary: '#ffffff', cockpit: '#fef08a', flame: '#ffbe0b',
        cost: SHIP_BALANCE.chrono.cost,
        stats: { ...SHIP_BALANCE.chrono.stats },
        dmgMult: SHIP_BALANCE.chrono.dmgMult,
        shieldMult: SHIP_BALANCE.chrono.shieldMult,
        speedMult: SHIP_BALANCE.chrono.speedMult,
        magnetMult: SHIP_BALANCE.chrono.magnetMult,
        perkTitle: 'KRONO SÜPERNOVA (APEX)',
        perk: '+%55 Üstün Hasar! Sekmeli 3 altın testere çakramı atar ve her 8 sn tüm sahayı 1.3 sn dondurur.'
      }
    };
    this.skinOrder = ['cyberpunk', 'solar', 'toxic', 'vortex', 'phantom', 'chrono'];
    this.unlockedSkins = JSON.parse(localStorage.getItem('neon_unlocked_skins') || '["cyberpunk"]');
    this.currentSkinId = localStorage.getItem('neon_equipped_skin') || 'cyberpunk';
    this.menuSkinIndex = this.skinOrder.indexOf(this.currentSkinId);
    if (this.menuSkinIndex === -1) this.menuSkinIndex = 0;

    this.techUpgrades = this.loadTechUpgrades();
    this.activeArchetype = localStorage.getItem('neon_flight_archetype') || 'interceptor';
    if (this.activeArchetype === 'blaze') {
      this.activeArchetype = 'interceptor';
      localStorage.setItem('neon_flight_archetype', 'interceptor');
    }
    this.pilots = {
      interceptor: {
        id: 'interceptor',
        name: 'VEGA',
        cost: 0,
        abilityName: 'KLASİK UÇUŞ',
        cooldown: 0,
        color: '#00f0ff',
        desc: 'Klasik Uçuş: +%12 Hız ve +%15 Seri Ateş ile çevik saf manevra',
        icon: '<svg class="pixel-icon pixel-icon-sm" viewBox="0 0 10 10"><path d="M5 1c0 2-2 2.5-2 4.5 0 1.5 1 2.5 2 2.5s2-1 2-2.5C7 3.5 5 3 5 1z" fill="#00f0ff"/></svg>'
      },
      dreadnought: {
        id: 'dreadnought',
        name: 'TITAN',
        cost: 1400,
        abilityName: 'ÇİFT KALKAN',
        cooldown: 30 * 60, // 30s
        color: '#ffbe0b',
        desc: 'Çift Kalkan: Kalkanı yeniler & 5 sn hasarı yarıya indirir',
        icon: '<svg class="pixel-icon pixel-icon-sm" viewBox="0 0 10 10"><path d="M1 2h8v3c0 2.5-4 4-4 4s-4-1.5-4-4V2z" fill="#ffbe0b"/></svg>'
      },
      technician: {
        id: 'technician',
        name: 'NOVA',
        cost: 2600,
        abilityName: 'KARA DELİK',
        cooldown: 20 * 60, // 20s
        color: '#d946ef',
        desc: 'Kara Delik Mıknatısı: Tüm kristalleri çeker & şok dalgası saçar',
        icon: '<svg class="pixel-icon pixel-icon-sm" viewBox="0 0 10 10"><circle cx="5" cy="5" r="3" fill="#d946ef"/><rect x="0" y="4" width="3" height="2" fill="#d946ef"/><rect x="7" y="4" width="3" height="2" fill="#d946ef"/></svg>'
      }
    };
    this.unlockedPilots = (JSON.parse(localStorage.getItem('neon_unlocked_pilots') || '["interceptor"]')).filter(p => p !== 'blaze');
    if (!this.unlockedPilots.includes(this.activeArchetype)) {
      this.unlockedPilots.push(this.activeArchetype);
      localStorage.setItem('neon_unlocked_pilots', JSON.stringify(this.unlockedPilots));
    }
    this.isOverloadProtocol = localStorage.getItem('neon_overload_protocol') === 'true';

    // Kalıcı Hangar Dronları Sistemi
    this.hangarDrones = {
      striker: {
        id: 'striker',
        name: 'VURUCU DRONE',
        desc: 'En yakın düşmana kesintisiz lazer ateşi açar',
        cost: 250,
        unlocked: false,
        baseDmg: 8,
        color: '#00f0ff',
        type: 'laser'
      },
      missile: {
        id: 'missile',
        name: 'ROKETÇİ DRONE',
        desc: '3.5 saniyede bir düşmanlara güdümlü mini roket fırlatır',
        cost: 1500,
        unlocked: false,
        baseDmg: 28,
        color: '#ffbe0b',
        type: 'missile'
      },
      medic: {
        id: 'medic',
        name: 'TAMİRCİ DRONE',
        desc: '8 saniyede bir +6 kalkan onarır ve destek ateşi açar',
        cost: 2600,
        unlocked: false,
        baseDmg: 5,
        color: '#05ffa1',
        type: 'repair'
      },
      tesla: {
        id: 'tesla',
        name: 'TESLA ARK DRONU',
        desc: '3.2 saniyede bir en yakın 3 düşmana zincirleme elektrik yıldırımı saçar',
        cost: 3200,
        unlocked: false,
        baseDmg: 24,
        color: '#bf5af2',
        type: 'tesla'
      },
      clone: {
        id: 'clone',
        name: 'MİKRO KLON PET',
        desc: 'Gemiyle kol kola uçar ve sürekli ikiz plazma destek ateşi açar',
        cost: 4800,
        unlocked: false,
        baseDmg: 16,
        color: '#00f0ff',
        type: 'clone'
      },
      twin: {
        id: 'twin',
        name: 'İKİZ VURUCU',
        desc: 'Vurucu dronla aynı lazer. Yalnızca 3 reklamla açılır.',
        cost: 0,
        adsRequired: 3,
        unlocked: false,
        baseDmg: 8,
        color: '#00f0ff',
        type: 'laser'
      }
    };
    this.droneLevels = JSON.parse(localStorage.getItem('neon_drone_levels') || '{"striker":0,"missile":0,"medic":0,"tesla":0,"clone":0}');
    this.equippedDroneId = localStorage.getItem('neon_equipped_drone') || null;
    if (this.equippedDroneId === 'striker' && (!this.droneLevels.striker || !localStorage.getItem('neon_drone_striker_bought'))) {
      this.equippedDroneId = null;
      if (this.droneLevels.striker) this.droneLevels.striker = 0;
      localStorage.setItem('neon_drone_levels', JSON.stringify(this.droneLevels));
      localStorage.removeItem('neon_equipped_drone');
    }

    // Kozmetik Motor İzleri Koleksiyonu (Engine Trails)
    this.trails = {
      default: { id: 'default', name: 'Standart İyon', cost: 0, unlocked: true, color: '#00f0ff', type: 'ion', desc: 'Standart neon iyon itki hattı' },
      flame: { id: 'flame', name: 'Kızıl Alev', cost: 800, unlocked: false, color: '#ff3d00', type: 'fire', desc: 'Akkor sıcak plazma kıvılcımları saçar' },
      electric: { id: 'electric', name: 'Yıldırım Arkı', cost: 1300, unlocked: false, color: '#bf5af2', type: 'spark', desc: 'Arkasında mor elektro arklar bırakır' },
      toxic: { id: 'toxic', name: 'Zehir Közü', cost: 1800, unlocked: false, color: '#05ffa1', type: 'acid', desc: 'Neon zümrüt asit közleri saçar' },
      rainbow: { id: 'rainbow', name: 'Gökkuşağı Neon', cost: 2400, unlocked: false, color: '#ffd700', type: 'rainbow', desc: 'Sürekli renk değiştiren prizmatik iz' },
      supernova: { id: 'supernova', name: 'Süpernova Tacı', cost: 3200, unlocked: false, color: '#ffbe0b', type: 'fire', desc: 'Akkor altın dev yıldız parlaması saçar' },
      void: { id: 'void', name: 'Hiper Uzay', cost: 4200, unlocked: false, color: '#38bdf8', type: 'spark', desc: 'Işık hızında takyon siber izleri bırakır' },
      spark: { id: 'spark', name: 'Kızıl Kıvılcım', cost: 0, adsRequired: 3, unlocked: false, color: '#ff3d00', type: 'fire', desc: 'Kızıl alevle aynı akkor iz. 3 reklamla açılır.' }
    };
    this.unlockedTrails = JSON.parse(localStorage.getItem('neon_unlocked_trails') || '["default"]');
    this.equippedTrailId = localStorage.getItem('neon_equipped_trail') || 'default';

    this.bossWarningTimer = 0;
    this.launching = false;
    this.launchProgress = 0;

    // Dalga & Zorluk
    this.wave = 1;
    this.spawnTimer = 0;
    this.bossTimer = 0;

    // 38 Seviyeli Sefer (Campaign Stages) Sistemi
    this.unlockedLevel = parseInt(localStorage.getItem('neon_unlocked_level') || '1', 10);
    this.selectedLevel = parseInt(localStorage.getItem('neon_selected_level') || '1', 10);
    this.levelStars = JSON.parse(localStorage.getItem('neon_level_stars') || '{}');
    this.levelBossSpawned = false;
    this.levelBossWarningTriggered = false;
    this.currentLevelBoss = null;
    this.bossArenaActive = false;

    this.initCanvas();
    this.initEvents();
    this.initSettingsModal();
    this.initJuiceMicroInteractions();
    applyTranslationsToDOM();
    this.updateCrystalsDisplay();
    this.renderHangarSkins();
    this.dailyMissions = null;
    this.initMissions();
    this.updateTrophiesBadge();
    this.updatePilotRankDisplay();
    this.updateMenuShipPreview();
    this.runInMemory = false;
    this.runSkinId = null;
    this.pendingResume = null;
    this.refreshContinueButton();
    this.checkDailyReward();
    this.updateHighScoreDisplay();
    this.updateLevelDisplay();
    this.checkFirstTimeWelcome();
    this.checkAppUpdate();
  }

  checkAppUpdate(options = {}) {
    checkAppUpdate(this, options);
  }

    checkFirstTimeWelcome() {
    const flights = (this.pilotStats && this.pilotStats.totalFlights) || parseInt(localStorage.getItem('neon_games_played') || '0', 10);
    // Sıfır Sürtünmeli İlk Giriş (Flight 0): Uçuş yapılmadan önce pop-up gösterilmez.
    if (flights === 0) return;
    if (localStorage.getItem('neon_welcome_claimed') === 'true') return;
    const modal = document.getElementById('welcome-pilot-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    const startBtn = document.getElementById('btn-start-ftue');
    if (startBtn) {
      const launchText = startBtn.querySelector('.launch-text') || startBtn;
      launchText.textContent = t('btn_claim_and_hangar') || 'ÖDÜLÜ AL & HANGARA GİT';
      startBtn.onclick = () => {
        sounds.init();
        sounds.playPowerup();
        vibrate.success();
        modal.classList.add('hidden');
        localStorage.setItem('neon_welcome_claimed', 'true');
        this.totalCrystals = (this.totalCrystals || 0) + 500;
        localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
        this.updateCrystalsDisplay();
        this.showToast('+500 Hoş Geldin Kristali Eklendi!', '#00f0ff');
        this.openHangar();
        this.switchHangarTab('tech');
      };
    }
  }

  initCanvas() {
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2.5);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    canvas.width = Math.round(this.width * dpr);
    canvas.height = Math.round(this.height * dpr);
    canvas.style.width = this.width + 'px';
    canvas.style.height = this.height + 'px';
    if (ctx) {
      if (ctx.resetTransform) ctx.resetTransform();
      else ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = false;
      if (typeof ctx.webkitImageSmoothingEnabled !== 'undefined') {
        ctx.webkitImageSmoothingEnabled = false;
      }
    }
    this.particles.initStars(this.width, this.height);
    this.particles.setSector(this.currentSectorId || 'void', this.width, this.height);
    if (this.chestVfx && typeof this.chestVfx.resize === 'function') {
      this.chestVfx.resize(this.width, this.height);
    }
  }

  initEvents() {
    // SADECE KAYDIRMA İLE KONTROL (Dokunarak ani yer değiştirme IPTAL EDİLDİ)
    let isDragging = false;
    let activePointerId = null;
    this.activeTouchId = null;
    let lastX = 0;
    let lastY = 0;
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;

    const isHudButtonTarget = (target) => {
      if (!target || !target.closest) return false;
      return Boolean(target.closest('#btn-ultimate, #btn-ability, #btn-pilot-skill, #btn-pause, .hud-action-btn'));
    };

    const handleDragStart = (pointerId, clientX, clientY, target = null) => {
      if (isHudButtonTarget(target)) return;
      sounds.init();
      if (this.state !== 'PLAYING') return;

      // Çift Dokunma ile Ani Kaçış Atılımı (Double-Tap Dash)
      const now = Date.now();
      if (now - lastTapTime < 280 && Math.hypot(clientX - lastTapX, clientY - lastTapY) < 45) {
        if (this.triggerDash) {
          this.triggerDash();
        }
        lastTapTime = 0;
      } else {
        lastTapTime = now;
        lastTapX = clientX;
        lastTapY = clientY;
      }

      if (isDragging && activePointerId !== null) return;
      isDragging = true;
      activePointerId = pointerId;
      this.activeTouchId = pointerId;
      lastX = clientX;
      lastY = clientY;

      // Kesinlikle ani yer atlama yok — Tamamen göreceli delta (smooth relative movement)
      if (this.player) {
        this.player.targetX = this.player.x;
        this.player.targetY = this.player.y;
      }
    };

    const handleDragMove = (pointerId, clientX, clientY) => {
      if (!isDragging || this.state !== 'PLAYING') return;
      if (activePointerId !== null && pointerId !== activePointerId) return;

      const rect = (canvas && canvas.getBoundingClientRect) ? canvas.getBoundingClientRect() : { width: this.width, height: this.height };
      const scaleX = rect.width ? (this.width / rect.width) : 1;
      const scaleY = rect.height ? (this.height / rect.height) : 1;
      const slowRatio = (this.player.cryoSlowTimer > 0) ? 0.65 : 1.0;
      const sens = this.touchSensitivity || 1.15;
      const deltaX = (clientX - lastX) * scaleX * slowRatio * sens;
      const deltaY = (clientY - lastY) * scaleY * slowRatio * sens;
      lastX = clientX;
      lastY = clientY;

      // Genişletilmiş hareket alanı: jet tüm ekranda serbest ve çevik manevra yapar
      this.player.targetX = Math.max(16, Math.min(this.width - 16, this.player.targetX + deltaX));
      const minY = Math.max(36, this.height * 0.38);
      this.player.targetY = Math.max(minY, Math.min(this.height - 36, this.player.targetY + deltaY));
      if (this.dismissTutorial) this.dismissTutorial();
    };

    const handleDragEnd = (pointerId) => {
      if (activePointerId === null || pointerId === activePointerId) {
        isDragging = false;
        activePointerId = null;
        this.activeTouchId = null;
      }
    };

    this.cancelDrag = () => {
      isDragging = false;
      activePointerId = null;
      this.activeTouchId = null;
    };

    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return; // Touch events handled explicitly via activeTouchId below
      if (this.chestVfx && this.chestVfx.active && this.state === 'LUCKY_CHEST') {
        const tgt = e.target;
        const isActionBtn = tgt && tgt.closest && (tgt.closest('#btn-claim-chest') || tgt.closest('#btn-ad-chest-all') || tgt.closest('.upgrade-item-card'));
        if (!isActionBtn) {
          this.handleChestVfxTap(typeof performance !== 'undefined' ? performance.now() : Date.now());
          return;
        }
      }
      handleDragStart(e.pointerId, e.clientX, e.clientY, e.target);
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      handleDragMove(e.pointerId, e.clientX, e.clientY);
    });

    window.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') return;
      handleDragEnd(e.pointerId);
    });

    window.addEventListener('pointercancel', (e) => {
      if (e.pointerType === 'touch') return;
      handleDragEnd(e.pointerId);
    });

    if (luckyChestModal) {
      const handleChestModalTap = (e) => {
        if (this.chestVfx && this.chestVfx.active && this.state === 'LUCKY_CHEST') {
          const tgt = e.target;
          const isActionBtn = tgt && tgt.closest && (tgt.closest('#btn-claim-chest') || tgt.closest('#btn-ad-chest-all') || tgt.closest('.upgrade-item-card'));
          if (!isActionBtn) {
            if (e.cancelable && e.type === 'touchstart') e.preventDefault();
            this.handleChestVfxTap(typeof performance !== 'undefined' ? performance.now() : Date.now());
          }
        }
      };
      luckyChestModal.addEventListener('touchstart', handleChestModalTap, { passive: false });
      luckyChestModal.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') return;
        handleChestModalTap(e);
      });
      luckyChestModal.addEventListener('click', (e) => {
        if (e.pointerType === 'mouse' || !e.pointerType) {
          handleChestModalTap(e);
        }
      });
    }

    // Mobil çoklu dokunuş (Multi-Touch) yönetimi: Sadece ilk hareket parmağını (activeTouchId) takip et
    canvas.addEventListener('touchstart', (e) => {
      if (this.chestVfx && this.chestVfx.active && this.state === 'LUCKY_CHEST') {
        if (e.cancelable) e.preventDefault();
        this.handleChestVfxTap(typeof performance !== 'undefined' ? performance.now() : Date.now());
        return;
      }
      if (this.state === 'PLAYING' && e.cancelable) e.preventDefault();
      if (!e.changedTouches) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (isHudButtonTarget(t.target)) continue;
        if (this.activeTouchId === null) {
          handleDragStart(t.identifier, t.clientX, t.clientY, t.target);
          break;
        }
      }
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => {
      if (this.state === 'PLAYING' && e.cancelable) e.preventDefault();
      if (!e.changedTouches) return;
      if (this.activeTouchId === null && this.state === 'PLAYING' && e.changedTouches.length > 0) {
        const firstTouch = e.changedTouches[0];
        if (!isHudButtonTarget(firstTouch.target)) {
          handleDragStart(firstTouch.identifier, firstTouch.clientX, firstTouch.clientY, firstTouch.target);
        }
      }
      if (this.activeTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === this.activeTouchId) {
          handleDragMove(t.identifier, t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    const onTouchEndOrCancel = (e) => {
      if (this.activeTouchId === null || !e.changedTouches) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === this.activeTouchId) {
          handleDragEnd(t.identifier);
          break;
        }
      }
    };
    canvas.addEventListener('touchend', onTouchEndOrCancel, { passive: false });
    canvas.addEventListener('touchcancel', onTouchEndOrCancel, { passive: false });

    // Telefon kilitlendiğinde veya arka plana geçtiğinde oyunu ve sesi otomatik duraklat
    const handleAppBackground = () => {
      if (sounds.pauseAudio) sounds.pauseAudio();
      else sounds.stopBGM();
      if (this.cancelDrag) this.cancelDrag();
      if (this.modalTransition && this.state === 'PLAYING') {
        const pendingType = this.modalTransition.type;
        this.modalTransition = null;
        this.completeModalTransition(pendingType);
        return;
      }
      if (this.state === 'PLAYING') {
        this.pauseGame();
      }
      try {
        localStorage.setItem('neon_last_active_time', Date.now().toString());
        if (this.unlockedLevel >= 2 || (this.pilotStats && this.pilotStats.totalFlights >= 1)) {
          notifications.scheduleRetentionNotifications();
        }
      } catch (e) {}
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        handleAppBackground();
      } else {
        if (this.state === 'PLAYING' || this.state === 'MERCHANT' || this.state === 'LEVEL_UP' || this.state === 'LUCKY_CHEST') {
          if (sounds.resumeAudio) sounds.resumeAudio();
          sounds.startBGM();
        } else if (this.state === 'MENU') {
          this.checkOfflineEarnings();
          this.checkAppUpdate();
        }
      }
    });

    window.addEventListener('blur', () => {
      handleAppBackground();
    });

    window.addEventListener('pagehide', () => {
      this.writeSuspendSnapshot();
      try {
        localStorage.setItem('neon_last_active_time', Date.now().toString());
        if (this.unlockedLevel >= 2 || (this.pilotStats && this.pilotStats.totalFlights >= 1)) {
          notifications.scheduleRetentionNotifications();
        }
      } catch (e) {}
    });

    if (window.Capacitor?.Plugins?.App) {
      try {
        window.Capacitor.Plugins.App.addListener('appStateChange', (state) => {
          if (!state.isActive) {
            handleAppBackground();
          } else {
            if (this.state === 'PLAYING' || this.state === 'MERCHANT' || this.state === 'LEVEL_UP' || this.state === 'LUCKY_CHEST') {
              if (sounds.resumeAudio) sounds.resumeAudio();
              sounds.startBGM();
            } else if (this.state === 'MENU') {
              this.checkOfflineEarnings();
              this.checkAppUpdate();
            }
          }
        });
      } catch (err) {}
    }

    // Klavye Desteği (Masaüstü Testi İçin)
    this.keys = {};
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    // Mobil / Telefon Geri Tuşu (Android Hardware/Gesture Back Button & Popstate) Çakışma Önleyici
    const handlePhoneBack = (e) => {
      const splashEl = document.getElementById('splash-screen');
      if (splashEl && !splashEl.classList.contains('hidden')) {
        if (e && e.preventDefault) e.preventDefault();
        if (window.dismissSplashScreen) window.dismissSplashScreen();
        return;
      }

      if (this.modalTransition) {
        if (e && e.preventDefault) e.preventDefault();
        return;
      }

      const lbProfileModal = document.getElementById('lb-profile-modal');
      if (lbProfileModal && !lbProfileModal.classList.contains('hidden')) {
        if (e && e.preventDefault) e.preventDefault();
        this.closeProfileModal(true);
        return;
      }

      const settingsModal = document.getElementById('settings-modal');
      const privacyModal = document.getElementById('privacy-modal');
      const leaderboardModal = document.getElementById('leaderboard-modal');
      const luckyWheelModal = document.getElementById('lucky-wheel-modal');
      const saveCodeModal = document.getElementById('save-code-modal');

      if (saveCodeModal && !saveCodeModal.classList.contains('hidden')) {
        if (e && e.preventDefault) e.preventDefault();
        saveCodeModal.classList.add('hidden');
        return;
      }

      if (privacyModal && !privacyModal.classList.contains('hidden')) {
        if (e && e.preventDefault) e.preventDefault();
        privacyModal.classList.add('hidden');
        return;
      }

      if (settingsModal && !settingsModal.classList.contains('hidden')) {
        if (e && e.preventDefault) e.preventDefault();
        settingsModal.classList.add('hidden');
        if (pauseModal) pauseModal.style.pointerEvents = '';
        return;
      }

      if (luckyChestModal && !luckyChestModal.classList.contains('hidden')) {
        if (e && e.preventDefault) e.preventDefault();
        if (performance.now() < (this.modalInputLockUntil || 0)) {
          try { history.pushState({ modal: 'lucky_chest' }, ''); } catch (err) {}
          return;
        }
        this.claimLuckyChest(true);
        return;
      }

      if (this.state === 'LEVEL_UP' || this.state === 'ROUTE_SELECT') {
        if (e && e.preventDefault) e.preventDefault();
        return;
      }

      if ((merchantModal && !merchantModal.classList.contains('hidden')) || this.state === 'MERCHANT' || this.isMerchantActive) {
        if (e && e.preventDefault) e.preventDefault();
        if (performance.now() < (this.modalInputLockUntil || 0)) {
          try { history.pushState({ modal: 'merchant' }, ''); } catch (err) {}
          return;
        }
        this.closeMerchant(true);
        return;
      }

      const openModals = [
        dailyRewardModal,
        missionsModal,
        statsModal,
        hangarModal,
        levelSelectModal,
        luckyWheelModal,
        leaderboardModal,
        pauseModal
      ].filter(m => m && !m.classList.contains('hidden'));

      if (openModals.length > 0) {
        if (e && e.preventDefault) e.preventDefault();
        openModals.forEach(m => m.classList.add('hidden'));
        if (this.state === 'PAUSED') {
          this.resumeGame();
        }
        return;
      }

      if (gameoverModal && !gameoverModal.classList.contains('hidden')) {
        if (e && e.preventDefault) e.preventDefault();
        gameoverModal.classList.add('hidden');
        this.state = 'MENU';
        if (startScreen) startScreen.classList.remove('hidden');
        hud.classList.add('hidden');
        this.maybeOfferMenuInterstitial();
        return;
      }

      if (levelCompleteModal && !levelCompleteModal.classList.contains('hidden')) {
        if (e && e.preventDefault) e.preventDefault();
        levelCompleteModal.classList.add('hidden');
        this.state = 'MENU';
        if (startScreen) startScreen.classList.remove('hidden');
        hud.classList.add('hidden');
        return;
      }

      if (this.state === 'PLAYING' || this.state === 'MERCHANT') {
        if (e && e.preventDefault) e.preventDefault();
        this.pauseGame();
      }
    };

    window.addEventListener('popstate', handlePhoneBack);
    document.addEventListener('backbutton', handlePhoneBack);
    if (window.Capacitor?.Plugins?.App) {
      try {
        window.Capacitor.Plugins.App.addListener('backButton', () => {
          handlePhoneBack();
        });
      } catch (err) {}
    }

    // Buton Dinleyicileri
    if (btnStart) {
      btnStart.addEventListener('click', () => {
        sounds.init();
        this.pendingResume = null;
        this.runInMemory = false;
        this.clearSuspendedRun();
        this.triggerLaunch();
      });
    }

    if (btnContinue) {
      btnContinue.addEventListener('click', () => {
        sounds.init();
        this.continueSuspendedRun();
      });
    }

    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        sounds.init();
        if (this.pendingHybridUpgrade) {
          const up = this.pendingHybridUpgrade;
          this.pendingHybridUpgrade = null;
          if (this.totalCrystals >= up.cost) {
            this.totalCrystals -= up.cost;
            localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
            this.techUpgrades[up.stat] = (this.techUpgrades[up.stat] || 0) + 1;
            this.saveTechUpgrades();
            if (this.techUpgrades[up.stat] >= 10) {
              unlockPlayGamesAchievement('tech_master');
            }
            this.updateCrystalsDisplay();
            sounds.playLevelUp();
            vibrate.success();
            this.pendingLaunchBonusToast = up.toast;
          }
        }
        if (gameoverModal) {
          gameoverModal.classList.add('modal-exit-fast');
          gameoverModal.classList.add('hidden');
        }
        this.triggerLaunch();
      });
    }

    const btnHangarLaunch = document.getElementById('btn-hangar-launch');
    if (btnHangarLaunch) {
      btnHangarLaunch.addEventListener('click', () => {
        sounds.init();
        sounds.playWarpDrive();
        vibrate.heavy();
        const hangarModal = document.getElementById('hangar-modal');
        if (hangarModal) hangarModal.classList.add('hidden');
        if (typeof this.saveTechUpgrades === 'function') this.saveTechUpgrades();
        this.triggerLaunch();
      });
    }

    const btnShareScore = document.getElementById('btn-share-score');
    if (btnShareScore) {
      btnShareScore.addEventListener('click', async () => {
        sounds.init();
        const score = this.player.score || 0;
        const modeName = this.currentMode === 'storm' ? t('mode_storm_title') : `${t('lb_stage')} ${this.selectedLevel}`;
        const shareText = t('share_line', { score: score.toLocaleString(), mode: modeName });
        if (navigator.share) {
          try {
            await navigator.share({
              title: 'Neon Space Survivor Rekoru',
              text: shareText
            });
            return;
          } catch (e) {}
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(shareText);
            this.showToast(t('share_copied'), '#ffd700');
            return;
          } catch (e) {}
        }
        this.showToast('[SKOR] ' + score.toLocaleString(), '#ffd700');
      });
    }

    const btnAdRevive = document.getElementById('btn-ad-revive');
    if (btnAdRevive) {
      btnAdRevive.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        if ((this.revivesUsed || 0) >= 1) return;
        const totalFlights = (this.pilotStats && typeof this.pilotStats.totalFlights === 'number')
          ? this.pilotStats.totalFlights
          : parseInt(localStorage.getItem('neon_games_played') || '0', 10);
        if (totalFlights <= 1) {
          this.executeRevive();
          this.showToast(t('toast_tutorial_revive'), '#00f0ff');
          return;
        }
        const isNoAds = localStorage.getItem('neon_no_ads') === 'true';
        if (isNoAds && !this.vipReviveUsedThisRun) {
          this.vipReviveUsedThisRun = true;
          this.executeRevive();
          this.showToast(t('toast_vip_revive') || '[VIP CANLANMA] Reklam Kalkanı Canlanma Protokolü Devrede!', '#05ffa1');
          return;
        }
        const freeRevives = parseInt(localStorage.getItem('neon_bonus_revives') || '0', 10);
        if (freeRevives > 0) {
          localStorage.setItem('neon_bonus_revives', (freeRevives - 1).toString());
          this.executeRevive();
          this.showToast('[CANLANMA] Depodaki Canlanma Hakkı Kullanıldı!', '#05ffa1');
        } else if (window.showRewardedAd) {
          window.showRewardedAd(() => {
            this.runSawRewardedAd = true;
            this.executeRevive();
          }, (err) => {
            console.error('Reklam yüklenemedi:', err);
            noteAdMiss(this, err);
          }, window.ADMOB_CONFIG ? window.ADMOB_CONFIG.reviveAdUnitId : null);
        }
      });
    }

    // 2X Ganimeti Katla (Game Over Reklam Butonu)
    const btnDoubleCrystals = document.getElementById('btn-double-crystals');
    if (btnDoubleCrystals) {
      btnDoubleCrystals.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.doubleGameOverCrystals();
      });
    }

    // 2X Zafer Ganimeti (Bölüm Tamamlandı Reklam Butonu)
    const btnVictoryDouble = document.getElementById('btn-victory-double');
    if (btnVictoryDouble) {
      btnVictoryDouble.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.doubleVictoryCrystals();
      });
    }

    // Uzay Kaçakçısı İstasyonu Reklam Desteği (+100 Kristal)
    const btnMerchantAdGold = document.getElementById('btn-merchant-ad-gold');
    if (btnMerchantAdGold) {
      btnMerchantAdGold.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.claimMerchantAdGold();
      });
    }

    // Ücretsiz Altın / Kristal Reklam Butonları (Ana Menü & Hangar)
    const btnFreeGoldMenu = document.getElementById('btn-free-gold-menu');
    if (btnFreeGoldMenu) {
      btnFreeGoldMenu.addEventListener('click', (e) => {
        e.stopPropagation();
        sounds.init();
        sounds.playCardSelect();
        if (window.watchAdForGold) {
          window.watchAdForGold();
        }
      });
    }

    const btnFreeGoldHangar = document.getElementById('btn-free-gold-hangar');
    if (btnFreeGoldHangar) {
      btnFreeGoldHangar.addEventListener('click', (e) => {
        e.stopPropagation();
        sounds.init();
        sounds.playCardSelect();
        if (window.watchAdForGold) {
          window.watchAdForGold();
        }
      });
    }

    // Ana Menü Canlı Gemi Vitrini Butonları
    if (btnPrevShip) {
      btnPrevShip.addEventListener('click', (e) => {
        e.stopPropagation();
        this.prevMenuSkin();
      });
    }

    if (btnNextShip) {
      btnNextShip.addEventListener('click', (e) => {
        e.stopPropagation();
        this.nextMenuSkin();
      });
    }

    if (menuShipCard) {
      menuShipCard.addEventListener('click', () => {
        this.handleMenuShipClick();
      });
    }

    if (btnMenuShipAction) {
      btnMenuShipAction.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleMenuShipAction();
      });
    }

    if (menuShipStatus) {
      menuShipStatus.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleMenuShipAction();
      });
    }

    if (btnShipStarup) {
      btnShipStarup.addEventListener('click', (e) => {
        e.stopPropagation();
        sounds.init();
        const skinId = this.skinOrder[this.menuSkinIndex];
        const isUnlocked = this.unlockedSkins.includes(skinId);
        if (!isUnlocked) return;
        const currentStars = this.getShipStars(skinId);
        if (currentStars >= 5) {
          this.showToast(t('starup_max'), '#ffd700');
          return;
        }
        const cost = this.getStarUpCost(currentStars);
        if (this.totalCrystals < cost) {
          if (sounds.playError) sounds.playError();
          vibrate.light();
          this.showToast(t('starup_toast_insufficient'), '#ff0055');
          return;
        }
        this.totalCrystals -= cost;
        localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
        this.updateCrystalsDisplay();
        this.setShipStars(skinId, currentStars + 1);
        if (currentStars + 1 >= 5) unlockPlayGamesAchievement('ship_5star');
        if (sounds.playUpgrade) sounds.playUpgrade();
        vibrate.medium();
        this.showToast(t('starup_toast_success', { n: currentStars + 1 }), '#ffd700');
        this.updateMenuShipPreview();
      });
    }

    let crystalTapCount = 0;
    let crystalTapTimer = null;
    if (btnMenuCrystals) {
      btnMenuCrystals.addEventListener('click', () => {
        crystalTapCount++;
        clearTimeout(crystalTapTimer);
        crystalTapTimer = setTimeout(() => { crystalTapCount = 0; }, 1800);

        if (crystalTapCount >= 5) {
          crystalTapCount = 0;
          this.toggleDevMode();
          return;
        }

        sounds.init();
        sounds.playCardSelect();
        this.openHangar();
        this.switchHangarTab('tech');
      });
    }

    // Şans Çarkı Butonları
    const btnLuckyWheel = document.getElementById('btn-lucky-wheel');
    if (btnLuckyWheel) {
      btnLuckyWheel.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        vibrate.light();
        this.openLuckyWheel();
      });
    }

    const btnCloseWheel = document.getElementById('btn-close-wheel');
    if (btnCloseWheel) {
      btnCloseWheel.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        vibrate.light();
        this.closeLuckyWheelWithAnimation();
      });
    }

    const btnSpinWheel = document.getElementById('btn-spin-wheel');
    if (btnSpinWheel) {
      btnSpinWheel.addEventListener('click', () => {
        sounds.init();
        this.handleWheelSpinClick();
      });
    }

    // Günlük İkmal Sandığı Butonları
    if (btnDailyReward) {
      btnDailyReward.addEventListener('click', () => {
        if (this.getCurrentMenuTabIndex() === 3) {
          this.goToMenuTab(2);
        } else {
          this.goToMenuTab(3);
        }
      });
    }

    if (btnClaimDaily) {
      btnClaimDaily.addEventListener('click', () => {
        sounds.init();
        this.claimDailyRewardWithAd();
      });
    }

    if (btnCloseDaily) {
      btnCloseDaily.addEventListener('click', () => {
        this.goToMenuTab(2);
      });
    }

    // Global Lider Tablosu Butonları
    const btnLeaderboard = document.getElementById('btn-leaderboard');
    if (btnLeaderboard) {
      btnLeaderboard.addEventListener('click', () => {
        if (this.getCurrentMenuTabIndex() === 4) {
          this.goToMenuTab(2);
        } else {
          this.goToMenuTab(4);
        }
      });
    }

    const btnCloseLeaderboard = document.getElementById('btn-close-leaderboard');
    if (btnCloseLeaderboard) {
      btnCloseLeaderboard.addEventListener('click', () => {
        this.goToMenuTab(2);
      });
    }



    if (btnGameOverHangar) {
      btnGameOverHangar.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        gameoverModal.classList.add('hidden');
        this.state = 'MENU';
        this.applyMenuProgression();
        if (localStorage.getItem('neon_welcome_claimed') !== 'true') {
          this.checkFirstTimeWelcome();
        } else {
          this.maybeOfferMenuInterstitial();
          this.openHangar();
          this.switchHangarTab('tech');
        }
      });
    }

    if (btnGameOverMenu) {
      btnGameOverMenu.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        gameoverModal.classList.add('hidden');
        startScreen.classList.remove('hidden');
        this.state = 'MENU';
        this.applyMenuProgression();
        this.updatePilotRankDisplay();
        this.updateMenuShipPreview();
        this.checkDailyReward();
        this.updateHighScoreDisplay();
        this.maybeOfferMenuInterstitial();
        this.checkFirstTimeWelcome();
      });
    }

    if (btnClaimChest) {
      btnClaimChest.addEventListener('click', () => {
        sounds.init();
        this.claimLuckyChest(false);
      });
    }

    const btnAdChestAll = document.getElementById('btn-ad-chest-all');
    if (btnAdChestAll) {
      btnAdChestAll.addEventListener('click', () => {
        sounds.init();
        this.watchAdForChestAll();
      });
    }

    // Silah Evrim Sahnesi Kapatma Dinleyicisi (260ms çift-dokunma kilidi korumalı)
    const evoShowcaseModal = document.getElementById('evolution-showcase-modal');
    const btnEvoDismiss = document.getElementById('btn-evo-dismiss');
    const handleEvoDismiss = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (performance.now() < (this.modalInputLockUntil || 0)) {
        return;
      }
      this.dismissEvolutionShowcase();
    };
    if (evoShowcaseModal) {
      evoShowcaseModal.addEventListener('click', handleEvoDismiss);
      evoShowcaseModal.addEventListener('touchend', handleEvoDismiss, { passive: false });
    }
    if (btnEvoDismiss) {
      btnEvoDismiss.addEventListener('click', handleEvoDismiss);
      btnEvoDismiss.addEventListener('touchend', handleEvoDismiss, { passive: false });
    }

    // Mod Seçim Butonları (BÖLÜMLER tek tıkla hem modu seçer hem bölüm seçim ekranını açar)
    if (modeClassic) {
      modeClassic.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.setMode('classic');
        this.openLevelSelect();
      });
    }

    if (modeStorm) {
      modeStorm.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        const maxStage = this.unlockedLevel || 1;
        const flights = (this.pilotStats && this.pilotStats.totalFlights) || parseInt(localStorage.getItem('neon_games_played') || '0', 10);
        if (maxStage < 4) {
          vibrate.light();
          this.showToast(t('toast_storm_locked'), '#ffbe0b');
          return;
        }
        this.setMode('storm');
      });
    }

    if (modeMutator) {
      modeMutator.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        const maxStage = this.unlockedLevel || 1;
        const flights = (this.pilotStats && this.pilotStats.totalFlights) || parseInt(localStorage.getItem('neon_games_played') || '0', 10);
        if (maxStage < 3 && flights < 3) {
          vibrate.light();
          this.showToast(t('toast_mutator_locked'), '#ff0055');
          return;
        }
        this.setMode('mutator');
      });
    }

    // 38 Seviyeli Sefer (Bölüm Seçim) & Zafer Modalı Butonları
    if (btnCloseLevelSelect) {
      btnCloseLevelSelect.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.closeLevelSelect();
      });
    }

    if (btnNextLevel) {
      btnNextLevel.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        if (levelCompleteModal) levelCompleteModal.classList.add('hidden');
        if (this.selectedLevel < 38) {
          this.selectedLevel++;
          localStorage.setItem('neon_selected_level', this.selectedLevel.toString());
          this.updateLevelDisplay();
          this.triggerLaunch();
        } else {
          if (startScreen) startScreen.classList.remove('hidden');
          this.state = 'MENU';
          this.updateLevelDisplay();
        }
      });
    }

    if (btnVictoryHangar) {
      btnVictoryHangar.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        if (levelCompleteModal) levelCompleteModal.classList.add('hidden');
        if (startScreen) startScreen.classList.remove('hidden');
        this.state = 'MENU';
        this.applyMenuProgression();
        if (localStorage.getItem('neon_welcome_claimed') !== 'true') {
          this.checkFirstTimeWelcome();
        } else {
          this.openHangar();
          this.switchHangarTab('tech');
        }
      });
    }

    if (btnVictoryMenu) {
      btnVictoryMenu.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        if (levelCompleteModal) levelCompleteModal.classList.add('hidden');
        if (startScreen) startScreen.classList.remove('hidden');
        this.state = 'MENU';
        this.applyMenuProgression();
        this.updatePilotRankDisplay();
        this.updateMenuShipPreview();
        this.updateHighScoreDisplay();
        this.updateLevelDisplay();
        this.checkFirstTimeWelcome();
      });
    }

    const handleSoundToggle = (e) => {
      e.stopPropagation();
      sounds.init();
      sounds.stepLevel(-1);
      this.updateAudioButtons();
      if (this.updateSettingsToggles) this.updateSettingsToggles();
    };
    if (btnSoundToggle) btnSoundToggle.addEventListener('click', handleSoundToggle);
    if (btnSoundMenu) btnSoundMenu.addEventListener('click', handleSoundToggle);

    const handleVibrateToggle = (e) => {
      e.stopPropagation();
      const nextLvl = vibrate.stepLevel(-1);
      this.updateAudioButtons();
      if (this.updateSettingsToggles) this.updateSettingsToggles();
      if (nextLvl > 0) vibrate.light();
    };
    if (btnVibrateMenu) btnVibrateMenu.addEventListener('click', handleVibrateToggle);

    // Duraklatma Butonları
    if (btnPause) {
      btnPause.addEventListener('click', (e) => {
        e.stopPropagation();
        this.pauseGame();
      });
    }

    if (btnResume) {
      btnResume.addEventListener('click', () => {
        this.resumeGame();
      });
    }

    // Aktif Nihai Güç (Ultimate) Buton Dinleyicisi (Tekil ve anında tetikleme)
    if (btnUltimate) {
      const handleUlt = (e) => {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        this.triggerUltimate();
      };
      btnUltimate.addEventListener('pointerdown', handleUlt);
    }

    // Aktif Pilot Yeteneği Buton Dinleyicisi (Tekil ve anında tetikleme)
    if (btnAbility) {
      const handleAbi = (e) => {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        this.triggerPilotAbility();
      };
      btnAbility.addEventListener('pointerdown', handleAbi);
    }


    if (btnMerchantClose) {
      btnMerchantClose.addEventListener('click', () => {
        this.closeMerchant();
      });
    }

    if (btnPauseSound) {
      btnPauseSound.addEventListener('click', () => {
        sounds.init();
        sounds.stepLevel(-1);
        this.updatePauseAudioButtons();
      });
    }

    const btnPauseBgm = document.getElementById('btn-pause-bgm');
    if (btnPauseBgm) {
      btnPauseBgm.addEventListener('click', () => {
        sounds.toggleBGM();
        this.updatePauseAudioButtons();
        if (vibrate.enabled) vibrate.light();
      });
    }

    const btnPauseVibrate = document.getElementById('btn-pause-vibrate');
    if (btnPauseVibrate) {
      btnPauseVibrate.addEventListener('click', () => {
        const next = vibrate.stepLevel(-1);
        this.updatePauseAudioButtons();
        if (next > 0) vibrate.light();
      });
    }

    if (btnQuitMenu) {
      btnQuitMenu.addEventListener('click', () => {
        if (this.isTestFlight) {
          this.endShipTestFlight();
          return;
        }
        if (pauseModal) pauseModal.classList.add('hidden');
        if (luckyChestModal) luckyChestModal.classList.add('hidden');
        if (merchantModal) merchantModal.classList.add('hidden');
        if (ultimateBtnContainer) ultimateBtnContainer.classList.add('hidden');
        if (missionsModal) missionsModal.classList.add('hidden');
        if (statsModal) statsModal.classList.add('hidden');
        if (eventBanner) eventBanner.classList.add('hidden');
        this.writeSuspendSnapshot();
        this.isMerchantActive = false;
        this.modalTransition = null;
        this.resumeRampTimer = 0;
        this.prevStateBeforePause = null;
        sounds.setBossEnraged(false);
        sounds.setBossMode(false);
        sounds.stopBGM();
        this.state = 'MENU';
        hud.classList.add('hidden');
        startScreen.classList.remove('hidden');
        const equippedSkin = localStorage.getItem('neon_equipped_skin');
        if (this.runSkinId && equippedSkin && this.skins[equippedSkin]) {
          this.currentSkinId = equippedSkin;
          const idx = this.skinOrder.indexOf(equippedSkin);
          if (idx >= 0) this.menuSkinIndex = idx;
          this.updateMenuShipPreview();
        }
        this.updateCrystalsDisplay();
        this.updateHighScoreDisplay();
        this.checkMissionsBadge();
      });
    }

    // Hangar Butonları
    if (btnHangar) {
      btnHangar.addEventListener('click', () => {
        if (this.getCurrentMenuTabIndex() === 0) {
          this.goToMenuTab(2);
        } else {
          this.goToMenuTab(0);
        }
      });
    }

    // Orta Menü Butonu (Hub / Ana Savaş Ekranı)
    const btnMenu = document.getElementById('btn-menu');
    if (btnMenu) {
      btnMenu.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        vibrate.light();
        this.goToMenuTab(2);
      });
    }

    const handleCloseHangar = (e) => {
      if (e) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
      }
      sounds.init();
      sounds.playCardSelect();
      vibrate.light();
      this.closeHangar();
    };

    if (btnHangarClose) {
      btnHangarClose.addEventListener('click', handleCloseHangar);
      btnHangarClose.addEventListener('touchend', handleCloseHangar, { passive: false });
    }

    const btnHangarCloseX = document.getElementById('btn-hangar-close-x');
    if (btnHangarCloseX) {
      btnHangarCloseX.addEventListener('click', handleCloseHangar);
      btnHangarCloseX.addEventListener('touchend', handleCloseHangar, { passive: false });
    }

    if (hangarModal) {
      hangarModal.addEventListener('click', (e) => {
        if (e.target === hangarModal) {
          handleCloseHangar(e);
        }
      });
    }

    // Hangar Sekmeleri Dinleyicileri (Pürüzsüz Tek Dokunuş, Yatay Kaydırma ve Çift Tetikleme Korumalı)
    const bindHangarTabBtn = (btn, tabKey) => {
      if (!btn) return;
      let startX = 0;
      let startY = 0;
      let isMoved = false;
      let lastActivateTime = 0;

      const activateTab = (e) => {
        const now = Date.now();
        if (now - lastActivateTime < 250) return;
        lastActivateTime = now;
        sounds.init();
        sounds.playCardSelect();
        vibrate.light();
        this.switchHangarTab(tabKey);
      };

      btn.addEventListener('touchstart', (e) => {
        isMoved = false;
        if (e.touches && e.touches[0]) {
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
        }
      }, { passive: true });

      btn.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches[0]) {
          const dx = Math.abs(e.touches[0].clientX - startX);
          const dy = Math.abs(e.touches[0].clientY - startY);
          if (dx > 10 || dy > 10) {
            isMoved = true;
          }
        }
      }, { passive: true });

      btn.addEventListener('touchend', (e) => {
        if (!isMoved) {
          if (e && e.cancelable) e.preventDefault();
          activateTab(e);
        }
      }, { passive: false });

      btn.addEventListener('click', (e) => {
        if (!isMoved) {
          activateTab(e);
        }
      });
    };

    bindHangarTabBtn(tabBtnSkins, 'skins');
    bindHangarTabBtn(tabBtnTrails, 'trails');
    bindHangarTabBtn(tabBtnDrones, 'drones');
    bindHangarTabBtn(tabBtnBoosters, 'boosters');
    bindHangarTabBtn(tabBtnTech, 'tech');
    bindHangarTabBtn(tabBtnAugments, 'augments');
    bindHangarTabBtn(tabBtnTrophies, 'trophies');
    bindHangarTabBtn(tabBtnCodex, 'codex');

    const btnCodexSubEvo = document.getElementById('btn-codex-subtab-evolutions');
    const btnCodexSubRelics = document.getElementById('btn-codex-subtab-relics');
    if (btnCodexSubEvo) {
      btnCodexSubEvo.addEventListener('click', () => {
        sounds.playClick();
        this.switchCodexSubtab('evolutions');
      });
    }
    if (btnCodexSubRelics) {
      btnCodexSubRelics.addEventListener('click', () => {
        sounds.playClick();
        this.switchCodexSubtab('relics');
      });
    }

    if (btnResetTech) {
      btnResetTech.addEventListener('click', () => {
        sounds.init();
        this.resetTechUpgrades();
      });
    }

    // Görevler Butonları
    if (btnMissions) {
      btnMissions.addEventListener('click', () => {
        if (this.getCurrentMenuTabIndex() === 1) {
          this.goToMenuTab(2);
        } else {
          this.goToMenuTab(1);
        }
      });
    }

    if (btnMissionsClose) {
      btnMissionsClose.addEventListener('click', () => {
        this.goToMenuTab(2);
      });
    }

    // İstatistik Butonları
    if (btnStats) {
      btnStats.addEventListener('click', () => {
        this.openStats();
      });
    }

    if (btnStatsClose) {
      btnStatsClose.addEventListener('click', () => {
        this.goToMenuTab(2);
      });
    }

    // Atölye Butonu (Dock Doğrudan Erişim)
    const btnWorkshop = document.getElementById('btn-workshop');
    if (btnWorkshop) {
      btnWorkshop.addEventListener('click', () => {
        this.goToMenuTab(0);
        if (tabBtnTech) tabBtnTech.click();
      });
    }

    // Pilot Seçici Dinleyicileri (4 Pilot: Vega, Titan, Nova, Blaze & Kilit Sistemi)
    const archetypeBtns = document.querySelectorAll('.archetype-btn');
    const archetypeDesc = document.getElementById('archetype-desc');
    const pilotActionRow = document.getElementById('pilot-action-row');

    const updatePilotUI = () => {
      const p = this.pilots[this.activeArchetype] || this.pilots.interceptor;
      if (archetypeDesc) {
        const pilotKeyMap = {
          interceptor: 'pilot_vega_desc',
          dreadnought: 'pilot_titan_desc',
          technician: 'pilot_nova_desc'
        };
        const key = pilotKeyMap[p.id] || `pilot_${p.id}_desc`;
        archetypeDesc.textContent = (t(key) && t(key) !== key) ? t(key) : p.desc;
      }

      archetypeBtns.forEach(btn => {
        const archId = btn.dataset.archetype;
        const isUnlocked = this.unlockedPilots.includes(archId);
        const isActive = this.activeArchetype === archId;
        btn.classList.toggle('active', isActive);
        if (!isUnlocked) {
          btn.style.opacity = '0.65';
        } else {
          btn.style.opacity = '1.0';
        }
      });

      if (pilotActionRow) {
        const isCurrentUnlocked = this.unlockedPilots.includes(this.activeArchetype);
        if (isCurrentUnlocked) {
          pilotActionRow.innerHTML = `<span style="color:#05ffa1; font-weight:800; font-size:0.8rem; letter-spacing:0.5px;">[${t('pilot_active_badge')}]</span>`;
        } else {
          pilotActionRow.innerHTML = `<button id="btn-unlock-pilot" class="neon-btn pulse" style="background: linear-gradient(135deg, #ffd700, #ff5500); color: #030816; font-weight: 900; padding: 6px 16px; font-size: 0.85rem; border: none; cursor: pointer; border-radius: 8px;">${t('pilot_unlock_cost', { c: p.cost })}</button>`;
          const unlockBtn = pilotActionRow.querySelector('#btn-unlock-pilot');
          if (unlockBtn) {
            unlockBtn.addEventListener('click', () => {
              sounds.init();
              if (this.totalCrystals >= p.cost) {
                this.totalCrystals -= p.cost;
                localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
                this.unlockedPilots.push(p.id);
                localStorage.setItem('neon_unlocked_pilots', JSON.stringify(this.unlockedPilots));
                localStorage.setItem('neon_flight_archetype', p.id);
                sounds.playLevelUp();
                sounds.playJackpot();
                vibrate.success();
                this.showToast(t('toast_pilot_unlocked', { name: p.name }), '#00f0ff');
                this.updateCrystalsDisplay();
                updatePilotUI();
              } else {
                this.showToast(t('toast_need_cr', { n: p.cost }), '#ff0055');
                vibrate.medium();
              }
            });
          }
        }
      }
    };

    archetypeBtns.forEach(btn => {
      const selectArchetype = () => {
        sounds.init();
        sounds.playCardSelect();
        vibrate.light();
        const targetArch = btn.dataset.archetype;
        const isUnlocked = this.unlockedPilots.includes(targetArch);
        this.activeArchetype = targetArch;
        const p = this.pilots[targetArch] || this.pilots.interceptor;
        if (isUnlocked) {
          localStorage.setItem('neon_flight_archetype', this.activeArchetype);
          this.showToast(t('toast_pilot_assigned', { name: p.name }), p.color || '#00f0ff');
        } else {
          this.showToast(t('toast_pilot_locked', { name: p.name, c: p.cost }), '#ffd700');
        }
        updatePilotUI();
      };

      btn.addEventListener('touchend', (e) => {
        if (e && e.cancelable) e.preventDefault();
        selectArchetype();
      }, { passive: false });

      btn.addEventListener('click', (e) => {
        selectArchetype();
      });
    });

    updatePilotUI();

    // Aşırı Yükleme Protokolü (Torment / Heat Mode) Anahtarı
    const toggleOverload = document.getElementById('toggle-overload-protocol');
    if (toggleOverload) {
      toggleOverload.checked = this.isOverloadProtocol;
      toggleOverload.addEventListener('change', () => {
        sounds.init();
        sounds.playCardSelect();
        this.isOverloadProtocol = toggleOverload.checked;
        localStorage.setItem('neon_overload_protocol', this.isOverloadProtocol.toString());
      });
    }

    // Seviye Atlama Kartlarını Yenileme (Reroll) Butonu
    const btnRerollCards = document.getElementById('btn-reroll-cards');
    if (btnRerollCards) {
      btnRerollCards.addEventListener('click', () => {
        if (performance.now() < (this.modalInputLockUntil || 0)) return;
        if (this.state !== 'LEVEL_UP') return;
        if (this.player.rerollCount > 0) {
          this.player.rerollCount--;
          sounds.playCardSelect();
          vibrate.medium();
          this.triggerLevelUp(true);
        }
      });
    }

    this.setupMenuSwipeNavigation();
    this.setupHangarSwipeNavigation();
    this.initLuckyWheel();
    this.initLeaderboard();
    this.setupPilotReferralSystem();
    this.applyMenuProgression();
    this.checkOfflineEarnings();

    // FTUE Hoş Geldin Kontrolü & İlk Uçuş Deneyimi
    const isFtueDone = !!localStorage.getItem('neon_ftue_welcomed');
    const gamesPlayed = parseInt(localStorage.getItem('neon_games_played') || '0', 10);
    const hasScore = parseInt(localStorage.getItem('neon_high_score_storm') || '0', 10) > 0
                  || parseInt(localStorage.getItem('neon_high_score_classic') || '0', 10) > 0;

    const totalFlights = (this.pilotStats && typeof this.pilotStats.totalFlights === 'number')
      ? this.pilotStats.totalFlights
      : gamesPlayed;

    // Flight 0 iken upfront modal engellenir (Sıfır Sürtünmeli İlk Giriş)
    if (totalFlights > 0 && !isFtueDone && localStorage.getItem('neon_welcome_claimed') !== 'true') {
      setTimeout(() => {
        if (this.state === 'MENU') {
          this.checkFirstTimeWelcome();
        }
      }, 350);
    } else {
      // Oyun başı menüde Kozmik Şans Çarkı doğrudan açılsın (sadece acemi dönemi bitmişse: totalFlights >= 3)
      const wheelFlights = (this.pilotStats && typeof this.pilotStats.totalFlights === 'number')
        ? this.pilotStats.totalFlights
        : parseInt(localStorage.getItem('neon_games_played') || '0', 10);
      const wheelState = this.getWheelState();
      if (wheelFlights >= 3 && wheelState && wheelState.spinsUsed === 0) {
        setTimeout(() => {
          if (this.state === 'MENU') {
            this.openLuckyWheel();
          }
        }, 500);
      }
    }
  }

  showFTUEWelcome() {
    const ftueModal = document.getElementById('ftue-welcome-modal') || document.getElementById('welcome-pilot-modal');
    const btnStart = document.getElementById('btn-ftue-start') || document.getElementById('btn-start-ftue');
    if (!ftueModal) return;

    // 500 Hoş Geldin Kristali ver ve kaydet
    this.totalCrystals = (this.totalCrystals || 0) + 500;
    localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    this.updateCrystalsDisplay();
    localStorage.setItem('neon_ftue_welcomed', 'true');
    analytics.logFtueClaimed(500);

    ftueModal.classList.remove('hidden');

    if (btnStart) {
      btnStart.onclick = () => {
        sounds.init();
        sounds.playCardSelect();
        vibrate.light();
        ftueModal.classList.add('hidden');
        this.currentMode = 'classic';
        this.selectedLevel = 1;
        this.triggerLaunch();
      };
    }
  }

  updateDockActiveTab(activeTab) {
    const dockMap = [
      { id: 'btn-hangar', tab: 0 },
      { id: 'btn-missions', tab: 1 },
      { id: 'btn-menu', tab: 2 },
      { id: 'btn-daily-reward', tab: 3 },
      { id: 'btn-leaderboard', tab: 4 }
    ];
    dockMap.forEach(({ id, tab }) => {
      const btn = document.getElementById(id);
      if (btn) {
        if (activeTab === tab) {
          btn.classList.add('dock-tab-active');
        } else {
          btn.classList.remove('dock-tab-active');
        }
      }
    });
  }

  getCurrentMenuTabIndex() {
    if (hangarModal && !hangarModal.classList.contains('hidden')) return 0;
    if (missionsModal && !missionsModal.classList.contains('hidden')) return 1;
    if (dailyRewardModal && !dailyRewardModal.classList.contains('hidden')) return 3;
    const lbModal = document.getElementById('leaderboard-modal');
    if (lbModal && !lbModal.classList.contains('hidden')) return 4;
    if (statsModal && !statsModal.classList.contains('hidden')) return 4;
    return 2; // Ana Hub (MENÜ)
  }

  goToMenuTab(targetIndex, direction = 'none') {
    if (this.state !== 'MENU') return;
    const index = Math.max(0, Math.min(4, targetIndex));
    const flights = (this.pilotStats && this.pilotStats.totalFlights) || parseInt(localStorage.getItem('neon_games_played') || '0', 10);
    const maxStage = this.unlockedLevel || 1;

    if (index === 0 && flights < 1) {
      vibrate.light();
      this.showToast(t('toast_hangar_locked'), '#ffbe0b');
      return;
    }
    if ((index === 1 || index === 3) && maxStage < 2) {
      vibrate.light();
      this.showToast(t('toast_missions_locked'), '#ffbe0b');
      return;
    }
    if (index === 4 && maxStage < 4) {
      vibrate.light();
      this.showToast(t('toast_leaderboard_locked'), '#ffbe0b');
      return;
    }

    sounds.init();
    sounds.playCardSelect();
    vibrate.light();

    // Diğer modalları kapat
    if (hangarModal) hangarModal.classList.add('hidden');
    if (missionsModal) missionsModal.classList.add('hidden');
    const wheelModal = document.getElementById('lucky-wheel-modal');
    if (wheelModal) wheelModal.classList.add('hidden');
    if (dailyRewardModal) dailyRewardModal.classList.add('hidden');
    const lbModal = document.getElementById('leaderboard-modal');
    if (lbModal) lbModal.classList.add('hidden');
    if (statsModal) statsModal.classList.add('hidden');

    this.updateDockActiveTab(index);

    if (index === 0) {
      this.openHangar();
    } else if (index === 1) {
      this.openMissions();
    } else if (index === 2) {
      if (startScreen) startScreen.classList.remove('hidden');
      this.updateMenuShipPreview();
      this.checkOfflineEarnings();
    } else if (index === 3) {
      this.openDailyRewardModal();
    } else if (index === 4) {
      this.openLeaderboard();
    }

    // Yumuşak geçiş animasyonu (Clash Royale stili kayma)
    const activeModal = [hangarModal, missionsModal, null, dailyRewardModal, lbModal][index];
    if (activeModal) {
      const card = activeModal.querySelector('.modal-card');
      if (card) {
        card.classList.remove('slide-from-left', 'slide-from-right');
        void card.offsetWidth;
        if (direction === 'left') {
          card.classList.add('slide-from-right');
        } else if (direction === 'right') {
          card.classList.add('slide-from-left');
        }
      }
    }
  }

  setupMenuSwipeNavigation() {
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;
    let isSwiping = false;

    const handleTouchStart = (e) => {
      if (this.state !== 'MENU') return;
      if (!e.touches || e.touches.length !== 1) return;
      const touch = e.touches[0];
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      touchStartTime = Date.now();
      isSwiping = true;
    };

    const handleTouchEnd = (e) => {
      if (!isSwiping || this.state !== 'MENU') return;
      isSwiping = false;
      if (!e.changedTouches || e.changedTouches.length !== 1) return;
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartX;
      const deltaY = touch.clientY - touchStartY;
      const deltaTime = Date.now() - touchStartTime;

      if (deltaTime > 650) return;
      if (Math.abs(deltaX) < 45) return;
      if (Math.abs(deltaX) < Math.abs(deltaY) * 1.3) return;

      const target = e.target;
      if (target && target.closest && (target.closest('.hangar-card') || target.closest('#hangar-modal') || target.closest('.hangar-tabs'))) {
        return; // Hangar içi kaydırmalarda menü sekmesi değiştirilmez!
      }

      if (target && target.closest && target.closest('#menu-ship-card')) {
        if (deltaX > 40) {
          this.prevMenuSkin();
          return;
        } else if (deltaX < -40) {
          this.nextMenuSkin();
          return;
        }
      }

      // Clash Royale Sekme Sıralaması:
      // 0: Hangar <-> 1: Görevler <-> 2: MENÜ <-> 3: İkmal <-> 4: Liderler
      const currentTab = this.getCurrentMenuTabIndex();

      if (deltaX < -45) {
        // Parmağı sola kaydır -> Sonraki sekmeye geç (sağa doğru)
        if (currentTab < 4) {
          this.goToMenuTab(currentTab + 1, 'left');
        }
      } else if (deltaX > 45) {
        // Parmağı sağa kaydır -> Önceki sekmeye geç (sola doğru)
        if (currentTab > 0) {
          this.goToMenuTab(currentTab - 1, 'right');
        }
      }
    };

    const swipeContainers = [
      document.getElementById('start-screen'),
      document.getElementById('missions-modal'),
      document.getElementById('lucky-wheel-modal'),
      document.getElementById('daily-reward-modal'),
      document.getElementById('leaderboard-modal'),
      document.getElementById('stats-modal')
    ];

    swipeContainers.forEach(container => {
      if (container) {
        container.addEventListener('touchstart', handleTouchStart, { passive: true });
        container.addEventListener('touchend', handleTouchEnd, { passive: true });
      }
    });
  }

  setupHangarSwipeNavigation() {
    const hangarModalElem = document.getElementById('hangar-modal');
    if (!hangarModalElem) return;

    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;
    let isSwiping = false;

    const HANGAR_TAB_KEYS = ['skins', 'trails', 'drones', 'boosters', 'tech', 'trophies'];

    const handleTouchStart = (e) => {
      if (hangarModalElem.classList.contains('hidden')) return;
      if (!e.touches || e.touches.length !== 1) return;

      const target = e.target;
      // Tab butonları çubuğu üzerinde parmak kaydırılırken buton şeridi kaysın, tüm sekme değişmesin
      if (target && target.closest && target.closest('.hangar-tabs')) {
        isSwiping = false;
        return;
      }

      const touch = e.touches[0];
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      touchStartTime = Date.now();
      isSwiping = true;
    };

    const handleTouchEnd = (e) => {
      if (!isSwiping || hangarModalElem.classList.contains('hidden')) return;
      isSwiping = false;
      if (!e.changedTouches || e.changedTouches.length !== 1) return;

      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartX;
      const deltaY = touch.clientY - touchStartY;
      const deltaTime = Date.now() - touchStartTime;

      if (deltaTime > 650) return;
      if (Math.abs(deltaX) < 45) return;
      // Dikey kaydırmayı (rozetler, atölye ağacı vs.) bozmamak için yatay hareket dikeyden belirgin olmalı
      if (Math.abs(deltaX) < Math.abs(deltaY) * 1.3) return;

      const currentIdx = HANGAR_TAB_KEYS.indexOf(this.activeHangarTab || 'skins');
      if (currentIdx === -1) return;

      if (deltaX < -45) {
        // Parmağı sola kaydır -> Sonraki sekmeye geç (örn: MÜHİMMAT -> ATÖLYE)
        if (currentIdx < HANGAR_TAB_KEYS.length - 1) {
          const nextTab = HANGAR_TAB_KEYS[currentIdx + 1];
          sounds.init();
          sounds.playCardSelect();
          vibrate.light();
          this.switchHangarTab(nextTab);
        }
      } else if (deltaX > 45) {
        // Parmağı sağa kaydır -> Önceki sekmeye geç (örn: ATÖLYE -> MÜHİMMAT)
        if (currentIdx > 0) {
          const prevTab = HANGAR_TAB_KEYS[currentIdx - 1];
          sounds.init();
          sounds.playCardSelect();
          vibrate.light();
          this.switchHangarTab(prevTab);
        }
      }
    };

    hangarModalElem.addEventListener('touchstart', handleTouchStart, { passive: true });
    hangarModalElem.addEventListener('touchend', handleTouchEnd, { passive: true });
  }

  async requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !this.wakeLock) {
        this.wakeLock = await navigator.wakeLock.request('screen');
        this.wakeLock.addEventListener('release', () => {
          this.wakeLock = null;
        });
      }
    } catch (e) {}
  }

  releaseWakeLock() {
    try {
      if (this.wakeLock) {
        this.wakeLock.release();
        this.wakeLock = null;
      }
    } catch (e) {}
  }

  pauseGame() {
    if (this.deathPop > 0) return;
    if (this.modalTransition && this.state === 'PLAYING') {
      const pendingType = this.modalTransition.type;
      this.modalTransition = null;
      this.completeModalTransition(pendingType);
      return;
    }
    if (this.state !== 'PLAYING') return;
    this.prevStateBeforePause = this.state;
    this.state = 'PAUSED';
    this.releaseWakeLock();
    try { history.pushState({ modal: 'pause' }, ''); } catch(e) {}
    if (sounds.pauseAudio) sounds.pauseAudio();
    else sounds.stopBGM();
    if (sounds.setPauseFilter) sounds.setPauseFilter(true);
    if (this.cancelDrag) this.cancelDrag();
    vibrate.light();

    // Üst Görev & Durum Kartını Güncelle (HUD'dan Duraklatma Menüsüne Taşınan Bilgiler)
    const stageEl = document.getElementById('pause-stage-text');
    const waveEl = document.getElementById('pause-wave-text');
    const timeEl = document.getElementById('pause-time-text');
    const scoreEl = document.getElementById('pause-score-text');

    if (stageEl) {
      stageEl.textContent = this.currentMode === 'classic' ? t('pause_stage_campaign', { n: this.selectedLevel || 1 }) : t('pause_stage_storm');
    }
    if (waveEl) {
      waveEl.textContent = t('pause_wave_n', { n: this.wave || 1 });
    }
    if (timeEl) {
      const mins = Math.floor((this.gameTime || 0) / 60).toString().padStart(2, '0');
      const secs = Math.floor((this.gameTime || 0) % 60).toString().padStart(2, '0');
      timeEl.textContent = `${mins}:${secs}`;
    }
    if (scoreEl) {
      scoreEl.textContent = (this.player ? this.player.score : 0).toLocaleString();
    }

    // Ses ve Titreşim Buton Metinlerini Güncelle
    this.updatePauseAudioButtons();

    // Pause Menüsü Görev Bölümünü Güncelle
    this.updatePauseQuestDisplay();

    this.renderPauseCodex();
    if (pauseModal) pauseModal.classList.remove('hidden');
    this.writeSuspendSnapshot();
  }

  writeSuspendSnapshot() {
    if (this.isTestFlight || !this.player || this.player.hp <= 0 || this.deathPop > 0) return;
    const liveStates = ['PLAYING', 'PAUSED', 'LEVEL_UP', 'MERCHANT', 'LUCKY_CHEST', 'ROUTE_SELECT'];
    if (!liveStates.includes(this.state) && !this.runInMemory) return;
    const snap = {
      mode: this.currentMode,
      selectedLevel: this.selectedLevel,
      wave: this.wave,
      gameTime: this.gameTime,
      sector: this.currentSectorId,
      skin: this.runSkinId || this.currentSkinId,
      archetype: this.activeArchetype,
      score: this.player.score,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      shield: this.player.shield,
      maxShield: this.player.maxShield,
      level: this.player.level,
      xp: this.player.xp,
      nextXp: this.player.nextXp,
      feverCharge: this.player.feverCharge || 0,
      lastStandUsed: Boolean(this.player.lastStandUsed),
      phoenixUsed: Boolean(this.player.phoenixUsed),
      revivesUsed: this.revivesUsed || 0,
      bossesDefeated: this.bossesDefeated || 0,
      elitesKilled: this.elitesKilled || 0,
      upgrades: this.player.upgrades,
      evolutions: this.player.evolutions,
      crystalsEarned: this.crystalsEarnedThisRun || 0
    };
    try { localStorage.setItem('neon_suspended_run', JSON.stringify(snap)); } catch (e) {}
    if (typeof this.savePilotStats === 'function') this.savePilotStats();
    this.runInMemory = true;
    this.refreshContinueButton();
  }

  clearSuspendedRun() {
    this.runInMemory = false;
    this.runSkinId = null;
    this.pendingResume = null;
    try { localStorage.removeItem('neon_suspended_run'); } catch (e) {}
    this.refreshContinueButton();
  }

  refreshContinueButton() {
    if (!btnContinue) return;
    let snap = null;
    try { snap = JSON.parse(localStorage.getItem('neon_suspended_run') || 'null'); } catch (e) {}
    const show = (this.runInMemory && this.player && this.player.hp > 0) || (snap && snap.hp > 0);
    btnContinue.classList.toggle('hidden', !show);

    const btnStartText = btnStart ? btnStart.querySelector('.launch-text') : null;
    const btnContinueText = btnContinue.querySelector('.launch-text');

    if (show) {
      const lvl = (this.runInMemory && this.selectedLevel) ? this.selectedLevel : (snap ? (snap.selectedLevel || snap.level || 1) : 1);
      if (btnContinueText) {
        btnContinueText.textContent = t('btn_continue_level', { n: lvl }) || `DEVAM ET (BÖLÜM ${lvl})`;
      }
      if (btnStartText) {
        btnStartText.textContent = t('btn_start_new_run') || 'YENİ SEFERE BAŞLA';
      }
    } else {
      if (btnStartText) {
        btnStartText.textContent = t('btn_start') || 'GÖREVE BAŞLA';
      }
    }
  }

  continueSuspendedRun() {
    const lockedSkin = this.runSkinId;
    if (lockedSkin && this.skins[lockedSkin]) {
      this.currentSkinId = lockedSkin;
      if (this.player) this.player.skinCfg = this.skins[lockedSkin];
    }
    if (this.runInMemory && this.player && this.player.hp > 0 && this.state === 'MENU') {
      if (pauseModal) pauseModal.classList.add('hidden');
      if (startScreen) startScreen.classList.add('hidden');
      if (hud) hud.classList.remove('hidden');
      this.state = 'PLAYING';
      this.lastTime = performance.now();
      this.requestWakeLock();
      if (sounds.resumeAudio) sounds.resumeAudio();
      sounds.startBGM();
      return;
    }
    let snap = null;
    try { snap = JSON.parse(localStorage.getItem('neon_suspended_run') || 'null'); } catch (e) {}
    if (!snap || !(snap.hp > 0)) {
      this.clearSuspendedRun();
      return;
    }
    this.pendingResume = snap;
    if (snap.mode) this.currentMode = snap.mode;
    if (snap.selectedLevel) this.selectedLevel = snap.selectedLevel;
    if (snap.skin && this.skins[snap.skin]) this.currentSkinId = snap.skin;
    if (snap.archetype) this.activeArchetype = snap.archetype;
    this.triggerLaunch();
  }

  updatePauseQuestDisplay() {
    if (!pauseQuestTitle || !pauseQuestBarFill || !pauseQuestReward) return;
    if (this.currentMiniQuest) {
      const q = this.currentMiniQuest;
      const pct = Math.min(100, (q.current / q.target) * 100);
      pauseQuestBarFill.style.width = `${pct}%`;
      const baseName = q.titleKey ? t(q.titleKey, { n: q.target }) : q.title.split('(')[0].trim();
      pauseQuestTitle.textContent = `${baseName} (${Math.min(q.target, Math.round(q.current))}/${q.target})`;
      pauseQuestReward.innerHTML = `+${q.reward} ${getPixelIconSvg('crystal', 'sm')}`;
    } else {
      pauseQuestTitle.textContent = t('pause_quest_wait');
      pauseQuestBarFill.style.width = '0%';
      pauseQuestReward.textContent = '--';
    }
  }

  paintVolumeSteps(hostId, level, onPick) {
    const host = document.getElementById(hostId);
    if (!host) return;
    host.innerHTML = '';

    const zeroBtn = document.createElement('button');
    zeroBtn.type = 'button';
    zeroBtn.className = 'vol-step vol-step-zero' + (level === 0 ? ' on' : '');
    zeroBtn.textContent = '0';
    zeroBtn.title = t('settings_off') || '0';
    zeroBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onPick(0);
    });
    host.appendChild(zeroBtn);

    for (let i = 1; i <= 8; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'vol-step' + (level >= i && level > 0 ? ' on' : '');
      b.textContent = String(i);
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        onPick(level === i ? 0 : i);
      });
      host.appendChild(b);
    }
  }

  updateAudioButtons() {
    const soundLevel = (sounds.audioLevel !== undefined) ? sounds.audioLevel : 8;
    const vibLevel = (vibrate.level !== undefined) ? vibrate.level : 8;
    const isMuted = sounds.isMuted || soundLevel <= 0;
    const isVibrate = vibrate.enabled && vibLevel > 0;
    const soundOnSvg = `<svg class="pixel-icon pixel-icon-sm" viewBox="0 0 12 12"><path d="M1 4h2v4H1zM3 3h2v6H3zM5 2h2v8H5zM8 3h1v1H8zM9 4h1v4H9zM8 8h1v1H8zM11 2h1v8h-1z" fill="#00f0ff"/></svg>`;
    const soundOffSvg = `<svg class="pixel-icon pixel-icon-sm" viewBox="0 0 12 12"><path d="M1 4h2v4H1zM3 3h2v6H3zM5 2h2v8H5zM8 4h1v1H8zM9 5h1v2H9zM8 7h1v1H8zM10 3h1v1h-1zm1 1h1v1h-1zm-2 2h1v1H9zm-1 1h1v1H8z" fill="#64748b"/><line x1="8" y1="3" x2="12" y2="9" stroke="#ff0055" stroke-width="1.5"/></svg>`;
    const vibOnSvg = `<svg class="pixel-icon pixel-icon-sm" viewBox="0 0 12 12"><rect x="3" y="1" width="6" height="10" rx="1" fill="#00f0ff"/><line x1="1" y1="4" x2="1" y2="8" stroke="#00f0ff" stroke-width="1.2"/><line x1="11" y1="4" x2="11" y2="8" stroke="#00f0ff" stroke-width="1.2"/></svg>`;
    const vibOffSvg = `<svg class="pixel-icon pixel-icon-sm" viewBox="0 0 12 12"><rect x="3" y="1" width="6" height="10" rx="1" fill="#64748b"/><line x1="1" y1="4" x2="1" y2="8" stroke="#64748b" stroke-width="1.2"/><line x1="11" y1="4" x2="11" y2="8" stroke="#64748b" stroke-width="1.2"/></svg>`;

    if (btnSoundToggle) btnSoundToggle.innerHTML = isMuted ? soundOffSvg : soundOnSvg;
    if (btnSoundMenu) {
      btnSoundMenu.innerHTML = isMuted ? soundOffSvg : soundOnSvg;
      btnSoundMenu.title = `${t('settings_audio') || 'SES'} ${soundLevel}/8`;
    }
    if (btnVibrateMenu) {
      btnVibrateMenu.innerHTML = isVibrate ? vibOnSvg : vibOffSvg;
      btnVibrateMenu.title = `${t('settings_vibration') || 'TİTREŞİM'} ${vibLevel}/8`;
    }

    const btnPauseBgm = document.getElementById('btn-pause-bgm');
    const isBgm = sounds.isBgmActive !== false;
    if (btnPauseBgm) {
      btnPauseBgm.innerHTML = `<svg class="pixel-icon pixel-icon-sm" viewBox="0 0 12 12" style="margin-right:4px;"><path d="M2 9a2 2 0 1 0 2-2H3V2h6v4a2 2 0 1 0 2-2V1H3a1 1 0 0 0-1 1v7z" fill="${isBgm ? '#d946ef' : '#64748b'}"/></svg> ${isBgm ? t('pause_bgm_on') : t('pause_bgm_off')}`;
    }
    const soundRead = document.getElementById('sound-level-readout');
    const pauseSoundRead = document.getElementById('pause-sound-readout');
    const vibRead = document.getElementById('vibrate-level-readout');
    const pauseVibRead = document.getElementById('pause-vibrate-readout');
    const offText = t('settings_off') || 'KAPALI';
    if (soundRead) soundRead.textContent = soundLevel === 0 ? `0/8 (${offText})` : `${soundLevel}/8`;
    if (pauseSoundRead) pauseSoundRead.textContent = soundLevel === 0 ? `0/8 (${offText})` : `${soundLevel}/8`;
    if (vibRead) vibRead.textContent = vibLevel === 0 ? `0/8 (${offText})` : `${vibLevel}/8`;
    if (pauseVibRead) pauseVibRead.textContent = vibLevel === 0 ? `0/8 (${offText})` : `${vibLevel}/8`;
    this.paintVolumeSteps('sound-steps', soundLevel, (n) => {
      sounds.init();
      sounds.setLevel(n);
      this.updateAudioButtons();
      if (n > 0) sounds.playCardSelect();
    });
    this.paintVolumeSteps('pause-sound-steps', soundLevel, (n) => {
      sounds.init();
      sounds.setLevel(n);
      this.updateAudioButtons();
      if (n > 0) sounds.playCardSelect();
    });
    this.paintVolumeSteps('vibrate-steps', vibLevel, (n) => {
      vibrate.setLevel(n);
      this.updateAudioButtons();
      if (n > 0) vibrate.light();
    });
    this.paintVolumeSteps('pause-vibrate-steps', vibLevel, (n) => {
      vibrate.setLevel(n);
      this.updateAudioButtons();
      if (n > 0) vibrate.light();
    });
  }

  updatePauseAudioButtons() {
    this.updateAudioButtons();
  }

  getEvolutionRecipes() {
    return [
      { id: 'vortex', evoKey: 'vortexLaser', choiceId: 'evo_vortex', item1: 'laser', item1Lvl: 5, item2: 'magnet', item2Lvl: 1, color: '#d946ef' },
      { id: 'cluster', evoKey: 'clusterMissiles', choiceId: 'evo_cluster', item1: 'missiles', item1Lvl: 4, item2: 'emp', item2Lvl: 1, color: '#ffbe0b' },
      { id: 'ion_storm', evoKey: 'ionStorm', choiceId: 'evo_ion_storm', item1: 'tesla', item1Lvl: 4, item2: 'fireRate', item2Lvl: 4, color: '#38bdf8' },
      { id: 'bastion', evoKey: 'nanoBastion', choiceId: 'evo_nano_bastion', item1: 'shield', item1Lvl: 4, item2: 'drones', item2Lvl: 3, color: '#05ffa1' },
      { id: 'cryo', evoKey: 'cryoBlaster', choiceId: 'evo_cryo', item1: 'laser', item1Lvl: 4, item2: 'shield', item2Lvl: 2, color: '#00f0ff' },
      { id: 'saws', evoKey: 'orbitalSaws', choiceId: 'evo_saws', item1: 'drones', item1Lvl: 2, item2: 'fireRate', item2Lvl: 3, color: '#ff5500' },
      { id: 'supernova', evoKey: 'supernova', choiceId: 'evo_supernova', item1: 'missiles', item1Lvl: 4, item2: 'tesla', item2Lvl: 3, color: '#ff3d00' },
      { id: 'matrix', evoKey: 'doomsdayMatrix', choiceId: 'evo_matrix', item1: 'tesla', item1Lvl: 4, item2: 'emp', item2Lvl: 3, color: '#bf5af2' },
      { id: 'hyper_plasma', evoKey: 'hyperPlasma', choiceId: 'evo_hyper_plasma', item1: 'hull', item1Lvl: 3, item2: 'fireRate', item2Lvl: 4, color: '#05ffa1' },
      { id: 'void_drones', evoKey: 'voidDrones', choiceId: 'evo_void_drones', item1: 'drones', item1Lvl: 3, item2: 'magnet', item2Lvl: 3, color: '#ffd700' }
    ];
  }

  isRecipeReady(r) {
    if (!this.player || !this.player.upgrades || !this.player.evolutions) return false;
    const isEvolved = this.player.evolutions[r.evoKey] || (r.id === 'hyper_plasma' && this.player.evolutions.hyperSaber);
    if (isEvolved) return false;
    const hasCatalyst = !!(this.masteryTree && (this.masteryTree.keystone_catalyst || 0) >= 1);
    const req1 = hasCatalyst ? Math.max(1, r.item1Lvl - 1) : r.item1Lvl;
    const req2 = hasCatalyst ? Math.max(1, r.item2Lvl - 1) : r.item2Lvl;
    const lvl1 = (this.player.upgrades[r.item1] || 0);
    const lvl2 = (this.player.upgrades[r.item2] || 0);
    return lvl1 >= req1 && lvl2 >= req2;
  }

  getAvailableEvolutions() {
    if (!this.player || !this.player.upgrades || !this.player.evolutions) return [];
    const evolutions = [];
    for (const r of this.getEvolutionRecipes()) {
      if (this.isRecipeReady(r)) {
        const choiceKey = r.choiceId || ('evo_' + r.id);
        evolutions.push({
          id: choiceKey,
          isEvolution: true,
          name: t(choiceKey + '_name') || t('evo_' + r.id + '_name') || r.id.toUpperCase(),
          stat: t(choiceKey + '_stat') || t('evo_' + r.id + '_stat') || '+EVOLUTION',
          color: r.color,
          desc: t(choiceKey + '_desc') || t('evo_' + r.id + '_desc') || ''
        });
      }
    }
    return evolutions;
  }

  renderPauseCodex() {
    // 1. Aktif Ekipman & Teçhizat Listesi
    const invGrid = document.getElementById('pause-inventory-grid');
    if (invGrid) {
      invGrid.innerHTML = '';
      const UPGRADE_NAMES = {
        laser: t('upg_laser_name') || t('upg_laser'),
        missiles: t('upg_missiles_name') || t('upg_missiles'),
        shield: t('upg_shield_name') || t('upg_shield'),
        magnet: t('upg_magnet_name') || t('upg_magnet'),
        fireRate: t('upg_fireRate_name') || t('upg_fireRate'),
        drones: t('upg_drones_name') || t('upg_drones'),
        tesla: t('upg_tesla_name') || t('upg_tesla'),
        emp: t('upg_emp_name') || t('upg_emp'),
        hull: t('upg_hull_name') || t('upg_hull')
      };
      const UPGRADE_MAX = {
        laser: 5,
        missiles: 4,
        shield: 4,
        magnet: 3,
        fireRate: 4,
        drones: 3,
        tesla: 4,
        emp: 3,
        hull: 3
      };

      let count = 0;
      const recipes = this.getEvolutionRecipes();

      // Aktif Evrimleşmiş Silahlar (EVOLVED rozeti ile vurgulu)
      if (this.player && this.player.evolutions) {
        for (const r of recipes) {
          const isEvolved = this.player.evolutions[r.evoKey] || (r.id === 'hyper_plasma' && this.player.evolutions.hyperSaber);
          if (isEvolved) {
            count++;
            const card = document.createElement('div');
            card.className = 'pause-inv-card pause-inv-card-evolved';
            card.style.borderColor = r.color;
            card.style.boxShadow = `0 0 12px ${r.color}55, inset 0 0 8px ${r.color}22`;
            card.innerHTML = `
              <div class="pause-inv-icon" style="border-color:${r.color}">
                ${this.getUpgradeSvg('evo_' + r.id) || this.getUpgradeSvg(r.id)}
              </div>
              <div class="pause-inv-info">
                <span class="pause-inv-name" style="color:${r.color}">${t('codex_title_' + r.id) || t('evo_' + r.id + '_name') || r.id.toUpperCase()}</span>
                <span class="pause-inv-badge-evolved" style="background:${r.color}; color:#000; font-weight:900; padding:1px 6px; border-radius:3px; font-size:9px; letter-spacing:0.05em; display:inline-block; width:fit-content;">${t('badge_evolved')}</span>
              </div>
            `;
            invGrid.appendChild(card);
          }
        }
      }

      // Aktif Temel Silahlar
      if (this.player && this.player.upgrades) {
        for (const [key, lvl] of Object.entries(this.player.upgrades)) {
          if (lvl > 0) {
            count++;
            const max = UPGRADE_MAX[key] || 5;
            const card = document.createElement('div');
            card.className = 'pause-inv-card';
            card.innerHTML = `
              <div class="pause-inv-icon">
                ${this.getUpgradeSvg(key)}
              </div>
              <div class="pause-inv-info">
                <span class="pause-inv-name">${UPGRADE_NAMES[key] || key.toUpperCase()}</span>
                <span class="pause-inv-level">LVL ${lvl}/${max}</span>
              </div>
            `;
            invGrid.appendChild(card);
          }
        }
      }
      if (count === 0) {
        invGrid.innerHTML = `<div style="color: #64748b; font-size: 11px; grid-column: 1/-1; padding: 6px;">${t('pause_no_weapons')}</div>`;
      }
    }

    const codexGrid = document.getElementById('pause-codex-grid');
    if (!codexGrid) return;
    codexGrid.innerHTML = '';

    const RECIPES = this.getEvolutionRecipes();

    RECIPES.forEach(r => {
      const row = document.createElement('div');
      const isActive = this.player.evolutions[r.evoKey] || (r.id === 'hyper_plasma' && this.player.evolutions.hyperSaber);
      const isReady = this.player.upgrades[r.item1] >= r.item1Lvl && (this.player.upgrades[r.item2] || 0) >= r.item2Lvl;

      let statusClass = 'locked';
      let statusText = t('codex_locked');
      if (isActive) {
        statusClass = 'active';
        statusText = t('codex_active');
        row.className = 'codex-row unlocked';
      } else if (isReady) {
        statusClass = 'ready';
        statusText = t('codex_ready');
        row.className = 'codex-row ready';
      } else {
        row.className = 'codex-row';
      }

      const titleText = t('codex_title_' + r.id) || t('evo_' + r.id + '_name') || r.id.toUpperCase();
      const item1Name = t('upg_' + r.item1 + '_name') || r.item1.toUpperCase();
      const item2Name = t('upg_' + r.item2 + '_name') || r.item2.toUpperCase();
      const recipeFormula = `${item1Name} Lv.${r.item1Lvl} + ${item2Name} Lv.${r.item2Lvl}`;

      row.innerHTML = `
        <div class="codex-icon-box" style="width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: rgba(0,0,0,0.35); border-radius: 8px; border: 1px solid ${isActive ? r.color : 'rgba(0, 240, 255, 0.25)'};">
          ${this.getUpgradeSvg('evo_' + r.id) || this.getUpgradeSvg(r.id)}
        </div>
        <div class="codex-name-group" style="flex: 1; margin-left: 10px;">
          <span class="codex-name" style="color: ${isActive ? r.color : '#f1f5f9'}">${titleText}</span>
          <span class="codex-recipe">${recipeFormula}</span>
        </div>
        <span class="codex-status ${statusClass}">${statusText}</span>
      `;
      codexGrid.appendChild(row);
    });
  }

  getMasteryTreeConfig() {
    return [
      // === SALDIRI PROTOKOLLERİ (OFFENSE) ===
      { id: 'offense_dmg', branch: 'offense', tier: 1, icon: 'energy', max: 5, baseCost: 250, costStep: 150, reqPoints: 0 },
      { id: 'offense_firerate', branch: 'offense', tier: 2, icon: 'speed', max: 5, baseCost: 300, costStep: 180, reqPoints: 2 },
      { id: 'offense_crit', branch: 'offense', tier: 3, icon: 'target', max: 5, baseCost: 400, costStep: 220, reqPoints: 4 },
      { id: 'offense_ultimate', branch: 'offense', tier: 4, icon: 'fire', max: 3, baseCost: 600, costStep: 350, reqPoints: 6 },
      { id: 'keystone_dual_core', branch: 'offense', tier: 5, icon: 'crown', max: 1, isKeystone: true, baseCost: 2500, costStep: 0, reqPoints: 8 },

      // === SAVUNMA MATRİSİ (DEFENSE) ===
      { id: 'defense_hull', branch: 'defense', tier: 1, icon: 'hull', max: 5, baseCost: 250, costStep: 150, reqPoints: 0 },
      { id: 'defense_shield', branch: 'defense', tier: 2, icon: 'shield', max: 5, baseCost: 300, costStep: 180, reqPoints: 2 },
      { id: 'defense_graze', branch: 'defense', tier: 3, icon: 'speed', max: 4, baseCost: 450, costStep: 240, reqPoints: 4 },
      { id: 'defense_barrier', branch: 'defense', tier: 4, icon: 'shield', max: 3, baseCost: 650, costStep: 350, reqPoints: 6 },
      { id: 'keystone_phoenix', branch: 'defense', tier: 5, icon: 'crown', max: 1, isKeystone: true, baseCost: 2500, costStep: 0, reqPoints: 8 },

      // === EVRİM VE TAKTİK DALI (TACTICS) ===
      { id: 'tactics_magnet', branch: 'tactics', tier: 1, icon: 'magnet', max: 5, baseCost: 220, costStep: 140, reqPoints: 0 },
      { id: 'tactics_crystals', branch: 'tactics', tier: 2, icon: 'crystal', max: 5, baseCost: 300, costStep: 180, reqPoints: 2 },
      { id: 'tactics_reroll', branch: 'tactics', tier: 3, icon: 'dice', max: 4, baseCost: 450, costStep: 250, reqPoints: 4 },
      { id: 'tactics_synergy', branch: 'tactics', tier: 4, icon: 'target', max: 3, baseCost: 600, costStep: 320, reqPoints: 6 },
      { id: 'keystone_catalyst', branch: 'tactics', tier: 5, icon: 'crown', max: 1, isKeystone: true, baseCost: 2500, costStep: 0, reqPoints: 8 }
    ];
  }

  getBranchPoints(branch) {
    if (!this.masteryTree) return 0;
    const cfg = this.getMasteryTreeConfig().filter(n => n.branch === branch);
    let pts = 0;
    for (const n of cfg) {
      pts += (this.masteryTree[n.id] || 0);
    }
    return pts;
  }

  resetMasteryTree() {
    if (!this.masteryTree) return;
    const cfg = this.getMasteryTreeConfig();
    let totalRefund = 0;
    for (const node of cfg) {
      const lvl = this.masteryTree[node.id] || 0;
      for (let i = 1; i <= lvl; i++) {
        if (!this.isAdRank(i, node.max)) {
          totalRefund += node.baseCost + (i - 1) * (node.costStep || 0);
        }
      }
      this.masteryTree[node.id] = 0;
    }
    const legacy = [
      { id: 'magnet', cost: 200, max: 5 },
      { id: 'critDmg', cost: 250, max: 5 },
      { id: 'startShield', cost: 300, max: 3 },
      { id: 'xpBonus', cost: 180, max: 5 },
      { id: 'crystalBonus', cost: 240, max: 4 },
      { id: 'rerollStart', cost: 500, max: 2 }
    ];
    for (const leg of legacy) {
      const lvl = this.masteryTree[leg.id] || 0;
      for (let i = 1; i <= lvl; i++) {
        totalRefund += leg.cost * i;
      }
      this.masteryTree[leg.id] = 0;
    }

    if (totalRefund > 0) {
      this.totalCrystals += totalRefund;
      localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
      this.updateCrystalsDisplay();
    }
    localStorage.setItem('neon_mastery', JSON.stringify(this.masteryTree));
    sounds.playJackpotWin();
    vibrate.success();
    this.renderMasteryTree();
  }

  renderMasteryTree(branchFilter = null) {
    const grid = document.getElementById('mastery-grid');
    if (!grid) return;
    if (branchFilter) this.activeMasteryBranch = branchFilter;
    const currentBranch = this.activeMasteryBranch || 'all';

    const branchTabs = document.querySelectorAll('.mastery-branch-tab');
    branchTabs.forEach(btn => {
      const b = btn.getAttribute('data-branch');
      if (b === currentBranch) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
      if (!btn._hasListener) {
        btn._hasListener = true;
        btn.addEventListener('click', () => {
          sounds.playCardSelect();
          this.renderMasteryTree(b);
        });
      }
    });

    const resetBtn = document.getElementById('btn-reset-mastery');
    if (resetBtn && !resetBtn._hasListener) {
      resetBtn._hasListener = true;
      resetBtn.addEventListener('click', () => {
        this.resetMasteryTree();
      });
    }

    const allNodes = this.getMasteryTreeConfig();
    const nodes = currentBranch === 'all' ? allNodes : allNodes.filter(n => n.branch === currentBranch);
    grid.innerHTML = '';

    for (const node of nodes) {
      const lv = this.masteryTree[node.id] || 0;
      const isMaxed = lv >= node.max;
      const nextLv = lv + 1;
      const branchPts = this.getBranchPoints(node.branch);
      const isLocked = branchPts < (node.reqPoints || 0);
      const adRank = !isMaxed && !isLocked && this.isAdRank(nextLv, node.max);
      const cost = node.baseCost + lv * (node.costStep || 0);
      const canBuy = !isMaxed && !isLocked && (adRank || this.totalCrystals >= cost);

      const div = document.createElement('div');
      div.className = `mastery-node branch-${node.branch} ${node.isKeystone ? 'is-keystone' : ''} ${lv > 0 ? 'unlocked' : ''} ${isMaxed ? 'maxed' : ''} ${isLocked ? 'locked' : ''}`;

      let pipsHtml = '<div class="mastery-node-level-bar">';
      for (let i = 1; i <= node.max; i++) {
        const gate = this.isAdRank(i, node.max) ? ' ad-gate' : '';
        pipsHtml += `<div class="mastery-level-pip ${i <= lv ? 'active' : ''}${gate}"></div>`;
      }
      pipsHtml += '</div>';

      const iconSvg = getPixelIconSvg(node.icon, 'md') || node.icon;
      const nodeName = t('mastery_' + node.id + '_name') || node.id.toUpperCase();
      let nodeDesc = t('mastery_' + node.id + '_desc') || '';
      if (isLocked) {
        nodeDesc = t('mastery_req_tier', { n: node.reqPoints }) || `Gereksinim: ${node.reqPoints} puan`;
      }

      let costHtml = '';
      if (isMaxed) {
        costHtml = t('mastery_maxed') || 'MAKSİMUM';
      } else if (isLocked) {
        costHtml = `${node.reqPoints} PUAN`;
      } else if (adRank) {
        costHtml = t('ad_rank_btn') || 'REKLAM';
      } else {
        costHtml = `${cost.toLocaleString()} CR`;
      }

      div.innerHTML = `
        <div class="mastery-node-icon">${iconSvg}</div>
        <div class="mastery-node-name">${nodeName}</div>
        ${pipsHtml}
        <div class="mastery-node-desc">${nodeDesc}</div>
        <div class="mastery-node-cost">${costHtml}</div>
      `;

      if (canBuy) {
        div.addEventListener('click', () => {
          const grant = () => {
            this.masteryTree[node.id] = lv + 1;
            localStorage.setItem('neon_mastery', JSON.stringify(this.masteryTree));
            this.updateCrystalsDisplay();
            sounds.playCardSelect();
            vibrate.medium();
            this.renderMasteryTree();
          };
          if (adRank) {
            this.playPurchaseAd(grant);
            return;
          }
          this.totalCrystals -= cost;
          localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
          grant();
        });
      }
      grid.appendChild(div);
    }
  }

  checkAllTrophies() {
    if (!this.pilotStats) this.pilotStats = this.loadPilotStats();
    let newlyCompleted = false;

    const categories = ['kill', 'asteroid', 'boss', 'combo', 'survive', 'crystal', 'graze', 'flight', 'chest', 'bomb'];
    for (const catId of categories) {
      const catTiers = this.trophyDefs.filter(t => t.category === catId);
      const activeTier = catTiers.find(t => !this.trophies[t.id]);
      if (activeTier) {
        const currentVal = this.pilotStats[activeTier.stat] || 0;
        if (currentVal >= activeTier.target) {
          newlyCompleted = true;
          break;
        }
      }
    }
    return newlyCompleted;
  }

  updateTrophiesBadge() {
    const badge = document.getElementById('trophies-badge-dot');
    if (!badge) return;
    const hasClaimable = this.checkAllTrophies();
    if (hasClaimable) {
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  claimTrophy(id) {
    if (this.trophies[id]) return;
    const def = this.trophyDefs.find(t => t.id === id);
    if (!def) return;

    if (!this.pilotStats) this.pilotStats = this.loadPilotStats();
    const currentVal = this.pilotStats[def.stat] || 0;
    if (currentVal < def.target) return; // Henüz hedefe ulaşılmamış

    this.trophies[id] = true;
    this.lastClaimedCategory = def.category;
    localStorage.setItem('neon_trophies', JSON.stringify(this.trophies));

    this.totalCrystals += def.reward;
    localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    this.updateCrystalsDisplay();

    sounds.playJackpot();
    vibrate.success();

    if (this.player) {
      const badgeName = txt(`trophy_${def.id}_name`, def.name);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 40, t('trophy_toast', { name: badgeName, n: def.reward }), '#ffd700', 16);
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ffd700', 150);
    }

    this.updateTrophiesBadge();
    this.renderTrophies();

    // Google Play Games Achievements Senkronizasyonu
    try {
      const pgsMap = {
        kill_1: 'first_blood',
        kill_3: 'kills_500',
        kill_4: 'kills_2500',
        kill_5: 'kills_10000',
        crystal_1: 'crystal_magnet',
        crystal_2: 'crystals_1000',
        crystal_3: 'crystals_10000',
        crystal_4: 'crystals_50000',
        asteroid_2: 'asteroids_300',
        boss_1: 'boss_vanguard',
        combo_3: 'combo_50',
        graze_2: 'graze_master',
        flight_1: 'first_flight',
        chest_2: 'wheel_10'
      };
      if (pgsMap[id]) {
        unlockPlayGamesAchievement(pgsMap[id]);
      }
    } catch (e) {
      console.warn('[PGS] Trophy sync error:', e);
    }
  }

  checkTrophy(id) {
    // Geriye dönük uyumluluk çağrısı
    this.claimTrophy(id);
  }

  renderTrophies() {
    const container = document.getElementById('trophies-tab-view');
    const grid = document.getElementById('trophies-grid');
    if (!grid || !container) return;

    if (!this.pilotStats) this.pilotStats = this.loadPilotStats();
    this.updateTrophiesBadge();

    // Üst Özet Kartı (Summary Banner)
    const totalEarned = Object.keys(this.trophies).filter(k => this.trophies[k]).length;
    let totalClaimedCR = 0;
    for (const def of this.trophyDefs) {
      if (this.trophies[def.id]) totalClaimedCR += def.reward;
    }
    const categoriesList = ['asteroid', 'kill', 'boss', 'combo', 'survive', 'crystal', 'graze', 'flight', 'chest', 'bomb'];
    const masterCount = categoriesList.filter(catId => {
      const catTiers = this.trophyDefs.filter(t => t.category === catId);
      return catTiers.every(t => this.trophies[t.id]);
    }).length;

    let summaryBanner = document.getElementById('trophies-summary-banner');
    if (!summaryBanner) {
      summaryBanner = document.createElement('div');
      summaryBanner.id = 'trophies-summary-banner';
      summaryBanner.className = 'trophies-summary-banner';
      container.insertBefore(summaryBanner, grid);
    }
    summaryBanner.innerHTML = `
      <div class="trophies-summary-stats">
      <div class="trophies-summary-item">
        <span class="trophies-summary-val">${totalEarned} / 50</span>
        <span class="trophies-summary-lbl">${t('trophy_earned') || 'BADGES EARNED'}</span>
      </div>
      <div class="trophies-summary-item">
        <span class="trophies-summary-val" style="color:#05ffa1;">${masterCount} / 10</span>
        <span class="trophies-summary-lbl">${t('trophy_mastery') || 'FIELD MASTERY'}</span>
      </div>
      <div class="trophies-summary-item">
        <span class="trophies-summary-val" style="color:#00f0ff;">+${totalClaimedCR.toLocaleString()} CR</span>
        <span class="trophies-summary-lbl">${t('trophy_reward_sum') || 'TOTAL REWARD'}</span>
      </div>
      </div>
      <button id="btn-open-pgs-achievements" class="trophy-pgs-btn">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1c1.9-.45 3.39-1.99 3.61-3.96C19.08 11.63 21 9.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>
        <span>${t('pgs_achievements_btn') || 'GOOGLE PLAY ACHIEVEMENTS'}</span>
      </button>
    `;

    const btnPgsAch = summaryBanner.querySelector('#btn-open-pgs-achievements');
    if (btnPgsAch) {
      btnPgsAch.onclick = (e) => {
        e.stopPropagation();
        sounds.init();
        sounds.playCardSelect();
        vibrate.light();
        const shown = showPlayGamesAchievements();
        if (!shown) {
          this.showToast(t('pgs_connecting_toast') || 'Google Play Games Servisi bağlanıyor...', '#05ffa1');
        }
      };
    }

    // Filtre sekmesi
    let filterBar = document.getElementById('trophies-filter-bar');
    if (!filterBar) {
      filterBar = document.createElement('div');
      filterBar.id = 'trophies-filter-bar';
      filterBar.className = 'trophies-filter-bar';
      container.insertBefore(filterBar, grid);
    }

    const isProg = this.trophyCategoryView !== 'all';
    filterBar.innerHTML = `
      <div class="trophy-filter-pill ${isProg ? 'active' : ''}" data-view="prog">
        <span>${t('trophy_view_prog') || 'STEP BY STEP'}</span>
        <span class="filter-count-badge">${t('trophy_view_fields') || '10 FIELDS'}</span>
      </div>
      <div class="trophy-filter-pill ${!isProg ? 'active' : ''}" data-view="all">
        <span>${t('trophy_view_all') || 'ALL BADGES'}</span>
        <span class="filter-count-badge">${t('trophy_view_tiers') || '50 TIERS'}</span>
      </div>
    `;

    const progBtn = filterBar.querySelector('[data-view="prog"]');
    if (progBtn) {
      progBtn.onclick = () => {
        this.trophyCategoryView = 'progressive';
        this.renderTrophies();
      };
    }
    const allBtn = filterBar.querySelector('[data-view="all"]');
    if (allBtn) {
      allBtn.onclick = () => {
        this.trophyCategoryView = 'all';
        this.renderTrophies();
      };
    }

    grid.innerHTML = '';

    if (isProg) {
      // 10 Kategori bazında aktif kademeyi göster
      const categories = [
        { id: 'asteroid', title: t('trophy_cat_asteroid') || 'Asteroit Kıran', icon: 'fire' },
        { id: 'kill', title: t('trophy_cat_kill') || 'Düşman Avcısı', icon: 'sword' },
        { id: 'boss', title: t('trophy_cat_boss') || 'Boss Avcısı', icon: 'skull' },
        { id: 'combo', title: t('trophy_cat_combo') || 'Kombo Ustası', icon: 'energy' },
        { id: 'survive', title: t('trophy_cat_survive') || 'Hayatta Kalma', icon: 'speed' },
        { id: 'crystal', title: t('trophy_cat_crystal') || 'Kristal Madencisi', icon: 'crystal' },
        { id: 'graze', title: t('trophy_cat_graze') || 'Sıyırma Refleksi', icon: 'shield' },
        { id: 'flight', title: t('trophy_cat_flight') || 'Sefer Uçuşları', icon: 'ship' },
        { id: 'chest', title: t('trophy_cat_chest') || 'Kozmik Sandık', icon: 'gift' },
        { id: 'bomb', title: t('trophy_cat_bomb') || 'Patlayıcı Uzmanı', icon: 'bomb' }
      ];

      const catList = categories.map((cat, origIdx) => {
        const catTiers = this.trophyDefs.filter(t => t.category === cat.id);
        const earnedCount = catTiers.filter(t => this.trophies[t.id]).length;
        const allCompleted = earnedCount === catTiers.length;
        const activeTier = catTiers.find(t => !this.trophies[t.id]) || catTiers[catTiers.length - 1];
        const currentVal = Math.min(activeTier.target, this.pilotStats[activeTier.stat] || 0);
        const isReadyToClaim = !allCompleted && !this.trophies[activeTier.id] && currentVal >= activeTier.target;
        let priority = 1;
        if (isReadyToClaim) {
          priority = (cat.id === this.lastClaimedCategory) ? -1 : 0;
        } else if (allCompleted) {
          priority = 2;
        }
        return { ...cat, origIdx, catTiers, earnedCount, allCompleted, activeTier, currentVal, isReadyToClaim, priority };
      });
      catList.sort((a, b) => (a.priority !== b.priority ? a.priority - b.priority : a.origIdx - b.origIdx));
      if (!catList.some(c => c.id === this.lastClaimedCategory && c.isReadyToClaim)) {
        this.lastClaimedCategory = null;
      }
      for (const cat of catList) {
        const { catTiers, earnedCount, allCompleted, activeTier, currentVal, isReadyToClaim } = cat;
        // catTiers already computed in sorted catList
        // earnedCount from cat
        // allCompleted from cat
        // activeTier from cat

        const tierName = t(`trophy_${activeTier.id}_name`) || activeTier.name;
        const tierDesc = trophyGoal(activeTier);

        // currentVal from cat
        // isReadyToClaim from cat
        const progressPct = allCompleted ? 100 : Math.min(100, Math.floor((currentVal / activeTier.target) * 100));

        const card = document.createElement('div');
        const tierCls = `tier-${activeTier.tier || 1}`;
        card.className = `trophy-card ${tierCls}` + (allCompleted ? ' maxed' : isReadyToClaim ? ' claimable' : '');

        let pipsHtml = '';
        for (let i = 1; i <= 5; i++) {
          pipsHtml += `<span class="trophy-pip ${i <= earnedCount ? 'filled' : ''}"></span>`;
        }

        const trophySvg = allCompleted ? getPixelIconSvg('crown', 'md') : isReadyToClaim ? getPixelIconSvg('energy', 'md') : getPixelIconSvg(activeTier.icon, 'md');

        const tierBadgeText = allCompleted
          ? (t('trophy_mastered') || 'MASTERY 5/5')
          : (t('trophy_tier', { n: activeTier.tier }) || `TIER ${activeTier.tier}/5`);

        const pipsTitle = t('trophy_pips', { n: earnedCount }) || `${earnedCount}/5 complete`;

        card.innerHTML = `
          <div class="trophy-icon">${trophySvg}</div>
          <div class="trophy-main">
            <div class="trophy-header-row">
              <span class="trophy-name">${allCompleted ? cat.title : tierName}</span>
              <div class="trophy-pips-group" title="${pipsTitle}">${pipsHtml}</div>
              <span class="trophy-level-badge ${activeTier.tier >= 4 ? 'tier-high' : ''}">
                ${tierBadgeText}
              </span>
            </div>
            <div class="trophy-desc">${allCompleted ? (t('trophy_all_done') || 'Every tier in this field is complete.') : tierDesc}</div>
            <div class="trophy-progress-track">
              <div class="trophy-progress-fill" style="width: ${progressPct}%;"></div>
            </div>
            <div class="trophy-meta-row">
              <span>${allCompleted ? (t('trophy_max_done') || 'MAX DIFFICULTY DONE') : `${currentVal.toLocaleString()} / ${activeTier.target.toLocaleString()}`}</span>
              <span class="trophy-reward-tag">${allCompleted ? (t('trophy_master_done') || 'MASTERY COMPLETE') : `+${activeTier.reward} CR`}</span>
            </div>
          </div>
        `;

        if (isReadyToClaim) {
          const claimBtn = document.createElement('button');
          claimBtn.className = 'trophy-claim-btn pulse';
          claimBtn.innerHTML = `${t('trophy_claim', { n: activeTier.reward }) || `CLAIM +${activeTier.reward}`} ${getPixelIconSvg('crystal', 'xs')}`;
          claimBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.claimTrophy(activeTier.id);
          });
          card.appendChild(claimBtn);
        } else if (allCompleted) {
          const completedBadge = document.createElement('div');
          completedBadge.className = 'trophy-level-badge';
          completedBadge.style.color = '#05ffa1';
          completedBadge.style.borderColor = 'rgba(5, 255, 161, 0.4)';
          completedBadge.textContent = t('trophy_master_done') || 'MASTERY';
          card.appendChild(completedBadge);
        }

        grid.appendChild(card);
      }
    } else {
      // 50 Başarımı Liste Halinde Render Et
      const allList = this.trophyDefs.map((def, origIdx) => {
        const earned = !!this.trophies[def.id];
        const currentVal = Math.min(def.target, this.pilotStats[def.stat] || 0);
        const isReadyToClaim = !earned && currentVal >= def.target;
        let priority = 1;
        if (isReadyToClaim) {
          priority = (def.category === this.lastClaimedCategory) ? -1 : 0;
        } else if (earned) {
          priority = 2;
        }
        return { ...def, origIdx, earned, currentVal, isReadyToClaim, priority };
      });
      allList.sort((a, b) => (a.priority !== b.priority ? a.priority - b.priority : a.origIdx - b.origIdx));
      if (!allList.some(d => d.category === this.lastClaimedCategory && d.isReadyToClaim)) {
        this.lastClaimedCategory = null;
      }
      for (const def of allList) {
        const earned = !!this.trophies[def.id];
        const currentVal = Math.min(def.target, this.pilotStats[def.stat] || 0);
        const isReadyToClaim = !earned && currentVal >= def.target;
        const progressPct = Math.min(100, Math.floor((currentVal / def.target) * 100));

        const defName = t(`trophy_${def.id}_name`) || def.name;
        const defDesc = trophyGoal(def);

        const card = document.createElement('div');
        const tierCls = `tier-${def.tier || 1}`;
        card.className = `trophy-card ${tierCls}` + (earned ? ' maxed' : isReadyToClaim ? ' claimable' : '');

        const trophySvg = earned ? getPixelIconSvg(def.icon, 'md') : isReadyToClaim ? getPixelIconSvg('energy', 'md') : getPixelIconSvg(def.icon, 'md');

        card.innerHTML = `
          <div class="trophy-icon">${trophySvg}</div>
          <div class="trophy-main">
            <div class="trophy-header-row">
              <span class="trophy-name">${defName}</span>
              <span class="trophy-level-badge ${def.tier >= 4 ? 'tier-high' : ''}">${t('trophy_tier', { n: def.tier }) || `TIER ${def.tier}/5`}</span>
            </div>
            <div class="trophy-desc">${defDesc}</div>
            <div class="trophy-progress-track">
              <div class="trophy-progress-fill" style="width: ${progressPct}%;"></div>
            </div>
            <div class="trophy-meta-row">
              <span>${currentVal.toLocaleString()} / ${def.target.toLocaleString()}</span>
              <span class="trophy-reward-tag">+${def.reward} CR</span>
            </div>
          </div>
        `;

        if (isReadyToClaim) {
          const claimBtn = document.createElement('button');
          claimBtn.className = 'trophy-claim-btn pulse';
          claimBtn.innerHTML = `${t('trophy_claim', { n: def.reward }) || `CLAIM +${def.reward}`} ${getPixelIconSvg('crystal', 'xs')}`;
          claimBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.claimTrophy(def.id);
          });
          card.appendChild(claimBtn);
        } else if (earned) {
          const completedBadge = document.createElement('div');
          completedBadge.className = 'trophy-level-badge';
          completedBadge.style.color = '#05ffa1';
          completedBadge.style.borderColor = 'rgba(5, 255, 161, 0.4)';
          completedBadge.textContent = t('trophy_done') || 'CLAIMED';
          card.appendChild(completedBadge);
        }

        grid.appendChild(card);
      }
    }
  }

  resumeGame() {
    if (this.state !== 'PAUSED') return;
    const nextState = (this.isMerchantActive || (merchantModal && !merchantModal.classList.contains('hidden')))
      ? 'MERCHANT'
      : (this.prevStateBeforePause || 'PLAYING');
    this.prevStateBeforePause = null;
    this.lastTime = performance.now();
    this.requestWakeLock();
    if (nextState === 'PLAYING') {
      if (sounds.resumeAudio) sounds.resumeAudio();
      if (sounds.setPauseFilter) sounds.setPauseFilter(false);
      sounds.startBGM();
      this.startSmoothResume(26);
    } else {
      this.state = nextState;
      if (nextState === 'MERCHANT' && sounds.setPauseFilter) {
        sounds.setPauseFilter(true);
      }
    }
    vibrate.light();
    if (pauseModal) {
      pauseModal.style.pointerEvents = '';
      pauseModal.classList.add('hidden');
    }
  }

  switchHangarTab(tabName = 'skins') {
    this.activeHangarTab = tabName;

    const allTabs = [
      { id: 'skins', btn: tabBtnSkins, view: skinsContainer, render: () => this.renderHangarSkins() },
      { id: 'trails', btn: tabBtnTrails, view: trailsContainer, render: () => this.renderHangarTrails() },
      { id: 'drones', btn: tabBtnDrones, view: dronesContainer, render: () => this.renderHangarDrones() },
      { id: 'boosters', btn: tabBtnBoosters, view: boostersContainer, render: () => this.renderHangarBoosters() },
      { id: 'tech', btn: tabBtnTech, view: techTabView, render: () => {
        if (techContainer) techContainer.classList.remove('hidden');
        this.renderTechUpgrades();
        this.renderMasteryTree();
      }},
      { id: 'augments', btn: tabBtnAugments, view: augmentsContainer, render: () => this.renderHangarAugments() },
      { id: 'trophies', btn: tabBtnTrophies, view: trophiesTabView, render: () => this.renderTrophies() },
      { id: 'codex', btn: tabBtnCodex, view: codexTabView, render: () => this.renderCodex() }
    ];

    allTabs.forEach(tab => {
      const isTarget = tab.id === tabName;
      if (tab.btn) {
        if (isTarget) {
          tab.btn.classList.add('active');
          try {
            const tabsContainer = tab.btn.parentElement;
            if (tabsContainer && tabsContainer.clientWidth > 0) {
              const targetScroll = tab.btn.offsetLeft - (tabsContainer.clientWidth / 2) + (tab.btn.clientWidth / 2);
              tabsContainer.scrollTo({ left: Math.max(0, targetScroll), behavior: 'smooth' });
            }
          } catch(e) {}
        } else {
          tab.btn.classList.remove('active');
        }
      }
      if (tab.view) {
        if (isTarget) {
          tab.view.classList.remove('hidden');
          try { tab.view.scrollTop = 0; } catch(e) {}
        } else {
          tab.view.classList.add('hidden');
        }
      }
    });

    const activeTabObj = allTabs.find(t => t.id === tabName);
    if (activeTabObj && typeof activeTabObj.render === 'function') {
      try {
        activeTabObj.render();
      } catch(err) {
        console.error("Hangar sekme çizim hatası:", err);
      }
    }
  }

  getDiscoveredEvolutions() {
    try {
      const parsed = JSON.parse(localStorage.getItem('neon_discovered_evolutions') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  normalizeEvolutionKey(key) {
    if (!key) return '';
    let k = String(key).replace(/^evo_/, '');
    if (k === 'nano_bastion') return 'bastion';
    if (k === 'hyper_saber') return 'hyper_plasma';
    return k;
  }

  isEvolutionDiscovered(id, discoveredList) {
    const list = discoveredList || this.getDiscoveredEvolutions();
    if (list.includes(id)) return true;
    if (id === 'bastion' && list.includes('nano_bastion')) return true;
    if (id === 'hyper_plasma' && list.includes('hyper_saber')) return true;
    return false;
  }

  recordDiscoveredEvolution(evoKey) {
    const normKey = this.normalizeEvolutionKey(evoKey);
    const list = this.getDiscoveredEvolutions();
    if (!list.includes(normKey)) {
      list.push(normKey);
      localStorage.setItem('neon_discovered_evolutions', JSON.stringify(list));
      const toastName = t('codex_title_' + normKey) || t('evo_' + normKey + '_name') || normKey;
      this.showToast(t('toast_unlocked_celebration', { name: toastName }), '#ffd700');
    }
  }

  getDiscoveredRelics() {
    try {
      const raw = localStorage.getItem('neon_discovered_relics');
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  recordDiscoveredRelic(relicId) {
    if (!relicId) return;
    try {
      const discovered = this.getDiscoveredRelics();
      if (!discovered[relicId]) {
        discovered[relicId] = true;
        localStorage.setItem('neon_discovered_relics', JSON.stringify(discovered));
      }
    } catch (e) {}
  }

  switchCodexSubtab(subtab = 'evolutions') {
    this.activeCodexSubtab = subtab;
    this.renderCodex();
  }

  renderCodex() {
    const codexGrid = document.getElementById('codex-grid');
    const relicsGrid = document.getElementById('codex-relics-grid');
    const unlockedCountEl = document.getElementById('codex-unlocked-count');
    if (!codexGrid) return;

    this.activeCodexSubtab = this.activeCodexSubtab || 'evolutions';
    const subtab = this.activeCodexSubtab;
    const btnEvo = document.getElementById('btn-codex-subtab-evolutions');
    const btnRelics = document.getElementById('btn-codex-subtab-relics');
    const mainTitle = document.getElementById('codex-main-title');
    const mainSubtitle = document.getElementById('codex-main-subtitle');

    if (btnEvo) {
      if (subtab === 'evolutions') btnEvo.classList.add('active');
      else btnEvo.classList.remove('active');
    }
    if (btnRelics) {
      if (subtab === 'relics') btnRelics.classList.add('active');
      else btnRelics.classList.remove('active');
    }

    if (subtab === 'relics') {
      if (codexGrid) codexGrid.classList.add('hidden');
      if (relicsGrid) relicsGrid.classList.remove('hidden');
      if (mainTitle) mainTitle.textContent = t('codex_relic_title');
      if (mainSubtitle) mainSubtitle.textContent = t('codex_relic_subtitle');
    } else {
      if (codexGrid) codexGrid.classList.remove('hidden');
      if (relicsGrid) relicsGrid.classList.add('hidden');
      if (mainTitle) mainTitle.textContent = t('codex_title');
      if (mainSubtitle) mainSubtitle.textContent = t('codex_subtitle');
    }

    // 1. Render Evolutions
    codexGrid.innerHTML = '';
    if (Array.isArray(codexGrid.children)) codexGrid.children.length = 0;

    const discoveredList = this.getDiscoveredEvolutions();
    const RECIPES = this.getEvolutionRecipes();
    const discoveredCount = RECIPES.filter(r => this.isEvolutionDiscovered(r.id, discoveredList)).length;

    RECIPES.forEach(r => {
      const isDiscovered = this.isEvolutionDiscovered(r.id, discoveredList);
      const card = document.createElement('div');
      card.className = `codex-entry-card ${isDiscovered ? 'discovered' : 'unknown'}${r.id === 'supernova' && isDiscovered ? ' legendary' : ''}`;

      const evoIconSvg = this.getUpgradeSvg('evo_' + r.id) || this.getUpgradeSvg(r.id) || getPixelIconSvg('energy', 'md');
      const item1IconSvg = this.getUpgradeSvg(r.item1) || getPixelIconSvg('energy', 'sm');
      const item2IconSvg = this.getUpgradeSvg(r.item2) || getPixelIconSvg('energy', 'sm');

      const statusClass = isDiscovered ? 'discovered' : 'unknown';
      const statusText = isDiscovered ? t('codex_discovered') : `<span class="codex-lock-icon"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10" style="vertical-align:middle; margin-right:3px;"><rect x="2" y="4" width="6" height="5" fill="#94a3b8"/><path d="M3 4V2.5a2 2 0 0 1 4 0V4" stroke="#94a3b8" stroke-width="1.5" fill="none"/></svg></span> ${t('codex_undiscovered')}`;
      const titleText = isDiscovered ? (t('codex_title_' + r.id) || r.id.toUpperCase()) : `??? ${t('codex_undiscovered')}`;
      const item1Name = t('upg_' + r.item1 + '_name');
      const item2Name = t('upg_' + r.item2 + '_name');
      const recipeFormula = `${item1Name} Lv.${r.item1Lvl} + ${item2Name} Lv.${r.item2Lvl}`;

      card.innerHTML = `
        <div class="codex-icon-wrapper" style="border-color: ${isDiscovered ? r.color : 'rgba(255,255,255,0.2)'};">
          ${evoIconSvg}
        </div>
        <div class="codex-entry-info">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
            <span class="codex-entry-name" style="color: ${isDiscovered ? r.color : '#94a3b8'};">${titleText}</span>
            <span class="codex-entry-status ${statusClass}">${statusText}</span>
          </div>
          <div class="codex-recipe-row">
            <div class="codex-mini-icon" title="${item1Name} Lv.${r.item1Lvl}">
              ${item1IconSvg}
            </div>
            <span class="codex-recipe-plus">+</span>
            <div class="codex-mini-icon" title="${item2Name} Lv.${r.item2Lvl}">
              ${item2IconSvg}
            </div>
            <span class="codex-recipe-arrow">></span>
            <div class="codex-mini-icon codex-mini-evo" style="border-color: ${isDiscovered ? r.color : 'rgba(255,255,255,0.2)'};" title="${isDiscovered ? titleText : '???'}">
              ${evoIconSvg}
            </div>
          </div>
          <span class="codex-entry-recipe" style="color: ${isDiscovered ? '#ffbe0b' : '#64748b'};">${t('codex_recipe')} ${recipeFormula}</span>
          <span class="codex-entry-desc">${isDiscovered ? t('codex_desc_' + r.id) : t('codex_recipe_hint')}</span>
          ${isDiscovered ? `<div class="codex-entry-lore">${t('codex_lore_' + r.id)}</div>` : ''}
        </div>
      `;
      codexGrid.appendChild(card);
    });

    // 2. Render 20 Cosmic Relics Showcase
    const discoveredRelics = this.getDiscoveredRelics();
    const discoveredRelicsCount = COSMIC_RELICS.filter(rel => discoveredRelics[rel.id]).length;

    if (relicsGrid) {
      relicsGrid.innerHTML = '';
      if (Array.isArray(relicsGrid.children)) relicsGrid.children.length = 0;

      COSMIC_RELICS.forEach(relic => {
        const isDiscovered = !!discoveredRelics[relic.id];
        const tierCfg = RELIC_TIERS[relic.tier] || RELIC_TIERS.rare;
        const tierName = t(tierCfg.nameKey) || relic.tier.toUpperCase();
        const card = document.createElement('div');
        card.className = `relic-codex-card ${isDiscovered ? 'discovered' : 'locked'} tier-${relic.tier}`;
        card.style.borderColor = isDiscovered ? tierCfg.color : 'rgba(255, 255, 255, 0.12)';

        const iconSvg = isDiscovered
          ? (getPixelIconSvg(relic.icon, 'md') || getPixelIconSvg('energy', 'md'))
          : `<svg class="pixel-icon pixel-icon-md" viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="8" rx="1.5" fill="#475569"/><path d="M5 7V4.5a3 3 0 0 1 6 0V7" stroke="#475569" stroke-width="2" fill="none"/></svg>`;

        const titleText = isDiscovered ? t(relic.nameKey) : `??? ${t('codex_undiscovered')}`;
        const descText = isDiscovered ? t(relic.descKey) : t('codex_relic_locked_hint');

        card.innerHTML = `
          <div class="relic-codex-icon-box" style="border-color: ${isDiscovered ? tierCfg.color : 'rgba(255,255,255,0.2)'}; background: ${isDiscovered ? (relic.color + '22') : 'rgba(0,0,0,0.5)'};">
            ${iconSvg}
          </div>
          <div class="relic-codex-info">
            <div class="relic-codex-top-row">
              <span class="relic-codex-name" style="color: ${isDiscovered ? relic.color : '#94a3b8'};">${titleText}</span>
              <span class="relic-codex-tier-badge" style="color: ${tierCfg.color}; border-color: ${tierCfg.color};">${tierName}</span>
            </div>
            <div class="relic-codex-desc" style="color: ${isDiscovered ? '#e2e8f0' : '#64748b'};">${descText}</div>
          </div>
        `;
        relicsGrid.appendChild(card);
      });
    }

    // 3. Update Progress Badge Text
    if (unlockedCountEl) {
      if (this.activeCodexSubtab === 'relics') {
        unlockedCountEl.textContent = `${discoveredRelicsCount} / 20 ${t('codex_discovered')}`;
      } else {
        unlockedCountEl.textContent = `${discoveredCount} / 10 ${t('codex_discovered')}`;
      }
    }
  }

  openHangar(targetSkinId) {
    try { history.pushState({ modal: 'hangar' }, ''); } catch(e) {}
    this.state = 'MENU';
    if (startScreen) startScreen.classList.remove('hidden', 'launching');
    if (hud) hud.classList.add('hidden');
    if (targetSkinId && this.skins[targetSkinId]) {
      this.inspectedSkinId = targetSkinId;
    }
    this.updateCrystalsDisplay();
    this.updateTrophiesBadge();
    this.switchHangarTab(this.activeHangarTab || 'skins');

    if (hangarModal) hangarModal.classList.remove('hidden');
    if (this.updateDockActiveTab) this.updateDockActiveTab(0);
  }

  closeHangar() {
    this.state = 'MENU';
    if (hangarModal) hangarModal.classList.add('hidden');
    if (startScreen) startScreen.classList.remove('hidden');
    if (this.updateDockActiveTab) this.updateDockActiveTab(2);
    this.updateMenuShipPreview();
    this.updateCrystalsDisplay();
  }

  updateCrystalsDisplay() {
    if (this.devMode) this.totalCrystals = 999999999;
    const displayText = this.devMode ? '∞ SINIRSIZ' : this.totalCrystals.toLocaleString();
    if (totalCrystalsDisplay) {
      totalCrystalsDisplay.textContent = displayText;
      totalCrystalsDisplay.classList.remove('scale-punch');
      void totalCrystalsDisplay.offsetWidth;
      totalCrystalsDisplay.classList.add('scale-punch');
    }
    if (hangarCrystalsVal) hangarCrystalsVal.textContent = displayText;
    this.updateTechBadge();
    this.updateAugmentsBadge();
  }

  updateTechBadge() {
    try {
      const catalog = this.getTechCatalog ? this.getTechCatalog() : [];
      let canUpgrade = false;
      for (const item of catalog) {
        const currentLvl = (this.techUpgrades && this.techUpgrades[item.id]) || 0;
        if (currentLvl < item.maxLevel) {
          const nextCost = item.costs ? item.costs[currentLvl] : Math.round(item.baseCost * Math.pow(item.costMult || 1.15, currentLvl));
          if (this.totalCrystals >= nextCost) {
            canUpgrade = true;
            break;
          }
        }
      }

      const hangarDot = document.getElementById('hangar-badge-dot');
      if (hangarDot) hangarDot.classList.toggle('hidden', !canUpgrade);

      const techDot = document.getElementById('tech-badge-dot');
      if (techDot) techDot.classList.toggle('hidden', !canUpgrade);

      const crystalPill = document.getElementById('btn-menu-crystals');
      if (crystalPill) crystalPill.classList.toggle('glow-ready', canUpgrade);
    } catch (_) {}
  }

  updateAugmentsBadge() {
    try {
      const dot = document.getElementById('augments-badge-dot');
      if (!dot) return;
      const unlocked = this.getUnlockedAugments ? this.getUnlockedAugments() : [];
      const equipped = this.getEquippedAugments ? this.getEquippedAugments() : {};
      let hasAlert = false;
      if (Array.isArray(SHIP_AUGMENTS)) {
        for (const aug of SHIP_AUGMENTS) {
          if (!unlocked.includes(aug.id) && (this.totalCrystals || 0) >= aug.cost) {
            hasAlert = true;
            break;
          }
          if (unlocked.includes(aug.id) && !equipped[aug.slot]) {
            hasAlert = true;
            break;
          }
        }
      }
      dot.classList.toggle('hidden', !hasAlert);
    } catch (_) {}
  }

  updateGoldDisplay() {
    this.updateCrystalsDisplay();
  }

  saveGold(val) {
    this.totalCrystals = this.devMode ? 999999999 : val;
    localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    this.updateCrystalsDisplay();
  }

  saveData() {
    if (!this.devMode) {
      localStorage.setItem('neon_total_crystals', (this.totalCrystals || 0).toString());
    }
    if (this.unlockedSkins) {
      localStorage.setItem('neon_unlocked_skins', JSON.stringify(this.unlockedSkins));
    }
    if (this.currentSkinId) {
      localStorage.setItem('neon_equipped_skin', this.currentSkinId);
    }
    if (this.unlockedPilots) {
      localStorage.setItem('neon_unlocked_pilots', JSON.stringify(this.unlockedPilots));
    }
    if (this.activeArchetype) {
      localStorage.setItem('neon_flight_archetype', this.activeArchetype);
    }
    if (this.masteryTree) {
      localStorage.setItem('neon_mastery', JSON.stringify(this.masteryTree));
    }
    if (this.techUpgrades) {
      localStorage.setItem('neon_tech_upgrades', JSON.stringify(this.techUpgrades));
    }
    if (this.pilotStats && this.savePilotStats) {
      this.savePilotStats();
    }
    this.updateCrystalsDisplay();
  }

  toggleDevMode(forceState = null) {
    if (import.meta.env.PROD) {
      this.devMode = false;
      return;
    }
    this.devMode = forceState !== null ? forceState : !this.devMode;
    localStorage.setItem('neon_dev_mode', this.devMode ? 'true' : 'false');

    if (this.devMode) {
      if (!localStorage.getItem('neon_pre_dev_crystals')) {
        localStorage.setItem('neon_pre_dev_crystals', this.totalCrystals.toString());
      }
      this.totalCrystals = 999999999;
      localStorage.setItem('neon_total_crystals', '999999999');
      sounds.playJackpot();
      vibrate.success();
      this.showToast('[DEV] GELİŞTİRİCİ MODU: Sınırsız Kaynak Aktif!', '#05ffa1');
    } else {
      const prev = parseInt(localStorage.getItem('neon_pre_dev_crystals') || '1000', 10);
      this.totalCrystals = prev;
      localStorage.setItem('neon_total_crystals', prev.toString());
      localStorage.removeItem('neon_pre_dev_crystals');
      sounds.playCardSelect();
      vibrate.light();
      this.showToast('[DEV] Geliştirici Modu Kapatıldı', '#ffbe0b');
    }

    this.updateCrystalsDisplay();
    if (this.updateDevModeUI) this.updateDevModeUI();
    if (this.activeHangarTab) this.switchHangarTab(this.activeHangarTab);
  }

  addGoldReward(amount = 200, isAd = false) {
    let finalAmount = amount;
    let isJackpot = false;

    if (isAd && Math.random() < 0.28) {
      isJackpot = true;
      finalAmount = 380;
    }

    if (isAd) {
      try {
        const wState = this.getWheelState ? this.getWheelState() : JSON.parse(localStorage.getItem('neon_wheel_state') || '{}');
        wState.spinsUsed = Math.max(0, (wState.spinsUsed || 0) - 1);
        if (this.saveWheelState) this.saveWheelState(wState);
        else localStorage.setItem('neon_wheel_state', JSON.stringify(wState));
      } catch (e) {}
    }

    this.totalCrystals += finalAmount;
    if (this.pilotStats) {
      this.pilotStats.lifetimeCrystals = (this.pilotStats.lifetimeCrystals || 0) + finalAmount;
      this.savePilotStats();
    }
    this.saveGold(this.totalCrystals);

    // Ses ve görsel efekt
    sounds.playLevelUp();
    if (sounds.playPowerup) sounds.playPowerup();
    sounds.playJackpot();
    vibrate.success();

    // Ekranda kayan yazı ve şok dalgası
    if (isJackpot) {
      this.showToast(t('toast_jackpot_2x', { n: finalAmount }), '#ffd700');
    } else {
      this.showToast(t('toast_reward_cr', { n: finalAmount }), '#ffbe0b');
    }

    if (this.particles) {
      const centerX = this.width / 2;
      const centerY = this.height * 0.35;
      const text = isJackpot ? `2X +${finalAmount} CR!` : `+${finalAmount} CR!`;
      this.particles.spawnFloatingText(centerX, centerY, text, '#ffd700', isJackpot ? 26 : 22);
      this.particles.spawnShockwave(centerX, centerY, '#ffd700', isJackpot ? 380 : 250);
      this.particles.spawnExplosion(centerX, centerY, '#ffbe0b', isJackpot ? 40 : 20, isJackpot ? 5 : 3);
    }
  }

  doubleGameOverCrystals() {
    if (this.gameOverAdUsed) return;
    const btnDouble = document.getElementById('btn-double-crystals');
    const textSpan = document.getElementById('btn-double-crystals-text');
    if (btnDouble) {
      btnDouble.disabled = true;
      if (textSpan) textSpan.textContent = t('ad_preparing');
    }

    const earned = this.crystalsEarnedThisRun || 0;
    const baseGain = Math.max(100, earned);

    if (window.showRewardedAd) {
      window.showRewardedAd(
        (reward) => {
          this.gameOverAdUsed = true;
          this.runSawRewardedAd = true;
          this.totalCrystals += baseGain;
          this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + baseGain;
          if (this.pilotStats) {
            this.pilotStats.lifetimeCrystals = (this.pilotStats.lifetimeCrystals || 0) + baseGain;
            this.savePilotStats();
          }
          this.saveGold(this.totalCrystals);
          this.updateCrystalsDisplay();
          this.updateGameOverRestartBtn();

          if (finalCrystals) {
            finalCrystals.textContent = `+${this.crystalsEarnedThisRun.toLocaleString()} CR`;
          }
          const finalCrystalsBoosted = document.getElementById('final-crystals-boosted');
          if (finalCrystalsBoosted) {
            finalCrystalsBoosted.textContent = `2X (+${this.crystalsEarnedThisRun.toLocaleString()} CR)`;
            finalCrystalsBoosted.style.color = '#05ffa1';
          }
          if (btnDouble) {
            btnDouble.disabled = true;
            btnDouble.classList.remove('pulse');
            btnDouble.classList.remove('gold-shimmer-btn');
            btnDouble.classList.add('done');
            btnDouble.textContent = t('gameover_doubled');
          }

          sounds.playLevelUp();
          sounds.playJackpot();
          vibrate.success();
          this.showToast(t('toast_loot_doubled', { n: baseGain }), '#05ffa1');
          if (this.particles) {
            this.particles.spawnShockwave(this.width / 2, this.height * 0.45, '#05ffa1', 300);
            this.particles.spawnExplosion(this.width / 2, this.height * 0.45, '#05ffa1', 25, 4);
          }
        },
        (err) => {
          console.warn('2X Ganimet reklamı tamamlanmadı:', err);
          if (btnDouble) {
            btnDouble.disabled = false;
            btnDouble.innerHTML = `<span id="btn-double-crystals-text">${t('gameover_double_ad', { n: baseGain })}</span>`;
          }
          noteAdMiss(this, err);
          vibrate.medium();
        }
      );
    } else {
      this.showToast(t('toast_ad_not_ready'), '#ffbe0b');
      if (btnDouble) {
        btnDouble.disabled = false;
        btnDouble.innerHTML = `<span id="btn-double-crystals-text">${t('gameover_double_ad', { n: baseGain })}</span>`;
      }
    }
  }

  doubleVictoryCrystals() {
    if (this.victoryAdUsed) return;
    const btnVictory = document.getElementById('btn-victory-double');
    if (btnVictory) {
      btnVictory.disabled = true;
      btnVictory.textContent = t('ad_preparing');
    }

    const bonus = this.lastVictoryReward || 150;

    if (window.showRewardedAd) {
      window.showRewardedAd(
        (reward) => {
          this.victoryAdUsed = true;
          this.totalCrystals += bonus;
          this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + bonus;
          if (this.pilotStats) {
            this.pilotStats.lifetimeCrystals = (this.pilotStats.lifetimeCrystals || 0) + bonus;
            this.savePilotStats();
          }
          this.saveGold(this.totalCrystals);
          this.updateCrystalsDisplay();

          const victoryRewardCrystals = document.getElementById('victory-reward-crystals');
          if (victoryRewardCrystals) {
            victoryRewardCrystals.textContent = `+${(bonus * 2).toLocaleString()} CR (2X)`;
          }
          if (btnVictory) {
            btnVictory.disabled = true;
            btnVictory.classList.remove('pulse');
            btnVictory.classList.remove('gold-shimmer-btn');
            btnVictory.innerHTML = `<span>${t('victory_doubled_done', { n: bonus })}</span>`;
          }

          sounds.playLevelUp();
          sounds.playJackpot();
          vibrate.success();
          this.showToast(t('toast_loot_doubled', { n: bonus }), '#ffd700');
          if (this.particles) {
            this.particles.spawnShockwave(this.width / 2, this.height * 0.45, '#ffd700', 350);
            this.particles.spawnExplosion(this.width / 2, this.height * 0.45, '#ffd700', 30, 4);
          }
        },
        (err) => {
          console.warn('Zafer ganimeti reklamı tamamlanmadı:', err);
          if (btnVictory) {
            btnVictory.disabled = false;
            btnVictory.innerHTML = `
              <span class="btn-shimmer-badge"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10" style="margin-right:2px"><polygon points="2,1 8,1 8,5 5,8 2,5" fill="#ffd700"/></svg> 2X</span>
              <span id="btn-victory-double-text">${t('victory_double_ad', { n: bonus })}</span>
            `;
          }
          noteAdMiss(this, err);
          vibrate.medium();
        }
      );
    } else {
      this.showToast(t('toast_ad_not_ready'), '#ffbe0b');
      if (btnVictory) {
        btnVictory.disabled = false;
        btnVictory.innerHTML = `
          <span class="btn-shimmer-badge"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10" style="margin-right:2px"><polygon points="2,1 8,1 8,5 5,8 2,5" fill="#ffd700"/></svg> 2X</span>
          <span id="btn-victory-double-text">${t('victory_double_ad', { n: bonus })}</span>
        `;
      }
    }
  }

  claimMerchantAdGold() {
    if (this.merchantAdUsed) return;
    const btnMerchantAd = document.getElementById('btn-merchant-ad-gold');
    const textSpan = document.getElementById('btn-merchant-ad-gold-text');
    if (btnMerchantAd) {
      btnMerchantAd.disabled = true;
      if (textSpan) textSpan.textContent = t('ad_preparing');
    }

    if (window.showRewardedAd) {
      window.showRewardedAd(
        (reward) => {
          this.merchantAdUsed = true;
          const isLucky = Math.random() < 0.28;
          const gain = isLucky ? 320 : 180;
          this.totalCrystals += gain;
          this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + gain;
          if (this.pilotStats) {
            this.pilotStats.lifetimeCrystals = (this.pilotStats.lifetimeCrystals || 0) + gain;
            this.savePilotStats();
          }
          this.saveGold(this.totalCrystals);
          this.updateCrystalsDisplay();

          const merchantCrystalsDisplay = document.getElementById('merchant-crystals-display');
          if (merchantCrystalsDisplay) {
            merchantCrystalsDisplay.textContent = this.totalCrystals.toLocaleString();
          }

          if (btnMerchantAd) {
            btnMerchantAd.disabled = true;
            btnMerchantAd.classList.remove('pulse');
            btnMerchantAd.classList.remove('gold-shimmer-btn');
            if (textSpan) textSpan.textContent = t('merch_ad_done');
          }

          // Kaçakçı ürünlerini yeniden render et (yeni bütçeyle ürünler açılabilir!)
          this.renderMerchantItems();

          sounds.playLevelUp();
          sounds.playJackpot();
          vibrate.success();
          this.showToast(t('toast_smuggler_cr', { n: gain }), '#ffd700');
        },
        (err) => {
          console.warn('Kaçakçı desteği reklamı tamamlanmadı:', err);
          if (btnMerchantAd) {
            btnMerchantAd.disabled = false;
            if (textSpan) textSpan.textContent = t('merch_ad_ready');
          }
          noteAdMiss(this, err);
          vibrate.medium();
        }
      );
    } else {
      this.showToast(t('toast_ad_not_ready'), '#ffbe0b');
      if (btnMerchantAd) {
        btnMerchantAd.disabled = false;
        if (textSpan) textSpan.textContent = t('merch_ad_ready');
      }
    }
  }

  flashEventBanner(message, tone = 'info', duration = 3200) {
    flashEventBanner(message, tone, duration);
  }

  showToast(message, color = '#00f0ff') {
    const existing = document.getElementById('floating-game-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'floating-game-toast';
    toast.style.cssText = `
      position: fixed;
      top: 55px;
      left: 50%;
      transform: translateX(-50%) translateY(-20px);
      background: rgba(12, 18, 36, 0.95);
      border: 1.5px solid ${color};
      color: ${color};
      padding: 10px 18px;
      border-radius: 9999px;
      font-family: var(--font-display, monospace);
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 0.5px;
      box-shadow: 0 0 20px rgba(255, 190, 11, 0.45);
      z-index: 999999;
      pointer-events: none;
      transition: all 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      opacity: 0;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.transform = 'translateX(-50%) translateY(0)';
      toast.style.opacity = '1';
    });

    setTimeout(() => {
      toast.style.transform = 'translateX(-50%) translateY(-20px)';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 250);
    }, 2400);
  }

  // === DİNAMİK HARCAMA & ALTIN/KRİSTAL PATLAMASI EFEKTİ ===
  triggerSpendingEffect(sourceEl, cost, label = null) {
    if (!sourceEl) return;
    const crystalLabel = (label && label !== 'KRİSTAL') ? label : (t('hangar_crystals') || 'CRYSTALS').toUpperCase();
    const rect = sourceEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    // 1. Buton üzerinde parlama ve vuruş tepkisi
    sourceEl.classList.add('btn-purchased-burst');
    setTimeout(() => {
      sourceEl.classList.remove('btn-purchased-burst');
    }, 450);

    // 2. Kapsayıcı katman
    let container = document.getElementById('spend-burst-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'spend-burst-container';
      container.className = 'spend-burst-container';
      document.body.appendChild(container);
    }

    // 3. Yükselen Harcama Rozeti (-1,800 KRİSTAL)
    const badge = document.createElement('div');
    badge.className = 'spend-floating-badge';
    badge.style.left = `${cx}px`;
    badge.style.top = `${cy}px`;
    badge.innerHTML = `
      <svg class="pixel-icon pixel-icon-sm" viewBox="0 0 10 10"><polygon points="5,1 9,4 5,9 1,4" fill="#ffd700" stroke="#ffbe0b" stroke-width="0.8"/></svg>
      <span>-${cost.toLocaleString()} ${crystalLabel}</span>
    `;
    container.appendChild(badge);
    setTimeout(() => badge.remove(), 950);

    // 4. Havaya fırlayan 30 Adet Altın / Kristal Parçacığı (360 derece patlama + yukarı süzülüş)
    const count = 30;
    const gemChars = ['◆', '▲', '●', '■'];
    const colors = ['#ffd700', '#ffbe0b', '#05ffa1', '#ffffff', '#ff9100'];

    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'spend-coin-particle';
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;

      const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.4 - 0.2);
      const dist = 45 + Math.random() * 85;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - (30 + Math.random() * 50);
      const dur = 0.55 + Math.random() * 0.4;
      const rot = (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360);
      const scale = 0.2 + Math.random() * 0.4;

      p.style.setProperty('--p-dx', `${dx}px`);
      p.style.setProperty('--p-dy', `${dy}px`);
      p.style.setProperty('--p-dur', `${dur}s`);
      p.style.setProperty('--p-rot', `${rot}deg`);
      p.style.setProperty('--p-scale', `${scale}`);

      p.style.color = colors[Math.floor(Math.random() * colors.length)];
      p.textContent = gemChars[Math.floor(Math.random() * gemChars.length)];

      container.appendChild(p);
      setTimeout(() => p.remove(), (dur + 0.1) * 1000);
    }

    // 5. Üst Kristal Sayacını Titret ve Parlat
    const crystalEls = [
      document.getElementById('hangar-crystals-display'),
      document.getElementById('hangar-crystals-val'),
      document.getElementById('total-crystals-display')
    ];
    crystalEls.forEach(el => {
      if (el) {
        el.classList.add('crystals-spend-pulse');
        setTimeout(() => el.classList.remove('crystals-spend-pulse'), 650);
      }
    });

    // 6. Titreşim ve Ses
    vibrate.success();
    sounds.playJackpot();
    if (sounds.playGemPickup) sounds.playGemPickup();
  }

  startShipTestFlight(skinId) {
    if (!this.skins || !this.skins[skinId]) return;
    sounds.init();
    sounds.playWarpDrive();
    vibrate.medium();

    this.preTestSkinId = this.currentSkinId;
    this.preTestMode = this.currentMode;
    this.isTestFlight = true;
    this.testFlightTimer = 15 * 60;
    this.currentSkinId = skinId;

    if (hangarModal) hangarModal.classList.add('hidden');
    this.startNewGame();
    // Boost weapons and activate Overdrive surge + ready Ultimate so the ship feels awesome to test
    if (this.player) {
      this.player.upgrades.laser = Math.max(2, this.player.upgrades.laser || 1);
      this.player.upgrades.fireRate = Math.max(2, this.player.upgrades.fireRate || 1);
      this.player.overchargeTimer = 180;
      this.player.feverCharge = 100;
      this.player.invulnerableTimer = 90;
      this.updateHUD();
    }
    this.showToast(`[TEST] ${t('ship_' + skinId + '_name')} (15 sn)`, this.skins[skinId].primary || '#00f0ff');
  }

  endShipTestFlight() {
    if (!this.isTestFlight) return;
    this.isTestFlight = false;
    this.testFlightTimer = 0;
    const testedSkinId = this.currentSkinId;
    if (this.preTestSkinId) {
      this.currentSkinId = this.preTestSkinId;
    }
    if (this.preTestMode) {
      this.currentMode = this.preTestMode;
    }

    this.state = 'MENU';
    this.releaseWakeLock();
    sounds.setBossEnraged(false);
    sounds.setBossMode(false);
    sounds.stopBGM();
    sounds.playCardSelect();
    vibrate.light();

    try {
      notifications.requestPermissionAfterFlight(totalFlights);
      notifications.scheduleNextDailyNotification();
    } catch (e) {}

    hud.classList.add('hidden');
    if (ultimateBtnContainer) ultimateBtnContainer.classList.add('hidden');
    if (miniQuestCard) miniQuestCard.classList.add('hidden');
    if (levelModal) levelModal.classList.add('hidden');
    if (luckyChestModal) luckyChestModal.classList.add('hidden');
    if (pauseModal) pauseModal.classList.add('hidden');
    if (gameoverModal) gameoverModal.classList.add('hidden');
    if (startScreen) startScreen.classList.remove('hidden');

    this.inspectedSkinId = testedSkinId;
    this.openHangar();
    this.switchHangarTab('skins');
    const testedName = (this.skins && this.skins[testedSkinId]) ? this.skins[testedSkinId].name : 'Gemi';
    const testedColor = (this.skins && this.skins[testedSkinId]) ? this.skins[testedSkinId].primary : '#00f0ff';
    this.showToast(`${testedName} test sürüşü bitti. Hangardan kilidini açabilirsin.`, testedColor);
  }

  renderHangarSkins() {
    if (!skinsContainer) return;
    skinsContainer.innerHTML = '';

    if (!this.inspectedSkinId || !this.skins[this.inspectedSkinId]) {
      this.inspectedSkinId = this.currentSkinId || 'cyberpunk';
    }
    const inspected = this.skins[this.inspectedSkinId] || this.skins.cyberpunk;
    const isInspectedUnlocked = this.unlockedSkins.includes(inspected.id);
    const isInspectedEquipped = this.currentSkinId === inspected.id;

    // 1. ÜST CANLI İNCELEME PODU (HOLOGRAPHIC INSPECTION PODIUM)
    const showcase = document.createElement('div');
    showcase.className = 'hangar-showcase';

    const shipStars = this.getShipStars(inspected.id);
    const starMult = 1 + (shipStars - 1) * 0.10;
    const baseStats = inspected.stats || { dmg: 100, shield: 100, speed: 100, magnet: 100 };
    const scaledDmg = Math.round(baseStats.dmg * starMult);
    const scaledShield = Math.round(baseStats.shield * starMult);
    const scaledSpeed = Math.round(baseStats.speed * starMult);
    const scaledMagnet = baseStats.magnet;

    const dmgPct = Math.min(100, Math.round((scaledDmg / 180) * 100));
    const shieldPct = Math.min(100, Math.round((scaledShield / 180) * 100));
    const speedPct = Math.min(100, Math.round((scaledSpeed / 180) * 100));
    const magnetPct = Math.min(100, Math.round((scaledMagnet / 160) * 100));

    let actionBtnText = '';
    let actionBtnClass = '';
    if (isInspectedEquipped) {
      actionBtnText = `${getPixelIconSvg('check', 'sm')} <span>${t('status_equipped') || 'GÖREVDE KUŞANILDI'}</span>`;
      actionBtnClass = 'btn-showcase-equipped';
    } else if (isInspectedUnlocked) {
      actionBtnText = `${getPixelIconSvg('energy', 'sm')} <span>${t('btn_equip') || 'KUŞAN'}</span>`;
      actionBtnClass = 'btn-showcase-equip';
    } else {
      const canAfford = this.totalCrystals >= inspected.cost;
      const buyText = t('btn_buy_ship', { c: inspected.cost.toLocaleString() }) || `${inspected.cost.toLocaleString()} CR SATIN AL`;
      actionBtnText = `${getPixelIconSvg(canAfford ? 'crystal' : 'lock', 'sm')} <span>${buyText}</span>`;
      actionBtnClass = canAfford ? 'btn-showcase-buy' : 'btn-showcase-locked';
    }

    showcase.innerHTML = `
      <div class="showcase-stage">
        <div class="showcase-glow-ring" style="border-color: ${inspected.primary}44; box-shadow: 0 0 30px ${inspected.primary}33;"></div>
        <div class="showcase-vessel-art">
          ${getShipPixelSvg(inspected.id, 76)}
        </div>
        <div class="showcase-pedestal">
          <div class="pedestal-line" style="background: linear-gradient(90deg, transparent, ${inspected.primary}, transparent);"></div>
        </div>
      </div>

      <div class="showcase-details">
        <div class="showcase-header-row">
          <div class="showcase-name-wrap">
            <span class="showcase-title">${t('ship_' + inspected.id + '_name')}</span>
            <span class="showcase-subtitle">${t('ship_' + inspected.id + '_title')}</span>
          </div>
          <span class="showcase-status-badge ${isInspectedEquipped ? 'badge-equipped' : (isInspectedUnlocked ? 'badge-owned' : 'badge-locked')}" style="${isInspectedUnlocked && !isInspectedEquipped ? 'cursor:pointer; padding: 4px 10px; font-weight:800; border: 1px solid rgba(0, 240, 255, 0.4);' : ''}">
            ${isInspectedEquipped ? (t('status_equipped') || 'KUŞANILDI') : (isInspectedUnlocked ? `<svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10" style="vertical-align:middle; margin-right:3px;"><path d="M5 0L1 6h4l-1 4 5-6H5l1-4z" fill="currentColor"/></svg>${t('btn_equip') || 'KUŞAN'}` : (t('status_locked') || 'KİLİTLİ'))}
          </span>
        </div>

        ${isInspectedUnlocked ? `
        <div class="hangar-ship-star-row menu-ship-star-row" style="margin: 6px 0 8px 0; padding: 4px 8px; background: rgba(255,255,255,0.03); border-radius: 8px; border: 1px solid rgba(255,215,0,0.15); display: flex; align-items: center; justify-content: space-between;">
          <div class="menu-ship-stars" title="${t('rank_rookie') || 'Gemi Rütbesi'}">
            ${[1, 2, 3, 4, 5].map(s => `<span class="star-icon ${s <= shipStars ? 'active' : ''}">${s <= shipStars ? '★' : '☆'}</span>`).join('')}
          </div>
          <button class="btn-ship-starup btn-hangar-starup ${shipStars >= 5 ? 'maxed' : ''}" type="button" title="${t('starup_btn') || 'Yıldız Yükselt'}">
            <span class="starup-icon">★+</span>
            <span class="starup-cost">${shipStars >= 5 ? t('starup_max') : `${this.getStarUpCost(shipStars).toLocaleString()} CR`}</span>
          </button>
        </div>` : ''}

        <div class="showcase-perk-box" style="border-left-color: ${inspected.primary};">
          <div class="showcase-perk-title" style="color: ${inspected.primary};">
            ${t('ship_' + inspected.id + '_perk_title')}
          </div>
          <div class="showcase-perk-desc">${t('ship_' + inspected.id + '_perk_desc')}</div>
        </div>

        <div class="showcase-stats-grid">
          <div class="stat-bar-group">
            <div class="stat-bar-label"><span>${t('stat_dmg')}</span><span class="stat-num">${scaledDmg}%</span></div>
            <div class="stat-bar-track"><div class="stat-bar-fill fill-dmg" style="width: ${dmgPct}%;"></div></div>
          </div>
          <div class="stat-bar-group">
            <div class="stat-bar-label"><span>${t('stat_shield')}</span><span class="stat-num">${scaledShield}%</span></div>
            <div class="stat-bar-track"><div class="stat-bar-fill fill-shield" style="width: ${shieldPct}%;"></div></div>
          </div>
          <div class="stat-bar-group">
            <div class="stat-bar-label"><span>${t('stat_speed')}</span><span class="stat-num">${scaledSpeed}%</span></div>
            <div class="stat-bar-track"><div class="stat-bar-fill fill-speed" style="width: ${speedPct}%;"></div></div>
          </div>
          <div class="stat-bar-group">
            <div class="stat-bar-label"><span>${t('stat_magnet')}</span><span class="stat-num">${scaledMagnet}%</span></div>
            <div class="stat-bar-track"><div class="stat-bar-fill fill-magnet" style="width: ${magnetPct}%;"></div></div>
          </div>
        </div>

        <div class="showcase-actions-row">
          <button class="showcase-action-btn ${actionBtnClass}">
            ${actionBtnText}
          </button>
          <button class="showcase-test-btn" title="${t('test_flight_tooltip') || '15 Saniye Ücretsiz Test Sürüşü'}">
            ${t('btn_test_flight')}
          </button>
        </div>
      </div>
    `;

    const hangarStarBtn = showcase.querySelector('.btn-hangar-starup');
    if (hangarStarBtn) {
      hangarStarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sounds.init();
        if (!isInspectedUnlocked) return;
        const currentStars = this.getShipStars(inspected.id);
        if (currentStars >= 5) {
          this.showToast(t('starup_max'), '#ffd700');
          return;
        }
        const cost = this.getStarUpCost(currentStars);
        if (this.totalCrystals < cost) {
          if (sounds.playError) sounds.playError();
          vibrate.light();
          this.showToast(t('starup_toast_insufficient'), '#ff0055');
          return;
        }
        this.totalCrystals -= cost;
        localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
        this.updateCrystalsDisplay();
        this.setShipStars(inspected.id, currentStars + 1);
        if (sounds.playUpgrade) sounds.playUpgrade();
        else if (sounds.playLevelUp) sounds.playLevelUp();
        vibrate.medium();
        this.triggerSpendingEffect(hangarStarBtn, cost, 'KRİSTAL');
        this.showToast(t('starup_toast_success', { n: currentStars + 1 }), '#ffd700');
        this.renderHangarSkins();
        this.updateMenuShipPreview();
      });
    }

    const showcaseTestBtn = showcase.querySelector('.showcase-test-btn');
    if (showcaseTestBtn) {
      showcaseTestBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.startShipTestFlight(inspected.id);
      });
    }

    const showcaseBadge = showcase.querySelector('.showcase-status-badge');
    if (showcaseBadge && isInspectedUnlocked && !isInspectedEquipped) {
      showcaseBadge.addEventListener('click', (e) => {
        e.stopPropagation();
        sounds.init();
        this.currentSkinId = inspected.id;
        localStorage.setItem('neon_current_skin', inspected.id);
        localStorage.setItem('neon_equipped_skin', inspected.id);
        sounds.playCardSelect();
        vibrate.light();
        this.showToast(t('toast_ship_on', { name: t('ship_' + inspected.id + '_name') }), inspected.primary || '#00f0ff');
        this.renderHangarSkins();
        this.updateMenuShipPreview();
      });
    }

    const showcaseBtn = showcase.querySelector('.showcase-action-btn');
    if (showcaseBtn) {
      showcaseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sounds.init();
        if (isInspectedUnlocked) {
          if (!isInspectedEquipped) {
            this.currentSkinId = inspected.id;
            localStorage.setItem('neon_current_skin', inspected.id);
            localStorage.setItem('neon_equipped_skin', inspected.id);
            sounds.playCardSelect();
            vibrate.light();
            this.showToast(t('toast_ship_on', { name: t('ship_' + inspected.id + '_name') }), inspected.primary || '#00f0ff');
            this.renderHangarSkins();
            this.updateMenuShipPreview();
          }
        } else if (this.totalCrystals >= inspected.cost) {
          const cost = inspected.cost;
          this.totalCrystals -= cost;
          localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
          this.unlockedSkins.push(inspected.id);
          localStorage.setItem('neon_unlocked_skins', JSON.stringify(this.unlockedSkins));
          this.currentSkinId = inspected.id;
          localStorage.setItem('neon_current_skin', inspected.id);
          localStorage.setItem('neon_equipped_skin', inspected.id);
          
          // Görsel Altın/Kristal Harcama Patlaması Efekti
          this.triggerSpendingEffect(showcaseBtn, cost, 'KRİSTAL');

          sounds.playLevelUp();
          this.showToast(t('toast_ship_bought', { name: t('ship_' + inspected.id + '_name') }), '#ffd700');
          this.updateCrystalsDisplay();

          // Efektin ekranda hissedilmesi için pürüzsüz kısa gecikmeyle arayüzü güncelle
          setTimeout(() => {
            this.renderHangarSkins();
            this.updateMenuShipPreview();
          }, 320);
        } else {
          vibrate.medium();
          this.showToast(t('toast_short_cr', { n: (inspected.cost - this.totalCrystals).toLocaleString() }), '#ff0055');
        }
      });
    }

    skinsContainer.appendChild(showcase);

    // 2. ALT GEMİ SEÇİM GALERİSİ (SHIP ROSTER GALLERY)
    const gallerySection = document.createElement('div');
    gallerySection.className = 'hangar-gallery-section';
    gallerySection.innerHTML = `<div class="gallery-section-title">${t('hangar_gallery', { u: this.unlockedSkins.length, t: Object.keys(this.skins).length })}</div>`;

    const galleryGrid = document.createElement('div');
    galleryGrid.className = 'hangar-gallery-grid';

    this.skinOrder.map(id => this.skins[id]).filter(Boolean).forEach(skin => {
      const isUnlocked = this.unlockedSkins.includes(skin.id);
      const isEquipped = this.currentSkinId === skin.id;
      const isSelected = this.inspectedSkinId === skin.id;

      const card = document.createElement('div');
      card.className = `hangar-mini-card ${isSelected ? 'selected' : ''} ${isEquipped ? 'equipped' : ''} ${!isUnlocked ? 'locked' : ''}`;

      card.innerHTML = `
        <div class="mini-card-art">
          ${getShipPixelSvg(skin.id, 44)}
        </div>
        <div class="mini-card-info">
          <span class="mini-card-title">${t('ship_' + skin.id + '_name')}${isUnlocked ? ` <span style="color:#ffd700;font-size:11px;font-weight:700;">★${this.getShipStars(skin.id)}</span>` : ''}</span>
          <span class="mini-card-tag ${isEquipped ? 'tag-eq' : (isUnlocked ? 'tag-un' : 'tag-lock')}">
            ${isEquipped ? t('status_equipped') : (isUnlocked ? t('status_owned') : `${skin.cost} CR`)}
          </span>
        </div>
      `;

      card.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        vibrate.light();
        this.inspectedSkinId = skin.id;
        if (isUnlocked && !isEquipped) {
          this.currentSkinId = skin.id;
          localStorage.setItem('neon_current_skin', skin.id);
          localStorage.setItem('neon_equipped_skin', skin.id);
          this.showToast(t('toast_ship_on', { name: t('ship_' + skin.id + '_name') }), skin.primary || '#00f0ff');
          this.updateMenuShipPreview();
        }
        this.renderHangarSkins();
      });

      galleryGrid.appendChild(card);
    });

    gallerySection.appendChild(galleryGrid);
    skinsContainer.appendChild(gallerySection);
  }

  renderHangarDrones() {
    if (!dronesContainer) return;
    dronesContainer.innerHTML = '';

    const banner = document.createElement('div');
    banner.className = 'hangar-section-banner';
    banner.innerHTML = `
      <div class="banner-badge">${t('drone_banner')}</div>
      <div class="banner-hint">${t('drone_hint')}</div>
    `;
    dronesContainer.appendChild(banner);

    const upgradeCosts = [0, 350, 700, 1300, 2200, 3500]; // Lvl 1 -> 5 maliyetleri
    const droneRoleBadges = {
      striker: t('drone_role_striker'),
      missile: t('drone_role_missile'),
      medic: t('drone_role_medic'),
      tesla: t('drone_role_tesla'),
      clone: t('drone_role_clone'),
      twin: t('drone_role_ad')
    };

    Object.values(this.hangarDrones).forEach(drone => {
      const currentLvl = this.droneLevels[drone.id] || 0;
      const isUnlocked = currentLvl > 0;
      const isEquipped = this.equippedDroneId === drone.id && isUnlocked;
      const nextRank = currentLvl + 1;
      const upgradeIsAd = isUnlocked && ! (currentLvl >= 5) && this.isAdRank(nextRank, 5);
      const nextCost = upgradeCosts[nextRank] || 99999;
      const isMax = currentLvl >= 5;
      const adsNeed = drone.adsRequired || 0;
      const adsHave = adsNeed ? this.getAdProgress('drone:' + drone.id) : 0;

      const card = document.createElement('div');
      card.className = `drone-bay-card ${isEquipped ? 'equipped' : ''} ${!isUnlocked ? 'locked' : ''}`;

      const roleText = droneRoleBadges[drone.id] || t('tab_drones');
      const droneName = t('drone_' + drone.id + '_name');
      const droneDesc = t('drone_' + drone.id + '_desc');

      card.innerHTML = `
        <div class="drone-dock-pad" style="border-color: ${drone.color}55; box-shadow: inset 0 0 12px ${drone.color}22;">
          <svg viewBox="0 0 32 32" width="38" height="38">
            ${drone.id === 'clone' ? `
              <path d="M16 4 L26 26 L19 22 L16 26 L13 22 L6 26 Z" fill="${drone.color}" />
              <rect x="15" y="11" width="2" height="6" fill="#ffffff" />
            ` : `
              <circle cx="16" cy="16" r="10" fill="none" stroke="${drone.color}" stroke-width="2"/>
              <circle cx="16" cy="16" r="4" fill="${drone.color}"/>
              <line x1="16" y1="2" x2="16" y2="6" stroke="${drone.color}" stroke-width="2"/>
              <line x1="16" y1="26" x2="16" y2="30" stroke="${drone.color}" stroke-width="2"/>
              <line x1="2" y1="16" x2="6" y2="16" stroke="${drone.color}" stroke-width="2"/>
              <line x1="26" y1="16" x2="30" y2="16" stroke="${drone.color}" stroke-width="2"/>
            `}
          </svg>
        </div>
        <div class="drone-bay-info">
          <div class="drone-title-row">
            <span class="drone-name">${droneName}</span>
            <span class="drone-role-badge" style="color: ${drone.color}; background: ${drone.color}22; border: 1px solid ${drone.color}44;">${roleText}</span>
          </div>
          <div class="drone-stars-ladder">
            <span class="px-star-row">${pixelPips(currentLvl, 5)}</span>
            <span style="font-size: 8.5px; color: #94a3b8; font-weight: 800; margin-left: 4px;">${isUnlocked ? (t('drone_lvl_short', { n: currentLvl }) || `LVL ${currentLvl}/5`) : t('status_locked')}</span>
          </div>
          <div class="drone-desc">${droneDesc}</div>
        </div>
        <div class="drone-action-col">
          <button class="drone-btn-equip ${isEquipped ? 'is-equipped' : isUnlocked ? 'can-equip' : 'must-buy'}" type="button">
            ${isEquipped ? t('drone_duty') : isUnlocked ? t('btn_equip') : (adsNeed ? t('ad_progress_btn', { n: adsHave, m: adsNeed }) : `${drone.cost} CR`)}
          </button>
          ${isUnlocked && !isMax ? `<button class="drone-btn-upgrade" type="button">${upgradeIsAd ? t('ad_rank_btn') : `▲ +${nextCost} CR`}</button>` : ''}
        </div>
      `;

      // Kart veya Kuşan Butonuna Basınca
      const handleEquipOrBuy = () => {
        sounds.init();
        if (isUnlocked) {
          this.equippedDroneId = drone.id;
          localStorage.setItem('neon_equipped_drone', drone.id);
          sounds.playCardSelect();
          vibrate.light();
          this.showToast(t('toast_drone_on', { name: droneName }), drone.color);
          this.renderHangarDrones();
        } else if (adsNeed) {
          this.playPurchaseAd(() => {
            const seen = this.addAdProgress('drone:' + drone.id);
            if (seen >= adsNeed) {
              this.droneLevels[drone.id] = 1;
              localStorage.setItem('neon_drone_levels', JSON.stringify(this.droneLevels));
              this.equippedDroneId = drone.id;
              localStorage.setItem('neon_equipped_drone', drone.id);
              sounds.playLevelUp();
              this.showToast(t('toast_drone_join', { name: droneName }), '#ffd700');
            } else {
              this.showToast(t('ad_progress_btn', { n: seen, m: adsNeed }), drone.color);
            }
            this.renderHangarDrones();
          });
        } else if (this.totalCrystals >= drone.cost) {
          const cost = drone.cost;
          this.totalCrystals -= cost;
          localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
          this.droneLevels[drone.id] = 1;
          localStorage.setItem('neon_drone_levels', JSON.stringify(this.droneLevels));
          this.equippedDroneId = drone.id;
          localStorage.setItem('neon_equipped_drone', drone.id);
          this.triggerSpendingEffect(equipBtn, cost, 'KRİSTAL');
          sounds.playLevelUp();
          this.showToast(t('toast_drone_join', { name: droneName }), '#ffd700');
          this.updateCrystalsDisplay();
          setTimeout(() => this.renderHangarDrones(), 300);
        } else {
          vibrate.medium();
          this.showToast(t('toast_short_cr', { n: drone.cost - this.totalCrystals }), '#ff0055');
        }
      };

      const equipBtn = card.querySelector('.drone-btn-equip');
      if (equipBtn) {
        equipBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          handleEquipOrBuy();
        });
      }

      card.addEventListener('click', (e) => {
        if (e.target.closest('.drone-btn-upgrade')) return;
        handleEquipOrBuy();
      });

      // Drone Seviye Yükseltme
      const upBtn = card.querySelector('.drone-btn-upgrade');
      if (upBtn) {
        upBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          sounds.init();
          if (upgradeIsAd && currentLvl < 5) {
            this.playPurchaseAd(() => {
              this.droneLevels[drone.id] = currentLvl + 1;
              localStorage.setItem('neon_drone_levels', JSON.stringify(this.droneLevels));
              sounds.playLevelUp();
              vibrate.success();
              this.showToast(t('toast_drone_level', { name: droneName, n: currentLvl + 1 }), '#ffd700');
              this.renderHangarDrones();
            });
            return;
          }
          if (this.totalCrystals >= nextCost && currentLvl < 5) {
            this.totalCrystals -= nextCost;
            localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
            this.droneLevels[drone.id] = currentLvl + 1;
            localStorage.setItem('neon_drone_levels', JSON.stringify(this.droneLevels));
            sounds.playLevelUp();
            vibrate.success();
            this.showToast(t('toast_drone_level', { name: droneName, n: currentLvl + 1 }), '#ffd700');
            this.updateCrystalsDisplay();
            this.renderHangarDrones();
          } else {
            vibrate.medium();
            this.showToast(t('toast_upgrade_short', { n: nextCost - this.totalCrystals }), '#ff0055');
          }
        });
      }

      dronesContainer.appendChild(card);
    });
  }

  renderHangarTrails() {
    if (!trailsContainer) return;
    trailsContainer.innerHTML = '';

    const banner = document.createElement('div');
    banner.className = 'hangar-section-banner';
    banner.style.gridColumn = '1 / -1';
    banner.innerHTML = `
      <div class="banner-badge">${t('trail_banner')}</div>
      <div class="banner-hint">${t('trail_hint')}</div>
    `;
    trailsContainer.appendChild(banner);

    if (!Array.isArray(this.unlockedTrails)) {
      this.unlockedTrails = ['default'];
    }
    if (!this.unlockedTrails.includes('default')) {
      this.unlockedTrails.push('default');
    }

    Object.values(this.trails).forEach(tr => {
      const isUnlocked = this.unlockedTrails.includes(tr.id);
      const isEquipped = this.equippedTrailId === tr.id;

      const card = document.createElement('div');
      card.className = `trail-card ${isEquipped ? 'equipped' : ''} ${!isUnlocked ? 'locked' : ''}`;

      const adsNeed = tr.adsRequired || 0;
      const adsHave = adsNeed ? this.getAdProgress('trail:' + tr.id) : 0;
      let badgeText = isEquipped ? t('status_equipped') : (isUnlocked ? t('btn_equip') : (adsNeed ? t('ad_progress_btn', { n: adsHave, m: adsNeed }) : `${tr.cost} CR`));
      const trailName = t('trail_' + tr.id + '_name');
      const trailDesc = t('trail_' + tr.id + '_desc');
      let badgeClass = isEquipped ? 'equipped' : (isUnlocked ? 'unlocked' : 'locked');

      card.innerHTML = `
        <div class="trail-chamber-art" style="box-shadow: inset 0 0 16px ${tr.color}33;">
          <svg viewBox="0 0 32 32" width="40" height="40">
            <line x1="8" y1="28" x2="8" y2="4" stroke="${tr.color}" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="24" y1="28" x2="24" y2="4" stroke="${tr.color}" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="8" cy="10" r="2.5" fill="#ffffff"/>
            <circle cx="24" cy="10" r="2.5" fill="#ffffff"/>
            <circle cx="16" cy="18" r="4" fill="${tr.color}" opacity="0.85"/>
            <circle cx="16" cy="12" r="2" fill="#ffffff" opacity="0.9"/>
          </svg>
        </div>
        <span class="trail-card-title">${trailName}</span>
        <span class="trail-card-desc">${trailDesc}</span>
        <button class="trail-card-btn ${badgeClass}" type="button">${badgeText}</button>
      `;

      card.addEventListener('click', () => {
        sounds.init();
        if (isUnlocked) {
          this.equippedTrailId = tr.id;
          localStorage.setItem('neon_equipped_trail', tr.id);
          sounds.playCardSelect();
          vibrate.light();
          this.showToast(t('toast_trail_on', { name: trailName }), tr.color);
          this.renderHangarTrails();
        } else if (tr.adsRequired) {
          this.playPurchaseAd(() => {
            const seen = this.addAdProgress('trail:' + tr.id);
            if (seen >= tr.adsRequired) {
              this.unlockedTrails.push(tr.id);
              localStorage.setItem('neon_unlocked_trails', JSON.stringify(this.unlockedTrails));
              this.equippedTrailId = tr.id;
              localStorage.setItem('neon_equipped_trail', tr.id);
              sounds.playLevelUp();
              this.showToast(t('toast_trail_unlock', { name: trailName }), '#ffd700');
            } else {
              this.showToast(t('ad_progress_btn', { n: seen, m: tr.adsRequired }), tr.color);
            }
            this.renderHangarTrails();
          });
        } else if (this.totalCrystals >= tr.cost) {
          const cost = tr.cost;
          this.totalCrystals -= cost;
          localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
          this.unlockedTrails.push(tr.id);
          localStorage.setItem('neon_unlocked_trails', JSON.stringify(this.unlockedTrails));
          this.equippedTrailId = tr.id;
          localStorage.setItem('neon_equipped_trail', tr.id);
          const btn = card.querySelector('.trail-card-btn') || card;
          this.triggerSpendingEffect(btn, cost, 'KRİSTAL');
          sounds.playLevelUp();
          this.showToast(t('toast_trail_unlock', { name: trailName }), '#ffd700');
          this.updateCrystalsDisplay();
          setTimeout(() => this.renderHangarTrails(), 300);
        } else {
          vibrate.medium();
          this.showToast(t('toast_short_cr', { n: tr.cost - this.totalCrystals }), '#ff0055');
        }
      });

      trailsContainer.appendChild(card);
    });
  }

  getBoostersCatalog() {
    const revives = parseInt(localStorage.getItem('neon_bonus_revives') || '0', 10);
    const damageBuff = parseInt(localStorage.getItem('neon_boost_damage') || '0', 10);
    const magnetBuff = parseInt(localStorage.getItem('neon_boost_magnet') || '0', 10);
    const overdrive = parseInt(localStorage.getItem('neon_boost_overdrive') || '0', 10);
    const rerolls = parseInt(localStorage.getItem('neon_boost_rerolls') || '0', 10);
    const crystal = parseInt(localStorage.getItem('neon_boost_crystal') || '0', 10);
    const shield = parseInt(localStorage.getItem('neon_boost_shield') || '0', 10);

    return [
      {
        id: 'revive',
        name: 'ACİL DURUM DİRİLME',
        tag: '+1 CAN YEDEĞİ',
        icon: `<svg viewBox="0 0 24 24" width="34" height="34"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" fill="rgba(5,255,161,0.18)" stroke="#05ffa1" stroke-width="2"/><path d="M12 7v10M7 12h10" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/></svg>`,
        desc: 'Gemi patladığında reklamsız anında dirilme hakkı depolar.',
        stock: revives,
        cost: 350,
        color: '#05ffa1',
        storageKey: 'neon_bonus_revives',
        amount: 1
      },
      {
        id: 'damage',
        name: 'PLAZMA SÜPERŞARJ',
        tag: '+%25 SAF HASAR',
        icon: `<svg viewBox="0 0 24 24" width="34" height="34"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" fill="rgba(255,0,85,0.18)" stroke="#ff0055" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="#ffbe0b"/></svg>`,
        desc: 'Sonraki oyunda tüm silahlara +%25 saf hasar bonusu sağlar.',
        stock: damageBuff,
        cost: 160,
        color: '#ff0055',
        storageKey: 'neon_boost_damage',
        amount: 1
      },
      {
        id: 'magnet',
        name: 'GRAVİTASYON VAKUMU',
        tag: '+%80 ÇEKİM ALANI',
        icon: `<svg viewBox="0 0 24 24" width="34" height="34"><path d="M4 4v7a8 8 0 0 0 16 0V4h-4v7a4 4 0 0 1-8 0V4H4z" fill="rgba(168,85,247,0.18)" stroke="#a855f7" stroke-width="2"/><rect x="4" y="4" width="4" height="3" fill="#ff0055"/><rect x="16" y="4" width="4" height="3" fill="#00f0ff"/></svg>`,
        desc: 'Sonraki oyunda kristal çekim menzilini +%80 artırır.',
        stock: magnetBuff,
        cost: 140,
        color: '#a855f7',
        storageKey: 'neon_boost_magnet',
        amount: 1
      },
      {
        id: 'overdrive',
        name: 'OVERDRIVE REAKTÖRÜ',
        tag: '%50 HAZIR SÜPER GÜÇ',
        icon: `<svg viewBox="0 0 24 24" width="34" height="34"><polygon points="13,2 4,14 11,14 9,22 20,10 13,10" fill="#ffd700"/><circle cx="12" cy="12" r="10" fill="none" stroke="#ffd700" stroke-width="1.5" stroke-dasharray="3,3"/></svg>`,
        desc: 'Sonraki oyuna %50 hazır Süper Güç barıyla başlatır.',
        stock: overdrive,
        cost: 200,
        color: '#ffd700',
        storageKey: 'neon_boost_overdrive',
        amount: 1
      },
      {
        id: 'reroll',
        name: 'TAKTİKSEL ZAR PAKETİ',
        tag: '+2 KART YENİLEME',
        icon: `<svg viewBox="0 0 24 24" width="34" height="34"><rect x="3" y="3" width="18" height="18" rx="4" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="2"/><circle cx="8" cy="8" r="1.8" fill="#ffffff"/><circle cx="16" cy="8" r="1.8" fill="#ffffff"/><circle cx="12" cy="12" r="1.8" fill="#00f0ff"/><circle cx="8" cy="16" r="1.8" fill="#ffffff"/><circle cx="16" cy="16" r="1.8" fill="#ffffff"/></svg>`,
        desc: 'Seviye atlama kartlarını +2 kez ekstra yenileme hakkı verir.',
        stock: rerolls,
        cost: 150,
        color: '#38bdf8',
        storageKey: 'neon_boost_rerolls',
        amount: 2
      },
      {
        id: 'crystal',
        name: 'KRİSTAL RADAR SİNYALİ',
        tag: '+%50 KRİSTAL KAZANCI',
        icon: `<svg viewBox="0 0 24 24" width="34" height="34"><polygon points="12,2 21,8 12,22 3,8" fill="rgba(191,90,242,0.2)" stroke="#bf5af2" stroke-width="2"/><line x1="3" y1="8" x2="21" y2="8" stroke="#ffffff" stroke-width="1.2"/></svg>`,
        desc: 'Sonraki oyunda toplanan tüm kristallere kalıcı +%50 bonus.',
        stock: crystal,
        cost: 250,
        color: '#bf5af2',
        storageKey: 'neon_boost_crystal',
        amount: 1
      },
      {
        id: 'shield',
        name: 'AĞIR KALKAN JENERATÖRÜ',
        tag: '+30 BAŞLANGIÇ KALKANI',
        icon: `<svg viewBox="0 0 24 24" width="34" height="34"><polygon points="12,2 22,7 22,17 12,22 2,17 2,7" fill="rgba(0,240,255,0.18)" stroke="#00f0ff" stroke-width="2"/><polygon points="12,6 18,9.5 18,14.5 12,18 6,14.5 6,9.5" fill="none" stroke="#ffffff" stroke-width="1.2"/></svg>`,
        desc: 'Oyuna +30 ekstra enerji kalkanı ile tam korumalı başlatır.',
        stock: shield,
        cost: 180,
        color: '#00f0ff',
        storageKey: 'neon_boost_shield',
        amount: 1
      }
    ];
  }

  renderHangarBoosters() {
    if (!boostersContainer) return;
    boostersContainer.innerHTML = '';

    const banner = document.createElement('div');
    banner.className = 'hangar-section-banner';
    banner.innerHTML = `
      <div class="banner-badge">${t('boost_banner')}</div>
      <div class="banner-hint">${t('boost_hint')}</div>
    `;
    boostersContainer.appendChild(banner);

    const categoryChips = {
      revive: { tag: t('boost_revive_chip'), color: '#05ffa1' },
      damage: { tag: t('boost_damage_chip'), color: '#ff0055' },
      magnet: { tag: t('boost_magnet_chip'), color: '#a855f7' },
      overdrive: { tag: t('boost_overdrive_chip'), color: '#ffd700' },
      reroll: { tag: t('boost_reroll_chip'), color: '#38bdf8' },
      crystal: { tag: t('boost_crystal_chip'), color: '#bf5af2' },
      shield: { tag: t('boost_shield_chip'), color: '#00f0ff' }
    };

    const catalog = this.getBoostersCatalog();
    catalog.forEach(item => {
      const card = document.createElement('div');
      card.className = 'booster-card';
      const canAfford = this.totalCrystals >= item.cost;
      const chip = categoryChips[item.id] || { tag: t('boost_banner'), color: item.color };
      const itemName = t('boost_' + item.id + '_name');
      const itemDesc = t('boost_' + item.id + '_desc');

      card.innerHTML = `
        <div class="booster-art-pod" style="box-shadow: 0 0 14px ${item.color}33; border-color: ${item.color}44;">
          ${item.icon}
        </div>
        <div class="booster-info">
          <div class="booster-header-row">
            <span class="booster-title">${itemName}</span>
            <span class="booster-type-chip" style="color: ${chip.color}; border-color: ${chip.color}55; background: ${chip.color}18;">${chip.tag}</span>
          </div>
          <div class="booster-stock-indicator">
            <span class="booster-stock-led ${item.stock > 0 ? 'has-stock' : ''}"></span>
            <span style="color: ${item.stock > 0 ? '#05ffa1' : '#94a3b8'};">${t('boost_stock', { n: item.stock })}</span>
          </div>
          <div class="booster-desc">${itemDesc}</div>
        </div>
        <button class="booster-buy-btn ${canAfford ? 'can-afford' : 'locked'}" type="button">
          ${t('boost_buy', { a: item.amount, c: item.cost })}
        </button>
      `;

      const buyBtn = card.querySelector('.booster-buy-btn');
      if (buyBtn) {
        buyBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          sounds.init();
          if (this.totalCrystals >= item.cost) {
            const cost = item.cost;
            this.totalCrystals -= cost;
            localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
            const newStock = item.stock + item.amount;
            localStorage.setItem(item.storageKey, newStock.toString());
            this.triggerSpendingEffect(buyBtn, cost, 'KRİSTAL');
            this.showToast(t('toast_bought', { name: itemName, n: item.amount }), item.color);
            this.updateCrystalsDisplay();
            setTimeout(() => this.renderHangarBoosters(), 300);
          } else {
            this.showToast(t('toast_need_cr', { n: item.cost }), '#ff0055');
            vibrate.medium();
          }
        });
      }

      boostersContainer.appendChild(card);
    });
  }

  getEquippedAugments() {
    let eq = null;
    try {
      eq = JSON.parse(localStorage.getItem('neon_equipped_augments') || 'null');
    } catch(e) {}
    if (!eq || typeof eq !== 'object') {
      eq = { offensive: null, core: null, thruster: null };
    }
    return eq;
  }

  getUnlockedAugments() {
    let un = null;
    try {
      un = JSON.parse(localStorage.getItem('neon_unlocked_augments') || 'null');
    } catch(e) {}
    if (!Array.isArray(un)) {
      un = ['warp_thruster'];
      try { localStorage.setItem('neon_unlocked_augments', JSON.stringify(un)); } catch(e) {}
    }
    return un;
  }

  hasEquippedAugment(id) {
    if (!this.player || !this.player.equippedAugments) {
      const eq = this.getEquippedAugments();
      return Object.values(eq).includes(id);
    }
    return Object.values(this.player.equippedAugments).includes(id);
  }

  equipAugment(slot, id) {
    const eq = this.getEquippedAugments();
    if (slot && ['offensive', 'core', 'thruster'].includes(slot)) {
      eq[slot] = id;
      try { localStorage.setItem('neon_equipped_augments', JSON.stringify(eq)); } catch(e) {}
      if (this.player) {
        this.player.equippedAugments = eq;
      }
      sounds.playEquip();
      vibrate.light();
      this.updateAugmentsBadge();
      this.renderHangarAugments();
      this.showToast(t('toast_augment_equipped'), '#00f0ff');
    }
  }

  unequipAugment(slot) {
    const eq = this.getEquippedAugments();
    if (slot && eq[slot]) {
      eq[slot] = null;
      try { localStorage.setItem('neon_equipped_augments', JSON.stringify(eq)); } catch(e) {}
      if (this.player) {
        this.player.equippedAugments = eq;
      }
      sounds.playClick();
      this.updateAugmentsBadge();
      this.renderHangarAugments();
    }
  }

  unlockAugment(id, free = false) {
    const aug = SHIP_AUGMENTS.find(a => a.id === id);
    if (!aug) return false;
    const unlocked = this.getUnlockedAugments();
    if (unlocked.includes(id)) return false;
    if (!free) {
      if ((this.totalCrystals || 0) < aug.cost) {
        sounds.playDenied();
        this.showToast(t('toast_not_enough_crystals') || 'Yetersiz Kristal!', '#ff0055');
        return false;
      }
      this.totalCrystals -= aug.cost;
      localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
      this.updateCrystalsDisplay();
    }
    unlocked.push(id);
    try { localStorage.setItem('neon_unlocked_augments', JSON.stringify(unlocked)); } catch(e) {}
    sounds.playLevelUp();
    vibrate.success();
    this.updateAugmentsBadge();
    const eq = this.getEquippedAugments();
    if (!eq[aug.slot]) {
      this.equipAugment(aug.slot, id);
    } else {
      this.renderHangarAugments();
    }
    const augName = t('aug_' + aug.id + '_name') || aug.name;
    this.showToast(t('toast_augment_unlocked', { name: augName }), '#05ffa1');
    return true;
  }

  checkAugmentBlueprintDrop(source = 'elite') {
    const unlocked = this.getUnlockedAugments();
    const locked = SHIP_AUGMENTS.filter(a => !unlocked.includes(a.id));
    if (locked.length === 0) return null;
    const dropChance = source === 'boss' ? 0.75 : (source === 'gameover' ? 0.40 : 0.25);
    if (Math.random() <= dropChance) {
      const chosen = locked[Math.floor(Math.random() * locked.length)];
      unlocked.push(chosen.id);
      try { localStorage.setItem('neon_unlocked_augments', JSON.stringify(unlocked)); } catch (_) {}
      this.updateAugmentsBadge();
      const augName = t('aug_' + chosen.id + '_name') || chosen.name;
      if (typeof this.showToast === 'function') {
        this.showToast(`[ŞEMA KEŞFEDİLDİ: ${augName}]`, '#00f0ff');
      }
      return chosen.id;
    }
    return null;
  }

  renderHangarAugments() {
    if (!augmentsContainer) return;
    augmentsContainer.innerHTML = '';

    const banner = document.createElement('div');
    banner.className = 'hangar-section-banner';
    banner.innerHTML = `
      <div class="banner-badge">${t('augment_banner_badge')}</div>
      <div class="banner-hint">${t('augment_banner_hint')}</div>
    `;
    augmentsContainer.appendChild(banner);

    const equipped = this.getEquippedAugments();
    const unlocked = this.getUnlockedAugments();

    const slotsGrid = document.createElement('div');
    slotsGrid.className = 'augment-slots-grid';

    const slotDefs = [
      { key: 'offensive', label: t('augment_slot_offensive'), color: '#ff0055' },
      { key: 'core', label: t('augment_slot_core'), color: '#00f0ff' },
      { key: 'thruster', label: t('augment_slot_thruster'), color: '#ffd700' }
    ];

    slotDefs.forEach(slot => {
      const augId = equipped[slot.key];
      const aug = augId ? SHIP_AUGMENTS.find(a => a.id === augId) : null;
      const card = document.createElement('div');
      card.className = `augment-slot-card ${aug ? 'has-augment' : ''}`;
      if (aug) {
        card.style.borderColor = aug.color;
      }

      const header = document.createElement('div');
      header.className = 'augment-slot-header';
      header.style.color = slot.color;
      header.textContent = slot.label;
      card.appendChild(header);

      const body = document.createElement('div');
      body.className = 'augment-slot-body';
      if (aug) {
        const augName = t('aug_' + aug.id + '_name') || aug.name;
        const augTag = t('aug_' + aug.id + '_tag') || aug.statTag;
        body.innerHTML = `
          <div class="augment-slot-name">${augName}</div>
          <div class="augment-slot-tag" style="background:${aug.color}22; color:${aug.color}; border:1px solid ${aug.color}55;">${augTag}</div>
        `;
        const unequipBtn = document.createElement('button');
        unequipBtn.className = 'btn-aug-action unequip';
        unequipBtn.textContent = t('btn_unequip');
        unequipBtn.onclick = () => this.unequipAugment(slot.key);
        card.appendChild(body);
        card.appendChild(unequipBtn);
      } else {
        body.innerHTML = `
          <div class="augment-slot-empty">${t('augment_slot_empty')}</div>
          <div class="augment-slot-empty-sub">${t('augment_slot_empty_hint')}</div>
        `;
        card.appendChild(body);
      }

      slotsGrid.appendChild(card);
    });

    augmentsContainer.appendChild(slotsGrid);

    const catalogTitle = document.createElement('div');
    catalogTitle.className = 'augment-catalog-title';
    catalogTitle.innerHTML = `<svg class="tab-icon" width="12" height="12" viewBox="0 0 16 16"><path d="M3 2h10v12H3z" fill="none" stroke="#00f0ff" stroke-width="1.8"/><path d="M6 5h4M6 8h4" stroke="#00f0ff" stroke-width="1.5"/></svg> ${t('augment_catalog_title')}`;
    augmentsContainer.appendChild(catalogTitle);

    const catalogGrid = document.createElement('div');
    catalogGrid.className = 'augment-catalog-grid';

    SHIP_AUGMENTS.forEach(aug => {
      const isUnlocked = unlocked.includes(aug.id);
      const isEquipped = Object.values(equipped).includes(aug.id);

      const chip = document.createElement('div');
      chip.className = `augment-chip-card ${isEquipped ? 'equipped' : isUnlocked ? 'unlocked' : 'locked'}`;

      const augName = t('aug_' + aug.id + '_name') || aug.name;
      const augTag = t('aug_' + aug.id + '_tag') || aug.statTag;
      const augDesc = t('aug_' + aug.id + '_desc') || aug.desc;

      chip.innerHTML = `
        <div class="augment-chip-title-row">
          <span class="augment-chip-name" style="color:${aug.color}">${augName}</span>
          <span class="augment-chip-tag" style="background:${aug.color}22; color:${aug.color}; border:1px solid ${aug.color}44;">${augTag}</span>
        </div>
        <div class="augment-chip-desc">${augDesc}</div>
      `;

      const actionBtn = document.createElement('button');
      if (isEquipped) {
        actionBtn.className = 'btn-aug-action unequip';
        actionBtn.textContent = t('btn_unequip');
        actionBtn.onclick = () => this.unequipAugment(aug.slot);
      } else if (isUnlocked) {
        actionBtn.className = 'btn-aug-action equip';
        actionBtn.textContent = t('btn_equip');
        actionBtn.onclick = () => this.equipAugment(aug.slot, aug.id);
      } else {
        actionBtn.className = 'btn-aug-action unlock';
        actionBtn.textContent = t('btn_unlock', { c: aug.cost });
        actionBtn.onclick = () => this.unlockAugment(aug.id);
      }

      chip.appendChild(actionBtn);
      catalogGrid.appendChild(chip);
    });

    augmentsContainer.appendChild(catalogGrid);
  }

  loadTechUpgrades() {
    try {
      const saved = localStorage.getItem('neon_tech_upgrades');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      critChance: 0,
      shieldMax: 0,
      hullMax: 0,
      magnet: 0,
      crystalBoost: 0,
      phoenix: 0,
      damageBoost: 0,
      dashCooldown: 0,
      rerollCount: 0
    };
  }

  saveTechUpgrades() {
    localStorage.setItem('neon_tech_upgrades', JSON.stringify(this.techUpgrades));
  }

  adRanksFor(maxLevel) {
    if (maxLevel >= 10) return [3, 7];
    if (maxLevel === 8) return [6];
    if (maxLevel >= 6) return [4];
    if (maxLevel >= 4) return [3];
    if (maxLevel >= 2) return [2];
    return [1];
  }

  isAdRank(nextLevel, maxLevel) {
    return this.adRanksFor(maxLevel).includes(nextLevel);
  }

  getAdProgress(key) {
    try {
      const bag = JSON.parse(localStorage.getItem('neon_ad_unlocks') || '{}');
      return bag[key] || 0;
    } catch (e) {
      return 0;
    }
  }

  addAdProgress(key) {
    let bag = {};
    try { bag = JSON.parse(localStorage.getItem('neon_ad_unlocks') || '{}'); } catch (e) {}
    bag[key] = (bag[key] || 0) + 1;
    localStorage.setItem('neon_ad_unlocks', JSON.stringify(bag));
    return bag[key];
  }

  playPurchaseAd(onDone) {
    if (this._adBusy) return;
    sounds.init();
    if (!window.showRewardedAd) {
      this.showToast(t('toast_ad_incomplete'), '#ff0055');
      return;
    }
    this._adBusy = true;
    window.showRewardedAd(
      () => {
        this._adBusy = false;
        onDone();
      },
      (err) => {
        this._adBusy = false;
        noteAdMiss(this, err);
      }
    );
  }

  getTechCatalog() {
    return [
      {
        id: 'damageBoost',
        icon: 'energy',
        name: t('tech_damageBoost_name'),
        desc: t('tech_damageBoost_desc'),
        scoreImpact: `+${TECH_WORKSHOP_CONFIG.damageBoost.stepPct}%`,
        maxLevel: TECH_WORKSHOP_CONFIG.damageBoost.maxLevel,
        costs: TECH_WORKSHOP_CONFIG.damageBoost.costs,
        formatVal: (lvl) => `+${lvl * TECH_WORKSHOP_CONFIG.damageBoost.stepPct}%`
      },
      {
        id: 'shieldMax',
        icon: 'shield',
        name: t('tech_shieldMax_name'),
        desc: t('tech_shieldMax_desc'),
        scoreImpact: '+15s',
        maxLevel: TECH_WORKSHOP_CONFIG.shieldMax.maxLevel,
        costs: TECH_WORKSHOP_CONFIG.shieldMax.costs,
        formatVal: (lvl) => `+${lvl * 15}`
      },
      {
        id: 'hullMax',
        icon: 'hull',
        name: t('tech_hullMax_name'),
        desc: t('tech_hullMax_desc'),
        scoreImpact: '+20',
        maxLevel: TECH_WORKSHOP_CONFIG.hullMax.maxLevel,
        costs: TECH_WORKSHOP_CONFIG.hullMax.costs,
        formatVal: (lvl) => `+${lvl * 20}`
      },
      {
        id: 'critChance',
        icon: 'target',
        name: t('tech_critChance_name'),
        desc: t('tech_critChance_desc'),
        scoreImpact: `+${TECH_WORKSHOP_CONFIG.critChance.stepPct}%`,
        maxLevel: TECH_WORKSHOP_CONFIG.critChance.maxLevel,
        costs: TECH_WORKSHOP_CONFIG.critChance.costs,
        formatVal: (lvl) => `+${(lvl * TECH_WORKSHOP_CONFIG.critChance.stepPct).toFixed(0)}%`
      },
      {
        id: 'magnet',
        icon: 'magnet',
        name: t('tech_magnet_name'),
        desc: t('tech_magnet_desc'),
        scoreImpact: '+XP',
        maxLevel: TECH_WORKSHOP_CONFIG.magnet.maxLevel,
        costs: TECH_WORKSHOP_CONFIG.magnet.costs,
        formatVal: (lvl) => `+${lvl * 18}`
      },
      {
        id: 'reactorCharge',
        icon: 'speed',
        name: t('tech_reactorCharge_name'),
        desc: t('tech_reactorCharge_desc'),
        scoreImpact: '+OD',
        maxLevel: TECH_WORKSHOP_CONFIG.reactorCharge.maxLevel,
        costs: TECH_WORKSHOP_CONFIG.reactorCharge.costs,
        formatVal: (lvl) => `+${lvl * TECH_WORKSHOP_CONFIG.reactorCharge.stepPct}%`
      },
      {
        id: 'crystalBoost',
        icon: 'crystal',
        name: t('tech_crystalBoost_name'),
        desc: t('tech_crystalBoost_desc'),
        scoreImpact: '+CR',
        maxLevel: TECH_WORKSHOP_CONFIG.crystalBoost.maxLevel,
        costs: TECH_WORKSHOP_CONFIG.crystalBoost.costs,
        formatVal: (lvl) => `+${lvl * TECH_WORKSHOP_CONFIG.crystalBoost.stepPct}%`
      },
      {
        id: 'rerollCount',
        icon: 'dice',
        name: t('tech_rerollCount_name'),
        desc: t('tech_rerollCount_desc'),
        scoreImpact: '+Reroll',
        maxLevel: TECH_WORKSHOP_CONFIG.rerollCount.maxLevel,
        costs: TECH_WORKSHOP_CONFIG.rerollCount.costs,
        formatVal: (lvl) => `${lvl}`
      },
      {
        id: 'phoenix',
        icon: 'fire',
        name: t('tech_phoenix_name'),
        desc: t('tech_phoenix_desc'),
        scoreImpact: '+Revive',
        maxLevel: TECH_WORKSHOP_CONFIG.phoenix.maxLevel,
        costs: TECH_WORKSHOP_CONFIG.phoenix.costs,
        formatVal: (lvl) => lvl >= 1 ? t('tech_tier_n', { n: lvl }) : t('tech_locked')
      },
      {
        id: 'overclock_damage',
        icon: 'energy',
        name: t('tech_overclock_dmg_name'),
        desc: t('tech_overclock_dmg_desc'),
        scoreImpact: '+%3',
        maxLevel: 999,
        isInfinite: true,
        baseCost: 1000,
        costMult: 1.15,
        formatVal: (lvl) => `+${lvl * 3}%`
      },
      {
        id: 'overclock_defense',
        icon: 'shield',
        name: t('tech_overclock_def_name'),
        desc: t('tech_overclock_def_desc'),
        scoreImpact: '+%3',
        maxLevel: 999,
        isInfinite: true,
        baseCost: 1000,
        costMult: 1.15,
        formatVal: (lvl) => `+${lvl * 3}%`
      },
      {
        id: 'overclock_crystals',
        icon: 'crystal',
        name: t('tech_overclock_cry_name'),
        desc: t('tech_overclock_cry_desc'),
        scoreImpact: '+%5',
        maxLevel: 999,
        isInfinite: true,
        baseCost: 1200,
        costMult: 1.15,
        formatVal: (lvl) => `+${lvl * 5}%`
      }
    ];
  }

  resetTechUpgrades() {
    const catalog = this.getTechCatalog();
    let refundAmount = 0;
    let upgradedCount = 0;

    catalog.forEach(item => {
      const lvl = this.techUpgrades[item.id] || 0;
      if (lvl > 0) {
        upgradedCount += lvl;
        if (item.isInfinite) {
          for (let i = 0; i < lvl; i++) {
            refundAmount += Math.round(item.baseCost * Math.pow(item.costMult || 1.15, i));
          }
        } else {
          let keptAdLevel = 0;
          for (let i = 0; i < lvl; i++) {
            if (this.isAdRank(i + 1, item.maxLevel)) {
              keptAdLevel++;
              continue;
            }
            refundAmount += item.costs[i] || 0;
          }
          this.techUpgrades[item.id] = keptAdLevel;
        }
        if (item.isInfinite) {
          this.techUpgrades[item.id] = 0;
        }
      }
    });

    if (refundAmount === 0 && upgradedCount === 0) {
      if (typeof vibrate !== 'undefined' && vibrate.light) vibrate.light();
      return;
    }

    this.totalCrystals += refundAmount;
    localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    this.saveTechUpgrades();

    if (sounds.playJackpot) sounds.playJackpot();
    else if (sounds.playLevelUp) sounds.playLevelUp();
    if (typeof vibrate !== 'undefined' && vibrate.success) vibrate.success();

    this.updateCrystalsDisplay();
    this.renderTechUpgrades();
  }

  renderTechUpgrades() {
    const btnCodexShortcut = document.getElementById('btn-open-codex-from-tech');
    if (btnCodexShortcut && !btnCodexShortcut._boundCodexShortcut) {
      btnCodexShortcut._boundCodexShortcut = true;
      btnCodexShortcut.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        const codexTabBtn = document.getElementById('tab-btn-codex');
        if (codexTabBtn) codexTabBtn.click();
      });
    }
    if (!this.techBuyMult) this.techBuyMult = 1;
    const multBar = document.getElementById('tech-buy-mult-bar');
    if (multBar) {
      const multBtns = multBar.querySelectorAll('.tech-mult-btn');
      multBtns.forEach(btn => {
        const val = btn.dataset.mult === 'max' ? 'max' : (parseInt(btn.dataset.mult, 10) || 1);
        btn.classList.toggle('active', val === this.techBuyMult);
        if (!btn._boundTechMult) {
          btn._boundTechMult = true;
          btn.addEventListener('click', () => {
            sounds.init();
            sounds.playCardSelect();
            this.techBuyMult = val;
            this.renderTechUpgrades();
          });
        }
      });
    }
    if (!techContainer) return;
    techContainer.innerHTML = '';

    const getStepCost = (item, lvl) => {
      return item.costs ? item.costs[lvl] : Math.round(item.baseCost * Math.pow(item.costMult || 1.15, lvl));
    };

    const calcBulkPlan = (item, currentLvl) => {
      if (currentLvl >= item.maxLevel) return { count: 0, totalCost: 0 };
      const targetMaxCount = this.techBuyMult === 'max'
        ? Math.min(50, item.maxLevel - currentLvl)
        : Math.min(Number(this.techBuyMult) || 1, item.maxLevel - currentLvl);
      let count = 0;
      let totalCost = 0;
      for (let step = 0; step < targetMaxCount; step++) {
        const lvl = currentLvl + step;
        const rank = lvl + 1;
        if (!item.isInfinite && this.isAdRank(rank, item.maxLevel)) break;
        const c = getStepCost(item, lvl);
        if (count > 0 && (totalCost + c) > this.totalCrystals) break;
        totalCost += c;
        count++;
        if (totalCost > this.totalCrystals) break;
      }
      if (count === 0) {
        return { count: 1, totalCost: getStepCost(item, currentLvl) };
      }
      return { count, totalCost };
    };

    const catalog = this.getTechCatalog();
    catalog.forEach(item => {
      const currentLvl = this.techUpgrades[item.id] || 0;
      const isMaxed = currentLvl >= item.maxLevel;
      const nextRank = currentLvl + 1;
      const adRank = !isMaxed && !item.isInfinite && this.isAdRank(nextRank, item.maxLevel);
      const bulkPlan = (!isMaxed && !adRank) ? calcBulkPlan(item, currentLvl) : { count: 1, totalCost: 0 };
      const nextCost = isMaxed ? 0 : bulkPlan.totalCost;
      const buyCount = Math.max(1, bulkPlan.count);
      const canAfford = !adRank && this.totalCrystals >= nextCost && !isMaxed;

      const card = document.createElement('div');
      card.className = `tech-card ${isMaxed ? 'maxed' : ''} ${item.isInfinite ? 'infinite-tech' : ''}`;

      const levelPillText = item.isInfinite ? `Lv. ${currentLvl}` : (isMaxed ? t('tech_max_level') : `${currentLvl} / ${item.maxLevel}`);
      let actionBtnHtml = '';

      if (isMaxed) {
        actionBtnHtml = `<button class="tech-buy-btn" disabled>${t('tech_completed')}</button>`;
      } else if (adRank) {
        actionBtnHtml = `<button class="tech-ad-rank-btn">${t('ad_rank_btn')}</button>`;
      } else if (canAfford) {
        const multSuffix = buyCount > 1 ? ` (${buyCount}x)` : '';
        actionBtnHtml = `<button class="tech-buy-btn">${t('tech_upgrade_cost', { c: nextCost })}${multSuffix}</button>`;
      } else {
        const missing = nextCost - this.totalCrystals;
        actionBtnHtml = `<button class="tech-ad-boost-btn pulse" title="${t('tech_ad_btn_title') || '+125 CR'}">${t('tech_missing_ad', { c: missing })}</button>`;
      }

      let notchesHtml = '<div class="tech-led-track">';
      if (item.isInfinite) {
        const fillPct = Math.min(100, (currentLvl % 10) * 10 || (currentLvl > 0 ? 100 : 0));
        notchesHtml += `<div class="tech-led-notch active" style="width: ${fillPct}%; border-radius: 3px; background: linear-gradient(90deg, #ffd700, #ff0055); box-shadow: 0 0 8px rgba(255, 215, 0, 0.6);"></div>`;
      } else {
        for (let i = 1; i <= item.maxLevel; i++) {
          const gate = this.isAdRank(i, item.maxLevel) ? ' ad-gate' : '';
          notchesHtml += `<div class="tech-led-notch ${i <= currentLvl ? 'active' : ''}${gate}"></div>`;
        }
      }
      notchesHtml += '</div>';

      const statDeltaText = isMaxed
        ? t('tech_max_cap', { v: item.formatVal(currentLvl) })
        : `${item.formatVal(currentLvl)} > ${item.formatVal(currentLvl + buyCount)}`;

      card.innerHTML = `
        <div class="tech-icon-frame">${getPixelIconSvg(item.icon, 'md')}</div>
        <div class="tech-info">
          <div class="tech-title-row">
            <span class="tech-name">${item.name}</span>
            <span class="tech-level-pill">${levelPillText}</span>
          </div>
          ${notchesHtml}
          <div class="tech-desc">${item.desc}</div>
          <div class="tech-stat-delta">${statDeltaText}</div>
        </div>
        ${actionBtnHtml}
      `;

      if (adRank) {
        const adRankBtn = card.querySelector('.tech-ad-rank-btn');
        if (adRankBtn) {
          adRankBtn.addEventListener('click', () => {
            this.playPurchaseAd(() => {
              this.techUpgrades[item.id] = (this.techUpgrades[item.id] || 0) + 1;
              this.saveTechUpgrades();
              sounds.playLevelUp();
              vibrate.success();
              this.renderTechUpgrades();
            });
          });
        }
      } else if (canAfford) {
        const buyBtn = card.querySelector('.tech-buy-btn');
        if (buyBtn) {
          buyBtn.addEventListener('click', () => {
            sounds.init();
            this.totalCrystals -= nextCost;
            this.techUpgrades[item.id] = (this.techUpgrades[item.id] || 0) + buyCount;
            if (this.techUpgrades[item.id] >= 10) unlockPlayGamesAchievement('tech_master');
            localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
            this.saveTechUpgrades();
            sounds.playLevelUp();
            vibrate.success();
            this.updateCrystalsDisplay();
            this.renderTechUpgrades();
          });
        }
      } else if (!isMaxed) {
        const adBtn = card.querySelector('.tech-ad-boost-btn');
        if (adBtn) {
          adBtn.addEventListener('click', () => {
            sounds.init();
            sounds.playCardSelect();
            if (window.showRewardedAd) {
              adBtn.disabled = true;
              adBtn.textContent = 'REKLAM...';
              window.showRewardedAd(
                () => {
                  this.addGoldReward(125, true);
                  this.renderTechUpgrades();
                  this.showToast('[KRİSTAL] +125 Kristal Yüklendi!', '#05ffa1');
                },
                (err) => {
                  this.renderTechUpgrades();
                  noteAdMiss(this, err);
                }
              );
            }
          });
        }
      }

      techContainer.appendChild(card);
    });
  }

  initSettingsModal() {
    const settingsModal = document.getElementById('settings-modal');
    const btnSettingsMenu = document.getElementById('btn-settings-menu');
    const btnPauseSettings = document.getElementById('btn-pause-settings');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const btnSettingsCloseX = document.getElementById('btn-settings-close-x');
    const btnSettingsPrivacy = document.getElementById('btn-settings-privacy');
    const btnToggleSoundSettings = document.getElementById('btn-toggle-sound-settings');
    const btnToggleVibrateSettings = document.getElementById('btn-toggle-vibrate-settings');
    const languageGrid = document.getElementById('language-grid');

    const updateSettingsToggles = () => {
      this.updateAudioButtons();
      if (this.updateNoAdsUI) this.updateNoAdsUI();
    };
    this.updateSettingsToggles = updateSettingsToggles;

    const renderLanguageGrid = () => {
      if (!languageGrid) return;
      languageGrid.innerHTML = '';
      const current = getCurrentLanguage();
      SUPPORTED_LANGUAGES.forEach(lang => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `lang-btn ${lang.code === current ? 'active' : ''}`;
        btn.innerHTML = `
          <span class="lang-flag">${lang.flag}</span>
          <div class="lang-name-col">
            <span class="lang-name">${lang.name}</span>
            <span class="lang-short">${lang.short}</span>
          </div>
        `;
        btn.addEventListener('click', () => {
          sounds.playCardSelect();
          setLanguage(lang.code);
          renderLanguageGrid();
      updateControlSettingsUI();
          updateSettingsToggles();
          this.updateMenuShipPreview();
          if (this.initLuckyWheel) this.initLuckyWheel();
          if (this.refreshContinueButton) this.refreshContinueButton();
          if (this.updateAudioButtons) this.updateAudioButtons();
          if (this.renderTrophies) this.renderTrophies();
          if (this.updatePauseQuestDisplay) this.updatePauseQuestDisplay();
          if (this.applyMenuProgression) this.applyMenuProgression();
          if (this.renderHangarAugments) this.renderHangarAugments();
          if (this.updateAugmentsBadge) this.updateAugmentsBadge();
          this.showToast(t('toast_copied'), '#00f0ff');
        });
        languageGrid.appendChild(btn);
      });
    };
    this.renderLanguageGrid = renderLanguageGrid;

    // Ensure pure authentic retro pixel art arcade styling is active with no glass overrides
    document.body.classList.remove('theme-glass', 'theme-mecha', 'theme-arcade', 'theme-holo');
    try { localStorage.removeItem('neon_ui_theme'); } catch (_) {}


    const devModeSection = document.getElementById('dev-mode-section');
    if (import.meta.env.PROD && devModeSection) {
      devModeSection.remove();
    }
    const btnToggleDevMode = document.getElementById('btn-toggle-dev-mode');
    const updateDevModeUI = () => {
      if (!btnToggleDevMode) return;
      if (this.devMode) {
        btnToggleDevMode.textContent = 'AÇIK';
        btnToggleDevMode.style.background = 'linear-gradient(135deg, rgba(5, 255, 161, 0.28), rgba(0, 240, 255, 0.2))';
        btnToggleDevMode.style.borderColor = '#05ffa1';
        btnToggleDevMode.style.color = '#05ffa1';
        btnToggleDevMode.style.boxShadow = '0 0 12px rgba(5, 255, 161, 0.45)';
      } else {
        btnToggleDevMode.textContent = 'KAPALI';
        btnToggleDevMode.style.background = 'rgba(255, 255, 255, 0.04)';
        btnToggleDevMode.style.borderColor = 'rgba(255, 190, 11, 0.4)';
        btnToggleDevMode.style.color = '#ffbe0b';
        btnToggleDevMode.style.boxShadow = 'none';
      }
    };
    this.updateDevModeUI = updateDevModeUI;

    const updateControlSettingsUI = () => {
      const currentOffset = Number(localStorage.getItem('neon_touch_offset_y')) || -45;
      const currentSens = Number(localStorage.getItem('neon_touch_sens')) || 1.15;

      const offsetValEl = document.getElementById('touch-offset-val');
      if (offsetValEl) {
        if (currentOffset === -25) offsetValEl.textContent = t('touch_offset_close') || 'Yakın (-25px)';
        else if (currentOffset === -70) offsetValEl.textContent = t('touch_offset_wide') || 'Geniş (-70px)';
        else offsetValEl.textContent = t('touch_offset_balanced') || 'Dengeli (-45px)';
      }
      const offsetBtns = document.querySelectorAll('#touch-offset-presets .ctrl-preset-btn');
      offsetBtns.forEach(btn => {
        btn.classList.toggle('active', Number(btn.getAttribute('data-offset')) === currentOffset);
      });

      const sensValEl = document.getElementById('touch-sens-val');
      if (sensValEl) {
        sensValEl.textContent = `${currentSens.toFixed(2)}x`;
      }
      const sensBtns = document.querySelectorAll('#touch-sens-presets .ctrl-preset-btn');
      sensBtns.forEach(btn => {
        btn.classList.toggle('active', Math.abs(Number(btn.getAttribute('data-sens')) - currentSens) < 0.05);
      });
    };

    const offsetBtns = document.querySelectorAll('#touch-offset-presets .ctrl-preset-btn');
    offsetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        vibrate.light();
        const val = Number(btn.getAttribute('data-offset')) || -45;
        this.touchOffsetY = val;
        localStorage.setItem('neon_touch_offset_y', val.toString());
        updateControlSettingsUI();
      });
    });

    const sensBtns = document.querySelectorAll('#touch-sens-presets .ctrl-preset-btn');
    sensBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        vibrate.light();
        const val = Number(btn.getAttribute('data-sens')) || 1.15;
        this.touchSensitivity = val;
        localStorage.setItem('neon_touch_sens', val.toString());
        updateControlSettingsUI();
      });
    });
    updateControlSettingsUI();
    this.updateControlSettingsUI = updateControlSettingsUI;
    updateDevModeUI();

    if (btnToggleDevMode) {
      btnToggleDevMode.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        vibrate.medium();
        this.toggleDevMode();
      });
    }

    const openSettings = () => {
      if (!settingsModal) return;
      renderLanguageGrid();
      updateControlSettingsUI();
      updateSettingsToggles();
      updateDevModeUI();
      const host = document.getElementById('app-container') || document.body;
      host.appendChild(settingsModal);
      settingsModal.style.position = 'fixed';
      settingsModal.style.zIndex = '20000';
      settingsModal.style.inset = '0';
      if (this.state !== 'PAUSED') {
        try { history.pushState({ modal: 'settings' }, ''); } catch (e) {}
      }
      settingsModal.classList.remove('hidden');
      if (pauseModal && this.state === 'PAUSED') pauseModal.style.pointerEvents = 'none';
    };

    const closeSettings = () => {
      if (settingsModal) settingsModal.classList.add('hidden');
      if (pauseModal) pauseModal.style.pointerEvents = '';
    };

    if (btnSettingsMenu) btnSettingsMenu.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      sounds.init();
      sounds.playCardSelect();
      openSettings();
    });
    if (btnPauseSettings) btnPauseSettings.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      sounds.init();
      sounds.playCardSelect();
      openSettings();
    });
    if (btnCloseSettings) btnCloseSettings.addEventListener('click', () => { sounds.playCardSelect(); closeSettings(); });
    if (btnSettingsCloseX) btnSettingsCloseX.addEventListener('click', () => { sounds.playCardSelect(); closeSettings(); });
    
    if (btnSettingsPrivacy) {
      btnSettingsPrivacy.addEventListener('click', () => {
        const priv = document.getElementById('privacy-modal');
        if (priv) priv.classList.remove('hidden');
      });
    }

    // Cloud Save (Bulut Yedek Kodu Al & Yükle)
    const btnExportSave = document.getElementById('btn-export-save');
    const btnImportSave = document.getElementById('btn-import-save');
    const btnSettingsGdpr = document.getElementById('btn-settings-gdpr');
    const saveCodeModal = document.getElementById('save-code-modal');
    const saveCodeTitle = document.getElementById('save-code-modal-title');
    const saveCodeDesc = document.getElementById('save-code-modal-desc');
    const saveCodeTextarea = document.getElementById('save-code-textarea');
    const btnSaveCodeClose = document.getElementById('btn-save-code-close');
    const btnSaveCodeAction = document.getElementById('btn-save-code-action');

    let saveCodeMode = 'export';

    if (btnExportSave) {
      btnExportSave.addEventListener('click', () => {
        sounds.playCardSelect();
        saveCodeMode = 'export';
        if (saveCodeTitle) saveCodeTitle.textContent = txt('save_export_title');
        if (saveCodeDesc) saveCodeDesc.textContent = txt('settings_cloud_desc');
        if (saveCodeTextarea) {
          saveCodeTextarea.value = this.getExportSaveString();
          saveCodeTextarea.readOnly = true;
        }
        if (btnSaveCodeAction) btnSaveCodeAction.textContent = txt('save_copy_btn');
        if (saveCodeModal) saveCodeModal.classList.remove('hidden');
      });
    }

    if (btnImportSave) {
      btnImportSave.addEventListener('click', () => {
        sounds.playCardSelect();
        saveCodeMode = 'import';
        if (saveCodeTitle) saveCodeTitle.textContent = txt('save_import_title');
        if (saveCodeDesc) saveCodeDesc.textContent = txt('save_import_desc');
        if (saveCodeTextarea) {
          saveCodeTextarea.value = '';
          saveCodeTextarea.placeholder = 'NEON-SAVE-...-END kodunu buraya yapıştırın...';
          saveCodeTextarea.readOnly = false;
        }
        if (btnSaveCodeAction) btnSaveCodeAction.textContent = txt('save_load_btn');
        if (saveCodeModal) saveCodeModal.classList.remove('hidden');
      });
    }

    if (btnSaveCodeClose && saveCodeModal) {
      btnSaveCodeClose.addEventListener('click', () => {
        sounds.playCardSelect();
        saveCodeModal.classList.add('hidden');
      });
    }

    if (btnSaveCodeAction) {
      btnSaveCodeAction.addEventListener('click', async () => {
        sounds.playCardSelect();
        if (saveCodeMode === 'export') {
          const val = saveCodeTextarea ? saveCodeTextarea.value : '';
          try {
            await navigator.clipboard.writeText(val);
            this.showToast(t('save_exported_toast') || 'Yedek kodu panoya kopyalandı!', '#00f0ff');
          } catch(e) {
            this.showToast('Metni manuel kopyalayabilirsiniz', '#00f0ff');
          }
        } else {
          const val = saveCodeTextarea ? saveCodeTextarea.value.trim() : '';
          const success = this.applyImportSaveString(val);
          if (success) {
            this.showToast(t('save_imported_toast') || 'İlerleme başarıyla geri yüklendi!', '#05ffa1');
            if (saveCodeModal) saveCodeModal.classList.add('hidden');
            if (settingsModal) settingsModal.classList.add('hidden');
          } else {
            this.showToast(t('save_invalid_toast') || '[HATA] Geçersiz yedekleme kodu!', '#ff0055');
          }
        }
      });
    }

    if (btnSettingsGdpr) {
      btnSettingsGdpr.addEventListener('click', () => {
        sounds.playCardSelect();
        if (window.showPrivacyOptionsForm) {
          window.showPrivacyOptionsForm();
        } else {
          const priv = document.getElementById('privacy-modal');
          if (priv) priv.classList.remove('hidden');
        }
      });
    }

    if (btnToggleSoundSettings) {
      btnToggleSoundSettings.addEventListener('click', () => {
        sounds.toggleMute();
        updateSettingsToggles();
      });
    }

    if (btnToggleVibrateSettings) {
      btnToggleVibrateSettings.addEventListener('click', () => {
        vibrate.toggle();
        updateSettingsToggles();
      });
    }

    // VIP Reklamları Kaldır (No-Ads) Satın Alma & Geri Yükleme
    const btnBuyNoAds = document.getElementById('btn-buy-no-ads');
    const txtBuyNoAds = document.getElementById('txt-buy-no-ads');
    const iconBuyNoAds = document.getElementById('icon-buy-no-ads');
    const badgeNoAds = document.getElementById('badge-no-ads');
    const btnRestoreNoAds = document.getElementById('btn-restore-no-ads');

    const updateNoAdsUI = () => {
      const isNoAds = localStorage.getItem('neon_no_ads') === 'true';
      if (btnBuyNoAds) {
        if (isNoAds) {
          btnBuyNoAds.classList.add('is-active');
          if (iconBuyNoAds) {
            iconBuyNoAds.innerHTML = '<svg class="pixel-icon pixel-icon-sm" viewBox="0 0 12 12"><path d="M10 2L4 8 2 6l-1 1 3 3 7-7z" fill="#05ffa1"/></svg>';
          }
          if (txtBuyNoAds) {
            txtBuyNoAds.textContent = t('settings_no_ads_active') || 'KALKAN AKTİF';
          }
          if (badgeNoAds) {
            badgeNoAds.textContent = t('settings_no_ads_active') || 'AKTİF';
            badgeNoAds.style.color = '#05ffa1';
            badgeNoAds.style.borderColor = 'rgba(5, 255, 161, 0.4)';
            badgeNoAds.style.background = 'rgba(5, 255, 161, 0.12)';
          }
        } else {
          btnBuyNoAds.classList.remove('is-active');
          if (iconBuyNoAds) {
            iconBuyNoAds.innerHTML = '<svg class="pixel-icon pixel-icon-sm" viewBox="0 0 12 12"><path d="M5 0h2v12H5zM0 5h12v2H0z" fill="#050b18"/></svg>';
          }
          if (txtBuyNoAds) {
            txtBuyNoAds.textContent = t('settings_no_ads_btn') || 'REKLAMLARI KALDIR • 49.99 ₺';
          }
          if (badgeNoAds) {
            badgeNoAds.textContent = t('settings_no_ads_badge') || 'KALICI';
            badgeNoAds.style.color = 'var(--accent-gold)';
            badgeNoAds.style.borderColor = 'rgba(255, 190, 11, 0.4)';
            badgeNoAds.style.background = 'rgba(255, 190, 11, 0.12)';
          }
        }
      }
    };
    this.updateNoAdsUI = updateNoAdsUI;

    if (btnBuyNoAds) {
      btnBuyNoAds.addEventListener('click', () => {
        if (import.meta.env.PROD) return;
        sounds.playCardSelect();
        const isNoAds = localStorage.getItem('neon_no_ads') === 'true';
        if (isNoAds) {
          this.showToast(t('toast_no_ads_success') || 'Reklam kalkanı aktif! Geçiş reklamları engellendi.', '#05ffa1');
          return;
        }

        // Satın alma işlemi (Yerel ve Firebase Analytics kaydı)
        localStorage.setItem('neon_no_ads_purchased', 'true');
        localStorage.setItem('neon_no_ads', 'true');
        try {
          analytics.logNoAdsPurchased();
        } catch (e) {
          console.warn('[NoAds] Analytics error:', e);
        }
        updateNoAdsUI();
        if (sounds.playPowerup) sounds.playPowerup();
        if (vibrate.success) vibrate.success();
        this.showToast(t('toast_no_ads_success') || 'Reklam kalkanı aktif! Geçiş reklamları engellendi.', '#05ffa1');
      });
    }

    if (btnRestoreNoAds) {
      btnRestoreNoAds.addEventListener('click', () => {
        sounds.playCardSelect();
        const hasPurchased = localStorage.getItem('neon_no_ads_purchased') === 'true';
        if (hasPurchased) {
          localStorage.setItem('neon_no_ads', 'true');
          try {
            analytics.logNoAdsPurchased();
          } catch (e) {}
          updateNoAdsUI();
          if (vibrate.success) vibrate.success();
          this.showToast(t('toast_restore_success') || 'VIP lisansı başarıyla doğrulandı!', '#05ffa1');
        } else {
          if (vibrate.medium) vibrate.medium();
          this.showToast(t('toast_restore_not_found') || 'Bu cihazda kayıtlı bir VIP satın alımı bulunamadı.', '#ff5500');
        }
      });
    }

    updateSettingsToggles();
    updateNoAdsUI();
  }

  // === TACTILE JUICE MICRO-INTERACTIONS ENGINE (1-6) ===
  initJuiceMicroInteractions() {
    if (typeof document === 'undefined') return;

    const HIGH_STAKES_SELECTORS = [
      '#btn-start-game',
      '#btn-start-ftue',
      '#btn-ftue-start',
      '#btn-level-launch',
      '#btn-ship-starup',
      '#btn-claim-chest',
      '#btn-ad-revive',
      '.evolution-card',
      '#btn-wheel-spin',
      '.btn-action-cyber'
    ];

    const isHighStakes = (el) => {
      return HIGH_STAKES_SELECTORS.some(sel => {
        try { return el.matches(sel) || (el.closest && el.closest(sel)); } catch(e) { return false; }
      });
    };

    // 5. Particle Burst Shower Spark Spawner
    const spawnSparkBurst = (x, y, color = '#00f0ff') => {
      if (typeof document === 'undefined' || !document.body) return;
      const colors = [color, '#ffffff', '#ffbe0b', '#00f0ff', '#ff007f'];
      const sparkCount = 14;
      for (let i = 0; i < sparkCount; i++) {
        const spark = document.createElement('div');
        spark.className = 'click-spark-particle';
        const chosenColor = colors[Math.floor(Math.random() * colors.length)];
        const size = 3 + Math.random() * 4.5;
        spark.style.width = `${size}px`;
        spark.style.height = `${size}px`;
        spark.style.background = chosenColor;
        spark.style.color = chosenColor;
        spark.style.left = `${x}px`;
        spark.style.top = `${y}px`;

        document.body.appendChild(spark);

        const angle = Math.random() * Math.PI * 2;
        const velocity = 35 + Math.random() * 70;
        const vx = Math.cos(angle) * velocity;
        const vy = Math.sin(angle) * velocity;
        const gravity = 45;

        const startTime = performance.now();
        const duration = 380 + Math.random() * 160;

        const animateSpark = (now) => {
          const elapsed = (now - startTime) / 1000;
          if (elapsed >= duration / 1000) {
            if (spark.parentNode) spark.remove();
            return;
          }
          const progress = elapsed / (duration / 1000);
          const curX = x + vx * elapsed;
          const curY = y + vy * elapsed + 0.5 * gravity * elapsed * elapsed;
          const opacity = Math.max(0, 1 - progress);
          const scale = Math.max(0.1, 1 - progress * 0.7);

          spark.style.transform = `translate(${curX - x}px, ${curY - y}px) scale(${scale})`;
          spark.style.opacity = opacity;

          requestAnimationFrame(animateSpark);
        };
        requestAnimationFrame(animateSpark);
      }
    };

    // 6. Kinetic Screen Shake Trigger
    const triggerKineticScreenShake = (intensity = 6) => {
      if (this.screenShake !== undefined) {
        this.screenShake = Math.max(this.screenShake || 0, intensity);
      }
      const app = document.getElementById('app') || document.body;
      if (app) {
        app.classList.remove('kinetic-shake-active');
        void app.offsetWidth;
        app.classList.add('kinetic-shake-active');
        setTimeout(() => app.classList.remove('kinetic-shake-active'), 340);
      }
    };

    this.spawnSparkBurst = spawnSparkBurst;
    this.triggerKineticScreenShake = triggerKineticScreenShake;

    // Attach 3D tilt and tactile physics to an interactive element
    const attachJuice = (el) => {
      if (!el || el._hasJuiceAttached) return;
      el._hasJuiceAttached = true;
      el.classList.add('juicy-btn');

      let isPressed = false;

      // 1. Subtle 3D Perspective Tilt on pointer move
      const handleMove = (e) => {
        if (isPressed) return;
        const rect = el.getBoundingClientRect();
        const clientX = e.clientX || (e.touches && e.touches[0] && e.touches[0].clientX);
        const clientY = e.clientY || (e.touches && e.touches[0] && e.touches[0].clientY);
        if (clientX === undefined || clientY === undefined) return;

        const normX = ((clientX - rect.left) / rect.width - 0.5);
        const normY = ((clientY - rect.top) / rect.height - 0.5);

        const rotateY = normX * 14;
        const rotateX = -normY * 14;

        el.style.transform = `perspective(600px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.03, 1.03, 1.03)`;
      };

      const handleLeave = () => {
        if (!isPressed) {
          el.style.transform = '';
        }
      };

      // 2 & 4. Compress Down + Snappy Tactile Pop on Press
      const handleDown = () => {
        isPressed = true;
        el.classList.add('btn-compress');
        el.classList.remove('btn-elastic-snap');

        sounds.init();
        if (sounds.playTactilePop) sounds.playTactilePop();
        else sounds.playClick();
        vibrate.light();
      };

      // 2, 3, 4, 5, 6. Release: Spring snap-back + Perimeter Wave + Chime + Sparks + Kinetic Shake
      const handleUp = (e) => {
        if (!isPressed) return;
        isPressed = false;
        el.classList.remove('btn-compress');
        el.classList.add('btn-elastic-snap');

        // 3. Expanding Glowing Neon Perimeter Wave
        el.classList.remove('btn-neon-perimeter');
        void el.offsetWidth;
        el.classList.add('btn-neon-perimeter');

        setTimeout(() => {
          el.classList.remove('btn-elastic-snap');
          el.classList.remove('btn-neon-perimeter');
          el.style.transform = '';
        }, 460);

        // 4. Warm Rewarding Chime on Release
        if (sounds.playRewardingChime) sounds.playRewardingChime();
        else sounds.playCardSelect();

        // 5. Particle Burst Shower
        const rect = el.getBoundingClientRect();
        const clientX = (e && e.clientX) || (rect.left + rect.width / 2);
        const clientY = (e && e.clientY) || (rect.top + rect.height / 2);
        const color = getComputedStyle(el).borderColor || '#00f0ff';
        spawnSparkBurst(clientX, clientY, color);

        // 6. Kinetic Shake for High-Stakes Actions
        if (isHighStakes(el)) {
          triggerKineticScreenShake(8);
          vibrate.medium();
        }
      };

      el.addEventListener('pointerenter', handleMove);
      el.addEventListener('pointermove', handleMove);
      el.addEventListener('pointerleave', handleLeave);
      el.addEventListener('pointerdown', handleDown);
      el.addEventListener('pointerup', handleUp);
      el.addEventListener('pointercancel', handleLeave);
    };

    const attachAll = () => {
      const candidates = document.querySelectorAll(`
        button,
        .btn-action-cyber,
        .dock-btn,
        .mode-card,
        .skin-card,
        .btn-theme-preset,
        .lang-btn,
        .hangar-tab-btn,
        .btn-ship-starup,
        .modal-close-btn
      `);
      candidates.forEach(attachJuice);
    };

    this.attachJuice = attachJuice;
    this.refreshJuiceButtons = attachAll;

    attachAll();
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && document.body) {
      const observer = new MutationObserver(() => attachAll());
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  exportSaveCode() {
    return this.getExportSaveString();
  }

  importSaveCode(str) {
    return this.applyImportSaveString(str);
  }

  getExportSaveString() {
    const data = {
      v: 2,
      cr: parseInt(localStorage.getItem('neon_total_crystals') || '0', 10),
      lvl: parseInt(localStorage.getItem('neon_unlocked_level') || '1', 10),
      selLvl: parseInt(localStorage.getItem('neon_selected_level') || '1', 10),
      stars: localStorage.getItem('neon_level_stars') || '{}',
      cSc: parseInt(localStorage.getItem('neon_high_score_classic') || localStorage.getItem('neon_space_high_score') || '0', 10),
      sSc: parseInt(localStorage.getItem('neon_high_score_storm') || '0', 10),
      bSc: parseInt(localStorage.getItem('neon_high_score_bossRush') || '0', 10),
      skin: localStorage.getItem('neon_equipped_skin') || localStorage.getItem('neon_current_skin') || 'cyberpunk',
      uSkins: localStorage.getItem('neon_unlocked_skins') || '["cyberpunk"]',
      uTrails: localStorage.getItem('neon_unlocked_trails') || '["default"]',
      trail: localStorage.getItem('neon_equipped_trail') || 'default',
      pilot: localStorage.getItem('neon_flight_archetype') || localStorage.getItem('neon_current_pilot') || 'interceptor',
      uPilots: localStorage.getItem('neon_unlocked_pilots') || localStorage.getItem('neon_Unlocked_pilots') || '["interceptor"]',
      droneLvls: localStorage.getItem('neon_drone_levels') || '{"striker":0,"missile":0,"medic":0,"tesla":0,"clone":0}',
      eqDrone: localStorage.getItem('neon_equipped_drone') || '',
      strikerBought: localStorage.getItem('neon_drone_striker_bought') || '',
      tech: localStorage.getItem('neon_tech_upgrades') || '{}',
      tree: localStorage.getItem('neon_mastery') || localStorage.getItem('neon_mastery_tree') || '{}',
      trophies: localStorage.getItem('neon_trophies') || localStorage.getItem('neon_achievements') || '{}',
      codex: localStorage.getItem('neon_boss_codex') || '{}',
      wheel: localStorage.getItem('neon_wheel_state') || localStorage.getItem('neon_lucky_wheel') || '{}',
      callsign: localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA',
      country: localStorage.getItem('neon_player_country') || localStorage.getItem('neon_player_flag') || 'TUR',
      lang: localStorage.getItem('neon_language') || '',
      stats: localStorage.getItem('neon_pilot_stats') || '{}',
      streak: parseInt(localStorage.getItem('neon_daily_streak') || '0', 10),
      lastDate: localStorage.getItem('neon_daily_reward_date') || localStorage.getItem('neon_daily_last_date') || '',
      doubledDate: localStorage.getItem('neon_daily_doubled_date') || '',
      revives: parseInt(localStorage.getItem('neon_bonus_revives') || '0', 10),
      missions: localStorage.getItem('neon_daily_missions') || '[]',
      mDate: localStorage.getItem('neon_missions_date') || ''
    };
    try {
      const json = JSON.stringify(data);
      const b64 = btoa(unescape(encodeURIComponent(json)));
      return `NEON-SAVE-${b64}-END`;
    } catch(e) {
      return `NEON-SAVE-${btoa(JSON.stringify(data))}-END`;
    }
  }

  applyImportSaveString(str) {
    if (!str || !str.startsWith('NEON-SAVE-') || !str.endsWith('-END')) {
      return false;
    }
    try {
      const b64 = str.replace('NEON-SAVE-', '').replace('-END', '').trim();
      let json = '';
      try {
        json = decodeURIComponent(escape(atob(b64)));
      } catch(e) {
        json = atob(b64);
      }
      const data = JSON.parse(json);

      if (data.cr !== undefined) localStorage.setItem('neon_total_crystals', data.cr.toString());
      if (data.lvl !== undefined) localStorage.setItem('neon_unlocked_level', data.lvl.toString());
      if (data.selLvl !== undefined) localStorage.setItem('neon_selected_level', data.selLvl.toString());
      if (data.stars) localStorage.setItem('neon_level_stars', typeof data.stars === 'string' ? data.stars : JSON.stringify(data.stars));
      if (data.cSc !== undefined) {
        localStorage.setItem('neon_high_score_classic', data.cSc.toString());
        localStorage.setItem('neon_space_high_score', data.cSc.toString());
      }
      if (data.sSc !== undefined) localStorage.setItem('neon_high_score_storm', data.sSc.toString());
      if (data.bSc !== undefined) localStorage.setItem('neon_high_score_bossRush', data.bSc.toString());
      if (data.skin) {
        localStorage.setItem('neon_equipped_skin', data.skin);
        localStorage.setItem('neon_current_skin', data.skin);
      }
      if (data.uSkins) localStorage.setItem('neon_unlocked_skins', typeof data.uSkins === 'string' ? data.uSkins : JSON.stringify(data.uSkins));
      if (data.uTrails) localStorage.setItem('neon_unlocked_trails', typeof data.uTrails === 'string' ? data.uTrails : JSON.stringify(data.uTrails));
      if (data.trail) localStorage.setItem('neon_equipped_trail', data.trail);
      if (data.pilot) {
        localStorage.setItem('neon_flight_archetype', data.pilot);
        localStorage.setItem('neon_current_pilot', data.pilot);
      }
      if (data.uPilots) {
        const uPilotsStr = typeof data.uPilots === 'string' ? data.uPilots : JSON.stringify(data.uPilots);
        localStorage.setItem('neon_unlocked_pilots', uPilotsStr);
        localStorage.setItem('neon_Unlocked_pilots', uPilotsStr);
      }
      if (data.droneLvls) localStorage.setItem('neon_drone_levels', typeof data.droneLvls === 'string' ? data.droneLvls : JSON.stringify(data.droneLvls));
      if (data.eqDrone !== undefined) {
        if (data.eqDrone) localStorage.setItem('neon_equipped_drone', data.eqDrone);
        else localStorage.removeItem('neon_equipped_drone');
      }
      if (data.strikerBought) localStorage.setItem('neon_drone_striker_bought', data.strikerBought);
      if (data.tech) localStorage.setItem('neon_tech_upgrades', typeof data.tech === 'string' ? data.tech : JSON.stringify(data.tech));
      if (data.tree) {
        const treeStr = typeof data.tree === 'string' ? data.tree : JSON.stringify(data.tree);
        localStorage.setItem('neon_mastery', treeStr);
        localStorage.setItem('neon_mastery_tree', treeStr);
      }
      if (data.trophies) {
        const trStr = typeof data.trophies === 'string' ? data.trophies : JSON.stringify(data.trophies);
        localStorage.setItem('neon_trophies', trStr);
        localStorage.setItem('neon_achievements', trStr);
      }
      if (data.codex) localStorage.setItem('neon_boss_codex', typeof data.codex === 'string' ? data.codex : JSON.stringify(data.codex));
      if (data.wheel) {
        const wStr = typeof data.wheel === 'string' ? data.wheel : JSON.stringify(data.wheel);
        localStorage.setItem('neon_wheel_state', wStr);
        localStorage.setItem('neon_lucky_wheel', wStr);
      }
      if (data.callsign) localStorage.setItem('neon_player_callsign', data.callsign);
      if (data.country) {
        localStorage.setItem('neon_player_country', data.country);
        localStorage.setItem('neon_player_flag', data.country);
      }
      if (data.lang) localStorage.setItem('neon_language', data.lang);
      if (data.stats) localStorage.setItem('neon_pilot_stats', typeof data.stats === 'string' ? data.stats : JSON.stringify(data.stats));
      if (data.streak !== undefined) localStorage.setItem('neon_daily_streak', data.streak.toString());
      if (data.lastDate !== undefined) {
        localStorage.setItem('neon_daily_reward_date', data.lastDate);
        localStorage.setItem('neon_daily_last_date', data.lastDate);
      }
      if (data.doubledDate !== undefined) localStorage.setItem('neon_daily_doubled_date', data.doubledDate);
      if (data.revives !== undefined) localStorage.setItem('neon_bonus_revives', data.revives.toString());
      if (data.missions) localStorage.setItem('neon_daily_missions', typeof data.missions === 'string' ? data.missions : JSON.stringify(data.missions));
      if (data.mDate) localStorage.setItem('neon_missions_date', data.mDate);

      this.totalCrystals = parseInt(localStorage.getItem('neon_total_crystals') || '0', 10);
      this.unlockedLevel = parseInt(localStorage.getItem('neon_unlocked_level') || '1', 10);
      this.selectedLevel = parseInt(localStorage.getItem('neon_selected_level') || '1', 10);
      try { this.levelStars = JSON.parse(localStorage.getItem('neon_level_stars') || '{}'); } catch(e) {}
      this.highScores = {
        classic: parseInt(localStorage.getItem('neon_high_score_classic') || localStorage.getItem('neon_space_high_score') || '0', 10),
        storm: parseInt(localStorage.getItem('neon_high_score_storm') || '0', 10)
      };
      this.currentSkinId = localStorage.getItem('neon_equipped_skin') || localStorage.getItem('neon_current_skin') || 'cyberpunk';
      try { this.unlockedSkins = JSON.parse(localStorage.getItem('neon_unlocked_skins') || '["cyberpunk"]'); } catch(e) {}
      try { this.unlockedTrails = JSON.parse(localStorage.getItem('neon_unlocked_trails') || '["default"]'); } catch(e) {}
      this.equippedTrailId = localStorage.getItem('neon_equipped_trail') || 'default';
      this.activeArchetype = localStorage.getItem('neon_flight_archetype') || localStorage.getItem('neon_current_pilot') || 'interceptor';
      try { this.unlockedPilots = JSON.parse(localStorage.getItem('neon_unlocked_pilots') || '["interceptor"]'); } catch(e) {}
      try { this.droneLevels = JSON.parse(localStorage.getItem('neon_drone_levels') || '{"striker":0,"missile":0,"medic":0,"tesla":0,"clone":0}'); } catch(e) {}
      this.equippedDroneId = localStorage.getItem('neon_equipped_drone') || null;
      this.techUpgrades = this.loadTechUpgrades();
      try {
        this.masteryTree = JSON.parse(localStorage.getItem('neon_mastery') || 'null') || {
          magnet: 0, critDmg: 0, startShield: 0, xpBonus: 0, crystalBonus: 0, rerollStart: 0
        };
      } catch(e) {}
      try { this.trophies = JSON.parse(localStorage.getItem('neon_trophies') || '{}'); } catch(e) {}
      this.pilotStats = this.loadPilotStats();
      this.playerCallsign = localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA';
      this.playerCountry = localStorage.getItem('neon_player_country') || 'TUR';
      this.initMissions();

      this.updateCrystalsDisplay();
      this.updateHighScoreDisplay();
      this.updateLevelDisplay();
      if (this.updateMenuShipPreview) this.updateMenuShipPreview();
      if (this.updatePilotRankDisplay) this.updatePilotRankDisplay();
      if (this.renderHangarSkins) this.renderHangarSkins();
      if (this.renderHangarTrails) this.renderHangarTrails();
      if (this.renderHangarDrones) this.renderHangarDrones();
      if (this.renderTechUpgrades) this.renderTechUpgrades();
      if (this.renderMasteryTree) this.renderMasteryTree();
      if (this.renderTrophies) this.renderTrophies();
      if (this.renderLeaderboard) this.renderLeaderboard(this.lbMode || 'storm');

      return true;
    } catch (e) {
      console.error('Import parse error:', e);
      return false;
    }
  }

  dismissTutorial() {
    const tut = document.getElementById('tutorial-overlay');
    if (tut && !tut.classList.contains('hidden')) {
      tut.style.opacity = '0';
      tut.style.transform = 'translate(-50%, -50%) scale(0.9)';
      setTimeout(() => tut.classList.add('hidden'), 400);
      localStorage.setItem('neon_tutorial_seen', 'true');
    }
  }

  showTutorialIfNeeded() {
    if (localStorage.getItem('neon_tutorial_seen') === 'true') return;
    const tut = document.getElementById('tutorial-overlay');
    if (tut) {
      tut.style.opacity = '1';
      tut.style.transform = 'translate(-50%, -50%) scale(1)';
      tut.classList.remove('hidden');
      setTimeout(() => this.dismissTutorial(), 9000);
    }
  }

  checkDailyMissionsReset() {
    return this.initMissions();
  }

  initMissions() {
    const today = this.getLocalTodayStr();
    const savedDate = localStorage.getItem('neon_missions_date');
    const savedMissions = localStorage.getItem('neon_daily_missions');

    const poolMap = {
      kill_asteroids: { goal: 350, reward: 70, desc: '350 adet meteor yok et' },
      collect_crystals: { goal: 800, reward: 80, desc: '800 kristal topla' },
      survive_time: { goal: 240, reward: 85, desc: 'Tek oyunda 240 saniye dayan' },
      reach_combo: { goal: 50, reward: 75, desc: '50x veya üzeri kombo yap' },
      defeat_boss: { goal: 4, reward: 100, desc: '4 Amiral Boss yok et' },
      detonate_bomb: { goal: 30, reward: 75, desc: '30 bomba asteroid patlat' }
    };

    if (savedDate === today && savedMissions) {
      try {
        this.dailyMissions = JSON.parse(savedMissions);
        if (Array.isArray(this.dailyMissions)) {
          this.dailyMissions.forEach(m => {
            if (poolMap[m.id]) {
              m.goal = poolMap[m.id].goal;
              m.reward = poolMap[m.id].reward;
              m.desc = poolMap[m.id].desc;
            }
          });
          localStorage.setItem('neon_daily_missions', JSON.stringify(this.dailyMissions));
        }
      } catch (e) {
        this.dailyMissions = null;
      }
    }

    if (!this.dailyMissions || this.dailyMissions.length === 0) {
      const pool = [
        { id: 'kill_asteroids', icon: 'target', name: 'Asteroit Avcısı', desc: '350 adet meteor yok et', goal: 350, progress: 0, reward: 70, claimed: false },
        { id: 'collect_crystals', icon: 'crystal', name: 'Kristal Madencisi', desc: '800 kristal topla', goal: 800, progress: 0, reward: 80, claimed: false },
        { id: 'survive_time', icon: 'speed', name: 'Hayatta Kalan', desc: 'Tek oyunda 240 saniye dayan', goal: 240, progress: 0, reward: 85, claimed: false },
        { id: 'reach_combo', icon: 'energy', name: 'Kombo Ustası', desc: '50x veya üzeri kombo yap', goal: 50, progress: 0, reward: 75, claimed: false },
        { id: 'defeat_boss', icon: 'skull', name: 'Amiral Avcısı', desc: '4 Amiral Boss yok et', goal: 4, progress: 0, reward: 100, claimed: false },
        { id: 'detonate_bomb', icon: 'bomb', name: 'Patlayıcı Uzmanı', desc: '30 bomba asteroid patlat', goal: 30, progress: 0, reward: 75, claimed: false }
      ];

      this.dailyMissions = pool.sort(() => 0.5 - Math.random()).slice(0, 3);
      localStorage.setItem('neon_daily_missions', JSON.stringify(this.dailyMissions));
      localStorage.setItem('neon_missions_date', today);
    }

    this.checkMissionsBadge();
  }

  queueMissionSave() {
    this._missionSaveDirty = true;
    const now = performance.now();
    if (!this._lastMissionSaveAt || (now - this._lastMissionSaveAt) >= 2500) {
      this.flushMissionSave();
    }
  }

  flushMissionSave() {
    if (!this._missionSaveDirty || !this.dailyMissions) return;
    this._missionSaveDirty = false;
    this._lastMissionSaveAt = performance.now();
    try {
      localStorage.setItem('neon_daily_missions', JSON.stringify(this.dailyMissions));
    } catch (e) {}
  }

  updateMissionProgress(type, amount, isAbsolute = false) {
    if (!this.dailyMissions) return;
    let changed = false;

    for (let m of this.dailyMissions) {
      if (m.id === type && !m.claimed) {
        if (isAbsolute) {
          if (amount > m.progress) {
            m.progress = Math.min(m.goal, amount);
            changed = true;
          }
        } else {
          if (m.progress < m.goal) {
            m.progress = Math.min(m.goal, m.progress + amount);
            changed = true;
          }
        }
      }
    }

    if (changed) {
      this.queueMissionSave();
      this.checkMissionsBadge();
    }
  }

  checkMissionsBadge() {
    if (!missionsBadgeDot || !this.dailyMissions) return;
    const hasUnclaimed = this.dailyMissions.some(m => m.progress >= m.goal && !m.claimed);
    if (hasUnclaimed) {
      missionsBadgeDot.classList.remove('hidden');
    } else {
      missionsBadgeDot.classList.add('hidden');
    }
  }

  openMissions() {
    try { history.pushState({ modal: 'missions' }, ''); } catch(e) {}
    this.state = 'MENU';
    if (startScreen) startScreen.classList.remove('hidden', 'launching');
    this.renderMissions();
    if (missionsModal) missionsModal.classList.remove('hidden');
    if (this.updateDockActiveTab) this.updateDockActiveTab(1);
  }

  closeMissions() {
    if (missionsModal) missionsModal.classList.add('hidden');
    if (this.updateDockActiveTab) this.updateDockActiveTab(2);
  }

  renderMissions() {
    if (!missionsContainer || !this.dailyMissions) return;
    missionsContainer.innerHTML = '';

    this.dailyMissions.forEach(m => {
      const isCompleted = m.progress >= m.goal;
      const percent = Math.min(100, Math.round((m.progress / m.goal) * 100));

      const item = document.createElement('div');
      item.className = `mission-item ${isCompleted ? 'completed' : ''}`;

      const mName = t('mission_' + m.id + '_name') || m.name;
      const mDesc = t('mission_' + m.id + '_desc') || m.desc;

      let btnHtml = '';
      if (m.claimed) {
        btnHtml = `<button class="btn-mission-claim" disabled>${t('mission_claimed')}</button>`;
      } else if (isCompleted) {
        btnHtml = `<button class="btn-mission-claim">${(t('mission_claim') || 'CLAIM +{n} CR').replace('{n}', m.reward)}</button>`;
      } else {
        btnHtml = `<button class="btn-mission-claim" disabled>${m.progress}/${m.goal}</button>`;
      }

      const iconKey = (!m.icon || m.icon === '??' || m.icon === 'asteroid') ? 'target' : (m.icon === 'clock' || m.icon === 'time' ? 'speed' : m.icon);
      const iconSvg = getPixelIconSvg(iconKey, 'md') || getPixelIconSvg('target', 'md');

      item.innerHTML = `
        <div class="mission-top">
          <div class="mission-title-group">
            <span class="mission-icon">${iconSvg}</span>
            <div>
              <div class="mission-name">${mName}</div>
              <div class="mission-desc">${mDesc}</div>
            </div>
          </div>
          <span class="mission-reward">${getPixelIconSvg('crystal', 'sm')} ${m.reward}</span>
        </div>
        <div class="mission-bottom">
          <div class="mission-progress-track">
            <div class="mission-progress-fill" style="width: ${percent}%;"></div>
          </div>
          <span class="mission-progress-text">%${percent}</span>
          ${btnHtml}
        </div>
      `;

      if (isCompleted && !m.claimed) {
        const claimBtn = item.querySelector('.btn-mission-claim');
        if (claimBtn) {
          claimBtn.addEventListener('click', () => {
            sounds.init();
            m.claimed = true;
            this.totalCrystals += m.reward;
            localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
            localStorage.setItem('neon_daily_missions', JSON.stringify(this.dailyMissions));
            sounds.playLevelUp();
            vibrate.success();
            this.updateCrystalsDisplay();
            this.checkMissionsBadge();
            this.renderMissions();
          });
        }
      }

      missionsContainer.appendChild(item);
    });
  }

  loadPilotStats() {
    try {
      const saved = localStorage.getItem('neon_pilot_stats');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          totalFlights: parsed.totalFlights || 0,
          totalKills: parsed.totalKills || 0,
          asteroidsDestroyed: parsed.asteroidsDestroyed || 0,
          bombAsteroidsDestroyed: parsed.bombAsteroidsDestroyed || 0,
          bossesDefeated: parsed.bossesDefeated || 0,
          maxCombo: parsed.maxCombo || 0,
          maxTime: parsed.maxTime || 0,
          lifetimeCrystals: parsed.lifetimeCrystals || 0,
          totalGraze: parsed.totalGraze || 0,
          totalChests: parsed.totalChests || 0,
          totalEvolutions: parsed.totalEvolutions || 0,
          levelsCompleted: parsed.levelsCompleted || 0
        };
      }
    } catch (e) {}
    return {
      totalFlights: 0,
      totalKills: 0,
      asteroidsDestroyed: 0,
      bombAsteroidsDestroyed: 0,
      bossesDefeated: 0,
      maxCombo: 0,
      maxTime: 0,
      lifetimeCrystals: 0,
      totalGraze: 0,
      totalChests: 0,
      totalEvolutions: 0,
      levelsCompleted: 0
    };
  }

  savePilotStats() {
    if (this.pilotStats) {
      localStorage.setItem('neon_pilot_stats', JSON.stringify(this.pilotStats));
      this.updateTrophiesBadge();
    }
  }

  openStats() {
    try { history.pushState({ modal: 'stats' }, ''); } catch(e) {}
    this.state = 'MENU';
    if (startScreen) startScreen.classList.remove('hidden', 'launching');
    if (!this.pilotStats) this.pilotStats = this.loadPilotStats();
    if (statFlights) statFlights.textContent = this.pilotStats.totalFlights.toLocaleString();
    if (statAsteroids) statAsteroids.textContent = this.pilotStats.asteroidsDestroyed.toLocaleString();
    if (statBosses) statBosses.textContent = this.pilotStats.bossesDefeated.toLocaleString();
    if (statCombo) statCombo.textContent = `${this.pilotStats.maxCombo}x`;
    const m = Math.floor(this.pilotStats.maxTime / 60).toString().padStart(2, '0');
    const s = (this.pilotStats.maxTime % 60).toString().padStart(2, '0');
    if (statTime) statTime.textContent = `${m}:${s}`;
    if (statCrystals) statCrystals.textContent = this.pilotStats.lifetimeCrystals.toLocaleString();
    if (statsModal) statsModal.classList.remove('hidden');
    if (this.updateDockActiveTab) this.updateDockActiveTab(4);
  }

  closeStats() {
    if (statsModal) statsModal.classList.add('hidden');
    if (this.updateDockActiveTab) this.updateDockActiveTab(2);
  }

  getDailyMutator() {
    const today = new Date().toISOString().slice(0, 10);
    let hash = 0;
    for (let i = 0; i < today.length; i++) {
      hash = ((hash << 5) - hash) + today.charCodeAt(i);
      hash |= 0;
    }
    const MUTATORS = [
      { id: 'hyper_plasma', name: t('mutator_hyper_plasma_name'), desc: t('mutator_hyper_plasma_desc'), playerDmg: 1.5, enemySpeed: 1.3, xpMult: 1.2 },
      { id: 'glass_cannon', name: t('mutator_glass_cannon_name'), desc: t('mutator_glass_cannon_desc'), oneHp: true, playerDmg: 2.5, crystalMult: 2.0 },
      { id: 'meteor_swarm', name: t('mutator_meteor_swarm_name'), desc: t('mutator_meteor_swarm_desc'), meteorRate: 2.0, crystalMult: 2.0 },
      { id: 'boss_rush', name: t('mutator_boss_rush_name'), desc: t('mutator_boss_rush_desc'), bossFreq: 25, xpMult: 2.0 }
    ];
    const index = Math.abs(hash) % MUTATORS.length;
    const mut = MUTATORS[index];
    const isCompleted = localStorage.getItem('neon_mutator_done_' + today) === 'true';
    return { ...mut, date: today, completed: isCompleted };
  }

  setMode(mode) {
    this.currentMode = mode;
    localStorage.setItem('neon_current_mode', mode);
    if (mode === 'classic') {
      if (modeClassic) modeClassic.classList.add('active');
      if (modeStorm) modeStorm.classList.remove('active');
      if (modeMutator) modeMutator.classList.remove('active');
    } else if (mode === 'storm') {
      if (modeClassic) modeClassic.classList.remove('active');
      if (modeStorm) modeStorm.classList.add('active');
      if (modeMutator) modeMutator.classList.remove('active');
    } else if (mode === 'mutator') {
      if (modeClassic) modeClassic.classList.remove('active');
      if (modeStorm) modeStorm.classList.remove('active');
      if (modeMutator) modeMutator.classList.add('active');
    }
    this.updateHighScoreDisplay();
    this.updateLevelDisplay();
  }

  updateHighScoreDisplay() {
    const stormHigh = this.highScores.storm || 0;
    if (scoreValStorm) scoreValStorm.textContent = stormHigh.toLocaleString();
    if (modeClassic && modeStorm) {
      if (this.currentMode === 'classic') {
        modeClassic.classList.add('active');
        modeStorm.classList.remove('active');
        if (modeMutator) modeMutator.classList.remove('active');
      } else if (this.currentMode === 'storm') {
        modeClassic.classList.remove('active');
        modeStorm.classList.add('active');
        if (modeMutator) modeMutator.classList.remove('active');
      } else if (this.currentMode === 'mutator') {
        modeClassic.classList.remove('active');
        modeStorm.classList.remove('active');
        if (modeMutator) modeMutator.classList.add('active');
      }
    }
    const mutatorDesc = document.getElementById('mode-mutator-desc');
    if (mutatorDesc && scoreValMutator) {
      const mut = this.getDailyMutator();
      mutatorDesc.textContent = `${mut.name}: ${mut.desc}`;
      if (mut.completed) {
        scoreValMutator.textContent = t('mode_mutator_completed');
        scoreValMutator.style.color = '#05ffa1';
      } else {
        scoreValMutator.textContent = '+400 CR';
        scoreValMutator.style.color = '#ff0055';
      }
    }
    this.updateLevelDisplay();
  }

  // === 38 SEVİYELİ SEFER (CAMPAIGN) SİSTEMİ ===
  getLevelConfig(lvl) {
    lvl = Math.max(1, Math.min(38, lvl || 1));
    // Sektör Dağılımı:
    // 1 - 9: void (Siber Neon Boşluğu)
    // 10 - 19: magma (Kızıl Magma Nebulası)
    // 20 - 28: toxic (Zümrüt Asit Divriği)
    // 29 - 38: quantum (Kuantum Uçurumu)
    let sector = 'void';
    let sectorName = 'SİBER NEON BOŞLUĞU';
    if (lvl >= 29) {
      sector = 'quantum';
      sectorName = 'KUANTUM UÇURUMU';
    } else if (lvl >= 20) {
      sector = 'toxic';
      sectorName = 'ZÜMRÜT ASİT DİVRİĞİ';
    } else if (lvl >= 10) {
      sector = 'magma';
      sectorName = 'KIZIL MAGMA NEBULASI';
    }

    // Boss Seçimi (Dinamik ve Kademeli)
    let bossType = 'boss_vanguard';
    if (lvl === 1) {
      bossType = 'boss_vanguard'; // Seviye 1: Öncü Korsan Komutanı
    } else if (lvl < 10) {
      bossType = (lvl % 3 === 0 || lvl === 9) ? 'boss_dreadnought' : 'boss_vanguard';
    } else if (lvl < 20) {
      bossType = (lvl % 4 === 0 || lvl === 19) ? 'boss_nebula' : 'boss_dreadnought';
    } else if (lvl < 29) {
      bossType = (lvl % 4 === 0 || lvl === 28) ? 'boss_titan' : 'boss_nebula';
    } else if (lvl < 38) {
      bossType = (lvl % 3 === 0) ? 'boss_chrono' : 'boss_titan';
    } else {
      bossType = 'boss_apex'; // Seviye 38: Büyük Zirve Amiral Boss'u
    }

    // Seviye Süresi (Saniye):
    // Seviye 1: 60 sn
    // Seviye 2-9: 60 + (lvl - 1) * 3 sn (63s - 84s)
    // Seviye 10-19: 85 + (lvl - 10) * 3 sn (85s - 112s)
    // Seviye 20-28: 110 + (lvl - 20) * 4 sn (110s - 142s)
    // Seviye 29-38: 140 + (lvl - 29) * 4 sn (140s - 176s)
    let targetDuration = 60;
    if (lvl <= 9) {
      targetDuration = 60 + (lvl - 1) * 3;
    } else if (lvl <= 19) {
      targetDuration = 85 + (lvl - 10) * 3;
    } else if (lvl <= 28) {
      targetDuration = 110 + (lvl - 20) * 4;
    } else {
      targetDuration = 140 + (lvl - 29) * 4;
    }

    // 10 bant. Bölüm 1 öğrenme uçuşu. 38 hâlâ tırmanır, 25 kat duvar değil.
    const difficultyBands = [
      { hp: 1.00, spd: 1.00, dmg: 1.00 },
      { hp: 1.18, spd: 1.00, dmg: 1.04 },
      { hp: 1.40, spd: 1.02, dmg: 1.10 },
      { hp: 1.70, spd: 1.04, dmg: 1.18 },
      { hp: 2.10, spd: 1.07, dmg: 1.28 },
      { hp: 2.60, spd: 1.10, dmg: 1.40 },
      { hp: 3.30, spd: 1.14, dmg: 1.55 },
      { hp: 4.20, spd: 1.18, dmg: 1.75 },
      { hp: 5.40, spd: 1.22, dmg: 2.00 },
      { hp: 8.20, spd: 1.28, dmg: 2.35 }
    ];
    const bandIndex = lvl <= 1 ? 0 : lvl <= 4 ? 1 : lvl <= 8 ? 2 : lvl <= 12 ? 3 : lvl <= 16 ? 4 : lvl <= 20 ? 5 : lvl <= 25 ? 6 : lvl <= 30 ? 7 : lvl <= 34 ? 8 : 9;
    const band = difficultyBands[bandIndex];
    const step = ((lvl - 1) % 4) * (bandIndex >= 7 ? 0.12 : 0.05);
    const hpMult = band.hp + step;
    const speedMult = band.spd;
    const enemyDmgMult = band.dmg;

    const reward = 180 + lvl * 30;

    return {
      level: lvl,
      sector,
      sectorName,
      bossType,
      targetDuration,
      hpMult,
      speedMult,
      enemyDmgMult,
      reward
    };
  }

  renderLevelSelectGrid() {
    if (!levelGridContainer) return;
    levelGridContainer.innerHTML = '';

    for (let lvl = 1; lvl <= 38; lvl++) {
      const cfg = this.getLevelConfig(lvl);
      const isUnlocked = lvl <= this.unlockedLevel;
      const isSelected = lvl === this.selectedLevel;
      const stars = this.levelStars[lvl] || 0;
      const isCompleted = stars > 0;

      const cell = document.createElement('div');
      cell.className = 'level-cell' + (isSelected ? ' current' : '') + (isCompleted ? ' completed' : '') + (!isUnlocked ? ' locked' : '');

      let starsHtml = '';
      if (isUnlocked) {
        if (stars > 0) {
          starsHtml = `
            <div class="level-cell-stars">
              <svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10"><polygon points="5,0 6.5,3.5 10,5 6.5,6.5 5,10 3.5,6.5 0,5 3.5,3.5" fill="${stars >= 1 ? '#ffbe0b' : '#334155'}"/></svg>
              <svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10"><polygon points="5,0 6.5,3.5 10,5 6.5,6.5 5,10 3.5,6.5 0,5 3.5,3.5" fill="${stars >= 2 ? '#ffbe0b' : '#334155'}"/></svg>
              <svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10"><polygon points="5,0 6.5,3.5 10,5 6.5,6.5 5,10 3.5,6.5 0,5 3.5,3.5" fill="${stars >= 3 ? '#ffbe0b' : '#334155'}"/></svg>
            </div>`;
        } else {
          starsHtml = `<div class="level-cell-sector">${cfg.sector.toUpperCase()}</div>`;
        }
      } else {
        starsHtml = `
          <div class="level-cell-lock">
            <svg class="pixel-icon pixel-icon-xs" viewBox="0 0 12 12"><path d="M3 4h6v2H3zM2 6h8v5H2z" fill="#94a3b8"/><rect x="5" y="7" width="2" height="2" fill="#334155"/></svg>
          </div>`;
      }

      cell.innerHTML = `
        <div class="level-cell-num">${lvl}</div>
        ${starsHtml}
      `;

      cell.addEventListener('click', () => {
        sounds.init();
        if (!isUnlocked) {
          sounds.playLaser();
          vibrate.light();
          cell.style.transform = 'translateX(-3px)';
          setTimeout(() => cell.style.transform = 'translateX(3px)', 60);
          setTimeout(() => cell.style.transform = 'none', 120);
          return;
        }

        sounds.playCardSelect();
        vibrate.light();
        this.selectedLevel = lvl;
        localStorage.setItem('neon_selected_level', lvl.toString());
        this.updateLevelDisplay();
        this.closeLevelSelect();
      });

      levelGridContainer.appendChild(cell);
    }
  }

  openLevelSelect() {
    try { history.pushState({ modal: 'level_select' }, ''); } catch(e) {}
    sounds.init();
    sounds.playCardSelect();
    this.renderLevelSelectGrid();
    if (levelSelectModal) levelSelectModal.classList.remove('hidden');
  }

  closeLevelSelect() {
    if (levelSelectModal) levelSelectModal.classList.add('hidden');
  }

  updateLevelDisplay() {
    const lvl = this.selectedLevel || 1;
    if (scoreValClassic) scoreValClassic.textContent = t('mode_classic_stage', { n: lvl });
    if (modeStageDesc) modeStageDesc.textContent = t('mode_classic_desc', { n: lvl });
    if (levelDisplayCard) levelDisplayCard.textContent = t('mode_classic_stage', { n: lvl });
    if (levelHudDisplay) levelHudDisplay.textContent = t('hud_stage_short', { n: lvl });
  }

  triggerLevelVictory() {
    this.flushMissionSave();
    const completedLevel = this.selectedLevel || 1;
    analytics.logLevelVictory(completedLevel, this.player ? this.player.score : 0, this.gameTime || 0, this.crystalsCollected || 0);
    sounds.playJackpot();
    sounds.playLevelUp();
    sounds.playWarpDrive();
    vibrate.success();

    const lvlCfg = this.getLevelConfig(completedLevel);

    // Yıldız Hesabı (Kalan Can Yüzdesine Göre)
    const hpPct = Math.max(0, this.player.hp / this.player.maxHp);
    let stars = 1;
    if (hpPct >= 0.70) {
      stars = 3;
    } else if (hpPct >= 0.35) {
      stars = 2;
    }

    const prevStars = this.levelStars[completedLevel] || 0;
    const isFirstClear = !prevStars;
    this.levelStars[completedLevel] = Math.max(prevStars, stars);
    localStorage.setItem('neon_level_stars', JSON.stringify(this.levelStars));

    if (this.pilotStats) {
      this.pilotStats.levelsCompleted = Math.max(
        (this.pilotStats.levelsCompleted || 0) + 1,
        Object.keys(this.levelStars).length
      );
      this.savePilotStats();
    }

    // Kristal Ganimeti (Ustalık Ağacı Kristal Bonusu Dahil)
    const crystalBonusMult = 1 + (this.masteryTree?.crystalBonus || 0) * 0.10;
    let firstClearBonus = 0;
    if (isFirstClear) {
      if (completedLevel === 1) firstClearBonus = 350;
      else if (completedLevel === 2) firstClearBonus = 500;
    }
    const baseReward = (isFirstClear ? lvlCfg.reward : Math.round(lvlCfg.reward * 0.35)) + firstClearBonus;
    const rewardCrystals = Math.round(baseReward * crystalBonusMult);
    if (firstClearBonus > 0) {
      setTimeout(() => {
        this.showToast(`+${firstClearBonus} CR İlk Zafer Bonusu!`, '#ffd700');
      }, 500);
    }
    this.lastVictoryReward = rewardCrystals;
    this.victoryAdUsed = false;
    this.totalCrystals += rewardCrystals;
    this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + rewardCrystals;
    if (this.pilotStats) {
      this.pilotStats.lifetimeCrystals += rewardCrystals;
      this.savePilotStats();
    }
    localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    this.updateCrystalsDisplay();

    // Bir sonraki seviye kilidini aç ve aktif seviyeyi ilerlet
    if (completedLevel >= this.unlockedLevel && this.unlockedLevel < 38) {
      this.unlockedLevel = Math.min(38, completedLevel + 1);
      localStorage.setItem('neon_unlocked_level', this.unlockedLevel.toString());
    }
    this.applyMenuProgression();
    if (isFirstClear) {
      if (completedLevel === 1) {
        setTimeout(() => {
          this.showToast(t('toast_unlocked_celebration', { name: `${t('dock_missions') || 'GÖREVLER'} & ${t('dock_supply') || 'İKMAL'}` }), '#05ffa1');
        }, 1200);
      } else if (completedLevel === 3) {
        setTimeout(() => {
          this.showToast(t('toast_unlocked_celebration', { name: `${t('mode_storm_title') || 'FIRTINA'} & ${t('dock_leaderboard') || 'LİDERLER'}` }), '#ffd700');
        }, 1200);
      }
    }
    this.syncSubmitCurrentScores();

    // Tek Ekranlı Zafer Özeti (Kristaller + Günlük Görev İlerlemesi + Kupa İlerlemesi + Lig Rakibi)
    this.renderVictoryDebriefSummary(completedLevel, rewardCrystals);

    // Seviye 2 biter bitmez bildirim motorunu ve puanlama penceresini hazırla
    if (completedLevel >= 2) {
      try {
        const flightsCount = (this.pilotStats && this.pilotStats.totalFlights) || 1;
        notifications.requestPermissionAfterFlight(flightsCount);
        notifications.scheduleRetentionNotifications();
        this.checkRatingPrompt(completedLevel);
      } catch (e) {}
    }

    // Sefer Sonu (Bölüm 38 Tamamlandıysa)
    if (completedLevel >= 38) {
      this.clearSuspendedRun();
      this.state = 'VICTORY';
      this.releaseWakeLock();
      hud.classList.add('hidden');
      const victoryRewardCrystals = document.getElementById('victory-reward-crystals');
      if (victoryRewardCrystals) {
        victoryRewardCrystals.textContent = `+${rewardCrystals.toLocaleString()} CR`;
      }
      const btnVictoryDouble = document.getElementById('btn-victory-double');
      if (btnVictoryDouble) {
        btnVictoryDouble.disabled = false;
        btnVictoryDouble.classList.add('pulse');
        btnVictoryDouble.textContent = txt('go_victory_double');
      }
      const btnNextLvl = document.getElementById('btn-next-level');
      if (btnNextLvl) {
        btnNextLvl.innerHTML = `${getPixelIconSvg('crown', 'sm')} <span>SEFER TAMAMLANDI</span>`;
      }
      if (levelCompleteModal) levelCompleteModal.classList.remove('hidden');
      if (victoryTitle) victoryTitle.textContent = `TÜM SEFER TAMAMLANDI!`;
      if (victorySubtitle) victorySubtitle.textContent = `Efsanevi Amiral Zaferi`;
      this.particles.startWarp(180);
      return;
    }

    const btnNextLvl = document.getElementById('btn-next-level');
    if (btnNextLvl) {
      btnNextLvl.textContent = t('victory_next') || 'SONRAKİ BÖLÜM';
    }

    this.selectedLevel = Math.min(38, completedLevel + 1);
    localStorage.setItem('neon_selected_level', this.selectedLevel.toString());
    this.updateLevelDisplay();

    // Açık kart, sandık veya kaçakçı modalı varsa kapat ki rota seçimi çakışmasın
    this.isMerchantActive = false;
    this.modalTransition = null;
    this.resumeRampTimer = 0;
    if (typeof levelModal !== 'undefined' && levelModal) levelModal.classList.add('hidden');
    if (typeof luckyChestModal !== 'undefined' && luckyChestModal) luckyChestModal.classList.add('hidden');
    if (typeof merchantModal !== 'undefined' && merchantModal) merchantModal.classList.add('hidden');

    // Bölüm Sonu Taktiksel Rota Seçimi (Route Choice - Roguelite Seçimi)
    this.showRouteSelection(completedLevel, rewardCrystals);
  }

  renderVictoryDebriefSummary(completedLevel, rewardCrystals) {
    // En yakın aktif Günlük Görev
    let missionLabel = 'Tüm Günlük Görevler Tamam!';
    let missionPct = 100;
    if (Array.isArray(this.dailyMissions) && this.dailyMissions.length > 0) {
      const activeM = this.dailyMissions.find(m => !m.claimed) || this.dailyMissions[0];
      if (activeM) {
        const cur = Math.min(activeM.target || 1, activeM.progress || 0);
        const tgt = Math.max(1, activeM.target || 1);
        missionPct = Math.round((cur / tgt) * 100);
        missionLabel = `${activeM.desc || 'Günlük Görev'} (${cur}/${tgt})`;
      }
    }

    // En yakın açılmamış Kupa / Başarım
    let trophyLabel = 'Tüm Kupalar Kazanıldı!';
    let trophyPct = 100;
    if (Array.isArray(this.trophyDefs) && this.pilotStats) {
      const unlocked = this.trophies || {};
      let bestRatio = -1;
      for (const def of this.trophyDefs) {
        if (unlocked[def.id]) continue;
        const val = this.pilotStats[def.stat] || 0;
        const tgt = Math.max(1, def.target || 1);
        const ratio = Math.min(1, val / tgt);
        if (ratio > bestRatio) {
          bestRatio = ratio;
          trophyPct = Math.round(ratio * 100);
          trophyLabel = `${def.title || def.id}: ${Math.min(tgt, val)}/${tgt}`;
        }
      }
    }

    const summaryHtml = `
      <div class="debrief-unified-pill">
        <div class="debrief-row">
          <span class="debrief-tag">SEKTÖR ${completedLevel} GANİMETİ</span>
          <strong class="debrief-val-gold">+${(rewardCrystals || 0).toLocaleString()} CR</strong>
        </div>
        <div class="debrief-row">
          <span class="debrief-tag">${missionLabel}</span>
          <span class="debrief-mini-pct">%${missionPct}</span>
        </div>
        <div class="debrief-bar-track"><div class="debrief-bar-fill" style="width:${missionPct}%;background:#00f0ff;"></div></div>
        <div class="debrief-row" style="margin-top:4px;">
          <span class="debrief-tag">${trophyLabel}</span>
          <span class="debrief-mini-pct" style="color:#ffbe0b;">%${trophyPct}</span>
        </div>
        <div class="debrief-bar-track"><div class="debrief-bar-fill" style="width:${trophyPct}%;background:#ffbe0b;"></div></div>
      </div>
    `;

    const vicSummaryEl = document.getElementById('victory-debrief-summary');
    if (vicSummaryEl) vicSummaryEl.innerHTML = summaryHtml;
    const routeSummaryEl = document.getElementById('route-debrief-summary');
    if (routeSummaryEl) routeSummaryEl.innerHTML = summaryHtml;
  }

  showRouteSelection(completedLevel, rewardCrystals) {
    if (!routeModal || !routeChoicesContainer) {
      this.applyRouteTransition(completedLevel, rewardCrystals, 'safe');
      return;
    }

    this.state = 'ROUTE_SELECT';
    this.writeSuspendSnapshot();
    routeChoicesContainer.innerHTML = '';

    const routes = [
      {
        id: 'safe',
        title: 'GÜVENLİ ROTA',
        desc: 'Standart düşman dalgaları & +%40 Kalkan/Gövde Onarımı',
        icon: 'shield',
        border: '#05ffa1',
        rewardText: 'Normal Ganimet'
      },
      {
        id: 'asteroid',
        title: 'ASTEROİT KUŞAĞI',
        desc: 'Yoğun altın asteroitler & +%50 Ekstra Kristal Ganimeti',
        icon: 'crystal',
        border: '#ffbe0b',
        rewardText: '+%50 KR Ganimeti'
      },
      {
        id: 'elite',
        title: 'ELİT KARAKOL',
        desc: 'Agresif elit düşmanlar, Tamir yok & 2X ÇİFTE GANİMET',
        icon: 'sword',
        border: '#ff0055',
        rewardText: '2X Ganimet & Elit Sandık'
      }
    ];

    routes.forEach(r => {
      const card = document.createElement('div');
      card.className = 'route-choice-card';
      card.style.setProperty('--route-color', r.border);
      card.style.display = 'flex';
      card.style.alignItems = 'center';
      card.style.gap = '10px';
      card.style.textAlign = 'left';
      card.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px;">${getPixelIconSvg(r.icon, 'lg')}</div>
        <div style="flex: 1;">
          <div style="color: ${r.border}; font-weight: 900; font-size: 0.95rem;">${r.title}</div>
          <div style="color: #94a3b8; font-size: 0.72rem; margin: 2px 0;">${r.desc}</div>
          <div style="color: #ffd700; font-weight: 800; font-size: 0.75rem;">${r.rewardText}</div>
        </div>
      `;

      card.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        vibrate.light();
        routeModal.classList.add('hidden');
        this.applyRouteTransition(completedLevel, rewardCrystals, r.id);
      });

      routeChoicesContainer.appendChild(card);
    });

    routeModal.classList.remove('hidden');
  }

  applyRouteTransition(completedLevel, rewardCrystals, routeType = 'safe') {
    this.startSmoothResume(34);
    this.routeModifier = routeType;

    // Yeni bölüm yapılandırması
    const nextCfg = this.getLevelConfig(this.selectedLevel);

    // Görsel Şölen ve Hipersürüş Bildirimi
    this.particles.spawnShockwave(this.width / 2, this.height * 0.45, '#ffd700', 380);
    this.particles.spawnShockwave(this.width / 2, this.height * 0.45, '#00f0ff', 280);
    this.particles.spawnFloatingText(this.width / 2, this.height * 0.32, t('level_cleared', { n: completedLevel, cr: rewardCrystals }), '#ffd700', 18);
    this.particles.spawnFloatingText(this.width / 2, this.height * 0.38, t('level_next', { n: this.selectedLevel }), '#00f0ff', 16);
    this.particles.startWarp(110);
    this.screenShake = 10;
    this.whiteFlash = 0.6;

    // Rota Efektleri:
    if (routeType === 'safe') {
      // Güvenli rota: Ekstra tamir
      this.player.shield = this.player.maxShield;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
    } else if (routeType === 'asteroid') {
      // Asteroit rotası: Normal tamir + bonus anında kristal
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + Math.round(this.player.maxShield * 0.35));
      const bonusRouteCr = Math.round(rewardCrystals * 0.5);
      this.totalCrystals += bonusRouteCr;
      this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + bonusRouteCr;
      localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
      this.updateCrystalsDisplay();
    } else if (routeType === 'elite') {
      // Elit rota: Tamir yok, ama 2 kat ganimet çarpanı
      this.player.crystalMultiplier = (this.player.crystalMultiplier || 1.0) * 1.5;
    }

    // Kalan düşman mermilerini ve tehlikeleri temizle
    this.enemyProjectiles = [];
    this.telegraphs = [];
    this.activeBeams = [];
    this.activeEvent = null;
    if (typeof eventBanner !== 'undefined' && eventBanner) eventBanner.classList.add('hidden');
    if (typeof bossWarningOverlay !== 'undefined' && bossWarningOverlay) bossWarningOverlay.classList.add('hidden');

    // Yeni Sektör Ortamı ve Atmosfer Geçişi
    this.currentSectorId = nextCfg.sector;
    Enemy.currentSector = nextCfg.sector;
    this.particles.setSector(nextCfg.sector, this.width, this.height);

    // Bölüm boss bayraklarını ve zamanlayıcılarını sıfırla
    this.currentBoss = null;
    this.currentLevelBoss = null;
    this.levelBossSpawned = false;
    this.levelBossWarningTriggered = false;
    this.bossArenaActive = false;
    this.gameTime = 0;
    this.wave = 1;
    this.nextEventTime = 35;
    this.intermissionEvents = {
      goldRush: false,
      merchantVisit: false,
      swarmStrike: false,
      cruiserRaid: false,
      hazardCore: false,
      eliteDuel: false
    };

    this.updateLevelDisplay();
    this.updateHUD();
  }

  updatePilotRankDisplay() {
    if (!this.pilotStats) this.pilotStats = this.loadPilotStats();
    const flights = this.pilotStats.totalFlights || 0;
    const maxScore = Math.max(this.highScores.classic || 0, this.highScores.storm || 0);

    let rank = t('rank_rookie');
    let icon = 'pilot';
    if (maxScore > 50000 || flights >= 35) {
      rank = t('rank_master');
      icon = 'crown';
    } else if (maxScore > 20000 || flights >= 18) {
      rank = t('rank_ace');
      icon = 'sword';
    } else if (maxScore > 7500 || flights >= 6) {
      rank = t('rank_veteran');
      icon = 'ship';
    }

    if (menuPilotRank) menuPilotRank.textContent = rank;
    if (menuPilotFlights) menuPilotFlights.textContent = t('rank_flights', { n: flights });
    const rankBadge = document.getElementById('menu-rank-badge');
    if (rankBadge) {
      const rIcon = rankBadge.querySelector('.rank-icon');
      if (rIcon) rIcon.innerHTML = getPixelIconSvg(icon, 'md');
    }
    if (this.updateMainMenuProfileBar) this.updateMainMenuProfileBar();
  }

  getShipStars(skinId) {
    if (!this._shipStars) {
      try {
        this._shipStars = JSON.parse(localStorage.getItem('neon_ship_stars') || '{}');
      } catch (e) {
        this._shipStars = {};
      }
    }
    return this._shipStars[skinId] || 1;
  }

  setShipStars(skinId, stars) {
    if (!this._shipStars) this._shipStars = {};
    this._shipStars[skinId] = Math.max(1, Math.min(5, stars));
    localStorage.setItem('neon_ship_stars', JSON.stringify(this._shipStars));
  }

  getStarUpCost(currentStars) {
    const costs = [0, 150, 350, 750, 1500];
    return costs[currentStars] || 3000;
  }

  updateMenuShipPreview() {
    const skinId = this.skinOrder[this.menuSkinIndex];
    const skin = this.skins[skinId] || this.skins.cyberpunk;
    const isUnlocked = this.unlockedSkins.includes(skin.id);
    const isEquipped = this.currentSkinId === skin.id;

    const flameColor = skin.flame || skin.primary || '#00f0ff';
    const visualEl = document.getElementById('menu-ship-visual');
    if (visualEl) {
      visualEl.innerHTML = `
        <div class="ship-pixel-wrapper">
          ${getShipPixelSvg(skin.id, 64)}
          <div class="pixel-thruster-flame" style="--flame-color: ${flameColor};"></div>
        </div>
      `;
    }

    if (menuShipName) menuShipName.textContent = t(`ship_${skin.id}_name`);
    const shipClassEl = document.getElementById('menu-ship-class');
    if (shipClassEl) shipClassEl.textContent = t(`ship_${skin.id}_title`);

    const perkTitleEl = document.getElementById('menu-ship-perk-title');
    if (perkTitleEl) perkTitleEl.textContent = t(`ship_${skin.id}_perk_title`);
    if (menuShipPerk) menuShipPerk.textContent = t(`ship_${skin.id}_perk_desc`);

    // Stat barlarını güncelle (Yıldız çarpanıyla güçlendirilir)
    const shipStars = this.getShipStars(skin.id);
    const starMult = 1 + (shipStars - 1) * 0.10;
    const baseStats = skin.stats || { dmg: 100, shield: 100, speed: 100, magnet: 100 };
    const stats = {
      dmg: Math.round(baseStats.dmg * starMult),
      shield: Math.round(baseStats.shield * starMult),
      speed: Math.round(baseStats.speed * starMult),
      magnet: baseStats.magnet
    };

    const barDmg = document.getElementById('jet-bar-dmg');
    const valDmg = document.getElementById('jet-val-dmg');
    if (barDmg && valDmg) {
      barDmg.style.width = `${Math.min(100, (stats.dmg / 180) * 100)}%`;
      valDmg.textContent = `%${stats.dmg}`;
    }

    const barShield = document.getElementById('jet-bar-shield');
    const valShield = document.getElementById('jet-val-shield');
    if (barShield && valShield) {
      barShield.style.width = `${Math.min(100, (stats.shield / 180) * 100)}%`;
      valShield.textContent = `%${stats.shield}`;
    }

    const barSpeed = document.getElementById('jet-bar-speed');
    const valSpeed = document.getElementById('jet-val-speed');
    if (barSpeed && valSpeed) {
      barSpeed.style.width = `${Math.min(100, (stats.speed / 180) * 100)}%`;
      valSpeed.textContent = `%${stats.speed}`;
    }

    const barMagnet = document.getElementById('jet-bar-magnet');
    const valMagnet = document.getElementById('jet-val-magnet');
    if (barMagnet && valMagnet) {
      barMagnet.style.width = `${Math.min(100, (stats.magnet / 160) * 100)}%`;
      valMagnet.textContent = `%${stats.magnet}`;
    }

    // Ship Star-Up UI update
    const starRow = document.getElementById('menu-ship-star-row');
    const starsContainer = document.getElementById('menu-ship-stars');
    const starBtn = document.getElementById('btn-ship-starup');
    const starCostEl = document.getElementById('ship-starup-cost');
    if (starRow && starsContainer && starBtn) {
      if (isUnlocked) {
        starRow.style.display = 'flex';
        const stars = this.getShipStars(skin.id);
        let starHtml = '';
        for (let s = 1; s <= 5; s++) {
          starHtml += `<span class="star-icon ${s <= stars ? 'active' : ''}">${s <= stars ? '★' : '☆'}</span>`;
        }
        starsContainer.innerHTML = starHtml;
        if (stars >= 5) {
          starBtn.classList.add('maxed');
          if (starCostEl) starCostEl.textContent = t('starup_max');
        } else {
          starBtn.classList.remove('maxed');
          const cost = this.getStarUpCost(stars);
          if (starCostEl) {
            starCostEl.innerHTML = `${cost.toLocaleString()} <svg class="pixel-icon pixel-icon-xs inline-crystal-svg" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1L14 6L8 15L2 6Z" fill="#00F0FF"/><path d="M8 1L11 6L8 15Z" fill="#38BDF8"/></svg>`;
          }
        }
      } else {
        starRow.style.display = 'none';
      }
    }
    this.updateStartScreenFTUE();

    if (menuShipStatus) {
      if (isEquipped) {
        menuShipStatus.textContent = t('status_equipped');
        menuShipStatus.className = 'menu-ship-status equipped';
      } else if (isUnlocked) {
        menuShipStatus.textContent = t('status_ready');
        menuShipStatus.className = 'menu-ship-status unlocked';
      } else {
        menuShipStatus.textContent = `${t('status_locked')} (${skin.cost} CR)`;
        menuShipStatus.className = 'menu-ship-status locked';
      }
    }

    // Canlı Menü Aksiyon Butonu Güncellemesi
    if (btnMenuShipAction && menuShipActionText) {
      if (isEquipped) {
        btnMenuShipAction.className = 'menu-ship-action-btn btn-menu-equipped';
        menuShipActionText.innerHTML = `${getPixelIconSvg('check', 'sm')} <span>${t('status_equipped') || 'AKTİF KUŞANILDI'}</span>`;
      } else if (isUnlocked) {
        btnMenuShipAction.className = 'menu-ship-action-btn btn-menu-equip';
        menuShipActionText.innerHTML = `${getPixelIconSvg('energy', 'sm')} <span>${t('btn_equip') || 'KUŞAN'}</span>`;
      } else {
        const canAfford = this.totalCrystals >= skin.cost;
        const buyLabel = t('btn_buy_ship', { c: skin.cost.toLocaleString() }) || `${skin.cost.toLocaleString()} CR SATIN AL`;
        if (canAfford) {
          btnMenuShipAction.className = 'menu-ship-action-btn btn-menu-buy';
          menuShipActionText.innerHTML = `${getPixelIconSvg('crystal', 'sm')} <span>${buyLabel}</span>`;
        } else {
          btnMenuShipAction.className = 'menu-ship-action-btn btn-menu-cannot-afford';
          menuShipActionText.innerHTML = `${getPixelIconSvg('lock', 'sm')} <span>${buyLabel}</span>`;
        }
      }
    }
  }

  prevMenuSkin() {
    sounds.init();
    sounds.playCardSelect();
    vibrate.light();
    this.menuSkinIndex = (this.menuSkinIndex - 1 + this.skinOrder.length) % this.skinOrder.length;
    this.updateMenuShipPreview();
  }

  nextMenuSkin() {
    sounds.init();
    sounds.playCardSelect();
    vibrate.light();
    this.menuSkinIndex = (this.menuSkinIndex + 1) % this.skinOrder.length;
    this.updateMenuShipPreview();
  }

  handleMenuShipClick() {
    this.handleMenuShipAction();
  }

  handleMenuShipAction() {
    sounds.init();
    const skinId = this.skinOrder[this.menuSkinIndex];
    const skin = this.skins[skinId] || this.skins.cyberpunk;
    const isUnlocked = this.unlockedSkins.includes(skin.id);
    const isEquipped = this.currentSkinId === skin.id;

    if (isEquipped) {
      // Zaten kuşanılmış, hafif geri bildirim
      vibrate.light();
      this.showToast(t('toast_ship_already', { name: t('ship_' + skin.id + '_name') }), skin.primary || '#05ffa1');
      return;
    }

    if (isUnlocked) {
      // Kilidi açık, anında kuşan
      this.currentSkinId = skin.id;
      localStorage.setItem('neon_equipped_skin', skin.id);
      sounds.playCardSelect();
      vibrate.light();
      this.showToast(t('toast_ship_on', { name: t('ship_' + skin.id + '_name') }), skin.primary || '#00f0ff');
      this.updateMenuShipPreview();
      if (this.renderHangarSkins) this.renderHangarSkins();
      return;
    }

    // Kilitli: Satın alma kontrolü
    if (this.totalCrystals >= skin.cost) {
      const cost = skin.cost;
      this.totalCrystals -= cost;
      localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
      this.unlockedSkins.push(skin.id);
      localStorage.setItem('neon_unlocked_skins', JSON.stringify(this.unlockedSkins));
      if (this.unlockedSkins.length >= 2) unlockPlayGamesAchievement('ship_unlock_2');
      if (this.unlockedSkins.length >= 6) unlockPlayGamesAchievement('fleet_commander');
      this.currentSkinId = skin.id;
      localStorage.setItem('neon_equipped_skin', skin.id);

      // Kristal / Altın harcama patlama efekti
      const targetBtn = btnMenuShipAction || menuShipCard;
      if (targetBtn && this.triggerSpendingEffect) {
        this.triggerSpendingEffect(targetBtn, cost, 'KRİSTAL');
      }

      sounds.playLevelUp();
      this.showToast(t('toast_ship_bought', { name: t('ship_' + skin.id + '_name') }), '#ffd700');
      this.updateCrystalsDisplay();

      setTimeout(() => {
        this.updateMenuShipPreview();
        if (this.renderHangarSkins) this.renderHangarSkins();
      }, 300);
    } else {
      vibrate.medium();
      const diff = skin.cost - this.totalCrystals;
      this.showToast(t('toast_short_cr', { n: diff.toLocaleString() }), '#ff0055');
      // Kullanıcı isterse hangara gidip diğer geliştirmelerine bakabilsin
      this.openHangar(skin.id);
    }
  }

  getLocalTodayStr(d = new Date()) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  getWheelTodayStr() {
    return this.getLocalTodayStr();
  }

  getDailyStreakInfo() {
    const today = this.getLocalTodayStr();
    const lastClaimed = localStorage.getItem('neon_daily_reward_date');
    let streak = parseInt(localStorage.getItem('neon_daily_streak') || '0', 10);
    const hasDoubledToday = localStorage.getItem('neon_daily_doubled_date') === today;

    if (!lastClaimed) {
      return { streak: 1, isClaimed: false, canClaim: true, canDouble: false, hasDoubled: false };
    }

    if (lastClaimed === today) {
      return { 
        streak: Math.max(1, streak), 
        isClaimed: true, 
        canClaim: false, 
        canDouble: !hasDoubledToday, 
        hasDoubled: hasDoubledToday 
      };
    }

    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = this.getLocalTodayStr(yesterdayDate);

    if (lastClaimed === yesterdayStr) {
      // Dün girilmiş, seri devam ediyor
      const nextStreak = (streak % 7) + 1;
      return { streak: nextStreak, isClaimed: false, canClaim: true, canDouble: false, hasDoubled: false };
    } else {
      // 1 günden fazla ara verilmiş, seri sıfırlandı
      return { streak: 1, isClaimed: false, canClaim: true, canDouble: false, hasDoubled: false };
    }
  }

  checkDailyReward() {
    const info = this.getDailyStreakInfo();
    const canDoSomething = info.canClaim || info.canDouble;
    if (dailyRewardDot) {
      if (canDoSomething) {
        dailyRewardDot.classList.remove('hidden');
      } else {
        dailyRewardDot.classList.add('hidden');
      }
    }
    return canDoSomething;
  }

  openDailyRewardModal() {
    const alreadyOpen = dailyRewardModal && !dailyRewardModal.classList.contains('hidden');
    if (!alreadyOpen) {
      try { history.pushState({ modal: 'daily_reward' }, ''); } catch(e) {}
    }
    const info = this.getDailyStreakInfo();
    const ownsStriker = (this.droneLevels && (this.droneLevels.striker || 0) > 0) || (localStorage.getItem('neon_drone_striker_bought') === 'true');
    const rewards = [
      { day: 1, crystals: 100 },
      { day: 2, crystals: ownsStriker ? 400 : 0, isDrone: !ownsStriker, droneId: 'striker' },
      { day: 3, crystals: 280 },
      { day: 4, crystals: 420 },
      { day: 5, crystals: 600 },
      { day: 6, crystals: 850 },
      { day: 7, crystals: 1250 }
    ].map((r) => ({ ...r, label: r.day === 7 ? t('daily_day_max', { n: r.day }) : t('daily_day', { n: r.day }) }));

    const currentReward = rewards[info.streak - 1] || rewards[0];

    const streakBadge = document.getElementById('daily-streak-badge');
    if (streakBadge) {
      if (info.isClaimed) {
        if (info.canDouble) {
          streakBadge.textContent = t('daily_badge_double', { n: info.streak });
          streakBadge.style.color = '#00f0ff';
        } else {
          streakBadge.textContent = t('daily_badge_claimed', { n: info.streak });
          streakBadge.style.color = '#05ffa1';
        }
      } else {
        streakBadge.textContent = t('daily_badge_ready', { n: info.streak });
        streakBadge.style.color = '#ffbe0b';
      }
    }

    const grid = document.getElementById('daily-streak-grid');
    if (grid) {
      grid.innerHTML = '';
      rewards.forEach((r) => {
        const card = document.createElement('div');
        const isDay7 = (r.day === 7);
        let statusClass = '';
        let statusText = t('daily_locked_status');
        const isCurrentDay = (r.day === info.streak);

        if (r.day < info.streak || (isCurrentDay && info.isClaimed)) {
          statusClass = 'completed';
          statusText = info.hasDoubled && isCurrentDay ? t('daily_claimed_2x') : t('daily_claimed_status');
        } else if (isCurrentDay && !info.isClaimed) {
          statusClass = 'active';
          statusText = t('daily_tap_claim');
        }

        card.className = `streak-day-card ${isDay7 ? 'day-7' : ''} ${statusClass}`;
        
        let rewardDisplay = `+${r.crystals} CR`;
        let cardIcon = isDay7 ? getPixelIconSvg('crown', 'lg') : getPixelIconSvg('crystal', 'md');
        if (r.day === 2 && !ownsStriker) {
          rewardDisplay = t('drone_striker_name') || 'VURUCU DRONE';
          cardIcon = `<svg class="pixel-icon pixel-icon-lg" viewBox="0 0 12 12"><path d="M5 1h2v2H5zM4 3h4v4H4zM2 5h8v2H2zM5 7h2v4H5z" fill="#00f0ff"/></svg>`;
        } else if (isCurrentDay && info.isClaimed && info.hasDoubled) {
          rewardDisplay = `+${r.crystals * 2} CR`;
        }

        card.innerHTML = `
          <div class="streak-day-label">${r.label}</div>
          <div class="streak-day-icon" style="margin: 4px auto; display: flex; align-items: center; justify-content: center;">
            ${cardIcon}
          </div>
          <div class="streak-day-reward">${rewardDisplay}</div>
          <div class="streak-day-status">${statusText}</div>
        `;

        // Günün kartına doğrudan tıklama: 1x temel ödülü verir
        if (isCurrentDay && !info.isClaimed) {
          card.style.cursor = 'pointer';
          card.title = (r.day === 2 && !ownsStriker) ? (t('drone_striker_name') || 'VURUCU DRONE') : `+${r.crystals} CR`;
          card.onclick = (e) => {
            e.stopPropagation();
            this.claimDailyRewardBase();
          };
        } else if (isCurrentDay && info.canDouble) {
          card.style.cursor = 'pointer';
          card.title = `Reklam İzle ve Ödülü Katla!`;
          card.onclick = (e) => {
            e.stopPropagation();
            this.claimDailyRewardWithAd();
          };
        }

        grid.appendChild(card);
      });
    }

    if (btnClaimDaily) {
      if (!info.isClaimed) {
        // Durum 1: Henüz hiçbir şey alınmadı -> 2X ödül için reklam izle
        btnClaimDaily.disabled = false;
        const watchLabel = (info.streak === 2 && !ownsStriker)
          ? 'DRONE + 400 CR (2X AL)'
          : t('daily_watch_2x', { n: (currentReward.crystals || 200) * 2 });
        btnClaimDaily.innerHTML = `
          <svg class="pixel-icon pixel-icon-sm" viewBox="0 0 12 12"><polygon points="3,2 10,6 3,10" fill="#030816"/></svg>
          ${watchLabel}
        `;
        btnClaimDaily.style.opacity = '1';
        btnClaimDaily.classList.add('pulse');
      } else if (info.canDouble) {
        // Durum 2: Temel ödül alındı, ama 2X reklam hakkı halen duruyor -> Kalan 1X için reklam izle
        btnClaimDaily.disabled = false;
        btnClaimDaily.innerHTML = `
          <svg class="pixel-icon pixel-icon-sm" viewBox="0 0 12 12"><polygon points="3,2 10,6 3,10" fill="#030816"/></svg>
          ${t('daily_watch_fold', { n: currentReward.crystals })}
        `;
        btnClaimDaily.style.opacity = '1';
        btnClaimDaily.classList.add('pulse');
      } else {
        // Durum 3: Bugünün ödülü tamamen alındı (2X dahil)
        btnClaimDaily.disabled = true;
        btnClaimDaily.textContent = t('daily_done', { n: info.streak });
        btnClaimDaily.style.opacity = '0.6';
        btnClaimDaily.classList.remove('pulse');
      }
    }
    if (startScreen) startScreen.classList.remove('hidden', 'launching');
    if (dailyRewardModal) dailyRewardModal.classList.remove('hidden');
    if (this.updateDockActiveTab) this.updateDockActiveTab(3);
  }

  // 1. Temel Ödülü Doğrudan Al (Günün kutusuna basınca)
  claimDailyRewardBase() {
    sounds.init();
    const today = this.getLocalTodayStr();
    const info = this.getDailyStreakInfo();
    if (info.isClaimed) return;

    const ownsStriker = (this.droneLevels && (this.droneLevels.striker || 0) > 0) || (localStorage.getItem('neon_drone_striker_bought') === 'true');
    let baseGain = 0;

    if (info.streak === 2) {
      if (ownsStriker) {
        baseGain = 400;
        this.totalCrystals += baseGain;
      } else {
        this.droneLevels.striker = 1;
        localStorage.setItem('neon_drone_striker_bought', 'true');
        localStorage.setItem('neon_drone_levels', JSON.stringify(this.droneLevels));
        if (!this.equippedDroneId) {
          this.equippedDroneId = 'striker';
          localStorage.setItem('neon_equipped_drone', 'striker');
        }
        this.showToast('Vurucu Drone Açıldı & Kuşanıldı!', '#00f0ff');
      }
    } else {
      const rewards = [100, 400, 280, 420, 600, 850, 1250];
      baseGain = rewards[info.streak - 1] || 100;
      this.totalCrystals += baseGain;
    }

    localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    localStorage.setItem('neon_daily_reward_date', today);
    localStorage.setItem('neon_daily_streak', info.streak.toString());

    sounds.playLevelUp();
    vibrate.success();
    this.particles.spawnExplosion(this.width / 2, this.height * 0.45, '#05ffa1', 25, 4);
    this.updateCrystalsDisplay();
    this.checkDailyReward();
    if (info.streak === 2 && !ownsStriker) {
      // Toast already shown above
    } else {
      this.showToast(t('toast_daily_claimed', { d: info.streak, n: baseGain }), '#05ffa1');
    }
    this.openDailyRewardModal();
  }

  // 2. Reklam İzleyerek Ödülü Al / Katla (Yeşil Butona basınca)
  claimDailyRewardWithAd() {
    sounds.init();
    const info = this.getDailyStreakInfo();
    const ownsStriker = (this.droneLevels && (this.droneLevels.striker || 0) > 0) || (localStorage.getItem('neon_drone_striker_bought') === 'true');
    let baseGain = 0;
    let adGain = 0;

    if (info.streak === 2) {
      if (ownsStriker) {
        baseGain = 400;
        adGain = !info.isClaimed ? 800 : 400;
      } else {
        baseGain = 0;
        adGain = 400;
      }
    } else {
      const rewards = [100, 400, 280, 420, 600, 850, 1250];
      baseGain = rewards[info.streak - 1] || 100;
      adGain = !info.isClaimed ? (baseGain * 2) : baseGain;
    }

    if (info.isClaimed && !info.canDouble) {
      this.showToast(t('toast_daily_already'), '#ffbe0b');
      return;
    }

    if (btnClaimDaily) {
      btnClaimDaily.disabled = true;
      btnClaimDaily.textContent = t('daily_ad_loading');
    }

    if (window.showRewardedAd) {
      window.showRewardedAd(
        (reward) => {
          // Reklam başarıyla izlendi
          this.executeAdDailyReward(adGain, info);
        },
        (err) => {
          console.warn('Günlük ikmal reklamı tamamlanmadı:', err);
          if (btnClaimDaily) {
            btnClaimDaily.disabled = false;
          }
          this.openDailyRewardModal();
          noteAdMiss(this, err);
          vibrate.medium();
        }
      );
    } else {
      // Reklam desteği olmayan ortamda doğrudan ödülü ver
      this.executeAdDailyReward(adGain, info);
    }
  }

  executeAdDailyReward(gain, info) {
    const today = this.getLocalTodayStr();
    const ownsStriker = (this.droneLevels && (this.droneLevels.striker || 0) > 0) || (localStorage.getItem('neon_drone_striker_bought') === 'true');

    if (info.streak === 2 && !ownsStriker) {
      this.droneLevels.striker = 1;
      localStorage.setItem('neon_drone_striker_bought', 'true');
      localStorage.setItem('neon_drone_levels', JSON.stringify(this.droneLevels));
      if (!this.equippedDroneId) {
        this.equippedDroneId = 'striker';
        localStorage.setItem('neon_equipped_drone', 'striker');
      }
    }

    this.totalCrystals += gain;
    localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    localStorage.setItem('neon_daily_reward_date', today);
    localStorage.setItem('neon_daily_streak', info.streak.toString());
    localStorage.setItem('neon_daily_doubled_date', today);

    sounds.playLevelUp();
    vibrate.success();
    this.particles.spawnExplosion(this.width / 2, this.height * 0.45, '#ffd700', 35, 5);
    this.updateCrystalsDisplay();
    this.checkDailyReward();
    if (info.streak === 2 && !ownsStriker) {
      this.showToast('Vurucu Drone + 400 CR Kazanıldı!', '#ffd700');
    } else {
      this.showToast(t('toast_reward_cr', { n: gain }), '#ffd700');
    }
    this.openDailyRewardModal();

    setTimeout(() => {
      if (dailyRewardModal) dailyRewardModal.classList.add('hidden');
    }, 1400);
  }

  updateStartScreenFTUE() {
    if (!startScreen) return;
    const totalFlights = (this.pilotStats && typeof this.pilotStats.totalFlights === 'number')
      ? this.pilotStats.totalFlights
      : 0;
    startScreen.classList.toggle('ftue-first-flight', totalFlights < 3);
  }

  getWheelRewardScale() {
    const unlocked = Math.max(1, this.unlockedLevel || 1);
    return 1 + Math.floor(Math.max(0, unlocked - 1) / 8) * 0.5;
  }

  // === KUANTUM REAKTÖRÜ (QUANTUM CORE) MOTORU ===
  initLuckyWheel() {
    const scale = this.getWheelRewardScale();
    const s100 = Math.round(100 * scale);
    const s200 = Math.round(200 * scale);
    const s500 = Math.round(500 * scale);
    const s75 = Math.round(75 * scale);
    const s150 = Math.round(150 * scale);
    this.wheelSectors = [
      { label: `+${s100} CR`, value: s100, type: 'crystals', color: '#00f0ff', glow: '#00f0ff', text: '#ffffff' },
      { label: t('wheel_slice_revive'), value: 1, type: 'revive', color: '#ff0055', glow: '#ff0055', text: '#ffffff' },
      { label: `+${s200} CR`, value: s200, type: 'crystals', color: '#ffbe0b', glow: '#ffbe0b', text: '#ffffff' },
      { label: t('wheel_slice_shield'), value: 1, type: 'shield', color: '#38bdf8', glow: '#38bdf8', text: '#ffffff' },
      { label: `${s500} CR`, value: s500, type: 'crystals', color: '#ffd700', glow: '#ffd700', text: '#ffd700' },
      { label: `+${s75} CR`, value: s75, type: 'crystals', color: '#94a3b8', glow: '#94a3b8', text: '#ffffff' },
      { label: `+${s150} CR`, value: s150, type: 'crystals', color: '#05ffa1', glow: '#05ffa1', text: '#ffffff' },
      { label: t('wheel_slice_overdrive'), value: 1, type: 'overdrive', color: '#c084fc', glow: '#c084fc', text: '#ffffff' }
    ];
    this.wheelRotation = 0;
    this.wheelIsSpinning = false;
    this.wheelFastMode = localStorage.getItem('neon_wheel_fast') === '1';
    const fastBtn = document.getElementById('wheel-fast-toggle');
    if (fastBtn) {
      fastBtn.classList.toggle('active', this.wheelFastMode);
      fastBtn.setAttribute('aria-pressed', this.wheelFastMode ? 'true' : 'false');
      if (!fastBtn._boundFastWheel) {
        fastBtn._boundFastWheel = true;
        fastBtn.addEventListener('click', () => {
          sounds.init();
          sounds.playCardSelect();
          this.wheelFastMode = !this.wheelFastMode;
          localStorage.setItem('neon_wheel_fast', this.wheelFastMode ? '1' : '0');
          fastBtn.classList.toggle('active', this.wheelFastMode);
          fastBtn.setAttribute('aria-pressed', this.wheelFastMode ? 'true' : 'false');
          this.updateWheelUI();
        });
      }
    }
    this.setupLuckyWheelSwipe();
    this.drawLuckyWheel();
    this.updateWheelBadge();
  }

  setupLuckyWheelSwipe() {
    const canvas = document.getElementById('lucky-wheel-canvas');
    if (!canvas || this._wheelSwipeBound) return;
    this._wheelSwipeBound = true;

    let isTouching = false;
    let startY = 0;
    let startX = 0;
    let lastY = 0;
    let lastTime = 0;
    let velocityY = 0;
    let dragDistance = 0;

    const onStart = (e) => {
      if (this.wheelIsSpinning) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      isTouching = true;
      startX = clientX;
      startY = clientY;
      lastY = clientY;
      lastTime = performance.now();
      velocityY = 0;
      dragDistance = 0;
      canvas.classList.add('is-dragging');
    };

    const onMove = (e) => {
      if (!isTouching || this.wheelIsSpinning) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      const dy = clientY - lastY;

      velocityY = (dy / dt) * 16.6;
      lastY = clientY;
      lastTime = now;
      dragDistance += Math.abs(dy);

      // Çarkı el hareketiyle canlı döndür (Aşağı çekildiğinde saat yönünde dönüş)
      const rect = canvas.getBoundingClientRect();
      const centerOffsetX = clientX - (rect.left + rect.width / 2);
      // Parmağın bulunduğu tarafa göre doğal açısal tepki veya genel dikey sürükleme hissi
      const rotDelta = (dy / 70) * (centerOffsetX < 0 ? -1 : 1);
      this.wheelRotation += (Math.abs(rotDelta) > 0.005 ? rotDelta : (dy / 90));
      this.drawLuckyWheel();

      // Hafif direnç hissi için tık sesi
      if (Math.abs(dy) > 18) {
        vibrate.light();
      }

      if (e.cancelable) e.preventDefault();
    };

    const onEnd = (e) => {
      if (!isTouching) return;
      isTouching = false;
      canvas.classList.remove('is-dragging');
      if (this.wheelIsSpinning) return;

      const totalDy = (e.changedTouches ? e.changedTouches[0].clientY : e.clientY) - startY;
      const isStrongSwipe = velocityY > 7 || totalDy > 40 || dragDistance > 60;

      if (isStrongSwipe) {
        // Doğal aşağı kaydırma ile çarkı fırlat!
        vibrate.medium();
        sounds.playCardSelect();
        this.handleWheelSpinClick();
      } else {
        // Yetersiz çekim ise çarkı hafifçe en yakın dilime hizala
        this.drawLuckyWheel();
      }
    };

    canvas.addEventListener('touchstart', onStart, { passive: false });
    canvas.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd, { passive: true });
    window.addEventListener('touchcancel', onEnd, { passive: true });

    // Masaüstü fare sürükleme desteği
    canvas.addEventListener('mousedown', onStart);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
  }

  getWheelState() {
    const today = this.getWheelTodayStr();
    let state = { date: today, spinsUsed: 0 };
    try {
      const raw = localStorage.getItem('neon_wheel_state');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.date === today) {
          const used = parsed.spinsUsed !== undefined 
            ? parsed.spinsUsed 
            : ((parsed.freeSpinsUsed || 0) + (parsed.adSpinsUsed || 0));
          state = { date: today, spinsUsed: Math.min(3, used) };
        }
      }
    } catch(e) {}
    return state;
  }

  saveWheelState(state) {
    try {
      localStorage.setItem('neon_wheel_state', JSON.stringify(state));
    } catch(e) {}
    this.updateWheelBadge();
  }

  updateWheelBadge() {
    const state = this.getWheelState();
    const dot = document.getElementById('wheel-badge-dot');
    if (dot) {
      if (state.spinsUsed < 1) {
        dot.classList.remove('hidden');
      } else {
        dot.classList.add('hidden');
      }
    }
  }

  openLuckyWheel() {
    this.initLuckyWheel();
    try { history.pushState({ modal: 'lucky_wheel' }, ''); } catch(e) {}
    const wheelModal = document.getElementById('lucky-wheel-modal');
    if (wheelModal) {
      const card = wheelModal.querySelector('.wheel-card');
      const targetBtn = document.getElementById('btn-lucky-wheel');
      if (card) {
        card.classList.remove('wheel-shrink-to-icon', 'wheel-pop-in', 'wheel-pop-out');
      }
      wheelModal.classList.remove('hidden');
      if (card && targetBtn) {
        const cardRect = card.getBoundingClientRect();
        const btnRect = targetBtn.getBoundingClientRect();
        const dx = (btnRect.left + btnRect.width / 2) - (cardRect.left + cardRect.width / 2);
        const dy = (btnRect.top + btnRect.height / 2) - (cardRect.top + cardRect.height / 2);
        card.style.setProperty('--wheel-ox', `${dx}px`);
        card.style.setProperty('--wheel-oy', `${dy}px`);
        card.style.transform = `translate(${dx}px, ${dy}px) scale(0.12)`;
        card.style.opacity = '0';
        requestAnimationFrame(() => {
          card.style.transform = '';
          card.style.opacity = '';
          card.classList.add('wheel-pop-in');
        });
      }
    }
    if (this.updateDockActiveTab) this.updateDockActiveTab(-1);
    this.updateWheelUI();
    this.drawLuckyWheel();
  }

  closeLuckyWheelWithAnimation() {
    const wheelModal = document.getElementById('lucky-wheel-modal');
    if (!wheelModal || wheelModal.classList.contains('hidden')) return;

    const card = wheelModal.querySelector('.wheel-card');
    const targetBtn = document.getElementById('btn-lucky-wheel');

    if (card && targetBtn) {
      const cardRect = card.getBoundingClientRect();
      const btnRect = targetBtn.getBoundingClientRect();

      const cardCenterX = cardRect.left + cardRect.width / 2;
      const cardCenterY = cardRect.top + cardRect.height / 2;

      const btnCenterX = btnRect.left + btnRect.width / 2;
      const btnCenterY = btnRect.top + btnRect.height / 2;

      const deltaX = btnCenterX - cardCenterX;
      const deltaY = btnCenterY - cardCenterY;

      card.classList.remove('wheel-pop-in');
      card.style.setProperty('--wheel-ox', `${deltaX}px`);
      card.style.setProperty('--wheel-oy', `${deltaY}px`);
      card.classList.add('wheel-pop-out');

      setTimeout(() => {
        wheelModal.classList.add('hidden');
        card.classList.remove('wheel-pop-out', 'wheel-shrink-to-icon');
        card.style.transform = '';
        card.style.opacity = '';
        this.goToMenuTab(2);
      }, 200);
    } else {
      wheelModal.classList.add('hidden');
      this.goToMenuTab(2);
    }
  }

  updateWheelUI() {
    const state = this.getWheelState();
    const btn = document.getElementById('btn-spin-wheel');
    const textEl = document.getElementById('wheel-spin-btn-text') || document.getElementById('btn-spin-wheel-text');
    const sub = document.getElementById('wheel-status-subtitle');

    if (state.spinsUsed === 0) {
      if (sub) sub.textContent = t('quantum_core_sub') || t('wheel_sub_free');
      if (textEl) textEl.textContent = t('quantum_free_spin') || t('wheel_btn_free');
      if (btn) {
        btn.disabled = this.wheelIsSpinning;
        btn.style.opacity = '1';
      }
    } else if (state.spinsUsed < 3) {
      const remaining = 3 - state.spinsUsed;
      if (sub) sub.textContent = t('wheel_sub_ad', { n: remaining });
      if (textEl) textEl.innerHTML = t('quantum_ad_spin', { n: remaining }) || t('wheel_btn_ad', { n: remaining });
      if (btn) {
        btn.disabled = this.wheelIsSpinning;
        btn.style.opacity = '1';
      }
    } else {
      if (sub) sub.textContent = t('wheel_sub_done');
      if (textEl) textEl.textContent = t('quantum_done_spin') || t('wheel_btn_done');
      if (btn) {
        btn.disabled = true;
        btn.style.opacity = '0.55';
      }
    }

    const fastText = document.getElementById('wheel-fast-toggle-text');
    if (fastText) {
      const stateStr = this.wheelFastMode ? (t('settings_on') || 'AÇIK') : (t('settings_off') || 'KAPALI');
      fastText.textContent = t('wheel_fast_toggle', { s: stateStr }) || `HIZLI ÇEVİR: ${stateStr}`;
    }

    const oddsBar = document.querySelector('.wheel-odds-bar');
    if (oddsBar) {
      // odds labels use translations directly
      const labelLife = t('odds_revive') || 'CAN:';
      const labelCrystals = t('odds_crystal') || 'KRİSTAL:';
      const labelShield = t('odds_shield') || 'KALKAN:';
      const labelCharge = t('odds_charge') || 'ŞARJ:';
      oddsBar.innerHTML = `
        <span><span style="color:#ffd700;">★ 500 CR:</span> 7%</span>
        <span><span style="color:#ff0055;"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 12 12" style="vertical-align:middle; margin-right:2px;"><path d="M2 1h3v2H2zM7 1h3v2H7zM1 3h10v3H1zM2 6h8v2H2zM3 8h6v2H3zM4 10h4v1H4zM5 11h2v1H5z" fill="#ff0055"/></svg>${labelLife}</span> 10%</span>
        <span><span style="color:#00f0ff;">◆ ${labelCrystals}</span> 61%</span>
        <span><span style="color:#38bdf8;"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 12 12" style="vertical-align:middle; margin-right:2px;"><path d="M2 1h8v2H2zM1 3h10v4H1zM2 7h8v2H2zM3 9h6v1H3zM4 10h4v1H4zM5 11h2v1H5z" fill="#00f0ff"/><path d="M3 3h6v4H3z" fill="#0077ff"/></svg>${labelShield}</span> 14%</span>
        <span><span style="color:#c084fc;"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10" style="vertical-align:middle; margin-right:2px;"><path d="M5 0L1 6h4l-1 4 5-6H5l1-4z" fill="#c084fc"/></svg>${labelCharge}</span> 8%</span>
      `;
    }

    // Otonom Dron Madencisi (4 Saatlik Döngü) UI Senkronizasyonu
    const droneTimerEl = document.getElementById('quantum-drone-timer');
    const droneClaimBtn = document.getElementById('btn-quantum-drone-claim');
    const droneClaimText = document.getElementById('quantum-drone-claim-text');

    let cycleStart = parseInt(localStorage.getItem('neon_reactor_cycle_start') || '0', 10);
    if (!cycleStart) {
      cycleStart = Date.now();
      localStorage.setItem('neon_reactor_cycle_start', cycleStart.toString());
    }
    const elapsedMs = Math.max(0, Date.now() - cycleStart);
    const fourHoursMs = 4 * 60 * 60 * 1000;
    const progress = Math.min(1, elapsedMs / fourHoursMs);
    const harvestCrystals = Math.min(150, Math.floor(progress * 150));
    const remainingMs = Math.max(0, fourHoursMs - elapsedMs);

    if (droneTimerEl) {
      if (remainingMs <= 0) {
        droneTimerEl.textContent = t('drone_miner_full', { n: 150, max: 150 }) || `TAM DOLUM: 150 / 150 CR`;
        droneTimerEl.style.color = '#ffd700';
      } else {
        const totalSec = Math.floor(remainingMs / 1000);
        const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
        const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
        const ss = String(totalSec % 60).padStart(2, '0');
        const timeStr = `${hh}:${mm}:${ss}`;
        droneTimerEl.textContent = t('drone_miner_charging', { time: timeStr, n: harvestCrystals, max: 150 }) || `Dolum: ${timeStr} • ${harvestCrystals} / 150 CR`;
        droneTimerEl.style.color = '#f8fafc';
      }
    }

    if (droneClaimBtn && droneClaimText) {
      droneClaimText.textContent = `${t('offline_btn_claim') || 'TOPLA'} (+${harvestCrystals})`;
      droneClaimBtn.disabled = harvestCrystals <= 0;
      droneClaimBtn.style.opacity = harvestCrystals > 0 ? '1' : '0.5';
      if (!droneClaimBtn._boundClaim) {
        droneClaimBtn._boundClaim = true;
        droneClaimBtn.addEventListener('click', () => {
          this.claimReactorDroneMining();
        });
      }
    }
  }

  claimReactorDroneMining() {
    let cycleStart = parseInt(localStorage.getItem('neon_reactor_cycle_start') || '0', 10);
    if (!cycleStart) return;
    const elapsedMs = Math.max(0, Date.now() - cycleStart);
    const fourHoursMs = 4 * 60 * 60 * 1000;
    const progress = Math.min(1, elapsedMs / fourHoursMs);
    const harvestCrystals = Math.min(150, Math.floor(progress * 150));

    if (harvestCrystals <= 0) return;

    this.totalCrystals += harvestCrystals;
    if (this.pilotStats) {
      this.pilotStats.lifetimeCrystals = (this.pilotStats.lifetimeCrystals || 0) + harvestCrystals;
      this.savePilotStats();
    }
    localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    localStorage.setItem('neon_reactor_cycle_start', Date.now().toString());
    this.updateCrystalsDisplay();
    sounds.playLevelUp();
    vibrate.medium();
    this.showToast(t('toast_offline_claimed', { n: harvestCrystals }) || `+${harvestCrystals} Kristal toplandı!`, '#00f0ff');
    this.updateWheelUI();
  }

  checkOfflineEarnings() {
    const modal = document.getElementById('offline-earnings-modal');
    if (!modal) return;
    if (!modal.classList.contains('hidden')) return;

    const flights = (this.pilotStats && this.pilotStats.totalFlights) || parseInt(localStorage.getItem('neon_games_played') || '0', 10);
    const maxStage = this.unlockedLevel || 1;
    if (flights < 1 && maxStage < 2) return;

    const lastActiveStr = localStorage.getItem('neon_last_active_time');
    const now = Date.now();

    if (!lastActiveStr) {
      localStorage.setItem('neon_last_active_time', now.toString());
      return;
    }

    const lastActive = parseInt(lastActiveStr, 10);
    const elapsedMs = Math.max(0, now - lastActive);

    // En az 5 dakika yokluk durumunda karşılama modalı tetiklensin
    if (elapsedMs < 5 * 60 * 1000) {
      localStorage.setItem('neon_last_active_time', now.toString());
      return;
    }

    const fourHoursMs = 4 * 60 * 60 * 1000;
    const progress = Math.min(1, elapsedMs / fourHoursMs);
    const crystals = Math.max(10, Math.min(150, Math.round(progress * 150)));

    const durationEl = document.getElementById('offline-duration-text');
    const countEl = document.getElementById('offline-crystal-count');
    const msgEl = document.getElementById('offline-bounty-msg');
    const doubleAmountEl = document.getElementById('offline-double-amount');
    const btnClaim = document.getElementById('btn-offline-claim');
    const btnDouble = document.getElementById('btn-offline-double');

    const totalMinutes = Math.floor(elapsedMs / (60 * 1000));
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const curLang = (getCurrentLanguage && getCurrentLanguage()) || localStorage.getItem('neon_language') || 'en-GB';
    const isTr = curLang.startsWith('tr');
    const hUnit = isTr ? 'sa' : 'h';
    const mUnit = isTr ? 'dk' : 'm';
    const durationText = hours > 0 ? `${hours}${hUnit} ${mins}${mUnit}` : `${mins}${mUnit}`;

    if (durationEl) durationEl.textContent = t('offline_absence_duration', { time: durationText }) || `YOKLUK: ${durationText}`;
    if (countEl) countEl.textContent = `+${crystals} CR`;
    if (msgEl) msgEl.textContent = t('offline_earnings_msg', { n: crystals }) || `Komutan, sen yokken dronların ${crystals} kristal topladı!`;
    if (doubleAmountEl) doubleAmountEl.textContent = `(+${crystals * 2} CR)`;
    if (btnClaim) btnClaim.textContent = `${t('offline_btn_claim') || 'TOPLA'} (+${crystals} CR)`;

    let isClaimed = false;
    const claimReward = (mult = 1) => {
      if (isClaimed) return;
      isClaimed = true;
      const awarded = crystals * mult;
      this.totalCrystals += awarded;
      if (this.pilotStats) {
        this.pilotStats.lifetimeCrystals = (this.pilotStats.lifetimeCrystals || 0) + awarded;
        this.savePilotStats();
      }
      localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
      localStorage.setItem('neon_reactor_cycle_start', Date.now().toString());
      localStorage.setItem('neon_last_active_time', Date.now().toString());
      this.updateCrystalsDisplay();
      modal.classList.add('hidden');
      sounds.playLevelUp();
      vibrate.medium();
      const toastKey = mult > 1 ? 'toast_offline_doubled' : 'toast_offline_claimed';
      this.showToast(t(toastKey, { n: awarded }) || `+${awarded} Kristal aktarıldı!`, '#00f0ff');
    };

    if (btnClaim) {
      btnClaim.onclick = () => {
        sounds.init();
        claimReward(1);
      };
    }

    if (btnDouble) {
      btnDouble.onclick = () => {
        sounds.init();
        if (window.showRewardedAd) {
          window.showRewardedAd(
            () => claimReward(2),
            () => claimReward(1)
          );
        } else {
          claimReward(2);
        }
      };
    }

    modal.classList.remove('hidden');
  }

  checkRatingPrompt(completedLevel) {
    if (localStorage.getItem('neon_rating_prompted') === '1') return;
    if (completedLevel < 2) return;

    const dismissedLvl = parseInt(localStorage.getItem('neon_rating_dismissed_level') || '0', 10);
    if (dismissedLvl && completedLevel < dismissedLvl + 3) return;

    const modal = document.getElementById('rating-prompt-modal');
    if (!modal) return;

    setTimeout(() => {
      // Guard: do not interrupt combat if player launched into a flight
      if (this.state === 'PLAYING') return;

      let selectedRating = 5;
      const starBtns = modal.querySelectorAll('.pixel-star-btn');
      const btnSubmit = document.getElementById('btn-rating-submit');
      const btnLater = document.getElementById('btn-rating-later');

      const updateSubmitButtonText = () => {
        if (!btnSubmit) return;
        if (selectedRating === 5) {
          btnSubmit.textContent = t('rating_btn_submit') || '5 YILDIZ VER (PLAY STORE)';
        } else {
          btnSubmit.textContent = t('rating_btn_submit_feedback') || 'GERİ BİLDİRİMİ GÖNDER';
        }
      };

      starBtns.forEach(btn => {
        btn.onclick = () => {
          selectedRating = parseInt(btn.getAttribute('data-star') || '5', 10);
          starBtns.forEach(b => {
            const starNum = parseInt(b.getAttribute('data-star') || '0', 10);
            b.classList.toggle('active', starNum <= selectedRating);
            b.classList.toggle('inactive', starNum > selectedRating);
          });
          updateSubmitButtonText();
          vibrate.light();
          sounds.playCardSelect();
        };
      });

      updateSubmitButtonText();

      if (btnSubmit) {
        btnSubmit.onclick = () => {
          sounds.init();
          localStorage.setItem('neon_rating_prompted', '1');
          modal.classList.add('hidden');

          if (selectedRating === 5) {
            try {
              if (window.Capacitor?.Plugins?.InAppReview) {
                window.Capacitor.Plugins.InAppReview.requestReview();
              } else {
                window.open('https://play.google.com/store/apps/details?id=com.kaunos.neonspace', '_system');
              }
            } catch (e) {
              window.open('https://play.google.com/store/apps/details?id=com.kaunos.neonspace', '_system');
            }

            this.totalCrystals += 100;
            if (this.pilotStats) {
              this.pilotStats.lifetimeCrystals = (this.pilotStats.lifetimeCrystals || 0) + 100;
              this.savePilotStats();
            }
            localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
            this.updateCrystalsDisplay();
            sounds.playLevelUp();
            vibrate.medium();
            this.showToast(t('toast_rating_thanks') || 'Geri bildiriminiz için teşekkürler! +100 Kristal aktarıldı.', '#ffd700');
          } else {
            vibrate.light();
            this.showToast(t('toast_rating_feedback_sent') || 'Geri bildiriminiz iletildi, teşekkürler!', '#38bdf8');
          }
        };
      }

      if (btnLater) {
        btnLater.onclick = () => {
          localStorage.setItem('neon_rating_dismissed_level', completedLevel.toString());
          modal.classList.add('hidden');
        };
      }

      modal.classList.remove('hidden');
    }, 1400);
  }

  getOrCreatePilotCode() {
    let code = localStorage.getItem('neon_pilot_code');
    if (!code) {
      const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
      let rand = '';
      for (let i = 0; i < 4; i++) {
        rand += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      code = `#NEON-${rand}`;
      localStorage.setItem('neon_pilot_code', code);
    }
    return code;
  }

  setupPilotReferralSystem() {
    const pilotCode = this.getOrCreatePilotCode();
    const lbTag = document.getElementById('lb-pilot-code-tag');
    const profileTag = document.getElementById('profile-pilot-code-tag');
    if (lbTag) lbTag.textContent = pilotCode;
    if (profileTag) profileTag.textContent = pilotCode;

    const shareHandler = async () => {
      if (this._isSharingPilotCode) return;
      this._isSharingPilotCode = true;
      sounds.init();
      const code = this.getOrCreatePilotCode();
      const rawText = t('referral_share_text', { code }) ||
        `Neon Space: Galaxy Survivor'da rekorumu geçebilir misin? Pilot Kodum: ${code} https://play.google.com/store/apps/details?id=com.kaunos.neonspace`;

      let shared = false;
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Neon Space: Galaxy Survivor',
            text: rawText,
            url: 'https://play.google.com/store/apps/details?id=com.kaunos.neonspace'
          });
          shared = true;
        } catch (e) {}
      }
      if (!shared && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(rawText);
          shared = true;
        } catch (e) {}
      }

      const todayStr = new Date().toISOString().slice(0, 10);
      const lastRewardDate = localStorage.getItem('neon_referral_reward_date');

      if (lastRewardDate !== todayStr) {
        localStorage.setItem('neon_referral_reward_date', todayStr);
        this.totalCrystals += 150;
        if (this.pilotStats) {
          this.pilotStats.lifetimeCrystals = (this.pilotStats.lifetimeCrystals || 0) + 150;
          this.savePilotStats();
        }
        localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
        this.updateCrystalsDisplay();
        sounds.playLevelUp();
        vibrate.medium();
        this.showToast(t('referral_toast_awarded') || 'Pilot meydan okuma protokolü paylaşıldı! +150 Kristal aktarıldı.', '#05ffa1');
      } else {
        vibrate.light();
        this.showToast(t('referral_toast_already_claimed') || 'Meydan okuma paylaşıldı! (Günün bonusu daha önce alındı)', '#38bdf8');
      }
      this._isSharingPilotCode = false;
    };

    const btnShareChallenge = document.getElementById('btn-share-pilot-challenge');
    if (btnShareChallenge && !btnShareChallenge._boundShare) {
      btnShareChallenge._boundShare = true;
      btnShareChallenge.addEventListener('click', shareHandler);
    }

    const btnProfileShare = document.getElementById('btn-profile-share-code');
    if (btnProfileShare && !btnProfileShare._boundShare) {
      btnProfileShare._boundShare = true;
      btnProfileShare.addEventListener('click', shareHandler);
    }
  }

  drawLuckyWheel() {
    const wCanvas = document.getElementById('lucky-wheel-canvas');
    if (!wCanvas) return;
    const wCtx = wCanvas.getContext('2d');
    const cssSize = 260;
    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    if (wCanvas.width !== Math.round(cssSize * dpr) || wCanvas.height !== Math.round(cssSize * dpr)) {
      wCanvas.width = Math.round(cssSize * dpr);
      wCanvas.height = Math.round(cssSize * dpr);
      wCanvas.style.width = `${cssSize}px`;
      wCanvas.style.height = `${cssSize}px`;
    }
    wCtx.save();
    wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = cssSize / 2;
    const cy = cssSize / 2;
    const radius = cx - 10;
    const sectors = this.wheelSectors;
    if (!sectors) {
      wCtx.restore();
      return;
    }
    const numSectors = sectors.length;
    const sliceAngle = (Math.PI * 2) / numSectors;

    wCtx.clearRect(0, 0, cssSize, cssSize);

    // 1. Dış Titanyum Şasi & Neon Enerji Halkası
    wCtx.save();
    const rimGrad = wCtx.createRadialGradient(cx, cy, radius - 4, cx, cy, radius + 6);
    rimGrad.addColorStop(0, '#0a1426');
    rimGrad.addColorStop(0.6, '#060b18');
    rimGrad.addColorStop(1, '#02040a');
    wCtx.beginPath();
    wCtx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
    wCtx.fillStyle = rimGrad;
    wCtx.fill();

    wCtx.lineWidth = 2.5;
    wCtx.strokeStyle = 'rgba(0, 240, 255, 0.85)';
    wCtx.shadowColor = '#00f0ff';
    wCtx.shadowBlur = 10;
    wCtx.stroke();
    wCtx.restore();

    // 2. Kuantum Reaktör Hazneleri (Slices)
    for (let i = 0; i < numSectors; i++) {
      const s = sectors[i];
      const startAngle = this.wheelRotation + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;
      const midAngle = startAngle + sliceAngle / 2;

      // Derin Siber Plazma Odası Zemini
      wCtx.save();
      wCtx.beginPath();
      wCtx.moveTo(cx, cy);
      wCtx.arc(cx, cy, radius, startAngle, endAngle);
      wCtx.closePath();

      const sliceGrad = wCtx.createRadialGradient(cx, cy, 26, cx, cy, radius);
      if (i % 2 === 0) {
        sliceGrad.addColorStop(0, '#0b162c');
        sliceGrad.addColorStop(0.7, '#070f1f');
        sliceGrad.addColorStop(1, '#030711');
      } else {
        sliceGrad.addColorStop(0, '#10203e');
        sliceGrad.addColorStop(0.7, '#0a1427');
        sliceGrad.addColorStop(1, '#040814');
      }
      wCtx.fillStyle = sliceGrad;
      wCtx.fill();

      // Enerji İletim Hatları (Ayrım Çizgisi)
      wCtx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
      wCtx.lineWidth = 1.5;
      wCtx.stroke();
      wCtx.restore();

      // Dış Çeper Plazma Arkı (Ödül Renginde Parlayan Yay)
      wCtx.save();
      wCtx.beginPath();
      wCtx.arc(cx, cy, radius - 3, startAngle + 0.03, endAngle - 0.03);
      wCtx.strokeStyle = s.glow || s.color;
      wCtx.lineWidth = 3;
      wCtx.shadowColor = s.glow || s.color;
      wCtx.shadowBlur = 8;
      wCtx.stroke();
      wCtx.restore();

      // Hazne Metni & Göstergesi
      wCtx.save();
      wCtx.translate(cx, cy);
      wCtx.rotate(midAngle);
      wCtx.textAlign = 'right';
      wCtx.textBaseline = 'middle';

      const isGold = s.type === 'crystals' && s.value >= 500;
      const isRevive = s.type === 'revive';
      const isOverdrive = s.type === 'overdrive';
      const isShield = s.type === 'shield';

      if (isGold) {
        wCtx.fillStyle = '#ffd700';
        wCtx.font = '800 13px "Rajdhani", sans-serif';
        wCtx.shadowColor = '#ffd700';
        wCtx.shadowBlur = 6;
      } else if (isRevive) {
        wCtx.fillStyle = '#ff0055';
        wCtx.font = '800 12px "Rajdhani", sans-serif';
        wCtx.shadowColor = '#ff0055';
        wCtx.shadowBlur = 6;
      } else if (isOverdrive) {
        wCtx.fillStyle = '#c084fc';
        wCtx.font = '800 12px "Rajdhani", sans-serif';
        wCtx.shadowColor = '#c084fc';
        wCtx.shadowBlur = 6;
      } else if (isShield) {
        wCtx.fillStyle = '#38bdf8';
        wCtx.font = '800 12px "Rajdhani", sans-serif';
        wCtx.shadowColor = '#38bdf8';
        wCtx.shadowBlur = 6;
      } else {
        wCtx.fillStyle = '#ffffff';
        wCtx.font = '700 12px "Rajdhani", sans-serif';
        wCtx.shadowColor = 'rgba(0, 240, 255, 0.5)';
        wCtx.shadowBlur = 4;
      }

      wCtx.fillText(s.label, radius - 16, 0);

      // Hazne Plazma Pipi & İkon Göstergesi
      wCtx.beginPath();
      wCtx.arc(radius - 7, 0, 3, 0, Math.PI * 2);
      wCtx.fillStyle = s.glow || s.color;
      wCtx.shadowColor = s.glow || s.color;
      wCtx.shadowBlur = 8;
      wCtx.fill();

      // İç Işık Parıltısı
      wCtx.beginPath();
      wCtx.arc(radius - 7, 0, 1.2, 0, Math.PI * 2);
      wCtx.fillStyle = '#ffffff';
      wCtx.fill();
      wCtx.restore();
    }

    // 3. Çevreleyen Mekanik Çentikler & Kalibrasyon Göstergeleri
    wCtx.save();
    for (let j = 0; j < 32; j++) {
      const angle = (Math.PI * 2 / 32) * j;
      const isMajor = j % 4 === 0;
      const x1 = cx + Math.cos(angle) * (radius - (isMajor ? 4 : 2));
      const y1 = cy + Math.sin(angle) * (radius - (isMajor ? 4 : 2));
      const x2 = cx + Math.cos(angle) * (radius + 4);
      const y2 = cy + Math.sin(angle) * (radius + 4);
      wCtx.beginPath();
      wCtx.moveTo(x1, y1);
      wCtx.lineTo(x2, y2);
      wCtx.strokeStyle = isMajor ? '#00f0ff' : 'rgba(0, 240, 255, 0.4)';
      wCtx.lineWidth = isMajor ? 2 : 1;
      if (isMajor) {
        wCtx.shadowColor = '#00f0ff';
        wCtx.shadowBlur = 4;
      } else {
        wCtx.shadowBlur = 0;
      }
      wCtx.stroke();
    }
    wCtx.restore();

    // 4. Merkezi Dönen Kuantum Tekillik Çekirdeği (Singularity Core)
    wCtx.save();
    wCtx.beginPath();
    wCtx.arc(cx, cy, 28, 0, Math.PI * 2);
    wCtx.fillStyle = '#030612';
    wCtx.fill();
    wCtx.strokeStyle = 'rgba(0, 240, 255, 0.6)';
    wCtx.lineWidth = 2;
    wCtx.shadowColor = '#00f0ff';
    wCtx.shadowBlur = 8;
    wCtx.stroke();

    // Ters Yönde Dönen Kuantum Halka
    const rotCounter = -this.wheelRotation * 1.5;
    wCtx.save();
    wCtx.translate(cx, cy);
    wCtx.rotate(rotCounter);
    for (let k = 0; k < 4; k++) {
      wCtx.beginPath();
      wCtx.arc(0, 0, 21, k * Math.PI / 2 + 0.15, (k + 1) * Math.PI / 2 - 0.15);
      wCtx.strokeStyle = (k % 2 === 0) ? '#c084fc' : '#00f0ff';
      wCtx.lineWidth = 2;
      wCtx.shadowColor = (k % 2 === 0) ? '#c084fc' : '#00f0ff';
      wCtx.shadowBlur = 6;
      wCtx.stroke();
    }
    wCtx.restore();

    // İç Manyetik Boşluk
    wCtx.beginPath();
    wCtx.arc(cx, cy, 14, 0, Math.PI * 2);
    wCtx.fillStyle = '#020308';
    wCtx.fill();
    wCtx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    wCtx.lineWidth = 1;
    wCtx.stroke();

    // Korona Plazma Küresi
    const coreGrad = wCtx.createRadialGradient(cx, cy, 0, cx, cy, 10);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.35, '#00f0ff');
    coreGrad.addColorStop(0.7, '#d946ef');
    coreGrad.addColorStop(1, '#ff0055');
    wCtx.beginPath();
    wCtx.arc(cx, cy, 10, 0, Math.PI * 2);
    wCtx.fillStyle = coreGrad;
    wCtx.shadowColor = '#00f0ff';
    wCtx.shadowBlur = 14;
    wCtx.fill();

    wCtx.restore();
    wCtx.restore();
  }

  handleWheelSpinClick() {
    if (this.wheelIsSpinning) return;
    const state = this.getWheelState();
    if (state.spinsUsed >= 3) {
      this.showToast(t('toast_wheel_empty'), '#ffbe0b');
      return;
    }

    if (!localStorage.getItem('neon_reactor_cycle_start')) {
      localStorage.setItem('neon_reactor_cycle_start', Date.now().toString());
    }

    if (state.spinsUsed === 0) {
      state.spinsUsed = 1;
      this.saveWheelState(state);
      this.spinWheel();
    } else {
      if (window.showRewardedAd) {
        window.showRewardedAd(
          () => {
            state.spinsUsed += 1;
            this.saveWheelState(state);
            this.spinWheel();
          },
          (err) => {
            console.warn('Çark reklamı tamamlanmadı:', err);
            noteAdMiss(this, err);
            vibrate.medium();
          }
        );
      } else {
        state.spinsUsed += 1;
        this.saveWheelState(state);
        this.spinWheel();
      }
    }
  }

  spinWheel() {
    if (this.wheelIsSpinning) return;
    this.wheelIsSpinning = true;
    this.updateWheelUI();

    // Adil ve şeffaf ödül dağılım ağırlıkları
    // 0: +100 CR (20%)
    // 1: Canlanma (10%)
    // 2: +200 CR (12%)
    // 3: Kalkan (14%)
    // 4: 500 CR Jackpot (7%)
    // 5: +75 CR (15%)
    // 6: +150 CR (14%)
    // 7: Süper Şarj (8%)
    const weights = [20, 10, 12, 14, 7, 15, 14, 8];
    const totalW = weights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * totalW;
    let winningIndex = 0;
    for (let i = 0; i < weights.length; i++) {
      if (rand < weights[i]) {
        winningIndex = i;
        break;
      }
      rand -= weights[i];
    }

    const numSectors = this.wheelSectors.length;
    const sliceAngle = (Math.PI * 2) / numSectors;
    const fullSpins = 6 + Math.floor(Math.random() * 3);

    // İğne tepede (-PI/2). Hafif doğal jitter ile dilimin içine otursun
    const jitter = (Math.random() * 0.4 - 0.2) * sliceAngle;
    const targetAngleOffset = -Math.PI / 2 - (winningIndex + 0.5) * sliceAngle + jitter;
    const currentNorm = this.wheelRotation % (Math.PI * 2);
    let delta = targetAngleOffset - currentNorm;
    while (delta < 0) delta += Math.PI * 2;
    const totalRotation = fullSpins * Math.PI * 2 + delta;
    const startRot = this.wheelRotation;
    const startTime = performance.now();
    const duration = this.wheelFastMode ? 380 : 4300;

    let lastTickSector = -1;

    const animateSpin = (now) => {
      const elapsed = now - startTime;
      const tProgress = Math.min(1, elapsed / duration);
      const ease = 1 - Math.pow(1 - tProgress, 3);
      this.wheelRotation = startRot + totalRotation * ease;
      this.drawLuckyWheel();

      // Dilim geçiş sesi
      const currentSector = Math.floor((( -Math.PI / 2 - this.wheelRotation ) % (Math.PI * 2) + Math.PI * 2) / sliceAngle) % numSectors;
      if (currentSector !== lastTickSector) {
        lastTickSector = currentSector;
        sounds.playCardSelect();
        vibrate.light();
      }

      if (tProgress < 1) {
        requestAnimationFrame(animateSpin);
      } else {
        this.wheelIsSpinning = false;
        this.updateWheelUI();
        const prize = this.wheelSectors[winningIndex];
        this.claimWheelPrize(prize);
      }
    };

    requestAnimationFrame(animateSpin);
  }

  claimWheelPrize(prize) {
    try {
      const spins = (parseInt(localStorage.getItem('neon_wheel_spins_count') || '0', 10)) + 1;
      localStorage.setItem('neon_wheel_spins_count', spins.toString());
      incrementPlayGamesAchievement('wheel_10', 1);
      if (spins >= 10) unlockPlayGamesAchievement('wheel_10');
    } catch (e) {}
    if (prize.type === 'crystals') {
      this.totalCrystals += prize.value;
      this.saveData();
      this.updateCrystalsDisplay();
      if (prize.value >= 500) {
        sounds.playVictory();
        vibrate.heavy();
        this.showToast(t('toast_jackpot_2x', { n: prize.value }), '#ffd700');
        this.particles.spawnExplosion(this.width / 2, this.height * 0.45, '#ffd700', 40, 5);
      } else {
        sounds.playLevelUp();
        vibrate.success();
        this.showToast(t('toast_reward_cr', { n: prize.value }), prize.color);
        this.particles.spawnExplosion(this.width / 2, this.height * 0.45, prize.color, 25, 4);
      }
    } else if (prize.type === 'revive') {
      const currentRevives = parseInt(localStorage.getItem('neon_bonus_revives') || '0', 10) + 1;
      localStorage.setItem('neon_bonus_revives', currentRevives.toString());
      sounds.playLevelUp();
      vibrate.success();
      this.showToast(t('toast_wheel_revive'), '#ff0055');
    } else if (prize.type === 'shield') {
      this.bonusShield = true;
      localStorage.setItem('neon_bonus_shield', '1');
      sounds.playLevelUp();
      vibrate.success();
      this.showToast(t('toast_wheel_shield'), '#38bdf8');
    } else if (prize.type === 'overdrive') {
      this.bonusOverdrive = true;
      localStorage.setItem('neon_bonus_overdrive', '1');
      sounds.playLevelUp();
      vibrate.success();
      this.showToast(t('toast_wheel_overdrive'), '#c084fc');
    }
  }

  // === GLOBAL LİDER TABLOSU (LEADERBOARD) MOTORU ===
  initLeaderboard() {
    this.lbMode = 'storm';
    this.lbView = 'top50'; // 'top50' | 'around'
    this.totalPilots = 18492;

    this.lbCountries = [
      { code: 'TUR', flag: 'TR', name: 'Türkiye' },
      { code: 'AZE', flag: 'AZ', name: 'Azerbaycan' },
      { code: 'USA', flag: 'US', name: 'USA' },
      { code: 'GER', flag: 'DE', name: 'Germany' },
      { code: 'GBR', flag: 'UK', name: 'UK' },
      { code: 'JPN', flag: 'JP', name: 'Japan' },
      { code: 'KOR', flag: 'KR', name: 'Korea' },
      { code: 'FRA', flag: 'FR', name: 'France' },
      { code: 'BRA', flag: 'BR', name: 'Brazil' },
      { code: 'CAN', flag: 'CA', name: 'Canada' },
      { code: 'ESP', flag: 'ES', name: 'Spain' },
      { code: 'ITA', flag: 'IT', name: 'Italy' },
      { code: 'NLD', flag: 'NL', name: 'Netherlands' },
      { code: 'SWE', flag: 'SE', name: 'Sweden' },
      { code: 'AUS', flag: 'AU', name: 'Australia' }
    ];

    ['storm', 'campaign'].forEach(m => {
      try {
        const cached = localStorage.getItem(`neon_cached_lb_${m}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            this._liveLeaderboardData = this._liveLeaderboardData || {};
            this._liveLeaderboardData[m] = parsed;
          }
        }
      } catch(e) {}
    });

    this.setupLeaderboardEvents();
    this.updateMainMenuProfileBar();
  }

  setupLeaderboardEvents() {
    if (this._lbEventsBound) return;
    this._lbEventsBound = true;

    const lbTabStorm = document.getElementById('lb-tab-storm');
    const lbTabCampaign = document.getElementById('lb-tab-campaign');
    const lbViewTop50 = document.getElementById('lb-view-top50');
    const lbViewAround = document.getElementById('lb-view-around');
    const btnEditProfile = document.getElementById('lb-btn-edit-profile');
    const btnCancelProfile = document.getElementById('lb-btn-cancel-profile');
    const btnSaveProfile = document.getElementById('lb-btn-save-profile');
    const lbMainTabLeague = document.getElementById('lb-main-tab-league');
    const lbMainTabCareer = document.getElementById('lb-main-tab-career');
    const lbLeagueControls = document.getElementById('lb-league-controls');
    const lbLeagueView = document.getElementById('lb-league-view');
    const lbCareerView = document.getElementById('lb-career-view');

    const playerBanner = document.getElementById('leaderboard-player-banner');

    if (lbMainTabLeague) {
      lbMainTabLeague.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.lbMainTab = 'league';
        lbMainTabLeague.classList.add('active');
        if (lbMainTabCareer) lbMainTabCareer.classList.remove('active');
        if (lbLeagueControls) lbLeagueControls.classList.remove('hidden');
        if (lbLeagueView) lbLeagueView.classList.remove('hidden');
        if (lbCareerView) lbCareerView.classList.add('hidden');
        if (playerBanner) playerBanner.classList.remove('hidden');
        this.renderLeaderboard(this.lbMode);
      });
    }

    if (lbMainTabCareer) {
      lbMainTabCareer.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.lbMainTab = 'career';
        lbMainTabCareer.classList.add('active');
        if (lbMainTabLeague) lbMainTabLeague.classList.remove('active');
        if (lbLeagueControls) lbLeagueControls.classList.add('hidden');
        if (lbLeagueView) lbLeagueView.classList.add('hidden');
        if (lbCareerView) lbCareerView.classList.remove('hidden');
        if (playerBanner) playerBanner.classList.add('hidden');
        this.renderCareerRecords();
      });
    }

    if (lbTabStorm) {
      lbTabStorm.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.lbMode = 'storm';
        this.renderLeaderboard('storm');
      });
    }

    if (lbTabCampaign) {
      lbTabCampaign.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.lbMode = 'campaign';
        this.renderLeaderboard('campaign');
      });
    }

    if (lbViewTop50) {
      lbViewTop50.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.lbView = 'top50';
        this.renderLeaderboard(this.lbMode);
      });
    }

    if (lbViewAround) {
      lbViewAround.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.lbView = 'around';
        this.renderLeaderboard(this.lbMode);
      });
    }

    if (btnEditProfile) {
      btnEditProfile.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.openProfileModal();
      });
    }

    if (btnCancelProfile) {
      btnCancelProfile.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.closeProfileModal();
      });
    }

    if (btnSaveProfile) {
      btnSaveProfile.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.savePilotProfile();
      });
    }

    const inputCallsign = document.getElementById('lb-input-callsign');
    if (inputCallsign) {
      inputCallsign.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          sounds.init();
          sounds.playCardSelect();
          this.savePilotProfile();
        }
      });
      inputCallsign.addEventListener('blur', () => {
        const cleanVal = inputCallsign.value.trim().replace(/[^\p{L}\p{N}_.\s-]/gu, '').replace(/\s+/g, ' ').trim();
        const cur = localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA';
        if (cleanVal && cleanVal.length >= 2 && cleanVal !== cur) {
          this.savePilotProfile();
        }
      });
    }

    const btnMenuProfile = document.getElementById('btn-menu-profile');
    if (btnMenuProfile) {
      btnMenuProfile.addEventListener('click', () => {
        sounds.init();
        sounds.playCardSelect();
        this.openLeaderboard();
      });
    }
  }

  openProfileModal() {
    const modal = document.getElementById('lb-profile-modal');
    const input = document.getElementById('lb-input-callsign');
    const selector = document.getElementById('lb-flags-selector');
    const rankTag = document.getElementById('lb-profile-rank-tag');
    if (!modal) return;

    const currentCallsign = localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA';
    const currentCountry = localStorage.getItem('neon_player_country') || 'TUR';
    const currentRank = this.calculatePlayerRank ? this.calculatePlayerRank(this.lbMode || 'storm') : 1;

    if (rankTag) rankTag.textContent = `#${currentRank.toLocaleString()}`;
    if (input) {
      input.value = currentCallsign;
      setTimeout(() => {
        try {
          input.focus();
          input.select();
        } catch(e) {}
      }, 80);
    }

    if (selector) {
      selector.innerHTML = '';
      this.selectedCountryCode = currentCountry;

      this.lbCountries.forEach(c => {
        const opt = document.createElement('div');
        opt.className = `lb-flag-option ${c.code === currentCountry ? 'active' : ''}`;
        opt.innerHTML = `<span style="display:inline-flex; align-items:center; margin-right:4px;">${getPixelFlagSvg(c.code)}</span><span>${c.code}</span>`;
        opt.addEventListener('click', () => {
          sounds.init();
          sounds.playCardSelect();
          selector.querySelectorAll('.lb-flag-option').forEach(el => el.classList.remove('active'));
          opt.classList.add('active');
          this.selectedCountryCode = c.code;
        });
        selector.appendChild(opt);
      });
    }

    modal.classList.remove('hidden');
  }

  closeProfileModal(autoSaveIfChanged = true) {
    const input = document.getElementById('lb-input-callsign');
    if (autoSaveIfChanged && input && typeof input.value === 'string') {
      const currentCallsign = localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA';
      const cleanVal = input.value.trim().replace(/[^\p{L}\p{N}_.\s-]/gu, '').replace(/\s+/g, ' ').trim();
      if (cleanVal && cleanVal.length >= 2 && cleanVal !== currentCallsign) {
        this.savePilotProfile();
        return;
      }
    }
    const modal = document.getElementById('lb-profile-modal');
    if (modal) modal.classList.add('hidden');
  }

  savePilotProfile() {
    const input = document.getElementById('lb-input-callsign');
    let raw = (input && typeof input.value === 'string' ? input.value : '').trim();
    // Türkçe karakterleri (ç, Ç, ğ, Ğ, ı, İ, ö, Ö, ş, Ş, ü, Ü) ve tüm Unicode harf/rakamları tam destekler
    let callsign = raw.replace(/[^\p{L}\p{N}_.\s-]/gu, '').replace(/\s+/g, ' ').trim();
    if (!callsign || callsign.length < 2) {
      callsign = localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA';
    }
    if (callsign.length > 15) callsign = callsign.substring(0, 15);

    const countryCode = this.selectedCountryCode || localStorage.getItem('neon_player_country') || 'TUR';

    localStorage.setItem('neon_player_callsign', callsign);
    localStorage.setItem('neon_player_country', countryCode);
    this.playerCallsign = callsign;
    this.playerCountry = countryCode;

    const pilotCountry = (this.lbCountries && this.lbCountries.find(c => c.code === countryCode)) || { code: countryCode, flag: countryCode };
    let myUid = null;
    try {
      if (typeof getPlayerUid === 'function') myUid = getPlayerUid();
    } catch(e) {}

    // Canlı Firestore listesi ve yerel önbellekler derhal oyuncunun yeni adıyla senkronlanır
    if (this._liveLeaderboardData) {
      ['storm', 'campaign'].forEach(m => {
        const list = this._liveLeaderboardData[m];
        if (Array.isArray(list)) {
          list.forEach((item) => {
            if (item.isPlayer || (myUid && item.uid === myUid)) {
              item.isPlayer = true;
              if (myUid) item.uid = myUid;
              item.name = callsign;
              item.country = pilotCountry;
            }
          });
          try { localStorage.setItem(`neon_cached_lb_${m}`, JSON.stringify(list)); } catch(e) {}
        }
      });
    }

    try {
      if (typeof updatePlayerProfileInFirestore === 'function') {
        updatePlayerProfileInFirestore(callsign, pilotCountry, t('ship_' + (this.currentSkinId || 'cyberpunk') + '_name'));
      }
    } catch (e) {
      console.warn('[Leaderboard] updatePlayerProfileInFirestore err:', e);
    }
    if (this.syncSubmitCurrentScores) this.syncSubmitCurrentScores();

    if (this.updateMainMenuProfileBar) this.updateMainMenuProfileBar();
    const modal = document.getElementById('lb-profile-modal');
    if (modal) modal.classList.add('hidden');
    this.renderLeaderboard(this.lbMode || 'storm', false);
    this.showToast(t('float_profile') || 'PROFİL GÜNCELLENDİ', '#00f0ff');
  }

  updateMainMenuProfileBar() {
    const profileBtn = document.getElementById('btn-menu-profile');
    if (!profileBtn) return;
    const callsign = localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA';
    const countryCode = localStorage.getItem('neon_player_country') || 'TUR';
    const currentRank = this.calculatePlayerRank ? this.calculatePlayerRank(this.lbMode || 'storm') : 1;

    const flagEl = document.getElementById('menu-player-flag');
    const rankEl = document.getElementById('menu-player-rank');
    const nameEl = document.getElementById('menu-player-name');

    if (flagEl) flagEl.innerHTML = getPixelFlagSvg(countryCode);
    if (rankEl) rankEl.textContent = `#${currentRank.toLocaleString()}`;
    if (nameEl) nameEl.textContent = callsign;
  }

  getPilotAtRank(rank, mode) {
    // Deterministic pseudo-random pilot for rank
    const hash = Math.sin(rank * 12.9898 + (mode === 'storm' ? 78.233 : 45.123)) * 43758.5453;
    const rand = Math.abs(hash - Math.floor(hash));

    const pilotNames = [
      // Popüler Tek Kelimelik Oyuncu Adları
      'Viper', 'Phoenix', 'Kaelen', 'Nova', 'Zephyr', 'Aura', 'Shadow', 'Blaze',
      'Ronin', 'Atlas', 'Maverick', 'Elena', 'Lucas', 'Bora', 'Alex', 'Echo',
      'Raptor', 'Titan', 'Axel', 'Krypton', 'Arda', 'Raven', 'Frost', 'Apex',
      'Zenith', 'Orion', 'Pulse', 'Leon', 'Hawkeye', 'Storm', 'Reaper', 'Specter',
      'Enes', 'Cem', 'Sora', 'Kenji', 'Dante', 'Valkyrie', 'Matrix', 'Glitch',
      'Hunter', 'Drift', 'Phantom', 'Cobalt', 'Blaster', 'Cosmo', 'Knight', 'Slayer',
      // Sayılı & Temiz Oyuncu Adları (Alt çizgisiz)
      'Alex99', 'Neo7', 'Viper21', 'Ghost08', 'Nova34', 'Kadir35', 'Cosmo99',
      'Pilot42', 'ZeroTwo', 'Rex88', 'Flash9', 'Sky77', 'Ace10', 'Striker9',
      'Dark84', 'Vortex9', 'Kira07', 'Titan55', 'Shadow89', 'Phoenix23', 'Bora34',
      // Boşluklu İki Kelimelik Gerçekçi Takma Adlar
      'Sky Walker', 'Red Baron', 'Dark Matter', 'Ghost Rider', 'Star Lord',
      'Iron Clad', 'Night Shade', 'Cyber Fox', 'Ace Pilot', 'Drift King',
      'Solar Flare', 'Void Runner', 'Cosmic Ray', 'Silent Strike', 'Silver Fang',
      'Neon Hunter', 'Chrome Heart', 'Wild Card', 'Lone Wolf', 'Golden Hawk',
      // Noktalı Doğal Gamer Tag'leri
      'Alex.T', 'Kadir.TR', 'Mert.06', 'Elena.R', 'Max.99', 'Ace.01', 'Bora.TR',
      // Yalnızca Birkaç Klasik Alt Çizgili Tag (Her birinde zorunlu DEĞİL)
      'Cyber_Fox', 'Kadir_TR', 'Shadow_Ace', 'Nova_X', 'Neo_Matrix', 'Viper_TR'
    ];

    const ships = ['SOLAR', 'CYBER', 'VOID', 'QUANTUM', 'TITAN'];
    const titles = ['ELITE', 'ACE', 'VETERAN', 'COMMANDER', 'WARRIOR', 'PILOT', 'CHAMPION'];
    const countries = this.lbCountries || [{ code: 'TUR', flag: 'TR' }];

    // Stride bazlı deterministik indeksleme - ardışık sıralarda asla mükerrer isim çıkmaz
    const nameIdx = (Math.abs(rank * 23) + Math.floor(rand * 7)) % pilotNames.length;
    const countryIdx = (Math.abs(rank * 11) + Math.floor(((rand * 17) % 1) * 3)) % countries.length;
    const shipIdx = (Math.abs(rank * 7) + Math.floor(((rand * 31) % 1) * 3)) % ships.length;
    const titleIdx = (Math.abs(rank * 5) + Math.floor(((rand * 47) % 1) * 3)) % titles.length;

    const country = countries[countryIdx] || countries[0];
    const ship = ships[shipIdx] || 'CYBER';
    const title = titles[titleIdx] || 'PILOT';
    const baseName = pilotNames[nameIdx] || 'Pilot';
    let name = baseName;
    if (rank > 40) {
      const v = (rand * 77) % 1;
      if (v < 0.40) {
        name = `${baseName}${rank % 99 + 1}`;
      } else if (v < 0.65) {
        name = baseName;
      } else if (v < 0.85) {
        name = `${baseName}.${rank % 9 + 1}`;
      } else {
        name = `${baseName}_${rank % 50 + 1}`;
      }
    }

    let score = 0;
    let level = 1;
    let stars = 3;

    if (mode === 'storm') {
      const norm = (rank - 1) / (this.totalPilots || 18492);
      const base = Math.round(298500 * Math.pow(Math.max(0, 1 - norm), 2.85));
      const jitter = Math.floor(rand * 60) - 30;
      score = Math.max(150, base + jitter);
    } else {
      const norm = (rank - 1) / (this.totalPilots || 18492);
      level = Math.max(1, Math.min(40, Math.round(40 * Math.pow(Math.max(0, 1 - norm), 1.75))));
      const maxStars = level * 3;
      const loss = Math.floor(rand * 3);
      stars = Math.max(level, maxStars - loss);
      score = level * 1000 + stars;
    }

    return { rank, name, country, ship, title, score, level, stars, isPlayer: false };
  }

  calculatePlayerRank(mode) {
    const total = this.totalPilots || 18492;
    const liveList = (this._liveLeaderboardData && this._liveLeaderboardData[mode]) || null;
    let myUid = null;
    try {
      if (typeof getPlayerUid === 'function') myUid = getPlayerUid();
    } catch(e) {}
    const pilotCallsign = localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA';

    if (Array.isArray(liveList) && liveList.length > 0) {
      // 1. Canlı bulut liderlik listesinde doğrudan oyuncu eşleşmesi
      const myIdx = liveList.findIndex(item => item.isPlayer || (myUid && item.uid === myUid) || (pilotCallsign !== 'PILOT_ALPHA' && item.name && item.name.toUpperCase() === pilotCallsign.toUpperCase()));
      if (myIdx !== -1) {
        return myIdx + 1;
      }

      // 2. Canlı puanlara göre dinamik sıralama
      if (mode === 'storm') {
        const score = this.highScores.storm || 0;
        if (score <= 0) return total - 150;
        for (let i = 0; i < liveList.length; i++) {
          if (score >= (liveList[i].score || 0)) {
            return i + 1;
          }
        }
        const lowestLiveScore = liveList[liveList.length - 1].score || 1000;
        const norm = Math.max(0, 1 - Math.min(1, score / Math.max(1, lowestLiveScore)));
        return Math.min(total, liveList.length + 1 + Math.round((total - liveList.length) * Math.pow(norm, 2)));
      } else {
        const clearedLevel = Math.max(1, (this.unlockedLevel || 1) - 1);
        const totalStars = this.getTotalStars ? this.getTotalStars() : clearedLevel * 3;
        for (let i = 0; i < liveList.length; i++) {
          const itemLvl = liveList[i].level || 1;
          const itemStars = liveList[i].stars || (itemLvl * 3);
          if (clearedLevel > itemLvl || (clearedLevel === itemLvl && totalStars >= itemStars)) {
            return i + 1;
          }
        }
        return Math.min(total, liveList.length + 1);
      }
    }

    // 3. Çevrimdışı Prosedürel Pilot Sıralaması
    if (mode === 'storm') {
      const score = this.highScores.storm || 0;
      if (score <= 0) return total - 150;
      if (score >= 298500) return 1;
      const norm = 1 - Math.pow(Math.min(1, Math.max(0, score / 298500)), 1 / 2.85);
      return Math.max(1, Math.min(total, Math.round(1 + (total - 1) * norm)));
    } else {
      const clearedLevel = Math.max(1, (this.unlockedLevel || 1) - 1);
      const totalStars = this.getTotalStars ? this.getTotalStars() : clearedLevel * 3;
      const power = clearedLevel * 10 + totalStars; // max ~ 520
      if (power <= 10) return total - 250;
      if (power >= 520) return 1;
      const norm = 1 - Math.pow(Math.min(1, Math.max(0, power / 520)), 1 / 1.75);
      return Math.max(1, Math.min(total, Math.round(1 + (total - 1) * norm)));
    }
  }

  getTierInfo(rank) {
    const total = this.totalPilots || 18492;
    const pct = (rank / total) * 100;
    if (rank <= 50) return { name: t('lb_tier_champ') || 'ŞAMPİYON', icon: 'crown', color: '#ff0055', pctText: `TOP %${pct.toFixed(2)}` };
    if (rank <= 500) return { name: t('lb_tier_diamond') || 'ELMAS', icon: 'crystal', color: '#00f0ff', pctText: `TOP %${pct.toFixed(1)}` };
    if (rank <= 2500) return { name: t('lb_tier_plat') || 'PLATİN', icon: 'shield', color: '#10b981', pctText: `TOP %${Math.max(1, Math.round(pct))}` };
    if (rank <= 7500) return { name: t('lb_tier_gold') || 'ALTIN', icon: 'energy', color: '#ffd700', pctText: `TOP %${Math.round(pct)}` };
    if (rank <= 13000) return { name: t('lb_tier_silver') || 'GÜMÜŞ', icon: 'speed', color: '#cbd5e1', pctText: `TOP %${Math.round(pct)}` };
    return { name: t('lb_tier_bronze') || 'BRONZ', icon: 'target', color: '#cd7f32', pctText: `TOP %${Math.round(pct)}` };
  }

  openLeaderboard() {
    try { history.pushState({ modal: 'leaderboard' }, ''); } catch(e) {}
    this.state = 'MENU';
    if (startScreen) startScreen.classList.remove('hidden', 'launching');
    const lbModal = document.getElementById('leaderboard-modal');
    if (lbModal) lbModal.classList.remove('hidden');
    if (this.updateDockActiveTab) this.updateDockActiveTab(4);
    if (this.updateMainMenuProfileBar) this.updateMainMenuProfileBar();
    this.setupPilotReferralSystem();

    const lbMainTabLeague = document.getElementById('lb-main-tab-league');
    const lbMainTabCareer = document.getElementById('lb-main-tab-career');
    const lbLeagueControls = document.getElementById('lb-league-controls');
    const lbLeagueView = document.getElementById('lb-league-view');
    const lbCareerView = document.getElementById('lb-career-view');
    const playerBanner = document.getElementById('leaderboard-player-banner');

    if (this.lbMainTab === 'career') {
      if (lbMainTabCareer) lbMainTabCareer.classList.add('active');
      if (lbMainTabLeague) lbMainTabLeague.classList.remove('active');
      if (lbLeagueControls) lbLeagueControls.classList.add('hidden');
      if (lbLeagueView) lbLeagueView.classList.add('hidden');
      if (lbCareerView) lbCareerView.classList.remove('hidden');
      if (playerBanner) playerBanner.classList.add('hidden');
      this.renderCareerRecords();
    } else {
      if (lbMainTabLeague) lbMainTabLeague.classList.add('active');
      if (lbMainTabCareer) lbMainTabCareer.classList.remove('active');
      if (lbLeagueControls) lbLeagueControls.classList.remove('hidden');
      if (lbLeagueView) lbLeagueView.classList.remove('hidden');
      if (lbCareerView) lbCareerView.classList.add('hidden');
      if (playerBanner) playerBanner.classList.remove('hidden');
      this.renderLeaderboard(this.lbMode || 'storm');
      this.syncLiveLeaderboard(this.lbMode || 'storm');
    }
  }

  async syncLiveLeaderboard(mode = 'storm') {
    this.syncSubmitCurrentScores();
    try {
      const realScores = await fetchTopScoresFromFirestore(mode, 50);
      if (Array.isArray(realScores) && realScores.length > 0) {
        this._liveLeaderboardData = this._liveLeaderboardData || {};
        this._liveLeaderboardData[mode] = realScores;
        const lbModal = document.getElementById('leaderboard-modal');
        if (lbModal && !lbModal.classList.contains('hidden') && this.lbMode === mode && this.lbMainTab !== 'career') {
          this.renderLeaderboard(mode, false);
        }
        if (this.updateMainMenuProfileBar) this.updateMainMenuProfileBar();
        const activeCountEl = document.getElementById('lb-active-count');
        if (activeCountEl) {
          activeCountEl.innerHTML = `<span style="color:#05ffa1; font-weight:700;">● CANLI BULUT LİGİ (${realScores.length} ÇEVRİMİÇİ)</span>`;
        }
      }
    } catch (err) {
      console.warn('[Leaderboard] syncLiveLeaderboard error:', err);
    }
  }

  syncSubmitCurrentScores() {
    try {
      const callsign = localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA';
      const countryCode = localStorage.getItem('neon_player_country') || 'TUR';
      const pilotCountry = (this.lbCountries && this.lbCountries.find(c => c.code === countryCode)) || { code: 'TUR', flag: 'TR' };
      const currentSkinName = t('ship_' + (this.currentSkinId || 'cyberpunk') + '_name');

      const stormScore = this.highScores.storm || 0;
      if (stormScore > 0) {
        submitScoreToFirestore('storm', {
          name: callsign,
          country: pilotCountry,
          score: stormScore,
          ship: currentSkinName
        });
        this.submitToPlayGames('storm', stormScore);
      }

      const clearedLevel = Math.max(1, this.unlockedLevel || 1);
      const totalStars = this.getTotalStars ? this.getTotalStars() : (clearedLevel * 3);
      submitScoreToFirestore('campaign', {
        name: callsign,
        country: pilotCountry,
        level: clearedLevel,
        stars: totalStars,
        ship: currentSkinName
      });
      this.submitToPlayGames('campaign', clearedLevel * 1000 + totalStars);
    } catch (e) {
      console.warn('[Leaderboard] syncSubmitCurrentScores error:', e);
    }
  }

  submitToPlayGames(mode, score) {
    const lbId = mode === 'storm' ? PGS_CONFIG.leaderboards.storm : PGS_CONFIG.leaderboards.campaign;
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.PlayGames) {
      try {
        window.PlayGames.submitScore({ leaderboardId: lbId, score: Math.round(score) });
      } catch (e) {
        console.log('[PGS] Score submit:', e);
      }
    }
  }

  getCountryFlagBadge(c) {
    const code = (c && (c.code || c.flag)) || 'GLB';
    const flagSvg = getPixelFlagSvg(code);
    return `<span class="lb-flag-badge" title="${code}">${flagSvg}</span>`;
  }

  getRankDeltaHtml(rank) {
    const seed = Math.abs(Math.sin(rank * 12.9898 + (rank % 7) * 78.233)) * 10000;
    const h = seed % 100;
    if (h < 38) {
      const up = 1 + (Math.floor(seed) % 5);
      return `<span class="rank-delta up"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 8 8" style="vertical-align:middle; margin-right:1px;"><polygon points="4,1 7,6 1,6" fill="#05ffa1"/></svg>${up}</span>`;
    } else if (h < 72) {
      const down = 1 + (Math.floor(seed) % 3);
      return `<span class="rank-delta down"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 8 8" style="vertical-align:middle; margin-right:1px;"><polygon points="4,7 1,2 7,2" fill="#ff0055"/></svg>${down}</span>`;
    } else if (h < 88) {
      return `<span class="rank-delta same"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 8 8" style="vertical-align:middle;"><rect x="1" y="3" width="6" height="2" fill="#94a3b8"/></svg></span>`;
    } else {
      return `<span class="rank-delta new">NEW</span>`;
    }
  }

  updateSeasonCountdown() {
    const el = document.getElementById('lb-season-countdown');
    if (!el) return;
    el.textContent = t('rec_local_hint');
  }

  renderCareerRecords() {
    const careerView = document.getElementById('lb-career-view');
    if (!careerView) return;
    const stats = this.pilotStats || {};
    const clearedLevel = Math.max(1, this.unlockedLevel || 1);
    const discoveredEvos = this.getDiscoveredEvolutions ? this.getDiscoveredEvolutions() : [];
    const currentSkinName = t('ship_' + (this.currentSkinId || 'cyberpunk') + '_name');

    careerView.innerHTML = `
      <div class="career-grid">
        <div class="career-card">
          <span class="career-card-label">${t('career_total_flights')}</span>
          <span class="career-card-value">${(stats.totalFlights || 0).toLocaleString()}</span>
        </div>
        <div class="career-card">
          <span class="career-card-label">${t('career_highest_storm')}</span>
          <span class="career-card-value gold">${(this.highScores.storm || 0).toLocaleString()}</span>
        </div>
        <div class="career-card">
          <span class="career-card-label">${t('career_highest_campaign')}</span>
          <span class="career-card-value">${clearedLevel} / 38</span>
        </div>
        <div class="career-card">
          <span class="career-card-label">${t('career_bosses_defeated')}</span>
          <span class="career-card-value rose">${(stats.bossesDefeated || 0).toLocaleString()}</span>
        </div>
        <div class="career-card">
          <span class="career-card-label">${t('career_meteors_destroyed')}</span>
          <span class="career-card-value green">${(stats.totalKills || 0).toLocaleString()}</span>
        </div>
        <div class="career-card">
          <span class="career-card-label">${t('career_total_crystals')}</span>
          <span class="career-card-value gold">${(stats.lifetimeCrystals || this.totalCrystals || 0).toLocaleString()} <svg class="pixel-icon pixel-icon-xs inline-crystal-svg" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1L14 6L8 15L2 6Z" fill="#00F0FF"/><path d="M8 1L11 6L8 15Z" fill="#38BDF8"/></svg></span>
        </div>
        <div class="career-card">
          <span class="career-card-label">${t('career_favorite_ship')}</span>
          <span class="career-card-value" style="font-size:13px;">${currentSkinName}</span>
        </div>
        <div class="career-card">
          <span class="career-card-label">${t('career_evolutions_found')}</span>
          <span class="career-card-value">${discoveredEvos.length} / 10</span>
        </div>
      </div>
    `;
  }

  renderLeaderboard(mode = 'storm', shouldSync = true) {
    this.lbMode = mode;
    if (this.lbMainTab === 'career') {
      this.renderCareerRecords();
      return;
    }

    if (shouldSync) {
      this.syncLiveLeaderboard(mode);
    }

    const view = this.lbView || 'top50';
    const list = document.getElementById('leaderboard-list');
    const podium = document.getElementById('lb-podium-container');
    const rankEl = document.getElementById('lb-player-rank');
    const scoreEl = document.getElementById('lb-player-score');
    const scoreSubEl = document.getElementById('lb-player-score-sub');
    const nameEl = document.getElementById('lb-player-name');
    const tierBadgeEl = document.getElementById('lb-player-tier-badge');
    const percentileEl = document.getElementById('lb-player-percentile');
    const hintEl = document.getElementById('lb-player-hint');
    const rivalFill = document.getElementById('lb-rival-fill');
    const rivalTargetEl = document.getElementById('lb-rival-target-name');
    const activeCountEl = document.getElementById('lb-active-count');
    if (!list) return;

    if (activeCountEl && (!this._liveLeaderboardData || !this._liveLeaderboardData[mode])) {
      activeCountEl.textContent = `${(this.totalPilots || 18492).toLocaleString()} PİLOT AKTİF`;
    }

    this.updateSeasonCountdown();

    // Tab buttons UI active toggle
    const lbTabStorm = document.getElementById('lb-tab-storm');
    const lbTabCampaign = document.getElementById('lb-tab-campaign');
    if (lbTabStorm && lbTabCampaign) {
      if (mode === 'storm') {
        lbTabStorm.classList.add('active');
        lbTabCampaign.classList.remove('active');
      } else {
        lbTabCampaign.classList.add('active');
        lbTabStorm.classList.remove('active');
      }
    }

    const lbViewTop50 = document.getElementById('lb-view-top50');
    const lbViewAround = document.getElementById('lb-view-around');
    if (lbViewTop50 && lbViewAround) {
      lbViewTop50.style.display = 'inline-flex';
      lbViewAround.style.display = 'inline-flex';
      if (view === 'top50') {
        lbViewTop50.classList.add('active');
        lbViewAround.classList.remove('active');
      } else {
        lbViewAround.classList.add('active');
        lbViewTop50.classList.remove('active');
      }
    }

    // Player Data
    const pilotCallsign = localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA';
    const pilotCountryCode = localStorage.getItem('neon_player_country') || 'TUR';
    const pilotCountry = (this.lbCountries && this.lbCountries.find(c => c.code === pilotCountryCode)) || { code: 'TUR', flag: 'TR' };
    const currentSkinName = t('ship_' + (this.currentSkinId || 'cyberpunk') + '_name');

    const stormScore = this.highScores.storm || 0;
    const clearedLevel = Math.max(1, this.unlockedLevel || 1);
    const totalStars = this.getTotalStars ? this.getTotalStars() : clearedLevel * 3;

    const playerRank = this.calculatePlayerRank(mode);
    const tier = this.getTierInfo(playerRank);

    if (rankEl) rankEl.textContent = `#${playerRank.toLocaleString()}`;
    if (tierBadgeEl) {
      tierBadgeEl.innerHTML = getPixelIconSvg(tier.icon, 'sm') || '';
      tierBadgeEl.title = tier.name;
    }
    if (percentileEl) {
      percentileEl.textContent = tier.pctText;
      percentileEl.style.color = tier.color;
    }
    if (nameEl) {
      nameEl.innerHTML = `${this.getCountryFlagBadge(pilotCountry)} <span class="lb-pilot-name-text">${pilotCallsign}</span> <span class="lb-you-badge">${t('lb_you_badge')}</span>`;
    }

    if (mode === 'storm') {
      if (scoreEl) scoreEl.textContent = `${stormScore.toLocaleString()}`;
      if (scoreSubEl) scoreSubEl.textContent = t('lb_pts');
    } else {
      if (scoreEl) scoreEl.textContent = `${t('lb_stage')} ${clearedLevel}`;
      if (scoreSubEl) scoreSubEl.textContent = `${totalStars}★`;
    }

    // Rival tracking
    const rivalRank = Math.max(1, playerRank - 1);
    const rivalPilot = this.getPilotAtRank(rivalRank, mode);
    const currentMetric = mode === 'storm' ? stormScore : (clearedLevel * 1000 + totalStars);
    const targetMetric = mode === 'storm'
      ? (rivalPilot.score || 0)
      : ((rivalPilot.level || 1) * 1000 + (rivalPilot.stars || 3));
    const ptsNeeded = Math.max(0, targetMetric - currentMetric);

    if (playerRank === 1) {
      if (hintEl) hintEl.textContent = 'Zirvedesin!';
      if (rivalTargetEl) rivalTargetEl.innerHTML = '<svg class="pixel-icon pixel-icon-xs" viewBox="0 0 12 12" style="vertical-align:middle; margin-right:3px;"><path d="M2 2h8v4a4 4 0 0 1-8 0V2zM0 3h2v2H0zM10 3h2v2h-2zM5 8h2v2H5zM4 10h4v1H4z" fill="#ffd700"/></svg>1. SIRA';
      if (rivalFill) rivalFill.style.width = '100%';
    } else {
      if (mode === 'storm') {
        if (hintEl) hintEl.textContent = `+${ptsNeeded.toLocaleString()} PTS sıradaki hedefe:`;
      } else {
        const stageDiff = Math.max(1, (rivalPilot.level || clearedLevel) - clearedLevel);
        if (hintEl) hintEl.textContent = `+${stageDiff} BÖLÜM sıradaki hedefe:`;
      }
      if (rivalTargetEl) rivalTargetEl.textContent = `#${rivalRank} ${rivalPilot.name}`;
      if (rivalFill) {
        const pct = Math.min(100, Math.max(15, Math.round((currentMetric / Math.max(1, targetMetric)) * 100)));
        rivalFill.style.width = `${pct}%`;
      }
    }

    const seasonPill = document.querySelector('.lb-season-pill');
    if (seasonPill) seasonPill.style.display = '';

    list.innerHTML = '';

    // Canlı Firestore listesi veya Prosedürel Pilotlar
    const liveList = (this._liveLeaderboardData && this._liveLeaderboardData[mode]) || null;
    const myUid = getPlayerUid();
    const getPilotEntry = (rank) => {
      if (rank === playerRank) {
        return {
          rank,
          name: pilotCallsign,
          country: pilotCountry,
          ship: currentSkinName,
          title: tier.name,
          score: stormScore,
          level: clearedLevel,
          stars: totalStars,
          isPlayer: true
        };
      }
      if (liveList && liveList[rank - 1]) {
        const item = liveList[rank - 1];
        const isMe = (myUid && item.uid === myUid) || (pilotCallsign !== 'PILOT_ALPHA' && item.name && item.name.toUpperCase() === pilotCallsign.toUpperCase());
        let displayName = item.name;
        // Don't show generic duplicated 'PILOT_ALPHA' on other bots in the cloud list
        if (!isMe && (!displayName || displayName === 'PILOT_ALPHA')) {
          displayName = this.getPilotAtRank(rank, mode).name;
        }
        return {
          rank,
          name: isMe ? pilotCallsign : displayName,
          country: isMe ? pilotCountry : (item.country || this.getPilotAtRank(rank, mode).country),
          ship: isMe ? currentSkinName : (item.ship || this.getPilotAtRank(rank, mode).ship),
          title: this.getTierInfo(rank).name,
          score: isMe ? (mode === 'storm' ? stormScore : item.score) : (item.score || this.getPilotAtRank(rank, mode).score),
          level: isMe ? clearedLevel : (item.level || this.getPilotAtRank(rank, mode).level),
          stars: isMe ? totalStars : (item.stars || this.getPilotAtRank(rank, mode).stars),
          isPlayer: isMe
        };
      }
      return this.getPilotAtRank(rank, mode);
    };

    // TOP 50 View
    if (view === 'top50') {
      if (podium) {
        podium.style.display = 'flex';
        const p1 = getPilotEntry(1);
        const p2 = getPilotEntry(2);
        const p3 = getPilotEntry(3);
        const youTag = (p) => p.isPlayer ? `<span class="lb-you-badge">${t('lb_you_badge')}</span>` : '';
        const scoreFmt = (p) => mode === 'storm'
          ? `${p.score.toLocaleString()} <span class="lb-podium-unit">${t('lb_pts')}</span>`
          : `${t('lb_stage')} ${p.level} <span class="lb-podium-unit">${p.stars}★</span>`;

        podium.innerHTML = `
          <div class="lb-podium-slot rank-2 ${p2.isPlayer ? 'is-current-player' : ''}">
            <div class="lb-podium-pedestal">
              <div class="lb-podium-badge">${getPixelIconSvg('medal_silver', 'sm')}</div>
              <div class="lb-podium-flag-pill">${this.getCountryFlagBadge(p2.country)}</div>
              <div class="lb-podium-name">${p2.name} ${youTag(p2)}</div>
              <div class="lb-podium-score">${scoreFmt(p2)}</div>
              <div class="lb-podium-ship">${p2.ship}</div>
              <div class="lb-podium-rank-tag">#2</div>
            </div>
          </div>
          <div class="lb-podium-slot rank-1 ${p1.isPlayer ? 'is-current-player' : ''}">
            <div class="lb-podium-crown">${getPixelIconSvg('crown', 'md')}</div>
            <div class="lb-podium-pedestal">
              <div class="lb-podium-badge">${getPixelIconSvg('medal_gold', 'sm')}</div>
              <div class="lb-podium-flag-pill">${this.getCountryFlagBadge(p1.country)}</div>
              <div class="lb-podium-name">${p1.name} ${youTag(p1)}</div>
              <div class="lb-podium-score">${scoreFmt(p1)}</div>
              <div class="lb-podium-ship">${p1.ship}</div>
              <div class="lb-podium-rank-tag">#1</div>
            </div>
          </div>
          <div class="lb-podium-slot rank-3 ${p3.isPlayer ? 'is-current-player' : ''}">
            <div class="lb-podium-pedestal">
              <div class="lb-podium-badge">${getPixelIconSvg('medal_bronze', 'sm')}</div>
              <div class="lb-podium-flag-pill">${this.getCountryFlagBadge(p3.country)}</div>
              <div class="lb-podium-name">${p3.name} ${youTag(p3)}</div>
              <div class="lb-podium-score">${scoreFmt(p3)}</div>
              <div class="lb-podium-ship">${p3.ship}</div>
              <div class="lb-podium-rank-tag">#3</div>
            </div>
          </div>
        `;
      }

      for (let r = 4; r <= 50; r++) {
        if (r === playerRank) {
          list.appendChild(this.createLeaderboardRow({
            rank: r,
            name: pilotCallsign,
            country: pilotCountry,
            ship: currentSkinName,
            title: tier.name,
            score: stormScore,
            level: clearedLevel,
            stars: totalStars,
            isPlayer: true
          }, mode));
        } else {
          const p = getPilotEntry(r);
          list.appendChild(this.createLeaderboardRow(p, mode));
        }
      }

      if (playerRank > 50) {
        const divider = document.createElement('div');
        divider.className = 'leaderboard-divider';
        divider.innerHTML = '<span style="color:#64748b; font-size:0.75rem; letter-spacing:3px; display:block; text-align:center; padding:6px 0; opacity:0.8;">• • •</span>';
        list.appendChild(divider);
        list.appendChild(this.createLeaderboardRow({
          rank: playerRank,
          name: pilotCallsign,
          country: pilotCountry,
          ship: currentSkinName,
          title: tier.name,
          score: stormScore,
          level: clearedLevel,
          stars: totalStars,
          isPlayer: true
        }, mode));
      }
    } else {
      // Around Me View
      if (podium) {
        podium.style.display = 'none';
        podium.innerHTML = '';
      }
      const startRank = Math.max(1, playerRank - 5);
      const endRank = Math.min(this.totalPilots || 18492, playerRank + 5);

      for (let r = startRank; r <= endRank; r++) {
        if (r === playerRank) {
          list.appendChild(this.createLeaderboardRow({
            rank: r,
            name: pilotCallsign,
            country: pilotCountry,
            ship: currentSkinName,
            title: tier.name,
            score: stormScore,
            level: clearedLevel,
            stars: totalStars,
            isPlayer: true
          }, mode));
        } else {
          const p = getPilotEntry(r);
          list.appendChild(this.createLeaderboardRow(p, mode));
        }
      }
    }
  }

  createLeaderboardRow(p, mode) {
    const row = document.createElement('div');
    const isPlayer = p.isPlayer;
    let rankClass = '';
    if (p.rank === 1) rankClass = 'top-1';
    else if (p.rank === 2) rankClass = 'top-2';
    else if (p.rank === 3) rankClass = 'top-3';

    row.className = `leaderboard-row ${rankClass} ${isPlayer ? 'is-current-player' : ''}`;

    const scoreDisplay = p.localRecord
      ? `${p.valueText}`
      : (mode === 'storm'
      ? `${p.score.toLocaleString()} <span class="lb-score-unit">${t('lb_pts')}</span>`
      : `${t('lb_stage')} ${p.level} <span class="lb-score-unit stars">${p.stars}★</span>`);

    const medalIcon = p.rank === 1
      ? getPixelIconSvg('medal_gold', 'xs')
      : (p.rank === 2
      ? getPixelIconSvg('medal_silver', 'xs')
      : (p.rank === 3 ? getPixelIconSvg('medal_bronze', 'xs') : ''));

    row.innerHTML = `
      <div class="lb-col-rank">
        ${medalIcon ? `<span class="lb-rank-medal">${medalIcon}</span>` : ''}
        <span class="lb-rank-num">#${p.rank.toLocaleString()}</span>
        ${p.localRecord ? '' : this.getRankDeltaHtml(p.rank)}
      </div>
      <div class="lb-col-flag">
        ${this.getCountryFlagBadge(p.country)}
      </div>
      <div class="lb-col-info">
        <div class="lb-name-line">
          <span class="lb-pilot-name">${p.name}</span>
          ${isPlayer ? `<span class="lb-you-badge">${t('lb_you_badge')}</span>` : ''}
        </div>
        <div class="lb-sub-line">
          <span class="lb-ship-tag">${p.ship}</span>
          <span class="lb-dot-sep">·</span>
          <span class="lb-tier-tag">${p.title}</span>
        </div>
      </div>
      <div class="lb-col-score">
        <span class="lb-score-val">${scoreDisplay}</span>
      </div>
    `;

    return row;
  }

  triggerLaunch() {
    sounds.init();
    if (gameoverModal && !gameoverModal.classList.contains('hidden')) {
      gameoverModal.classList.add('modal-exit-fast');
      gameoverModal.classList.add('hidden');
    }
    if (this.launching) return;
    this.launching = true;
    this.launchProgress = 0;
    this.logEvent('run_start', { mode: this.currentMode, games: parseInt(localStorage.getItem('neon_games_played') || '0', 10) });
    unlockPlayGamesAchievement('first_flight');
    this.requestWakeLock();
    sounds.playWarpDrive();
    vibrate.heavy();
    if (startScreen) startScreen.classList.add('launching');
  }

  toggleSound() {
    sounds.init();
    sounds.toggleMute();
    this.updateAudioButtons();
  }

  getSectorForWave(wave) {
    if (wave <= 2) return 'void';
    if (wave <= 4) return 'magma';
    if (wave <= 6) return 'toxic';
    return 'quantum';
  }

  triggerSectorWarp(targetSectorId) {
    if (this.currentSectorId === targetSectorId) return;
    this.currentSectorId = targetSectorId;
    Enemy.currentSector = targetSectorId;
    const sec = SECTORS[targetSectorId] || SECTORS.void;

    this.warpTimer = 85; // ~1.4 sn
    this.particles.startWarp(85);
    this.particles.setSector(targetSectorId, this.width, this.height);
    this.screenShake = 12;
    this.whiteFlash = 0.85;
    sounds.playWarpDrive();
    vibrate.heavy();

    const secName = txt(`sector_${targetSectorId}_name`, sec.name);
    const secSub = txt(`sector_${targetSectorId}_sub`, sec.subtitle);
    if (eventBanner && eventBannerText) {
      flashEventBanner(`${secSub}: ${secName}`, 'info');
      setTimeout(() => {
        if (this.warpTimer <= 0 && (!this.activeEvent || this.activeEvent.timer <= 0)) {
          eventBanner.classList.add('hidden');
        }
      }, 3600);
    }

    this.particles.spawnFloatingText(this.player.x, this.player.y - 35, `${secSub}: ${secName}`, sec.color, 16);
    if (!this.currentBoss && this.openingSwarmPhase <= 0) {
      this.spawnOpeningMeteorCluster(this.wave, true, Math.min(9, Math.floor((this.gameTime || 0) / 36)));
    }
    this.triggerSectorAnomaly(targetSectorId);
    this.updateHUD();
  }

  triggerSectorAnomaly(sectorId) {
    const anomalies = [
      { type: 'cryo_nebula', icon: 'freeze', name: txt('anomaly_cryo_name'), desc: txt('anomaly_cryo_desc') },
      { type: 'solar_flare_storm', icon: 'fire', name: txt('anomaly_solar_name'), desc: txt('anomaly_solar_desc') },
      { type: 'void_rift', icon: 'speed', name: txt('anomaly_void_name'), desc: txt('anomaly_void_desc') },
      { type: 'quantum_surge', icon: 'energy', name: txt('anomaly_quantum_name'), desc: txt('anomaly_quantum_desc') },
      { type: 'hyper_gravity', icon: 'magnet', name: txt('anomaly_gravity_name'), desc: txt('anomaly_gravity_desc') }
    ];
    this.currentAnomaly = anomalies[Math.floor(Math.random() * anomalies.length)];
    if (anomalyBanner && anomalyIcon && anomalyText) {
      anomalyIcon.innerHTML = getPixelIconSvg(this.currentAnomaly.icon, 'sm');
      anomalyText.textContent = t('anomaly_banner', { name: this.currentAnomaly.name });
      anomalyBanner.classList.remove('hidden');
      setTimeout(() => {
        if (anomalyBanner) anomalyBanner.classList.add('hidden');
      }, 5000);
    }
    sounds.playBossAlarm();
    vibrate.medium();
  }

  generateMiniQuest() {
    const quests = [
      { type: 'kill', titleKey: 'quest_kill_title', title: '25 Düşman Yok Et', current: 0, target: 25, reward: 12 },
      { type: 'crystals', titleKey: 'quest_crystals_title', title: '40 Kristal Topla', current: 0, target: 40, reward: 10 },
      { type: 'combo', titleKey: 'quest_combo_title', title: '12x Kombo Serisi Yap', current: 0, target: 12, reward: 12 },
      { type: 'dodge', titleKey: 'quest_dodge_title', title: '15 Sn Hasarsız Uç', current: 0, target: 15, reward: 15, dodgeTimer: 0 }
    ];
    const quest = quests[Math.floor(Math.random() * quests.length)];
    this.currentMiniQuest = quest;
    this.updatePauseQuestDisplay();
    return quest;
  }

  updateMiniQuestProgress(type, amount, isDirectSet = false) {
    if (!this.currentMiniQuest || this.currentMiniQuest.type !== type) return;
    const q = this.currentMiniQuest;
    if (isDirectSet) {
      q.current = Math.max(q.current, amount);
    } else {
      q.current += amount;
    }

    this.updatePauseQuestDisplay();

    if (q.current >= q.target) {
      sounds.playJackpot();
      vibrate.success();
      this.totalCrystals += q.reward;
      this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + q.reward;
      if (this.pilotStats) this.pilotStats.lifetimeCrystals += q.reward;
      localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
      this.updateCrystalsDisplay();
      this.particles.spawnFloatingText(this.player.x, this.player.y - 30, t('quest_completed_float', { r: q.reward }) || `GÖREV TAMAMLANDI! +${q.reward} CR`, '#00f0ff', 16);
      this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 180);
      this.currentMiniQuest = null;
      this.nextMiniQuestTimer = 18;
      this.updatePauseQuestDisplay();
    }
  }

  clearNearbyProjectilesAndPushEnemies(clearRadius = 180, pushRadius = 110) {
    if (!this.player) return;
    const px = this.player.x;
    const py = this.player.y;
    if (Array.isArray(this.enemyProjectiles)) {
      for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
        const ep = this.enemyProjectiles[i];
        if (!ep || Math.hypot(ep.x - px, ep.y - py) < clearRadius) {
          this.enemyProjectiles.splice(i, 1);
        }
      }
    }
    if (Array.isArray(this.enemies) && pushRadius > 0) {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e || e.toRemove || e.hp <= 0 || e.isBoss || (e.type && e.type.startsWith('boss'))) continue;
        const dx = e.x - px;
        const dy = e.y - py;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < pushRadius) {
          const push = (pushRadius - dist) + 18;
          e.x += (dx / dist) * push;
          e.y += (dy / dist) * push;
        }
      }
    }
  }

  startModalTransition(type, duration = 28) {
    if (this.deathPop > 0) return;
    if (this.player) {
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 90);
    }
    this.clearNearbyProjectilesAndPushEnemies(220, 120);
    if (type === 'MERCHANT') {
      this.isMerchantActive = true;
    }
    this.modalTransition = {
      type,
      timer: 0,
      duration
    };
  }

  completeModalTransition(type) {
    if (this.deathPop > 0) {
      this.modalTransition = null;
      return;
    }
    this.modalTransition = null;
    this.modalInputLockUntil = performance.now() + 260;
    if (this.cancelDrag) this.cancelDrag();
    if (this.player) {
      this.player.targetX = this.player.x;
      this.player.targetY = this.player.y;
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 90);
    }
    if (type === 'LEVEL_UP') {
      this.triggerLevelUp(true);
    } else if (type === 'LUCKY_CHEST') {
      this.triggerLuckyChest(true);
    } else if (type === 'MERCHANT') {
      this.openMerchant(true);
    }
  }

  startSmoothResume(duration = 34) {
    this.state = 'PLAYING';
    this.lastTime = performance.now();
    this.resumeRampDuration = duration;
    this.resumeRampTimer = duration;
    if (this.cancelDrag) this.cancelDrag();
    if (this.player) {
      this.player.targetX = this.player.x;
      this.player.targetY = this.player.y;
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 66);
    }
    this.clearNearbyProjectilesAndPushEnemies(170, 115);
    if (sounds.setPauseFilter) sounds.setPauseFilter(false);
    if (sounds.resumeAudio) sounds.resumeAudio();
    if (sounds.startBGM) sounds.startBGM();
    if (this.particles && this.particles.triggerFlash) {
      this.particles.triggerFlash('#00f0ff', 0.14);
    }
  }

  triggerMerchantSignal() {
    if (this.state !== 'PLAYING' || this._pendingVictory || this.isMerchantActive || this.deathPop > 0) return;
    this.merchantSignalTimer = 540; // 9 saniye (60fps)
    const sigBtn = document.getElementById('merchant-signal-btn');
    const sigTimer = document.getElementById('merchant-signal-timer');
    if (sigTimer) sigTimer.textContent = '9s';
    if (sigBtn) {
      sigBtn.classList.remove('hidden');
      if (!sigBtn._boundMerchantSignal) {
        sigBtn._boundMerchantSignal = true;
        sigBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.state !== 'PLAYING' || this._pendingVictory || this.deathPop > 0) return;
          this.merchantSignalTimer = 0;
          sigBtn.classList.add('hidden');
          this.openMerchant();
        });
      }
    }
    sounds.playPowerup();
    if (this.player && this.particles) {
      this.particles.spawnFloatingText(this.player.x, this.player.y - 36, txt('smuggler_signal_tap', 'KAÇAKÇI SİNYALİ [DOKUN]'), '#ffbe0b', 14);
    }
  }

  openMerchant(immediate = false) {
    if (this.state !== 'PLAYING' || this._pendingVictory || this.deathPop > 0) return;
    this.merchantSignalTimer = 0;
    const sigBtn = document.getElementById('merchant-signal-btn');
    if (sigBtn) sigBtn.classList.add('hidden');
    if (!immediate) {
      if (this.modalTransition) return;
      this.isMerchantActive = true;
      sounds.playLevelUp();
      vibrate.medium();
      if (this.player && this.particles) {
        this.particles.spawnShockwave(this.player.x, this.player.y, '#ffd700', 220);
        this.particles.spawnFloatingText(this.player.x, this.player.y - 32, txt('merchant_approach'), '#ffd700', 15);
      }
      this.startModalTransition('MERCHANT', 28);
      return;
    }
    try { history.pushState({ modal: 'merchant' }, ''); } catch(e) {}
    this.isMerchantActive = true;
    this.state = 'MERCHANT';
    this.modalInputLockUntil = performance.now() + 260;
    if (this.cancelDrag) this.cancelDrag();
    if (this.player) {
      this.player.targetX = this.player.x;
      this.player.targetY = this.player.y;
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 90);
    }
    this.clearNearbyProjectilesAndPushEnemies(220, 120);
    if (sounds.setPauseFilter) sounds.setPauseFilter(true);
    if (merchantCrystalsDisplay) {
      merchantCrystalsDisplay.textContent = this.totalCrystals.toLocaleString();
    }
    const btnMerchantAd = document.getElementById('btn-merchant-ad-gold');
    const textSpan = document.getElementById('btn-merchant-ad-gold-text');
    if (btnMerchantAd) {
      if (this.merchantAdUsed) {
        btnMerchantAd.disabled = true;
        btnMerchantAd.classList.remove('pulse');
        if (textSpan) textSpan.textContent = t('merch_ad_done');
      } else {
        btnMerchantAd.disabled = false;
        btnMerchantAd.classList.add('pulse');
        if (textSpan) textSpan.textContent = t('merch_ad_ready');
      }
    }
    this.renderMerchantItems();
    if (merchantModal) merchantModal.classList.remove('hidden');
  }

  closeMerchant(force = false) {
    if (!force && performance.now() < (this.modalInputLockUntil || 0)) return;
    this.isMerchantActive = false;
    if (this.modalTransition && this.modalTransition.type === 'MERCHANT') {
      this.modalTransition = null;
    }
    if (merchantModal) merchantModal.classList.add('hidden');
    if (sounds.setPauseFilter) sounds.setPauseFilter(false);
    sounds.playWarpDrive();
    if (this.state === 'MERCHANT' || this.state === 'PLAYING') {
      this.startSmoothResume(34);
    }
    this.updateHUD();
  }

  renderMerchantItems() {
    if (!merchantItemsContainer) return;
    merchantItemsContainer.innerHTML = '';

    const catalog = [
      { id: 'repair', name: 'Nanobot Tamir Paketi', icon: 'repair', price: 25, desc: 'Tüm Can ve Kalkanı anında %100 tamir eder.' },
      { id: 'overdrive', name: 'Hiper Overdrive Şarjı', icon: 'energy', price: 35, desc: 'Nihai Güç (Ultimate) barını anında %100 doldurur.' },
      { id: 'emp_shield', name: 'Taktiksel EMP Kalkanı', icon: 'shield', price: 30, desc: 'Tüm düşman mermilerini anında siler ve 4 sn acil durum dokunulmazlığı verir.' },
      { id: 'damage', name: 'Plazma Katalizörü', icon: 'fire', price: 50, desc: 'Koşu boyunca silah hasarını kalıcı +%25 artırır.' },
      { id: 'shield_boost', name: 'Kalkan Çekirdeği', icon: 'shield', price: 40, desc: 'Maksimum Kalkanı +30 artırır ve anında tam doldurur.' },
      { id: 'magnet_storm', name: 'Kristal Vakum Dalgası', icon: 'magnet', price: 20, desc: '15 sn boyunca ekrandaki tüm kristalleri anında gemiye çeker.' },
      { id: 'chrono_warp', name: 'Zaman Yavaşlatıcı', icon: 'freeze', price: 45, desc: '12 saniye boyunca tüm düşman ve mermileri %65 dondurur.' }
    ];

    const shuffled = catalog.sort(() => 0.5 - Math.random()).slice(0, 3);
    shuffled.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'merchant-item-card';
      card.style.animation = `jackpotCardPop 0.42s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 0.08}s both`;
      card.addEventListener('animationend', () => {
        card.style.animation = 'none';
        card.style.opacity = '1';
      }, { once: true });
      const canAfford = this.totalCrystals >= item.price;
      const itemName = txt(`merch_${item.id}_name`, item.name);
      const itemDesc = txt(`merch_${item.id}_desc`, item.desc);
      card.innerHTML = `
        <div class="merchant-item-info">
          <div class="merchant-item-icon">${getPixelIconSvg(item.icon, 'lg')}</div>
          <div>
            <div class="merchant-item-title">${itemName}</div>
            <div class="merchant-item-desc">${itemDesc}</div>
          </div>
        </div>
        <button class="merchant-item-buy ${canAfford ? '' : 'disabled'}" data-id="${item.id}" data-price="${item.price}">
          ${getPixelIconSvg('crystal', 'sm')} ${item.price}
        </button>
      `;

      const btn = card.querySelector('.merchant-item-buy');
      btn.addEventListener('click', () => {
        if (this.totalCrystals >= item.price && !btn.classList.contains('bought')) {
          this.applyMerchantPurchase(item.id, item.price, btn);
        } else if (!btn.classList.contains('bought')) {
          sounds.playCardSelect();
          vibrate.light();
        }
      });

      merchantItemsContainer.appendChild(card);
    });
  }

  applyMerchantPurchase(itemId, price, buttonEl) {
    if (this.totalCrystals < price) return;
    this.totalCrystals -= price;
    localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    this.updateCrystalsDisplay();
    if (merchantCrystalsDisplay) {
      merchantCrystalsDisplay.textContent = this.totalCrystals.toLocaleString();
    }

    sounds.playMerchantBuy();
    vibrate.success();

    if (buttonEl) {
      buttonEl.textContent = t('merch_bought');
      buttonEl.classList.add('bought');
      buttonEl.style.background = '#10b981';
      buttonEl.style.borderColor = '#05ffa1';
    }

    if (itemId === 'repair') {
      this.player.hp = this.player.maxHp;
      this.player.shield = this.player.maxShield;
      this.particles.spawnShockwave(this.player.x, this.player.y, '#10b981', 180);
    } else if (itemId === 'overdrive') {
      this.player.feverCharge = 100;
      if (btnUltimate) btnUltimate.classList.add('ready');
      if (ultimateLabel) ultimateLabel.textContent = t('hud_ready');
      sounds.playUltimateReady();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ffbe0b', 200);
    } else if (itemId === 'emp_shield' || itemId === 'nuke') {
      sounds.playNuke();
      this.screenShake = 8;
      this.enemyProjectiles = [];
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 240);
      this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 240);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 35, t('float_emp_barrier'), '#00f0ff', 16);
    } else if (itemId === 'damage') {
      this.player.damageMultiplier = (this.player.damageMultiplier || 1.0) * 1.25;
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ff0055', 220);
    } else if (itemId === 'shield_boost') {
      this.player.maxShield += 30;
      this.player.shield = this.player.maxShield;
      this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 200);
    } else if (itemId === 'magnet_storm') {
      this.player.vacuumTimer = 900;
      this.particles.spawnShockwave(this.player.x, this.player.y, '#a855f7', 240);
    } else if (itemId === 'chrono_warp') {
      this.temporalSlowTimer = 720;
      sounds.playFreeze();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#38bdf8', 260);
    }

    this.updateHUD();
  }

  triggerUltimate() {
    if (this.state !== 'PLAYING' || !this.player || this.player.hp <= 0) return;
    if (this.player.feverCharge < 100 && !this.player.isFever) {
      sounds.playCardSelect();
      return;
    }

    this.player.isFever = true;
    this.player.feverTimer = 240; // 4 saniye taktiksel aşırı yükleme (dengeli süre)
    this.player.feverCharge = 0;

    if (btnUltimate) btnUltimate.classList.remove('ready');
    if (ultimateLabel) ultimateLabel.textContent = t('hud_overload');

    sounds.playUltimateCast();
    sounds.playNuke();
    vibrate.heavy();
    this.hitStopTimer = Math.max(this.hitStopTimer || 0, 3);
    this.screenShake = 12;
    this.whiteFlash = 0.52;

    // Taktiksel EMP Alanı (Çift kademeli keskin piksel darbe dalgası)
    this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 260);
    this.particles.spawnShockwave(this.player.x, this.player.y, '#ffbe0b', 165);
    this.particles.spawnFloatingText(this.player.x, this.player.y - 45, t('float_overdrive'), '#00f0ff', 18);

    // Yakındaki mermileri nötralize et ve ilk 6 mermiyi kristale dönüştür (Kuantum Kristalizasyon)
    let clearedCount = 0;
    this.enemyProjectiles = this.enemyProjectiles.filter(ep => {
      const dx = ep.x - this.player.x;
      const dy = ep.y - this.player.y;
      if (dx * dx + dy * dy < 240 * 240) {
        if (clearedCount < 6 && this.gems) {
          this.gems.push(new Gem(ep.x, ep.y, 2));
        }
        clearedCount++;
        return false;
      }
      return true;
    });
    if (clearedCount > 0) {
      this.particles.spawnExplosion(this.player.x, this.player.y, '#00f0ff', 10, 3.0);
    }

    // Acil durum bariyer kalkanı (+20 geçici kalkan)
    this.player.shield = Math.min(this.player.maxShield + 20, this.player.shield + 20);

    // Yakındaki düşmanlara taktiksel EMP hasarı (Parçacık seli olmadan)
    for (let enemy of this.enemies) {
      if (enemy.hp <= 0 || enemy.toRemove) continue;
      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      if (dx * dx + dy * dy < 220 * 220) {
        this.applyCappedEnemyDamage(enemy, 18);
        if (enemy.hp <= 0) {
          this.handleEnemyDeath(enemy);
        }
      }
    }

    this.triggerSkinOverdriveBurst();
    this.updateHUD();
  }

  triggerPilotSkill() {
    this.triggerPilotAbility();
  }

  triggerPilotAbility() {
    if (this.state !== 'PLAYING' || !this.player || this.player.hp <= 0) return;
    if (this.player.abilityCooldown > 0) {
      sounds.playCardSelect();
      return;
    }

    const pilotId = this.player.pilotId || this.activeArchetype || 'interceptor';
    const pilotCfg = this.pilots[pilotId] || this.pilots.interceptor;

    if (pilotId === 'interceptor') {
      // VEGA: Pasif Odaklı Hız & Atış Hızı Doktrini
      return;
    }

    // Bekleme süresini başlat
    this.player.abilityCooldown = this.player.abilityCooldownMax || pilotCfg.cooldown;
    if (btnAbility) btnAbility.classList.remove('ready');

    sounds.playPowerup();
    vibrate.medium();

    if (pilotId === 'dreadnought') {
      // 2. TITAN - ÇİFT KALKAN (Kalkanı anında doldurur + 5 sn %50 hasar azaltma)
      this.player.shield = this.player.maxShield;
      this.player.titanShieldTimer = 300; // 5s
      sounds.playDeflect();
      this.screenShake = 8;
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ffbe0b', 220);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 40, t('float_titan'), '#ffbe0b', 16);
    } else if (pilotId === 'technician') {
      // 3. NOVA - KUANTUM TEKİLLİK & KRİSTAL VAKUMU (20s CD)
      const vx = this.width / 2;
      const vy = this.height * 0.35;
      this.vortices.push({
        x: vx,
        y: vy,
        timer: 240, // 4 saniye aktif kuantum tekillik girdabı
        radius: 95,
        isNovaVortex: true
      });
      this.player.vacuumTimer = Math.max(this.player.vacuumTimer || 0, 210);
      // Ekrandaki en yakın 12 düşman mermisini kristale dönüştür!
      let converted = 0;
      for (let i = this.enemyProjectiles.length - 1; i >= 0 && converted < 12; i--) {
        const ep = this.enemyProjectiles[i];
        this.gems.push(new Gem(ep.x, ep.y, 2));
        this.particles.spawnExplosion(ep.x, ep.y, '#d946ef', 4, 1.5);
        this.enemyProjectiles.splice(i, 1);
        converted++;
      }
      sounds.playEvolution();
      vibrate.heavy();
      this.screenShake = 10;
      this.particles.spawnShockwave(vx, vy, '#d946ef', 260);
      this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 220);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 40, t('float_nova'), '#d946ef', 16);
    }

    this.updateHUD();
  }

  // 10-15 kırmızıya karşı 1 mor (veya daha az) oranı: %6 olasılıkla Mor, %94 Kırmızı
  getRandomBombType() {
    return Math.random() < 0.06 ? 'asteroid_purple' : 'asteroid_bomb';
  }

  spawnOpeningMeteorCluster(waveNum = 1, isEncore = false, band = 0) {
    if (!isEncore) {
      this.spawnScatteredHook(waveNum);
      return;
    }
    const cx = this.width / 2;
    this.openingSwarmPhase = waveNum;
    this.openingBombSpawned = true;
    this.openingClusterTimer = 0;

    const margin = 26;
    const belt = Math.max(0, Math.min(9, band | 0));
    const cols = 4 + Math.floor(belt / 3);
    const rows = 2;
    const usable = Math.max(140, this.width - margin * 2);
    const step = usable / cols;

    const add = (x, y, type, hp, core = false) => {
      const clampedX = Math.max(24, Math.min(this.width - 24, x));
      const e = new Enemy(clampedX, y, type, 1, 0.5);
      e.hp = hp;
      e.maxHp = hp;
      e.isOpeningCluster = true;
      e.speedX = (Math.random() - 0.5) * 0.35;
      e.speedY = 0.42 + Math.random() * 0.2;
      if (core) e.isCoreBomb = true;
      this.enemies.push(e);
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = margin + step * (c + 0.5) + (Math.random() - 0.5) * 18;
        const y = -40 - r * 70 - Math.random() * 36;
        add(x, y, c % 3 === 0 ? 'asteroid_gold' : 'asteroid_s', 1);
      }
    }
    add(cx, -80, 'asteroid_bomb', 2, true);
  }

  spawnScatteredHook(waveNum = 1) {
    this.openingSwarmPhase = waveNum;
    this.openingBombSpawned = true;
    this.openingClusterTimer = 0;
    this.openingHookGap = 0;

    const cx = this.width / 2;
    const count = (this.openingHooksLeft === 2) ? 6 : (8 + ((waveNum - 1) % 3));
    for (let i = 0; i < count; i++) {
      let x = 50 + Math.random() * Math.max(20, this.width - 100);
      if (this.openingHooksLeft === 1 && Math.abs(x - cx) < 22) {
        x += (x >= cx ? 24 : -24);
      }
      const y = -12 - Math.random() * 68;
      const roll = Math.random();
      let type = 'asteroid_s';
      let hp = 1;
      if (this.openingHooksLeft !== 2) {
        if (roll > 0.84) {
          type = 'asteroid_m';
          hp = 2;
        } else if (roll > 0.68) {
          type = 'asteroid_gold';
        }
      }
      const e = new Enemy(x, y, type, 1, 0.72);
      e.hp = hp;
      e.maxHp = hp;
      e.isOpeningCluster = true;
      e.speedX = (Math.random() - 0.5) * 0.55;
      e.speedY = 0.82 + Math.random() * 0.38;
      this.enemies.push(e);
    }
    const isCoreHook = (this.openingHooksLeft === 3 || this.openingHooksLeft === 1);
    if (waveNum % 2 === 1 && isCoreHook) {
      const bomb = new Enemy(cx, -20, 'asteroid_bomb', 1, 0.75);
      bomb.hp = 2;
      bomb.maxHp = 2;
      bomb.isOpeningCluster = true;
      bomb.isCoreBomb = true;
      bomb.speedX = 0;
      bomb.speedY = 0.88;
      this.enemies.push(bomb);
    }
  }

  startNewGame() {
    this.state = 'PLAYING';
    analytics.logGameStart(this.currentMode, this.selectedSkin, this.selectedPilot, this.player ? this.player.level : 1);
    this.showTutorialIfNeeded();
    this.gameTime = 0;
    this.frames = 0;
    this.wave = 1;
    const lvlCfg = this.getLevelConfig(this.selectedLevel);
    this.currentSectorId = this.currentMode === 'classic' ? lvlCfg.sector : 'void';
    this.warpTimer = 0;
    this.particles.setSector(this.currentSectorId, this.width, this.height);
    Enemy.currentSector = this.currentSectorId;
    this.currentBoss = null;
    this.currentLevelBoss = null;
    this.levelBossSpawned = false;
    this.levelBossWarningTriggered = false;
    this.introBossDefeated = false;
    this.introBossWarningTriggered = false;
    this.firstBossDefeated = false;
    this.stormBossIndex = 0;
    this.nextStormBossTime = 55;
    this.nextStormFleetTime = 28;
    this.stormBossWarningTriggered = false;
    this._pendingVictory = false;
    this.initialHighScore = this.highScores[this.currentMode] || 0;
    this.isNewRecordSet = false;
    this.nextHazardTime = 22;
    this.hitStopTimer = 0;
    this.deathPop = 0;
    this.deathPopMax = 36;
    this.lastDamageSource = null;
    this.lastDamageX = null;
    this.lastDamageY = null;
    this.lastKillerType = null;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.barrierFlash = 0;
    this.crystalsEarnedThisRun = 0;
    this.bossesDefeated = 0;
    this.elitesKilled = 0;
    this.grazeDoubleDamageTimer = 0;
    this.damageBreakdown = { laser: 0, missiles: 0, tesla: 0, drones: 0, special: 0 };
    this.merchantAdUsed = false;
    this.gameOverAdUsed = false;
    this.victoryAdUsed = false;
    this.runSawRewardedAd = false;
    this.menuBreakAdOffered = false;
    this.adGapCounted = false;
    if (recordBadge) recordBadge.classList.add('hidden');
    sounds.setBossMode(false);
    sounds.setCombatIntensity(0);
    sounds.startBGM();

    this.player.x = this.width / 2;
    this.player.y = this.height * 0.8;
    this.player.targetX = this.player.x;
    this.player.targetY = this.player.y;
    this.player.radius = 16;
    this.player.visualRadius = 26;
    this.player.tilt = 0;
    this.player.combatZone = 'rear';
    this.player.activeRelics = {};
    this.player.relicKills = 0;
    this.player.nanoRepairTimer = 0;
    this.player.orbitalFamiliarAngle = 0;
    this.player.magneticOverdriveTimer = 0;
    if (hudRelicsStrip) hudRelicsStrip.innerHTML = '';
    this.revivesUsed = 0;
    this.vipReviveUsedThisRun = false;

    if (this.pendingResume && this.pendingResume.skin && this.skins[this.pendingResume.skin]) {
      this.currentSkinId = this.pendingResume.skin;
    }
    this.runSkinId = this.currentSkinId;
    const tech = this.techUpgrades || {};
    const skinCfg = this.skins[this.currentSkinId] || this.skins.cyberpunk;
    this.player.skinCfg = skinCfg;

    // Başlangıç Statları (Hissedilir doğrusal atölye güç artışları: TECH_WORKSHOP_CONFIG)
    this.bossEntryDimTimer = 0;
    this.player.maxHp = Math.round((PLAYER_BASE_CONFIG.baseHp || 60) + (tech.hullMax || 0) * TECH_WORKSHOP_CONFIG.hullMax.perLevelFlat);
    this.player.hp = this.player.maxHp;
    this.player.critChance = 0.05 + (tech.critChance || 0) * TECH_WORKSHOP_CONFIG.critChance.perLevelAdd;
    this.player.maxShield = Math.round(((PLAYER_BASE_CONFIG.baseShield || 40) + (tech.shieldMax || 0) * TECH_WORKSHOP_CONFIG.shieldMax.perLevelFlat) * (skinCfg.shieldMult || 1.0));
    this.player.shield = (this.currentSkinId === 'phantom') ? (this.player.maxShield || 20) : 0;
    this.player.level = 1;
    this.player.xp = 0;
    this.player.nextXp = this.getNextLevelXp(1); // 14 XP (XP_CURVE ile ilk 30-40 saniyede akıcı muharebe)
    this.levelUpGraceTimer = 0;
    this.player.score = 0;
    this.player.magnetRange = Math.round(((PLAYER_BASE_CONFIG.baseMagnet || 130) + (tech.magnet || 0) * TECH_WORKSHOP_CONFIG.magnet.perLevelFlat) * (skinCfg.magnetMult || 1.0));
    const masteryCrystalBonus = (this.masteryTree && this.masteryTree.crystalBonus) ? this.masteryTree.crystalBonus * 0.10 : 0;
    this.player.crystalMultiplier = (1 + (tech.crystalBoost || 0) * TECH_WORKSHOP_CONFIG.crystalBoost.perLevelMult) * (1 + masteryCrystalBonus);
    this.player.hasPhoenix = (tech.phoenix || 0) >= 1;
    this.player.phoenixUsed = false;
    this.player.lastStandUsed = false;
    this.player._lastStandClamped = false;
    this.player.feverCharge = 0;
    this.player.isFever = false;
    this.player.feverTimer = 0;
    this.player.overchargeTimer = 0;
    this.player.vacuumTimer = 0; // Başlangıçta otomatik çekim yok, oyuncu kristallere gitmeli
    this.player.solarShotCount = 0;
    this.player.phaseCooldown = 0;
    this.player.phaseTimer = 0;
    this.player.invulnerableTimer = 0;
    this.player.tetherHitCooldown = 0;
    this.player.knockY = 0;
    this.player.cryoSlowTimer = 0;
    this.player.speedMultiplier = skinCfg.speedMult || 1.0;
    this.player.shootCooldown = 60;
    this.player.isStationary = false;
    this.player.stationaryTimer = 0;
    this.player.upgrades = {
      laser: 1,
      fireRate: 1,
      missiles: 0,
      drones: 0,
      emp: 0,
      shield: 0, // Kalkan geliştirmesiyle veya sandıktan sonradan açılır
      magnet: 1,
      tesla: 0,
      hull: 0,
      wingman: 0
    };
    this.player.wingmen = [];

    // Pilot Seçimi & Yetenek Durumu
    const arch = this.activeArchetype || 'interceptor';
    this.player.fireRateBonus = (arch === 'interceptor') ? 1.15 : 1.0;
    this.player.pilotId = arch;
    const pilotCfg = this.pilots[arch] || this.pilots.interceptor;
    this.player.abilityCooldownMax = pilotCfg.cooldown;
    this.player.abilityCooldown = 0; // Başlangıçta yetenek hazır!
    this.player.titanShieldTimer = 0;

    // Kalıcı Hangar Yoldaş Drone Başlatması (Sadece oyuncu hangardan donandıysa devreye girer)
    const eqDroneId = this.equippedDroneId || localStorage.getItem('neon_equipped_drone');
    const eqDroneLvl = (eqDroneId && this.droneLevels && this.droneLevels[eqDroneId]) || 1;
    if (eqDroneId && this.hangarDrones && this.hangarDrones[eqDroneId]) {
      this.companionDrone = {
        id: eqDroneId,
        level: Math.max(1, eqDroneLvl),
        cfg: this.hangarDrones[eqDroneId],
        angle: 0,
        shootTimer: 0,
        x: this.player.x - 48,
        y: this.player.y + 15
      };
    } else {
      this.companionDrone = null;
    }

    if ((this.player.upgrades.wingman || 0) > 0) {
      this.syncWingmen();
    }

    // Gemi Pasif Yeteneği
    this.player.skinPassive = this.currentSkinId;

    // Mastery Tree Bonuslarını Uygula
    if (this.masteryTree) {
      // Offense Dalı
      const mOffDmg = (this.masteryTree.offense_dmg || 0) * 0.05;
      if (mOffDmg > 0) this.player.damageMultiplier *= (1 + mOffDmg);

      const mOffRate = (this.masteryTree.offense_firerate || 0) * 0.04;
      if (mOffRate > 0) this.player.fireRateBonus = (this.player.fireRateBonus || 1.0) * (1 + mOffRate);

      const mOffCrit = (this.masteryTree.offense_crit || 0) * 0.03;
      if (mOffCrit > 0) this.player.critChance = (this.player.critChance || 0.05) + mOffCrit;

      if ((this.masteryTree.offense_ultimate || 0) > 0) {
        this.player.reactorChargeMult = (this.player.reactorChargeMult || 1.0) * (1 + this.masteryTree.offense_ultimate * 0.10);
        this.player.feverCharge = Math.min(100, (this.player.feverCharge || 0) + this.masteryTree.offense_ultimate * 15);
      }

      // Defense Dalı
      const mDefHp = (this.masteryTree.defense_hull || 0) * 20;
      if (mDefHp > 0) {
        this.player.maxHp += mDefHp;
        this.player.hp = this.player.maxHp;
      }
      const mDefShield = (this.masteryTree.defense_shield || 0) * 15 + (this.masteryTree.startShield || 0) * 8;
      if (mDefShield > 0) {
        this.player.maxShield += mDefShield;
      }

      // Tactics Dalı
      this.player.magnetRange += (this.masteryTree.tactics_magnet || 0) * 25 + (this.masteryTree.magnet || 0) * 10;
      const mCryBonus = (this.masteryTree.tactics_crystals || 0) * 0.12 + (this.masteryTree.crystalBonus || 0) * 0.10;
      if (mCryBonus > 0) this.player.crystalMultiplier = (this.player.crystalMultiplier || 1.0) * (1 + mCryBonus);
    }

    if (arch === 'interceptor') {
      this.player.speedMultiplier = (this.player.speedMultiplier || 1.0) * 1.12;
    } else if (arch === 'dreadnought') {
      this.player.maxShield += 25;
      this.player.maxHp += 15;
      this.player.hp = this.player.maxHp;
    } else if (arch === 'technician') {
      this.player.upgrades.drones = 0;
      this.player.magnetRange += 45;
      this.player.crystalMultiplier *= 1.20;
    }

    // Kalıcı Atölye (Tech Tree) & Mastery Reroll Bonusları
    this.player.damageMultiplier = (1 + (tech.damageBoost || 0) * TECH_WORKSHOP_CONFIG.damageBoost.perLevelMult) * (skinCfg.dmgMult || 1.0);
    this.player.reactorChargeMult = (this.player.reactorChargeMult || 1.0) * (1 + (tech.reactorCharge || 0) * TECH_WORKSHOP_CONFIG.reactorCharge.perLevelMult);
    this.player.rerollCount = 1 + (tech.rerollCount || 0) + (this.masteryTree ? ((this.masteryTree.tactics_reroll || 0) + (this.masteryTree.rerollStart || 0)) : 0);

    // Gemi Yıldız Yükseltmesi (★1 to ★5 Ascension Bonusları)
    const shipStars = this.getShipStars(this.currentSkinId);
    const starBonus = 1 + (shipStars - 1) * 0.10;
    this.player.damageMultiplier *= starBonus;
    this.player.maxShield = Math.round(this.player.maxShield * starBonus);
    this.player.maxHp = Math.round(this.player.maxHp * starBonus);
    this.player.hp = this.player.maxHp;
    this.player.speedMultiplier = (this.player.speedMultiplier || 1.0) * starBonus;

    // Kuantum Aşırı Yükleme Ustalığı (Tech Tree Infinite Overclock Lv.1-999)
    const ocDmg = (tech.overclock_damage || 0) * 0.03;
    const ocDef = (tech.overclock_defense || 0) * 0.03;
    const ocCry = (tech.overclock_crystals || 0) * 0.05;
    if (ocDmg > 0) this.player.damageMultiplier *= (1 + ocDmg);
    if (ocDef > 0) {
      this.player.maxShield = Math.round(this.player.maxShield * (1 + ocDef));
      this.player.maxHp = Math.round(this.player.maxHp * (1 + ocDef));
      this.player.hp = this.player.maxHp;
    }
    if (ocCry > 0) this.player.crystalMultiplier = (this.player.crystalMultiplier || 1.0) * (1 + ocCry);

    // Eklenti Yuvaları (Ship Augments)
    const eqAugments = this.getEquippedAugments();
    const augList = Object.values(eqAugments).filter(Boolean);
    this.player.equippedAugments = eqAugments;
    this.player.hasLastStandUnlocked = Boolean(
      augList.includes('reactive_last_stand') ||
      (this.masteryTree && (this.masteryTree.defense_barrier || 0) > 0)
    );

    if (augList.includes('overcharge_barrel')) {
      this.player.fireRateBonus = (this.player.fireRateBonus || 1.0) * 1.35;
    }
    if (augList.includes('blood_harvester')) {
      this.player.maxShield = Math.max(0, Math.round(this.player.maxShield * 0.5));
      this.player.shield = Math.min(this.player.shield, this.player.maxShield);
      this.player.killHarvestCounter = 0;
    }
    if (augList.includes('warp_thruster')) {
      this.player.speedMultiplier = (this.player.speedMultiplier || 1.0) * 1.20;
    }
    if (augList.includes('hyper_magnet_core')) {
      this.player.magnetRange += 35;
    }
    this.player.grazePhaseCounter = 0;

    // İlk Kez Oynayan Yeni Pilotlar için 12 Saniyelik Hyper-Start Overdrive
    const flightCount = (this.pilotStats && this.pilotStats.totalFlights) || parseInt(localStorage.getItem('neon_games_played') || '0', 10);
    if (flightCount === 0) {
      this.player.overchargeTimer = 720;
      sounds.playWarpDrive();
      vibrate.heavy();
      this.particles.spawnFloatingText(this.player.x, this.player.y - 45, t('ftue_overdrive_active'), '#00f0ff', 20);
    }

    // Günün Mutasyonu Modu Kural Enjeksiyonu
    if (this.currentMode === 'mutator') {
      const mut = this.getDailyMutator();
      this.activeMutator = mut;
      if (mut.playerDmg) this.player.damageMultiplier *= mut.playerDmg;
      if (mut.oneHp) {
        this.player.maxHp = 1;
        this.player.hp = 1;
        this.player.maxShield = 0;
        this.player.shield = 0;
      }
      if (mut.crystalMult) this.player.crystalMultiplier *= mut.crystalMult;
      if (mut.bossFreq) {
        this.nextStormBossTime = mut.bossFreq;
      }
      this.flashEventBanner(`${mut.name}: ${mut.desc}`, 'threat', 3800);
      sounds.playBossAlarm();
      vibrate.heavy();
    } else {
      this.activeMutator = null;
    }

    // Taktiksel Mühimmat & Sarf Malzemesi Takviyelerini Uygula (Pre-Flight Boosters)
    const bOverdrive = parseInt(localStorage.getItem('neon_boost_overdrive') || '0', 10);
    if (bOverdrive > 0) {
      this.player.feverCharge = 50;
      localStorage.setItem('neon_boost_overdrive', (bOverdrive - 1).toString());
      this.particles.spawnFloatingText(this.player.x, this.player.y - 45, t('float_boost_battery'), '#ffd700', 16);
    }
    const bReroll = parseInt(localStorage.getItem('neon_boost_rerolls') || '0', 10);
    if (bReroll > 0) {
      this.player.rerollCount = (this.player.rerollCount || 0) + 2;
      localStorage.setItem('neon_boost_rerolls', (bReroll - 1).toString());
      this.particles.spawnFloatingText(this.player.x, this.player.y - 65, t('float_boost_reroll'), '#38bdf8', 16);
    }
    const bCrystal = parseInt(localStorage.getItem('neon_boost_crystal') || '0', 10);
    if (bCrystal > 0) {
      this.player.crystalBoosterActive = true;
      localStorage.setItem('neon_boost_crystal', (bCrystal - 1).toString());
      this.particles.spawnFloatingText(this.player.x, this.player.y - 85, t('float_boost_radar'), '#bf5af2', 16);
    }
    const bDamage = parseInt(localStorage.getItem('neon_boost_damage') || '0', 10);
    if (bDamage > 0) {
      this.player.damageMultiplier = (this.player.damageMultiplier || 1.0) * 1.25;
      localStorage.setItem('neon_boost_damage', (bDamage - 1).toString());
      this.particles.spawnFloatingText(this.player.x, this.player.y - 105, '[BOOST] +%25 PLAZMA HASARI!', '#ff0055', 16);
    }
    const bMagnet = parseInt(localStorage.getItem('neon_boost_magnet') || '0', 10);
    if (bMagnet > 0) {
      this.player.magnetRange = (this.player.magnetRange || 90) * 1.8;
      localStorage.setItem('neon_boost_magnet', (bMagnet - 1).toString());
      this.particles.spawnFloatingText(this.player.x, this.player.y - 125, t('float_boost_vacuum'), '#a855f7', 16);
    }
    const bShield = parseInt(localStorage.getItem('neon_boost_shield') || '0', 10);
    if (bShield > 0) {
      this.player.maxShield += 30;
      this.player.shield = Math.max(this.player.shield, 30);
      localStorage.setItem('neon_boost_shield', (bShield - 1).toString());
      this.particles.spawnFloatingText(this.player.x, this.player.y - 25, t('float_boost_shield'), '#00f0ff', 16);
    }

    // Sinerjiler & Adrenalin
    this.player.synergies = {
      overloadReactor: false,
      apexWiper: false,
      crystalShrapnel: false
    };
    this.player.crystalShrapnelCount = 0;
    this.player.adrenalineTimer = 0;

    // Aşırı Yükleme Protokolü (Torment / Heat Mode)
    this.waveSpeedBonus = this.isOverloadProtocol ? 1.25 : 1.0;
    if (this.isOverloadProtocol) {
      this.player.crystalMultiplier *= 1.5;
    }

    if (bossWarningOverlay) bossWarningOverlay.classList.add('hidden');
    this.bossWarningTimer = 0;
    this.player.evolutions = {
      vortexLaser: false,
      clusterMissiles: false,
      ionStorm: false,
      nanoBastion: false,
      cryoBlaster: false,
      orbitalSaws: false,
      supernova: false,
      doomsdayMatrix: false,
      hyperSaber: false,
      voidDrones: false
    };
    this.supernovaOrbs = [];
    this.supernovaWells = [];
    this.supernovaTimer = 0;
    this.matrixChargeTimer = 0;
    this.tetheredEnemies = [];
    this.droneOverdriveTimer = 0;
    this.player.ionStormTimer = 0;
    this.temporalSlowTimer = 0;
    this.currentAnomaly = null;
    this.currentMiniQuest = this.generateMiniQuest();
    this.nextMiniQuestTimer = 8;

    if (ultimateBtnContainer) ultimateBtnContainer.classList.remove('hidden');
    if (btnUltimate) btnUltimate.classList.remove('ready');
    if (merchantModal) merchantModal.classList.add('hidden');

    this.launching = false;
    if (startScreen) startScreen.classList.remove('launching');

    this.playerBullets = [];
    this.homingMissiles = [];
    this.enemies = [];
    this.dominoQueue = [];
    this.enemyProjectiles = [];

    const resume = this.pendingResume;
    this.pendingResume = null;
    if (resume && resume.hp > 0) {
      this.gameTime = resume.gameTime || 0;
      this.wave = resume.wave || 1;
      if (resume.sector) {
        this.currentSectorId = resume.sector;
        Enemy.currentSector = resume.sector;
        this.particles.setSector(resume.sector, this.width, this.height);
      }
      this.player.hp = Math.min(resume.hp, resume.maxHp || resume.hp);
      if (resume.maxHp) this.player.maxHp = resume.maxHp;
      this.player.shield = resume.shield || 0;
      if (resume.maxShield) this.player.maxShield = resume.maxShield;
      this.player.level = resume.level || 1;
      this.player.xp = resume.xp || 0;
      this.player.nextXp = resume.nextXp || this.player.nextXp;
      this.player.score = resume.score || 0;
      this.player.feverCharge = resume.feverCharge || 0;
      if (typeof resume.lastStandUsed === 'boolean') this.player.lastStandUsed = resume.lastStandUsed;
      if (typeof resume.phoenixUsed === 'boolean') this.player.phoenixUsed = resume.phoenixUsed;
      this.revivesUsed = resume.revivesUsed || 0;
      this.bossesDefeated = resume.bossesDefeated || 0;
      this.elitesKilled = resume.elitesKilled || 0;
      if (resume.upgrades) this.player.upgrades = { ...this.player.upgrades, ...resume.upgrades };
      if (resume.evolutions) this.player.evolutions = { ...this.player.evolutions, ...resume.evolutions };
      this.crystalsEarnedThisRun = resume.crystalsEarned || 0;
      this.openingHooksLeft = 0;
      this.openingHookGap = 0;
      this.runInMemory = true;
      this.nextMeteorHookTime = (resume.gameTime || 0) + 70;
      this.writeSuspendSnapshot();
    } else {
      this.openingHooksLeft = 3;
      this.openingHookGap = 0;
      this.spawnOpeningMeteorCluster(1);
      this.nextMeteorHookTime = 0;
    }

    this.gems = [];
    gemPool.releaseAll();
    PoolManager.releaseAll();
    this.powerups = [];
    this.luckyChests = [];
    this.pendingChestRewards = [];
    if (this.chestVfx && this.chestVfx.active) {
      this.chestVfx.reset();
    }
    this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 240);
    if (luckyChestModal) luckyChestModal.classList.add('hidden');
    this.telegraphs = [];
    this.activeBeams = [];
    const hasBonusShield = this.bonusShield || localStorage.getItem('neon_bonus_shield') === '1';
    if (hasBonusShield) {
      this.player.shield = this.player.maxShield;
      this.bonusShield = false;
      localStorage.removeItem('neon_bonus_shield');
      this.particles.spawnShockwave(this.player.x, this.player.y, '#38bdf8', 160);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 35, 'KALKAN TAKVİYESİ AKTİF!', '#38bdf8', 16);
    }
    const hasBonusOverdrive = this.bonusOverdrive || localStorage.getItem('neon_bonus_overdrive') === '1';
    if (hasBonusOverdrive) {
      this.bonusOverdrive = false;
      localStorage.removeItem('neon_bonus_overdrive');
      this.player.isFever = true;
      this.player.feverTimer = 480; // 8 tam saniye gerçek Overdrive gücü
      this.player.overchargeTimer = 480;
      this.player.feverCharge = 100;
      sounds.playWarpDrive();
      sounds.playJackpot();
      vibrate.heavy();
      this.particles.triggerFlash('#c084fc', 0.6);
      this.particles.spawnShockwave(this.player.x, this.player.y, '#c084fc', 280);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 48, 'ÇARKTAN SÜPER OVERDRIVE AKTİF!', '#c084fc', 20);
    }
    if (this.pendingLaunchBonusToast) {
      this.particles.spawnFloatingText(this.player.x, this.player.y - 50, this.pendingLaunchBonusToast, '#05ffa1', 20);
      this.showToast(this.pendingLaunchBonusToast, '#05ffa1');
      this.pendingLaunchBonusToast = null;
    }
    this.vortices = [];
    this.fireZones = [];
    this.slowMoTimer = 0;
    this.isMerchantActive = false;
    this.modalTransition = null;
    this.resumeRampTimer = 0;
    this.whiteFlash = 0;
    this.activeEvent = null;
    this.nextEventTime = 45;
    this.currentBoss = null;
    this.introBossDefeated = false;
    this.introBossWarningTriggered = false;
    this.firstBossDefeated = false;
    this.bossDefeatedCount = 0;
    this.bossTimer = 0;
    this.intermissionEvents = {
      goldRush: false,
      merchantVisit: false,
      swarmStrike: false,
      cruiserRaid: false,
      hazardCore: false,
      eliteDuel: false
    };

    if (!this.isTestFlight) {
      if (!this.pilotStats) this.pilotStats = this.loadPilotStats();
      this.pilotStats.totalFlights++;
      this.savePilotStats();
    }

    startScreen.classList.add('hidden');
    if (gameoverModal) {
      gameoverModal.classList.remove('modal-exit-fast');
      gameoverModal.classList.add('hidden');
    }
    levelModal.classList.add('hidden');
    if (levelSelectModal) levelSelectModal.classList.add('hidden');
    if (levelCompleteModal) levelCompleteModal.classList.add('hidden');
    if (luckyChestModal) luckyChestModal.classList.add('hidden');
    if (pauseModal) pauseModal.classList.add('hidden');
    if (hangarModal) hangarModal.classList.add('hidden');
    if (missionsModal) missionsModal.classList.add('hidden');
    if (statsModal) statsModal.classList.add('hidden');
    if (eventBanner) eventBanner.classList.add('hidden');
    hud.classList.remove('hidden');
    bossBarContainer.classList.add('hidden');
    const overloadBadge = document.getElementById('overload-badge');
    if (overloadBadge) {
      if (this.isOverloadProtocol) overloadBadge.classList.remove('hidden');
      else overloadBadge.classList.add('hidden');
    }

    this._hudHpPct = -1;
    this._hudShieldPct = -1;
    this._hudLvl = -1;
    this._hudScore = -1;
    this.updateHUD();
    this.updateStatusBarsOnly();
  }

  updateStatusBarsOnly() {
    const hpPercent = Math.max(0, (this.player.hp / this.player.maxHp) * 100);
    if (Math.abs((this._hudHpPct || 0) - hpPercent) > 0.4) {
      this._hudHpPct = hpPercent;
      hpBarFill.style.width = `${hpPercent}%`;
    }
    const shieldPercent = Math.max(0, (this.player.shield / this.player.maxShield) * 100);
    if (Math.abs((this._hudShieldPct || 0) - shieldPercent) > 0.4) {
      this._hudShieldPct = shieldPercent;
      shieldBarFill.style.width = `${shieldPercent}%`;
    }
  }

  
  // === SÜTUN 1: KOZMİK ESERLER (RELIC DRAFTING) SİSTEMİ ===
  triggerRelicDraft() {
    if (!this.player) return;
    if (!this.player.activeRelics) this.player.activeRelics = {};

    const choices = getRandomRelicChoices(this.player.activeRelics, 3);
    if (!choices || choices.length === 0) return;

    this.state = 'RELIC_DRAFT';
    if (sounds.setPauseFilter) sounds.setPauseFilter(true);

    if (!relicModal || !relicCardsContainer) return;
    relicCardsContainer.innerHTML = '';

    choices.forEach((relic, idx) => {
      const card = document.createElement('div');
      card.className = `upgrade-item-card relic-item-card tier-${relic.tier}`;
      card.style.setProperty('--card-color', relic.color || '#00f0ff');
      card.style.animation = `jackpotCardPop 0.42s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 0.08}s both`;

      const tierTag = relic.tier === 'cosmic' ? 'epic-tag' : (relic.tier === 'legendary' ? 'evolution-tag' : 'rare-tag');
      const iconSvg = getPixelIconSvg(relic.icon, 'lg') || getPixelIconSvg('energy', 'lg');

      card.innerHTML = `
        <div class="card-art-box" style="color: ${relic.color};">
          ${iconSvg}
        </div>
        <div class="card-content">
          <div class="card-header-row">
            <span class="card-title">${t(relic.nameKey)}</span>
            <span class="card-level-badge ${tierTag}">${relic.tier.toUpperCase()}</span>
          </div>
          <div class="card-desc">${t(relic.descKey)}</div>
        </div>
      `;

      card.addEventListener('click', () => {
        if (performance.now() < (this.modalInputLockUntil || 0)) return;
        this.modalInputLockUntil = performance.now() + 200;

        sounds.playRelicAcquire();
        vibrate.success();

        const allCards = relicCardsContainer.querySelectorAll('.relic-item-card');
        allCards.forEach(c => { if (c !== card) c.style.opacity = '0.25'; });
        card.style.transform = 'scale(0.92)';

        this.acquireRelic(relic);

        setTimeout(() => {
          relicModal.classList.add('hidden');
          if (sounds.setPauseFilter) sounds.setPauseFilter(false);
          this.startSmoothResume(6);
          this.updateHUD();
        }, 180);
      });

      relicCardsContainer.appendChild(card);
    });

    relicModal.classList.remove('hidden');
  }

  acquireRelic(relic) {
    if (!this.player.activeRelics) this.player.activeRelics = {};
    this.player.activeRelics[relic.id] = true;
    this.recordDiscoveredRelic(relic.id);

    if (relic.id === 'titan_bulkhead') {
      this.player.maxHp += 40;
      this.player.hp += 40;
    } else if (relic.id === 'hyper_thrusters') {
      this.player.speedMultiplier = (this.player.speedMultiplier || 1.0) * 1.25;
    } else if (relic.id === 'glass_annihilator') {
      this.player.damageMultiplier = (this.player.damageMultiplier || 1.0) * 1.45;
      this.player.maxHp = Math.round(this.player.maxHp * 0.7);
      this.player.hp = Math.min(this.player.hp, this.player.maxHp);
    } else if (relic.id === 'astral_harvester') {
      this.player.magnetRange = Math.round(this.player.magnetRange * 1.5);
      this.player.crystalMultiplier = (this.player.crystalMultiplier || 1.0) * 1.25;
    }

    this.particles.spawnShockwave(this.player.x, this.player.y, relic.color || '#00f0ff', 240);
    this.particles.spawnFloatingText(this.player.x, this.player.y - 45, t(relic.nameKey), relic.color || '#00f0ff', 18);
    this.flashEventBanner(t(relic.nameKey), 'info');
    this.updateRelicsHUD();
  }

  updateRelicsHUD() {
    if (!hudRelicsStrip || !this.player || !this.player.activeRelics) return;
    const relicKeys = Object.keys(this.player.activeRelics);
    const sig = relicKeys.sort().join('|');
    if (this._hudRelicsSig === sig) return;
    this._hudRelicsSig = sig;

    hudRelicsStrip.innerHTML = '';
    relicKeys.forEach(relicId => {
      const relic = COSMIC_RELICS.find(r => r.id === relicId);
      if (!relic) return;
      const tierBadge = document.createElement('div');
      tierBadge.className = `hud-relic-badge tier-${relic.tier}`;
      tierBadge.title = `${t(relic.nameKey)}: ${t(relic.descKey)}`;
      tierBadge.innerHTML = getPixelIconSvg(relic.icon, 'xs') || getPixelIconSvg('energy', 'xs');
      hudRelicsStrip.appendChild(tierBadge);
    });
  }

  spawnGrazeMines(x, y) {
    for (let m = -1; m <= 1; m += 2) {
      this.playerBullets.push({
        x: x + m * 24,
        y: y - 10,
        vx: m * 1.6,
        vy: -1.8,
        damage: 35,
        color: '#ffbe0b',
        radius: 7,
        isMine: true,
        penetrations: 0,
        pierce: 0
      });
    }
  }

  spawnFlankingSquad() {
    const fromLeft = Math.random() < 0.5;
    const spawnX = fromLeft ? -25 : this.width + 25;
    const dirX = fromLeft ? 1 : -1;
    const speed = 1.8 * (this.waveSpeedBonus || 1.0);
    for (let i = 0; i < 3; i++) {
      const e = new Enemy(spawnX - dirX * (i * 32), this.height * 0.25 + (i * 24), 'scout', this.waveMultiplier || 1.0, speed);
      e.isSideFlanker = true;
      e.speedX = dirX * speed;
      e.speedY = 0.6;
      this.enemies.push(e);
    }
  }

  spawnLowerSweep() {
    const fromLeft = Math.random() < 0.5;
    const spawnX = fromLeft ? 40 : this.width - 40;
    const e = new Enemy(spawnX, this.height + 25, 'scout', (this.waveMultiplier || 1.0) * 1.2, 1.5 * (this.waveSpeedBonus || 1.0));
    e.isLowerSweep = true;
    e.speedY = -2.2;
    e.sweepDir = fromLeft ? 1 : -1;
    this.enemies.push(e);
  }

  updateHUD() {
    if (this._hudLvl !== this.player.level) {
      this._hudLvl = this.player.level;
      levelBadge.textContent = `LVL ${this.player.level}`;
    }
    if (this._hudScore !== this.player.score) {
      this._hudScore = this.player.score;
      if (scoreDisplay) scoreDisplay.textContent = this.player.score.toLocaleString();

      if (hudRecordTarget) {
        const best = this.initialHighScore || this.highScores[this.currentMode] || 0;
        if (this.isNewRecordSet || (best > 0 && this.player.score > best)) {
          if (!this.isNewRecordSet && best > 0 && this.player.score > best) {
            this.isNewRecordSet = true;
            this.particles.spawnFloatingText(this.player.x, this.player.y - 45, t('record_broken_banner'), '#ffd700', 20);
            this.particles.triggerFlash('#ffd700', 0.25);
            sounds.playCrit();
            vibrate.success();
            if (recordBadge) recordBadge.classList.remove('hidden');
          }
          hudRecordTarget.textContent = t('hud_record_new');
          hudRecordTarget.className = 'hud-record-target broken';
        } else if (best > 0) {
          const diff = best - this.player.score;
          hudRecordTarget.textContent = `${t('hud_record_gap', { n: best.toLocaleString() })} (-${diff.toLocaleString()})`;
          hudRecordTarget.className = 'hud-record-target';
        } else {
          hudRecordTarget.textContent = t('hud_first_flight');
          hudRecordTarget.className = 'hud-record-target';
        }
      }
    }

    const xpPercent = Math.min(100, (this.player.xp / this.player.nextXp) * 100);
    if (Math.abs((this._hudXpPct || 0) - xpPercent) > 0.5) {
      this._hudXpPct = xpPercent;
      xpBarFill.style.width = `${xpPercent}%`;
    }

    this.updateStatusBarsOnly();

    const sec = SECTORS[this.currentSectorId] || SECTORS.void;
    const waveKey = `${this.currentMode}_${this.wave}_${this.selectedLevel}`;
    if (this._hudWaveKey !== waveKey) {
      this._hudWaveKey = waveKey;
      if (this.currentMode === 'storm') {
        const stormTpl = t('hud_storm_wave') || 'STORM W.{n} • {sub}';
        waveDisplay.textContent = stormTpl.replace('{n}', this.wave).replace('{sub}', sec.subtitle || '');
        if (levelHudDisplay) levelHudDisplay.textContent = t('mode_storm_title') || 'STORM';
      } else {
        const stageTpl = t('hud_stage_sector') || 'STAGE {n} • {sub}';
        waveDisplay.textContent = stageTpl.replace('{n}', this.selectedLevel).replace('{sub}', sec.subtitle || '');
        const shortTpl = t('hud_stage_short') || 'S.{n}';
        if (levelHudDisplay) levelHudDisplay.textContent = shortTpl.replace('{n}', this.selectedLevel);
      }
      waveDisplay.style.borderColor = sec.color;
      waveDisplay.style.color = sec.color;
    }

    const mins = Math.floor(this.gameTime / 60).toString().padStart(2, '0');
    const secs = (this.gameTime % 60).toString().padStart(2, '0');
    const timeStr = `${mins}:${secs}`;
    if (this._hudTimeStr !== timeStr) {
      this._hudTimeStr = timeStr;
      timerDisplay.textContent = timeStr;
    }

    if (comboDisplay) {
      if (this.comboCount > 1) {
        comboDisplay.classList.remove('hidden');
        if (this._hudCombo !== this.comboCount) {
          this._hudCombo = this.comboCount;
          comboDisplay.textContent = `${this.comboCount}x`;
        }
      } else if (!comboDisplay.classList.contains('hidden')) {
        comboDisplay.classList.add('hidden');
        this._hudCombo = 0;
      }
    }

    if (this.currentBoss && !this.currentBoss.toRemove) {
      bossBarContainer.classList.remove('hidden');
      const bossPercent = Math.max(0, (this.currentBoss.hp / this.currentBoss.maxHp) * 100);
      bossBarFill.style.width = `${bossPercent}%`;
      const titleEl = bossBarContainer.querySelector('.boss-title');
      const bInfo = Enemy.getBossInfo(this.currentBoss.type);
      if (this.currentBoss.isEnraged || this.currentBoss.phase === 2) {
        bossBarFill.style.background = 'linear-gradient(90deg, #ff1744, #ffd700)';
        bossBarFill.style.boxShadow = '0 0 10px rgba(255, 23, 68, 0.7)';
        if (titleEl) titleEl.textContent = t('boss_phase_2', { name: bInfo.name });
      } else {
        bossBarFill.style.background = `linear-gradient(90deg, ${bInfo.color}, #bf5af2)`;
        bossBarFill.style.boxShadow = 'none';
        if (titleEl) titleEl.textContent = t('boss_phase_1', { name: bInfo.name });
      }
    } else {
      bossBarContainer.classList.add('hidden');
    }

    // Aktif Nihai Güç (Ultimate) Butonu Şarj Göstergesi (Dairesel Dolum)
    if (ultimateChargeFill) {
      const chargePct = Math.min(100, this.player.feverCharge || 0);
      if (Math.abs((this._hudChargePct || 0) - chargePct) > 0.5) {
        this._hudChargePct = chargePct;
        const deg = chargePct * 3.6;
        ultimateChargeFill.style.background = `conic-gradient(from -90deg, rgba(0, 240, 255, 0.6) ${deg}deg, transparent ${deg}deg)`;
      }
      if (chargePct >= 100 && !this.player.isFever) {
        if (btnUltimate && !btnUltimate.classList.contains('ready')) {
          btnUltimate.classList.add('ready');
          sounds.playUltimateReady();
          vibrate.success();
          if (ultimateLabel) ultimateLabel.textContent = t('hud_ready');
        }
      } else if (btnUltimate && btnUltimate.classList.contains('ready') && !this.player.isFever) {
        btnUltimate.classList.remove('ready');
        if (ultimateLabel) ultimateLabel.textContent = t('hud_ultimate');
      }
    }

    // Aktif Pilot Yeteneği Butonu & Bekleme Süresi Göstergesi (Dairesel Dolum)
    if (btnAbility) {
      const pilotId = this.player.pilotId || this.activeArchetype || 'interceptor';
      if (pilotId === 'interceptor') {
        btnAbility.classList.add('hidden');
      } else if (abilityCooldownFill) {
        btnAbility.classList.remove('hidden');
        const cd = Math.max(0, this.player.abilityCooldown || 0);
        const maxCd = this.player.abilityCooldownMax || 1200;
        const cdPct = (cd / maxCd) * 100;
        const cdDeg = cdPct * 3.6;
        abilityCooldownFill.style.background = `conic-gradient(from -90deg, rgba(0, 0, 0, 0.75) ${cdDeg}deg, transparent ${cdDeg}deg)`;

        const pCfg = this.pilots[pilotId] || this.pilots.interceptor;
        if (abilityIcon && pCfg.icon && abilityIcon.dataset.pilotId !== pilotId) {
          abilityIcon.innerHTML = pCfg.icon;
          abilityIcon.dataset.pilotId = pilotId;
        }

        if (cd <= 0) {
          if (!btnAbility.classList.contains('ready')) {
            btnAbility.classList.add('ready');
            sounds.playLaser();
            vibrate.light();
          }
          if (abilityLabel) {
            const abilityKey = pilotId === 'dreadnought' ? 'pilot_titan_ability' : pilotId === 'technician' ? 'pilot_nova_ability' : 'pilot_vega_ability';
            abilityLabel.textContent = t(abilityKey);
          }
        } else {
          if (btnAbility.classList.contains('ready')) {
            btnAbility.classList.remove('ready');
          }
          if (abilityLabel) abilityLabel.textContent = `${Math.ceil(cd / 60)}s`;
        }
      }
    }

    this.updateHudWeaponsStrip();
    this.updateModalVitals();
  }

  getUpgradeSvg(id) {
    const P = 'viewBox="0 0 32 32" width="100%" height="100%" style="shape-rendering:crispEdges;display:block;"';
    switch (id) {
      case 'laser':
        // Plazma Lazeri: İkiz lazer emitörü, mavi/cyan enerji çekirdeği ve odaklama kristalleri
        return `<svg ${P}>
          <rect width="32" height="32" fill="#070b19"/>
          <!-- Emitör gövdesi -->
          <rect x="8" y="14" width="6" height="15" fill="#1e293b"/>
          <rect x="18" y="14" width="6" height="15" fill="#1e293b"/>
          <rect x="10" y="16" width="2" height="11" fill="#334155"/>
          <rect x="20" y="16" width="2" height="11" fill="#334155"/>
          <rect x="13" y="21" width="6" height="8" fill="#0f172a"/>
          <!-- Güç kabloları -->
          <rect x="7" y="23" width="18" height="2" fill="#0284c7"/>
          <!-- Plazma Odaklama Ağzı -->
          <rect x="9" y="10" width="4" height="4" fill="#0ea5e9"/>
          <rect x="19" y="10" width="4" height="4" fill="#0ea5e9"/>
          <!-- Lazer Işınları -->
          <rect x="10" y="2" width="2" height="8" fill="#38bdf8"/>
          <rect x="11" y="1" width="1" height="9" fill="#ffffff"/>
          <rect x="20" y="2" width="2" height="8" fill="#38bdf8"/>
          <rect x="21" y="1" width="1" height="9" fill="#ffffff"/>
          <!-- Işık Saçılması / Flare -->
          <rect x="9" y="1" width="4" height="2" fill="#bae6fd"/>
          <rect x="19" y="1" width="4" height="2" fill="#bae6fd"/>
        </svg>`;

      case 'fireRate':
        // Hızlandırıcı / Aşırı Yükleme: Retro turbo takometre & şimşek aşırı voltajı
        return `<svg ${P}>
          <rect width="32" height="32" fill="#160e03"/>
          <!-- Dış turbo çemberi -->
          <rect x="8" y="4" width="16" height="2" fill="#d97706"/>
          <rect x="8" y="26" width="16" height="2" fill="#d97706"/>
          <rect x="4" y="8" width="2" height="16" fill="#d97706"/>
          <rect x="26" y="8" width="2" height="16" fill="#d97706"/>
          <rect x="6" y="6" width="2" height="2" fill="#f59e0b"/>
          <rect x="24" y="6" width="2" height="2" fill="#f59e0b"/>
          <rect x="6" y="24" width="2" height="2" fill="#f59e0b"/>
          <rect x="24" y="24" width="2" height="2" fill="#f59e0b"/>
          <!-- İç zemin -->
          <rect x="8" y="8" width="16" height="16" fill="#291603"/>
          <!-- Hız Şimşeği / Volt -->
          <polygon points="18,5 11,16 16,16 13,27 23,14 17,14" fill="#fbbf24"/>
          <polygon points="17,8 13,15 16,15 14,23 20,15 17,15" fill="#ffffff"/>
        </svg>`;

      case 'missiles':
        // Güdümlü Mikro-Füze: Kırmızı savaş başlığı, kanatlar ve turbo itki dumanı
        return `<svg ${P}>
          <rect width="32" height="32" fill="#1c0a04"/>
          <!-- Hedefleme radarı kılavuzları -->
          <rect x="15" y="2" width="2" height="4" fill="#ef4444"/>
          <rect x="15" y="26" width="2" height="4" fill="#ef4444"/>
          <rect x="2" y="15" width="4" height="2" fill="#ef4444"/>
          <rect x="26" y="15" width="4" height="2" fill="#ef4444"/>
          <!-- Füze gövdesi -->
          <rect x="14" y="5" width="4" height="3" fill="#dc2626"/>
          <rect x="15" y="4" width="2" height="1" fill="#f87171"/>
          <rect x="13" y="8" width="6" height="12" fill="#cbd5e1"/>
          <rect x="15" y="8" width="2" height="12" fill="#f8fafc"/>
          <!-- Kanatçıklar -->
          <rect x="10" y="16" width="3" height="5" fill="#ea580c"/>
          <rect x="19" y="16" width="3" height="5" fill="#ea580c"/>
          <rect x="9" y="19" width="1" height="3" fill="#c2410c"/>
          <rect x="22" y="19" width="1" height="3" fill="#c2410c"/>
          <!-- Alev / İtki Püskürmesi -->
          <rect x="14" y="20" width="4" height="3" fill="#f97316"/>
          <rect x="15" y="23" width="2" height="4" fill="#fde047"/>
          <rect x="15" y="27" width="2" height="2" fill="#ffffff"/>
        </svg>`;

      case 'tesla':
        // Tesla Bobini: Yüksek voltaj kulesi ve zikzak elektrik boşalması
        return `<svg ${P}>
          <rect width="32" height="32" fill="#04121e"/>
          <!-- Bobin tabanı ve kafesi -->
          <rect x="9" y="24" width="14" height="5" fill="#1e293b"/>
          <rect x="11" y="22" width="10" height="2" fill="#334155"/>
          <rect x="13" y="13" width="6" height="9" fill="#0284c7"/>
          <rect x="12" y="14" width="8" height="2" fill="#38bdf8"/>
          <rect x="12" y="17" width="8" height="2" fill="#38bdf8"/>
          <rect x="12" y="20" width="8" height="2" fill="#38bdf8"/>
          <!-- Tepe Küresi (Toroid) -->
          <rect x="10" y="8" width="12" height="5" fill="#0ea5e9"/>
          <rect x="12" y="7" width="8" height="7" fill="#38bdf8"/>
          <rect x="14" y="9" width="4" height="3" fill="#ffffff"/>
          <!-- Elektrik Arkları / Kıvılcımlar -->
          <rect x="5" y="5" width="4" height="2" fill="#7dd3fc"/>
          <rect x="7" y="7" width="3" height="3" fill="#38bdf8"/>
          <rect x="23" y="5" width="4" height="2" fill="#7dd3fc"/>
          <rect x="22" y="7" width="3" height="3" fill="#38bdf8"/>
          <rect x="3" y="11" width="3" height="2" fill="#bae6fd"/>
          <rect x="26" y="11" width="3" height="2" fill="#bae6fd"/>
        </svg>`;

      case 'drones':
        // Koruyucu Savunma Dronu: Dört yönlü iticili minyatür askeri uydu
        return `<svg ${P}>
          <rect width="32" height="32" fill="#03160e"/>
          <!-- Yörünge izi -->
          <rect x="4" y="15" width="24" height="2" fill="#064e3b"/>
          <!-- Drone Gövdesi -->
          <rect x="11" y="11" width="10" height="10" fill="#0f172a"/>
          <rect x="12" y="12" width="8" height="8" fill="#059669"/>
          <!-- Sensör Gözü -->
          <rect x="14" y="14" width="4" height="4" fill="#34d399"/>
          <rect x="15" y="15" width="2" height="2" fill="#ffffff"/>
          <!-- Güneş Panelleri / Kanatlar -->
          <rect x="4" y="13" width="6" height="6" fill="#10b981"/>
          <rect x="5" y="14" width="4" height="4" fill="#a7f3d0"/>
          <rect x="22" y="13" width="6" height="6" fill="#10b981"/>
          <rect x="23" y="14" width="4" height="4" fill="#a7f3d0"/>
          <!-- Lazer Koruma Emitörü -->
          <rect x="15" y="8" width="2" height="3" fill="#6ee7b7"/>
          <rect x="15" y="21" width="2" height="3" fill="#6ee7b7"/>
        </svg>`;

      case 'emp':
        // EMP Şok Bombası: Neon patlama halkası ve iyon çekirdeği
        return `<svg ${P}>
          <rect width="32" height="32" fill="#1a0410"/>
          <!-- Dış şok dalga pikselleri -->
          <rect x="14" y="2" width="4" height="2" fill="#e11d48"/>
          <rect x="14" y="28" width="4" height="2" fill="#e11d48"/>
          <rect x="2" y="14" width="2" height="4" fill="#e11d48"/>
          <rect x="28" y="14" width="2" height="4" fill="#e11d48"/>
          <rect x="6" y="6" width="3" height="3" fill="#f43f5e"/>
          <rect x="23" y="6" width="3" height="3" fill="#f43f5e"/>
          <rect x="6" y="23" width="3" height="3" fill="#f43f5e"/>
          <rect x="23" y="23" width="3" height="3" fill="#f43f5e"/>
          <!-- Reaktör Çekirdeği -->
          <rect x="10" y="10" width="12" height="12" fill="#881337"/>
          <rect x="12" y="12" width="8" height="8" fill="#fb7185"/>
          <rect x="14" y="14" width="4" height="4" fill="#ffffff"/>
        </svg>`;

      case 'shield':
        // Enerji Kalkanı: Neon mavi siber kalkan amblemi ve parıltı
        return `<svg ${P}>
          <rect width="32" height="32" fill="#03121c"/>
          <!-- Kalkan Silueti -->
          <rect x="8" y="5" width="16" height="3" fill="#0284c7"/>
          <rect x="6" y="8" width="20" height="10" fill="#0369a1"/>
          <rect x="8" y="18" width="16" height="4" fill="#0284c7"/>
          <rect x="10" y="22" width="12" height="3" fill="#0284c7"/>
          <rect x="12" y="25" width="8" height="3" fill="#0284c7"/>
          <rect x="14" y="28" width="4" height="2" fill="#0284c7"/>
          <!-- Parlayan İç Katman -->
          <rect x="10" y="8" width="12" height="8" fill="#38bdf8"/>
          <rect x="12" y="16" width="8" height="4" fill="#38bdf8"/>
          <rect x="14" y="20" width="4" height="3" fill="#38bdf8"/>
          <!-- Merkez Güç Kristali -->
          <rect x="14" y="10" width="4" height="5" fill="#ffffff"/>
        </svg>`;

      case 'magnet':
        // Kuantum Çekici / Çekim Alanı: Kırmızı-mavi kutuplu retro mıknatıs & yerçekimi dalgaları
        return `<svg ${P}>
          <rect width="32" height="32" fill="#13081e"/>
          <!-- U-Mıknatıs Gövdesi -->
          <rect x="7" y="6" width="5" height="15" fill="#7e22ce"/>
          <rect x="20" y="6" width="5" height="15" fill="#7e22ce"/>
          <rect x="7" y="20" width="18" height="6" fill="#6b21a8"/>
          <rect x="12" y="16" width="8" height="6" fill="#13081e"/>
          <!-- Kutuplar: Kuzey (Kırmızı) ve Güney (Mavi) -->
          <rect x="7" y="5" width="5" height="5" fill="#ef4444"/>
          <rect x="20" y="5" width="5" height="5" fill="#38bdf8"/>
          <!-- Manyetik Çekim Kristalleri -->
          <rect x="15" y="7" width="2" height="2" fill="#a855f7"/>
          <rect x="14" y="10" width="4" height="4" fill="#c084fc"/>
          <rect x="15" y="11" width="2" height="2" fill="#ffffff"/>
        </svg>`;

      case 'hull':
        // Nanit Gövde: Yeşil tıbbi zırh plakası ve tamir nanobotları
        return `<svg ${P}>
          <rect width="32" height="32" fill="#031a10"/>
          <!-- Zırh Plakası -->
          <rect x="5" y="5" width="22" height="22" fill="#064e3b"/>
          <rect x="6" y="6" width="20" height="20" fill="#047857"/>
          <!-- Köşe Takviyeleri (Civata/Perçin) -->
          <rect x="7" y="7" width="2" height="2" fill="#a7f3d0"/>
          <rect x="23" y="7" width="2" height="2" fill="#a7f3d0"/>
          <rect x="7" y="23" width="2" height="2" fill="#a7f3d0"/>
          <rect x="23" y="23" width="2" height="2" fill="#a7f3d0"/>
          <!-- Nanit Onarım Artısı (Cross) -->
          <rect x="13" y="9" width="6" height="14" fill="#10b981"/>
          <rect x="9" y="13" width="14" height="6" fill="#10b981"/>
          <rect x="14" y="10" width="4" height="12" fill="#ffffff"/>
          <rect x="10" y="14" width="12" height="4" fill="#ffffff"/>
        </svg>`;

      case 'wingman':
        // Mikro Klon (Pet / Wingman): Yanımızda uçan minyatür müttefik savaş uçağı
        return `<svg ${P}>
          <rect width="32" height="32" fill="#04121f"/>
          <!-- Büyük Ana Uçak Silueti (Arka plan / Sol taraf) -->
          <polygon points="12,5 17,17 14,24 8,24 5,17" fill="#0369a1"/>
          <!-- Parlayan Minyatür Klon Pet Uçak (Sağ / Yan Taraf) -->
          <polygon points="22,7 26,17 24,25 18,25 16,17" fill="#0284c7"/>
          <polygon points="22,10 25,18 22,23 19,18" fill="#00f0ff"/>
          <!-- Pet Uçak Kokpit -->
          <rect x="21" y="13" width="2" height="4" fill="#ffffff"/>
          <!-- Pet İtki Plazma Alevi -->
          <polygon points="19,25 22,29 24,25" fill="#38bdf8"/>
          <!-- İleri Çıkan Plazma Lazer Işını -->
          <rect x="21" y="2" width="2" height="4" fill="#fef08a"/>
          <circle cx="22" cy="1" r="1.5" fill="#ffffff"/>
        </svg>`;

      case 'evo_vortex':
      case 'vortex':
        // Vortex Karadelik Lazeri: Mor girdap & kara delik ufku
        return `<svg ${P}>
          <rect width="32" height="32" fill="#15021e"/>
          <!-- Girdap kolları -->
          <rect x="10" y="4" width="12" height="2" fill="#d946ef"/>
          <rect x="22" y="6" width="4" height="6" fill="#d946ef"/>
          <rect x="26" y="12" width="2" height="8" fill="#c026d3"/>
          <rect x="22" y="20" width="4" height="6" fill="#d946ef"/>
          <rect x="10" y="26" width="12" height="2" fill="#d946ef"/>
          <rect x="6" y="20" width="4" height="6" fill="#c026d3"/>
          <rect x="4" y="12" width="2" height="8" fill="#d946ef"/>
          <rect x="6" y="6" width="4" height="6" fill="#c026d3"/>
          <!-- Olay Ufku & Karadelik Çekirdeği -->
          <rect x="10" y="10" width="12" height="12" fill="#fae8ff"/>
          <rect x="11" y="11" width="10" height="10" fill="#86198f"/>
          <rect x="13" y="13" width="6" height="6" fill="#000000"/>
        </svg>`;

      case 'evo_cluster':
      case 'cluster':
        // Nükleer Sürü Füzesi: Altın/Sarı mikro savaş başlıkları kümesi
        return `<svg ${P}>
          <rect width="32" height="32" fill="#1f1002"/>
          <!-- 3x Mini Nükleer Savaş Başlığı -->
          <!-- Orta füze -->
          <rect x="14" y="3" width="4" height="4" fill="#eab308"/>
          <rect x="15" y="2" width="2" height="1" fill="#ffffff"/>
          <rect x="13" y="7" width="6" height="10" fill="#78350f"/>
          <!-- Sol füze -->
          <rect x="6" y="9" width="4" height="4" fill="#f59e0b"/>
          <rect x="5" y="13" width="6" height="9" fill="#78350f"/>
          <!-- Sağ füze -->
          <rect x="22" y="9" width="4" height="4" fill="#f59e0b"/>
          <rect x="21" y="13" width="6" height="9" fill="#78350f"/>
          <!-- Atomik İkaz Deseni -->
          <rect x="14" y="9" width="4" height="2" fill="#000000"/>
          <rect x="14" y="12" width="4" height="2" fill="#000000"/>
          <!-- Roket Alevleri -->
          <rect x="7" y="22" width="2" height="5" fill="#f97316"/>
          <rect x="15" y="17" width="2" height="8" fill="#ef4444"/>
          <rect x="23" y="22" width="2" height="5" fill="#f97316"/>
        </svg>`;

      case 'evo_ion_storm':
      case 'ion_storm':
        // Tesla İyon Fırtınası: Şimşekli gök gürültüsü bulutu ve mavi arklar
        return `<svg ${P}>
          <rect width="32" height="32" fill="#051424"/>
          <!-- İyonlaşmış Fırtına Bulutu -->
          <rect x="8" y="7" width="16" height="7" fill="#1e293b"/>
          <rect x="6" y="9" width="20" height="7" fill="#334155"/>
          <rect x="9" y="6" width="7" height="3" fill="#64748b"/>
          <rect x="17" y="5" width="6" height="4" fill="#94a3b8"/>
          <!-- Çift İyon Yıldırımı -->
          <polygon points="14,13 10,21 15,21 12,28 19,18 15,18" fill="#38bdf8"/>
          <polygon points="21,14 18,20 22,20 19,27 25,18 22,18" fill="#fde047"/>
          <rect x="13" y="15" width="1" height="4" fill="#ffffff"/>
        </svg>`;

      case 'evo_bastion':
      case 'evo_nano_bastion':
      case 'bastion':
        // Orbital Bastion Halkası: Dörtlü kalkan kalesi ve zümrüt bariyer
        return `<svg ${P}>
          <rect width="32" height="32" fill="#021a14"/>
          <!-- Bastion Enerji Halkası -->
          <rect x="8" y="4" width="16" height="2" fill="#05ffa1"/>
          <rect x="8" y="26" width="16" height="2" fill="#05ffa1"/>
          <rect x="4" y="8" width="2" height="16" fill="#05ffa1"/>
          <rect x="26" y="8" width="2" height="16" fill="#05ffa1"/>
          <!-- 4 Köşe Uydu Kaleleri -->
          <rect x="5" y="5" width="4" height="4" fill="#10b981"/>
          <rect x="23" y="5" width="4" height="4" fill="#10b981"/>
          <rect x="5" y="23" width="4" height="4" fill="#10b981"/>
          <rect x="23" y="23" width="4" height="4" fill="#10b981"/>
          <!-- Merkez Bastion Çekirdeği -->
          <rect x="12" y="12" width="8" height="8" fill="#0f172a"/>
          <rect x="13" y="13" width="6" height="6" fill="#34d399"/>
          <rect x="15" y="15" width="2" height="2" fill="#ffffff"/>
        </svg>`;

      case 'evo_cryo':
      case 'cryo':
        // Mutlak Sıfır Kriyo-Blaster: Buz kristali / kar tanesi buz silahı
        return `<svg ${P}>
          <rect width="32" height="32" fill="#031624"/>
          <!-- Kriyo Kristali Kollar (Kar Tanesi) -->
          <rect x="15" y="4" width="2" height="24" fill="#38bdf8"/>
          <rect x="4" y="15" width="24" height="2" fill="#38bdf8"/>
          <rect x="9" y="9" width="3" height="3" fill="#0ea5e9"/>
          <rect x="20" y="9" width="3" height="3" fill="#0ea5e9"/>
          <rect x="9" y="20" width="3" height="3" fill="#0ea5e9"/>
          <rect x="20" y="20" width="3" height="3" fill="#0ea5e9"/>
          <!-- Buz Çekirdeği -->
          <rect x="13" y="13" width="6" height="6" fill="#e0f2fe"/>
          <rect x="14" y="14" width="4" height="4" fill="#ffffff"/>
        </svg>`;

      case 'evo_saws':
      case 'saws':
        // Plazma Testereleri: Dönen dişli turuncu/kırmızı testere bıçağı
        return `<svg ${P}>
          <rect width="32" height="32" fill="#200a02"/>
          <!-- Dış Testere Dişleri -->
          <polygon points="16,3 19,8 24,5 23,10 28,10 25,14 29,17 24,19 27,24 22,23 22,28 18,25 15,29 14,24 9,27 10,22 5,22 8,18 4,15 9,13 6,8 11,9 11,4 15,7" fill="#ea580c"/>
          <!-- İç Plaka -->
          <circle cx="16" cy="16" r="7" fill="#f97316"/>
          <!-- Merkez Yuva -->
          <circle cx="16" cy="16" r="3" fill="#ffedd5"/>
        </svg>`;

      case 'evo_supernova':
      case 'supernova':
        // Süpernova Çekirdeği: Kızıl dev patlaması, alev tacı & pulsasyon
        return `<svg ${P}>
          <rect width="32" height="32" fill="#240502"/>
          <!-- Taç Işınları -->
          <rect x="15" y="1" width="2" height="6" fill="#f59e0b"/>
          <rect x="15" y="25" width="2" height="6" fill="#f59e0b"/>
          <rect x="1" y="15" width="6" height="2" fill="#f59e0b"/>
          <rect x="25" y="15" width="6" height="2" fill="#f59e0b"/>
          <rect x="5" y="5" width="4" height="4" fill="#ea580c"/>
          <rect x="23" y="5" width="4" height="4" fill="#ea580c"/>
          <rect x="5" y="23" width="4" height="4" fill="#ea580c"/>
          <rect x="23" y="23" width="4" height="4" fill="#ea580c"/>
          <!-- Süpernova Yıldız Çekirdeği -->
          <rect x="9" y="9" width="14" height="14" fill="#dc2626"/>
          <rect x="11" y="11" width="10" height="10" fill="#f97316"/>
          <rect x="13" y="13" width="6" height="6" fill="#fef08a"/>
          <rect x="15" y="15" width="2" height="2" fill="#ffffff"/>
        </svg>`;

      case 'evo_matrix':
      case 'matrix':
        // Kıyamet Tesla Matrisi: Mor piramit & siber rezonans üçgeni
        return `<svg ${P}>
          <rect width="32" height="32" fill="#180424"/>
          <!-- Dış Matris Hatları -->
          <polygon points="16,4 28,26 4,26" fill="none" stroke="#a855f7" stroke-width="2"/>
          <!-- İç Matris Kristali -->
          <polygon points="16,9 25,24 7,24" fill="#581c87"/>
          <!-- Düğümler (Nodes) -->
          <rect x="14" y="4" width="4" height="4" fill="#e9d5ff"/>
          <rect x="2" y="24" width="4" height="4" fill="#e9d5ff"/>
          <rect x="26" y="24" width="4" height="4" fill="#e9d5ff"/>
          <!-- Kıyamet Gözü / Ark -->
          <rect x="14" y="16" width="4" height="4" fill="#38bdf8"/>
          <rect x="15" y="17" width="2" height="2" fill="#ffffff"/>
        </svg>`;

      case 'evo_hyper_plasma':
      case 'evo_hyper_saber':
      case 'hyper_plasma':
        // Aşırı Yüklemeli Plazma: Yeşil hiper plazma enerjisi ve çift namlu
        return `<svg ${P}>
          <rect width="32" height="32" fill="#021a10"/>
          <!-- Hiper Silah Kasası -->
          <rect x="10" y="16" width="12" height="12" fill="#0f172a"/>
          <!-- Çift Hiper Namlu -->
          <rect x="9" y="8" width="4" height="10" fill="#059669"/>
          <rect x="19" y="8" width="4" height="10" fill="#059669"/>
          <!-- Parlayan Yeşil Plazma Alevi -->
          <rect x="9" y="2" width="4" height="6" fill="#10b981"/>
          <rect x="10" y="1" width="2" height="7" fill="#6ee7b7"/>
          <rect x="19" y="2" width="4" height="6" fill="#10b981"/>
          <rect x="20" y="1" width="2" height="7" fill="#6ee7b7"/>
          <!-- Aşırı Yükleme Reaktörü -->
          <rect x="13" y="19" width="6" height="6" fill="#34d399"/>
          <rect x="15" y="21" width="2" height="2" fill="#ffffff"/>
        </svg>`;

      case 'evo_void_drones':
      case 'void_drones':
        // Vakum Avcı Dronları: Altın rengi harvester ve karadelik emicisi
        return `<svg ${P}>
          <rect width="32" height="32" fill="#1c1602"/>
          <!-- Altın Yörünge -->
          <circle cx="16" cy="16" r="11" fill="none" stroke="#ca8a04" stroke-width="2"/>
          <!-- 3 Harvester Dronu -->
          <rect x="14" y="2" width="4" height="4" fill="#eab308"/>
          <rect x="4" y="20" width="4" height="4" fill="#eab308"/>
          <rect x="24" y="20" width="4" height="4" fill="#eab308"/>
          <!-- Vakum Çekirdeği -->
          <rect x="13" y="13" width="6" height="6" fill="#000000"/>
          <rect x="14" y="14" width="4" height="4" fill="#a855f7"/>
          <rect x="15" y="15" width="2" height="2" fill="#ffffff"/>
        </svg>`;

      case 'overload_reactor':
        // Aşırı Yükleme Reaktörü (Sinerji)
        return `<svg ${P}>
          <rect width="32" height="32" fill="#190426"/>
          <rect x="6" y="6" width="20" height="20" fill="#3b0764"/>
          <rect x="8" y="8" width="16" height="16" fill="#7e22ce"/>
          <rect x="11" y="11" width="10" height="10" fill="#a855f7"/>
          <rect x="13" y="13" width="6" height="6" fill="#ffffff"/>
          <rect x="15" y="2" width="2" height="4" fill="#c084fc"/>
          <rect x="15" y="26" width="2" height="4" fill="#c084fc"/>
          <rect x="2" y="15" width="4" height="2" fill="#c084fc"/>
          <rect x="26" y="15" width="4" height="2" fill="#c084fc"/>
        </svg>`;

      case 'apex_overdrive':
      case 'apex_wiper':
        // Apex Overdrive (Sinerji)
        return `<svg ${P}>
          <rect width="32" height="32" fill="#240410"/>
          <polygon points="16,3 27,27 5,27" fill="#be123c"/>
          <polygon points="16,8 24,24 8,24" fill="#f43f5e"/>
          <polygon points="16,13 21,22 11,22" fill="#ffffff"/>
        </svg>`;

      case 'power_core':
        // Güç Çekirdeği: Altın-amber plazma reaktör çekirdeği (+%12 Hasar)
        return `<svg ${P}>
          <rect width="32" height="32" fill="#1c1303"/>
          <circle cx="16" cy="16" r="11" fill="#b45309"/>
          <circle cx="16" cy="16" r="8" fill="#f59e0b"/>
          <circle cx="16" cy="16" r="5" fill="#fef08a"/>
          <circle cx="16" cy="16" r="2.5" fill="#ffffff"/>
          <rect x="15" y="2" width="2" height="4" fill="#fbbf24"/>
          <rect x="15" y="26" width="2" height="4" fill="#fbbf24"/>
          <rect x="2" y="15" width="4" height="2" fill="#fbbf24"/>
          <rect x="26" y="15" width="4" height="2" fill="#fbbf24"/>
        </svg>`;

      case 'cooldown_cooler':
        // Kriyo Soğutucu: Neon cyan kriyojenik fan/soğutma kanatları (+%8 Seri Atış)
        return `<svg ${P}>
          <rect width="32" height="32" fill="#041824"/>
          <rect x="5" y="5" width="22" height="22" rx="3" fill="#0369a1"/>
          <rect x="8" y="8" width="16" height="16" rx="2" fill="#0284c7"/>
          <polygon points="16,9 18,14 23,16 18,18 16,23 14,18 9,16 14,14" fill="#38bdf8"/>
          <circle cx="16" cy="16" r="3" fill="#ffffff"/>
        </svg>`;

      case 'crystal_shrapnel':
        // Kristal Şarapneli (Sinerji)
        return `<svg ${P}>
          <rect width="32" height="32" fill="#021a14"/>
          <polygon points="16,4 26,12 21,27 11,27 6,12" fill="#059669"/>
          <polygon points="16,8 23,14 19,24 13,24 9,14" fill="#34d399"/>
          <rect x="14" y="13" width="4" height="6" fill="#ffffff"/>
        </svg>`;

      case 'corrupted_overdrive':
      case 'corrupted_glass_cannon':
      case 'corrupted_hyper_magnet':
        return `<svg ${P}>
          <rect width="32" height="32" fill="#1f0518"/>
          <polygon points="16,2 29,16 16,30 3,16" fill="#9f1239"/>
          <polygon points="16,6 25,16 16,26 7,16" fill="#ff0055"/>
          <rect x="14" y="10" width="4" height="7" fill="#ffffff"/>
          <rect x="14" y="19" width="4" height="3" fill="#ffbe0b"/>
        </svg>`;

      case 'bonus_heal':
        return `<svg ${P}>
          <rect width="32" height="32" fill="#031a10"/>
          <rect x="6" y="6" width="20" height="20" rx="3" fill="#047857"/>
          <rect x="13" y="9" width="6" height="14" fill="#ffffff"/>
          <rect x="9" y="13" width="14" height="6" fill="#ffffff"/>
        </svg>`;

      case 'bonus_crystals':
        return `<svg ${P}>
          <rect width="32" height="32" fill="#1c1602"/>
          <polygon points="16,4 27,13 22,27 10,27 5,13" fill="#eab308"/>
          <polygon points="16,8 23,15 19,24 13,24 9,15" fill="#fef08a"/>
          <circle cx="16" cy="16" r="3" fill="#ffffff"/>
        </svg>`;

      case 'bonus_overdrive':
        return `<svg ${P}>
          <rect width="32" height="32" fill="#180424"/>
          <polygon points="16,3 20,12 30,12 22,18 25,28 16,22 7,28 10,18 2,12 12,12" fill="#a855f7"/>
          <polygon points="16,7 19,14 26,14 20,19 22,25 16,21 10,25 12,19 6,14 13,14" fill="#ffffff"/>
        </svg>`;

      default:
        return `<svg ${P}><rect width="32" height="32" fill="#0f172a"/><circle cx="16" cy="16" r="8" fill="#00f0ff"/></svg>`;
    }
  }

  // === DENGELİ LEVEL VE XP GELİŞİM EĞRİSİ ===
  // Kullanıcı Tasarım Kriterleri:
  // - Seviye 1->2 (8 XP) ve 2->3 (16 XP): Hızlı, akıcı ve teşvik edici başlangıç (ilk build temelleri atılır)
  // Roguelite XP İlerleme Eğrisi (XP_CURVE):
  // - Seviye 1->2 (8 XP): Açılış 2 meteor/avcı taşıyla ilk 6-8 saniyede anında ilk seçim
  // - Seviye 2->3 (15 XP), Seviye 3->4 (23 XP): Akıcı, doyurucu ve ödüllendirici kadans
  // - İkinci dereceden quadratik eğri: level-up akışı hiçbir zaman tıkanmaz
  getNextLevelXp(level) {
    return XP_CURVE.calcLevelXp(level);
  }

  // Derinlik / İlerleme Çarpanı: Dalga, Sektör, Süre ve Bölüme göre düşmanların XP çıktısını dengeli biçimde artırır
  getProgressionXpMultiplier() {
    const waveBonus = Math.max(0, (this.wave - 1) * 0.15);
    const timeBonus = Math.min(1.2, Math.floor((this.gameTime || 0) / 60) * 0.12);
    let sectorBonus = 0;
    if (this.currentSectorId === 'magma') sectorBonus = 0.25;
    else if (this.currentSectorId === 'toxic') sectorBonus = 0.55;
    else if (this.currentSectorId === 'quantum') sectorBonus = 0.90;
    let levelBonus = 0;
    if (this.currentMode === 'classic') {
      levelBonus = Math.max(0, (this.selectedLevel - 1) * 0.04);
    }
    const baseMult = 1 + waveBonus + timeBonus + sectorBonus + levelBonus;
    return (this.activeMutator && this.activeMutator.xpMult) ? baseMult * this.activeMutator.xpMult : baseMult;
  }

  getStackedLevelCount() {
    if (!this.player) return 0;
    let tempXp = this.player.xp;
    let tempLvl = this.player.level;
    let count = 0;
    let nextCost = this.player.nextXp;
    while (tempXp >= nextCost && nextCost > 0) {
      count++;
      tempXp -= nextCost;
      tempLvl++;
      nextCost = this.getNextLevelXp(tempLvl);
    }
    return count;
  }

  // Merkezi Seviye Atlama Kontrolü (Grace timer ve yığılmış seviye koruması)
  checkLevelUp() {
    if (this.state !== 'PLAYING' || this.modalTransition || this.isMerchantActive || this._pendingVictory || this.isTestFlight) return;
    if (this.levelUpGraceTimer > 0) {
      this.levelUpGraceTimer--;
      return;
    }
    if (this.player.xp >= this.player.nextXp) {
      this.player.xp -= this.player.nextXp;
      this.player.level++;
      this.player.nextXp = this.getNextLevelXp(this.player.level);

      // Seviye atlama epik görsel & ses efektleri
      this.screenShake = 6;
      this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 220);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 32, t('float_level_up'), '#00f0ff', 16);
      sounds.playLevelUp();
      vibrate.success();
      this.updateHUD();
      this.startModalTransition('LEVEL_UP', 9);
    }
  }

  // Seviye Seçim Modalını Kapatıp Oyunu Devam Ettir (Birikmiş XP varsa akıcı oto-çözüm veya muharebe molası verir)
  closeLevelModalAndResume() {
    if (this.autoSynergyEnabled && this.player.xp >= this.player.nextXp) {
      // Oto-sinerji aktifse birikmiş seviyeleri modal döngüsüne sokmadan akıcı biçimde uygular
      while (this.player.xp >= this.player.nextXp) {
        this.player.xp -= this.player.nextXp;
        this.player.level++;
        this.player.nextXp = this.getNextLevelXp(this.player.level);
        const nextBest = this.getBestAvailableUpgrade();
        if (nextBest) {
          this.applyUpgradeEffect(nextBest.id);
        }
      }
      sounds.playLevelUp();
      this.updateHUD();
    } else if (this.player.xp >= this.player.nextXp) {
      // Birikmiş XP varsa oyuncuyu peş peşe 2-3 modalda kilitlemek yerine 2.5 sn (150 kare) kesintisiz muharebe penceresi ver
      this.levelUpGraceTimer = 150;
    }
    levelModal.classList.add('hidden');
    if (sounds.setPauseFilter) sounds.setPauseFilter(false);
    if (this.isMerchantActive || (merchantModal && !merchantModal.classList.contains('hidden'))) {
      this.state = 'MERCHANT';
      this.updateHUD();
      return;
    }
    this.startSmoothResume(6);
    this.updateHUD();
  }

  // Tekil Kristal Toplama Yardımcısı (Oyuncu & Dronelar için kusursuz senkronizasyon)
  collectGem(gem, sourceX = this.player.x, sourceY = this.player.y) {
    this.gemStreak = ((this.frames - (this.lastGemFrame || 0)) < 36) ? Math.min(16, (this.gemStreak || 0) + 1) : 0;
    this.lastGemFrame = this.frames;
    sounds.playCrystalPop(this.gemStreak);
    if (this.gemStreak > 0 && this.gemStreak % 4 === 0) {
      vibrate.light();
    }
    EventBus.emit('CRYSTAL_COLLECTED', { gem, streak: this.gemStreak });

    // Kalıcı Kristal Ekonomisi Dengesi (XP ile Kalıcı Para Birimi Ayrıldı):
    // XP seviye atlamak için gem.value olarak aynen verilir, kalıcı kristal ise değerli ve dengeli kazanılır!
    const rawGain = gem.value >= 15 ? 5 : (gem.value >= 8 ? 3 : (gem.value >= 3 ? 2 : 1));
    const crystalGain = Math.max(1, Math.round(rawGain * (this.player.crystalMultiplier || 1)));
    const baseTreeXp = 1 + ((this.masteryTree && this.masteryTree.xpBonus) ? this.masteryTree.xpBonus * 0.08 : 0);
    let xpMult = baseTreeXp * ((this.activeMutator && this.activeMutator.xpMult) ? this.activeMutator.xpMult : 1.0);
    if (this.hasEquippedAugment('hyper_magnet_core')) {
      xpMult *= 1.40;
    }

    this.player.xp += gem.value * xpMult;
    this.player.score += gem.value * 10;
    if (!this.isTestFlight) {
      this.totalCrystals += crystalGain;
      this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + crystalGain;
      if (this.pilotStats) {
        this.pilotStats.lifetimeCrystals = (this.pilotStats.lifetimeCrystals || 0) + crystalGain;
      }
    }

    if (this.frames % 120 === 0) {
      localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    }
    this.updateCrystalsDisplay();
    this.updateMissionProgress('collect_crystals', crystalGain);
    this.updateMiniQuestProgress('crystals', crystalGain);
    this.particles.spawnExplosion(sourceX, sourceY, gem.color || '#00f0ff', 3, 1.2);

    // Crystal Shrapnel Sinerjisi (Her 7 kristalde bir güdümlü kristal füzesi fırlar)
    if (this.player.synergies && this.player.synergies.crystalShrapnel) {
      this.player.crystalShrapnelCount = (this.player.crystalShrapnelCount || 0) + 1;
      if (this.player.crystalShrapnelCount >= 7) {
        this.player.crystalShrapnelCount = 0;
        sounds.playLaser();
        this.particles.spawnShockwave(this.player.x, this.player.y, '#05ffa1', 45);
        this.homingMissiles.push({
          x: this.player.x,
          y: this.player.y - 12,
          vx: (Math.random() - 0.5) * 4,
          vy: -7,
          speed: 11,
          damage: 28 * (this.player.damageMultiplier || 1),
          isCluster: false,
          life: 180,
          state: 'active',
          delay: 0,
          targetX: 0,
          targetY: 0
        });
      }
    }

    // Fever / Overdrive Şarjı (Ultimate dengesi)
    if (!this.player.isFever) {
      const stormBonus = this.currentMode === 'storm' ? 1.2 : 1.0;
      this.player.feverCharge = Math.min(100, (this.player.feverCharge || 0) + gem.value * 0.10 * stormBonus);
      if (this.player.feverCharge >= 100) {
        if (btnUltimate && !btnUltimate.classList.contains('ready')) {
          btnUltimate.classList.add('ready');
          sounds.playUltimateReady();
          vibrate.success();
          if (ultimateLabel) ultimateLabel.textContent = t('hud_ready');
          this.particles.spawnShockwave(this.player.x, this.player.y, '#ffbe0b', 75);
        }
      }
    }
  }

  // Düşman Türü ve İlerleme Derinliğine Göre Kalibre Edilmiş XP / Kristal Ganimeti
  dropEnemyLoot(enemy) {
    if (enemy._droppedHazardGem) return;
    const mult = this.getProgressionXpMultiplier();

    // 1. Açılış Meteor Kümesi (Opening Cluster):
    if (enemy.isOpeningCluster) {
      if (enemy.isCoreBomb) {
        // Çekirdek bomba: Seviye 2'ye (25 XP) doğru sağlam bir başlangıç ivmesi veren 8 XP kristali
        this.gems.push(new Gem(enemy.x, enemy.y, 8));
      } else if (enemy.type === 'asteroid_gold') {
        this.gems.push(new Gem(enemy.x, enemy.y, 2));
      } else if (enemy.type === 'asteroid_m') {
        this.gems.push(new Gem(enemy.x, enemy.y, 1));
      } else {
        if (Math.random() < 0.35) {
          this.gems.push(new Gem(enemy.x, enemy.y, 1));
        }
      }
      return;
    }

    // 2. Normal / İleri Düzey Düşmanlar & Bosslar:
    if (enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'))) {
      const isIntro = enemy.type === 'boss_vanguard';
      const gemCount = isIntro ? 6 : Math.min(8, 5 + (this.bossDefeatedCount || 1));
      const val = Math.max(3, Math.round(3 * mult));
      for (let k = 0; k < gemCount; k++) {
        this.gems.push(new Gem(
          enemy.x + (Math.random() * 40 - 20),
          enemy.y + (Math.random() * 40 - 20),
          val
        ));
      }
    } else if (enemy.type === 'cargo_freighter') {
      const val = Math.max(2, Math.round(2 * mult));
      for (let k = 0; k < 4; k++) {
        this.gems.push(new Gem(enemy.x + (Math.random() * 24 - 12), enemy.y + (Math.random() * 24 - 12), val));
      }
    } else if (enemy.type === 'elite_scout') {
      const val = Math.max(2, Math.round(2.2 * mult));
      for (let k = 0; k < 2; k++) {
        this.gems.push(new Gem(enemy.x + (Math.random() * 20 - 10), enemy.y + (Math.random() * 20 - 10), val));
      }
    } else if (enemy.isChampion) {
      const val = Math.max(2, Math.round(2 * mult));
      for (let k = 0; k < 2; k++) {
        this.gems.push(new Gem(enemy.x + (Math.random() * 16 - 8), enemy.y + (Math.random() * 16 - 8), val));
      }
    } else if (enemy.type === 'asteroid_gold') {
      const val = Math.max(2, Math.round(2 * mult));
      this.gems.push(new Gem(enemy.x, enemy.y, val));
    } else if (enemy.type === 'volatile_core') {
      const val = Math.max(2, Math.round(2 * mult));
      for (let k = 0; k < 2; k++) {
        this.gems.push(new Gem(enemy.x + (Math.random() * 20 - 10), enemy.y + (Math.random() * 20 - 10), val));
      }
    } else if (enemy.type === 'cruiser') {
      const val = Math.max(2, Math.round(2 * mult));
      this.gems.push(new Gem(enemy.x - 7, enemy.y, val));
      this.gems.push(new Gem(enemy.x + 7, enemy.y, val));
    } else if (enemy.type === 'shield_vanguard') {
      const val = Math.max(2, Math.round(2 * mult));
      this.gems.push(new Gem(enemy.x, enemy.y, val));
    } else if (enemy.type === 'tether_drone') {
      this.gems.push(new Gem(enemy.x, enemy.y, 1));
    } else if (enemy.type === 'asteroid_l') {
      this.gems.push(new Gem(enemy.x, enemy.y, 2));
    } else if (enemy.type === 'asteroid_m') {
      this.gems.push(new Gem(enemy.x, enemy.y, 1));
    } else if (enemy.type === 'asteroid_purple') {
      this.gems.push(new Gem(enemy.x, enemy.y, 2));
    } else if (enemy.type === 'asteroid_bomb') {
      this.gems.push(new Gem(enemy.x, enemy.y, 2));
    } else if (enemy.type === 'asteroid_cryo' || enemy.type === 'asteroid_vortex') {
      this.gems.push(new Gem(enemy.x, enemy.y, 2));
    } else if (enemy.type === 'asteroid_s') {
      if (Math.random() < 0.35) {
        this.gems.push(new Gem(enemy.x, enemy.y, 1));
      }
    } else if (enemy.type === 'scout') {
      this.gems.push(new Gem(enemy.x, enemy.y, 1));
    } else if (enemy.type === 'kamikaze' || enemy.type === 'dive_bomber') {
      const val = Math.max(3, Math.round(3 * mult));
      for (let k = 0; k < 2; k++) {
        this.gems.push(new Gem(enemy.x + (Math.random() * 16 - 8), enemy.y + (Math.random() * 16 - 8), val));
      }
    } else if (enemy.type === 'escort_fighter') {
      this.gems.push(new Gem(enemy.x, enemy.y, 1));
    } else if (enemy.isSwarmer || enemy.type === 'cosmic_swarmer' || enemy.type === 'swarmer') {
      if (Math.random() < 0.4) {
        this.gems.push(Gem.spawn(enemy.x, enemy.y, 1));
      }
    } else {
      this.gems.push(new Gem(enemy.x, enemy.y, 1));
    }
  }

  triggerLevelUp(immediate = false) {
    if (this._pendingVictory || this.deathPop > 0) return;
    if (!immediate && this.state === 'PLAYING') {
      this.startModalTransition('LEVEL_UP', 9);
      return;
    }
    this.state = 'LEVEL_UP';
    this.modalInputLockUntil = performance.now() + 60;
    if (this.cancelDrag) this.cancelDrag();
    if (this.player) {
      this.player.targetX = this.player.x;
      this.player.targetY = this.player.y;
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 75);
    }
    if (sounds.setPauseFilter) sounds.setPauseFilter(true);
    this.logEvent('level_up', { level: this.player.level, time: Math.round(this.gameTime), score: this.player.score });

    this.autoSynergyEnabled = localStorage.getItem('neon_auto_synergy') === '1';
    const autoSynBtn = document.getElementById('btn-auto-synergy-toggle');
    if (autoSynBtn) {
      autoSynBtn.classList.toggle('active', this.autoSynergyEnabled);
      autoSynBtn.setAttribute('aria-pressed', this.autoSynergyEnabled ? 'true' : 'false');
      if (!autoSynBtn._boundAutoSynergy) {
        autoSynBtn._boundAutoSynergy = true;
        autoSynBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          sounds.init();
          sounds.playCardSelect();
          this.autoSynergyEnabled = !this.autoSynergyEnabled;
          localStorage.setItem('neon_auto_synergy', this.autoSynergyEnabled ? '1' : '0');
          autoSynBtn.classList.toggle('active', this.autoSynergyEnabled);
          autoSynBtn.setAttribute('aria-pressed', this.autoSynergyEnabled ? 'true' : 'false');
        });
      }
    }

    // Evrim seçeneklerini kontrol et
    const evolutions = this.getAvailableEvolutions();

    const availableUpgrades = [
      {
        id: 'laser',
        name: t('upg_laser_name'),
        stat: this.player.upgrades.laser === 1 ? t('prev_dmg', { n: 25 }) : (this.player.upgrades.laser === 2 ? t('prev_twin') : (this.player.upgrades.laser === 3 ? t('prev_triple') : t('stat_spread'))),
        color: '#00f0ff',
        level: this.player.upgrades.laser,
        maxLevel: 5,
        desc: t('upg_laser_desc')
      },
      {
        id: 'fireRate',
        name: t('upg_fireRate_name'),
        stat: t('prev_firerate', { n: 12 }),
        color: '#ffbe0b',
        level: this.player.upgrades.fireRate,
        maxLevel: 5,
        desc: t('upg_fireRate_desc')
      },
      {
        id: 'missiles',
        name: t('upg_missiles_name'),
        stat: t('stat_missile'),
        color: '#ff5500',
        level: this.player.upgrades.missiles,
        maxLevel: 4,
        desc: t('upg_missiles_desc')
      },
      {
        id: 'tesla',
        name: t('upg_tesla_name'),
        stat: t('stat_tesla'),
        color: '#38bdf8',
        level: this.player.upgrades.tesla || 0,
        maxLevel: 4,
        desc: t('upg_tesla_desc')
      },
      {
        id: 'drones',
        name: t('upg_drones_name'),
        stat: (this.player.upgrades.drones === 0 ? t('prev_drone1') : (this.player.upgrades.drones === 1 ? t('prev_drone_net') : t('prev_drone3'))),
        color: '#05ffa1',
        level: this.player.upgrades.drones,
        maxLevel: 3,
        desc: t('upg_drones_desc')
      },
      {
        id: 'emp',
        name: t('upg_emp_name'),
        stat: t('stat_emp'),
        color: '#ff0055',
        level: this.player.upgrades.emp,
        maxLevel: 3,
        desc: t('upg_emp_desc')
      },
      {
        id: 'shield',
        name: t('upg_shield_name'),
        stat: t('stat_shield15'),
        color: '#00f0ff',
        level: this.player.upgrades.shield,
        maxLevel: 4,
        desc: t('upg_shield_desc')
      },
      {
        id: 'magnet',
        name: t('upg_magnet_name'),
        stat: t('stat_magnet'),
        color: '#a855f7',
        level: this.player.upgrades.magnet,
        maxLevel: 4,
        desc: t('upg_magnet_desc')
      },
      {
        id: 'hull',
        name: t('upg_hull_name'),
        stat: t('stat_hull'),
        color: '#10b981',
        level: this.player.upgrades.hull || 0,
        maxLevel: 4,
        desc: t('upg_hull_desc')
      },
      {
        id: 'wingman',
        name: t('upg_wingman_name'),
        stat: (this.player.upgrades.wingman === 0 ? t('stat_wing0') : (this.player.upgrades.wingman === 1 ? t('stat_wing1') : t('stat_wing2'))),
        color: '#00f0ff',
        level: this.player.upgrades.wingman || 0,
        maxLevel: 3,
        desc: t('upg_wingman_desc')
      },
      {
        id: 'overload_reactor',
        name: t('syn_overload_name'),
        stat: t('syn_overload_stat'),
        color: '#bf5af2',
        level: this.player.synergies && this.player.synergies.overloadReactor ? 1 : 0,
        maxLevel: 1,
        desc: t('syn_overload_desc')
      },
      {
        id: 'apex_overdrive',
        name: t('syn_apex_name'),
        stat: t('syn_apex_stat'),
        color: '#ff0055',
        level: this.player.synergies && (this.player.synergies.apexOverdrive || this.player.synergies.apexWiper) ? 1 : 0,
        maxLevel: 1,
        desc: t('syn_apex_desc')
      },
      {
        id: 'crystal_shrapnel',
        name: t('syn_shrapnel_name'),
        stat: t('syn_shrapnel_stat'),
        color: '#05ffa1',
        level: this.player.synergies && this.player.synergies.crystalShrapnel ? 1 : 0,
        maxLevel: 1,
        desc: t('syn_shrapnel_desc')
      },
      {
        id: 'power_core',
        name: t('upg_power_core_name'),
        stat: '+%12 HASAR',
        color: '#ffbe0b',
        level: this.player.upgrades.power_core || 0,
        maxLevel: 3,
        desc: t('upg_power_core_desc')
      },
      {
        id: 'cooldown_cooler',
        name: t('upg_cooldown_cooler_name'),
        stat: '+%8 SERİ ATIŞ',
        color: '#00f0ff',
        level: this.player.upgrades.cooldown_cooler || 0,
        maxLevel: 3,
        desc: t('upg_cooldown_cooler_desc')
      }
    ].filter(u => u.level < u.maxLevel);

    // Reroll (Yenileme) Butonu Kontrolü
    const btnReroll = document.getElementById('btn-reroll-cards');
    const rerollVal = document.getElementById('reroll-count-val');
    if (btnReroll && rerollVal) {
      rerollVal.textContent = (this.player.rerollCount || 0).toString();
      btnReroll.style.display = (this.player.rerollCount || 0) > 0 ? 'inline-block' : 'none';
    }

    const choices = [];
    if (evolutions.length > 0) {
      choices.push(evolutions[0]);
    }

    // Evrim Pity (Garanti Sinerji Eşi) Sistemi:
    // Eğer bir ana silah Lv4 veya Lv5 ise ve henüz sinerji ortağı alınmamışsa,
    // oyuncunun build'inin tıkanmasını önlemek için sinerji ortağı zorunlu olarak ilk seçeneklere enjekte edilir.
    const upg = this.player.upgrades;
    let guaranteedPartnerId = null;
    if ((upg.laser || 0) >= 4 && (upg.magnet || 0) < 1) guaranteedPartnerId = 'magnet';
    else if ((upg.missiles || 0) >= 4 && (upg.emp || 0) < 1) guaranteedPartnerId = 'emp';
    else if ((upg.tesla || 0) >= 4 && (upg.fireRate || 0) < 4) guaranteedPartnerId = 'fireRate';
    else if ((upg.drones || 0) >= 3 && (upg.shield || 0) < 4) guaranteedPartnerId = 'shield';

    if (guaranteedPartnerId && evolutions.length === 0) {
      const pIdx = availableUpgrades.findIndex(u => u.id === guaranteedPartnerId);
      if (pIdx >= 0) {
        const partnerItem = availableUpgrades.splice(pIdx, 1)[0];
        choices.push(partnerItem);
      }
    }

    // Akıllı Sinerji Ağırlıklandırması: Oyuncunun elindeki silaha uygun sinerji kartlarının çıkma şansı +%60 artar
    const synergyWeights = {};
    if ((upg.laser || 0) >= 1) { synergyWeights.magnet = (synergyWeights.magnet || 1) + 0.6; synergyWeights.shield = (synergyWeights.shield || 1) + 0.6; synergyWeights.power_core = (synergyWeights.power_core || 1) + 0.5; }
    if ((upg.missiles || 0) >= 1) { synergyWeights.emp = (synergyWeights.emp || 1) + 0.6; synergyWeights.tesla = (synergyWeights.tesla || 1) + 0.6; }
    if ((upg.tesla || 0) >= 1) { synergyWeights.fireRate = (synergyWeights.fireRate || 1) + 0.6; synergyWeights.emp = (synergyWeights.emp || 1) + 0.6; synergyWeights.missiles = (synergyWeights.missiles || 1) + 0.6; }
    if ((upg.shield || 0) >= 1) { synergyWeights.drones = (synergyWeights.drones || 1) + 0.6; synergyWeights.laser = (synergyWeights.laser || 1) + 0.6; }
    if ((upg.drones || 0) >= 1) { synergyWeights.shield = (synergyWeights.shield || 1) + 0.6; synergyWeights.fireRate = (synergyWeights.fireRate || 1) + 0.6; synergyWeights.magnet = (synergyWeights.magnet || 1) + 0.6; }
    if ((upg.hull || 0) >= 1) { synergyWeights.fireRate = (synergyWeights.fireRate || 1) + 0.6; }

    const shuffled = availableUpgrades.slice().sort((a, b) => {
      const weightA = (synergyWeights[a.id] || 1.0) * Math.random();
      const weightB = (synergyWeights[b.id] || 1.0) * Math.random();
      return weightB - weightA;
    });
    while (choices.length < 3 && shuffled.length > 0) {
      choices.push(shuffled.shift());
    }

    // Seviye 5+ sonrası %22 ihtimalle 2. kartı Risk/Ödül Lanetli (Corrupted) Kart olarak sun
    if (this.player.level >= 5 && choices.length >= 2 && !choices[1].isEvolution && Math.random() < 0.22) {
      const corruptedPool = [
        {
          id: 'corrupted_overdrive',
          name: 'KANLI REAKTÖR',
          stat: '+%35 HASAR / -%20 ZIRH',
          color: '#ff0055',
          desc: 'Silah çekirdeğini aşırı yükler: +%35 Kalıcı Hasar verir ancak maksimum zırhı %20 azaltır.',
          isCorrupted: true,
          isBonus: true
        },
        {
          id: 'corrupted_glass_cannon',
          name: 'CAM TOPU PROTOKOLÜ',
          stat: '+%45 ATEŞ HIZI / KALKAN İPTAL',
          color: '#ff0055',
          desc: 'Kalkan jeneratörünü silaha bağlar: +%30 Hasar artışı sağlar ancak mevcut kalkanı sıfırlar.',
          isCorrupted: true,
          isBonus: true
        },
        {
          id: 'corrupted_hyper_magnet',
          name: 'AÇGÖZLÜ GİRDAP',
          stat: '+%50 KRİSTAL / +%12 DÜŞMAN HIZI',
          color: '#ff0055',
          desc: 'Hiper çekim alanı açar: +%50 Kristal kazancı ve +60 Mıknatıs menzili, düşman hızı +%12 artar.',
          isCorrupted: true,
          isBonus: true
        }
      ];
      choices[1] = corruptedPool[Math.floor(Math.random() * corruptedPool.length)];
    }

    // Tüm yükseltmeler maksimum seviyeye ulaştığında kilitlenmeyi önleyen Aşırı Yükleme Bonusları
    const fallbackOverdrives = [
      {
        id: 'bonus_heal',
        name: t('bonus_heal_name'),
        desc: t('bonus_heal_desc'),
        stat: '+45 HP',
        color: '#ff0055',
        isBonus: true
      },
      {
        id: 'bonus_crystals',
        name: t('bonus_crystals_name'),
        desc: t('bonus_crystals_desc'),
        stat: '+60 CR',
        color: '#ffbe0b',
        isBonus: true
      },
      {
        id: 'bonus_overdrive',
        name: t('bonus_overdrive_name'),
        desc: t('bonus_overdrive_desc'),
        stat: t('bonus_overdrive_stat'),
        color: '#bf5af2',
        isBonus: true
      }
    ];

    while (choices.length < 3 && fallbackOverdrives.length > 0) {
      choices.push(fallbackOverdrives.shift());
    }

    cardsContainer.innerHTML = '';
    choices.forEach((upgrade, idx) => {
      if (!upgrade.rarity && !upgrade.isEvolution && !upgrade.isCorrupted && !upgrade.isBonus) {
        const roll = Math.random();
        if (roll < CARD_RARITY.epic) {
          upgrade.rarity = 'epic';
        } else if (roll < (CARD_RARITY.epic + CARD_RARITY.rare)) {
          upgrade.rarity = 'rare';
        } else {
          upgrade.rarity = 'normal';
        }
      }
      const isEpic = upgrade.rarity === 'epic';
      const isRare = upgrade.rarity === 'rare';
      const cardBorderColor = isEpic ? '#ffd700' : (isRare ? '#00f0ff' : (upgrade.color || '#00f0ff'));
      const cardGlow = isEpic ? 'rgba(255, 215, 0, 0.7)' : (isRare ? 'rgba(0, 240, 255, 0.55)' : `${upgrade.color || '#00f0ff'}55`);

      const card = document.createElement('div');
      card.className = `upgrade-item-card ${upgrade.isEvolution ? 'evolution-card' : ''} ${upgrade.isCorrupted ? 'corrupted-card' : ''} ${isEpic ? 'card-rarity-epic' : ''} ${isRare ? 'card-rarity-rare' : ''}`;
      card.style.setProperty('--card-color', cardBorderColor);
      card.style.setProperty('--card-glow', cardGlow);
      if (isEpic) {
        card.style.border = '2px solid #ffd700';
        card.style.boxShadow = '0 0 18px rgba(255, 215, 0, 0.45)';
      } else if (isRare) {
        card.style.border = '1.5px solid #00f0ff';
        card.style.boxShadow = '0 0 12px rgba(0, 240, 255, 0.35)';
      }
      card.style.animation = `jackpotCardPop 0.42s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 0.08}s both`;
      card.addEventListener('animationend', () => {
        card.style.animation = 'none';
        card.style.opacity = '1';
      }, { once: true });

      let pipsHtml = '';
      if (!upgrade.isEvolution && !upgrade.isBonus && upgrade.maxLevel) {
        for (let p = 0; p < upgrade.maxLevel; p++) {
          if (p < upgrade.level) {
            pipsHtml += `<div class="pip filled"></div>`;
          } else if (p === upgrade.level) {
            pipsHtml += `<div class="pip next"></div>`;
          } else {
            pipsHtml += `<div class="pip"></div>`;
          }
        }
      }

      let levelTag = '';
      if (upgrade.isEvolution) {
        levelTag = `<span class="card-level-badge evolution-tag">${txt('card_evo_tag')}</span>`;
      } else if (upgrade.isCorrupted) {
        levelTag = `<span class="corrupted-badge">RİSK / ÖDÜL</span>`;
      } else if (upgrade.isBonus) {
        levelTag = `<span class="card-level-badge" style="background: rgba(255, 190, 11, 0.2); color: #ffbe0b; border: 1px solid #ffbe0b;">${txt('card_overdrive_tag')}</span>`;
      } else if (isEpic) {
        levelTag = `<span class="card-level-badge epic-tag" style="background: rgba(255, 215, 0, 0.25); color: #ffd700; border: 1px solid #ffd700; box-shadow: 0 0 8px rgba(255, 215, 0, 0.4);">★ ${t('card_rarity_epic')}</span>`;
      } else if (isRare) {
        levelTag = `<span class="card-level-badge rare-tag" style="background: rgba(0, 240, 255, 0.25); color: #00f0ff; border: 1px solid #00f0ff; box-shadow: 0 0 6px rgba(0, 240, 255, 0.35);">◆ ${t('card_rarity_rare')}</span>`;
      } else {
        levelTag = `<span class="card-level-badge">${t('card_level', { n: upgrade.level + 1, m: upgrade.maxLevel })}</span>`;
      }

      const SYNERGY_MAP = {
        laser: [
          { partner: 'magnet', name: txt('syn_vortex'), hasPartner: (this.player.upgrades.magnet || 0) >= 1 },
          { partner: 'shield', name: txt('syn_cryo'), hasPartner: (this.player.upgrades.shield || 0) >= 2 }
        ],
        missiles: [
          { partner: 'emp', name: txt('syn_nuke'), hasPartner: (this.player.upgrades.emp || 0) >= 1 },
          { partner: 'tesla', name: txt('syn_supernova'), hasPartner: (this.player.upgrades.tesla || 0) >= 3 }
        ],
        tesla: [
          { partner: 'fireRate', name: txt('syn_ion'), hasPartner: (this.player.upgrades.fireRate || 0) >= 4 },
          { partner: 'emp', name: txt('syn_doom'), hasPartner: (this.player.upgrades.emp || 0) >= 3 },
          { partner: 'missiles', name: txt('syn_supernova'), hasPartner: (this.player.upgrades.missiles || 0) >= 4 }
        ],
        drones: [
          { partner: 'shield', name: txt('syn_bastion'), hasPartner: (this.player.upgrades.shield || 0) >= 4 },
          { partner: 'magnet', name: txt('syn_vacuum'), hasPartner: (this.player.upgrades.magnet || 0) >= 3 },
          { partner: 'fireRate', name: txt('syn_saws'), hasPartner: (this.player.upgrades.fireRate || 0) >= 3 }
        ],
        emp: [
          { partner: 'missiles', name: txt('syn_nuke'), hasPartner: (this.player.upgrades.missiles || 0) >= 4 },
          { partner: 'tesla', name: txt('syn_doom'), hasPartner: (this.player.upgrades.tesla || 0) >= 4 }
        ],
        shield: [
          { partner: 'drones', name: txt('syn_bastion'), hasPartner: (this.player.upgrades.drones || 0) >= 3 },
          { partner: 'laser', name: txt('syn_cryo'), hasPartner: (this.player.upgrades.laser || 0) >= 4 }
        ],
        magnet: [
          { partner: 'laser', name: txt('syn_vortex'), hasPartner: (this.player.upgrades.laser || 0) >= 5 },
          { partner: 'drones', name: txt('syn_vacuum'), hasPartner: (this.player.upgrades.drones || 0) >= 3 }
        ],
        fireRate: [
          { partner: 'tesla', name: txt('syn_ion'), hasPartner: (this.player.upgrades.tesla || 0) >= 4 },
          { partner: 'hull', name: txt('syn_blade'), hasPartner: (this.player.upgrades.hull || 0) >= 3 }
        ],
        hull: [
          { partner: 'fireRate', name: txt('syn_blade'), hasPartner: (this.player.upgrades.fireRate || 0) >= 4 }
        ],
        wingman: [
          { partner: 'fireRate', name: txt('syn_cyber'), hasPartner: (this.player.upgrades.fireRate || 0) >= 3 },
          { partner: 'laser', name: txt('syn_twin'), hasPartner: (this.player.upgrades.laser || 0) >= 3 }
        ],
        power_core: [
          { partner: 'laser', name: txt('syn_vortex'), hasPartner: (this.player.upgrades.laser || 0) >= 1 },
          { partner: 'missiles', name: txt('syn_nuke'), hasPartner: (this.player.upgrades.missiles || 0) >= 1 }
        ],
        cooldown_cooler: [
          { partner: 'fireRate', name: txt('syn_ion'), hasPartner: (this.player.upgrades.fireRate || 0) >= 1 }
        ]
      };

      let synergyHtml = '';
      if (SYNERGY_MAP[upgrade.id]) {
        const sList = SYNERGY_MAP[upgrade.id];
        const readyS = sList.find(s => s.hasPartner);
        if (readyS) {
          synergyHtml = `<div class="card-synergy-pill ready"><svg class="pixel-icon pixel-icon-sm" viewBox="0 0 10 10" style="margin-right:2px"><path d="M6 1L2 5h3l-1 4 4-4H5l1-4z" fill="#ffbe0b"/></svg> ${t('card_synergy_ready', { name: readyS.name })}</div>`;
        } else {
          synergyHtml = `<div class="card-synergy-pill"><svg class="pixel-icon pixel-icon-sm" viewBox="0 0 10 10" style="margin-right:2px"><path d="M6 1L2 5h3l-1 4 4-4H5l1-4z" fill="#00f0ff"/></svg> ${t('card_synergy', { names: sList.map(s => s.name).join(' • ') })}</div>`;
        }
      }

      let evoHintHtml = '';
      if (!upgrade.isEvolution && !upgrade.isBonus) {
        const evoRecipes = this.getEvolutionRecipes();
        const matchingRecipe = evoRecipes.find(r => r.item1 === upgrade.id || r.item2 === upgrade.id);
        if (matchingRecipe) {
          const isReady = this.isRecipeReady(matchingRecipe);
          const partnerId = matchingRecipe.item1 === upgrade.id ? matchingRecipe.item2 : matchingRecipe.item1;
          const partnerName = t('upg_' + partnerId + '_name') || partnerId.toUpperCase();
          const evoName = t((matchingRecipe.choiceId || ('evo_' + matchingRecipe.id)) + '_name') || matchingRecipe.id.toUpperCase();
          if (isReady) {
            evoHintHtml = `<div class="evo-hint-badge ready">${getPixelIconSvg('crown', 'xs')} ${t('card_evo_ready', { name: evoName })}</div>`;
          } else {
            evoHintHtml = `<div class="evo-hint-badge">${getPixelIconSvg('target', 'xs')} ${t('card_evo_partner', { partner: partnerName })}</div>`;
          }
        }
      }

      card.innerHTML = `
        <div class="card-art-box">
          ${this.getUpgradeSvg(upgrade.id)}
        </div>
        <div class="card-content">
          <div class="card-header-row">
            <span class="card-title">${upgrade.name}</span>
            <span class="card-stat-pill">${upgrade.stat}</span>
          </div>
          <div class="card-meta-row">
            ${pipsHtml ? `<div class="level-pips">${pipsHtml}</div>` : ''}
            ${levelTag}
          </div>
          <div class="card-desc">${upgrade.desc}</div>
          ${!upgrade.isEvolution && !upgrade.isBonus ? (() => {
            const lvl = upgrade.level;
            const previews = {
              laser: [t('prev_shots', { n: lvl + 1 }), t('prev_dmg', { n: 25 + lvl * 20 }), lvl === 1 ? t('prev_twin') : lvl === 2 ? t('prev_triple') : ''],
              fireRate: [t('prev_firerate', { n: 12 * (lvl + 1) })],
              missiles: [t('prev_missiles', { a: lvl, b: lvl + 1 })],
              tesla: [t('prev_chain', { n: lvl + 1 })],
              drones: [t('prev_drones', { a: lvl, b: lvl + 1 }), lvl === 0 ? t('prev_drone1') : lvl === 1 ? t('prev_drone_net') : t('prev_drone3')],
              emp: [t('prev_emp', { n: 25 * (lvl + 1) }), t('prev_emp_area', { n: 15 * (lvl + 1) })],
              shield: [t('prev_shield', { a: 20 + lvl * 15, b: 20 + (lvl + 1) * 15 }), t('prev_regen')],
              magnet: [t('prev_magnet', { a: 60 + lvl * 20, b: 60 + (lvl + 1) * 20 })],
              hull: [t('prev_hull', { a: 65 + lvl * 15, b: 65 + (lvl + 1) * 15 }), t('prev_repair')],
              wingman: [t('prev_clone'), t('prev_ship', { n: (lvl + 1) * 4 })],
              power_core: [t('prev_dmg', { n: 12 * (lvl + 1) })],
              cooldown_cooler: [t('prev_firerate', { n: 8 * (lvl + 1) })],
              overload_reactor: [t('prev_overload')],
              apex_overdrive: [t('prev_apex')],
              crystal_shrapnel: [t('prev_shrapnel')]
            };
            const pts = (previews[upgrade.id] || []).filter(Boolean);
            return pts.length ? `<div class="card-preview-line">${getPixelIconSvg('energy', 'xs')} ${pts[0]}${pts[1] ? ` · ${pts[1]}` : ''}</div>` : '';
          })() : ''}
          ${synergyHtml}
          ${evoHintHtml}
        </div>
      `;

      card.addEventListener('click', () => {
        if (performance.now() < (this.modalInputLockUntil || 0)) return;
        this.modalInputLockUntil = performance.now() + 100;
        sounds.playCardSelect();
        vibrate.medium();
        // 5 Adımlı Koreografi 3: Diğer kartları söndür, seçileni vorteks gibi sıkıştır
        const allCards = cardsContainer.querySelectorAll('.upgrade-item-card, .upgrade-card');
        allCards.forEach(c => {
          if (c !== card) c.style.opacity = '0.25';
        });
        card.style.transform = 'scale(0.92)';
        card.style.borderColor = '#ffd700';
        card.style.boxShadow = '0 0 25px rgba(255, 215, 0, 0.6)';
        if (isEpic && upgrade.maxLevel && (this.player.upgrades[upgrade.id] || 0) + 1 < upgrade.maxLevel) {
          this.player.upgrades[upgrade.id] = (this.player.upgrades[upgrade.id] || 0) + 1;
        }
        this.applyUpgrade(upgrade.id);
      });

      cardsContainer.appendChild(card);
    });

    this.currentLevelChoices = choices;

    const queuedBadge = document.getElementById('level-queued-badge');
    const stackedCount = this.getStackedLevelCount();
    if (queuedBadge) {
      if (stackedCount > 0) {
        queuedBadge.textContent = `+${stackedCount} ${t('level_queued_suffix') || 'SIRADA'}`;
        queuedBadge.classList.remove('hidden');
      } else {
        queuedBadge.classList.add('hidden');
      }
    }

    const btnQuickSynergy = document.getElementById('btn-quick-synergy-pick');
    if (btnQuickSynergy && !btnQuickSynergy._boundQuickSynergy) {
      btnQuickSynergy._boundQuickSynergy = true;
      btnQuickSynergy.addEventListener('click', (e) => {
        e.stopPropagation();
        this.quickSynergyPick();
      });
    }

    this.updateModalVitals();
    levelModal.classList.remove('hidden');

    if (this.autoSynergyEnabled && choices.length > 0) {
      if (this._autoSynergyTimer) clearTimeout(this._autoSynergyTimer);
      this._autoSynergyTimer = setTimeout(() => {
        if (this.state === 'LEVEL_UP' && this.autoSynergyEnabled) {
          const pick = choices.find(c => c.isEvolution) || choices.find(c => !c.isCorrupted) || choices[0];
          if (pick) this.applyUpgrade(pick.id);
        }
      }, 420);
    }
  }

  updateModalVitals() {
    if (!this.player) return;
    const hpStr = `${Math.ceil(this.player.hp)} / ${this.player.maxHp}`;
    const shieldStr = `${Math.ceil(this.player.shield)} / ${this.player.maxShield}`;
    for (const id of ['modal-hp-text', 'chest-modal-hp-text']) {
      const el = document.getElementById(id);
      if (el) el.textContent = hpStr;
    }
    for (const id of ['modal-shield-text', 'chest-modal-shield-text']) {
      const el = document.getElementById(id);
      if (el) el.textContent = shieldStr;
    }
  }

  triggerEvolutionSurge(evoKey, evoColor = '#ffbe0b') {
    const rawKey = (typeof evoKey === 'string' ? evoKey.replace(/^evo_/, '') : (evoKey?.id || 'vortex')).replace(/^nano_/, '').replace(/_storm$/, '').replace(/_drones$/, '').toLowerCase();
    const key = rawKey.includes('vortex') ? 'vortex'
      : rawKey.includes('cluster') ? 'cluster'
      : rawKey.includes('ion') ? 'ion_storm'
      : rawKey.includes('bastion') ? 'bastion'
      : rawKey.includes('cryo') ? 'cryo'
      : rawKey.includes('saws') ? 'saws'
      : rawKey.includes('supernova') ? 'supernova'
      : rawKey.includes('doomsday') || rawKey.includes('matrix') ? 'matrix'
      : rawKey.includes('saber') || rawKey.includes('plasma') ? 'hyper_plasma'
      : rawKey.includes('void') ? 'void_drones'
      : 'vortex';

    const recipe = this.getEvolutionRecipes().find(r => r.id === key) || this.getEvolutionRecipes()[0];
    const finalColor = evoColor || recipe.color || '#ffbe0b';
    const evoName = t('codex_title_' + recipe.id) || t('evo_' + recipe.id + '_name') || (typeof evoKey === 'string' ? evoKey : 'EVOLUTION');
    const evoDesc = t('codex_desc_' + recipe.id) || t('evo_' + recipe.id + '_desc') || '';
    analytics.logWeaponEvolution(key, evoName);

    // 1.5s Epik Ağır Çekim (Slow-Motion Freeze: 90 kare, dt *= 0.08)
    this.slowMoTimer = 90;
    this.slowMoFactor = 0.08;
    this.hitStopTimer = Math.max(this.hitStopTimer || 0, 8);
    this.screenShake = Math.max(this.screenShake || 0, 18);

    if (this.player) {
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 180);
      this.player.overchargeTimer = Math.max(this.player.overchargeTimer || 0, 210);
    }

    if (this.pilotStats) {
      this.pilotStats.totalEvolutions = (this.pilotStats.totalEvolutions || 0) + 1;
      this.savePilotStats();
    }

    // Dopamin Bannerı
    const banner = document.getElementById('evolution-banner');
    if (banner) {
      const titleEl = document.getElementById('evo-banner-title');
      const descEl = document.getElementById('evo-banner-desc');
      const subEl = document.getElementById('evo-banner-sub');
      const tagEl = document.getElementById('evo-barrier-tag');
      const content = banner.querySelector('.evo-banner-content');

      if (titleEl) {
        titleEl.textContent = evoName;
        titleEl.style.textShadow = `0 0 14px ${finalColor}, 0 0 24px ${finalColor}`;
      }
      if (descEl) descEl.textContent = evoDesc;
      if (subEl) subEl.textContent = t('evo_banner_sub');
      if (tagEl) tagEl.textContent = t('evo_barrier_tag');
      if (content) {
        content.style.borderColor = finalColor;
        content.style.boxShadow = `0 0 28px ${finalColor}66, inset 0 0 16px ${finalColor}22`;
      }

      banner.classList.remove('hidden');
      if (this._evoBannerTimeout) clearTimeout(this._evoBannerTimeout);
      this._evoBannerTimeout = setTimeout(() => {
        if (banner) banner.classList.add('hidden');
      }, 2700);
    }

    // Işıltılı Holografik Silah Evrim Sahnesi Modalı Aç
    this.showEvolutionShowcase(recipe.id, finalColor);
  }

  showEvolutionShowcase(rawId, evoColor = '#ffbe0b') {
    const recipes = this.getEvolutionRecipes();
    const normKey = this.normalizeEvolutionKey(rawId);
    const recipe = recipes.find(r => r.id === normKey || r.evoKey === normKey) || recipes[0];
    const color = evoColor || recipe.color || '#ffbe0b';

    this.showcaseModalActive = true;
    this._currentShowcaseEvoId = recipe.id;
    this._currentShowcaseEvoColor = color;
    this.modalInputLockUntil = performance.now() + 260;

    const modal = document.getElementById('evolution-showcase-modal');
    if (modal) {
      if (typeof modal.style.setProperty === 'function') {
        modal.style.setProperty('--evo-color', color);
      } else if (modal.style) {
        modal.style['--evo-color'] = color;
      }
      const titleEl = document.getElementById('evo-showcase-title');
      const statEl = document.getElementById('evo-showcase-stat');
      const descEl = document.getElementById('evo-showcase-desc');
      if (titleEl) titleEl.textContent = t('codex_title_' + recipe.id) || t('evo_' + recipe.id + '_name') || recipe.id.toUpperCase();
      if (statEl) statEl.textContent = t('evo_' + recipe.id + '_stat') || 'EVOLVED';
      if (descEl) descEl.textContent = t('codex_desc_' + recipe.id) || t('evo_' + recipe.id + '_desc') || '';

      const item1IconEl = document.getElementById('evo-node-item1-icon');
      const item1NameEl = document.getElementById('evo-node-item1-name');
      const item2IconEl = document.getElementById('evo-node-item2-icon');
      const item2NameEl = document.getElementById('evo-node-item2-name');
      const resultIconEl = document.getElementById('evo-node-result-icon');
      const resultNameEl = document.getElementById('evo-node-result-name');

      if (item1IconEl) item1IconEl.innerHTML = this.getUpgradeSvg(recipe.item1) || '';
      if (item1NameEl) item1NameEl.textContent = `${t('upg_' + recipe.item1 + '_name') || recipe.item1.toUpperCase()} Lv.${recipe.item1Lvl}`;
      if (item2IconEl) item2IconEl.innerHTML = this.getUpgradeSvg(recipe.item2) || '';
      if (item2NameEl) item2NameEl.textContent = `${t('upg_' + recipe.item2 + '_name') || recipe.item2.toUpperCase()} Lv.${recipe.item2Lvl}`;
      if (resultIconEl) resultIconEl.innerHTML = this.getUpgradeSvg('evo_' + recipe.id) || this.getUpgradeSvg(recipe.id) || '';
      if (resultNameEl) resultNameEl.textContent = t('codex_title_' + recipe.id) || t('evo_' + recipe.id + '_name') || recipe.id.toUpperCase();

      // Gacha 5 Adımlı Epik Kart Açılış Koreografisini Başlat (~1.1 sn, oyun akışını bölmeden yüksek dopamin)
      modal.classList.remove('gacha-reveal-active');
      const orbsEl = document.getElementById('evo-orbs-container');
      if (orbsEl && !orbsEl.innerHTML.includes('evo-suck-orb')) {
        let orbsHtml = '';
        for (let i = 0; i < 8; i++) {
          const ang = (i * 45) * (Math.PI / 180);
          const ox = Math.round(Math.cos(ang) * 145);
          const oy = Math.round(Math.sin(ang) * 145);
          orbsHtml += `<span class="evo-suck-orb" style="--orb-x:${ox}px;--orb-y:${oy}px;--orb-delay:${(i * 0.03).toFixed(2)}s"></span>`;
        }
        orbsEl.innerHTML = orbsHtml;
      }
      const starsEl = document.getElementById('evo-mythic-stars');
      if (starsEl && !starsEl.innerHTML.includes('evo-mythic-star')) {
        starsEl.innerHTML = [0, 1, 2, 3, 4]
          .map(idx => `<span class="evo-mythic-star" style="--star-idx:${idx}">★</span>`)
          .join('');
      }
      modal.classList.remove('hidden');
      modal.classList.add('gacha-reveal-active');
    }

    sounds.playEvolution();
    if (typeof sounds.playMythicEvolutionReveal === 'function') {
      sounds.playMythicEvolutionReveal();
    }
    vibrate.heavy();
    this.updateHudWeaponsStrip(recipe.id);
  }

  dismissEvolutionShowcase() {
    if (performance.now() < (this.modalInputLockUntil || 0)) {
      return;
    }

    const modal = document.getElementById('evolution-showcase-modal');
    if (modal) {
      modal.classList.add('hidden');
    }
    this.showcaseModalActive = false;

    const evoColor = this._currentShowcaseEvoColor || '#00f0ff';
    const px = (this.player && this.player.x) || 180;
    const py = (this.player && this.player.y) || 400;

    // 1. Ekrandaki tüm normal düşman mermilerini (%100) patlama kıvılcımlarıyla temizle
    if (Array.isArray(this.enemyProjectiles)) {
      for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
        const eb = this.enemyProjectiles[i];
        if (eb && this.particles) {
          this.particles.spawnExplosion(eb.x, eb.y, evoColor, 4, 1.8);
        }
      }
      this.enemyProjectiles.length = 0;
    }

    // 2. Tam Ekran 360° Kozmik EMP Şok Dalgası & Ekran Flaşı
    const screenDiag = Math.hypot(
      this.width || (this.canvas && this.canvas.width) || 360,
      this.height || (this.canvas && this.canvas.height) || 740
    );
    if (this.particles) {
      this.particles.spawnShockwave(px, py, evoColor, screenDiag * 0.75);
      this.particles.spawnShockwave(px, py, '#ffffff', screenDiag * 0.45);
      this.particles.screenFlashAlpha = 0.65;
      this.particles.screenFlashColor = evoColor;
      this.particles.spawnFloatingText(px, py - 45, t('evo_emp_detonated') || 'COSMIC EMP!', evoColor, 22);
    }
    this.screenShake = Math.max(this.screenShake || 0, 20);

    // 3. EMP Sesi ve Haptik Geri Bildirim
    sounds.playEMP();
    vibrate.heavy();

    // 4. Yakındaki düşmanları dondur ve savur
    if (Array.isArray(this.enemies)) {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e || e.toRemove || e.hp <= 0) continue;
        const dx = e.x - px;
        const dy = e.y - py;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 460 && !e.isBoss && !(e.type && e.type.startsWith('boss'))) {
          e.frozen = Math.max(e.frozen || 0, 90);
          e.stunTimer = Math.max(e.stunTimer || 0, 90);
          const push = (1 - dist / 460) * 50;
          e.x += (dx / dist) * push;
          e.y += (dy / dist) * push;
        }
      }
    }

    // 5. Oyuncuya 8 Saniyelik Rezonant Elemental Aura Bahşet (480 kare @ 60 FPS)
    if (this.player) {
      this.player.elementalAuraTimer = 480;
      this.player.elementalAuraColor = evoColor;
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 180);
      this.player.overchargeTimer = Math.max(this.player.overchargeTimer || 0, 210);
    }

    // 6. Normal oyun hızına pürüzsüz geri dönüş
    this.slowMoTimer = 0;
    this.slowMoFactor = 0.25;
  }

  updateHudWeaponsStrip(justForgedEvo = null) {
    const strip = document.getElementById('hud-weapons-strip');
    if (!strip || !this.player) return;

    const recipes = this.getEvolutionRecipes();
    const badges = [];

    // 1. Aktif Evrimleşmiş Silahlar (Öncelikli ve Parlayan)
    for (const r of recipes) {
      const isActive = this.player.evolutions && (this.player.evolutions[r.evoKey] || (r.id === 'hyper_plasma' && this.player.evolutions.hyperSaber));
      if (isActive) {
        const isFresh = justForgedEvo && (r.id === justForgedEvo || r.evoKey === justForgedEvo);
        badges.push({
          id: r.id,
          isEvo: true,
          color: r.color,
          isFresh: !!isFresh,
          svg: this.getUpgradeSvg('evo_' + r.id) || this.getUpgradeSvg(r.id),
          title: t('codex_title_' + r.id) || t('evo_' + r.id + '_name') || r.id.toUpperCase()
        });
      }
    }

    // 2. Aktif Temel Silah ve Destek Teçhizatları
    const baseKeys = ['laser', 'missiles', 'tesla', 'drones', 'shield', 'fireRate', 'emp', 'magnet', 'hull'];
    for (const k of baseKeys) {
      const lvl = (this.player.upgrades && this.player.upgrades[k]) || 0;
      if (lvl > 0) {
        badges.push({
          id: k,
          isEvo: false,
          lvl,
          color: '#38bdf8',
          svg: this.getUpgradeSvg(k),
          title: `${t('upg_' + k + '_name') || k} Lv.${lvl}`
        });
      }
    }

    const sig = badges.map(b => `${b.id}:${b.isEvo ? 'E' : b.lvl}:${b.isFresh ? 'F' : ''}`).join('|');
    if (this._hudWeaponsSig === sig && !justForgedEvo) return;
    this._hudWeaponsSig = sig;

    strip.innerHTML = '';
    badges.forEach(b => {
      const badgeEl = document.createElement('div');
      badgeEl.className = `hud-weapon-badge ${b.isEvo ? 'hud-evo-badge' : ''} ${b.isFresh ? 'badge-pulse-burst' : ''}`;
      badgeEl.title = b.title;
      if (b.isEvo) {
        badgeEl.style.borderColor = b.color;
        badgeEl.style.boxShadow = `0 0 8px ${b.color}88`;
      }
      badgeEl.innerHTML = `
        <div class="hud-badge-icon">${b.svg}</div>
        ${b.isEvo ? `<span class="hud-badge-star" style="background:${b.color};">★</span>` : `<span class="hud-badge-lvl">${b.lvl}</span>`}
      `;
      strip.appendChild(badgeEl);
    });
  }

  recordWeaponDamage(category, amount) {
    if (!amount || amount <= 0) return;
    if (!this.damageStats) {
      this.damageStats = { laser: 0, missiles: 0, tesla: 0, drones: 0, emp: 0 };
    }
    const mapped = category === 'special' ? 'emp' : (category === 'saws' ? 'drones' : category);
    const key = this.damageStats[mapped] !== undefined ? mapped : 'laser';
    this.damageStats[key] += amount;
  }

  renderDamageBreakdown() {
    const container = document.getElementById('go-damage-breakdown');
    if (!container) return;
    const stats = this.damageStats || { laser: 0, missiles: 0, tesla: 0, drones: 0, emp: 0 };
    const entries = [
      { key: 'laser', label: t('upg_laser'), color: '#00f0ff', val: Math.round(stats.laser || 0) },
      { key: 'missiles', label: t('upg_missiles'), color: '#ff5500', val: Math.round(stats.missiles || 0) },
      { key: 'tesla', label: t('upg_tesla'), color: '#7dd3fc', val: Math.round(stats.tesla || 0) },
      { key: 'drones', label: t('upg_drones'), color: '#05ffa1', val: Math.round(stats.drones || 0) },
      { key: 'emp', label: t('upg_emp'), color: '#d946ef', val: Math.round(stats.emp || 0) }
    ].filter(e => e.val > 0).sort((a, b) => b.val - a.val);

    const total = entries.reduce((sum, e) => sum + e.val, 0);
    if (total <= 0) {
      container.style.display = 'none';
      return;
    }

    const icons = { laser: 'fire', missiles: 'bomb', tesla: 'energy', drones: 'ship', emp: 'target' };
    container.style.display = 'block';
    const rowsHtml = entries.map(e => {
      const pct = Math.max(4, Math.round((e.val / total) * 100));
      const filled = Math.max(1, Math.round(pct / 100 * 10));
      let cells = '';
      for (let i = 0; i < 10; i++) cells += `<i class="px-cell${i < filled ? ' on' : ''}"></i>`;
      return `
        <div class="px-report-row" style="--px:${e.color}">
          <div class="px-report-ico">${getPixelIconSvg(icons[e.key] || 'sword', 'sm')}</div>
          <div class="px-report-main">
            <div class="px-report-meta">
              <span class="px-report-name">${e.label}</span>
              <span class="px-report-pct">${pct}%</span>
            </div>
            <div class="px-meter" aria-hidden="true">${cells}</div>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="px-report-head">
        ${getPixelIconSvg('sword', 'sm')}
        <span>${t('gameover_dmg_title')}</span>
        <em>${total.toLocaleString()}</em>
      </div>
      <div class="px-report-list">${rowsHtml}</div>
    `;
  }

  applyUpgradeEffect(id) {
    unlockPlayGamesAchievement('first_upgrade');
    if (id.startsWith('evo_')) {
      this.screenShake = 8;
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ffbe0b', 200);
      this.particles.screenFlashAlpha = 0.3;
      this.particles.screenFlashColor = '#ffbe0b';
      sounds.playLevelUp();
      vibrate.medium();
      const rawEvo = id.replace(/^evo_/, '');
      this.recordDiscoveredEvolution(rawEvo);

      // Keystone: Evrim Katalizörü (Keystone Catalyst: Anında +150 Kristal & 6s Aşırı Yükleme)
      if (this.masteryTree && (this.masteryTree.keystone_catalyst || 0) >= 1) {
        this.runCrystals = (this.runCrystals || 0) + 150;
        this.totalCrystals = (this.totalCrystals || 0) + 150;
        localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
        this.updateCrystalsDisplay();
        this.player.overchargeTimer = Math.max(this.player.overchargeTimer || 0, 360);
        this.particles.spawnFloatingText(this.player.x, this.player.y - 45, '+150 CR · EVOLUTION CATALYST!', '#ffd700', 16);
        sounds.playJackpotWin();
      }
    }

    if (id === 'evo_vortex') {
      this.player.evolutions.vortexLaser = true;
      this.triggerEvolutionSurge('vortex', '#d946ef');
      return;
    }
    if (id === 'evo_cluster') {
      this.player.evolutions.clusterMissiles = true;
      this.triggerEvolutionSurge('cluster', '#ffbe0b');
      return;
    }
    if (id === 'evo_ion_storm') {
      this.player.evolutions.ionStorm = true;
      this.triggerEvolutionSurge('ion', '#38bdf8');
      return;
    }
    if (id === 'evo_nano_bastion') {
      this.player.evolutions.nanoBastion = true;
      this.player.maxShield += 30;
      this.player.shield = this.player.maxShield;
      this.triggerEvolutionSurge('bastion', '#05ffa1');
      return;
    }
    if (id === 'evo_cryo') {
      this.player.evolutions.cryoBlaster = true;
      this.triggerEvolutionSurge('cryo', '#00f0ff');
      return;
    }
    if (id === 'evo_saws') {
      this.player.evolutions.orbitalSaws = true;
      this.triggerEvolutionSurge('saws', '#ff5500');
      return;
    }
    if (id === 'evo_supernova') {
      this.player.evolutions.supernova = true;
      this.triggerEvolutionSurge('supernova', '#ff3d00');
      return;
    }
    if (id === 'evo_matrix') {
      this.player.evolutions.doomsdayMatrix = true;
      this.triggerEvolutionSurge('doomsday', '#bf5af2');
      return;
    }
    if (id === 'evo_hyper_plasma' || id === 'evo_hyper_saber') {
      this.player.evolutions.hyperPlasma = true;
      this.player.evolutions.hyperSaber = true;
      this.triggerEvolutionSurge('saber', '#05ffa1');
      return;
    }
    if (id === 'evo_void_drones') {
      this.player.evolutions.voidDrones = true;
      this.triggerEvolutionSurge('void', '#ffd700');
      return;
    }
    if (id === 'overload_reactor') {
      this.player.synergies.overloadReactor = true;
      sounds.playEvolution();
      vibrate.success();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#bf5af2', 240);
      return;
    }
    if (id === 'apex_overdrive' || id === 'apex_wiper') {
      this.player.synergies.apexOverdrive = true;
      this.player.synergies.apexWiper = true;
      sounds.playEvolution();
      vibrate.success();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ff0055', 260);
      return;
    }
    if (id === 'crystal_shrapnel') {
      this.player.synergies.crystalShrapnel = true;
      sounds.playEvolution();
      vibrate.success();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#05ffa1', 240);
      return;
    }

    if (id === 'bonus_heal') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
      sounds.playPowerup();
      vibrate.light();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#10b981', 160);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 25, '+45 HP ONARIM!', '#10b981', 15);
      return;
    }
    if (id === 'bonus_crystals') {
      const crystalMult = 1 + (this.masteryTree?.crystalBonus || 0) * 0.10;
      const gain = Math.round(60 * crystalMult);
      this.totalCrystals = (this.totalCrystals || 0) + gain;
      this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + gain;
      localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
      this.player.score += 1200;
      sounds.playJackpot();
      vibrate.success();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ffbe0b', 180);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 25, `+${gain} KRİSTAL!`, '#ffbe0b', 16);
      this.updateCrystalsDisplay();
      this.updateHUD();
      return;
    }
    if (id === 'bonus_overdrive') {
      this.player.damageMultiplier = (this.player.damageMultiplier || 1.0) * 1.06;
      sounds.playEvolution();
      vibrate.heavy();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#bf5af2', 200);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 25, '+%6 HASAR!', '#bf5af2', 15);
      return;
    }
    if (id === 'corrupted_overdrive') {
      this.player.damageMultiplier = (this.player.damageMultiplier || 1.0) * 1.35;
      this.player.maxHp = Math.max(25, Math.round((this.player.maxHp || 100) * 0.80));
      this.player.hp = Math.min(this.player.hp, this.player.maxHp);
      sounds.playEvolution();
      vibrate.heavy();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ff0055', 220);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 25, 'KANLI REAKTÖR +%35 HASAR!', '#ff0055', 15);
      return;
    }
    if (id === 'corrupted_glass_cannon') {
      this.player.damageMultiplier = (this.player.damageMultiplier || 1.0) * 1.30;
      this.player.shield = 0;
      this.player.maxShield = Math.max(0, Math.round((this.player.maxShield || 0) * 0.5));
      sounds.playEvolution();
      vibrate.heavy();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ff0055', 220);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 25, 'CAM TOPU +%30 GÜÇ!', '#ff0055', 15);
      return;
    }
    if (id === 'corrupted_hyper_magnet') {
      this.player.crystalMultiplier = (this.player.crystalMultiplier || 1.0) * 1.50;
      this.player.magnetRange = (this.player.magnetRange || 70) + 60;
      this.waveSpeedBonus = (this.waveSpeedBonus || 1.0) * 1.12;
      sounds.playEvolution();
      vibrate.heavy();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ffbe0b', 220);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 25, '+%50 KRİSTAL ÇEKİMİ!', '#ffbe0b', 15);
      return;
    }

    sounds.playCardSelect();
    this.player.upgrades[id] = (this.player.upgrades[id] || 0) + 1;

    // Özel etki ayarlamaları (Dengeli ve tatmin edici oranlar)
    if (id === 'power_core') {
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ffbe0b', 200);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 30, '+%12 HASAR!', '#ffbe0b', 16);
      sounds.playEvolution();
      vibrate.success();
    } else if (id === 'cooldown_cooler') {
      this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 200);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 30, '+%8 SERİ ATIŞ!', '#00f0ff', 16);
      sounds.playEvolution();
      vibrate.success();
    } else if (id === 'magnet') {
      this.player.magnetRange += 20;
    } else if (id === 'shield') {
      this.player.maxShield += 15;
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 15);
    } else if (id === 'hull') {
      this.player.maxHp += 15;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);
      this.particles.spawnShockwave(this.player.x, this.player.y, '#10b981', 180);
    } else if (id === 'wingman') {
      this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 240);
      this.particles.spawnExplosion(this.player.x, this.player.y, '#00f0ff', 18, 3.2);
      const label = t('upg_wingman_name');
      this.particles.spawnFloatingText(this.player.x, this.player.y - 35, label, '#00f0ff', 17);
      sounds.playLevelUp();
      sounds.playEvolution();
      vibrate.success();
      this.syncWingmen();
    }
  }

  applyUpgrade(id) {
    this.applyUpgradeEffect(id);
    this.closeLevelModalAndResume();
  }

  getBestSynergyChoice(choices) {
    if (!Array.isArray(choices) || choices.length === 0) return null;
    const evo = choices.find(c => c.isEvolution);
    if (evo) return evo;

    const upg = (this.player && this.player.upgrades) || {};
    const recipes = (typeof this.getEvolutionRecipes === 'function') ? this.getEvolutionRecipes() : [];
    let bestChoice = choices[0];
    let bestScore = -999;

    for (const c of choices) {
      let score = 0;
      if (c.isCorrupted) score -= 60;
      if (c.rarity === 'epic') score += 60;
      else if (c.rarity === 'rare') score += 30;

      // Dinamik evrim sinerjisi hesaplaması (Tüm 10 evrim formülü için)
      for (const r of recipes) {
        const lvl1 = upg[r.item1] || 0;
        const lvl2 = upg[r.item2] || 0;
        if (c.id === r.item2 && lvl1 >= (r.item1Lvl - 1)) {
          score += 220; // Silah 1 neredeyse hazır, tamamlayıcı modülü seç
        } else if (c.id === r.item1 && lvl2 >= (r.item2Lvl - 1)) {
          score += 180;
        } else if (c.id === r.item2 && lvl1 >= 1) {
          score += 130;
        } else if (c.id === r.item1 && lvl2 >= 1) {
          score += 120;
        }
      }

      if ((upg[c.id] || 0) > 0) score += 40;
      else score += 10;

      if (score > bestScore) {
        bestScore = score;
        bestChoice = c;
      }
    }
    return bestChoice;
  }

  getBestAvailableUpgrade() {
    if (!this.player) return null;
    const u = this.player.upgrades || {};

    const evos = this.getAvailableEvolutions();
    if (evos.length > 0) return { id: evos[0].id, name: evos[0].name };

    if ((u.laser || 0) >= 4 && (u.magnet || 0) < 4) return { id: 'magnet', name: t('upg_magnet_name') };
    if ((u.missiles || 0) >= 4 && (u.emp || 0) < 3) return { id: 'emp', name: t('upg_emp_name') };
    if ((u.tesla || 0) >= 4 && (u.fireRate || 0) < 5) return { id: 'fireRate', name: t('upg_fireRate_name') };
    if ((u.drones || 0) >= 3 && (u.shield || 0) < 4) return { id: 'shield', name: t('upg_shield_name') };

    const standardUpgrades = [
      { id: 'laser', max: 5 },
      { id: 'fireRate', max: 5 },
      { id: 'missiles', max: 4 },
      { id: 'tesla', max: 4 },
      { id: 'drones', max: 3 },
      { id: 'shield', max: 4 },
      { id: 'power_core', max: 3 },
      { id: 'cooldown_cooler', max: 3 },
      { id: 'emp', max: 3 },
      { id: 'magnet', max: 4 },
      { id: 'hull', max: 4 },
      { id: 'wingman', max: 3 }
    ];

    for (const item of standardUpgrades) {
      const currentLvl = u[item.id] || 0;
      if (currentLvl > 0 && currentLvl < item.max) {
        return { id: item.id, name: t('upg_' + item.id + '_name') };
      }
    }
    for (const item of standardUpgrades) {
      const currentLvl = u[item.id] || 0;
      if (currentLvl < item.max) {
        return { id: item.id, name: t('upg_' + item.id + '_name') };
      }
    }
    return { id: 'bonus_crystals', name: t('bonus_crystals_name') };
  }

  quickSynergyPick() {
    if (this.state !== 'LEVEL_UP') return;
    if (performance.now() < (this.modalInputLockUntil || 0)) return;
    this.modalInputLockUntil = performance.now() + 120;
    sounds.init();
    sounds.playCardSelect();
    vibrate.medium();

    const bestChoice = (this.currentLevelChoices && this.currentLevelChoices.length > 0)
      ? this.getBestSynergyChoice(this.currentLevelChoices)
      : this.getBestAvailableUpgrade();

    if (!bestChoice) return;

    // Epik kart ise ek kademe bonusunu uygula
    if (bestChoice.isEpic && bestChoice.maxLevel && (this.player.upgrades[bestChoice.id] || 0) + 1 < bestChoice.maxLevel) {
      this.player.upgrades[bestChoice.id] = (this.player.upgrades[bestChoice.id] || 0) + 1;
    }

    const stackedCount = this.getStackedLevelCount();
    if (stackedCount > 0) {
      this.applyUpgradeEffect(bestChoice.id);
      let count = 1;

      while (this.player.xp >= this.player.nextXp) {
        this.player.xp -= this.player.nextXp;
        this.player.level++;
        this.player.nextXp = this.getNextLevelXp(this.player.level);
        const nextBest = this.getBestAvailableUpgrade();
        if (nextBest) {
          this.applyUpgradeEffect(nextBest.id);
          count++;
        }
      }

      this.levelUpGraceTimer = 0;
      sounds.playLevelUp();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#05ffa1', 280);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 45, `+${count} ${t('quick_synergy_float') || 'HIZLI SİNERJİ!'}`, '#05ffa1', 17);
      this.closeLevelModalAndResume();
    } else {
      this.applyUpgradeEffect(bestChoice.id);
      sounds.playLevelUp();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#05ffa1', 240);
      const choiceLabel = bestChoice.name || t('btn_quick_synergy') || 'HIZLI SİNERJİ';
      this.particles.spawnFloatingText(this.player.x, this.player.y - 45, `${t('quick_synergy_float') || 'HIZLI SİNERJİ!'} (${choiceLabel})`, '#05ffa1', 16);
      this.closeLevelModalAndResume();
    }
  }

  hasEvolutionReady() {
    return this.getAvailableEvolutions().length > 0;
  }

  triggerLuckyChest(immediate = false, requestedTier = null) {
    if (this._pendingVictory || this.deathPop > 0) return;
    if (!immediate && this.state === 'PLAYING') {
      this._pendingChestTier = requestedTier;
      const tierKey = requestedTier || 'common';
      const tierCfg = CHEST_TIERS[tierKey] || CHEST_TIERS.common;
      if (tierKey === 'legendary') {
        sounds.playJackpot();
      } else if (tierKey === 'epic') {
        sounds.playEvolution();
      } else {
        sounds.playPowerup();
      }
      vibrate.success();
      this.screenShake = tierCfg.screenShake || 6;
      const shockwaveRadius = tierKey === 'legendary' ? 300 : (tierKey === 'epic' ? 240 : (tierKey === 'rare' ? 180 : 130));
      this.particles.spawnShockwave(this.player.x, this.player.y, tierCfg.primaryColor || '#00f0ff', shockwaveRadius);
      this.particles.spawnExplosion(this.player.x, this.player.y, tierCfg.secondaryColor || '#00f0ff', 24, 3.5);
      const chestFloatingLabel = t(tierCfg.nameKey) || tierCfg.defaultName || t('float_chest');
      this.particles.spawnFloatingText(this.player.x, this.player.y - 32, chestFloatingLabel, tierCfg.primaryColor || '#00f0ff', 16);
      this.startModalTransition('LUCKY_CHEST', 28);
      return;
    }
    this.state = 'LUCKY_CHEST';
    this.modalInputLockUntil = performance.now() + 260;
    if (this.cancelDrag) this.cancelDrag();
    if (this.player) {
      this.player.targetX = this.player.x;
      this.player.targetY = this.player.y;
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 75);
    }
    if (sounds.setPauseFilter) sounds.setPauseFilter(true);

    const evolutions = this.getAvailableEvolutions();

    const availableUpgrades = [
      { id: 'laser', name: t('upg_laser_name'), stat: t('prev_dmg', { n: 25 }), color: '#00f0ff', level: this.player.upgrades.laser, maxLevel: 5, desc: t('upg_laser_desc') },
      { id: 'fireRate', name: t('upg_fireRate_name'), stat: t('prev_firerate', { n: 10 }), color: '#ffbe0b', level: this.player.upgrades.fireRate, maxLevel: 5, desc: t('upg_fireRate_desc') },
      { id: 'missiles', name: t('upg_missiles_name'), stat: t('stat_missile'), color: '#ff5500', level: this.player.upgrades.missiles, maxLevel: 4, desc: t('upg_missiles_desc') },
      { id: 'tesla', name: t('upg_tesla_name'), stat: t('stat_tesla'), color: '#38bdf8', level: this.player.upgrades.tesla || 0, maxLevel: 4, desc: t('upg_tesla_desc') },
      { id: 'drones', name: t('upg_drones_name'), stat: t('prev_drone1'), color: '#05ffa1', level: this.player.upgrades.drones, maxLevel: 3, desc: t('upg_drones_desc') },
      { id: 'emp', name: t('upg_emp_name'), stat: t('stat_emp'), color: '#ff0055', level: this.player.upgrades.emp, maxLevel: 3, desc: t('upg_emp_desc') },
      { id: 'shield', name: t('upg_shield_name'), stat: t('stat_shield15'), color: '#00f0ff', level: this.player.upgrades.shield, maxLevel: 4, desc: t('upg_shield_desc') },
      { id: 'magnet', name: t('upg_magnet_name'), stat: t('stat_magnet'), color: '#a855f7', level: this.player.upgrades.magnet, maxLevel: 4, desc: t('upg_magnet_desc') },
      { id: 'hull', name: t('upg_hull_name'), stat: t('stat_hull'), color: '#10b981', level: this.player.upgrades.hull || 0, maxLevel: 4, desc: t('upg_hull_desc') },
      { id: 'wingman', name: t('upg_wingman_name'), stat: t('stat_wing0'), color: '#00f0ff', level: this.player.upgrades.wingman || 0, maxLevel: 3, desc: t('upg_wingman_desc') }
    ].filter(u => u.level < u.maxLevel);

    // Kademeyi belirle (1: Common, 2: Rare, 3: Epic, 4: Legendary)
    let tier = requestedTier || this._pendingChestTier;
    this._pendingChestTier = null;
    if (!tier || !CHEST_TIERS[tier]) {
      if (evolutions.length > 0) {
        tier = 'legendary';
      } else {
        tier = 'rare';
      }
    }
    this.activeChestTier = tier;
    const tierConfig = CHEST_TIERS[tier] || CHEST_TIERS.legendary;

    let pool = [];
    let rewardCount = 1;
    if (tier === 'legendary') {
      pool = [...evolutions, ...availableUpgrades.sort(() => 0.5 - Math.random())];
      rewardCount = Math.min(pool.length, 3);
    } else if (tier === 'epic') {
      pool = [...evolutions.slice(0, 1), ...availableUpgrades.sort(() => 0.5 - Math.random())];
      rewardCount = Math.min(pool.length, 3);
    } else if (tier === 'rare') {
      pool = [...availableUpgrades.sort(() => 0.5 - Math.random())];
      rewardCount = Math.min(pool.length, 2);
    } else {
      // common
      pool = [...availableUpgrades.sort(() => 0.5 - Math.random())];
      rewardCount = Math.min(pool.length, 1);
    }

    if (pool.length === 0) {
      pool = [{ id: 'crystals_bonus', name: t('stat_crystals') || 'CRYSTALS', stat: `+${tierConfig.crystalBonus} CR`, color: tierConfig.primaryColor, desc: t('chest_crystal_bonus', { n: tierConfig.crystalBonus }) || `+${tierConfig.crystalBonus} Crystals` }];
    }

    this.pendingChestRewards = pool.slice(0, Math.max(1, rewardCount));
    this.pendingChestBonusReward = null;
    this.pendingChestIsJackpot = tier === 'legendary';

    if (jackpotBadge) {
      jackpotBadge.classList.remove('hidden');
      jackpotBadge.textContent = t(tierConfig.badgeKey) || tierConfig.defaultBadge;
      jackpotBadge.style.color = tierConfig.primaryColor;
      jackpotBadge.style.borderColor = tierConfig.primaryColor;
    }

    if (luckyChestTitle) {
      luckyChestTitle.textContent = t(tierConfig.nameKey) || tierConfig.defaultName;
      luckyChestTitle.style.color = tierConfig.primaryColor;
    }

    if (luckyChestSubtitle) {
      luckyChestSubtitle.textContent = t('chest_select_hint');
    }

    this.selectedChestRewardIndex = 0;

    const chestBox = document.getElementById('chest-3d-box');
    const btnClaimChest = document.getElementById('btn-claim-chest');
    const btnAdChestAll = document.getElementById('btn-ad-chest-all');
    const btnAdChestAllText = document.getElementById('btn-ad-chest-all-text');

    if (btnClaimChest) {
      btnClaimChest.textContent = t('chest_claim_' + tier) || t('chest_claim_single');
      btnClaimChest.style.pointerEvents = 'none';
      btnClaimChest.style.opacity = '0.5';
    }
    if (btnAdChestAll) {
      btnAdChestAll.disabled = true;
      btnAdChestAll.style.pointerEvents = 'none';
      btnAdChestAll.style.opacity = '0.5';
    }
    if (btnAdChestAllText) {
      btnAdChestAllText.textContent = t('chest_claim_all_ad');
    }

    // 14 Altın Koreografi - Koreografi 12: Dükkan / Sandık Açılımı (5 Adımlı Akış)
    if (chestBox) {
      chestBox.classList.remove('chest-open', 'chest-wobbling', 'chest-dropping');
      void chestBox.offsetWidth; // Yeniden tetikleme reflow
      chestBox.classList.add('chest-dropping');
    }

    if (luckyChestContainer) {
      luckyChestContainer.innerHTML = '';
      luckyChestContainer.style.opacity = '0';
      luckyChestContainer.style.transform = 'translateY(16px)';
      luckyChestContainer.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
    }

    try { history.pushState({ modal: 'lucky_chest' }, ''); } catch(e) {}
    this.updateModalVitals();

    // Çok Kademeli Sandık Açılış Koreografisini Başlat
    if (this.chestVfx) {
      this.chestVfx.start({
        width: this.width,
        height: this.height,
        tier: tier,
        rewards: this.pendingChestRewards,
        primaryReward: this.pendingChestRewards[0],
        isJackpot: this.pendingChestIsJackpot,
        onClaim: () => {
          if (this.state === 'LUCKY_CHEST') {
            this.claimLuckyChest(false, true);
          }
        }
      });
    }

    if (luckyChestModal) {
      luckyChestModal.classList.remove('hidden');
      luckyChestModal.style.setProperty('background', 'transparent', 'important');
      const modalCard = luckyChestModal.querySelector('.lucky-chest-card');
      if (modalCard && this.chestVfx && this.chestVfx.active) {
        modalCard.style.opacity = '0';
        modalCard.style.pointerEvents = 'none';
      }
    }

    // 1. Adım (Hazırlık): Tok iniş sesi ve haptik
    setTimeout(() => {
      if (this.state !== 'LUCKY_CHEST') return;
      sounds.playPowerup();
      vibrate.light();
    }, 180);

    // 2. Adım (Gerilim): Wobble sallantısı ve kilit ışığı sızması
    setTimeout(() => {
      if (this.state !== 'LUCKY_CHEST' || !chestBox) return;
      chestBox.classList.remove('chest-dropping');
      chestBox.classList.add('chest-wobbling');
      vibrate.medium();
    }, 450);

    // 3. Adım (Patlama): Kapak arkaya fırlar, ekran hit-stop, altın patlama
    setTimeout(() => {
      if (this.state !== 'LUCKY_CHEST' || !chestBox) return;
      chestBox.classList.remove('chest-wobbling');
      chestBox.classList.add('chest-open');
      sounds.playJackpot();
      vibrate.success();

      // 4. Adım (Ödül Fırlaması): Kartlar sandıktan fırlayarak sırayla dizilir
      setTimeout(() => {
        if (this.state !== 'LUCKY_CHEST') return;
        if (luckyChestContainer && luckyChestContainer.children.length === 0) {
          luckyChestContainer.style.opacity = '1';
          luckyChestContainer.style.transform = 'translateY(0)';
          this.pendingChestRewards.forEach((item, idx) => {
            const row = this.renderChestRewardCard(item, idx);
            luckyChestContainer.appendChild(row);
          });
        }

        // 5. Adım (Kutlama & Parlama): Butonlar aktifleşir ve dokunma açılır
        setTimeout(() => {
          if (this.state !== 'LUCKY_CHEST') return;
          if (btnClaimChest) {
            btnClaimChest.style.pointerEvents = 'auto';
            btnClaimChest.style.opacity = '1';
          }
          if (btnAdChestAll) {
            btnAdChestAll.disabled = false;
            btnAdChestAll.style.pointerEvents = 'auto';
            btnAdChestAll.style.opacity = '1';
          }
        }, 320);
      }, 180);
    }, 850);

    // Adım 5 (3000ms): Canvas koreografisi Müjde Kartı aşamasına ulaştığında DOM ödül kartlarını da görünür kıl
    setTimeout(() => {
      if (this.state !== 'LUCKY_CHEST' || !luckyChestModal) return;
      const modalCard = luckyChestModal.querySelector('.lucky-chest-card');
      if (modalCard) {
        modalCard.style.opacity = '1';
        modalCard.style.pointerEvents = 'auto';
      }
    }, 3000);
  }

  handleChestVfxTap(nowMs) {
    if (!this.chestVfx || !this.chestVfx.active) return 'INACTIVE';
    const action = this.chestVfx.handleTap(nowMs);
    if (action === 'SKIPPED_TO_REVEAL') {
      const chestBox = document.getElementById('chest-3d-box');
      const btnClaimChest = document.getElementById('btn-claim-chest');
      const btnAdChestAll = document.getElementById('btn-ad-chest-all');
      if (luckyChestModal) {
        const modalCard = luckyChestModal.querySelector('.lucky-chest-card');
        if (modalCard) {
          modalCard.style.opacity = '1';
          modalCard.style.pointerEvents = 'auto';
        }
      }
      if (chestBox) {
        chestBox.classList.remove('chest-dropping', 'chest-wobbling');
        chestBox.classList.add('chest-open');
      }
      if (luckyChestContainer && luckyChestContainer.children.length === 0 && Array.isArray(this.pendingChestRewards)) {
        luckyChestContainer.style.opacity = '1';
        luckyChestContainer.style.transform = 'translateY(0)';
        this.pendingChestRewards.forEach((item, idx) => {
          const row = this.renderChestRewardCard(item, idx);
          luckyChestContainer.appendChild(row);
        });
      }
      if (btnClaimChest) {
        btnClaimChest.style.pointerEvents = 'auto';
        btnClaimChest.style.opacity = '1';
      }
      if (btnAdChestAll) {
        btnAdChestAll.disabled = false;
        btnAdChestAll.style.pointerEvents = 'auto';
        btnAdChestAll.style.opacity = '1';
      }
    } else if (action === 'CLAIMED_AND_CLOSED') {
      if (this.state === 'LUCKY_CHEST') {
        this.claimLuckyChest(false, true);
      }
    }
    return action;
  }

  createChestRewardCard(item, idx) {
    return this.renderChestRewardCard(item, idx);
  }

  renderChestRewardCard(item, idx) {
    const row = document.createElement('div');
    const isSelected = idx === this.selectedChestRewardIndex;
    row.className = `upgrade-item-card ${item.isEvolution ? 'evolution-card' : ''} ${isSelected ? 'selected' : ''}`;
    row.style.setProperty('--card-color', item.color || '#ffbe0b');
    row.style.setProperty('--card-glow', `${item.color || '#ffbe0b'}55`);
    row.style.animation = `jackpotCardPop 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275) ${idx * 0.12}s backwards`;

    // Animasyon tamamlandığında animasyon kuralını temizle ki tıklamada 'opacity: 0' asla yeniden tetiklenmesin!
    row.addEventListener('animationend', () => {
      row.style.animation = 'none';
      row.style.opacity = '1';
    }, { once: true });

    row.addEventListener('click', () => {
      if (this.state !== 'LUCKY_CHEST') return;
      this.selectedChestRewardIndex = idx;
      if (luckyChestContainer) {
        const cards = luckyChestContainer.querySelectorAll('.upgrade-item-card');
        cards.forEach((c, i) => {
          c.style.animation = 'none';
          if (i === idx) {
            c.classList.add('selected');
            c.style.transform = 'scale(0.95)';
            c.style.borderColor = '#ffd700';
            c.style.boxShadow = '0 0 25px rgba(255, 215, 0, 0.7)';
            c.style.opacity = '1';
          } else {
            c.classList.remove('selected');
            c.style.opacity = '0.25';
          }
        });
      }
      sounds.playCardSelect();
      vibrate.medium();

      // Tek Dokunuşla Seçim: Seçenek tıklandığı an doğrudan ödülü al ve oyuna dön!
      setTimeout(() => {
        if (this.state === 'LUCKY_CHEST') {
          this.claimLuckyChest(false);
        }
      }, 90);
    });

    const tag = item.isEvolution ? `<span class="card-level-badge evolution-tag">${t('card_tag_evo') || 'EFSANEVİ EVRİM'}</span>` : `<span class="card-level-badge">${t('card_tag_free') || 'ÜCRETSİZ GELİŞTİRME'}</span>`;

    row.innerHTML = `
      <div class="card-art-box">
        ${this.getUpgradeSvg(item.id)}
      </div>
      <div class="card-content">
        <div class="card-header-row">
          <span class="card-title">${item.name}</span>
          <span class="card-stat-pill">${item.stat}</span>
        </div>
        <div class="card-meta-row">
          ${tag}
        </div>
        <div class="card-desc">${item.desc}</div>
      </div>
    `;
    return row;
  }

  watchAdForChestAll() {
    const btn = document.getElementById('btn-ad-chest-all');
    const btnText = document.getElementById('btn-ad-chest-all-text');
    if (btn) btn.disabled = true;
    if (btnText) btnText.textContent = t('ad_preparing') || 'Reklam Hazırlanıyor...';

    const onRewardSuccess = () => {
      this.claimLuckyChest(true, true);
    };

    const onError = (err) => {
      if (btn) btn.disabled = false;
      if (btnText) btnText.textContent = t('chest_claim_all_ad');
      noteAdMiss(this, err);
    };

    if (window.showRewardedAd) {
      window.showRewardedAd(
        onRewardSuccess,
        onError,
        window.ADMOB_CONFIG ? window.ADMOB_CONFIG.chestAdUnitId : null
      );
    } else {
      onRewardSuccess();
    }
  }

  claimLuckyChest(claimAll = false, force = false) {
    if (!force && performance.now() < (this.modalInputLockUntil || 0)) return;
    sounds.playLevelUp();
    sounds.playCardSelect();
    vibrate.success();

    if (this.pilotStats) {
      this.pilotStats.totalChests = (this.pilotStats.totalChests || 0) + 1;
      this.savePilotStats();
    }

    const activeTier = this.activeChestTier || (this.pendingChestIsJackpot ? 'legendary' : 'rare');
    const tierConfig = CHEST_TIERS[activeTier] || CHEST_TIERS.legendary;
    const crystalMult = 1 + (this.masteryTree?.crystalBonus || 0) * 0.10;
    const baseBonus = tierConfig.crystalBonus || (activeTier === 'legendary' ? 500 : (activeTier === 'epic' ? 250 : (activeTier === 'rare' ? 120 : 50)));
    const bonusCrystals = Math.round((claimAll ? baseBonus * 1.5 : baseBonus) * crystalMult);
    this.totalCrystals += bonusCrystals;
    this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + bonusCrystals;
    localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    this.updateCrystalsDisplay();

    // Kalkanı full tamir et ve ekstra can ver
    this.player.shield = this.player.maxShield;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + (activeTier === 'legendary' ? 50 : (activeTier === 'epic' ? 35 : 20)));

    const rewardsToApply = claimAll
      ? (this.pendingChestRewards || [])
      : [this.pendingChestRewards[this.selectedChestRewardIndex || 0] || this.pendingChestRewards[0]];

    if (rewardsToApply && rewardsToApply.length > 0) {
      for (let item of rewardsToApply) {
        if (!item) continue;
        if (item.id.startsWith('evo_')) {
          this.recordDiscoveredEvolution(item.id.replace(/^evo_/, ''));
          this.triggerEvolutionSurge(item.id, item.color || '#ffbe0b');
        }

        if (item.id === 'evo_vortex') {
          this.player.evolutions.vortexLaser = true;
        } else if (item.id === 'evo_cluster') {
          this.player.evolutions.clusterMissiles = true;
        } else if (item.id === 'evo_ion_storm') {
          this.player.evolutions.ionStorm = true;
        } else if (item.id === 'evo_nano_bastion') {
          this.player.evolutions.nanoBastion = true;
          this.player.maxShield += 30;
          this.player.shield = this.player.maxShield;
        } else if (item.id === 'evo_cryo') {
          this.player.evolutions.cryoBlaster = true;
        } else if (item.id === 'evo_saws') {
          this.player.evolutions.orbitalSaws = true;
        } else if (item.id === 'evo_supernova') {
          this.player.evolutions.supernova = true;
        } else if (item.id === 'evo_matrix') {
          this.player.evolutions.doomsdayMatrix = true;
        } else if (item.id === 'evo_hyper_saber' || item.id === 'evo_hyper_plasma') {
          this.player.evolutions.hyperSaber = true;
          this.player.evolutions.hyperPlasma = true;
        } else if (item.id === 'evo_void_drones') {
          this.player.evolutions.voidDrones = true;
        } else {
          this.player.upgrades[item.id] = (this.player.upgrades[item.id] || 0) + 1;
          if (item.id === 'magnet') this.player.magnetRange += 40;
          else if (item.id === 'shield') {
            this.player.maxShield += 20;
            this.player.shield = Math.min(this.player.maxShield, this.player.shield + 20);
          } else if (item.id === 'hull') {
            this.player.maxHp += 20;
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
          } else if (item.id === 'wingman') {
            this.syncWingmen();
          }
        }
      }
      this.pendingChestRewards = [];
    }

    if (this.chestVfx && this.chestVfx.active) {
      this.chestVfx.reset();
    }
    if (luckyChestModal) luckyChestModal.classList.add('hidden');
    if (sounds.setPauseFilter) sounds.setPauseFilter(false);
    const shockwaveColor = tierConfig.primaryColor || '#ffd700';
    this.particles.spawnShockwave(this.player.x, this.player.y, shockwaveColor, activeTier === 'legendary' ? 320 : (activeTier === 'epic' ? 260 : 180));
    this.particles.spawnExplosion(this.player.x, this.player.y, tierConfig.secondaryColor || '#ffbe0b', 32, 5);
    this.screenShake = tierConfig.screenShake || 8;
    this.particles.spawnFloatingText(this.player.x, this.player.y - 30, `+${bonusCrystals} CR!`, shockwaveColor, 16);
    if (this.isMerchantActive || (merchantModal && !merchantModal.classList.contains('hidden'))) {
      this.state = 'MERCHANT';
      this.updateHUD();
      return;
    }
    this.startSmoothResume(34);
    this.updateHUD();
  }

  // Yerel olay günlüğü (Faz 0 ölçüm): son 300 olayı saklar, sunucuya hiçbir şey göndermez
  logEvent(name, data = {}) {
    try {
      const raw = localStorage.getItem('neon_events');
      const arr = raw ? JSON.parse(raw) : [];
      arr.push({ t: Date.now(), e: name, ...data });
      while (arr.length > 300) arr.shift();
      localStorage.setItem('neon_events', JSON.stringify(arr));
    } catch (e) {}
  }

  // Kademeli menü: arayüz elementleri kontrolü (Zero-Friction Progressive Disclosure)
  applyMenuProgression() {
    const flights = (this.pilotStats && this.pilotStats.totalFlights) || parseInt(localStorage.getItem('neon_games_played') || '0', 10);
    const maxStage = this.unlockedLevel || 1;
    const isFlight0 = (flights === 0);

    // Sıfır Sürtünmeli İlk Giriş (Flight 0)
    document.body.classList.toggle('ftue-active', isFlight0);

    const btnStart = document.getElementById('btn-start');
    if (btnStart) {
      const launchText = btnStart.querySelector('.launch-text') || btnStart;
      if (launchText) {
        launchText.textContent = isFlight0 ? 'GÖREVE BAŞLA (BÖLÜM 1)' : (t('btn_start') || 'GÖREVE BAŞLA');
      }
    }

    // Kademeli Açılma Zinciri:
    // 1. Uçuş 0 tamamlandı (flights >= 1): Hangar & Teknoloji açılır
    const btnHangar = document.getElementById('btn-hangar');
    if (btnHangar) {
      btnHangar.style.display = (flights >= 1) ? '' : 'none';
    }

    // 2. Sefer Bölüm 1 tamamlandı (maxStage >= 2): Görevler & Günlük İkmal açılır
    const btnMissions = document.getElementById('btn-missions');
    if (btnMissions) {
      btnMissions.style.display = (maxStage >= 2) ? '' : 'none';
    }
    const btnDaily = document.getElementById('btn-daily-reward');
    if (btnDaily) {
      btnDaily.style.display = (maxStage >= 2) ? '' : 'none';
    }

    // Kuantum Reaktörü / Dron Madencisi: Uçuş 1 veya Sefer Bölüm 1 tamamlandığında (maxStage >= 2) açılır
    const btnLuckyWheel = document.getElementById('btn-lucky-wheel');
    if (btnLuckyWheel) {
      btnLuckyWheel.style.display = (flights >= 1 || maxStage >= 2) ? '' : 'none';
    }

    // 3. Sefer Bölüm 3 tamamlandı (maxStage >= 4): Fırtına Modu & Lider Tablosu açılır
    const btnLeaderboard = document.getElementById('btn-leaderboard');
    if (btnLeaderboard) {
      btnLeaderboard.style.display = (maxStage >= 4) ? '' : 'none';
    }

    const modeStormEl = document.getElementById('mode-storm');
    if (modeStormEl) {
      if (maxStage < 4) {
        modeStormEl.classList.add('feature-locked');
      } else {
        modeStormEl.classList.remove('feature-locked');
      }
    }

    const modeMutatorEl = document.getElementById('mode-mutator');
    if (modeMutatorEl) {
      if (maxStage < 3 && flights < 3) {
        modeMutatorEl.classList.add('feature-locked');
      } else {
        modeMutatorEl.classList.remove('feature-locked');
      }
    }
    this.updateStartScreenFTUE();
  }

  // Ölüm ekranı kancası: rekora ne kadar kaldı + tek dokunuşla kalıcı yükseltme
  buildGameOverHook(prevBest, isNewRecord) {
    const score = this.player ? this.player.score : 0;
    if (finalHighScore) finalHighScore.textContent = (this.highScores[this.currentMode] || 0).toLocaleString();

    const hook = document.getElementById('go-hook');
    if (hook) {
      if (this.currentMode === 'classic') {
        const lvlCfg = (typeof this.getLevelConfig === 'function') ? this.getLevelConfig(this.selectedLevel || 1) : { targetDuration: 60 };
        const targetDuration = (lvlCfg && lvlCfg.targetDuration) || 60;

        if (this.currentBoss && this.currentBoss.hp > 0 && this.currentBoss.maxHp > 0) {
          const bossHpPct = Math.max(1, Math.min(99, Math.round((this.currentBoss.hp / this.currentBoss.maxHp) * 100)));
          const bossProgressPct = 100 - bossHpPct;
          const bossInfo = (this.currentBoss.type && typeof Enemy.getBossInfo === 'function') ? Enemy.getBossInfo(this.currentBoss.type) : null;
          const bossName = (this.currentBoss.name || (bossInfo && bossInfo.name) || t('boss_commander_name') || t('boss_boss_vanguard_name') || 'ÖNCÜ KOMUTAN').toUpperCase();
          hook.className = 'go-hook-banner near-miss-banner';
          hook.innerHTML = `
            <div class="go-near-miss-text"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10" style="vertical-align:middle; margin-right:4px;"><path d="M5 1c0 2-2 2.5-2 4.5 0 1.5 1 2.5 2 2.5s2-1 2-2.5C7 3.5 5 3 5 1z" fill="#ff5500"/><path d="M5 4c0 1-1 1.2-1 2 0 0.8 0.5 1 1 1s1-0.2 1-1c0-0.8-1-1-1-2z" fill="#ffe600"/></svg>${t('go_near_miss_boss_hp', { name: bossName, pct: bossHpPct })}</div>
            <div class="go-near-miss-track"><div class="go-near-miss-fill" style="width: ${bossProgressPct}%;"></div></div>
            <span class="go-near-miss-label">${t('go_near_miss_progress', { pct: bossProgressPct })}</span>
          `;
        } else if ((this.gameTime || 0) >= 30) {
          const secLeft = Math.max(1, Math.round(targetDuration - (this.gameTime || 0)));
          const progressPct = Math.min(95, Math.max(10, Math.round(((this.gameTime || 0) / targetDuration) * 100)));
          const lvlNum = this.selectedLevel || 1;
          hook.className = 'go-hook-banner near-miss-banner';
          hook.innerHTML = `
            <div class="go-near-miss-text"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10" style="vertical-align:middle; margin-right:4px;"><path d="M5 1c0 2-2 2.5-2 4.5 0 1.5 1 2.5 2 2.5s2-1 2-2.5C7 3.5 5 3 5 1z" fill="#ff5500"/><path d="M5 4c0 1-1 1.2-1 2 0 0.8 0.5 1 1 1s1-0.2 1-1c0-0.8-1-1-1-2z" fill="#ffe600"/></svg>${t('go_near_miss_boss_time', { level: lvlNum, sec: secLeft })}</div>
            <div class="go-near-miss-track"><div class="go-near-miss-fill" style="width: ${progressPct}%;"></div></div>
            <span class="go-near-miss-label">${t('go_near_miss_progress', { pct: progressPct })}</span>
          `;
        } else {
          const wave2Target = 30;
          const secLeft = Math.max(1, wave2Target - Math.round(this.gameTime || 0));
          const progressPct = Math.min(95, Math.max(10, Math.round(((this.gameTime || 0) / wave2Target) * 100)));
          hook.className = 'go-hook-banner near-miss-banner';
          hook.innerHTML = `
            <div class="go-near-miss-text"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10" style="vertical-align:middle; margin-right:4px;"><path d="M5 1c0 2-2 2.5-2 4.5 0 1.5 1 2.5 2 2.5s2-1 2-2.5C7 3.5 5 3 5 1z" fill="#ff5500"/><path d="M5 4c0 1-1 1.2-1 2 0 0.8 0.5 1 1 1s1-0.2 1-1c0-0.8-1-1-1-2z" fill="#ffe600"/></svg>${t('go_near_miss_wave', { sec: secLeft })}</div>
            <div class="go-near-miss-track"><div class="go-near-miss-fill" style="width: ${progressPct}%;"></div></div>
            <span class="go-near-miss-label">${t('go_near_miss_progress', { pct: progressPct })}</span>
          `;
        }
      } else {
        if (isNewRecord && prevBest > 0) {
          hook.className = 'go-hook-banner record-banner';
          hook.innerHTML = `<span>${t('go_new_record')}</span> <strong>${score.toLocaleString()}</strong> <em>(${t('go_prev_best', { n: prevBest.toLocaleString() })})</em>`;
        } else if (isNewRecord) {
          hook.className = 'go-hook-banner record-banner';
          hook.innerHTML = `<span>${t('go_first_record')}</span> <strong>${score.toLocaleString()}</strong>`;
        } else {
          const left = Math.max(1, prevBest - score + 1);
          hook.className = 'go-hook-banner target-banner';
          hook.innerHTML = `<span>${t('go_target_left', { n: left.toLocaleString() })}</span> <em>(${t('go_best_label', { n: prevBest.toLocaleString() })})</em>`;
        }
      }
    }

    this.updateGameOverRestartBtn();

    // Günlük Görev İlerlemesi (1 El Daha Oyna İntikam Kancası)
    const missionCard = document.getElementById('go-mission-card');
    if (missionCard && Array.isArray(this.dailyMissions) && this.dailyMissions.length > 0) {
      // Tamamlanmamış ve hedefe en yakın görevi bul
      const pendingMissions = this.dailyMissions.filter(m => !m.claimed);
      if (pendingMissions.length > 0) {
        // Hedefe oran olarak en yakın olanı seç
        const bestMission = pendingMissions.slice().sort((a, b) => {
          const pctA = Math.min(1, (a.current || 0) / (a.goal || 1));
          const pctB = Math.min(1, (b.current || 0) / (b.goal || 1));
          return pctB - pctA;
        })[0];

        const cur = bestMission.current || 0;
        const goal = bestMission.goal || 1;
        const pct = Math.min(100, Math.round((cur / goal) * 100));
        const rem = Math.max(0, goal - cur);

        const badgeText = document.getElementById('go-mission-badge-text');
        if (badgeText) badgeText.textContent = t('go_mission_label');
        const pctEl = document.getElementById('go-mission-percent');
        if (pctEl) pctEl.textContent = `${pct}%`;
        const fillEl = document.getElementById('go-mission-fill');
        if (fillEl) fillEl.style.width = `${pct}%`;
        const descEl = document.getElementById('go-mission-desc');
        if (descEl) {
          const mDesc = t('mission_' + bestMission.id + '_desc') || bestMission.desc || '';
          if (cur >= goal) {
            descEl.innerHTML = `<strong>${mDesc}</strong> — <span style="color:#05ffa1;">${t('go_mission_completed')}</span>`;
          } else {
            descEl.innerHTML = `<strong>${mDesc}</strong> — <span style="color:#00f0ff;">${t('go_mission_remaining', { rem })}</span>`;
          }
        }
        missionCard.style.display = 'block';
      } else {
        missionCard.style.display = 'none';
      }
    } else if (missionCard) {
      missionCard.style.display = 'none';
    }

    // === İLERLEME & İNTİKAM KANCASI (ATÖLYE VE HANGAR GÜÇLENDİRME REHBERİ) ===
    const revengeCard = document.getElementById('go-revenge-card');
    if (revengeCard) {
      const allUpgrades = this.getTechCatalog()
        .map(item => ({ item, lvl: this.techUpgrades[item.id] || 0 }))
        .filter(o => o.lvl < o.item.maxLevel)
        .map(o => ({ ...o, cost: o.item.costs ? o.item.costs[o.lvl] : Math.round(o.item.baseCost * Math.pow(o.item.costMult || 1.15, o.lvl)) }))
        .sort((a, b) => a.cost - b.cost);

      const titleEl = document.getElementById('go-revenge-title');
      const pillEl = document.getElementById('go-revenge-cost-pill');
      const bodyEl = document.getElementById('go-revenge-body');
      const actionBtn = document.getElementById('go-revenge-action-btn');
      const btnText = document.getElementById('go-revenge-btn-text');

      const affordable = allUpgrades.filter(o => o.cost <= this.totalCrystals);

      if (affordable.length > 0) {
        // Durum A: Oyuncunun kristali en az bir yükseltmeye YETİYOR!
        const best = affordable[0];
        revengeCard.style.display = 'flex';
        if (titleEl) titleEl.textContent = t('go_revenge_title_ready');
        if (pillEl) pillEl.textContent = `${best.cost.toLocaleString()} CR`;
        if (bodyEl) {
          bodyEl.textContent = t('go_revenge_body_ready', {
            item: best.item.name,
            lvl: best.lvl + 1
          });
        }
        if (btnText) btnText.textContent = `${t('go_revenge_btn_upgrade')} (${best.cost.toLocaleString()} CR)`;
        if (actionBtn) {
          actionBtn.className = 'go-revenge-action-btn ready-mode';
          actionBtn.onclick = () => {
            sounds.init();
            if (this.totalCrystals < best.cost) return;
            this.totalCrystals -= best.cost;
            this.techUpgrades[best.item.id] = best.lvl + 1;
            localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
            this.saveTechUpgrades();
            sounds.playLevelUp();
            vibrate.success();
            this.updateCrystalsDisplay();
            this.logEvent('revenge_upgrade', { id: best.item.id, lvl: best.lvl + 1 });
            this.showToast(t('toast_upgraded', { name: best.item.name }), '#05ffa1');
            this.buildGameOverHook(prevBest, isNewRecord);
            this.updateGameOverRestartBtn();
          };
        }
      } else if (allUpgrades.length > 0) {
        // Durum B: Kristal yetmiyor ama en yakın yükseltme çok yakın!
        const nearest = allUpgrades[0];
        const rem = nearest.cost - this.totalCrystals;
        revengeCard.style.display = 'flex';
        if (titleEl) titleEl.textContent = t('go_revenge_title_near');
        if (pillEl) pillEl.textContent = `${this.totalCrystals.toLocaleString()}/${nearest.cost.toLocaleString()} CR`;
        if (bodyEl) {
          bodyEl.textContent = t('go_revenge_body_near', {
            rem: rem.toLocaleString(),
            item: nearest.item.name,
            lvl: nearest.lvl + 1
          });
        }
        if (btnText) btnText.textContent = t('btn_retry');
        if (actionBtn) {
          actionBtn.className = 'go-revenge-action-btn';
          actionBtn.onclick = () => {
            const btnRestart = document.getElementById('btn-restart');
            if (btnRestart) btnRestart.click();
          };
        }
      } else {
        // Durum C: Tüm atölye yükseltmeleri tamamlanmışsa kilitli gemi var mı bak
        const lockedSkins = Object.values(this.skins).filter(s => !s.unlocked);
        if (lockedSkins.length > 0) {
          const nextShip = lockedSkins[0];
          revengeCard.style.display = 'flex';
          if (titleEl) titleEl.textContent = t('go_revenge_title_ship');
          if (pillEl) pillEl.textContent = `${nextShip.cost.toLocaleString()} CR`;
          if (bodyEl) bodyEl.textContent = t('go_revenge_body_ship', { ship: t(`ship_${nextShip.id}_name`) || nextShip.name });
          if (btnText) btnText.textContent = t('btn_hangar');
          if (actionBtn) {
            actionBtn.className = 'go-revenge-action-btn';
            actionBtn.onclick = () => {
              const hangarBtn = document.getElementById('btn-gameover-hangar');
              if (hangarBtn) hangarBtn.click();
            };
          }
        } else {
          revengeCard.style.display = 'none';
        }
      }
    }
  }

  updateGameOverRestartBtn() {
    const btnRestart = document.getElementById('btn-restart');
    if (!btnRestart) return;

    const stats = [
      { id: 'hullMax', bonus: '+20 HP', toastKey: 'hybrid_toast_hull' },
      { id: 'shieldMax', bonus: '+15', toastKey: 'hybrid_toast_shield' },
      { id: 'damageBoost', bonus: '+12%', toastKey: 'hybrid_toast_damage' },
      { id: 'magnet', bonus: '+18', toastKey: 'hybrid_toast_magnet' }
    ];

    const affordable = [];
    for (const s of stats) {
      const cfg = TECH_WORKSHOP_CONFIG[s.id];
      if (!cfg) continue;
      const lvl = (this.techUpgrades && this.techUpgrades[s.id]) || 0;
      if (lvl >= cfg.maxLevel) continue;
      const cost = cfg.costs[lvl];
      if (cost <= this.totalCrystals) {
        affordable.push({
          stat: s.id,
          lvl,
          cost,
          name: t('tech_' + s.id + '_name'),
          bonus: s.bonus,
          toast: t(s.toastKey)
        });
      }
    }

    if (affordable.length > 0) {
      // Pick cheapest upgrade so rookie can immediately experience permanent progression
      affordable.sort((a, b) => a.cost - b.cost);
      const best = affordable[0];
      this.pendingHybridUpgrade = best;

      btnRestart.className = 'go-primary-restart-btn btn-hybrid-launch';
      btnRestart.innerHTML = `
        <span class="hybrid-tag"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10" style="margin-right:2px;"><path d="M5 0L1 6h4l-1 4 5-6H5l1-4z" fill="#00f0ff"/></svg>${best.name.toUpperCase()} (${best.bonus}) • ${best.cost.toLocaleString()} CR</span>
        <span class="hybrid-title">${t('hybrid_launch_title')}</span>
      `;

      // Hide lower static revenge card when primary CTA handles the upgrade
      const revengeCard = document.getElementById('go-revenge-card');
      if (revengeCard) revengeCard.style.display = 'none';
    } else {
      this.pendingHybridUpgrade = null;
      btnRestart.className = 'go-primary-restart-btn btn-instant-launch';
      btnRestart.innerHTML = `
        <span class="hybrid-title"><svg class="pixel-icon pixel-icon-sm" viewBox="0 0 12 12" style="margin-right:6px;"><path d="M6 1c1.5 0 3 2.5 3 5.5l1.5 2.5-2.5-1-2 4-2-4-2.5 1 1.5-2.5C2.5 3.5 4 1 6 1z" fill="currentColor"/><rect x="5" y="4" width="2" height="2" fill="#030816"/></svg>${t('instant_rematch_title')}</span>
      `;
    }
  }

  gameOver() {
    if (this.isTestFlight) {
      this.endShipTestFlight();
      return;
    }
    this.clearSuspendedRun();
    this.flushMissionSave();
    this.merchantSignalTimer = 0;
    const sigBtn = document.getElementById('merchant-signal-btn');
    if (sigBtn) sigBtn.classList.add('hidden');
    this.isMerchantActive = false;
    this.modalTransition = null;
    this.resumeRampTimer = 0;
    this.state = 'GAME_OVER';
    const killerSource = this.lastDamageSource || this.lastKillerType || 'hazard';
    this.lastKillerType = killerSource;
    analytics.logGameOver(this.currentMode, this.player ? this.player.score : 0, this.gameTime || 0, this.wave || 1, killerSource);
    const killerInfoEl = document.getElementById('go-killer-info');
    if (killerInfoEl) {
      const killerLabel = typeof this.getDamageSourceLabel === 'function' ? this.getDamageSourceLabel(killerSource) : String(killerSource).toUpperCase();
      const dmgSuffix = this.lastDamageAmount ? ` (HASAR: ${this.lastDamageAmount})` : '';
      killerInfoEl.textContent = `SON DARBE: ${killerLabel}${dmgSuffix}`;
      if (killerInfoEl.dataset) killerInfoEl.dataset.source = killerSource;
      if (killerInfoEl.style) killerInfoEl.style.display = 'block';
    }
    this.releaseWakeLock();
    sounds.setBossEnraged(false);
    sounds.setBossMode(false);
    sounds.stopBGM();
    sounds.playExplosion(true);
    vibrate.heavy();

    if (this.pilotStats) {
      this.pilotStats.maxTime = Math.max(this.pilotStats.maxTime, this.gameTime);
      this.savePilotStats();
    }

    const prevBest = this.highScores[this.currentMode] || 0;
    const isNewRecord = this.player.score > prevBest;
    if (isNewRecord) {
      this.highScores[this.currentMode] = this.player.score;
      localStorage.setItem(`neon_high_score_${this.currentMode}`, this.highScores[this.currentMode].toString());
      localStorage.setItem('neon_space_high_score', this.highScores['classic'].toString());
    }
    this.syncSubmitCurrentScores();
    const gamesPlayed = parseInt(localStorage.getItem('neon_games_played') || '0', 10) + 1;
    localStorage.setItem('neon_games_played', gamesPlayed.toString());
    this.noteQuietRunForAdGap();
    this.logEvent('run_end', { score: this.player.score, time: Math.round(this.gameTime), level: this.player.level, mode: this.currentMode, record: isNewRecord, killer: killerSource });
    this.applyMenuProgression();
    this.buildGameOverHook(prevBest, isNewRecord);
    this.renderDamageBreakdown();

    const mins = Math.floor(this.gameTime / 60).toString().padStart(2, '0');
    const secs = (this.gameTime % 60).toString().padStart(2, '0');

    finalScore.textContent = this.player.score.toLocaleString();
    finalTime.textContent = `${mins}:${secs}`;
    finalLevel.textContent = this.player.level.toString();
    const earned = this.crystalsEarnedThisRun || 0;
    // Roguelite Mesafe Çapalı Katlanan Kristal Ekonomisi:
    const time = this.gameTime || 0;
    const mTime = time / 60;
    const bosses = this.bossesDefeated || 0;
    const elites = this.elitesKilled || 0;
    const distanceReward = Math.round(15 + time * 0.5 + Math.pow(mTime, 2) * 35 + (this.player.level || 1) * 4 + bosses * 120 + elites * 25);
    const consolationBonus = distanceReward;
    const extraReward = Math.max(0, consolationBonus - earned);
    if (extraReward > 0) {
      this.totalCrystals += extraReward;
      this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + extraReward;
      localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
    }
    if ((this.bossesDefeated || 0) > 0 || (this.gameTime || 0) >= 90) {
      this.checkAugmentBlueprintDrop('gameover');
    }

    const totalRunGain = this.crystalsEarnedThisRun || 0;
    const baseGain = Math.max(35, totalRunGain);

    // Günlük Mutatör Tamamlama Bonusu (+400 Kristal)
    if (this.currentMode === 'mutator') {
      const todayKey = new Date().toISOString().slice(0, 10);
      const doneKey = `neon_mutator_done_${todayKey}`;
      if (!localStorage.getItem(doneKey) && (this.gameTime || 0) >= 60) {
        localStorage.setItem(doneKey, 'true');
        const bonus = 400;
        this.totalCrystals += bonus;
        this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + bonus;
        localStorage.setItem('neon_total_crystals', this.totalCrystals.toString());
        setTimeout(() => {
          this.showToast(t('mode_mutator_cleared', { bonus: 400 }), '#00f5ff');
        }, 500);
      }
    }

    // İlk Uçuş Tamamlama Kutlaması (FTUE)
    if (gamesPlayed === 1) {
      setTimeout(() => {
        this.showToast(t('toast_unlocked_celebration', { name: t('dock_hangar') || 'HANGAR' }), '#39ff14');
      }, 1000);
    }

    if (finalCrystals) finalCrystals.textContent = `+${totalRunGain.toLocaleString()} CR`;
    const finalCrystalsBoosted = document.getElementById('final-crystals-boosted');
    if (finalCrystalsBoosted) {
      finalCrystalsBoosted.textContent = `+${totalRunGain.toLocaleString()} CR`;
      finalCrystalsBoosted.style.color = '#ffd700';
    }

    this.gameOverAdUsed = false;
    const btnDoubleCrystals = document.getElementById('btn-double-crystals');
    if (btnDoubleCrystals) {
      btnDoubleCrystals.disabled = false;
      btnDoubleCrystals.classList.remove('done');
      btnDoubleCrystals.innerHTML = `<span id="btn-double-crystals-text">${t('gameover_double_ad', { n: baseGain })}</span>`;
    }

    const isNoAds = localStorage.getItem('neon_no_ads') === 'true';
    const freeRevives = parseInt(localStorage.getItem('neon_bonus_revives') || '0', 10);
    const totalFlights = (this.pilotStats && typeof this.pilotStats.totalFlights === 'number')
      ? this.pilotStats.totalFlights
      : parseInt(localStorage.getItem('neon_games_played') || '0', 10);
    const btnAdRevive = document.getElementById('btn-ad-revive');
    if (btnAdRevive) {
      if ((this.revivesUsed || 0) >= 1) {
        btnAdRevive.style.display = 'none';
      } else {
        btnAdRevive.style.display = 'flex';
        if (totalFlights <= 1) {
          btnAdRevive.className = 'go-revive-btn go-revive-free-net';
          btnAdRevive.innerHTML = `<svg class="pixel-icon pixel-icon-md" viewBox="0 0 16 16"><path d="M8 1v6M8 9v6M1 8h6M9 8h6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg> <span class="btn-main-text"><svg class="pixel-icon pixel-icon-xs" viewBox="0 0 10 10" style="margin-right:3px;"><path d="M5 0L1 6h4l-1 4 5-6H5l1-4z" fill="currentColor"/></svg>${t('btn_revive_tutorial_action')}</span> <span class="btn-pill-tag">${t('btn_revive_tutorial_tag')}</span>`;
        } else if (isNoAds && !this.vipReviveUsedThisRun) {
          btnAdRevive.className = 'go-revive-btn';
          btnAdRevive.innerHTML = `<svg class="pixel-icon pixel-icon-md" viewBox="0 0 16 16"><path d="M8 1v6M8 9v6M1 8h6M9 8h6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg> <span class="btn-main-text">${t('btn_revive_action')}</span> <span class="btn-pill-tag">${t('btn_vip_free') || 'VIP FREE'}</span>`;
        } else if (freeRevives > 0) {
          btnAdRevive.className = 'go-revive-btn';
          btnAdRevive.innerHTML = `<svg class="pixel-icon pixel-icon-md" viewBox="0 0 16 16"><path d="M8 1v6M8 9v6M1 8h6M9 8h6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg> <span class="btn-main-text">${t('btn_revive_action')}</span> <span class="btn-pill-tag">${t('btn_revive_free', { n: freeRevives })}</span>`;
        } else {
          btnAdRevive.className = 'go-revive-btn';
          btnAdRevive.innerHTML = `<svg class="pixel-icon pixel-icon-md" viewBox="0 0 16 16"><polygon points="5,3 13,8 5,13" fill="currentColor"/></svg> <span class="btn-main-text">${t('btn_revive_action')}</span> <span class="btn-pill-tag">${t('btn_revive_ad')}</span>`;
        }
      }
    }

    hud.classList.add('hidden');
    if (ultimateBtnContainer) ultimateBtnContainer.classList.add('hidden');
    if (miniQuestCard) miniQuestCard.classList.add('hidden');
    if (merchantModal) merchantModal.classList.add('hidden');
    if (gameoverModal) {
      gameoverModal.classList.remove('modal-exit-fast');
      gameoverModal.classList.remove('hidden');
    }
    this.updateGameOverRestartBtn();
    this.updateCrystalsDisplay();
    this.checkMissionsBadge();
  }

  noteQuietRunForAdGap() {
    if (this.adGapCounted || this.runSawRewardedAd) return;
    if ((this.gameTime || 0) < 60) return;
    const gamesPlayed = parseInt(localStorage.getItem('neon_games_played') || '0', 10);
    if (gamesPlayed <= 2) return;
    this.adGapCounted = true;
    const quietRuns = parseInt(localStorage.getItem('neon_runs_since_any_ad') || '0', 10) + 1;
    localStorage.setItem('neon_runs_since_any_ad', String(quietRuns));
  }

  maybeOfferMenuInterstitial() {
    if (this.menuBreakAdOffered) return;
    this.menuBreakAdOffered = true;
    if (this.runSawRewardedAd) return;
    if ((this.gameTime || 0) < 60) return;
    const gamesPlayed = parseInt(localStorage.getItem('neon_games_played') || '0', 10);
    if (gamesPlayed <= 2) return;
    const quietRuns = parseInt(localStorage.getItem('neon_runs_since_any_ad') || '0', 10);
    if (quietRuns < 4) return;
    if (window.triggerGameOverInterstitial) window.triggerGameOverInterstitial();
  }

  executeRevive() {
    this.revivesUsed = (this.revivesUsed || 0) + 1;
    this.deathPop = 0;
    if (gameoverModal) gameoverModal.classList.add('hidden');
    if (hud) hud.classList.remove('hidden');
    if (ultimateBtnContainer) ultimateBtnContainer.classList.remove('hidden');
    if (miniQuestCard && this.currentMiniQuest) miniQuestCard.classList.remove('hidden');
    this.updateHUD();
    this.startSmoothResume(34);
    if (this.player) {
      this.player.hp = Math.round(this.player.maxHp * 0.6);
      this.player.shield = this.player.maxShield;
      this.player.invulnerableTimer = 180; // 3 saniye dokunulmazlık
      this.player.lastStandUsed = false;
      this.player._lastStandClamped = false;
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ffd700', 360);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 40, t('float_revived'), '#ffd700', 18);
    }

    // 5 Adımlı Koreografi 6: 360° EMP ile ekrandaki tüm düşman mermilerini süpür
    if (this.enemyProjectiles) {
      this.enemyProjectiles.length = 0;
    }
    if (this.enemies) {
      for (const enemy of this.enemies) {
        if (!enemy.isBoss && !enemy.isIndestructible) {
          const dx = enemy.x - this.player.x;
          const dy = enemy.y - this.player.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 350) {
            enemy.x += (dx / d) * 75;
            enemy.y += (dy / d) * 75;
            enemy.frozen = 60;
          }
        }
      }
    }

    sounds.playJackpot();
    sounds.startBGM();
    vibrate.success();
    EventBus.emit('PLAYER_REVIVED', { revivesUsed: this.revivesUsed });
  }

  // === OYUN DÖNGÜSÜ GÜNCELLEME ===
  update(dt = 1.0) {
    this.frames = (this.frames || 0) + 1;
    if (this._perkCd) {
      for (const perkKey in this._perkCd) {
        if (this._perkCd[perkKey] > 0) this._perkCd[perkKey] -= dt;
      }
    }

    // Fırlatma/Bölüm Başlatma Süreci: State uyumsuzluklarını ve donmaları %100 engeller
    if (this.launching) {
      this.particles.update(this.width, this.height);
      this.launchProgress = (this.launchProgress || 0) + dt;
      this.particles.startWarp(22);
      this.screenShake = Math.min(8, this.launchProgress * 0.28);
      if (this.launchProgress >= 24) {
        this.launching = false;
        if (startScreen) startScreen.classList.remove('launching');
        this.startNewGame();
      }
      return;
    }

    if (this.state === 'MENU') {
      this.particles.update(this.width, this.height);
      return;
    }

    if (this.state === 'PAUSED') {
      return;
    }

    const isMerchantModalVisible = Boolean(merchantModal && !merchantModal.classList.contains('hidden'));
    const isMerchantTransitioning = Boolean(this.modalTransition && this.modalTransition.type === 'MERCHANT');
    if (this.state === 'MERCHANT' || isMerchantModalVisible || (this.isMerchantActive && !isMerchantTransitioning)) {
      if (this.state === 'PLAYING' && isMerchantModalVisible) {
        this.state = 'MERCHANT';
      }
      this.particles.update(this.width, this.height);
      return;
    }

    if (this.state !== 'PLAYING') {
      if (this.chestVfx && this.chestVfx.active) {
        this.chestVfx.update(dt * 16.667);
      }
      this.particles.update(this.width, this.height);
      return;
    }

    // Vuruş Ağırlığı & Mikro Donma (Hit Stop): Mermi darbelerinde 2 kare dünyayı dondurur
    if (this.deathPop > 0) {
      this.deathPop -= dt;
      if (this.player) this.player.hitFlash = Math.max(this.player.hitFlash || 0, 4);
      this.particles.update(this.width, this.height);
      if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 0.7);
      if (this.deathPop <= 0) {
        if (this.player && this.particles) {
          this.particles.spawnExplosion(this.player.x, this.player.y, '#ffffff', 12, 4.4);
          this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 80);
        }
        this.screenShake = Math.max(this.screenShake || 0, 6);
        this.gameOver();
      }
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      // Parçacıklar ve ekran sarsıntısı donmaz, hafif hareket eder
      if (this.screenShake > 0) {
        this.screenShake = Math.max(0, this.screenShake - dt * 0.85);
      }
      this.particles.update(this.width, this.height, dt * 0.3);
      return;
    }

    // Kombo Zamanlayıcısı
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    // === BAŞLANGIÇ METEOR KÜTLESİ VE MERKEZ KIRMIZI BOMBA YÖNETİMİ ===
    if (this.openingHookGap > 0) {
      this.openingHookGap -= dt;
      if (this.openingHookGap <= 0) {
        this.spawnOpeningMeteorCluster(this.wave);
      }
    } else if (this.openingSwarmPhase > 0) {
      this.openingClusterTimer = (this.openingClusterTimer || 0) + dt;

      let remainingClusterCount = 0;
      for (let ci = 0; ci < this.enemies.length; ci++) {
        const e = this.enemies[ci];
        if (e && e.isOpeningCluster && !e.toRemove && e.hp > 0) remainingClusterCount++;
      }
      if (remainingClusterCount === 0 || this.openingClusterTimer > 720) {
        if (remainingClusterCount > 0) {
          for (let ci = 0; ci < this.enemies.length; ci++) {
            const rock = this.enemies[ci];
            if (rock && rock.isOpeningCluster) {
              rock.isOpeningCluster = false;
            }
          }
        }
        if ((this.openingHooksLeft || 0) > 1) {
          this.openingHooksLeft -= 1;
          // Paced hook gap: Hook 2 arrives at ~10s, Hook 3 arrives at ~23.5s
          const targetNextTime = this.openingHooksLeft === 2 ? 10 : 23.5;
          const currentTime = (this.gameTime || 0) + (this.timeAccumulator || 0);
          const remainingTime = Math.max(0.8, targetNextTime - currentTime);
          this.openingHookGap = Math.round(remainingTime * 60);
          this.openingClusterTimer = 0;
        } else {
          const wasHook = (this.openingHooksLeft || 0) > 0;
          this.openingHooksLeft = 0;
          this.openingHookGap = 0;
          this.openingSwarmPhase = 0;
          if (wasHook) this.nextMeteorHookTime = this.gameTime + 80;
        }
      }
    } else if (
      this.gameTime >= (this.nextMeteorHookTime || 0) &&
      this.nextMeteorHookTime > 0 &&
      !this.currentBoss &&
      !this.stormBossWarningTriggered &&
      !this.levelBossWarningTriggered
    ) {
      let crowding = 0;
      for (let ci = 0; ci < this.enemies.length; ci++) {
        const e = this.enemies[ci];
        if (e && e.hp > 0 && !e.toRemove && !(e.type && e.type.startsWith('boss'))) crowding++;
      }
      if (crowding < 7) {
        const belt = Math.min(9, Math.floor(this.gameTime / 36));
        this.spawnOpeningMeteorCluster(this.wave, true, belt);
        this.nextMeteorHookTime = this.gameTime + 34 + belt * 2;
      } else {
        this.nextMeteorHookTime = this.gameTime + 8;
      }
    }

    // 120Hz/60Hz ekranlarda gerçek saniye hesabı
    this.timeAccumulator = (this.timeAccumulator || 0) + (dt / 60);
    if (this.timeAccumulator >= 1.0) {
      const addedSecs = Math.floor(this.timeAccumulator);
      this.gameTime += addedSecs;
      this.timeAccumulator -= addedSecs;
      sounds.setCombatIntensity(Math.min(1.0, this.gameTime / 180));
      // Her 30 saniyede bir dalga seviyesi artar
      if (this.gameTime % 30 === 0) {
        this.wave++;
        const targetSector = this.getSectorForWave(this.wave);
        if (targetSector !== this.currentSectorId) {
          this.triggerSectorWarp(targetSector);
        }
      }
      this.updateMissionProgress('survive_time', Math.floor(this.gameTime), true);
      this.updateHUD();
    }

    // Zaman Yavaşlatıcı (Temporal Slow)
    if (this.temporalSlowTimer > 0) {
      this.temporalSlowTimer -= dt;
      dt *= 0.35;
    }

    // Mini Görev Zamanlayıcısı ve İlerlemesi
    if (this.currentMiniQuest) {
      if (this.currentMiniQuest.type === 'dodge') {
        this.currentMiniQuest.dodgeTimer = (this.currentMiniQuest.dodgeTimer || 0) + (dt / 60);
        this.updateMiniQuestProgress('dodge', this.currentMiniQuest.dodgeTimer, true);
      }
    } else {
      this.nextMiniQuestTimer -= (dt / 60);
      if (this.nextMiniQuestTimer <= 0) {
        this.currentMiniQuest = this.generateMiniQuest();
      }
    }

    // Orbital Plazma Testereleri Evrimi (Süpersonik Dönen Testereler)
    if (this.player.evolutions && this.player.evolutions.orbitalSaws) {
      this.sawAngle = (this.sawAngle || 0) + 0.14 * dt;
      const sawDist = 72;
      for (let s = 0; s < 2; s++) {
        const ang = this.sawAngle + s * Math.PI;
        const sx = this.player.x + Math.cos(ang) * sawDist;
        const sy = this.player.y + Math.sin(ang) * sawDist;
        for (let enemy of this.enemies) {
          if (enemy.hp > 0 && !enemy.toRemove && Math.hypot(enemy.x - sx, enemy.y - sy) < 26 + enemy.radius) {
            const sawDmg = 1.6 * dt * (this.player.damageMultiplier || 1.0);
            this.applyCappedEnemyDamage(enemy, sawDmg);
            this.recordWeaponDamage('saws', sawDmg);
            if (Math.random() < 0.3 * dt) {
              sounds.playHitmarker();
              this.particles.spawnExplosion(sx, sy, '#ff0055', 3, 1.3);
            }
            if (enemy.hp <= 0) {
              this.handleEnemyDeath(enemy);
            }
          }
        }
        if (Array.isArray(this.enemyProjectiles)) {
          for (let p = this.enemyProjectiles.length - 1; p >= 0; p--) {
            const ep = this.enemyProjectiles[p];
            if (!ep) continue;
            const edx = ep.x - sx;
            const edy = ep.y - sy;
            if (edx * edx + edy * edy < 28 * 28) {
              if (this.particles && this.particles.spawnHitSparks) {
                this.particles.spawnHitSparks(ep.x, ep.y, 0, 0, '#00ffff');
              }
              this.enemyProjectiles.splice(p, 1);
            }
          }
        }
      }
    }

    // Hiperuzay Warp Sayacı
    if (this.warpTimer > 0) {
      this.warpTimer -= dt;
      if (this.warpTimer < 0) this.warpTimer = 0;
    }

    // Ekran Sarsıntısını Azalt
    if (this.screenShake > 0) {
      this.screenShake *= Math.pow(0.9, dt);
      if (this.screenShake < 0.2) this.screenShake = 0;
    }

    // Savunma Hattı Flaşını Azalt
    if (this.barrierFlash > 0) {
      this.barrierFlash -= dt;
      if (this.barrierFlash < 0) this.barrierFlash = 0;
    }

    // Kırmızı Hasar Flash Sönümlemesi
    if (this.damageFlash > 0) {
      this.damageFlash -= 0.04 * dt;
      if (this.damageFlash < 0) this.damageFlash = 0;
    }

    // Sıyırma (Graze) Siyan Flaş/Vinyet Sönümlemesi
    if (this.grazePulse > 0) {
      this.grazePulse -= 2.5 * dt;
      if (this.grazePulse < 0) this.grazePulse = 0;
    }

    // Oyuncu Hareketi (Klavye desteği)
    const skinSpeed = this.player.speedMultiplier || 1;
    const overthrust = (this.currentSkinId === 'cyberpunk' && this.player.adrenalineTimer > 0) ? 1.25 : 1;
    const moveSpeed = 5.4 * dt * skinSpeed * overthrust;
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) this.player.targetX -= moveSpeed;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) this.player.targetX += moveSpeed;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) this.player.targetY -= moveSpeed;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) this.player.targetY += moveSpeed;

    // Akıcı ve Çevik Takip (Snappy Exponential Follow ~0.70 - Gecikmesiz, anlık ve pürüzsüz tepki)
    const dx = this.player.targetX - this.player.x;
    const dy = this.player.targetY - this.player.y;
    const moveDist = Math.hypot(dx, dy);
    const speedMult = (this.player.speedMultiplier || 1) * ((this.currentSkinId === 'cyberpunk' && this.player.adrenalineTimer > 0) ? 1.25 : 1);
    const follow = Math.min(1, Math.max(0.70 * dt, 1 - Math.exp(-28 * (dt / 60) * 2.65)) * speedMult);
    this.player.vx = dx * follow;
    this.player.vy = dy * follow;
    this.player.x += dx * follow;
    this.player.y += dy * follow;
    if (this.player.knockX || this.player.knockY) {
      this.player.x += this.player.knockX || 0;
      this.player.y += this.player.knockY || 0;
      this.player.knockX *= 0.5;
      this.player.knockY *= 0.5;
      if (Math.abs(this.player.knockX) < 0.04) this.player.knockX = 0;
      if (Math.abs(this.player.knockY) < 0.04) this.player.knockY = 0;
    }
    this.player.x = Math.max(16, Math.min(this.width - 16, this.player.x));
    const minY = Math.max(36, this.height * 0.38);
    this.player.y = Math.max(minY, Math.min(this.height - 36, this.player.y));

    // Eklenti: Art Yakıcı Plazması (Afterburner Blast)
    if (this.hasEquippedAugment('afterburner_blast') && Math.hypot(this.player.vx || 0, this.player.vy || 0) > 0.5) {
      const flameX = this.player.x;
      const flameY = this.player.y + 20;
      if (Math.random() < 0.35 && this.particles) {
        this.particles.spawnExplosion(flameX + (Math.random() * 10 - 5), flameY + Math.random() * 10, '#ff5500', 2, 1.2);
      }
      if (this.enemyProjectiles && this.enemyProjectiles.length > 0) {
        for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
          const ep = this.enemyProjectiles[i];
          if (ep && Math.hypot(ep.x - flameX, ep.y - flameY) < 28) {
            ep.toRemove = true;
            this.enemyProjectiles.splice(i, 1);
            if (this.particles) this.particles.spawnExplosion(ep.x, ep.y, '#ff5500', 4, 1.5);
          }
        }
      }
    }
    // Kuantum Faz Sayacı (Phantom Jet Özel Koruması) & Diriliş Dokunulmazlığı
    if (this.player.phaseTimer > 0) this.player.phaseTimer -= dt;
    if (this.player.phaseCooldown > 0) this.player.phaseCooldown -= dt;
    if (this.player.invulnerableTimer > 0) this.player.invulnerableTimer = Math.max(0, this.player.invulnerableTimer - dt);
    if (this.grazeDoubleDamageTimer > 0) this.grazeDoubleDamageTimer = Math.max(0, this.grazeDoubleDamageTimer - dt);

    // Kozmik Eserler Periyodik Döngüsü
    if (this.player.activeRelics) {
      // 1. Nanobot Otomatik Onarım (Nano Repair: 7sn hasarsızlıkta 2sn'de bir +2 HP)
      if (this.player.activeRelics.nano_repair) {
        this.player.nanoRepairTimer = (this.player.nanoRepairTimer || 0) + dt;
        if (this.player.nanoRepairTimer >= 420) {
          if (this.player.hp < this.player.maxHp) {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
            this.particles.spawnFloatingText(this.player.x, this.player.y - 30, '+2 HP', '#05ffa1', 12);
          }
          this.player.nanoRepairTimer = 300;
        }
      }
      // 2. Manyetik Aşırı Yükleme (Magnetic Overdrive: 12sn'de bir global vakum)
      if (this.player.activeRelics.magnetic_overdrive) {
        this.player.magneticOverdriveTimer = (this.player.magneticOverdriveTimer || 0) + dt;
        if (this.player.magneticOverdriveTimer >= 720) {
          this.player.magneticOverdriveTimer = 0;
          this.player.vacuumTimer = Math.max(this.player.vacuumTimer || 0, 120);
          this.particles.spawnShockwave(this.player.x, this.player.y, '#38bdf8', 260);
          sounds.playPowerup();
        }
      }
      // 3. Yörünge Savunma Uydusu (Orbital Familiar: mermileri saptırır)
      if (this.player.activeRelics.orbital_familiar) {
        this.player.orbitalFamiliarAngle = (this.player.orbitalFamiliarAngle || 0) + 0.055 * dt;
        const famX = this.player.x + Math.cos(this.player.orbitalFamiliarAngle) * 44;
        const famY = this.player.y + Math.sin(this.player.orbitalFamiliarAngle) * 44;
        if (Array.isArray(this.enemyProjectiles)) {
          for (let pi = this.enemyProjectiles.length - 1; pi >= 0; pi--) {
            const ep = this.enemyProjectiles[pi];
            if (Math.hypot(ep.x - famX, ep.y - famY) < 20) {
              ep.toRemove = true;
              this.particles.spawnExplosion(famX, famY, '#00f0ff', 4, 1.2);
              sounds.playHitmarker();
            }
          }
        }
      }
    }
    if (this.player.tetherHitCooldown > 0) this.player.tetherHitCooldown = Math.max(0, this.player.tetherHitCooldown - dt);

    // Hangar 15 Saniyelik Gemi Test Uçuşu Sayacı (Part 3.4)
    if (this.isTestFlight) {
      this.testFlightTimer = (this.testFlightTimer || 0) - dt;
      if (this.enemies.length < 6 && this.frames % 30 === 0) {
        const sx = 40 + Math.random() * (this.width - 80);
        const types = ['asteroid_m', 'scout', 'asteroid_bomb', 'asteroid_gold'];
        this.enemies.push(new Enemy(sx, -30, types[Math.floor(Math.random() * types.length)], 0.85, 0.9));
      }
      if (this.testFlightTimer <= 0) {
        this.endShipTestFlight();
        return;
      }
    }

    // Asit İzi & Zehir Emisyonu (Toxic Jet Özel Yeteneği: İleri Yönlü Biyolojik Korozyon Konisi)
    if (this.currentSkinId === 'toxic' && (this.frames % 12 === 0)) {
      this.particles.spawnExplosion(this.player.x + (Math.random() * 24 - 12), this.player.y - 30, '#05ffa1', 3, 1.6);
      for (let enemy of this.enemies) {
        if (enemy.hp > 0 && !enemy.toRemove && Math.abs(enemy.x - this.player.x) < 48 && enemy.y < this.player.y && enemy.y > this.player.y - 120) {
          const applied = this.applyCappedEnemyDamage(enemy, 2.2 * dt, false);
          this.recordWeaponDamage('special', applied);
          if (enemy.hp <= 0) {
            this.handleEnemyDeath(enemy);
          }
        }
      }
    }

    if (this.currentSkinId === 'vortex') {
      this.player.vortexTimer = (this.player.vortexTimer || 0) + dt;
      if (this.player.vortexTimer >= SHIP_BALANCE.vortex.singularityIntervalFrames) {
        this.player.vortexTimer = 0;
        sounds.playLaser();
        this.vortices.push({
          x: this.player.x,
          y: Math.max(70, this.player.y - 130),
          timer: SHIP_BALANCE.vortex.singularityDurationFrames,
          radius: SHIP_BALANCE.vortex.singularityRadius,
          isNovaVortex: true,
          isShipSingularity: true
        });
        this.particles.spawnShockwave(this.player.x, this.player.y - 40, '#bf5af2', 70);
      }
    }

    if (this.currentSkinId === 'chrono') {
      this.player.chronoTimer = (this.player.chronoTimer || 0) + dt;
      if (this.player.chronoTimer >= SHIP_BALANCE.chrono.chronoNovaIntervalFrames) {
        this.player.chronoTimer = 0;
        const freezeDur = SHIP_BALANCE.chrono.chronoFreezeDurationFrames;
        sounds.playCrit();
        this.particles.spawnShockwave(this.player.x, this.player.y, '#ffd700', 160);
        this.particles.spawnFloatingText(this.player.x, this.player.y - 30, t('perk_chrono_freeze'), '#ffd700', 14);
        for (let enemy of this.enemies) {
          if (enemy.hp > 0 && !enemy.toRemove) {
            const boss = enemy.isBoss || (enemy.type && String(enemy.type).startsWith('boss'));
            enemy.freezeTimer = boss ? 0 : freezeDur;
            if (boss) enemy.slowTimer = freezeDur;
          }
        }
        for (let ep of this.enemyProjectiles) {
          ep.freezeTimer = freezeDur;
        }
      }
    }

    if (!this.fireZones) this.fireZones = [];
    for (let fi = this.fireZones.length - 1; fi >= 0; fi--) {
      const zone = this.fireZones[fi];
      zone.timer -= dt;
      if (this.frames % 8 === 0) {
        this.particles.spawnExplosion(zone.x + (Math.random() * 40 - 20), zone.y + (Math.random() * 40 - 20), '#ff3d00', 2, 1.1);
      }
      for (let enemy of this.enemies) {
        if (enemy.hp <= 0 || enemy.toRemove) continue;
        if (Math.hypot(enemy.x - zone.x, enemy.y - zone.y) < zone.radius) {
          const burned = this.applyCappedEnemyDamage(enemy, (zone.dps || 6) * dt * 0.35, false);
          this.recordWeaponDamage('special', burned);
          if (enemy.hp <= 0) this.handleEnemyDeath(enemy);
        }
      }
      if (zone.timer <= 0) this.fireZones.splice(fi, 1);
    }

    // === 2 DİNAMİK TAKTİKSEL MOD: ÜSTTE AĞIR BALYOZ (TUK-TUK) // ALTTA SERİ SALDIRI ===
    // Histerezis ölü bölgesi (0.67 giriş, 0.73 çıkış) ile titreşim ve ses spam'ini önle
    let currentZone = this.player.combatZone || 'rear';
    if (currentZone === 'rear') {
      if (this.player.y < this.height * 0.67) currentZone = 'front';
    } else {
      if (this.player.y > this.height * 0.73) currentZone = 'rear';
    }

    if (this.player.combatZone !== currentZone) {
      const prevZone = this.player.combatZone;
      this.player.combatZone = currentZone;
      if (prevZone) {
        sounds.playJetMorph(currentZone);
        // Telefon üzerinde güçlü ve kesin hissedilen haptik vuruş
        vibrate.heavy();
        this.player.zoneFlash = 1.0; // Jet üzerinde anlık reaktif parlama
        this.player.morphAnim = 1.0; // Transformers / mekanik dönüşüm sayacı
        this.player.zoneTransitionAnim = 1.0;
        this.zoneLineFlashTimer = 35; // Sınır çizgisinde tam ekran lazer parlaması
        this.zoneLineFlashZone = currentZone;

        const zColor = currentZone === 'front' ? '#38bdf8' : '#ff0055';
        if (localStorage.getItem('neon_zone_hint') !== '1') {
          const hintKey = currentZone === 'front' ? 'tut_zone_front' : 'tut_zone_rear';
          this.particles.spawnFloatingText(this.player.x, this.player.y - 42, txt(hintKey), zColor, 13);
          const seen = (this._zoneHints || '') + currentZone;
          this._zoneHints = seen;
          if (seen.includes('front') && seen.includes('rear')) localStorage.setItem('neon_zone_hint', '1');
        }
        this.player.zoneBannerTimer = 0;
        this.particles.spawnShockwave(this.player.x, this.player.y, '#ffffff', 52);
        this.particles.spawnShockwave(this.player.x, this.player.y, zColor, 75);
        for (let s = 0; s < 10; s++) {
          this.particles.spawnExplosion(this.player.x + (Math.random() * 28 - 14), this.player.y + (Math.random() * 28 - 14), zColor, 3, 1.5);
        }
      }
    }

    // Ön hatta (Hücum Bölgesi) kalma cesareti ödülü: Sürekli bonus Overdrive enerjisi üretir!
    if (this.player.combatZone === 'front' && !this.player.isFever) {
      this.player.feverCharge = Math.min(100, this.player.feverCharge + 0.08 * dt);
      if (Math.random() < 0.25 * dt) {
        this.particles.spawnExplosion(this.player.x + (Math.random() * 20 - 10), this.player.y + 15, '#ff0055', 2, 1.0);
      }
    }

    // Hareket Etmeme Durumu (Sabit Odaklanmış Siper Duruşu - Bir Tık Daha Hızlı Seri Atış)
    if (moveDist < 1.8) {
      this.player.stationaryTimer = (this.player.stationaryTimer || 0) + dt;
      if (this.player.stationaryTimer >= 8) {
        this.player.isStationary = true;
      }
    } else {
      this.player.stationaryTimer = 0;
      this.player.isStationary = false;
    }

    // İpeksi Yumuşak Aerodinamik Yatma (Aerodynamic spring-damper response, max 0.55 rad)
    const targetTilt = Math.max(-0.55, Math.min(0.55, dx * 0.024));
    const tiltDiff = targetTilt - (this.player.tilt || 0);
    this.player.tiltVel = ((this.player.tiltVel || 0) + tiltDiff * 0.20 * dt) * Math.pow(0.74, dt);
    this.player.tilt = Math.max(-0.55, Math.min(0.55, (this.player.tilt || 0) + this.player.tiltVel * dt));

    // Evrim / Dönüşüm Animasyonu & Zone Banner Sönümlemesi
    if (this.player.morphAnim > 0) {
      this.player.morphAnim = Math.max(0, this.player.morphAnim - 0.05 * dt);
    }
    if (this.player.zoneBannerTimer > 0) {
      this.player.zoneBannerTimer = Math.max(0, this.player.zoneBannerTimer - dt);
    }

    // Afterimages sönümlemesi
    if (this.player.afterimages && this.player.afterimages.length > 0) {
      for (let ai = this.player.afterimages.length - 1; ai >= 0; ai--) {
        this.player.afterimages[ai].alpha -= 0.08 * dt;
        if (this.player.afterimages[ai].alpha <= 0) {
          this.player.afterimages.splice(ai, 1);
        }
      }
    }

    // Overdrive / Fever Modu Süresi & Gemiye Özel Nihai Güç (Ultimate Burst)
    if (this.player.isFever) {
      this.player.feverTimer -= dt;
      this.player.skinUltTick = (this.player.skinUltTick || 0) + dt;
      if (this.player.skinUltTick >= 40) { // ~0.65 saniyede bir gemiye özel yetenek patlaması
        this.player.skinUltTick = 0;
        this.triggerSkinOverdriveBurst();
      }
      if (this.player.feverTimer <= 0) {
        this.player.isFever = false;
        this.player.feverCharge = 0;
      }
    }

    // Overcharge ve Vakum Mıknatıs Süreleri
    if (this.player.overchargeTimer > 0) {
      this.player.overchargeTimer -= dt;
      if (this.player.overchargeTimer <= 0) {
        this.player.overchargeTimer = 0;
        if (((this.pilotStats && this.pilotStats.totalFlights) || 0) === 0) {
          this.zoneLineFlashTimer = 45;
          this.zoneLineFlashZone = this.player.combatZone || 'rear';
          if (this.particles) {
            this.particles.spawnFloatingText(this.player.x, this.player.y - 38, 'TAKTİKSEL İKİ BÖLGE AKTİF!', '#00f0ff', 14);
          }
        }
      }
    }
    if (this.zoneLineFlashTimer > 0) {
      this.zoneLineFlashTimer = Math.max(0, this.zoneLineFlashTimer - dt);
    }
    if (this.merchantSignalTimer > 0) {
      this.merchantSignalTimer -= dt;
      const sigTimer = document.getElementById('merchant-signal-timer');
      if (sigTimer) {
        sigTimer.textContent = `${Math.max(1, Math.ceil(this.merchantSignalTimer / 60))}s`;
      }
      if (this.merchantSignalTimer <= 0) {
        this.merchantSignalTimer = 0;
        const sigBtn = document.getElementById('merchant-signal-btn');
        if (sigBtn) sigBtn.classList.add('hidden');
        this.totalCrystals = (this.totalCrystals || 0) + 25;
        this.crystalsEarnedThisRun = (this.crystalsEarnedThisRun || 0) + 25;
        this.updateCrystalsDisplay();
        if (this.player && this.particles) {
          this.particles.spawnFloatingText(this.player.x, this.player.y - 28, 'TRANSİT GEÇİŞ PRİMİ +25 CR', '#05ffa1', 14);
        }
      }
    }
    if (this.player.elementalAuraTimer > 0) {
      this.player.elementalAuraTimer = Math.max(0, this.player.elementalAuraTimer - dt);
    }
    if (this.player.vacuumTimer > 0) {
      this.player.vacuumTimer -= dt;
    }
    if (this.player.adrenalineTimer > 0) {
      this.player.adrenalineTimer -= dt;
    }
    if (this.player.cryoSlowTimer > 0) {
      this.player.cryoSlowTimer -= dt;
    }
    if (sounds.setComboFilter && this.frames % 10 === 0) {
      sounds.setComboFilter(this.comboCount, this.player.isFever);
    }

    // Pilot Yeteneği Bekleme Süresi & Aktif Yetenek Süreleri
    if (this.player.abilityCooldown > 0) {
      this.player.abilityCooldown = Math.max(0, this.player.abilityCooldown - dt);
    }
    if (this.player.titanShieldTimer > 0) {
      this.player.titanShieldTimer -= dt;
      if (this.frames % 8 === 0) {
        this.particles.spawnExplosion(this.player.x + (Math.random() * 30 - 15), this.player.y + (Math.random() * 30 - 15), '#ffbe0b', 1, 1);
      }
    }

    // İkiz Motor Egzoz Alevleri & Kostüme Özel Kuyruk İzi (Skin Tail & Engine Trails)
    const isManeuvering = (moveDist > 2.0 || Math.abs(dx) > 1.6 || dy < -1.0);
    const thrusterRate = isManeuvering ? 1.0 : (0.70 * dt);
    if (Math.random() < thrusterRate) {
      const cosT = Math.cos(this.player.tilt);
      const sinT = Math.sin(this.player.tilt);
      const skinId = this.currentSkinId || 'cyberpunk';
      const skin = this.skins[skinId] || this.skins.cyberpunk;
      const isFever = this.player.isFever;
      const isOvercharge = this.player.overchargeTimer > 0;
      
      const trail = (this.trails && this.trails[this.equippedTrailId]) || null;
      let flameColor = isOvercharge ? '#bf5af2' : (isFever ? '#ffbe0b' : (trail && trail.id !== 'default' ? trail.color : skin.flame));
      if (trail && trail.id === 'rainbow') {
        flameColor = `hsl(${((this.frames || 0) * 10) % 360}, 100%, 60%)`;
      }

      // Sol ve sağ nozül konumları
      const leftX = this.player.x + (-7 * cosT - 18 * sinT);
      const leftY = this.player.y + (-7 * sinT + 18 * cosT);
      const rightX = this.player.x + (7 * cosT - 18 * sinT);
      const rightY = this.player.y + (7 * sinT + 18 * cosT);

      if (isManeuvering) {
        // Hızlı manevra ve ileri atılma: Çift art yakıcı (Afterburner) plazma alevi (Mavi/Beyaz parlak plazma)
        const afterburnerColor = Math.random() < 0.4 ? '#ffffff' : '#38bdf8';
        if (typeof this.particles.spawnAfterburner === 'function') {
          this.particles.spawnAfterburner(leftX, leftY, afterburnerColor);
          this.particles.spawnAfterburner(rightX, rightY, afterburnerColor);
        } else {
          this.particles.spawnThruster(leftX, leftY, afterburnerColor);
          this.particles.spawnThruster(rightX, rightY, afterburnerColor);
        }
      } else {
        this.particles.spawnThruster(leftX, leftY, flameColor);
        this.particles.spawnThruster(rightX, rightY, flameColor);
      }

      // Özel Motor İzi & Kostüm Parçacıkları
      if (!isFever && !isOvercharge && Math.random() < 0.45 * dt) {
        const midX = (leftX + rightX) / 2;
        const midY = (leftY + rightY) / 2 + 4;
        if (trail && trail.id === 'flame') {
          // Akkor Kızıl Alev Kıvılcımları
          this.particles.spawnExplosion(midX, midY, Math.random() < 0.5 ? '#ff3d00' : '#ff9100', 1, 1.2);
        } else if (trail && trail.id === 'electric') {
          // Tesla Şimşek Kıvılcımları
          this.particles.spawnExplosion(midX, midY, Math.random() < 0.5 ? '#a855f7' : '#d946ef', 1, 1.0);
          if (Math.random() < 0.15) this.particles.spawnShockwave(midX, midY, '#c084fc', 28);
        } else if (trail && trail.id === 'rainbow') {
          // Prizmatik Spektrum Işıması
          const rColor = `hsl(${((this.frames || 0) * 12 + 60) % 360}, 100%, 65%)`;
          this.particles.spawnThruster(midX, midY, rColor);
        } else if (trail && trail.id === 'toxic') {
          // Zehirli Biyoplazma Zümrüt Parıltısı
          this.particles.spawnExplosion(midX, midY, Math.random() < 0.5 ? '#05ffa1' : '#10b981', 1, 0.8);
        } else if (skinId === 'solar') {
          // Güneş Kıvılcımları
          this.particles.spawnExplosion(midX, midY, Math.random() < 0.5 ? '#ff9100' : '#ff3d00', 1, 0.8);
        } else if (skinId === 'toxic') {
          this.particles.spawnExplosion(midX, midY, Math.random() < 0.5 ? '#05ffa1' : '#10b981', 1, 0.6);
        } else if (skinId === 'phantom') {
          this.particles.spawnExplosion(midX, midY, Math.random() < 0.5 ? '#e0f7fa' : '#a855f7', 1, 0.7);
        } else {
          // Standart İyon İzi
          this.particles.spawnThruster(midX, midY, '#00f0ff');
        }
      }
    }

    // Pasif otomatik kalkan yenilenmesi kaldırıldı: Kalkan SADECE düşen kalkan güçlendiricisi (pickup_shield) veya seviye atlama kartlarıyla yenilenir!
    this.player.shieldRegenTimer = 0;
    this.player.nanoRepairTimer = 0; // Hasar alınınca nanobot onarımı sıfırlanır
    if (this.player.activeRelics && this.player.activeRelics.titan_bulkhead) {
      amount = Math.max(1, amount - 2);
    }

    // Telegraph Lazer Uyarılarını Güncelle (Boss aktifken yeni telegraf uyarıları iptal edilir)
    if (this.currentBoss && !this.currentBoss.toRemove) {
      this.telegraphs = [];
    }
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tel = this.telegraphs[i];
      tel.timer -= dt;
      if (tel.timer <= 0) {
        if (tel.type === 'dive_bomber') {
          this.enemies.push(new Enemy(tel.x, -25, 'dive_bomber', 1 + (this.wave - 1) * 0.15, 1.1 * (this.waveSpeedBonus || 1.0)));
        } else if (tel.type === 'kamikaze') {
          this.enemies.push(new Enemy(tel.x, -25, 'kamikaze', 1 + (this.wave - 1) * 0.15, 1.25 * (this.waveSpeedBonus || 1.0)));
        } else if (tel.type === 'laser_beam') {
          if (!this.activeBeams) this.activeBeams = [];
          this.activeBeams.push({
            x: tel.x,
            width: 32,
            timer: 45, // ~0.75s active beam
            maxTimer: 45
          });
          sounds.playBossAlarm();
          this.screenShake = 6;
        } else {
          this.enemies.push(new Enemy(tel.x, -35, 'asteroid_m', 1, 1.6 * (this.waveSpeedBonus || 1.0)));
        }
        this.telegraphs.splice(i, 1);
      }
    }

    // Aktif Enerji Işınlarını (Death Beam) Güncelle & Hasar Kontrolü
    if (this.activeBeams) {
      for (let i = this.activeBeams.length - 1; i >= 0; i--) {
        const beam = this.activeBeams[i];
        beam.timer -= dt;
        if (Math.abs(this.player.x - beam.x) < (beam.width / 2 + this.player.radius * 0.75)) {
          if ((!this.player.beamHitCooldown || this.player.beamHitCooldown <= 0) && !(this.player.phaseTimer > 0 || this.player.invulnerableTimer > 0)) {
            this.takeDamage(16, beam.x, this.player.y, 'beam');
            this.player.beamHitCooldown = 30;
            this.particles.spawnShockwave(this.player.x, this.player.y, '#ff0055', 110);
            vibrate.heavy();
          }
        }
        if (beam.timer <= 0) {
          this.activeBeams.splice(i, 1);
        }
      }
      if (this.player.beamHitCooldown > 0) {
        this.player.beamHitCooldown -= dt;
      }
    }

    // Güçlendirme Kapsüllerini Güncelle & Toplama
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.update(this.height, dt);

      const dist = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (dist < p.radius + this.player.radius) {
        sounds.playPowerup();
        vibrate.success();
        this.particles.spawnShockwave(p.x, p.y, p.color, 140);

        if (p.type === 'overcharge') {
          this.player.overchargeTimer = 160; // ~2.6 saniye (kullanıcı talebi: 2-3 saniyelik)
        } else if (p.type === 'shield') {
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + 25);
          this.updateHUD();
        } else if (p.type === 'magnet') {
          this.player.vacuumTimer = 180; // 3 saniye mega vakum
        } else if (p.type === 'nuke') {
          // Taktiksel EMP Savunması (Düşmanları yok etmez, gemi etrafındaki mermileri savuşturur)
          sounds.playNuke();
          vibrate.medium();
          this.screenShake = 6;
          this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 240);
          this.enemyProjectiles = this.enemyProjectiles.filter(ep => {
            return Math.hypot(ep.x - this.player.x, ep.y - this.player.y) > 240;
          });
          this.particles.spawnFloatingText(this.player.x, this.player.y - 30, 'EMP SAVUNMA!', '#00f0ff', 15);
        }
        this.powerups.splice(i, 1);
      } else if (p.toRemove) {
        this.powerups.splice(i, 1);
      }
    }

    // Altın Uzay Sandıkları Güncelle & Toplama
    for (let i = this.luckyChests.length - 1; i >= 0; i--) {
      const chest = this.luckyChests[i];
      chest.update(this.height, dt);

      const dist = Math.hypot(chest.x - this.player.x, chest.y - this.player.y);
      if (dist < chest.radius + this.player.radius) {
        if (this.modalTransition || this.isMerchantActive) continue;
        const chestTier = chest.tier || 'common';
        this.luckyChests.splice(i, 1);
        this.triggerLuckyChest(false, chestTier);
        break;
      } else if (chest.toRemove) {
        this.luckyChests.splice(i, 1);
      }
    }

    // Boss aktifken veya uyarı aşamasındayken aktif uzay olaylarını (Asteroit Sağanağı vb.) durdur
    if (this.activeEvent && (this.currentBoss || this.levelBossWarningTriggered || this.stormBossWarningTriggered)) {
      this.activeEvent = null;
      if (eventBanner) eventBanner.classList.add('hidden');
    }

    // Rastgele Uzay Olayları (Mini Space Events: Fırtına, Kristal, Karadelik, Güneş Patlaması, Kargo Baskını)
    if (!this.activeEvent && !this.currentBoss && !this.levelBossWarningTriggered && !this.stormBossWarningTriggered && this.gameTime >= this.nextEventTime) {
      const roll = Math.random();
      let eventType, eventName, duration;
      if (this.gameTime < 75) {
        // İlk 75 saniyede oyuncuyu sıkmamak için karadelik ÇIKMASIN!
        // Oyuncuyu ısıtan, ödüllü veya aksiyonlu olaylar çıksın
        if (roll < 0.55) {
          eventType = 'crystal_surge';
          eventName = '[ETKİNLİK] ALTIN KRİSTAL BULUTU! (6 SN)';
          duration = 6;
        } else {
          eventType = 'meteor_storm';
          eventName = '[!] ASTEROİT SAĞANAĞI! (8 SN)';
          duration = 8;
        }
      } else {
        if (roll < 0.40) {
          eventType = 'meteor_storm';
          eventName = '[!] ASTEROİT SAĞANAĞI! (8 SN)';
          duration = 8;
        } else if (roll < 0.75) {
          eventType = 'crystal_surge';
          eventName = '[ETKİNLİK] ALTIN KRİSTAL BULUTU! (6 SN)';
          duration = 6;
        } else {
          eventType = 'cargo_run';
          eventName = '>> GİZLİ KARGO GEMİSİ SIZDI! (8 SN)';
          duration = 8;
        }
      }

      this.activeEvent = {
        type: eventType,
        name: eventName,
        timer: duration * 60,
        maxTimer: duration * 60,
        spawnTick: 0,
        isLeft: Math.random() < 0.5,
        bhX: this.width / 2,
        bhY: this.height * 0.40
      };
      this.nextEventTime = this.gameTime + 38 + Math.random() * 22;
      if (eventBanner && eventBannerText) {
        flashEventBanner(this.activeEvent.name, 'info');
      }
      sounds.playBossAlarm();
      vibrate.medium();
    }

    if (this.activeEvent) {
      this.activeEvent.timer -= dt;
      this.activeEvent.spawnTick += dt;

      if (this.activeEvent.type === 'meteor_storm') {
        if (this.activeEvent.spawnTick >= 26) {
          this.activeEvent.spawnTick = 0;
          const sx = 35 + Math.random() * (this.width - 70);
          const bombType = this.getRandomBombType();
          this.enemies.push(new Enemy(sx, -30, Math.random() < 0.25 ? bombType : 'asteroid_m', 1, 1.05));
        }
      } else if (this.activeEvent.type === 'crystal_surge') {
        if (this.activeEvent.spawnTick >= 20) {
          this.activeEvent.spawnTick = 0;
          const cx = 35 + Math.random() * (this.width - 70);
          this.gems.push(new Gem(cx, -20, 3));
        }
      } else if (this.activeEvent.type === 'cargo_run') {
        if (this.activeEvent.spawnTick >= 40) {
          this.activeEvent.spawnTick = -9999; // Tek kargo gemisi
          const cx = 50 + Math.random() * (this.width - 100);
          this.enemies.push(new Enemy(cx, -40, 'cargo_freighter', 1, 0.7));
          this.particles.spawnFloatingText(cx, 100, t('float_cargo'), '#ffd700', 16);
        }
      } else if (this.activeEvent.type === 'black_hole') {
        const bx = this.activeEvent.bhX;
        const by = this.activeEvent.bhY;
        // Kristalleri merkeze doğru topla
        for (let gem of this.gems) {
          if (gem.toRemove) continue;
          const d = Math.hypot(gem.x - bx, gem.y - by);
          if (d < 260) {
            gem.x += (bx - gem.x) * 0.08 * dt;
            gem.y += (by - gem.y) * 0.08 * dt;
          }
        }
        // Düşmanları çek ve ezici karadelik hasarıyla parçala
        for (let enemy of this.enemies) {
          if (enemy.hp <= 0 || enemy.toRemove) continue;
          const d = Math.hypot(enemy.x - bx, enemy.y - by);
          if (d < 260 && !enemy.isBoss && !(enemy.type && enemy.type.startsWith('boss')) && !enemy.isFleetMember) {
            enemy.x += (bx - enemy.x) * 0.06 * dt;
            enemy.y += (by - enemy.y) * 0.06 * dt;
          }
          if (d < 95) {
            this.applyCappedEnemyDamage(enemy, 1.8 * dt, false);
            if (Math.random() < 0.45 * dt) {
              this.particles.spawnExplosion(enemy.x, enemy.y, '#bf5af2', 4, 1.4);
            }
          }
        }
        // Girdap partikülleri
        if (Math.random() < 0.4 * dt) {
          this.particles.spawnShockwave(bx, by, '#bf5af2', 80);
        }
      }

      if (this.activeEvent.timer <= 0) {
        if (this.activeEvent.type === 'black_hole') {
          // SÜPERNOVA ÇÖKÜŞÜ & KRİSTAL PATLAMASI
          const bx = this.activeEvent.bhX;
          const by = this.activeEvent.bhY;
          sounds.playJackpot();
          sounds.playNuke();
          vibrate.heavy();
          this.screenShake = 14;
          this.whiteFlash = 0.8;
          this.particles.spawnShockwave(bx, by, '#ffffff', 400);
          this.particles.spawnShockwave(bx, by, '#bf5af2', 300);
          this.particles.spawnFloatingText(bx, by - 20, t('float_supernova'), '#ffd700', 16);
          // Tüm düşman mermilerini sil!
          this.enemyProjectiles = [];
          // Alan içindeki düşmanlara süpernova şoku!
          for (let enemy of this.enemies) {
            if (enemy.hp <= 0 || enemy.toRemove) continue;
            const d = Math.hypot(enemy.x - bx, enemy.y - by);
            if (d < 280) {
              this.applyCappedEnemyDamage(enemy, 40);
              this.particles.spawnExplosion(enemy.x, enemy.y, '#bf5af2', 8, 2);
            }
          }
          // Dışa doğru saçılan 14 zengin kristal!
          for (let k = 0; k < 14; k++) {
            const angle = (k / 14) * Math.PI * 2;
            const dist = 30 + Math.random() * 45;
            const gx = bx + Math.cos(angle) * dist;
            const gy = by + Math.sin(angle) * dist;
            this.gems.push(new Gem(gx, gy, 3));
          }
        }
        this.activeEvent = null;
        if (eventBanner) eventBanner.classList.add('hidden');
      }
    }

    // Karadelik Girdapları (Vortex Laser Evolution & Nova Singularity)
    for (let v = this.vortices.length - 1; v >= 0; v--) {
      const vortex = this.vortices[v];
      vortex.timer -= dt;

      // Kristalleri girdaba doğru çek (optimize kare mesafe)
      const pullRadius = vortex.isNovaVortex ? 260 : 130;
      const pullRadiusSq = pullRadius * pullRadius;
      for (let gem of this.gems) {
        if (gem.toRemove) continue;
        const dx = gem.x - vortex.x;
        const dy = gem.y - vortex.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < pullRadiusSq && dSq > 1) {
          gem.x -= dx * 0.1 * dt;
          gem.y -= dy * 0.1 * dt;
        }
      }

      // Yakındaki düşmanlara çekim ve hasar uygula
      for (let enemy of this.enemies) {
        if (enemy.hp <= 0 || enemy.toRemove) continue;
        const dx = enemy.x - vortex.x;
        const dy = enemy.y - vortex.y;
        const dSq = dx * dx + dy * dy;
        if (vortex.isNovaVortex && dSq < pullRadiusSq && !enemy.isBoss && !(enemy.type && enemy.type.startsWith('boss')) && !enemy.isFleetMember) {
          enemy.x -= dx * 0.045 * dt;
          enemy.y -= dy * 0.045 * dt;
        }
        const rSum = vortex.radius + enemy.radius;
        if (dSq < rSum * rSum) {
          const vDmg = (vortex.isNovaVortex ? 0.55 : 0.24) * dt;
          const vApplied = this.applyCappedEnemyDamage(enemy, vDmg);
          this.recordWeaponDamage(vortex.isNovaVortex ? 'special' : 'laser', vApplied);
          if (Math.random() < 0.08 * dt) {
            this.particles.spawnExplosion(vortex.x, vortex.y, '#d946ef', 1, 1);
          }
          if (enemy.hp <= 0) {
            this.handleEnemyDeath(enemy);
          }
        }
      }

      if (vortex.timer <= 0) {
        if (vortex.isShipSingularity) {
          this.particles.spawnShockwave(vortex.x, vortex.y, '#38bdf8', 96);
          for (let enemy of this.enemies) {
            if (enemy.hp <= 0 || enemy.toRemove) continue;
            if (Math.hypot(enemy.x - vortex.x, enemy.y - vortex.y) < 120) {
              const burst = this.applyCappedEnemyDamage(enemy, 35 * (this.player.damageMultiplier || 1));
              this.recordWeaponDamage('special', burst);
              if (enemy.hp <= 0) this.handleEnemyDeath(enemy);
            }
          }
        }
        this.vortices.splice(v, 1);
      }
    }

    // Oyuncu Silah Sistemleri
    this.updateWeapons(dt);

    // Düşman Doğuşu
    this.spawnEnemies(dt);

    // Düşmanları Güncelle & Çarpışma Kontrolleri
    this.updateEnemies(dt);

    // Kristal Toplama
    this.updateGems(dt);

    // Geçiş sırasında birikmiş XP varsa geçiş biter bitmez seviye atlamayı tetikle
    if (this.player && this.player.xp >= this.player.nextXp && !this.modalTransition && !(this.resumeRampTimer > 0)) {
      this.checkLevelUp();
    }

    // Görsel Efektleri Güncelle: Adaptif Arka Plan Motoru (Adaptive Scroll & Warp Feel)
    const pacing = this.currentMode === 'storm'
      ? SPAWN_PACING.getStormPacing(this.gameTime || 0)
      : SPAWN_PACING.getClassicPacing(this.gameTime || 0);
    let targetFlow = pacing ? pacing.speedMult : 1.0;

    // Gemi İtkisi (Yukarı giderken ivmelen, aşağı giderken motor freni)
    if (this.player && typeof this.player.vy === 'number') {
      const vyFactor = Math.max(-1.5, Math.min(1.5, -this.player.vy * 0.08));
      targetFlow += vyFactor;
    }

    // Overdrive / Adrenalin / Graze boost
    if (this.player && this.player.isFever) targetFlow += 1.2;
    if (this.player && this.player.adrenalineTimer > 0) targetFlow += 0.6;
    if (this.grazeDoubleDamageTimer > 0) targetFlow += 0.5;

    // Boss Aşamaları
    if (this.currentBoss && this.currentBoss.hp > 0 && !this.currentBoss.toRemove) {
      if (this.currentBoss.enraged || (this.currentBoss.hp / this.currentBoss.maxHp) <= 0.5) {
        targetFlow = Math.max(targetFlow, 2.4);
      } else {
        targetFlow = Math.min(targetFlow, 0.65);
      }
    }

    // Zaman Yavaşlatıcı
    if (this.temporalSlowTimer > 0) {
      targetFlow = 0.15;
    }

    targetFlow = Math.max(0.15, Math.min(4.5, targetFlow));
    if (this.particles) {
      this.particles.targetBgFlowSpeed = targetFlow;
      this.particles.update(this.width, this.height, dt);
    }
  }

  armPerk(key, frames) {
    if (!this._perkCd) this._perkCd = {};
    if ((this._perkCd[key] || 0) > 0) return false;
    this._perkCd[key] = frames;
    return true;
  }

  updateWeapons(dt = 1.0) {
    // Ateş hızı tavanı: çoklu namlu ve seri atış üst üste binince dakikada bir şelale olmasın.
    const timeBonus = Math.min(0.10, (this.gameTime / 45) * 0.015);
    const levelBonus = Math.min(0.08, (this.player.level - 1) * 0.008);
    const upgradeBonus = (this.player.upgrades.fireRate - 1) * 0.045;
    const stationaryBonus = this.player.isStationary ? 0.06 : 0.0;
    const isCyberpunk = this.currentSkinId === 'cyberpunk';
    const adrenalineBoost = isCyberpunk ? 0.25 : 0.06;
    const adrenalineBonus = this.player.adrenalineTimer > 0 ? adrenalineBoost : 0.0;
    const phaseFireBonus = (this.currentSkinId === 'phantom' && this.player.phaseTimer > 0) ? 0.12 : 0.0;
    const archBonus = Math.min(0.08, (this.player.archetypeFireRateBonus || 1.0) - 1.0);
    const overchargeBonus = this.hasEquippedAugment('overcharge_barrel') ? 0.35 : 0.0;
    const wmLevel = this.player.upgrades.wingman || 0;
    const wingmanSynergy = wmLevel > 0 ? Math.min(0.05, 0.02 + (wmLevel - 1) * 0.01) : 0;
    const coolerBonus = ((this.player.upgrades.cooldown_cooler || 0) * 0.08);
    const speedMult = Math.min(2.50, 1 + timeBonus + levelBonus + upgradeBonus + coolerBonus + stationaryBonus + adrenalineBonus + phaseFireBonus + archBonus + wingmanSynergy + overchargeBonus);

    const baseInterval = this.player.isFever ? 10 : 17;
    const fireFloor = this.player.isFever ? 6 : (this.hasEquippedAugment('overcharge_barrel') ? 7 : 10);
    const fireInterval = Math.max(fireFloor, Math.round(baseInterval / speedMult));
    const powerCoreMult = 1 + ((this.player.upgrades.power_core || 0) * 0.12);

    // 1. Ana Silah Sistemi
    const zone = this.player.combatZone || 'rear';
    if (zone === 'front') {
      // === ÖN HAT (AĞIR BALYOZ): 6 GEMİNİN GÜÇ SIRALAMASI & KADANSI ===
      // Cyberpunk (6.5/10) -> Solar (7.5/10) -> Toxic (7.8/10) -> Vortex (8.3/10) -> Phantom (8.8/10) -> CHRONO APEX (9.5/10)
      const HEAVY_CADENCE = {
        cyberpunk: { burstCount: 2, burstSpacing: 5,  reloadFrames: 28, dmgScale: 0.65 },
        solar:     { burstCount: 1, burstSpacing: 0,  reloadFrames: 38, dmgScale: 1.25 },
        toxic:     { burstCount: 1, burstSpacing: 0,  reloadFrames: 30, dmgScale: 1.15 },
        phantom:   { burstCount: 4, burstSpacing: 4,  reloadFrames: 30, dmgScale: 0.38 },
        vortex:    { burstCount: 1, burstSpacing: 0,  reloadFrames: 34, dmgScale: 1.20 },
        chrono:    { burstCount: 4, burstSpacing: 7,  reloadFrames: 28, dmgScale: 0.68, isAccelerating: true }
      };

      if (typeof this.player.heavyBurstQueue !== 'number') {
        this.player.heavyBurstQueue = 0;
        this.player.heavyBurstInterval = 0;
        this.player.heavyReloadTimer = 0;
        this.player.heavyShotIndex = 0;
      }

      const skinId = this.currentSkinId;
      const cadence = HEAVY_CADENCE[skinId] || HEAVY_CADENCE.cyberpunk;

      if (this.player.heavyReloadTimer > 0) {
        this.player.heavyReloadTimer -= dt;
      }

      // Şarj tamamlandıysa ve bekleyen atış yoksa yeni burst başlat
      if (this.player.heavyReloadTimer <= 0 && this.player.heavyBurstQueue <= 0) {
        this.player.heavyBurstQueue = cadence.burstCount;
        this.player.heavyShotIndex = 0;
        this.player.heavyBurstInterval = 0; // ilk atış anında tetiklenir
      }

      if (this.player.heavyBurstQueue > 0) {
        this.player.heavyBurstInterval -= dt;
        if (this.player.heavyBurstInterval <= 0) {
          const shotIdx = this.player.heavyShotIndex;
          this.player.heavyShotIndex++;
          this.player.heavyBurstQueue--;

          // Ses & Hissiyat: Gemiye ve atış indeksine özel ses profili
          const pitch = 0.95 + (shotIdx * 0.12);
          if (skinId === 'solar') {
            sounds.playNuke();
            this.screenShake = Math.max(this.screenShake, 6.5);
            vibrate.heavy();
          } else if (skinId === 'vortex') {
            sounds.playWarp();
            this.screenShake = Math.max(this.screenShake, 4.8);
            vibrate.medium();
          } else {
            if (typeof sounds.playRailgun === 'function') sounds.playRailgun(pitch);
            if (cadence.burstCount === 1) {
              this.screenShake = Math.max(this.screenShake, 5.0);
              vibrate.heavy();
            } else {
              this.screenShake = Math.max(this.screenShake, 2.8);
              vibrate.light();
            }
          }

          const muzzleY = this.player.y - 24;
          // Fiziksel silah geri tepmesi (Recoil Kick) ve görsel namlu alevi (Muzzle Punch)
          this.player.knockY = 3.5;
          this.particles.spawnHitSparks(this.player.x, muzzleY, 0, -1, '#ffffff');
          const lvl = this.player.upgrades.laser;
          const isCrit = Math.random() < ((this.player.critChance || 0.08) + 0.12);
          const isOvercharge = this.player.overchargeTimer > 0;
          const masteryCritBonus = (this.masteryTree) ? (((this.masteryTree.offense_crit || 0) * 0.12) + ((this.masteryTree.critDmg || 0) * 0.15)) : 0;
          const augCritMult = this.hasEquippedAugment('supernova_accelerator') ? 0.70 : 0.0;
          const critMult = isCrit ? (2.0 + masteryCritBonus + augCritMult) : 1.0;
          const dmgBonus = (this.player.isFever ? 3.0 : 0) + (isOvercharge ? 2.5 : 0);
          const isVortex = !!(this.player.evolutions && this.player.evolutions.vortexLaser);
          const vortexMult = isVortex ? 1.3 : 1.0;
          const mult = critMult * (this.player.damageMultiplier || 1.0) * (1 + wingmanSynergy) * cadence.dmgScale * vortexMult * powerCoreMult;

          const pushHeavy = (bullet) => {
            this.playerBullets.push({
              isCrit,
              maxRange: 980,
              traveled: 0,
              ...bullet,
              ...(isVortex ? { isVortex: true, piercing: true, color: '#d946ef' } : {})
            });
          };

          if (skinId === 'solar') {
            // GÜNEŞ: Tek Devasa 26px Nükleer Güneş Topu (180px Geniş Alan Alev Patlaması)
            pushHeavy({
              x: this.player.x, y: muzzleY, vx: 0, vy: -12,
              damage: (28 + lvl * 6.5 + dmgBonus) * mult,
              w: 26, h: 26, color: '#ffbe0b',
              piercing: false, isSplash: true, isSolarFlare: true, splashRadius: 180, splashMul: 0.85
            });
            this.particles.spawnShockwave(this.player.x, muzzleY, '#ff3d00', 52);
          } else if (skinId === 'toxic') {
            // ZEHİR: Tek Kalın Delip Geçen Asit Sondası (Tüm hattı kesintisiz deler geçer)
            pushHeavy({
              x: this.player.x, y: muzzleY, vx: 0, vy: -28,
              damage: (22 + lvl * 5.0 + dmgBonus) * mult,
              w: 20, h: 84, color: '#05ffa1',
              piercing: true, pierce: 99, isPoison: true, isAcidDrill: true, isHeavyBeam: true
            });
            this.particles.spawnShockwave(this.player.x, muzzleY, '#05ffa1', 40);
          } else if (skinId === 'vortex') {
            // VORTEX: 24px Singularity Girdap Küresi (Uçarken düşman ve meteorları vakumlar)
            pushHeavy({
              x: this.player.x, y: muzzleY, vx: 0, vy: -10,
              damage: (24 + lvl * 5.2 + dmgBonus) * mult,
              w: 24, h: 24, color: '#bf5af2',
              piercing: true, pierce: 12, isVortexOrb: true, isGravitySlug: true
            });
            this.particles.spawnShockwave(this.player.x, muzzleY, '#bf5af2', 44);
          } else if (skinId === 'phantom') {
            // HAYALET: 4'lü Suikastçi Seri Yaylımı (ÇIK-ÇIK-ÇIK-ÇIK)
            const ang = (shotIdx - 1.5) * 0.05;
            pushHeavy({
              x: this.player.x + (shotIdx - 1.5) * 5,
              y: muzzleY,
              vx: Math.sin(ang) * 6,
              vy: -Math.cos(ang) * 24,
              damage: (12 + lvl * 3.0 + dmgBonus * 0.8) * mult,
              w: 9, h: 28, color: '#00e5ff',
              piercing: true, pierce: 6, isLaneClear: true
            });
            this.particles.spawnShockwave(this.player.x, muzzleY, '#00e5ff', 26);
          } else if (skinId === 'chrono') {
            // CHRONO APEX: 4 İvmelenen Altın Zaman Mızrağı (pierce 99 + Kolon Dondurma) + Seken Altın Çakramlar
            const xOff = (shotIdx % 2 === 0 ? -8 : 8);
            pushHeavy({
              x: this.player.x + xOff, y: muzzleY, vx: 0, vy: -20 - shotIdx * 3.5,
              damage: (20 + lvl * 4.8 + dmgBonus * 1.3) * mult,
              w: 18, h: 44, color: '#ffd700',
              piercing: true, pierce: 99, isChronoSlug: true, isCrit: true
            });
            this.particles.spawnShockwave(this.player.x + xOff, muzzleY, '#ffd700', 36);
            if (shotIdx === 0) {
              for (const [ox, dir] of [[-12, -1.5], [12, 1.5]]) {
                pushHeavy({
                  x: this.player.x + ox, y: muzzleY,
                  vx: dir, vy: -18.0,
                  damage: (10 + lvl * 2.5 + dmgBonus) * mult * 0.65,
                  w: 11, h: 11, color: '#ffd700',
                  piercing: true, pierce: 2, isChakram: true, isRicochet: true, bouncesLeft: 3
                });
              }
            }
          } else {
            // CYBERPUNK: Çift Askeri Ray Tüfeği (Sol / Sağ alternatif namlu - ÇIV-ÇIV)
            const xOff = shotIdx === 0 ? -7 : 7;
            pushHeavy({
              x: this.player.x + xOff, y: muzzleY, vx: 0, vy: -34,
              damage: (18 + lvl * 4.2 + dmgBonus) * mult,
              w: 13, h: 64, color: isCrit ? '#ffbe0b' : '#00f0ff',
              piercing: true, pierce: 10, isHeavyBeam: true
            });
            this.particles.spawnShockwave(this.player.x + xOff, muzzleY, '#00f0ff', 32);
          }

          // === EFSANEVİ EVRİM: HİPER PLAZMA TIRPANI (Ön Hat Portu) ===
          if (this.player.evolutions && (this.player.evolutions.hyperPlasma || this.player.evolutions.hyperSaber)) {
            if (shotIdx === 0) {
              const scytheDmg = (5.8 + ((lvl - 1) * 0.28) * 1.8) * (this.player.damageMultiplier || 1.0) * critMult;
              sounds.playLaser();
              this.particles.spawnShockwave(this.player.x, this.player.y - 12, '#05ffa1', 44);
              const scytheAngles = [-0.36, 0, 0.36];
              for (const sAng of scytheAngles) {
                this.playerBullets.push({
                  x: this.player.x + Math.sin(sAng) * 16,
                  y: this.player.y - 20,
                  vx: Math.sin(sAng) * 9.5,
                  vy: -Math.cos(sAng) * 16.5,
                  damage: scytheDmg,
                  w: 24,
                  h: 24,
                  color: '#05ffa1',
                  piercing: true,
                  pierce: 14,
                  isHyperPlasma: true,
                  plasmaBurnTimer: 100,
                  traveled: 0,
                  maxRange: 750
                });
              }
            }
          }

          // Bir sonraki atışın aralığını belirle
          if (this.player.heavyBurstQueue > 0) {
            let nextSpacing = cadence.burstSpacing;
            if (cadence.isAccelerating) {
              // Chrono için: ivmelenen vuruş temposu
              nextSpacing = Math.max(3, Math.round(cadence.burstSpacing / Math.pow(1.5, shotIdx)));
            }
            this.player.heavyBurstInterval = nextSpacing;
          } else {
            // Burst bitti, ana reload süresini başlat (fireRate hızıyla ölçeklenir)
            this.player.heavyReloadTimer = Math.max(12, Math.round(cadence.reloadFrames / speedMult));
          }
        }
      }
    } else {
      // Alt bölgeye (Savunma) inildiğinde ağır burst durumunu sıfırla
      this.player.heavyBurstQueue = 0;
      this.player.heavyReloadTimer = 0;
      // === 2. KADEME (ALT BÖLGE / SAVUNMA): 6 GEMİYE 6 TAMAMEN FARKLI MERMİ ARKETİPİ ===
      const effectiveInterval = fireInterval;
      this.player.shootCooldown += dt;
      if (this.player.shootCooldown >= effectiveInterval) {
        this.player.shootCooldown = 0;
        sounds.playLaser();

        const isOvercharge = this.player.overchargeTimer > 0;
        const isVortex = this.player.evolutions.vortexLaser;
        const isCrit = Math.random() < (this.player.critChance || 0.08);
        const lvl = this.player.upgrades.laser;
        const skin = this.skins[this.currentSkinId] || this.skins.cyberpunk;

        let bColor = isOvercharge ? '#bf5af2' : (this.player.isFever ? '#ffbe0b' : skin.primary);
        if (isVortex) bColor = '#d946ef';

        const masteryCritBonus = (this.masteryTree && this.masteryTree.critDmg) ? this.masteryTree.critDmg * 0.15 : 0;
        const augCritMult = this.hasEquippedAugment('supernova_accelerator') ? 0.60 : 0.0;
        const critMult = isCrit ? (1.6 + masteryCritBonus + augCritMult) : 1.0;
        const vortexMult = isVortex ? 1.3 : 1.0;
        const dmgBonus = (this.player.isFever ? 1.5 : 0) + (isOvercharge ? 1.4 : 0);
        const isPiercing = isOvercharge || isVortex;

        const calcDmg = (base) => (base + dmgBonus) * critMult * vortexMult * powerCoreMult * (this.player.damageMultiplier || 1.0) * (1 + wingmanSynergy);

        const step = (lvl - 1) * 0.28;
        const skinId = this.currentSkinId;
        const fire = (bullet) => {
          this.playerBullets.push({
            isCrit,
            traveled: 0,
            maxRange: 820,
            piercing: isPiercing,
            isVortex,
            color: bColor,
            ...bullet
          });
        };

        if (skinId === 'phantom') {
          // 1. PHANTOM: 5'li Geniş Kuantum Shotgun Yayılımı (Geniş açı tarama)
          const pellet = 1.35 + step * 0.55;
          for (const ang of [-0.18, -0.09, 0, 0.09, 0.18]) {
            fire({
              x: this.player.x + Math.sin(ang) * 8,
              y: this.player.y - 16,
              vx: Math.sin(ang) * 7.5,
              vy: -Math.cos(ang) * 16.5,
              damage: calcDmg(pellet),
              w: 4.5, h: 8, color: '#00e5ff', isShotgunPellet: true, maxRange: 580
            });
          }
        } else if (skinId === 'toxic') {
          // 2. TOXIC: V Şeklinde 4'lü Biyo-Asit İğne Yelpazesi (Geniş korozif yayılım)
          const needle = 1.85 + step * 0.75;
          for (const [ox, vx] of [[-10, -1.8], [-4, -0.5], [4, 0.5], [10, 1.8]]) {
            fire({
              x: this.player.x + ox, y: this.player.y - 16,
              vx: vx, vy: -17.5,
              damage: calcDmg(needle),
              w: 3.5, h: 16, color: '#05ffa1',
              piercing: true, pierce: 2, isPoison: true, poisonMul: 0.22, poisonTime: 60
            });
          }
        } else if (skinId === 'vortex') {
          // 3. VORTEX: Dönen Sarmal (Sine-Wave DNA Helix) İkiz Plazma Dalgası
          const bolt = 2.45 + step;
          this.player.vortexSineToggle = !this.player.vortexSineToggle;
          fire({
            x: this.player.x - 8, y: this.player.y - 16,
            vx: 0, vy: -16.5,
            damage: calcDmg(bolt),
            w: 8, h: 8, color: '#c084fc',
            isSineWave: true, sinePhase: 0, sineAmp: 16, baseX: this.player.x - 8
          });
          fire({
            x: this.player.x + 8, y: this.player.y - 16,
            vx: 0, vy: -16.5,
            damage: calcDmg(bolt),
            w: 8, h: 8, color: '#c084fc',
            isSineWave: true, sinePhase: Math.PI, sineAmp: 16, baseX: this.player.x + 8
          });
        } else if (skinId === 'chrono') {
          // 4. CHRONO APEX: Dönen 3 Altın Testere Çakramı (3'lü Seken & Delen Altın Testereler) -> 9.5 / 10
          const disc = 3.2 + step * 1.5;
          for (const [ox, dir] of [[-12, -1.2], [0, 0], [12, 1.2]]) {
            fire({
              x: this.player.x + ox, y: this.player.y - 18,
              vx: dir * 0.9, vy: -17.0,
              damage: calcDmg(disc),
              w: 11, h: 11, color: '#ffd700',
              piercing: true, pierce: 2, isChakram: true, isRicochet: true, bouncesLeft: 3, maxRange: 880
            });
          }
        } else if (skinId === 'solar') {
          // 5. SOLAR: 3'lü Lav Bombardıman Şarapneli (Merkez ağır ateş topu + 2 kanat lavı)
          fire({
            x: this.player.x, y: this.player.y - 18,
            vx: 0, vy: -15.5,
            damage: calcDmg(3.8 + step * 1.8),
            w: 10, h: 10, color: '#ffbe0b',
            piercing: false, isSplash: true, splashMul: 0.35, isSolarFlare: true
          });
          for (const [ox, vx] of [[-10, -1.5], [10, 1.5]]) {
            fire({
              x: this.player.x + ox, y: this.player.y - 16,
              vx: vx, vy: -14.5,
              damage: calcDmg(2.1 + step),
              w: 6, h: 6, color: '#ff5500',
              piercing: false, isSplash: true, splashMul: 0.2
            });
          }
        } else {
          // 6. CYBERPUNK & MAIN CANNON: Namlu Evrimi & Görsel Çoklu Atış (Multi-Barrel Progression)
          const baseBolt = 2.65 + (lvl - 1) * 0.45;
          if (lvl <= 1) {
            // Seviye 1: Çift dar seri hat
            this.player.gatlingToggle = !this.player.gatlingToggle;
            const gx = this.player.gatlingToggle ? -4 : 4;
            fire({
              x: this.player.x + gx, y: this.player.y - 18,
              vx: 0, vy: -19,
              damage: calcDmg(baseBolt * 1.05),
              w: 8, h: 22, color: '#00f0ff', isGatling: true
            });
            fire({
              x: this.player.x - gx * 0.5, y: this.player.y - 15,
              vx: 0, vy: -18.5,
              damage: calcDmg(baseBolt * 0.95),
              w: 6, h: 18, color: '#ffffff', isGatling: true
            });
          } else if (lvl === 2) {
            // Seviye 2: Net İkiz Namlu (Twin Barrel) - İki yan yana paralel lazer
            for (const ox of [-7, 7]) {
              fire({
                x: this.player.x + ox, y: this.player.y - 18,
                vx: 0, vy: -20,
                damage: calcDmg(baseBolt * 0.95),
                w: 5, h: 16, color: '#00f0ff', isGatling: true
              });
            }
          } else if (lvl === 3) {
            // Seviye 3: Ağır İkiz Plazma (Heavy Twin) - Büyütülmüş mermiler ve sarsıcı vuruş
            for (const ox of [-8, 8]) {
              fire({
                x: this.player.x + ox, y: this.player.y - 19,
                vx: 0, vy: -21,
                damage: calcDmg(baseBolt * 1.1),
                w: 6.5, h: 20, color: '#00f0ff', isGatling: true
              });
            }
          } else if (lvl === 4) {
            // Seviye 4: Üçlü Yelpaze (Triple Spread Fan) - Merkez düz + iki yan açılı
            fire({
              x: this.player.x, y: this.player.y - 20,
              vx: 0, vy: -21,
              damage: calcDmg(baseBolt * 1.15),
              w: 6, h: 20, color: '#00f0ff', isGatling: true
            });
            for (const [ox, vx] of [[-10, -1.8], [10, 1.8]]) {
              fire({
                x: this.player.x + ox, y: this.player.y - 18,
                vx: vx, vy: -20,
                damage: calcDmg(baseBolt * 0.95),
                w: 5, h: 16, color: '#38bdf8', isGatling: true
              });
            }
          } else {
            // Seviye 5: Dörtlü Ağır Baraj (Quad Barrage / Delici Dalga) - 4 namlu ateş fırtınası
            for (const [ox, vx] of [[-13, -1.2], [-5, -0.4], [5, 0.4], [13, 1.2]]) {
              fire({
                x: this.player.x + ox, y: this.player.y - 19,
                vx: vx, vy: -22,
                damage: calcDmg(baseBolt * 0.95),
                w: 5.5, h: 18, color: '#00f0ff', isGatling: true, piercing: true, pierce: 2
              });
            }
          }
        }

        if (skinId === 'solar') {
          this.player.solarShotCount = (this.player.solarShotCount || 0) + 1;
          if (this.player.solarShotCount >= SHIP_BALANCE.solar.solarFlareEveryNShots) {
            this.player.solarShotCount = 0;
            sounds.playNuke();
            this.particles.spawnShockwave(this.player.x, this.player.y - 20, '#ff3d00', 36);
            fire({
              x: this.player.x, y: this.player.y - 22, vx: 0, vy: -11,
              damage: calcDmg(SHIP_BALANCE.solar.solarFlareBaseDmg),
              w: 12, h: 12, color: '#ff3d00',
              piercing: true, isCrit: true, isSolarFlare: true, maxRange: 900
            });
          }
        }

        // === EFSANEVİ EVRİM: HİPER PLAZMA TIRPANI (evo_hyper_plasma / evo_hyper_saber) ===
        if (this.player.evolutions && (this.player.evolutions.hyperPlasma || this.player.evolutions.hyperSaber)) {
          this.player.hyperPlasmaCadence = ((this.player.hyperPlasmaCadence || 0) + 1) % 2;
          if (this.player.hyperPlasmaCadence === 0) {
            const scytheDmg = (5.8 + step * 1.8) * (this.player.damageMultiplier || 1.0) * critMult;
            sounds.playLaser();
            this.particles.spawnShockwave(this.player.x, this.player.y - 12, '#05ffa1', 44);
            // 3'lü Geniş Süpürücü Zümrüt Tırpan Dalgası (Yüksek Delme & Plazma Yakma DoT)
            const scytheAngles = [-0.36, 0, 0.36];
            for (const sAng of scytheAngles) {
              this.playerBullets.push({
                x: this.player.x + Math.sin(sAng) * 16,
                y: this.player.y - 20,
                vx: Math.sin(sAng) * 9.5,
                vy: -Math.cos(sAng) * 16.5,
                damage: scytheDmg,
                w: 24,
                h: 24,
                color: '#05ffa1',
                piercing: true,
                pierce: 14,
                isHyperPlasma: true,
                plasmaBurnTimer: 100,
                traveled: 0,
                maxRange: 750
              });
            }
          }
        }
      }
    }

    // 2. Güdümlü Mikro-Füzeler
    if (this.player.upgrades.missiles > 0) {
      const missileRateMult = this.player.isStationary ? 1.25 : 1.0;
      this.player.missileCooldown += dt * missileRateMult;
      const missileInterval = Math.max(48, 92 - this.player.upgrades.missiles * 12);
      if (this.player.missileCooldown >= missileInterval && this.enemies.length > 0) {
        this.player.missileCooldown = 0;
        const isCluster = this.player.evolutions.clusterMissiles;
        const totalMissiles = this.player.upgrades.missiles;
        const baseDmg = (16 + this.player.upgrades.missiles * 6.5) * (isCluster ? 1.6 : 1.0) * (this.player.damageMultiplier || 1.0);

        for (let i = 0; i < totalMissiles; i++) {
          const isDirect = (i % 2 === 0);
          const side = (i % 2 === 0 ? -1 : 1);
          const offsetX = side * (12 + Math.floor(i / 2) * 8);

          if (isDirect) {
            // 1. saniyede DİREKT fırlatılan füze
            sounds.playMissile();
            this.homingMissiles.push({
              x: this.player.x + offsetX,
              y: this.player.y - 10,
              vx: (Math.random() - 0.5) * 2.5,
              vy: -5.5,
              speed: 8.5,
              damage: baseDmg,
              isCluster: isCluster,
              life: 200,
              state: 'active',
              delay: 0,
              targetX: 0,
              targetY: 0
            });
          } else {
            // Birkaç saniye gemiyi ve hedefi takip edip SONRADAN ATEŞLENEN kilitlenmiş füze (Stalker)
            this.homingMissiles.push({
              x: this.player.x + offsetX,
              y: this.player.y + 4,
              vx: 0,
              vy: 0,
              speed: 9.6,
              damage: baseDmg * 1.2,
              isCluster: isCluster,
              life: 220,
              state: 'stalking',
              delay: 80 + Math.random() * 30, // ~1.3 - 1.8 saniye takip edip bekler
              offsetX: offsetX,
              offsetY: 4 + Math.random() * 4,
              targetX: 0,
              targetY: 0
            });
          }
        }
      }
    }

    // 3. EMP Şok Dalgası (Acil durum savunması - sıklaştırılmış aralık ve caydırıcı hasar)
    if (this.player.upgrades.emp > 0) {
      this.player.empCooldown += dt;
      const empInterval = Math.max(160, 270 - (this.player.upgrades.emp - 1) * 40);
      if (this.player.empCooldown >= empInterval) {
        this.player.empCooldown = 0;
        this.triggerEMP();
      }
    }

    // Dönen Koruyucu Uydular Açısı & Aktif Savunma Plazması
    if (this.player.upgrades.drones > 0) {
      this.player.droneAngle += 0.06 * dt;
      this.player.droneShootTimer = (this.player.droneShootTimer || 0) + dt;
      const droneInterval = Math.max(30, 56 - this.player.upgrades.drones * 8);
      if (this.player.droneShootTimer >= droneInterval && this.enemies.length > 0) {
        this.player.droneShootTimer = 0;
        const droneCount = this.player.upgrades.drones;
        const isBastion = this.player.evolutions && this.player.evolutions.nanoBastion;
        const orbitRadius = isBastion ? 85 : 68;
        const dColor = isBastion ? '#00f0ff' : '#05ffa1';

        for (let d = 0; d < droneCount; d++) {
          const angle = this.player.droneAngle + (d * (Math.PI * 2 / droneCount));
          const droneX = this.player.x + Math.cos(angle) * orbitRadius;
          const droneY = this.player.y + Math.sin(angle) * orbitRadius;

          let target = null;
          let minDist = 480;
          for (let e of this.enemies) {
            if (e.hp <= 0 || e.toRemove) continue;
            const dist = Math.hypot(e.x - droneX, e.y - droneY);
            if (dist < minDist) {
              minDist = dist;
              target = e;
            }
          }

          let vx = 0;
          let vy = -12;
          if (target) {
            const dx = target.x - droneX;
            const dy = target.y - droneY;
            const len = Math.hypot(dx, dy) || 1;
            vx = (dx / len) * 12;
            vy = (dy / len) * 12;
          }

          this.playerBullets.push({
            x: droneX,
            y: droneY,
            vx: vx,
            vy: vy,
            damage: (14 + this.player.upgrades.drones * 5.0) * (isBastion ? 1.6 : 1.0) * (this.player.damageMultiplier || 1.0),
            w: 6,
            h: 12,
            color: dColor,
            isDroneShot: true,
            maxRange: 820,
            traveled: 0
          });
        }
      }
    }

    // === EFSANEVİ EVRİM: SÜPERNOVA ÇEKİRDEĞİ (evo_supernova) ===
    if (this.player.evolutions && this.player.evolutions.supernova && this.enemies.length > 0) {
      this.supernovaTimer = (this.supernovaTimer || 0) + dt;
      if (this.supernovaTimer >= 180) { // ~3 saniyede bir nükleer atış
        this.supernovaTimer = 0;
        let targetEnemy = this.enemies.find(e => e.isBoss) || this.enemies[0];
        let maxNeighbors = -1;
        for (let e of this.enemies) {
          let count = 0;
          for (let other of this.enemies) {
            if (Math.hypot(e.x - other.x, e.y - other.y) < 120) count++;
          }
          if (count > maxNeighbors) {
            maxNeighbors = count;
            targetEnemy = e;
          }
        }
        if (targetEnemy) {
          this.supernovaOrbs.push({
            x: this.player.x,
            y: this.player.y - 15,
            targetX: targetEnemy.x,
            targetY: targetEnemy.y,
            speed: 8.0,
            life: 180,
            targetEnemy: targetEnemy
          });
          sounds.playBomb();
          vibrate.light();
          this.particles.spawnShockwave(this.player.x, this.player.y, '#ff3d00', 65);
        }
      }
    }

    // Süpernova Kürelerini Güncelle
    for (let o = this.supernovaOrbs.length - 1; o >= 0; o--) {
      const orb = this.supernovaOrbs[o];
      const dx = orb.targetX - orb.x;
      const dy = orb.targetY - orb.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 20 || orb.life <= 0) {
        let targetEnemy = orb.targetEnemy;
        if (!targetEnemy || targetEnemy.hp <= 0 || targetEnemy.toRemove) {
          targetEnemy = this.enemies.find(e => Math.hypot(e.x - orb.x, e.y - orb.y) <= 95);
        }
        if (targetEnemy && targetEnemy.hp > 0 && !targetEnemy.toRemove) {
          this.applyCappedEnemyDamage(targetEnemy, 65 * (this.player.damageMultiplier || 1.0), { isSupernova: true, isNuke: true, color: '#ffd700', x: orb.x, y: orb.y });
          if (targetEnemy.hp <= 0) {
            this.handleEnemyDeath(targetEnemy);
          }
        }
        for (let e of this.enemies) {
          if (e === targetEnemy || e.hp <= 0 || e.toRemove) continue;
          if (Math.hypot(e.x - orb.x, e.y - orb.y) <= 95) {
            this.applyCappedEnemyDamage(e, 65 * (this.player.damageMultiplier || 1.0) * 0.75, { isSupernova: true, isNuke: true, color: '#ff3d00', x: orb.x, y: orb.y });
            if (e.hp <= 0) {
              this.handleEnemyDeath(e);
            }
          }
        }
        this.particles.spawnShockwave(orb.x, orb.y, '#ff3d00', 95);
        this.screenShake = Math.max(this.screenShake || 0, 7.0);

        this.supernovaWells.push({
          x: orb.x,
          y: orb.y,
          radius: 85,
          life: 210, // 3.5 sn kalır
          pulse: 0
        });
        sounds.playBomb();
        vibrate.success();
        this.particles.spawnShockwave(orb.x, orb.y, '#ffd700', 170);
        this.particles.spawnExplosion(orb.x, orb.y, '#ff3d00', 26, 4.5);
        this.supernovaOrbs.splice(o, 1);
        continue;
      }
      orb.x += (dx / dist) * orb.speed * dt;
      orb.y += (dy / dist) * orb.speed * dt;
      orb.life -= dt;
      if (Math.random() < 0.4 * dt) {
        this.particles.spawnExplosion(orb.x, orb.y, '#ffd700', 2, 1);
      }
    }

    // Süpernova Plazma Havuzlarını Güncelle (Mermileri Buharlaştırır & Ezici Hasar Verir - Optimize)
    for (let w = this.supernovaWells.length - 1; w >= 0; w--) {
      const well = this.supernovaWells[w];
      well.life -= dt;
      well.pulse += 0.08 * dt;
      const wellRadSq = well.radius * well.radius;

      for (let enemy of this.enemies) {
        if (enemy.hp <= 0 || enemy.toRemove) continue;
        const dx = enemy.x - well.x;
        const dy = enemy.y - well.y;
        const rSum = well.radius + enemy.radius;
        if (dx * dx + dy * dy < rSum * rSum) {
          this.applyCappedEnemyDamage(enemy, 2.2 * dt * (this.player.damageMultiplier || 1.0), false);
          if (this.frames % 8 === 0) {
            this.particles.spawnExplosion(enemy.x, enemy.y, '#ff3d00', 1, 1.0);
          }
          if (enemy.hp <= 0) {
            this.handleEnemyDeath(enemy);
          }
        }
      }

      for (let p = this.enemyProjectiles.length - 1; p >= 0; p--) {
        const proj = this.enemyProjectiles[p];
        const dx = proj.x - well.x;
        const dy = proj.y - well.y;
        if (dx * dx + dy * dy < wellRadSq) {
          if (this.frames % 6 === 0) {
            this.particles.spawnShockwave(proj.x, proj.y, '#ffd700', 18);
          }
          this.enemyProjectiles.splice(p, 1);
        }
      }

      if (well.life <= 0) {
        this.supernovaWells.splice(w, 1);
      }
    }

    // === EFSANEVİ EVRİM: KIYAMET TESLA MATRİSİ (evo_matrix) ===
    if (this.player.evolutions && this.player.evolutions.doomsdayMatrix && this.enemies.length > 0) {
      if (!this.tetheredEnemies) this.tetheredEnemies = [];
      this.tetheredEnemies.length = 0;
      const hasRealEnemies = this.enemies.some(e => e.hp > 0 && !e.toRemove && !e.isDebris && !e.isSplitPiece && e.y >= 15 && e.y <= this.height && ((e.x - this.player.x) ** 2 + (e.y - this.player.y) ** 2 < 300 * 300));
      for (let enemy of this.enemies) {
        if (enemy.hp <= 0 || enemy.toRemove || enemy.y < 15 || enemy.y > this.height) continue;
        if (hasRealEnemies && (enemy.isDebris || enemy.isSplitPiece)) continue;
        const dx = enemy.x - this.player.x;
        const dy = enemy.y - this.player.y;
        if (dx * dx + dy * dy < 300 * 300) {
          this.tetheredEnemies.push(enemy);
          this.applyCappedEnemyDamage(enemy, 1.8 * dt * (this.player.damageMultiplier || 1.0), false);
          if (enemy.hp <= 0) {
            this.handleEnemyDeath(enemy);
          }
          if (this.tetheredEnemies.length >= 6) break;
        }
      }

      this.matrixChargeTimer = (this.matrixChargeTimer || 0) + dt;
      if (this.matrixChargeTimer >= 200) { // ~3.3 saniyede bir aşırı voltaj
        this.matrixChargeTimer = 0;
        if (this.tetheredEnemies.length > 0) {
          this.screenShake = 12;
          sounds.playTesla();
          vibrate.success();
          for (let enemy of this.tetheredEnemies) {
            if (enemy.hp <= 0 || enemy.toRemove || enemy.y < 15 || enemy.y > this.height) continue;
            this.applyCappedEnemyDamage(enemy, 120 * (this.player.damageMultiplier || 1.0), { isNuke: true, isMatrixBurst: true, color: '#bf5af2', x: enemy.x, y: enemy.y });
            this.particles.spawnShockwave(enemy.x, enemy.y, '#bf5af2', 90);
            this.particles.spawnExplosion(enemy.x, enemy.y, '#00f0ff', 12, 3);
            if (enemy.hp <= 0) {
              this.handleEnemyDeath(enemy);
            }
            for (let p = this.enemyProjectiles.length - 1; p >= 0; p--) {
              if (Math.hypot(this.enemyProjectiles[p].x - enemy.x, this.enemyProjectiles[p].y - enemy.y) < 110) {
                this.enemyProjectiles.splice(p, 1);
              }
            }
          }
        }
      }
    } else {
      if (this.tetheredEnemies) this.tetheredEnemies.length = 0;
    }

    // === EFSANEVİ EVRİM: VAKUM AVCI DRONLARI (evo_void_drones) ===
    if (this.player.evolutions && this.player.evolutions.voidDrones && this.player.upgrades.drones > 0) {
      const droneCount = Math.min(6, 2 + this.player.upgrades.drones);
      const orbitRadius = this.player.evolutions.nanoBastion ? 85 : 68;
      for (let d = 0; d < droneCount; d++) {
        const angle = this.player.droneAngle + (d * (Math.PI * 2 / droneCount));
        const droneX = this.player.x + Math.cos(angle) * orbitRadius;
        const droneY = this.player.y + Math.sin(angle) * orbitRadius;

        for (let gem of this.gems) {
          if (gem.toRemove) continue;
          const gd = Math.hypot(gem.x - droneX, gem.y - droneY);
          if (gd < 160) {
            gem.x += (droneX - gem.x) * 0.24 * dt;
            gem.y += (droneY - gem.y) * 0.24 * dt;
            if (gd < 15) {
              gem.toRemove = true;
              this.collectGem(gem, droneX, droneY);
              this.droneOverdriveTimer = 100;
              this.particles.spawnExplosion(droneX, droneY, '#ffd700', 2, 1);
              if (this.player.xp >= this.player.nextXp) {
                this.checkLevelUp();
                break;
              }
            }
          }
        }

        if (this.droneOverdriveTimer > 0 && Math.random() < 0.35 * dt) {
          let closest = null;
          let minDist = 320;
          for (let e of this.enemies) {
            const ed = Math.hypot(e.x - droneX, e.y - droneY);
            if (ed < minDist) {
              minDist = ed;
              closest = e;
            }
          }
          if (closest) {
            const bAng = Math.atan2(closest.y - droneY, closest.x - droneX);
            this.playerBullets.push({
              x: droneX,
              y: droneY,
              vx: Math.cos(bAng) * 11,
              vy: Math.sin(bAng) * 11,
              damage: 14 * (this.player.damageMultiplier || 1.0),
              w: 5,
              h: 12,
              color: '#ffd700',
              pierce: 1,
              piercing: true,
              traveled: 0,
              maxRange: 9999
            });
            sounds.playLaser();
          }
        }
      }
      if (this.droneOverdriveTimer > 0) this.droneOverdriveTimer -= dt;
    }

    // === MİKRO KLON SAVAŞ UÇAĞI (PET / WINGMAN SİSTEMİ) ===
    if ((this.player.upgrades.wingman || 0) > 0) {
      this.updateWingmen(dt);
    }

    // === KALICI HANGAR YOLDAŞ DRONE GÜNCELLEMESİ (COMPANION DRONE) ===
    if (this.companionDrone) {
      const cd = this.companionDrone;
      cd.angle += 0.04 * dt;
      const cloneFlank = (this.player.upgrades.wingman || 0) > 0 ? -1 : 1;
      const targetDroneX = cd.cfg.type === 'clone'
        ? this.player.x + cloneFlank * 62
        : this.player.x + Math.cos(cd.angle) * 36;
      const targetDroneY = cd.cfg.type === 'clone'
        ? this.player.y + 18
        : this.player.y + Math.sin(cd.angle) * 22;
      cd.x += (targetDroneX - cd.x) * 0.15 * dt;
      cd.y += (targetDroneY - cd.y) * 0.15 * dt;

      cd.shootTimer = (cd.shootTimer || 0) + dt;
      const lvlMultiplier = 1 + (cd.level - 1) * 0.25;

      if (cd.cfg.type === 'laser' && cd.shootTimer >= 35) { // ~0.6 sn'de bir lazer
        cd.shootTimer = 0;
        let target = null;
        let minDist = 300;
        for (let e of this.enemies) {
          if (e.hp <= 0 || e.toRemove) continue;
          const d = Math.hypot(e.x - cd.x, e.y - cd.y);
          if (d < minDist) { minDist = d; target = e; }
        }
        if (target) {
          const ang = Math.atan2(target.y - cd.y, target.x - cd.x);
          this.playerBullets.push({
            x: cd.x,
            y: cd.y,
            vx: Math.cos(ang) * 12,
            vy: Math.sin(ang) * 12,
            damage: cd.cfg.baseDmg * lvlMultiplier * (this.player.damageMultiplier || 1.0),
            w: 4,
            h: 10,
            color: cd.cfg.color,
            pierce: 1,
            piercing: true,
            traveled: 0,
            maxRange: 9999
          });
          sounds.playLaser();
        }
      } else if (cd.cfg.type === 'missile' && cd.shootTimer >= 150) { // ~2.5 sn'de bir roket
        cd.shootTimer = 0;
        if (this.enemies.length > 0) {
          this.homingMissiles.push({
            x: cd.x,
            y: cd.y,
            vx: (Math.random() - 0.5) * 4,
            vy: -7,
            damage: cd.cfg.baseDmg * lvlMultiplier * (this.player.damageMultiplier || 1.0),
            target: this.enemies[Math.floor(Math.random() * this.enemies.length)],
            life: 180,
            color: cd.cfg.color
          });
          sounds.playMissile();
        }
      } else if (cd.cfg.type === 'repair' && cd.shootTimer >= 360) { // ~6 sn'de bir kalkan tamiri
        cd.shootTimer = 0;
        if (this.player.shield < this.player.maxShield) {
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + Math.round(6 * lvlMultiplier));
          this.particles.spawnShockwave(cd.x, cd.y, cd.cfg.color, 45);
          sounds.playPowerup();
        }
      } else if (cd.cfg.type === 'tesla' && cd.shootTimer >= 170) { // ~2.8 sn'de bir zincirleme tesla arkı
        cd.shootTimer = 0;
        let count = 0;
        for (let e of this.enemies) {
          if (e.hp <= 0 || e.toRemove) continue;
          const d = Math.hypot(e.x - cd.x, e.y - cd.y);
          if (d < 280) {
            this.applyCappedEnemyDamage(e, cd.cfg.baseDmg * lvlMultiplier * (this.player.damageMultiplier || 1.0));
            this.particles.spawnLightning(cd.x, cd.y, e.x, e.y, cd.cfg.color || '#bf5af2');
            this.particles.spawnExplosion(e.x, e.y, cd.cfg.color || '#bf5af2', 4, 1.4);
            if (e.hp <= 0) {
              this.handleEnemyDeath(e);
            }
            count++;
            if (count >= 3) break;
          }
        }
        if (count > 0) {
          sounds.playTesla();
          vibrate.light();
        }
      } else if (cd.cfg.type === 'clone' && cd.shootTimer >= 54) { // ~0.9 sn'de bir destek atışı; ana namluyu boğmasın
        cd.shootTimer = 0;
        const cloneDmg = (cd.cfg.baseDmg * 0.5) * lvlMultiplier * (this.player.damageMultiplier || 1.0);
        for (let ox of [-4, 4]) {
          this.playerBullets.push({
            x: cd.x + ox,
            y: cd.y - 22,
            vx: 0,
            vy: -15,
            damage: cloneDmg,
            w: 3.5,
            h: 9,
            color: '#00f0ff',
            pierce: 1,
            piercing: true,
            traveled: 0,
            maxRange: 9999
          });
        }
        sounds.playLaser();
      }
    }

    // Mermileri Güncelle (Menzil Aşımı Kontrolü & Eşsiz Fizik Sistemleri)
    for (let i = this.playerBullets.length - 1; i >= 0; i--) {
      const b = this.playerBullets[i];
      const step = Math.hypot(b.vx * dt, b.vy * dt);

      // VORTEX SARMAL SİNÜS DALGASI FİZİĞİ (DNA Helix Trajectory)
      if (b.isSineWave) {
        b.baseX = (b.baseX !== undefined ? b.baseX : b.x) + b.vx * dt;
        b.x = b.baseX + Math.sin((b.traveled || 0) * 0.055 + (b.sinePhase || 0)) * (b.sineAmp || 16);
      } else {
        b.x += b.vx * dt;
      }

      b.y += b.vy * dt;
      b.traveled = (b.traveled || 0) + step;

      // VORTEX TEKİLLİK KÜRESİ VAKUM FİZİĞİ (Singularity Suction)
      if (b.isVortexOrb && this.enemies) {
        for (let enemy of this.enemies) {
          if (enemy.hp > 0 && !enemy.isBoss) {
            const edx = b.x - enemy.x;
            const edy = b.y - enemy.y;
            const edist = Math.hypot(edx, edy);
            if (edist < 100 && edist > 8) {
              enemy.x += (edx / edist) * 2.2 * dt;
              enemy.y += (edy / edist) * 2.2 * dt;
            }
          }
        }
      }

      // Kullanıcı İsteği: Hücum hattında yarım boy (~42px), orta hatta 2 kat boy (~115px) menzil sınırı!
      if (b.maxRange && b.traveled >= b.maxRange) {
        if (Math.random() < 0.45) {
          this.particles.spawnExplosion(b.x, b.y, b.color || '#ff0055', 2, 0.7);
        }
        this.playerBullets.splice(i, 1);
        continue;
      }

      if (this.player.activeRelics && this.player.activeRelics.quantum_mirror && !b.mirrorBounced && (b.x <= 16 || b.x >= this.width - 16)) {
        b.mirrorBounced = true;
        b.vx = (b.x <= 16) ? Math.max(2.0, Math.abs(b.vx || 0) * 1.1) : -Math.max(2.0, Math.abs(b.vx || 0) * 1.1);
        b.damage = (b.damage || 20) * 1.25;
        this.particles.spawnHitSparks(b.x, b.y, b.vx > 0 ? 1 : -1, 0, '#bf5af2');
        sounds.playCrit();
      } else if (b.isRicochet && b.bouncesLeft > 0 && (b.x <= 14 || b.x >= this.width - 14)) {
        if (b.x <= 14) {
          b.x = 15;
          b.vx = Math.max(1.5, Math.abs(b.vx || 0));
        } else if (b.x >= this.width - 14) {
          b.x = this.width - 15;
          b.vx = -Math.max(1.5, Math.abs(b.vx || 0));
        }
        b.bouncesLeft--;
        this.particles.spawnExplosion(b.x, b.y, '#ffd700', 3, 1.2);
        sounds.playCrit();
      } else if (b.y < -30 || b.x < -20 || b.x > this.width + 20) {
        this.playerBullets.splice(i, 1);
      }
    }

    // Güdümlü Füzeleri Güncelle (Performans Optimize)
    for (let i = this.homingMissiles.length - 1; i >= 0; i--) {
      const m = this.homingMissiles[i];

      // Akıllı Güdümlü Füze Hedefleme (Hızlı Mesafe Kontrolü)
      let closest = null;
      let minScore = Infinity;
      for (let enemy of this.enemies) {
        if (enemy.y < -40 || enemy.hp <= 0) continue;
        const dx = enemy.x - m.x;
        const dy = enemy.y - m.y;
        let score = Math.sqrt(dx * dx + dy * dy);
        const pdx = enemy.x - this.player.x;
        const pdy = enemy.y - this.player.y;
        const playerDist = Math.sqrt(pdx * pdx + pdy * pdy);

        if (enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'))) {
          score -= 350;
        } else if (enemy.type === 'elite_scout') {
          score -= 200;
        }
        if (playerDist < 170) {
          score -= 150;
        }

        if (score < minScore) {
          minScore = score;
          closest = enemy;
        }
      }

      if (closest) {
        m.targetX = closest.x;
        m.targetY = closest.y;
      }

      if (m.state === 'stalking') {
        // Gemiye eşlik ederek hedefi izler ve kilitlenir
        const desiredX = this.player.x + (m.offsetX || 0);
        const desiredY = this.player.y + (m.offsetY || 0);
        m.x += (desiredX - m.x) * 0.25 * dt;
        m.y += (desiredY - m.y) * 0.25 * dt;

        m.delay -= dt;
        if (m.delay <= 0) {
          m.state = 'active';
          sounds.playMissile();
          vibrate.light();
          this.particles.spawnExplosion(m.x, m.y, '#ff0077', 3, 1.5);
          if (closest) {
            const angle = Math.atan2(closest.y - m.y, closest.x - m.x);
            m.vx = Math.cos(angle) * (m.speed * 0.6);
            m.vy = Math.sin(angle) * (m.speed * 0.6);
          } else {
            m.vx = (Math.random() - 0.5) * 2;
            m.vy = -6;
          }
        }
      } else {
        // Aktif uçuşta hedef takibi ve güdüm
        m.life -= dt;
        if (closest) {
          const targetAngle = Math.atan2(closest.y - m.y, closest.x - m.x);
          const currentAngle = Math.atan2(m.vy, m.vx);
          let diff = targetAngle - currentAngle;
          while (diff < -Math.PI) diff += Math.PI * 2;
          while (diff > Math.PI) diff -= Math.PI * 2;
          const newAngle = currentAngle + diff * Math.min(1, 0.20 * dt);
          m.vx = Math.cos(newAngle) * m.speed;
          m.vy = Math.sin(newAngle) * m.speed;
        }

        m.x += m.vx * dt;
        m.y += m.vy * dt;

        // Duman ve itki alevi izi (Ayrıksı Neon Magenta - 6 frame aralıkla optimize edilmiş)
        if (this.frames % 6 === 0) {
          this.particles.spawnThruster(m.x, m.y + 4, '#ff0077');
        }

        if (m.life <= 0 || m.y < -30) {
          this.homingMissiles.splice(i, 1);
        }
      }
    }

    // 4. Efsanevi Evrim: Tesla İyon Fırtınası (evo_ion_storm)
    if (this.player.evolutions && this.player.evolutions.ionStorm && this.enemies.length > 0) {
      this.player.ionStormTimer = (this.player.ionStormTimer || 0) + dt;
      if (this.player.ionStormTimer >= 210) { // ~3.5 saniye
        this.player.ionStormTimer = 0;
        sounds.playTesla();
        this.screenShake = 6;
        this.barrierFlash = 8;

        const validEnemies = this.enemies.filter(e => e.hp > 0 && !e.toRemove && e.y > -20 && e.y < this.height);
        const targets = validEnemies.sort(() => 0.5 - Math.random()).slice(0, Math.min(8, Math.floor(5 + Math.random() * 4)));
        for (let target of targets) {
          const stormDmg = 14 * (this.player.damageMultiplier || 1.0);
          this.applyCappedEnemyDamage(target, stormDmg);
          this.particles.spawnShockwave(target.x, target.y, '#38bdf8', 60);
          this.particles.spawnExplosion(target.x, target.y, '#00f0ff', 6, 2.0);
          this.particles.spawnLightning(target.x + (Math.random() - 0.5) * 40, -10, target.x, target.y, '#38bdf8', 6);

          if (target.hp <= 0) {
            this.handleEnemyDeath(target);
          }
        }
      }
    }
  }

  triggerEMP() {
    sounds.playEMP();
    vibrate.medium();
    this.screenShake = 6;

    const empRadius = 180 + this.player.upgrades.emp * 30;
    this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', empRadius);
    this.particles.spawnShockwave(this.player.x, this.player.y, '#38bdf8', empRadius * 0.65);

    // EMP etki alanı (empRadius) içindeki düşman mermilerini anında buharlaştır ve kıvılcım saç
    if (this.enemyProjectiles && this.enemyProjectiles.length > 0) {
      this.enemyProjectiles = this.enemyProjectiles.filter(proj => {
        const d = Math.hypot(proj.x - this.player.x, proj.y - this.player.y);
        if (d < empRadius) {
          this.particles.spawnExplosion(proj.x, proj.y, '#00f0ff', 2, 1.2);
          return false;
        }
        return true;
      });
    }

    // Çevredeki düşmanlara yüksek etki alanı hasarı ve derin sersemletme / yavaşlatma
    const empDmg = (28 + this.player.upgrades.emp * 16) * (this.player.damageMultiplier || 1.0);
    for (let enemy of this.enemies) {
      if (enemy.hp <= 0 || enemy.toRemove) continue;
      const dist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
      if (dist < empRadius) {
        const applied = this.applyCappedEnemyDamage(enemy, empDmg, { isEmp: true, isNuke: true, color: '#00f0ff', x: this.player.x, y: this.player.y });
        this.recordWeaponDamage('emp', applied);
        if (enemy.hp <= 0) {
          this.handleEnemyDeath(enemy);
        } else {
          // Hayatta kalan düşmanlara sersemletme ve yavaşlatma etkisi
          enemy.slowTimer = 120 + this.player.upgrades.emp * 40;
          enemy.freezeTimer = 25 + this.player.upgrades.emp * 5;
          enemy.hitFlash = 12;
        }
      }
    }
  }

    spawnTetherPair(waveMultiplier, speedMult) {
    const span = Math.min(190, Math.max(95, this.width * 0.44));
    const cx = 55 + Math.random() * (this.width - 110);
    const leftX = Math.max(28, cx - span / 2);
    const rightX = Math.min(this.width - 28, cx + span / 2);
    const droneA = new Enemy(leftX, -35, 'tether_drone', waveMultiplier, speedMult * 0.88);
    const droneB = new Enemy(rightX, -35, 'tether_drone', waveMultiplier, speedMult * 0.88);
    droneA.tetherPartner = droneB;
    droneB.tetherPartner = droneA;
    this.enemies.push(droneA);
    this.enemies.push(droneB);
  }

  checkTetherCollisions(dt = 1.0) {
    if (this.player.isInvulnerable || this.player.invulnerableTimer > 0 || this.player.phaseTimer > 0 || this.deathPop > 0 || this.state !== 'PLAYING') return;
    if (!this._checkedTetherPairs) this._checkedTetherPairs = new Set();
    this._checkedTetherPairs.clear();
    const checkedPairs = this._checkedTetherPairs;
    for (let enemy of this.enemies) {
      if (enemy.isTetherDrone && enemy.tetherPartner && !enemy.toRemove && !enemy.tetherPartner.toRemove && enemy.hp > 0 && enemy.tetherPartner.hp > 0) {
        const p = enemy.tetherPartner;
        if (enemy.y < 10 || p.y < 10 || enemy.y > this.height || p.y > this.height) continue;
        const pairKey = Math.min(enemy.x, p.x) + '_' + Math.min(enemy.y, p.y);
        if (checkedPairs.has(pairKey)) continue;
        checkedPairs.add(pairKey);

        const x1 = enemy.x;
        const y1 = enemy.y;
        const x2 = p.x;
        const y2 = p.y;
        const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
        if (l2 === 0) continue;
        let t = ((this.player.x - x1) * (x2 - x1) + (this.player.y - y1) * (y2 - y1)) / l2;
        t = Math.max(0, Math.min(1, t));
        const closeX = x1 + t * (x2 - x1);
        const closeY = y1 + t * (y2 - y1);
        const dist = Math.hypot(this.player.x - closeX, this.player.y - closeY);
        if (dist < this.player.radius + 6) {
          if ((this.player.tetherHitCooldown || 0) <= 0) {
            this.player.tetherHitCooldown = 16;
            this.takeDamage(14, closeX, closeY, 'tether');
            this.player.vy = (this.player.vy || 0) + 4.5;
            this.player.knockY = (this.player.knockY || 0) + 12;
            this.player.targetY = Math.min(this.height - 36, this.player.targetY + 20);
            sounds.playTesla();
            this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 45);
            this.particles.spawnLightning(x1, y1, this.player.x, this.player.y, '#00f0ff', 4);
            this.particles.spawnLightning(x2, y2, this.player.x, this.player.y, '#00f0ff', 4);
            this.screenShake = 6;
          }
        }
      }
    }
  }

  spawnEnemies(dt = 1.0) {
    // Açılış meteor kütlesi düşerken de normal düşman akışı kesintisiz devam eder!
    this.spawnTimer += dt;

    // Dinamik Karşı Güçlenme (Kullanıcı İsteği: Oyuncu güçlendikçe düşmanlar ve zorluk da paralel olarak artsın)
    // DÜŞMAN VE ZORLUK ÖLÇEKLENMESİ (DIFFICULTY_CURVE):
    // Rubber-band cezalandırması KESİNLİKLE KALDIRILDI!
    // Oyuncunun seviye atlaması düşmanların canını artırmaz; güçlenme hissi %100 korunur.
    // Zorluk yalnızca geçen süreye ve seçilen bölüme göre doğal olarak akar.
    const m = (this.gameTime || 0) / 60;
    const stage = this.selectedLevel || 1;
    const diffScale = DIFFICULTY_CURVE.calcDifficulty(m, stage, this.currentMode === 'storm');
    const bossPlayerPowerScale = 1.0;

    // === BOSS AKTİFKEN VEYA BOSS UYARISI BAŞLADIĞINDA SIKI SPAWN KONTROLÜ (HER İKİ MOD İÇİN ORTAK) ===
    // Boss sahnedeyken rastgele meteor yağmuru, bomba/mor taşlar, karadelik/kriyojenik taşlar ve telegraflar KESİNLİKLE çıkmaz!
    // Yalnızca kontrollü sayıda (en fazla 2 adet) imha edilebilir Boss Muhafızı (escort_fighter) ve nadiren 1 küçük kristal taş gelir.
    if (this.currentBoss && !this.currentBoss.toRemove && this.currentBoss.hp > 0) {
      this.telegraphs = [];
      if (this.activeEvent) {
        this.activeEvent = null;
        if (eventBanner) eventBanner.classList.add('hidden');
      }
      if (this.spawnTimer >= 75) {
        this.spawnTimer = 0;
        let escortCount = 0;
        for (let ei = 0; ei < this.enemies.length; ei++) {
          const e = this.enemies[ei];
          if (e && !e.toRemove && e.hp > 0 && e.type === 'escort_fighter') escortCount++;
        }
        if (escortCount < 2) {
          const side = Math.random() < 0.5 ? -1 : 1;
          const sx = Math.max(35, Math.min(this.width - 35, this.currentBoss.x + side * (60 + Math.random() * 50)));
          const sy = Math.max(15, this.currentBoss.y + 20);
          const guardMult = Math.max(1.0, diffScale * 0.9);
          this.enemies.push(new Enemy(sx, sy, 'escort_fighter', guardMult, 0.95 * (this.waveSpeedBonus || 1.0)));
        }
        // %40 yoğunlukta asteroit ve çevre baskısı
        if (Math.random() < 0.40) {
          const x = 35 + Math.random() * (this.width - 70);
          const r = Math.random();
          const aType = r < 0.5 ? 'asteroid_s' : (r < 0.8 ? 'asteroid_m' : 'volatile_asteroid');
          this.enemies.push(new Enemy(x, -25, aType, diffScale * 0.8, 0.9 * (this.waveSpeedBonus || 1.0)));
        }
      }
      return;
    }

    // === FIRTINA MODU & GÜNLÜK MUTATÖR MODU: SAF ASTEROİD AKSİYONU VE REKOR AVI ===
    if (this.currentMode === 'storm' || this.currentMode === 'mutator') {
      const stormPacing = SPAWN_PACING.getStormPacing(this.gameTime);
      let interval = stormPacing.interval;
      let speedMult = stormPacing.speedMult;

      speedMult *= (this.waveSpeedBonus || 1.0);
      if (this.activeMutator && this.activeMutator.enemySpeed) {
        speedMult *= this.activeMutator.enemySpeed;
      }
      if (this.activeMutator && this.activeMutator.meteorRate) {
        interval = Math.max(10, Math.round(interval / this.activeMutator.meteorRate));
      }

      let activeStormFleet = 0;
      for (let ei = 0; ei < this.enemies.length; ei++) {
        const e = this.enemies[ei];
        if (e && e.isFleetMember && !e.toRemove && e.hp > 0) activeStormFleet++;
      }
      if (activeStormFleet >= 2) {
        interval = Math.max(interval, 42);
      }

      let maxStormEnemies = stormPacing.maxEnemies;
      if (this.activeMutator && this.activeMutator.meteorRate) {
        maxStormEnemies = Math.round(maxStormEnemies * 1.5);
      }

      // Fırtına modunda da Düşman Öncü Filosu baskını (Her 45 saniyede bir gerçek filo mücadelesi, boss uyarısına yakınken çıkmaz)
      if (!this.stormBossWarningTriggered && (this.nextStormBossTime - this.gameTime) > 10 && this.gameTime >= (this.nextStormFleetTime || 28)) {
        this.nextStormFleetTime = this.gameTime + 48;
        this.spawnEnemyVanguardFleet(diffScale * bossPlayerPowerScale, speedMult);
      }

      const effectiveStormEnemies = this.enemies.reduce((cnt, e) => {
        if (!e || e.toRemove || e.hp <= 0) return cnt;
        if (e.isDebris || e.isSplitPiece || e.type === 'asteroid_split') return cnt;
        return cnt + 1;
      }, 0);

      if (this.spawnTimer >= interval && effectiveStormEnemies < maxStormEnemies && !this.stormBossWarningTriggered) {
        this.spawnTimer = 0;
        const x = 30 + Math.random() * (this.width - 60);
        const roll = Math.random();
        const waveMult = diffScale * (1 + (this.wave - 1) * 0.12);

        if (this.gameTime < 15) {
          // İlk 15 saniye sakin ısınma: Sadece küçük/orta taşlar ve tek tük bomba
          if (roll < 0.65) {
            this.enemies.push(new Enemy(x, -20, 'asteroid_s', waveMult * 0.65, speedMult));
          } else if (roll < 0.90) {
            this.enemies.push(new Enemy(x, -30, 'asteroid_m', waveMult * 0.65, speedMult * 0.95));
          } else {
            this.enemies.push(new Enemy(x, -30, 'asteroid_bomb', waveMult * 0.65, speedMult * 0.95));
          }
        } else if (roll < 0.15) {
          const bType = this.getRandomBombType();
          this.enemies.push(new Enemy(x, -30, bType, waveMult, speedMult * 1.05));
        } else if (roll < 0.28 && this.gameTime >= 30) {
          this.enemies.push(new Enemy(x, -30, 'volatile_asteroid', waveMult, speedMult));
        } else if (roll < 0.54) {
          const m = new Enemy(x, -30, 'asteroid_m', waveMult * 0.9, speedMult * 1.05);
          m.score = Math.round(m.score * 1.8);
          this.enemies.push(m);
        } else if (roll < 0.76 && this.gameTime >= 25) {
          this.enemies.push(new Enemy(x, -40, 'asteroid_l', waveMult, speedMult * 0.88));
        } else {
          this.enemies.push(new Enemy(x, -20, 'asteroid_s', waveMult * 0.8, speedMult * 1.15));
          if (this.enemies.length + 1 < maxStormEnemies && Math.random() < 0.45) {
            const x2 = 30 + Math.random() * (this.width - 60);
            this.enemies.push(new Enemy(x2, -38, 'asteroid_s', waveMult * 0.8, speedMult * 1.15));
          }
        }
      }

      // Fırtına modunda akıllı tehlikeler (Ritmik olarak 20. sn'den itibaren her 20-26 sn'de bir)
      if (this.gameTime >= (this.nextHazardTime || 22) && !this.stormBossWarningTriggered && !this.currentBoss && this.telegraphs.length < 2) {
        this.nextHazardTime = this.gameTime + 20 + Math.random() * 6;
        const warnX = 40 + Math.random() * (this.width - 80);
        const r = Math.random();
        let telType = 'kamikaze';
        if (r < 0.40) telType = 'kamikaze';
        else if (r < 0.75) telType = 'dive_bomber';
        else telType = 'laser_beam';

        this.telegraphs.push({
          x: warnX,
          timer: 50,
          maxTimer: 50,
          type: telType
        });
        sounds.playBossAlarm();
      }

      // === FIRTINA MODU & GÜNLÜK MUTATÖR MODU: KOZMİK UZAY BOSSLARI ===
      const stormBossRoster = ['boss_vanguard', 'boss_dreadnought', 'boss_nebula', 'boss_titan', 'boss_apex'];
      if (!this.currentBoss && this.gameTime >= (this.nextStormBossTime - 3.5) && !this.stormBossWarningTriggered) {
        this.stormBossWarningTriggered = true;
        this.telegraphs = [];
        if (this.activeEvent) {
          this.activeEvent = null;
          if (eventBanner) eventBanner.classList.add('hidden');
        }
        const bType = stormBossRoster[Math.min(this.stormBossIndex, stormBossRoster.length - 1)];
        const bInfo = Enemy.getBossInfo(bType);
        this.bossEntryDimTimer = 95;
        flashEventBanner(`${t('boss_warning_title') || 'WARNING: CAPITAL SHIP APPROACHING'} — ${bInfo.name}`, 'threat');
        sounds.playBossAlarm();
        vibrate.heavy();
        this.screenShake = 7;
      }

      if (!this.currentBoss && this.gameTime >= this.nextStormBossTime) {
        const bType = stormBossRoster[Math.min(this.stormBossIndex, stormBossRoster.length - 1)];
        this.stormBossIndex++;
        const nextDelay = (this.activeMutator && this.activeMutator.bossFreq) ? this.activeMutator.bossFreq : 65;
        this.nextStormBossTime = this.gameTime + nextDelay; // Bir sonraki boss
        this.stormBossWarningTriggered = false;

        if (bossWarningOverlay) bossWarningOverlay.classList.add('hidden');
        this.bossEntryDimTimer = 95;
        sounds.playBossAlarm();
        sounds.setBossMode(true);
        vibrate.heavy();
        this.screenShake = 14;

        // Sahnedeki tehlikeli/kalabalık asteroitleri temizle ki saf boss savaşı yaşansın
        this.clearNonBossClutterForBossEntry();

        const bossScale = (1.0 + (this.stormBossIndex - 1) * 0.35) * bossPlayerPowerScale;
        const bossSpeed = (this.activeMutator && this.activeMutator.enemySpeed ? this.activeMutator.enemySpeed : 1.0);
        this.currentBoss = new Enemy(this.width / 2, -75, bType, bossScale, bossSpeed);
        this.currentBoss.isBoss = true;
        const bInfo = Enemy.getBossInfo(bType);
        this.particles.spawnShockwave(this.width / 2, 70, bInfo.color, 320);
        this.enemies.push(this.currentBoss);
        this.updateHUD();
      }

      return; // Fırtına / Mutatör modu
    }

    // === KLASİK / SEFER (CAMPAIGN 1-38) MODU BOSS SPAWN SİSTEMİ ===
    const lvlCfg = this.getLevelConfig(this.selectedLevel);
    const bInfo = Enemy.getBossInfo(lvlCfg.bossType);

    // Sinematik Boss Giriş Uyarısı (~3.5 sn önce alarm ve ekran başlığı)
    if (!this.currentBoss && !this.levelBossSpawned) {
      if (this.gameTime >= Math.max(8, lvlCfg.targetDuration - 4) && !this.levelBossWarningTriggered) {
        this.levelBossWarningTriggered = true;
        this.telegraphs = [];
        if (this.activeEvent) {
          this.activeEvent = null;
          if (eventBanner) eventBanner.classList.add('hidden');
        }
        this.bossEntryDimTimer = 95;
        flashEventBanner(`SİSTEM İHLALİ: AMİRAL PROTOKOLÜ DEVREDE — ${bInfo.name}`, 'threat');
        sounds.playBossAlarm();
        vibrate.heavy();
        this.screenShake = 7;
      }

      if (this.gameTime >= lvlCfg.targetDuration) {
        this.bossArenaActive = true;
        this.levelBossSpawned = true;
        this.bossEntryDimTimer = 95;
        if (bossWarningOverlay) bossWarningOverlay.classList.add('hidden');
        sounds.playBossAlarm();
        sounds.setBossMode(true);
        vibrate.heavy();
        this.screenShake = 14;

        // Boss sahneye indiğinde normal meteor/tehlike karmaşasını temizle
        this.clearNonBossClutterForBossEntry();

        const effectiveBossHpMult = (lvlCfg.hpMult || 1.0) * bossPlayerPowerScale;
        this.currentBoss = new Enemy(this.width / 2, -75, lvlCfg.bossType, effectiveBossHpMult, lvlCfg.speedMult);
        this.currentBoss.isLevelBoss = true;
        this.currentLevelBoss = this.currentBoss;
        this.particles.spawnShockwave(this.width / 2, 70, bInfo.color, 320);
        this.enemies.push(this.currentBoss);
        this.updateHUD();
        return;
      }
    }

    // Boss uyarısı başladıysa yeni normal dalga doğurma
    if (this.levelBossWarningTriggered) {
      return;
    }

    // === SEFER ARA ETKİNLİKLERİ (INTERMISSION DIRECTOR) ===
    if (!this.currentBoss && !this.levelBossSpawned && this.intermissionEvents) {
      // === MİKRO PARAZİT / KOZMİK SÜRÜ PATLAMASI (COSMIC SWARM BURST - CATHARSIS) ===
      if (this.nextSwarmTime === undefined) {
        this.nextSwarmTime = 18 + Math.random() * 6;
      }
      if (this.gameTime >= this.nextSwarmTime && (lvlCfg.targetDuration - this.gameTime) >= 6) {
        this.nextSwarmTime = this.gameTime + 18 + Math.random() * 6;
        this.spawnCosmicSwarmBurst();
      }

      // 1. FAZ (12. sn): KOZMİK HAZİNE & ALTIN ASTEROİD AKINTISI (Gold Rush)
      if (this.gameTime >= 12 && !this.intermissionEvents.goldRush && (lvlCfg.targetDuration - this.gameTime) >= 10) {
        this.intermissionEvents.goldRush = true;
        const cx = this.width / 2;
        this.enemies.push(new Enemy(cx - 70, -25, 'asteroid_gold', 0.45, 0.85 * (this.waveSpeedBonus || 1.0)));
        this.enemies.push(new Enemy(cx, -45, 'asteroid_gold', 0.45, 0.80 * (this.waveSpeedBonus || 1.0)));
        this.enemies.push(new Enemy(cx + 70, -25, 'asteroid_gold', 0.45, 0.85 * (this.waveSpeedBonus || 1.0)));
        this.particles.spawnFloatingText(cx, 100, t('float_gold_rush'), '#ffd700', 15);
      }

      // 2. FAZ (24. sn): DÜŞMAN ÖNCÜ FİLOSU BASKINI (Swarm Strike - Her Zaman Zorlayıcı Zırhlı Filo!)
      if (this.gameTime >= 24 && !this.intermissionEvents.swarmStrike && (lvlCfg.targetDuration - this.gameTime) >= 10) {
        this.intermissionEvents.swarmStrike = true;
        const fleetScale = Math.max(1.15, (lvlCfg.hpMult || 1.0) * bossPlayerPowerScale);
        this.spawnEnemyVanguardFleet(fleetScale, (this.waveSpeedBonus || 1.0));
      }

      // 3. FAZ (38. sn): UZAY KAÇAKÇISI İSTASYONU (Opsiyonel HUD Sinyali — Komboyu zorla bölmez!)
      if (this.gameTime >= 38 && !this.intermissionEvents.merchantVisit && (lvlCfg.targetDuration - this.gameTime) >= 14) {
        if (!this.modalTransition) {
          this.intermissionEvents.merchantVisit = true;
          this.triggerMerchantSignal();
        }
      }

      // 4. FAZ (55. sn, 80s+ süren uzun seviyelerde): ZIRHLI KRUVAZÖR KUŞATMASI (Armored Cruiser Mini-Raid)
      if (this.gameTime >= 55 && lvlCfg.targetDuration >= 80 && !this.intermissionEvents.cruiserRaid && (lvlCfg.targetDuration - this.gameTime) >= 10) {
        this.intermissionEvents.cruiserRaid = true;
        sounds.playBossAlarm();
        vibrate.medium();
        this.screenShake = 7;
        if (eventBanner && eventBannerText) {
          flashEventBanner(t('banner_cruiser'), 'threat');
          setTimeout(() => {
            if (!this.activeEvent) eventBanner.classList.add('hidden');
          }, 3200);
        }
        const cx = this.width / 2;
        const raidMult = Math.max(1.25, (lvlCfg.hpMult || 1.0) * bossPlayerPowerScale);
        const leadCruiser = new Enemy(cx, -45, 'cruiser', raidMult * 1.35, 0.75 * (this.waveSpeedBonus || 1.0));
        leadCruiser.isFleetMember = true;
        leadCruiser.isFleetCommander = true;
        leadCruiser.maxDamagePerHitRatio = 0.18;
        this.enemies.push(leadCruiser);

        const leftWing = new Enemy(Math.max(40, cx - 85), -60, 'shield_vanguard', raidMult, 0.85 * (this.waveSpeedBonus || 1.0));
        leftWing.isFleetMember = true;
        leftWing.maxDamagePerHitRatio = 0.25;
        const rightWing = new Enemy(Math.min(this.width - 40, cx + 85), -60, 'shield_vanguard', raidMult, 0.85 * (this.waveSpeedBonus || 1.0));
        rightWing.isFleetMember = true;
        rightWing.maxDamagePerHitRatio = 0.25;
        this.enemies.push(leftWing, rightWing);
      }
    }

    const classicPacing = SPAWN_PACING.getClassicPacing(this.gameTime, this.player.level);
    let interval = classicPacing.interval;
    let speedMult = classicPacing.speedMult;

    speedMult *= (this.waveSpeedBonus || 1.0);
    if (this.activeMutator && this.activeMutator.enemySpeed) {
      speedMult *= this.activeMutator.enemySpeed;
    }
    if (this.activeMutator && this.activeMutator.meteorRate) {
      interval = Math.max(10, Math.round(interval / this.activeMutator.meteorRate));
    }

    // Düşman Öncü Filosu sahnedeyken rastgele taş yoğunluğunu hafifçe dengele
    let activeFleetCount = 0;
    for (let ei = 0; ei < this.enemies.length; ei++) {
      const e = this.enemies[ei];
      if (e && e.isFleetMember && !e.toRemove && e.hp > 0) activeFleetCount++;
    }
    if (activeFleetCount >= 2) {
      interval = Math.max(interval, 44);
    }

    // Ekranda kesintisiz aksiyon ve tatmin edici düşman yoğunluğu (SPAWN_PACING)
    // Kırmataş ve asteroit parçaları (debris/split) ana filo ve düşman akışını asla kilitlemez!
    const effectiveEnemyCount = this.enemies.reduce((cnt, e) => {
      if (!e || e.toRemove || e.hp <= 0) return cnt;
      if (e.isDebris || e.isSplitPiece || e.type === 'asteroid_split') return cnt;
      return cnt + 1;
    }, 0);
    const maxEnemies = classicPacing.maxEnemies;
    if (effectiveEnemyCount >= maxEnemies) {
      return;
    }

    if (this.spawnTimer >= interval) {
      this.spawnTimer = 0;
      const x = 35 + Math.random() * (this.width - 70);
      const roll = Math.random();
      const waveMultiplier = diffScale * (1 + (this.wave - 1) * 0.12);

      // 3. DİNAMİK ÇEVRE TEHDİDİ: Kararsız Plazma Reaktörü (Volatile Plasma Core)
      // İlk 30 saniyede çıkmaz, oyuncu ısındıktan sonra nadiren çıkar
      const hasCore = this.enemies.some(e => e.type === 'volatile_core');
      if (!hasCore && this.gameTime > 32 && Math.random() < 0.045) {
        this.enemies.push(new Enemy(x, -35, 'volatile_core', waveMultiplier, speedMult * 0.65));
        return;
      }

      // === İLK BOSS SONRASI AŞAMA: Eski 3 Kademeli Sistem & Büyük Taşlar Geri Döner! ===
      if (this.firstBossDefeated) {
        if (roll < 0.22) {
          // Eski sistemdeki büyük taşlar (Vurulunca 2 orta taşa bölünür)
          this.enemies.push(new Enemy(x, -40, 'asteroid_l', waveMultiplier, speedMult));
        } else if (roll < 0.44) {
          // Orta taşlar (Vurulunca 2 küçük taşa bölünür)
          this.enemies.push(new Enemy(x, -30, 'asteroid_m', waveMultiplier, speedMult));
        } else if (roll < 0.60) {
          // Küçük taşlar
          this.enemies.push(new Enemy(x, -20, 'asteroid_s', waveMultiplier, speedMult));
        } else if (roll < 0.72) {
          // Bomba taş (Kırmızı lokal veya Mor kozmik domino)
          const bType = this.getRandomBombType();
          this.enemies.push(new Enemy(x, -30, bType, waveMultiplier, speedMult));
        } else if (roll < 0.82) {
          // Scout avcı
          this.enemies.push(new Enemy(x, -25, 'scout', waveMultiplier, speedMult));
        } else if (roll < 0.90) {
          // Kruvazör
          this.enemies.push(new Enemy(x, -35, 'cruiser', waveMultiplier, speedMult));
        } else if (roll < 0.95) {
          // Yeni: Ön Kalkanlı Zırhlı Akıncı
          this.enemies.push(new Enemy(x, -35, 'shield_vanguard', waveMultiplier, speedMult * 0.95));
        } else {
          // Yeni: İkili Lazer Bağı Dronları
          this.spawnTetherPair(waveMultiplier, speedMult);
        }
      }
      // === İLK BOSS ÖNCESİ AŞAMALAR (Yumuşak Başlangıç Akışı) ===
      else if (this.player.level <= 2 || this.gameTime < 25) {
        const hpScale = this.gameTime < 15 ? waveMultiplier * 0.55 : waveMultiplier * 0.80;
        if (roll < 0.58) {
          // Kendi kendine gelen en ufak taşlar (1 vuruşta patlar, XP verir, bölünmez)
          this.enemies.push(new Enemy(x, -20, 'asteroid_s', hpScale, speedMult));
        } else if (roll < 0.84) {
          // Orta taş
          this.enemies.push(new Enemy(x, -30, 'asteroid_m', hpScale, speedMult));
        } else if (roll < 0.94 || this.gameTime < 20) {
          // Bomba taş (Zincirleme patlama)
          const bType = this.getRandomBombType();
          this.enemies.push(new Enemy(x, -30, bType, hpScale, speedMult));
        } else {
          // 20. saniyeden sonra nadiren Zümrüt Geod veya Buz taşı
          if (Math.random() < 0.65) {
            this.enemies.push(new Enemy(x, -25, 'asteroid_geode', 0.5, speedMult * 0.95));
          } else {
            this.enemies.push(new Enemy(x, -30, 'asteroid_cryo', hpScale, speedMult));
          }
        }
      }
      // 2. AŞAMA (Seviye 3): Taşlar + İlk Avcı Gemiler (Seviye 4 Geçiş Eşiği)
      else if (this.player.level === 3) {
        if (roll < 0.35) {
          this.enemies.push(new Enemy(x, -20, 'asteroid_s', waveMultiplier, speedMult));
        } else if (roll < 0.65) {
          this.enemies.push(new Enemy(x, -30, 'asteroid_m', waveMultiplier, speedMult));
        } else if (roll < 0.82) {
          this.enemies.push(new Enemy(x, -25, 'scout', waveMultiplier, speedMult));
        } else {
          const bType = this.getRandomBombType();
          this.enemies.push(new Enemy(x, -30, bType, waveMultiplier, speedMult));
        }
      }
      // 3. AŞAMA (Seviye 4+ ve 40-70 sn): Mini Avcılar (Scout) devreye girer
      else if (this.gameTime < 70) {
        if (roll < 0.12) {
          const bType = this.getRandomBombType();
          this.enemies.push(new Enemy(x, -30, bType, waveMultiplier, speedMult));
        } else if (roll < 0.40) {
          this.enemies.push(new Enemy(x, -30, 'asteroid_m', waveMultiplier, speedMult));
        } else if (roll < 0.70) {
          this.enemies.push(new Enemy(x, -20, 'asteroid_s', waveMultiplier, speedMult));
        } else {
          this.enemies.push(new Enemy(x, -25, 'scout', waveMultiplier, speedMult));
        }
      }
      // 4. AŞAMA (70+ sn): Kruvazörler ve tam filo
      else {
        if (roll < 0.10) {
          const bType = this.getRandomBombType();
          this.enemies.push(new Enemy(x, -30, bType, waveMultiplier, speedMult));
        } else if (roll < 0.35) {
          this.enemies.push(new Enemy(x, -30, 'asteroid_m', waveMultiplier, speedMult));
        } else if (roll < 0.60) {
          this.enemies.push(new Enemy(x, -20, 'asteroid_s', waveMultiplier, speedMult));
        } else if (roll < 0.82) {
          this.enemies.push(new Enemy(x, -25, 'scout', waveMultiplier, speedMult));
        } else if (roll < 0.92) {
          this.enemies.push(new Enemy(x, -35, 'cruiser', waveMultiplier, speedMult));
        } else {
          this.spawnTetherPair(waveMultiplier, speedMult);
        }
      }
    }

    // Tehlike Uyarısı & Kamikaze / Dalış Avcısı / Lazer Doğuşu (Ritmik olarak 20. sn'den itibaren)
    if (this.gameTime >= (this.nextHazardTime || 22) && !this.currentBoss && !this.levelBossWarningTriggered && this.telegraphs.length < 2) {
      this.nextHazardTime = this.gameTime + 22 + Math.random() * 6;
      const warnX = 40 + Math.random() * (this.width - 80);
      const r = Math.random();
      let telType = 'kamikaze';
      if (r < 0.40) telType = 'kamikaze';
      else if (r < 0.70) telType = 'dive_bomber';
      else telType = 'laser_beam';

      this.telegraphs.push({
        x: warnX,
        timer: 50,
        maxTimer: 50,
        type: telType
      });
      sounds.playBossAlarm();
    }

    // Altın Elit Avcı Mini-Boss Doğuşu (65+ sn ve boss aktif değilken nadir doğar)
    if (this.gameTime >= 65 && !this.currentBoss && Math.random() < 0.0035 * dt && !this.enemies.some(e => e.type === 'elite_scout')) {
      const eliteX = 40 + Math.random() * (this.width - 80);
      const waveMult = diffScale * (1 + (this.wave - 1) * 0.12);
      this.enemies.push(new Enemy(eliteX, -35, 'elite_scout', waveMult, speedMult));
    }
  }

  clearNonBossClutterForBossEntry() {
    this.telegraphs = [];
    this.activeBeams = [];
    this.dominoQueue = [];
    if (this.activeEvent) {
      this.activeEvent = null;
      if (eventBanner) eventBanner.classList.add('hidden');
    }
    // Boss girdiğinde sahnedeki bomba taşları, tehlike taşlarını ve kalabalık meteorları zarifçe temizle
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.isBoss && !(e.type && e.type.startsWith('boss'))) {
        this.particles.spawnExplosion(e.x, e.y, e.color || '#00f0ff', 4, 1.4);
        this.enemies.splice(i, 1);
      }
    }
  }

  spawnCosmicSwarmBurst() {
    const count = 20 + Math.floor(Math.random() * 6); // 20-25 adet tek vuruşluk mikro sürü
    const waveMult = this.waveMultiplier || 1.0;
    const speedMult = (this.waveSpeedBonus || 1.0) * 1.08;
    const centerX = 50 + Math.random() * (this.width - 100);

    for (let s = 0; s < count; s++) {
      const offsetX = (Math.random() - 0.5) * Math.min(this.width * 0.75, 240);
      const spawnX = Math.max(20, Math.min(this.width - 20, centerX + offsetX));
      const spawnY = -25 - Math.random() * 110 - (s * 7);

      const swarmer = swarmerPool.acquire(spawnX, spawnY, waveMult, speedMult);
      this.enemies.push(swarmer);
    }

    if (this.particles && this.particles.spawnFloatingText) {
      this.particles.spawnFloatingText(this.width / 2, 110, t('float_cosmic_swarm'), '#ff0077', 16);
    }
    sounds.playCrit();
    vibrate.light();
  }

    spawnEnemyVanguardFleet(fleetScale = 1.2, speedBonus = 1.0) {
    sounds.playBossAlarm();
    vibrate.medium();
    this.screenShake = 6;
    if (eventBanner && eventBannerText) {
      flashEventBanner(t('banner_vanguard'), 'threat');
      setTimeout(() => {
        if (!this.activeEvent) eventBanner.classList.add('hidden');
      }, 3200);
    }

    const cx = this.width / 2;
    const w = this.width;
    const effectiveScale = Math.max(1.25, fleetScale);

    // 1. Filo Komutanı (Merkezde Ağır Zırhlı Elit Komutan / Kruvazör - Tek mermide asla ölmez, yaylım ateşi açar)
    const commanderType = this.selectedLevel >= 3 || this.wave >= 2 ? 'cruiser' : 'elite_scout';
    const commander = new Enemy(cx, -45, commanderType, effectiveScale * 1.45, 0.78 * speedBonus);
    commander.isFleetMember = true;
    commander.isFleetCommander = true;
    commander.maxDamagePerHitRatio = 0.16; // En az 7 vuruş gerektirir
    commander.shootTimer = 28;
    this.enemies.push(commander);

    // 2. İç Kanat Zırhlı Muhafızlar (2 adet kalkanlı/zırhlı öncü gemi)
    const leftGuard = new Enemy(Math.max(42, cx - 68), -65, 'shield_vanguard', effectiveScale * 1.15, 0.85 * speedBonus);
    leftGuard.isFleetMember = true;
    leftGuard.maxDamagePerHitRatio = 0.25;
    leftGuard.shootTimer = 40;

    const rightGuard = new Enemy(Math.min(w - 42, cx + 68), -65, 'shield_vanguard', effectiveScale * 1.15, 0.85 * speedBonus);
    rightGuard.isFleetMember = true;
    rightGuard.maxDamagePerHitRatio = 0.25;
    rightGuard.shootTimer = 40;
    this.enemies.push(leftGuard, rightGuard);

    // 3. Dış Kanat Taarruz Avcıları (2 adet manevra yapan ve ateş eden filo avcısı)
    const leftFlank = new Enemy(Math.max(32, cx - 125), -85, 'scout', effectiveScale * 1.35, 0.95 * speedBonus);
    leftFlank.isFleetMember = true;
    leftFlank.maxDamagePerHitRatio = 0.34;
    leftFlank.shootTimer = 35;

    const rightFlank = new Enemy(Math.min(w - 32, cx + 125), -85, 'scout', effectiveScale * 1.35, 0.95 * speedBonus);
    rightFlank.isFleetMember = true;
    rightFlank.maxDamagePerHitRatio = 0.34;
    rightFlank.shootTimer = 35;
    this.enemies.push(leftFlank, rightFlank);
  }

  feelStrike(enemy, hx, hy, color) {
    if (!enemy || enemy._ballooning) return;
    enemy.hitFlash = Math.max(enemy.hitFlash || 0, 5);
    let dx = enemy.x - hx;
    let dy = enemy.y - hy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const boss = !!(enemy.isBoss || (enemy.type && enemy.type.startsWith('boss')));
    const isFleet = !!(enemy.isFleetMember || enemy.isFleetCommander || enemy.type === 'escort_fighter' || enemy.type === 'fighter' || enemy.type === 'scout' || enemy.type === 'cruiser' || enemy.type === 'shield_vanguard' || enemy.type === 'dive_bomber');
    
    // Düşman filo gemilerine vuruşta tatmin edici ve doğal mikro geri tepme (1-3px pushback)
    const mag = boss ? 0.4 : (isFleet ? 2.6 : 1.4);
    const cap = boss ? 0.6 : (isFleet ? 3.4 : 1.8);
    enemy.knockX = (enemy.knockX || 0) + dx * mag;
    enemy.knockY = (enemy.knockY || 0) + dy * mag;
    const klen = Math.hypot(enemy.knockX, enemy.knockY);
    if (klen > cap) {
      enemy.knockX = (enemy.knockX / klen) * cap;
      enemy.knockY = (enemy.knockY / klen) * cap;
    }

    enemy.hitTremor = isFleet ? 2.8 : 1.5;
    this.screenShake = Math.max(this.screenShake || 0, boss ? 2.1 : (isFleet ? 1.8 : 1.4));
    if ((this.frames || 0) >= (this._hitStopReady || 0)) {
      this.hitStopTimer = Math.max(this.hitStopTimer || 0, isFleet ? 1.5 : 1.0);
      this._hitStopReady = (this.frames || 0) + 7;
    }
    if (this.particles) this.particles.spawnHitSparks(enemy.x, enemy.y, dx, dy, color || '#ffffff');
    sounds.playHitmarker();
    if (typeof vibrate !== 'undefined' && vibrate.hit) {
      vibrate.hit();
    }
  }

  applyBossPodDamage(enemy, hitDamage, hitX) {
    if (!enemy || (!enemy.isBoss && !(enemy.type && String(enemy.type).startsWith('boss')))) return;
    const relX = hitX - enemy.x;
    const podHitDmg = Math.min(hitDamage, Math.max(4, (enemy.maxHp || 100) * 0.035));
    // Sol Pod Vuruşu
    if (relX < -12 && !enemy.leftPodDestroyed) {
      enemy.leftPodHp = (enemy.leftPodHp || 50) - podHitDmg;
      if (this.particles && this.particles.spawnExplosion) {
        this.particles.spawnExplosion(hitX, enemy.y, '#ff0055', 4, 1.4);
      }
      if (enemy.leftPodHp <= 0) {
        enemy.leftPodDestroyed = true;
        sounds.playExplosion(true);
        this.screenShake = 9;
        if (this.particles && this.particles.spawnShockwave) {
          this.particles.spawnShockwave(enemy.x - 26, enemy.y, '#ff0055', 130);
        }
        if (this.particles && this.particles.spawnExplosion) {
          this.particles.spawnExplosion(enemy.x - 26, enemy.y, '#ff0055', 20, 3.5);
        }
      }
    }
    // Sağ Pod Vuruşu
    else if (relX > 12 && !enemy.rightPodDestroyed) {
      enemy.rightPodHp = (enemy.rightPodHp || 50) - podHitDmg;
      if (this.particles && this.particles.spawnExplosion) {
        this.particles.spawnExplosion(hitX, enemy.y, '#ff0055', 4, 1.4);
      }
      if (enemy.rightPodHp <= 0) {
        enemy.rightPodDestroyed = true;
        sounds.playExplosion(true);
        this.screenShake = 9;
        if (this.particles && this.particles.spawnShockwave) {
          this.particles.spawnShockwave(enemy.x + 26, enemy.y, '#ff0055', 130);
        }
        if (this.particles && this.particles.spawnExplosion) {
          this.particles.spawnExplosion(enemy.x + 26, enemy.y, '#ff0055', 20, 3.5);
        }
      }
    }
  }

  applyCappedEnemyDamage(enemy, rawDamage, from) {
    if (!enemy || enemy.isIndestructible) return 0;
    let dmg = Math.max(0, rawDamage);
    const isBossUnit = enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'));
    if (isBossUnit && enemy.enrageShieldTimer > 0) {
      dmg *= 0.25; // Faz geçişi zırh koruması
    }
    // Eklenti: Zırh Delici Plazma (Boss ve Elit gemilere +%45 hasar)
    if (this.hasEquippedAugment('armor_piercing_plasma') && (isBossUnit || enemy.isElite || enemy.isFleetCommander || enemy.type === 'elite_scout')) {
      dmg *= 1.45;
    }
    // Eklenti: Kinetik Sıyırma Bobini (Graze sonrası 0.8 sn 2x ana silah hasarı)
    if (this.grazeDoubleDamageTimer > 0 && this.hasEquippedAugment('kinetic_graze_coil')) {
      dmg *= 2.0;
    }
    // Kalıcı güç (Atölye / Yıldız / Sinerji) ve Ön Hat (Balyoz Modu) hasar tavanını anlamlı biçimde esnetir
    const playerDmgMult = Math.max(1.0, (this.player && this.player.damageMultiplier) || 1.0);
    const frontZoneBonus = (this.player && this.player.combatZone === 'front') ? 1.25 : 1.0;
    const powerBonusScale = Math.min(2.2, Math.sqrt(playerDmgMult)) * frontZoneBonus;

    const isHeavyHit = (from && (from.isCrit || from.isSupernova || from.isNuke || from.isHeavyBeam || from.isChronoSlug || from.isBomb || from.isEmp || from.isMatrixBurst)) || (this.player && (this.player.isFever || (this.player.feverTimer > 0) || (this.player.overchargeTimer > 0) || this.player.hyperDriveActive));

    if (enemy.maxDamagePerHitRatio && enemy.maxHp > 0) {
      const baseRatio = isHeavyHit ? Math.max(0.40, enemy.maxDamagePerHitRatio * 2.5) : enemy.maxDamagePerHitRatio;
      const scaledRatio = Math.min(isBossUnit ? 0.45 : 0.90, baseRatio * powerBonusScale);
      const maxAllowed = Math.max(1, enemy.maxHp * scaledRatio);
      dmg = Math.min(dmg, maxAllowed);
    } else if (isBossUnit && enemy.maxHp > 0) {
      const scaledBossHitRatio = isHeavyHit ? 0.40 : Math.min(0.28, 0.18 * powerBonusScale);
      dmg = Math.min(dmg, Math.max(2, enemy.maxHp * scaledBossHitRatio));
    }

    // Kısa zaman penceresinde (15 kare ~0.25 sn) oyuncu patlamalarını ödüllendiren esnetilmiş Burst Penceresi
    if ((isBossUnit || enemy.isFleetMember || enemy.maxDamagePerHitRatio) && enemy.maxHp > 0) {
      const nowFrame = this.frames || 0;
      if (enemy._dmgWinStart === undefined || (nowFrame - enemy._dmgWinStart) >= 15 || nowFrame < enemy._dmgWinStart) {
        enemy._dmgWinStart = nowFrame;
        enemy._dmgWinAccum = 0;
      }
      const baseWindowRatio = isBossUnit ? 0.35 : (enemy.isFleetCommander ? 0.50 : 0.65);
      const windowCapRatio = Math.min(isBossUnit ? 0.55 : 0.90, baseWindowRatio * powerBonusScale);
      const maxWindowDmg = Math.max(5, enemy.maxHp * windowCapRatio);
      const remainingBudget = Math.max(0, maxWindowDmg - enemy._dmgWinAccum);
      if (dmg > remainingBudget) {
        if (isHeavyHit) {
          dmg = remainingBudget + (dmg - remainingBudget) * 0.40;
        } else {
          dmg = remainingBudget;
        }
      }
      enemy._dmgWinAccum += dmg;
    }

    enemy.hp -= dmg;

    if (dmg > 0 && from !== false && !enemy._ballooning) {
      const hx = from && typeof from.x === 'number' ? from.x : (this.player ? this.player.x : enemy.x);
      const hy = from && typeof from.y === 'number' ? from.y : (this.player ? this.player.y : enemy.y + 28);
      this.feelStrike(enemy, hx, hy, from && from.color);
    }

    return dmg;
  }

  updateEnemies(dt = 1.0) {
    // Düşmanları Güncelle
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (enemy._ballooning) {
        enemy.balloonT = (enemy.balloonT || 0) + dt;
        enemy.hitFlash = Math.max(enemy.hitFlash || 0, 4);
        if (enemy.balloonT >= 5) {
          enemy._ballooning = false;
          enemy._balloonDone = true;
          this.handleEnemyDeath(enemy);
          this.enemies.splice(i, 1);
        }
        continue;
      }
      enemy.update(this.player.x, this.player.y, this.enemyProjectiles, this.width, this.height, dt);

      // Boss Faz 2 Öfke & Acil Durum Sireni
      if ((enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'))) && enemy.justEnraged) {
        enemy.justEnraged = false;
        sounds.playEmergencySiren();
        sounds.setBossEnraged(true);
        this.screenShake = Math.max(this.screenShake || 0, 16);
        this.particles.triggerFlash(enemy.color || '#ff0055', 0.85);
        this.flashEventBanner(t('banner_boss_enraged'), 'danger');
      }

      // Zehir Hasarı (Toxic iğneleriyle zehirlenmiş düşmanlar)
      if (enemy.poisonTimer > 0 && enemy.hp > 0 && !enemy.toRemove) {
        enemy.poisonTimer -= dt;
        this.applyCappedEnemyDamage(enemy, (enemy.poisonDmg || 1.8) * 0.04 * dt, false);
        if (this.frames % 15 === 0) {
          this.particles.spawnExplosion(enemy.x, enemy.y, '#05ffa1', 1, 0.9);
        }
      }

      // Plazma Yakma Hasarı (HyperPlasma / Plazma Tırpanı DoT)
      if (enemy.plasmaBurnTimer > 0 && enemy.hp > 0 && !enemy.toRemove) {
        enemy.plasmaBurnTimer -= dt;
        this.applyCappedEnemyDamage(enemy, (enemy.plasmaBurnDmg || 2.4) * 0.05 * dt, false);
        if (this.frames % 12 === 0) {
          this.particles.spawnExplosion(enemy.x, enemy.y, '#05ffa1', 1, 1.1);
        }
        if (enemy.hp <= 0) {
          this.handleEnemyDeath(enemy);
        }
      }

      // Bomba Taşı Zincirleme Patlama Gecikmesi (Organik kademeli patlama)
      if (enemy.delayedBombBlast) {
        enemy.delayedBombBlast.timer -= dt;
        // Patlama dalgası taşı sararken taş şiddetle titrer ve beyaz-kırmızı akkor parlar
        enemy.x += (Math.random() - 0.5) * 2.5;
        enemy.y += (Math.random() - 0.5) * 2.5;
        enemy.hitFlash = Math.max(enemy.hitFlash || 0, 5);

        if (enemy.delayedBombBlast.timer <= 0) {
          const dmg = enemy.delayedBombBlast.damage;
          enemy.delayedBombBlast = null;
          this.applyCappedEnemyDamage(enemy, dmg);
          this.particles.spawnExplosion(enemy.x, enemy.y, '#ff4d00', 8, 2.2);
        }
      }
      if ((enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'))) && enemy.justEnraged) {
        enemy.justEnraged = false;
        sounds.playBossAlarm();
        sounds.setBossEnraged(true);
        vibrate.heavy();
        this.hitStopTimer = Math.max(this.hitStopTimer || 0, 4);
        this.screenShake = 18;
        this.whiteFlash = 0.48;
        this.particles.spawnShockwave(enemy.x, enemy.y, '#ff1744', 340);
        this.particles.spawnShockwave(enemy.x, enemy.y, '#ffd700', 220);
        for (let a = 0; a < 14; a++) {
          const ang = (a * Math.PI / 7);
          this.particles.spawnExplosion(enemy.x + Math.cos(ang) * 22, enemy.y + Math.sin(ang) * 22, '#ff9100', 6, 3.2);
        }
        // Faz 2 Biyo-Manta Muhafız Sürüsü (Abyssal Escort Wing)
        if (this.enemies.length < 28) {
          for (const side of [-1, 1]) {
            const ex = Math.max(28, Math.min(this.width - 28, enemy.x + side * 44));
            const ey = Math.max(40, enemy.y + 14);
            const escort = new Enemy(ex, ey, 'escort_fighter', 1.15, 1.0);
            this.enemies.push(escort);
            this.particles.spawnShockwave(ex, ey, '#00f0ff', 70);
          }
        }
        this.particles.spawnFloatingText(this.width / 2, 200, txt('boss_armor_shed'), '#ff1744', 16);
      }

      // Boss Ölüm Lazeri 1.2 sn (72 kare) Kırmızı Telegraf & Ateşleme Çarpışma Kontrolü
      if (enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'))) {
        if (enemy.justStartedLaserCharge) {
          enemy.justStartedLaserCharge = false;
          sounds.playBossAlarm();
          vibrate.medium();
        }
        if (enemy.justFiredBossLaser) {
          enemy.justFiredBossLaser = false;
          if (typeof sounds.playRailgun === 'function') sounds.playRailgun();
          else sounds.playNuke();
          vibrate.heavy();
          this.screenShake = Math.max(this.screenShake || 0, 12);
        }
        if (enemy.laserActiveTimer > 0 && this.player) {
          this.player.beamHitCooldown = Math.max(0, (this.player.beamHitCooldown || 0) - dt);
          const beamHalfWidth = 24 + (this.player.radius || 16) * 0.65;
          const laserX = enemy.laserTargetX !== undefined ? enemy.laserTargetX : enemy.x;
          if (this.player.y > enemy.y && Math.abs(this.player.x - laserX) < beamHalfWidth && (this.player.beamHitCooldown || 0) <= 0) {
            this.player.beamHitCooldown = 20;
            this.takeDamage(18, laserX, this.player.y, 'boss_laser');
          }
        }
      }

      // 1. Mermi ile Çarpışma Kontrolü (Ekran dışı erken patlama koruması: y >= 15)
      if (enemy.y >= 15) {
        for (let j = this.playerBullets.length - 1; j >= 0; j--) {
          const bullet = this.playerBullets[j];
          if (bullet.hitEnemies && bullet.hitEnemies.has(enemy)) continue;
          const dist = Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y);
          if (dist < enemy.radius + 6) {
            // Kullanıcı talebi: Güdümlü füzeler yok edilemez olsun! Mermiler seker, hasar almaz.
            if (enemy.isIndestructible) {
              sounds.playHitmarker();
              this.particles.spawnExplosion(bullet.x, bullet.y, '#ffd700', 3, 1.2);
              this.playerBullets.splice(j, 1);
              continue;
            }

            // ÖN KALKANLI AKINCI: Ön 120 dereceden gelen mermileri tamamen saptırır (Filo üyeleri kısmi hasar alır ki ölümsüz olmasın)
            if (enemy.hasFrontShield && bullet.y > enemy.y && !enemy.isFleetMember) {
              sounds.playDeflect();
              this.particles.spawnShockwave(bullet.x, bullet.y, '#38bdf8', 25);
              this.particles.spawnExplosion(bullet.x, bullet.y, '#38bdf8', 5, 1.6);
              this.playerBullets.splice(j, 1);
              continue;
            }
            let hitDamage = bullet.damage;
            // Berserker Core: Can <%35 iken +%40 Hasar
            if (this.player.activeRelics && this.player.activeRelics.berserker_core && (this.player.hp / Math.max(1, this.player.maxHp)) < 0.35) {
              hitDamage *= 1.40;
            }
            // Frostbite Shards: Buz yavaşlatması
            if (this.player.activeRelics && this.player.activeRelics.frostbite_shards) {
              enemy.cryoSlowTimer = Math.max(enemy.cryoSlowTimer || 0, 120);
            }
            // Chain Lightning: %35 ihtimalle 2 düşmana sıçrama
            if (this.player.activeRelics && this.player.activeRelics.chain_lightning && Math.random() < 0.35) {
              let arcs = 0;
              for (const oe of this.enemies) {
                if (oe !== enemy && !oe.toRemove && Math.hypot(oe.x - enemy.x, oe.y - enemy.y) < 130) {
                  this.applyCappedEnemyDamage(oe, Math.round(hitDamage * 0.45), bullet);
                  this.particles.spawnHitSparks(oe.x, oe.y, 0, -1, '#00f0ff');
                  arcs++;
                  if (arcs >= 2) break;
                }
              }
            }
            if (enemy.hasFrontShield && bullet.y > enemy.y && enemy.isFleetMember) {
              hitDamage *= 0.55;
              sounds.playDeflect();
              this.particles.spawnExplosion(bullet.x, bullet.y, '#38bdf8', 3, 1.2);
            }
            // Boss Faz 2 (Açık Çekirdek): Zırh plakaları döküldüğü için %30 ekstra hasar alır!
            if ((enemy.isBoss || enemy.type.startsWith('boss')) && enemy.phase === 2) {
              hitDamage *= 1.30;
            }

          // 7. BOSS KIRILABİLİR SİLAH PODLARI & SAVUNMASIZ ÇEKİRDEK (WEAKPOINT)
          if (enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'))) {
            this.applyBossPodDamage(enemy, hitDamage, bullet.x);
            const relX = bullet.x - enemy.x;
            // İki pod da yok edildiğinde: AÇIK ÇEKİRDEK - %40 KRİTİK ZAYIF NOKTA HASARI!
            if ((enemy.coreExposed || (enemy.leftPodDestroyed && enemy.rightPodDestroyed)) && Math.abs(relX) <= 20) {
              hitDamage *= 2.5;
              sounds.playCrit();
              this.particles.spawnExplosion(bullet.x, bullet.y, '#ffe600', 12, 3.2);
              if (this.frames % 12 === 0) {
                this.particles.spawnFloatingText(enemy.x, enemy.y - 25, 'CORE CRIT x2.5!', '#ffd700', 16);
              }
            }
          }

          const critChance = 0.12 + (this.currentAnomaly?.type === 'quantum_surge' ? 0.30 : 0);
          const isCrit = bullet.isCrit || Math.random() < critChance;
          if (isCrit) {
            const masteryCritBonus = (this.masteryTree) ? (((this.masteryTree.offense_crit || 0) * 0.12) + ((this.masteryTree.critDmg || 0) * 0.15)) : 0;
            let critMult = (this.currentAnomaly?.type === 'void_rift' ? 2.5 : 2.0) + masteryCritBonus;
            if (this.hasEquippedAugment('supernova_accelerator')) {
              critMult *= 1.45;
            }
            hitDamage *= critMult;
          }

          if (bullet && (bullet.isEvo || bullet.isVortex || bullet.isCluster || bullet.isSupernova || bullet.isIonStorm) && (this.masteryTree && (this.masteryTree.keystone_dual_core || 0) >= 1)) {
            hitDamage *= 1.35;
          }

          if (this.masteryTree && (this.masteryTree.tactics_synergy || 0) > 0 && this.player && this.player.evolutions) {
            let activeEvos = 0;
            for (const ek in this.player.evolutions) {
              if (this.player.evolutions[ek]) activeEvos++;
            }
            if (activeEvos > 0) {
              hitDamage *= (1 + activeEvos * (this.masteryTree.tactics_synergy * 0.08));
            }
          }

          const appliedDmg = this.applyCappedEnemyDamage(enemy, hitDamage, { x: bullet.x, y: bullet.y, color: bullet.color || '#00f0ff' });
          const weaponKey = bullet.isDroneShot ? 'drones' : (bullet.isMissile ? 'missiles' : 'laser');
          this.recordWeaponDamage(weaponKey, appliedDmg);

          if (isCrit) {
            sounds.playCritHit();
            this.particles.spawnFloatingText(enemy.x, enemy.y - 14, `CRIT! ${Math.max(1, Math.round(appliedDmg))}`, '#ff0055', 15);
            this.particles.spawnExplosion(bullet.x, bullet.y, '#ff0055', 8, 2.5);
            if (this.hasEquippedAugment('cryo_core')) {
              enemy.cryoSlowTimer = Math.max(enemy.cryoSlowTimer || 0, 90);
            }
          }

          // Mutlak Sıfır Kriyojenik Blaster Evrimi (Dondurma)
          if (this.player.evolutions && this.player.evolutions.cryoBlaster && this.armPerk('cryoPulse', 12 * 60)) {
            enemy.frozen = Math.min(90, (enemy.frozen || 0) + 40);
            if (Math.random() < 0.30) {
              sounds.playFreeze();
              this.particles.spawnExplosion(bullet.x, bullet.y, '#38bdf8', 4, 1.4);
            }
          }

          // Tesla Zincirleme Yıldırım (Dengeli hayatta kalma ölçeklemesi)
          if (this.player.upgrades.tesla > 0 && Math.random() < (0.35 + this.player.upgrades.tesla * 0.12)) {
            let zapCount = 0;
            const maxZaps = this.player.upgrades.tesla; // Seviye arttıkça hedef sayısı (1, 2, 3, 4 hedef)
            const teslaDmg = (9 + this.player.upgrades.tesla * 4.5) * (this.player.damageMultiplier || 1);
            for (let other of this.enemies) {
              if (other !== enemy && !other.toRemove && other.hp > 0) {
                const ed = Math.hypot(other.x - enemy.x, other.y - enemy.y);
                if (ed < 230) {
                  const zapApplied = this.applyCappedEnemyDamage(other, teslaDmg);
                  this.recordWeaponDamage('tesla', zapApplied);
                  this.particles.spawnLightning(enemy.x, enemy.y, other.x, other.y, '#38bdf8');
                  this.particles.spawnExplosion(other.x, other.y, '#38bdf8', 4, 1.8);
                  if (other.hp <= 0) {
                    this.handleEnemyDeath(other);
                  }
                  zapCount++;
                  if (zapCount >= maxZaps) break;
                }
              }
            }
          }

          if (bullet.isVortex && this.vortices.length < 2 && this.armPerk('vortexHit', 8 * 60)) {
            this.vortices.push({ x: bullet.x, y: bullet.y, timer: 80, radius: 58 });
          }

          if (bullet.isSolarFlare && !bullet._burnSpawned) {
            bullet._burnSpawned = true;
            if (!this.fireZones) this.fireZones = [];
            this.fireZones.push({ x: bullet.x, y: bullet.y, radius: 55, timer: 120, dps: 8 });
            this.particles.spawnExplosion(bullet.x, bullet.y, '#ff9100', 10, 2.2);
          }

          if (bullet.isSplash) {
            sounds.playExplosion(true);
            const splashRad = bullet.splashRadius || 52;
            this.particles.spawnShockwave(bullet.x, bullet.y, '#ff3d00', splashRad > 80 ? 95 : 44);
            this.particles.spawnExplosion(bullet.x, bullet.y, '#ff9100', splashRad > 80 ? 22 : 14, splashRad > 80 ? 4.2 : 2.8);
            const splashMul = bullet.splashMul || 0.45;
            for (let other of this.enemies) {
              if (other !== enemy && !other.toRemove && other.hp > 0) {
                if (Math.hypot(other.x - bullet.x, other.y - bullet.y) < splashRad) {
                  this.applyBossPodDamage(other, bullet.damage * splashMul, bullet.x);
                  const splashApplied = this.applyCappedEnemyDamage(other, bullet.damage * splashMul);
                  this.recordWeaponDamage('laser', splashApplied);
                  other.hitFlash = 3;
                }
              }
            }
          }
          if (bullet.isPoison) {
            enemy.poisonTimer = bullet.poisonTime || 90;
            enemy.poisonDmg = Math.max(1.2, bullet.damage * (bullet.poisonMul || 0.35));
          }
          if (bullet.isHyperPlasma) {
            enemy.plasmaBurnTimer = bullet.plasmaBurnTimer || 100;
            enemy.plasmaBurnDmg = Math.max(2.4, bullet.damage * 0.45);
            this.particles.spawnExplosion(bullet.x, bullet.y, '#05ffa1', 4, 1.6);
          }

          if (bullet.isChronoSlug) {
            const boss = enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'));
            if (boss) enemy.slowTimer = Math.max(enemy.slowTimer || 0, 60);
            else enemy.freezeTimer = Math.max(enemy.freezeTimer || 0, 50);
            this.particles.spawnShockwave(bullet.x, bullet.y, '#ffd700', 70);
            for (let other of this.enemies) {
              if (other !== enemy && !other.toRemove && other.hp > 0 && Math.abs(other.x - bullet.x) < 38) {
                if (!other.isBoss && !(other.type && other.type.startsWith('boss'))) {
                  other.freezeTimer = Math.max(other.freezeTimer || 0, 45);
                  other.hitFlash = 2;
                }
              }
            }
          }
          if (bullet.isGravitySlug && !bullet._wellSpawned && this.vortices.length < 2 && this.armPerk('gravityWell', 28 * 60)) {
            bullet._wellSpawned = true;
            this.vortices.push({ x: bullet.x, y: bullet.y, timer: 70, radius: 54, isNovaVortex: true });
          }
          if (bullet.isLaneClear && !bullet._laneCleared) {
            bullet._laneCleared = true;
            for (let p = this.enemyProjectiles.length - 1; p >= 0; p--) {
              const ep = this.enemyProjectiles[p];
              const dx = ep.x - bullet.x;
              const dy = ep.y - bullet.y;
              if (dx * dx + dy * dy < 48 * 48) this.enemyProjectiles.splice(p, 1);
            }
          }

          if (bullet.isRailgun) {
            // Railgun: Hedefe çarptığında güçlü şok dalgası ve patlama yaratır, birimlerin içinden geçmez!
            this.particles.spawnShockwave(bullet.x, enemy.y, '#38bdf8', 36);
            this.particles.spawnExplosion(bullet.x, enemy.y, '#ffffff', 6, 1.8);
            this.playerBullets.splice(j, 1);
          } else if (bullet.piercing || bullet.isPiercing || (bullet.pierce && bullet.pierce > 0)) {
            if (!bullet.hitEnemies) bullet.hitEnemies = new Set();
            bullet.hitEnemies.add(enemy);
            bullet.penetrations = (bullet.penetrations || 0) + 1;
            const maxPen = bullet.pierce ? (bullet.pierce + 1) : 3;
            if (bullet.penetrations >= maxPen || enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'))) {
              this.playerBullets.splice(j, 1);
            }
          } else {
            this.playerBullets.splice(j, 1);
          }
          break;
        }
      }
    }

      // 2. Güdümlü Füze ile Çarpışma (Ekran dışı koruması: y >= 15)
      if (enemy.y >= 15) {
        for (let j = this.homingMissiles.length - 1; j >= 0; j--) {
          const missile = this.homingMissiles[j];
          if (missile.state && missile.state !== 'active') continue;
          const dist = Math.hypot(missile.x - enemy.x, missile.y - enemy.y);
          if (dist < enemy.radius + 8) {
            this.applyBossPodDamage(enemy, missile.damage, missile.x);
            const mApplied = this.applyCappedEnemyDamage(enemy, missile.damage);
            this.recordWeaponDamage('missiles', mApplied);
            enemy.hitFlash = 4;
            const isClusterMissile = missile.isCluster || this.player.evolutions.clusterMissiles;
            const mX = missile.x;
            const mY = missile.y;

            if (isClusterMissile) {
              sounds.playNuke();
              this.screenShake = 3.5;
              this.particles.spawnShockwave(mX, mY, '#ff3d00', 80);
              for (let p = this.enemyProjectiles.length - 1; p >= 0; p--) {
                const ep = this.enemyProjectiles[p];
                const epDx = ep.x - mX;
                const epDy = ep.y - mY;
                if (epDx * epDx + epDy * epDy < 54 * 54) {
                  this.particles.spawnExplosion(ep.x, ep.y, '#ff3d00', 2, 1.0);
                  this.enemyProjectiles.splice(p, 1);
                }
              }
              const clusterDmg = (22 + (this.player.upgrades.missiles || 4) * 5) * (this.player.damageMultiplier || 1.0);
              for (let other of this.enemies) {
                if (other !== enemy && other.hp > 0 && !other.toRemove) {
                  const oDx = other.x - mX;
                  const oDy = other.y - mY;
                  if (oDx * oDx + oDy * oDy < 80 * 80) {
                    this.applyBossPodDamage(other, clusterDmg, mX);
                    const cApplied = this.applyCappedEnemyDamage(other, clusterDmg);
                    this.recordWeaponDamage('missiles', cApplied);
                    this.particles.spawnExplosion(other.x, other.y, '#ff5500', 3, 1.8);
                    if (other.hp <= 0) {
                      this.handleEnemyDeath(other);
                    }
                  }
                }
              }
            } else {
              // Standart Güdümlü Füze Patlama Yarıçapı & Mermi Buharlaştırma (Tatmin edici alan hasarı)
              this.particles.spawnExplosion(mX, mY, '#ff5500', 5, 2.4);
              this.particles.spawnShockwave(mX, mY, '#ff7700', 46);
              this.screenShake = 2;
              sounds.playExplosion(false);

              for (let p = this.enemyProjectiles.length - 1; p >= 0; p--) {
                const ep = this.enemyProjectiles[p];
                const epDx = ep.x - mX;
                const epDy = ep.y - mY;
                if (epDx * epDx + epDy * epDy < 36 * 36) {
                  this.particles.spawnExplosion(ep.x, ep.y, '#ffbe0b', 2, 0.8);
                  this.enemyProjectiles.splice(p, 1);
                }
              }

              const splashDmg = missile.damage * 0.75;
              for (let other of this.enemies) {
                if (other !== enemy && other.hp > 0 && !other.toRemove) {
                  const oDx = other.x - mX;
                  const oDy = other.y - mY;
                  if (oDx * oDx + oDy * oDy < 46 * 46) {
                    this.applyBossPodDamage(other, splashDmg, mX);
                    const sApplied = this.applyCappedEnemyDamage(other, splashDmg);
                    this.recordWeaponDamage('missiles', sApplied);
                    this.particles.spawnExplosion(other.x, other.y, '#ff5500', 2, 1.3);
                    if (other.hp <= 0) {
                      this.handleEnemyDeath(other);
                    }
                  }
                }
              }
            }
            this.homingMissiles.splice(j, 1);
          break;
        }
      }
    }

      // 3. Koruyucu Drone Çarpışması & Drone Lazer Ağı
      if (this.player.upgrades.drones > 0) {
        const droneCount = this.player.upgrades.drones;
        const isBastion = this.player.evolutions && this.player.evolutions.nanoBastion;
        const orbitRadius = isBastion ? 85 : 68;
        const droneDmg = (isBastion ? 2.5 : 1.2) * (this.player.damageMultiplier || 1.0) * dt;
        for (let d = 0; d < droneCount; d++) {
          const angle = this.player.droneAngle + (d * (Math.PI * 2 / droneCount));
          const droneX = this.player.x + Math.cos(angle) * orbitRadius;
          const droneY = this.player.y + Math.sin(angle) * orbitRadius;
          const dist = Math.hypot(droneX - enemy.x, droneY - enemy.y);
          if (dist < enemy.radius + 16) {
            const dApplied = this.applyCappedEnemyDamage(enemy, droneDmg);
            this.recordWeaponDamage('drones', dApplied);
            this.particles.spawnExplosion(droneX, droneY, isBastion ? '#00f0ff' : '#05ffa1', 2, 1.2);
          }
        }

        // Dronelar arası dönen Lazer Ağı (Laser Net)
        if (droneCount >= 2) {
          for (let d = 0; d < droneCount; d++) {
            const a1 = this.player.droneAngle + (d * (Math.PI * 2 / droneCount));
            const a2 = this.player.droneAngle + (((d + 1) % droneCount) * (Math.PI * 2 / droneCount));
            const x1 = this.player.x + Math.cos(a1) * orbitRadius;
            const y1 = this.player.y + Math.sin(a1) * orbitRadius;
            const x2 = this.player.x + Math.cos(a2) * orbitRadius;
            const y2 = this.player.y + Math.sin(a2) * orbitRadius;

            const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
            let t = ((enemy.x - x1) * (x2 - x1) + (enemy.y - y1) * (y2 - y1)) / l2;
            t = Math.max(0, Math.min(1, t));
            const closeX = x1 + t * (x2 - x1);
            const closeY = y1 + t * (y2 - y1);
            if (Math.hypot(enemy.x - closeX, enemy.y - closeY) < enemy.radius + 6) {
              const netApplied = this.applyCappedEnemyDamage(enemy, (isBastion ? 0.8 : 0.4) * (this.player.damageMultiplier || 1.0) * dt, false);
              this.recordWeaponDamage('drones', netApplied);
              if (Math.random() < 0.25) {
                this.particles.spawnExplosion(closeX, closeY, '#05ffa1', 2, 1);
              }
            }
          }
        }
      }

      // 4. Oyuncu ile Çarpışma / Yakın Teğet (Graze)
      const isThisBoss = enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'));
      const playerDist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
      if (playerDist < enemy.radius + this.player.radius) {
        const lvlCfg = this.getLevelConfig(this.selectedLevel);
        const dmgMult = this.currentMode === 'classic' ? (lvlCfg.enemyDmgMult || 1.0) : 1.0;
        const diffScale = this.getDifficultyScale ? this.getDifficultyScale() : 1.0;
        const timeDmgScale = Math.max(1.0, Math.pow(diffScale, 0.55));
        let dmg = isThisBoss ? 42 : (enemy.radius > 20 ? 24 : (enemy.type === 'asteroid_s' || enemy.type === 'escort_fighter' ? 8 : 16));
        if (this.player.level <= 2 && this.selectedLevel === 1) dmg = Math.round(dmg * 0.75);
        dmg = Math.round(dmg * dmgMult * timeDmgScale);
        const wasInvulnerable = (this.player.phaseTimer > 0 || this.player.invulnerableTimer > 0);
        const hitSource = isThisBoss ? (enemy.type || 'boss') : (enemy.type || (enemy.isAsteroid ? 'asteroid' : 'enemy'));
        this.takeDamage(dmg, enemy.x, enemy.y, hitSource);
        if (!isThisBoss && !enemy.isFleetCommander) {
          enemy.toRemove = true;
        } else if (!wasInvulnerable) {
          this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 30);
        }
      } else if (!enemy.grazed && playerDist < enemy.radius + this.player.radius + 20 + (this.hasEquippedAugment('warp_thruster') ? 15 : 0) + ((this.masteryTree && this.masteryTree.defense_graze) ? this.masteryTree.defense_graze * 4 : 0)) {
        // 5. YAKIN TEĞET (GRAZE): Düşman veya Asteroit sıyırma
        enemy.grazed = true;
        this.triggerGraze(enemy.x, enemy.y);
      }

      // 5. Ekranın Altına Kaçan Düşmanlar (Gezegen Savunma Hattı / Bariyer)
      if (enemy.y >= this.height - 10 && !enemy.barrierHit && !isThisBoss && enemy.type !== 'escort_fighter' && !enemy.isSwarmer && enemy.type !== 'cosmic_swarmer' && !enemy.isIndestructible) {
        enemy.barrierHit = true;
        this.handleEnemyEscaped(enemy);
      }

      // Düşman Öldü mü?
      if (enemy.hp <= 0) {
        this.handleEnemyDeath(enemy);
        if (!enemy._ballooning) {
          if (enemy.isSwarmer || enemy.type === 'cosmic_swarmer') swarmerPool.release(enemy);
          this.enemies.splice(i, 1);
        }
      } else if (enemy.toRemove) {
        if (enemy.isSwarmer || enemy.type === 'cosmic_swarmer') swarmerPool.release(enemy);
        this.enemies.splice(i, 1);
      }
    }

    // İkili Lazer Bağı Dronları (Tether Drone) Çarpışma Kontrolü
    this.checkTetherCollisions(dt);

    // Mor Kozmik Domino Patlama Kuyruğu (Minecraft TNT tarzı seri zincirleme reaksiyon)
    if (this.dominoQueue && this.dominoQueue.length > 0) {
      for (let i = this.dominoQueue.length - 1; i >= 0; i--) {
        const dItem = this.dominoQueue[i];
        dItem.delayTimer -= dt;
        if (dItem.delayTimer <= 0) {
          this.executeDominoExplosion(dItem);
          this.dominoQueue.splice(i, 1);
        }
      }
    }

    // Savrulan mermiler düşmanlara hasar verir
    for (let proj of this.enemyProjectiles) {
      if (!proj.isDeflected || proj.toRemove) continue;
      for (let enemy of this.enemies) {
        if (enemy.toRemove) continue;
        const dd = Math.hypot(proj.x - enemy.x, proj.y - enemy.y);
        if (dd < enemy.radius + proj.radius) {
          this.applyCappedEnemyDamage(enemy, 12);
          enemy.hitFlash = 4;
          proj.toRemove = true;
          this.particles.spawnExplosion(enemy.x, enemy.y, '#00f0ff', 6, 2.5);
          break;
        }
      }
    }

    // Düşman Mermilerini Sınırla ve Güncelle (Mermilerin hareket etmesi için p.update çağrılır!)
    if (!this.enemyProjectiles) this.enemyProjectiles = [];
    if (this.enemyProjectiles.length > 85) {
      this.enemyProjectiles.splice(0, this.enemyProjectiles.length - 85);
    }
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = this.enemyProjectiles[i];
      if (!p) continue;
      p.update(this.width, this.height, dt);
      if (p.toRemove) {
        this.enemyProjectiles.splice(i, 1);
        continue;
      }
      // Orbital Bastion Plazma Bariyeri (Mermileri Buharlaştırır)
      if (this.player.evolutions && this.player.evolutions.nanoBastion) {
        if (Math.hypot(this.player.x - p.x, this.player.y - p.y) < 85) {
          this.particles.spawnExplosion(p.x, p.y, '#05ffa1', 4, 1.4);
          p.toRemove = true;
          this.enemyProjectiles.splice(i, 1);
          continue;
        }
      }

      // Koruyucu Drone mermiyi silebilir
      if (this.player.upgrades.drones > 0) {
        const droneCount = this.player.upgrades.drones;
        const orbitRadius = this.player.evolutions.nanoBastion ? 85 : 68;
        let destroyed = false;
        for (let d = 0; d < droneCount; d++) {
          const angle = this.player.droneAngle + (d * (Math.PI * 2 / droneCount));
          const droneX = this.player.x + Math.cos(angle) * orbitRadius;
          const droneY = this.player.y + Math.sin(angle) * orbitRadius;
          if (Math.hypot(droneX - p.x, droneY - p.y) < 16) {
            this.particles.spawnExplosion(p.x, p.y, '#05ffa1', 5, 2);
            p.toRemove = true;
            destroyed = true;
            break;
          }
        }
        if (destroyed) {
          this.enemyProjectiles.splice(i, 1);
          continue;
        }
      }

      // Oyuncuya Çarpma / Yakın Teğet (Graze)
      const dist = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (dist < p.radius + this.player.radius) {
        const lvlCfg = this.getLevelConfig(this.selectedLevel);
        const dmgMult = this.currentMode === 'classic' ? (lvlCfg.enemyDmgMult || 1.0) : 1.0;
        const diffScale = this.getDifficultyScale ? this.getDifficultyScale() : 1.0;
        const timeDmgScale = Math.max(1.0, Math.pow(diffScale, 0.55));
        const pDmg = Math.round(18 * dmgMult * timeDmgScale);
        this.takeDamage(pDmg, p.x, p.y, p.sourceType || 'projectile');
        this.particles.spawnExplosion(p.x, p.y, '#ff0055', 6, 2);
        p.toRemove = true;
      } else if (!p.grazed && dist < p.radius + this.player.radius + 18 + (this.hasEquippedAugment('warp_thruster') ? 15 : 0) + ((this.masteryTree && this.masteryTree.defense_graze) ? this.masteryTree.defense_graze * 4 : 0)) {
        // 5. YAKIN TEĞET (GRAZE): Mermi sıyırma
        p.grazed = true;
        this.triggerGraze(p.x, p.y);
      }

      if (p.toRemove) {
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  triggerGraze(sourceX, sourceY) {
    sounds.playGraze();

    // Eklenti: Kinetik Sıyırma Bobini (0.8 sn 2x ana silah hasarı)
    if (this.hasEquippedAugment('kinetic_graze_coil')) {
      this.grazeDoubleDamageTimer = 48;
    }

    // Eklenti: Faz Kaydırıcı (Her 5 sıyırmada 0.8 sn hasarsız kuantum fazı)
    if (this.hasEquippedAugment('defensive_phase_shifter') && this.player) {
      this.player.grazePhaseCounter = (this.player.grazePhaseCounter || 0) + 1;
      if (this.player.grazePhaseCounter >= 5) {
        this.player.grazePhaseCounter = 0;
        this.player.phaseTimer = 48;
        if (this.particles) this.particles.spawnFloatingText(this.player.x, this.player.y - 30, '[FAZ KALKANI]', '#a855f7', 14);
      }
    }

    // Kozmik Eser: Sıyırma Mayınları (Graze Mines)
    if (this.player.activeRelics && this.player.activeRelics.graze_mines) {
      this.spawnGrazeMines(this.player.x, this.player.y);
    }

    // Savunma Dalgası: Sıyırma Kalkanı (defense_graze)
    if (this.masteryTree && (this.masteryTree.defense_graze || 0) > 0) {
      const shieldRegen = this.masteryTree.defense_graze * 3;
      if (this.player.shield < this.player.maxShield) {
        this.player.shield = Math.min(this.player.maxShield, this.player.shield + shieldRegen);
        if (this.particles) {
          this.particles.spawnFloatingText(this.player.x, this.player.y - 25, `+${shieldRegen} SHIELD`, '#00f0ff', 12);
        }
      }
    }
    vibrate.light();

    this.screenShake = Math.max(this.screenShake || 0, 3.5);
    this.grazePulse = 1.0;

    if (this.pilotStats) {
      this.pilotStats.totalGraze = (this.pilotStats.totalGraze || 0) + 1;
    }

    // Yakın teğet geçişinde bonus Overdrive şarjı, XP ve Adrenalin
    const chargeBonus = 5.0 * (this.player.reactorChargeMult || 1.0);
    if (!this.player.isFever) {
      this.player.feverCharge = Math.min(100, (this.player.feverCharge || 0) + chargeBonus);
    }
    const xpMult = 1 + ((this.masteryTree && this.masteryTree.xpBonus) ? this.masteryTree.xpBonus * 0.08 : 0);
    this.player.xp += 0.3 * xpMult;
    if (this.player.xp >= this.player.nextXp) this.checkLevelUp();
    this.player.score += 45;
    // 2 sn Adrenalin Patlaması (+%25 seri ateş hızı)
    this.player.adrenalineTimer = this.currentSkinId === 'cyberpunk' ? 120 : 80;
    if (this.particles && this.particles.spawnGrazeSparks) {
      this.particles.spawnGrazeSparks(sourceX || this.player.x, sourceY || this.player.y);
    }
    // 0.8 saniyelik aralıkla sınırlandırılmış dinamik sıyırma bildirimi
    const now = this.gameTime || 0;
    if (now - (this._lastGrazeCalloutTime || 0) >= 0.8) {
      this._lastGrazeCalloutTime = now;
      this.particles.spawnFloatingText(this.player.x, this.player.y - 45, t('graze_callout'), '#00f0ff', 16);
    }
    this.updateHUD();
  }

  // Mor Asteroid Domino Zincirleme Patlama Tetikleyicisi (Boss ve Filo gemilerini tek atarak öldürmez!)
  triggerPurpleDominoCascade(sourceEnemy) {
    const originX = sourceEnemy.x;
    const originY = sourceEnemy.y;

    // Ekranda görünen aktif normal düşmanlar & asteroitler (Boss ve Filo Komutanları hariç)
    const candidates = [];
    for (let other of this.enemies) {
      if (other !== sourceEnemy && !other.toRemove && other.hp > 0 && !other.isBoss && !(other.type && other.type.startsWith('boss')) && !other.isFleetMember && !other.isIndestructible && other.y >= -40 && other.y <= this.height + 40) {
        const d = Math.hypot(other.x - originX, other.y - originY);
        candidates.push({ enemy: other, dist: d });
      }
    }

    // Kendine en yakın olandan en uzağa doğru sırala
    candidates.sort((a, b) => a.dist - b.dist);

    if (candidates.length === 0) return;

    // Her adayı zincirleme patlama için işaretle (hızlı titreme & akkor mor parıltı)
    for (const c of candidates) {
      c.enemy.isPrimedForDomino = true;
    }

    // Minecraft TNT gibi ama çok daha seri, doyurucu kademeli domino zinciri (~36ms aralık)
    let lastX = originX;
    let lastY = originY;
    candidates.forEach((c, idx) => {
      this.dominoQueue.push({
        target: c.enemy,
        fromX: lastX,
        fromY: lastY,
        targetX: c.enemy.x,
        targetY: c.enemy.y,
        delayTimer: (idx + 1) * 2.2,
        radius: c.enemy.radius || 20,
        score: c.enemy.score || 35
      });
      lastX = c.enemy.x;
      lastY = c.enemy.y;
    });
  }

  executeDominoExplosion(item) {
    const tx = (item.target && !item.target.toRemove) ? item.target.x : item.targetX;
    const ty = (item.target && !item.target.toRemove) ? item.target.y : item.targetY;

    // 1. Önceki patlama merkezinden bu hedefe mor enerji yıldırımı
    if (this.particles && this.particles.spawnLightning) {
      this.particles.spawnLightning(item.fromX, item.fromY, tx, ty, '#e879f9', 5);
    }

    // 2. Mor şok dalgası ve parçalanma patlaması
    this.particles.spawnShockwave(tx, ty, '#c084fc', 85);
    this.particles.spawnExplosion(tx, ty, '#e879f9', 18, 3.2);
    this.particles.spawnAsteroidBreakAnimation(tx, ty, item.radius || 20, true, 'purple');

    // 3. Vurucu ses ve mikro ekran sarsıntısı
    sounds.playCritHit();
    this.screenShake = Math.max(this.screenShake, 5);
    if (typeof vibrate !== 'undefined' && vibrate.light) {
      vibrate.light();
    }

    // 4. Hedefi öldür ve puan/kristal ver (Boss ve Filo gemileri korunur)
    if (item.target && !item.target.toRemove && item.target.hp > 0 && !item.target.isBoss && !(item.target.type && item.target.type.startsWith('boss')) && !item.target.isFleetMember) {
      item.target.isDominoChained = true;
      item.target.hp = 0;
      this.handleEnemyDeath(item.target);
      if (!item.target._ballooning) {
        item.target.toRemove = true;
        const idx = this.enemies.indexOf(item.target);
        if (idx !== -1) this.enemies.splice(idx, 1);
      }
    }

    // Mini kristal ganimeti
    this.gems.push(new Gem(tx, ty, 1));
  }

  handleEnemyDeath(enemy) {
    if (!enemy || enemy._deathHandled) return;
    if (enemy.isSwarmer) enemy._balloonDone = true;
    if (!enemy._balloonDone && !enemy.isIndestructible) {
      if (!enemy._ballooning) {
        enemy._ballooning = true;
        enemy.balloonT = 0;
        enemy.hp = 0;
        enemy.hitFlash = 5;
      }
      return;
    }
    enemy._deathHandled = true;
    enemy.toRemove = true;
    const isThisBoss = enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'));
    if (isThisBoss) {
      this.bossesDefeated = (this.bossesDefeated || 0) + 1;
      this.checkAugmentBlueprintDrop('boss');
    } else if (enemy.isElite || enemy.type === 'elite_scout') {
      this.elitesKilled = (this.elitesKilled || 0) + 1;
      this.checkAugmentBlueprintDrop('elite');
    }
    sounds.playExplosion(isThisBoss || enemy.type === 'asteroid_l');
    vibrate.medium();

    // Eklenti: Kanlı Hasatçı (Her 25 imhada +4 HP onar)
    if (this.hasEquippedAugment('blood_harvester') && this.player) {
      this.player.killHarvestCounter = (this.player.killHarvestCounter || 0) + 1;
      if (this.player.killHarvestCounter >= 25) {
        this.player.killHarvestCounter = 0;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 4);
        if (this.particles) this.particles.spawnFloatingText(this.player.x, this.player.y - 28, '+4 HP [HASAT]', '#05ffa1', 13);
      }
    }

    // Kombo Sistemi (Sessiz ve pürüzsüz akış - ekranda yazı kalabalığı yaratmaz!)
    this.comboCount = Math.min(250, this.comboCount + 1);
    this.comboTimer = 90; // ~1.5 sn kombo süresi (daha rahat zincir)
    if (this.comboCount > 1) {
      sounds.playComboStreak(this.comboCount);
    }
    const comboMult = 1 + (this.comboCount - 1) * 0.12;
    
    const points = Math.round(enemy.score * (this.currentMode === 'storm' ? comboMult * 1.25 : comboMult));
    if (this.particles.floatingTexts.length < 10) {
      this.particles.spawnFloatingText(enemy.x, enemy.y - 6, `+${points}`, this.comboCount >= 10 ? '#ffd700' : '#ffffff', this.comboCount >= 10 ? 14 : 11);
    }
    
    if (this.comboCount > 1 && this.comboCount % 5 === 0) {
      this.screenShake = Math.min(5, this.comboCount * 0.25);
      sounds.playLevelUp();
    }

    // Kombo Kademeleri & Killstreak Şok Dalgaları
    if (this.comboCount === 10) {
      this.particles.spawnFloatingText(this.width / 2, this.height * 0.25, '[COMBO 10X] ULTRA!', '#00f0ff', 16);
    } else if (this.comboCount === 20) {
      this.particles.spawnFloatingText(this.width / 2, this.height * 0.25, '[COMBO 20X] MEGA!', '#ffbe0b', 18);
    } else if (this.comboCount === 25) {
      this.particles.spawnShockwave(this.width / 2, this.height * 0.45, '#00f0ff', 360);
      this.screenShake = 6;
      sounds.playPowerup();
      this.particles.spawnFloatingText(this.width / 2, this.height * 0.25, '[COMBO 25X] UNSTOPPABLE!', '#00f0ff', 22);
    } else if (this.comboCount === 30) {
      this.particles.spawnFloatingText(this.width / 2, this.height * 0.25, '[COMBO 30X] RAMPAGE!', '#ff0077', 18);
    } else if (this.comboCount === 40) {
      this.particles.spawnFloatingText(this.width / 2, this.height * 0.25, t('float_combo_40') || '[COMBO 40X] DOMINATING!', '#a855f7', 20);
    } else if (this.comboCount === 50) {
      this.particles.spawnShockwave(this.width / 2, this.height * 0.45, '#ffd700', 420);
      this.screenShake = 8;
      sounds.playEvolution();
      this.particles.spawnFloatingText(this.width / 2, this.height * 0.25, '[COMBO 50X] GODLIKE!', '#ffd700', 24);
    } else if (this.comboCount === 100) {
      this.particles.spawnShockwave(this.width / 2, this.height * 0.45, '#ff0055', 460);
      this.screenShake = 10;
      sounds.playEvolution();
      this.particles.spawnFloatingText(this.width / 2, this.height * 0.25, '[COMBO 100X] HYPER-FEVER OVERDRIVE!', '#ff0055', 26);
    } else if (this.comboCount === 150) {
      this.particles.spawnShockwave(this.width / 2, this.height * 0.45, '#bf5af2', 500);
      this.screenShake = 12;
      sounds.playEvolution();
      this.particles.spawnFloatingText(this.width / 2, this.height * 0.25, '[COMBO 150X] LIGHTSPEED CHAIN!', '#bf5af2', 28);
    } else if (this.comboCount === 200) {
      this.particles.spawnShockwave(this.width / 2, this.height * 0.45, '#ffbe0b', 540);
      this.screenShake = 14;
      sounds.playEvolution();
      this.particles.spawnFloatingText(this.width / 2, this.height * 0.25, '[COMBO 200X] APEX ASCENDANT!', '#ffbe0b', 30);
    } else if (this.comboCount === 250) {
      this.particles.spawnShockwave(this.width / 2, this.height * 0.45, '#00f0ff', 600);
      this.screenShake = 16;
      sounds.playEvolution();
      this.particles.spawnFloatingText(this.width / 2, this.height * 0.25, '[COMBO 250X] SINGULARITY TRANSCENDENCE!', '#00f0ff', 32);
    }
    
    // Kombo XP Bonusu: 15+ komboda her 5 adımda ekstra XP
    if (this.comboCount >= 15 && this.comboCount % 5 === 0) {
      const xpMult = 1 + ((this.masteryTree && this.masteryTree.xpBonus) ? this.masteryTree.xpBonus * 0.08 : 0);
      this.player.xp += 2 * xpMult;
      if (this.player.xp >= this.player.nextXp) this.checkLevelUp();
    }

    this.player.score += points;

    // Mini Görev İlerlemesi (Öldürme ve Kombo)
    this.updateMiniQuestProgress('kill', 1);
    this.updateMiniQuestProgress('combo', this.comboCount, true);

    // Kriyojenik Buz Kırılması (Cryo Shatter)
    if (this.player.evolutions && this.player.evolutions.cryoBlaster && enemy.frozen > 0) {
      sounds.playFreeze();
      this.particles.spawnShockwave(enemy.x, enemy.y, '#38bdf8', 115);
      for (let other of this.enemies) {
        if (other !== enemy && other.hp > 0 && !other.toRemove && Math.hypot(other.x - enemy.x, other.y - enemy.y) < 95) {
          const applied = this.applyCappedEnemyDamage(other, 22 * (this.player.damageMultiplier || 1.0));
          this.recordWeaponDamage('laser', applied);
          other.frozen = Math.min(120, (other.frozen || 0) + 40);
          this.particles.spawnExplosion(other.x, other.y, '#38bdf8', 5, 1.5);
          if (other.hp <= 0) {
            this.handleEnemyDeath(other);
          }
        }
      }
    }

    // Rekor Kırma Kontrolü & Canlı Bildirim
    const currentBest = this.highScores[this.currentMode] || 0;
    if (this.player.score > currentBest) {
      if (currentBest > 0 && !this.isNewRecordSet) {
        this.isNewRecordSet = true;
        if (recordBadge) recordBadge.classList.remove('hidden');
        sounds.playLevelUp();
        vibrate.success();
      }
      this.highScores[this.currentMode] = this.player.score;
      localStorage.setItem(`neon_high_score_${this.currentMode}`, this.player.score.toString());
      localStorage.setItem('neon_space_high_score', this.highScores['classic'].toString());
    }

    this.screenShake = isThisBoss ? 24 : 5;
    this.particles.spawnExplosion(enemy.x, enemy.y, '#ffffff', isThisBoss ? 10 : 6, 3.2);
    this.particles.spawnExplosion(enemy.x, enemy.y, enemy.color, isThisBoss ? 45 : 14, 4.2);
    this.particles.spawnShockwave(enemy.x, enemy.y, '#ffffff', isThisBoss ? 90 : Math.max(26, (enemy.radius || 12) * 2.4));
    this.particles.spawnDebris(enemy.x, enemy.y, enemy.color || '#ff0055', enemy.isBoss ? 18 : 6);

    // Boss ölümünde epik sinematik efektler & art arda patlamalar
    if (isThisBoss) {
      this.bossArenaActive = false;
      if (enemy.isBoss) {
        this.screenShake = Math.max(this.screenShake, 18);
      }
      this.slowMoTimer = 65; // ~1.1sn epik ağır çekim
      this.whiteFlash = 0.9;
      this.particles.triggerHitstop(8);
      this.particles.triggerFlash('#ffffff', 0.85);
      this.particles.triggerChromatic(24);
      this.particles.spawnShockwave(enemy.x, enemy.y, enemy.color || '#ff0055', 320);
      this.particles.spawnShockwave(enemy.x, enemy.y, '#ffbe0b', 240);
      this.particles.spawnShockwave(enemy.x, enemy.y, '#00f0ff', 180);
      this.playDealtStage(11, enemy.x, enemy.y, enemy.color || '#ff0055');
      if (!this._pendingVictory && this.openingSwarmPhase <= 0) {
        this.spawnOpeningMeteorCluster(this.wave, true, Math.min(9, Math.floor((this.gameTime || 0) / 36)));
      }

      // Boss gövdesinde kademeli artçı patlama fırtınası
      const bossDeathX = enemy.x;
      const bossDeathY = enemy.y;
      for (let s = 1; s <= 5; s++) {
        setTimeout(() => {
          if (!this.particles || (this.state !== 'PLAYING' && !this._pendingVictory)) return;
          const ox = bossDeathX + (Math.random() * 90 - 45);
          const oy = bossDeathY + (Math.random() * 90 - 45);
          this.particles.spawnExplosion(ox, oy, '#ff0077', 16, 4);
          this.particles.spawnExplosion(ox, oy, '#ffbe0b', 12, 3);
          this.particles.spawnShockwave(ox, oy, '#00f0ff', 160);
          sounds.playExplosion(true);
        }, s * 130);
      }
    }

    // Normal düşman öldürmede takılma/kasma olmaması için hit-stop ve slowMo kaldırıldı

    // Bomba Asteroit Alan Patlaması & Kademeli Zincirleme Reaksiyon
    if (enemy.type === 'asteroid_bomb') {
      const isOpener = enemy.isOpeningCluster || enemy.isCoreBomb;
      sounds.playExplosion(true);
      if (isOpener) {
        this.hitStopTimer = 4;
        this.screenShake = 16;
        if (sounds.playJackpot) sounds.playJackpot();
        if (this.player) {
          // Açılış kancası: Tüm parçalanan meteorların kristallerini ve XP'sini oyuncuya doğru vakumla çeker!
          this.player.vacuumTimer = Math.max(this.player.vacuumTimer || 0, 240);
        }
      } else {
        this.screenShake = 8;
      }
      // Açılış kümesinde tüm hilal kuşağını kapsayan tatmin edici domino patlaması
      const blastRadius = isOpener ? 175 : 85;
      const blastDamage = isOpener ? 65 : 25;
      this.particles.spawnShockwave(enemy.x, enemy.y, '#ff0055', isOpener ? 160 : 90);
      this.particles.spawnExplosion(enemy.x, enemy.y, '#ff3d00', isOpener ? 40 : 24, isOpener ? 4.8 : 3.5);

      // Yalnızca yakın çevresindeki düşman ve taşlara kademeli patlama
      const bombX = enemy.x;
      const bombY = enemy.y;

      for (let other of this.enemies) {
        if (other !== enemy && !other.toRemove && other.hp > 0) {
          const d = Math.hypot(other.x - bombX, other.y - bombY);
          if (d < blastRadius) {
            // Şok dalgası varış süresine göre kademeli gecikme (2 ila 8 kare)
            const delayFrames = Math.max(2, Math.min(8, Math.floor(d * 0.05)));
            other.delayedBombBlast = {
              timer: delayFrames,
              damage: blastDamage,
              fromX: bombX,
              fromY: bombY
            };
            other.hitFlash = Math.max(other.hitFlash || 0, 8);
          }
        }
      }
      this.updateMissionProgress('detonate_bomb', 1);
      if (this.pilotStats) {
        this.pilotStats.bombAsteroidsDestroyed = (this.pilotStats.bombAsteroidsDestroyed || 0) + 1;
      }
    } else if (enemy.type === 'asteroid_purple') {
      // Mor Kozmik Domino Asteroidi: Minecraft TNT mantığıyla en yakından en uzağa sırayla patlatır
      sounds.playNuke();
      sounds.playExplosion(true);
      this.screenShake = 14;
      this.particles.spawnShockwave(enemy.x, enemy.y, '#c084fc', 180);
      this.particles.spawnExplosion(enemy.x, enemy.y, '#e879f9', 36, 4.5);

      if (!enemy.isDominoChained) {
        this.triggerPurpleDominoCascade(enemy);
      }
      this.updateMissionProgress('detonate_bomb', 1);
      if (this.pilotStats) {
        this.pilotStats.bombAsteroidsDestroyed = (this.pilotStats.bombAsteroidsDestroyed || 0) + 1;
      }
    } else if (enemy.type === 'volatile_asteroid' || enemy.isVolatile) {
      sounds.playExplosion(true);
      this.screenShake = 10;
      this.particles.spawnShockwave(enemy.x, enemy.y, '#c084fc', 150);
      this.particles.spawnExplosion(enemy.x, enemy.y, '#c084fc', 28, 4);

      // Yakındaki tüm düşmanlara 40 EMP hasarı!
      for (let other of this.enemies) {
        if (other !== enemy && !other.toRemove && other.hp > 0) {
          const d = Math.hypot(other.x - enemy.x, other.y - enemy.y);
          if (d < 130) {
            this.applyCappedEnemyDamage(other, 40);
            this.particles.spawnExplosion(other.x, other.y, '#c084fc', 8, 2);
            if (other.hp <= 0) {
              this.handleEnemyDeath(other);
            }
          }
        }
      }
      enemy._droppedHazardGem = true;
      const val = Math.max(3, Math.round(3 * this.getProgressionXpMultiplier()));
      this.gems.push(new Gem(enemy.x, enemy.y, val));
    } else if (enemy.type === 'asteroid_vortex' || enemy.isVortexHazard) {
      sounds.playBomb();
      this.screenShake = 11;
      this.particles.spawnShockwave(enemy.x, enemy.y, '#9333ea', 145);
      this.particles.spawnExplosion(enemy.x, enemy.y, '#c084fc', 28, 4.2);

      // Kuantum Girdap Çöküşü: Çevredeki düşmanları içine çekip 45 hasar verir
      for (let other of this.enemies) {
        if (other !== enemy && !other.toRemove && other.hp > 0) {
          const d = Math.hypot(other.x - enemy.x, other.y - enemy.y);
          if (d < 145) {
            if (!other.isBoss && !(other.type && other.type.startsWith('boss'))) {
              other.x += (enemy.x - other.x) * 0.4;
              other.y += (enemy.y - other.y) * 0.4;
            }
            this.applyCappedEnemyDamage(other, 45);
            this.particles.spawnExplosion(other.x, other.y, '#c084fc', 6, 2);
          }
        }
      }
      enemy._droppedHazardGem = true;
      const vVal = Math.max(3, Math.round(3 * this.getProgressionXpMultiplier()));
      this.gems.push(new Gem(enemy.x, enemy.y, vVal));
    } else if (enemy.type === 'asteroid_cryo' || enemy.isCryoHazard) {
      sounds.playFreeze();
      this.screenShake = 8;
      this.particles.spawnShockwave(enemy.x, enemy.y, '#38bdf8', 115);
      this.particles.spawnExplosion(enemy.x, enemy.y, '#e0f2fe', 22, 3.2);

      // Yakındaki oyuncuyu 1.2 sn dondurur ve yavaşlatır!
      if (Math.hypot(this.player.x - enemy.x, this.player.y - enemy.y) < 115) {
        this.player.cryoSlowTimer = 75;
        if (typeof vibrate !== 'undefined' && vibrate.medium) vibrate.medium();
      }
      // Düşmanları dondurur
      for (let other of this.enemies) {
        if (other !== enemy && !other.toRemove && other.hp > 0) {
          if (Math.hypot(other.x - enemy.x, other.y - enemy.y) < 115) {
            other.frozen = 75;
          }
        }
      }
      enemy._droppedHazardGem = true;
      const cVal = Math.max(2, Math.round(2.5 * this.getProgressionXpMultiplier()));
      this.gems.push(new Gem(enemy.x, enemy.y, cVal));
    } else if (enemy.type === 'asteroid_geode' || enemy.isGeode) {
      sounds.playJackpot();
      this.screenShake = 10;
      this.particles.spawnShockwave(enemy.x, enemy.y, '#05ffa1', 130);
      this.particles.spawnExplosion(enemy.x, enemy.y, '#05ffa1', 26, 3.8);

      // Zümrüt Geod Bonusu: 8 adet zengin XP kristali saçar!
      enemy._droppedHazardGem = true;
      const gVal = Math.max(2, Math.round(2 * this.getProgressionXpMultiplier()));
      for (let g = 0; g < 8; g++) {
        const ox = (Math.random() - 0.5) * 36;
        const oy = (Math.random() - 0.5) * 36;
        this.gems.push(new Gem(enemy.x + ox, enemy.y + oy, gVal));
      }
    }

    // Görev İlerlemesi & Pilot İstatistikleri (Düşmanlar, Asteroitler & Boss & Kombo)
    const isAsteroid = enemy.type && enemy.type.startsWith('asteroid');
    if (this.pilotStats) {
      if (!isAsteroid) {
        this.pilotStats.totalKills = (this.pilotStats.totalKills || 0) + 1;
      }
    }

    if (isAsteroid) {
      this.updateMissionProgress('kill_asteroids', 1);
      if (this.pilotStats) this.pilotStats.asteroidsDestroyed = (this.pilotStats.asteroidsDestroyed || 0) + 1;
      const isBombType = enemy.type === 'asteroid_bomb' || enemy.type === 'asteroid_purple' || enemy.type === 'volatile_asteroid' || enemy.isVolatile || enemy.type === 'asteroid_vortex';
      this.particles.spawnAsteroidBreakAnimation(
        enemy.x,
        enemy.y,
        enemy.radius || 20,
        isBombType,
        enemy.type === 'asteroid_purple' ? 'purple' : null
      );
    }
    if (this.comboCount >= 10) {
      this.updateMissionProgress('reach_combo', this.comboCount, true);
    }
    if (this.pilotStats) {
      this.pilotStats.maxCombo = Math.max(this.pilotStats.maxCombo || 0, this.comboCount);
    }

    // Asteroid parçalanması:
    // İlk boss yenilene kadar: 2 AŞAMALI PRATİK SİSTEM ("1 Vur 2'ye Bölünsün, O 2'yi Vur Bitsin!")
    // İlk boss yenildikten sonra: ESKİ 3 KADEMELİ SİSTEM GERİ DÖNER (Büyük -> 2 Orta -> her orta 2 Küçük -> Küçük biter)
    const fragSpeed = (this.currentMode === 'storm' ? 0.75 : 0.70) * (this.waveSpeedBonus || 1.0);
    const waveMult = this.waveMultiplier || 1;
    if (this.firstBossDefeated) {
      // === ESKİ SİSTEM (BOSS SONRASI) ===
      if (enemy.type === 'asteroid_l') {
        // Büyük taş 2 orta taşa bölünür
        const leftM = new Enemy(enemy.x - 12, enemy.y, 'asteroid_m', waveMult, fragSpeed);
        leftM.speedX = -1.0;
        leftM.isDebris = true;
        leftM.isSplitPiece = true;
        const rightM = new Enemy(enemy.x + 12, enemy.y, 'asteroid_m', waveMult, fragSpeed);
        rightM.speedX = 1.0;
        rightM.isDebris = true;
        rightM.isSplitPiece = true;
        this.enemies.push(leftM);
        this.enemies.push(rightM);
        this.particles.spawnExplosion(enemy.x, enemy.y, '#8b9bb4', 12, 2.5);
      } else if (enemy.type === 'asteroid_m') {
        // Orta taş 2 küçük taşa bölünür
        const leftS = new Enemy(enemy.x - 10, enemy.y, 'asteroid_s', waveMult, fragSpeed);
        leftS.speedX = -1.1;
        leftS.isDebris = true;
        leftS.isSplitPiece = true;
        const rightS = new Enemy(enemy.x + 10, enemy.y, 'asteroid_s', waveMult, fragSpeed);
        rightS.speedX = 1.1;
        rightS.isDebris = true;
        rightS.isSplitPiece = true;
        this.enemies.push(leftS);
        this.enemies.push(rightS);
        this.particles.spawnExplosion(enemy.x, enemy.y, '#a0aec0', 10, 2.2);
      }
      // asteroid_s patlayınca BİTER, aşağıda zengin XP kristali verir
    } else {
      // === YENİ 2 AŞAMALI SİSTEM (İLK BOSS ÖNCESİ) ===
      if (enemy.type === 'asteroid_m' || enemy.type === 'asteroid_l') {
        const leftKid = new Enemy(enemy.x - 12, enemy.y, 'asteroid_s', waveMult, fragSpeed);
        leftKid.speedX = -1.1;
        leftKid.isDebris = true;
        leftKid.isSplitPiece = true;
        const rightKid = new Enemy(enemy.x + 12, enemy.y, 'asteroid_s', waveMult, fragSpeed);
        rightKid.speedX = 1.1;
        rightKid.isDebris = true;
        rightKid.isSplitPiece = true;
        this.enemies.push(leftKid);
        this.enemies.push(rightKid);
        this.particles.spawnExplosion(enemy.x, enemy.y, '#a0aec0', 10, 2.2);
      }
    }


    // Kristal ve Yetenek Düşürme Sistemi:
    if (enemy.isBoss || enemy.type.startsWith('boss')) {
      const isIntro = enemy.type === 'boss_vanguard';
      if (isIntro) {
        this.introBossDefeated = true;
      } else {
        this.bossDefeatedCount = (this.bossDefeatedCount || 0) + 1;
        this.firstBossDefeated = true;
      }
      this.currentBoss = null;
      this.bossTimer = 0; // Boss ölünce zamanlayıcı kesinlikle sıfırlanır!
      this.enemyProjectiles = []; // Boss öldüğünde ekrandaki mermileri temizle ki oyuncu zafer anında ölmesin
      this.telegraphs = [];
      this.activeBeams = [];
      this.dominoQueue = [];
      this.intermissionEvents = {
        goldRush: false,
        merchantVisit: false,
        swarmStrike: false,
        cruiserRaid: false,
        hazardCore: false,
        eliteDuel: false
      };
      this.slowMoTimer = 75;
      this.whiteFlash = 1.0;
      this.particles.triggerFlash('#ffffff', 0.9);
      sounds.setBossEnraged(false);
      sounds.setBossMode(false);
      bossBarContainer.classList.add('hidden');
      this.particles.spawnShockwave(enemy.x, enemy.y, enemy.color || '#ffbe0b', 320);
      // Altın Uzay Sandığı Ganimeti (Fırtına modunda sandık düşer, Sefer modunda doğrudan Rota Seçimi açılır)
      if (this.currentMode !== 'classic') {
        this.luckyChests.push(new LuckyChest(enemy.x, enemy.y, 'legendary'));
      }
      // Can yenile
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + (isIntro ? 35 : 45));
      // Sütun 1: Boss Zaferinde Kozmik Eser (Relic Drafting) Modalı
      this.triggerRelicDraft();
      // Boss Zafer Vakumu: Ekrandaki tüm XP kristallerini oyuncuya çeken epik çekim dalgası (Dopamin Patlaması)
      this.player.vacuumTimer = Math.max(this.player.vacuumTimer || 0, 180);
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ffd700', 320);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 45, t('vacuum_burst_float'), '#ffd700', 18);
      // Boss öldürme ödülü: +1 Ücretsiz Kart Yenileme (Reroll) hakkı!
      this.player.rerollCount = (this.player.rerollCount || 0) + 1;
      this.flashEventBanner(t('banner_boss_reroll'), 'info');
      sounds.playPowerup();
      vibrate.medium();
      this.particles.spawnFloatingText(this.player.x, this.player.y - 65, `+1 ${t('levelup_reroll') || 'REROLL'}`, '#38bdf8', 18);
      this.updateMissionProgress('defeat_boss', 1);
      if (this.pilotStats) {
        this.pilotStats.bossesDefeated = (this.pilotStats.bossesDefeated || 0) + 1;
        this.savePilotStats();
      }
      // Google Play Games Boss & Koşul Başarımları
      try {
        if (enemy.type === 'boss_vanguard') unlockPlayGamesAchievement('boss_vanguard');
        else if (enemy.type === 'boss_dreadnought' || enemy.type === 'boss') unlockPlayGamesAchievement('boss_dreadnought');
        else if (enemy.type === 'boss_nebula') unlockPlayGamesAchievement('boss_nebula');
        else if (enemy.type === 'boss_titan') unlockPlayGamesAchievement('boss_titan');
        else if (enemy.type === 'boss_chrono') unlockPlayGamesAchievement('boss_chrono');
        else if (enemy.type === 'boss_apex') unlockPlayGamesAchievement('boss_apex');
        if (this.isHyperMode) unlockPlayGamesAchievement('hyper_slayer');
        if (this.player && (this.player.hp / Math.max(1, this.player.maxHp)) <= 0.05) {
          unlockPlayGamesAchievement('edge_of_death');
        }
      } catch (e) {}

      // === 38 SEVİYELİ SEFER (CAMPAIGN) MODU: BÖLÜM ZAFERİ KONTROLÜ ===
      if (this.currentMode === 'classic' && (enemy.isLevelBoss || enemy === this.currentLevelBoss || this.levelBossSpawned)) {
        // Zafer anında kalan muhafızları/taşları temizle ve oyuncuya tam hasarsızlık ver ki 1.2sn ağır çekimde asla ölmesin veya oyun takılmasın!
        this.player.phaseTimer = Math.max(this.player.phaseTimer || 0, 120);
        for (let k = this.enemies.length - 1; k >= 0; k--) {
          const rem = this.enemies[k];
          if (rem !== enemy) {
            rem.toRemove = true;
          }
        }
        this.particles.spawnFloatingText(this.width / 2, this.height * 0.35, t('level_done', { n: this.selectedLevel }), '#ffd700', 18);
        this.particles.spawnShockwave(this.width / 2, this.height * 0.4, '#ffd700', 360);
        this._pendingVictory = true;
        setTimeout(() => {
          if (this.state !== 'MENU' && this.state !== 'GAME_OVER' && this.state !== 'GAMEOVER' && this._pendingVictory) {
            this._pendingVictory = false;
            try {
              this.triggerLevelVictory();
            } catch (err) {
              console.error("Victory trigger hatası:", err);
            }
          }
        }, 1200);
        return;
      }

      if (isIntro) {
        this.particles.spawnFloatingText(this.width / 2, this.height * 0.35, t('float_boss_down'), '#ffd700', 16);
      } else {
        // Sektör Sıçraması (Yeni Atmosfer & Yıldız Alanı Geçişi)
        this.wave++;
        const nextSector = this.getSectorForWave(this.wave);
        if (nextSector !== this.currentSectorId) {
          this.triggerSectorWarp(nextSector);
        }
      }
    } else if (enemy.type === 'cargo_freighter') {
      sounds.playLevelUp();
      vibrate.success();
      this.screenShake = 8;
      this.particles.spawnShockwave(enemy.x, enemy.y, '#ffd700', 180);
      this.particles.spawnFloatingText(enemy.x, enemy.y, t('float_cargo_loot'), '#ffd700', 15);
      const pTypes = ['overcharge', 'shield', 'magnet'];
      const pType = pTypes[Math.floor(Math.random() * pTypes.length)];
      this.powerups.push(new PowerUp(enemy.x, enemy.y, pType));
      // Elit Düşman Zaferinde %45 Şansla Kozmik Eser Keşfi
      if (Math.random() < 0.45) {
        this.triggerRelicDraft();
      }
    } else if (enemy.type === 'elite_scout') {
      sounds.playLevelUp();
      vibrate.success();
      this.screenShake = 8;
      this.particles.spawnShockwave(enemy.x, enemy.y, '#ffbe0b', 160);
      this.luckyChests.push(new LuckyChest(enemy.x, enemy.y, Math.random() < 0.35 ? 'epic' : 'rare'));
      const pTypes = ['overcharge', 'shield', 'magnet'];
      const pType = pTypes[Math.floor(Math.random() * pTypes.length)];
      this.powerups.push(new PowerUp(enemy.x, enemy.y, pType));
    } else if (enemy.isChampion) {
      sounds.playLevelUp();
      vibrate.success();
      this.screenShake = 7;
      this.particles.spawnShockwave(enemy.x, enemy.y, '#bf5af2', 150);
      if (Math.random() < 0.5) {
        this.luckyChests.push(new LuckyChest(enemy.x, enemy.y, Math.random() < 0.30 ? 'rare' : 'common'));
      } else {
        const pTypes = ['overcharge', 'shield', 'magnet'];
        const pType = pTypes[Math.floor(Math.random() * pTypes.length)];
        this.powerups.push(new PowerUp(enemy.x, enemy.y, pType));
      }
      if (enemy.affix === 'split') {
        for (let s = -1; s <= 1; s += 2) {
          const minion = new Enemy(enemy.x + s * 18, enemy.y, 'scout', this.waveMultiplier, this.currentSector);
          minion.hp = Math.round(minion.hp * 0.5);
          minion.maxHp = minion.hp;
          minion.radius = 11;
          minion.speedX = s * 1.3;
          this.enemies.push(minion);
        }
      }
    } else if (enemy.type === 'asteroid_gold') {
      sounds.playLevelUp();
      vibrate.success();
      this.screenShake = 6;
      this.particles.spawnShockwave(enemy.x, enemy.y, '#ffbe0b', 140);
      this.particles.spawnExplosion(enemy.x, enemy.y, '#ffd166', 15, 3.2);
      this.player.feverCharge = Math.min(100, this.player.feverCharge + 1.2);
    } else if (enemy.type === 'volatile_core') {
      sounds.playCoreDetonate();
      vibrate.heavy();
      this.screenShake = 16;
      this.whiteFlash = 0.55;
      this.particles.spawnShockwave(enemy.x, enemy.y, '#ff0055', 280);
      this.particles.spawnShockwave(enemy.x, enemy.y, '#ffbe0b', 200);
      this.particles.spawnExplosion(enemy.x, enemy.y, '#ff0055', 25, 4.0);

      this.enemyProjectiles = [];

      for (let other of this.enemies) {
        if (other === enemy || other.hp <= 0) continue;
        const d = Math.hypot(other.x - enemy.x, other.y - enemy.y);
        if (d < 280) {
          this.applyCappedEnemyDamage(other, 65);
          this.particles.spawnExplosion(other.x, other.y, '#ff0055', 6, 1.8);
        }
      }
      this.player.feverCharge = Math.min(100, this.player.feverCharge + 2.5);
    } else if (enemy.type === 'asteroid_s') {
      this.particles.spawnExplosion(enemy.x, enemy.y, '#05ffa1', 10, 2.6);
      this.player.feverCharge = Math.min(100, this.player.feverCharge + 0.4);

      if (Math.random() < 0.06 && this.powerups.length < 3) {
        const pTypes = ['overcharge', 'shield', 'magnet'];
        const pType = pTypes[Math.floor(Math.random() * pTypes.length)];
        this.powerups.push(new PowerUp(enemy.x, enemy.y, pType));
      }
    } else if (enemy.type === 'escort_fighter' || enemy.type === 'dive_bomber') {
      this.player.feverCharge = Math.min(100, this.player.feverCharge + 0.5);
    }

    // Kalibre Edilmiş Düşman XP Kristallerini Düşür
    this.dropEnemyLoot(enemy);
    this.updateHUD();
  }

  dealImpact(x, y, color, applied, maxHp, killed, isCrit, isBoss) {
    const ratio = maxHp > 0 ? applied / maxHp : 0;
    let stage = 1;
    if (ratio >= 0.05) stage = 2;
    if (ratio >= 0.1) stage = 3;
    if (ratio >= 0.18) stage = 4;
    if (isCrit) stage = Math.max(stage, 5);
    if (ratio >= 0.32) stage = Math.max(stage, 6);
    if (isBoss && !killed) stage = Math.max(stage, 6);
    if (killed && (maxHp >= 12 || isBoss)) stage = Math.max(stage, 7);
    if (killed && maxHp >= 40 && (isCrit || ratio >= 0.45)) stage = Math.max(stage, 8);
    if (killed && maxHp >= 80 && ratio >= 0.7) stage = Math.max(stage, 9);
    if (killed && maxHp >= 80 && isCrit && ratio >= 0.55) stage = Math.max(stage, 10);
    if (isBoss && !killed) stage = Math.min(stage, 6);
    if (stage <= 2 && (this.frames % 3) !== 0) return;
    if (stage < 6 && (this.frames - (this._lastFeelFrame || 0)) < 4) return;
    this._lastFeelFrame = this.frames;
    this.playDealtStage(stage, x, y, color, isCrit, applied);
  }

  // Hasar verme: 1 kıvılcım → 11 patron kırılması. Yüksek kademe alttakini tekrarlamaz.
  playDealtStage(stage, x, y, color, isCrit, applied) {
    const c = color || '#00f0ff';
    switch (stage) {
      case 1:
        this.particles.spawnExplosion(x, y, c, 1, 1.1);
        break;
      case 2:
        this.particles.spawnExplosion(x, y, '#ffffff', 2, 1.4);
        break;
      case 3:
        this.particles.spawnDebris(x, y, c, 3);
        break;
      case 4:
        this.particles.spawnDebris(x, y, c, 5);
        this.particles.spawnShockwave(x, y, c, 18);
        break;
      case 5:
        this.particles.triggerHitstop(2);
        this.particles.spawnShockwave(x, y, '#ff0055', 28);
        if (isCrit) this.particles.spawnFloatingText(x, y - 16, 'CRIT', '#ff0055', 12);
        break;
      case 6:
        this.screenShake = Math.max(this.screenShake || 0, 3);
        this.particles.spawnShockwave(x, y, '#ffbe0b', 40);
        this.particles.spawnDebris(x, y, c, 6);
        break;
      case 7:
        this.hitStopTimer = Math.max(this.hitStopTimer || 0, 3);
        this.particles.spawnExplosion(x, y, c, 8, 2.2);
        this.particles.spawnDebris(x, y, '#ffffff', 7);
        break;
      case 8:
        this.screenShake = Math.max(this.screenShake || 0, 5);
        this.particles.triggerChromatic(8);
        this.particles.spawnShockwave(x, y, c, 70);
        break;
      case 9:
        this.screenShake = Math.max(this.screenShake || 0, 8);
        this.particles.triggerFlash('#ffffff', 0.35);
        this.particles.spawnShockwave(x, y, '#ffbe0b', 110);
        this.particles.spawnDebris(x, y, c, 10);
        break;
      case 10:
        this.screenShake = Math.max(this.screenShake || 0, 11);
        this.particles.triggerHitstop(4);
        this.particles.triggerChromatic(14);
        this.particles.spawnShockwave(x, y, '#ff0055', 150);
        this.particles.spawnFloatingText(x, y - 20, `${Math.max(1, Math.round(applied || 0))}`, '#ff0055', 16);
        break;
      default:
        this.particles.spawnShockwave(x, y, '#ffffff', 200);
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8;
          this.particles.spawnDebris(x + Math.cos(a) * 16, y + Math.sin(a) * 16, '#ffbe0b', 2);
        }
        break;
    }
  }

  // Hasar alma: 1 kalkan tıkı → 11 ölüm. Can yolu kalkan yolundan ayrı tırmanır.
  playTakenStage(stage, amount) {
    const x = this.player.x;
    const y = this.player.y;
    switch (stage) {
      case 1:
        this.player.hitFlash = Math.max(this.player.hitFlash || 0, 2);
        break;
      case 2:
        this.screenShake = Math.max(this.screenShake || 0, 2);
        this.particles.spawnExplosion(x, y, '#7dd3fc', 2, 1.2);
        break;
      case 3:
        this.screenShake = Math.max(this.screenShake || 0, 4);
        this.particles.spawnShockwave(x, y, '#00f0ff', 26);
        break;
      case 4:
        this.screenShake = Math.max(this.screenShake || 0, 6);
        this.particles.spawnDebris(x, y, '#00f0ff', 5);
        this.particles.triggerHitstop(1);
        break;
      case 5:
        this.screenShake = Math.max(this.screenShake || 0, 8);
        this.particles.triggerFlash('#00f0ff', 0.4);
        this.particles.spawnShockwave(x, y, '#ffffff', 80);
        break;
      case 6:
        this.damageFlash = Math.min(0.4, (this.damageFlash || 0) + 0.18);
        this.particles.spawnFloatingText(x, y - 22, `-${Math.max(1, Math.round(amount || 1))}`, '#ff0055', 13);
        break;
      case 7:
        this.damageFlash = Math.min(0.55, (this.damageFlash || 0) + 0.28);
        this.screenShake = Math.max(this.screenShake || 0, 7);
        this.particles.triggerHitstop(2);
        this.particles.spawnFloatingText(x, y - 22, `-${Math.max(1, Math.round(amount || 1))}`, '#ff0055', 15);
        break;
      case 8:
        this.damageFlash = Math.min(0.7, (this.damageFlash || 0) + 0.4);
        this.screenShake = Math.max(this.screenShake || 0, 10);
        this.particles.triggerFlash('#ff0055', 0.35);
        this.particles.spawnShockwave(x, y, '#ff0055', 60);
        this.particles.spawnFloatingText(x, y - 22, `-${Math.max(1, Math.round(amount || 1))}`, '#ff0055', 16);
        break;
      case 9:
        this.damageFlash = 0.75;
        this.screenShake = Math.max(this.screenShake || 0, 12);
        this.particles.triggerChromatic(10);
        this.particles.spawnShockwave(x, y, '#ff0055', 90);
        break;
      case 10:
        this.damageFlash = 0.9;
        this.screenShake = Math.max(this.screenShake || 0, 14);
        this.whiteFlash = Math.max(this.whiteFlash || 0, 0.35);
        this.particles.triggerChromatic(16);
        this.particles.triggerHitstop(3);
        break;
      default:
        this.damageFlash = 1;
        this.screenShake = Math.max(this.screenShake || 0, 16);
        this.particles.triggerFlash('#ff0055', 0.7);
        this.particles.spawnShockwave(x, y, '#ff0055', 160);
        break;
    }
  }

  feelPlayerHit(sx, sy, hull) {
    if (!this.player) return;
    this.player.hitFlash = Math.max(this.player.hitFlash || 0, hull ? 5 : 4);
    const ox = typeof sx === 'number' ? sx : this.player.x;
    const oy = typeof sy === 'number' ? sy : this.player.y - 36;
    let dx = this.player.x - ox;
    let dy = this.player.y - oy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    this.player.knockX = dx * 1.1;
    this.player.knockY = dy * 1.1;
    this.screenShake = Math.max(this.screenShake || 0, hull ? 2.2 : 1.5);
    if ((this.frames || 0) >= (this._hitStopReady || 0)) {
      this.hitStopTimer = 2;
      this._hitStopReady = (this.frames || 0) + 8;
    }
    if (this.particles) this.particles.spawnHitSparks(this.player.x, this.player.y, dx, dy, hull ? '#ffffff' : '#7dd3fc');
  }

  _inferDamageSource(sx, sy) {
    if (typeof sx === 'number' && typeof sy === 'number') {
      if (Array.isArray(this.enemyProjectiles)) {
        for (const p of this.enemyProjectiles) {
          if (p && Math.hypot(p.x - sx, p.y - sy) < 4) {
            return p.sourceType || 'projectile';
          }
        }
      }
      if (Array.isArray(this.enemies)) {
        for (const e of this.enemies) {
          if (e && Math.hypot(e.x - sx, e.y - sy) < 4) {
            const isBoss = e.isBoss || (e.type && String(e.type).startsWith('boss'));
            return isBoss ? (e.type || 'boss') : (e.type || (e.isAsteroid ? 'asteroid' : 'enemy'));
          }
        }
      }
      return 'projectile';
    }
    return 'hazard';
  }

  getDamageSourceLabel(source) {
    const s = String(source || 'hazard').toLowerCase();
    const map = {
      projectile: 'DÜŞMAN MERMİSİ',
      enemy_bullet: 'DÜŞMAN MERMİSİ',
      beam: 'ÖLÜM IŞINI (LAZER)',
      boss_laser: 'BOSS YIKIM LAZERİ',
      tether: 'İKİLİ LAZER BAĞI (TETHER)',
      tether_drone: 'İKİLİ LAZER DRONU',
      scout: 'KEŞİF DRONU',
      elite_scout: 'ELİT KESKİN NİŞANCI',
      kamikaze: 'KAMİKAZE DRONU',
      dive_bomber: 'DALIŞ BOMBARDIMANCISI',
      barrier_breach: 'BARİYER SIZINTISI (KAÇAN DÜŞMAN)',
      sniper: 'KESKİN NİŞANCI (SNIPER)',
      cruiser: 'ZIRHLI KRUVAZÖR',
      tank: 'ZIRHLI KRUVAZÖR',
      splitter: 'BÖLÜNEN ORGANİZMA',
      shield_vanguard: 'KALKANLI MUHAFIZ',
      shielded: 'KALKANLI MUHAFIZ',
      guided_missile: 'GÜDÜMLÜ FÜZE',
      escort_fighter: 'ESKORT AVCISI',
      cargo_freighter: 'KARGO GEMİSİ',
      volatile_asteroid: 'KARARSIZ METEOR',
      volatile_core: 'PATLAYICI ÇEKİRDEK',
      asteroid: 'ASTEROİT ÇARPMASI',
      asteroid_s: 'KÜÇÜK METEOR',
      asteroid_m: 'ORTA METEOR',
      asteroid_l: 'DEV METEOR',
      asteroid_bomb: 'PATLAYICI METEOR',
      asteroid_gold: 'KRİSTAL METEOR',
      asteroid_cryo: 'BUZUL METEORU',
      asteroid_ice: 'BUZUL METEORU',
      asteroid_purple: 'DOMİNO METEORU',
      asteroid_vortex: 'GİRDAP METEORU',
      asteroid_geode: 'CEVHER METEORU',
      boss_vanguard: 'ÖNCÜ KOMUTAN (BOSS)',
      boss_dreadnought: 'KARA MUHAFIZ (BOSS)',
      boss_nebula: 'NEBULA GÖZCÜSÜ (BOSS)',
      boss_titan: 'DEMİR TİTAN (BOSS)',
      boss_chrono: 'KRONOS HÜKÜMDARI (BOSS)',
      boss_apex: 'KUANTUM APEX (BOSS)',
      boss: 'KOZMİK BOSS',
      enemy: 'DÜŞMAN GEMİSİ',
      hazard: 'KOZMİK TEHLİKE'
    };
    if (map[s]) return map[s];
    if (s.startsWith('boss')) return 'KOZMİK BOSS';
    if (s.startsWith('asteroid')) return 'METEOR ÇARPMASI';
    return s.toUpperCase();
  }

  takeDamage(amount, sx, sy, source) {
    if (!(amount > 0)) return;
    if (this.deathPop > 0) return;
    if (this._pendingVictory || this.state !== 'PLAYING' || this.isMerchantActive || this.modalTransition) return;
    if (merchantModal && !merchantModal.classList.contains('hidden')) return;
    // Hayalet Plazma Kuantum Faz & Diriliş Dokunulmazlık Koruması
    if (this.player.phaseTimer > 0 || this.player.invulnerableTimer > 0) return;

    if (this.currentSkinId === 'phantom' && (!this.player.phaseCooldown || this.player.phaseCooldown <= 0)) {
      this.player.phaseTimer = SHIP_BALANCE.phantom.phaseInvulnFrames;
      this.player.phaseCooldown = SHIP_BALANCE.phantom.phaseCooldownFrames;
      sounds.playDeflect();
      vibrate.heavy();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#00e5ff', 90);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 30, t('perk_phase_active'), '#00e5ff', 14);
      return;
    }

    // Eklenti: Overcharge Namlu (+%15 alınan hasar riski)
    if (this.hasEquippedAugment('overcharge_barrel')) {
      amount = Math.round(amount * 1.15);
    }

    // Titan Çift Kalkan Modunda Alınan Hasar %50 Azalır
    if (this.player.titanShieldTimer > 0) {
      amount = Math.max(1, Math.round(amount * 0.5));
    }

    const incoming = amount;
    this.lastDamageAmount = incoming;
    if (incoming > 0) {
      const resolvedSource = source || this._inferDamageSource(sx, sy);
      this.lastDamageSource = resolvedSource;
      this.lastDamageX = typeof sx === 'number' ? sx : this.player.x;
      this.lastDamageY = typeof sy === 'number' ? sy : this.player.y;
      this.lastKillerType = resolvedSource;
    }
    this.player.shieldRegenTimer = 0;

    if (this.currentMiniQuest && this.currentMiniQuest.type === 'dodge') {
      this.currentMiniQuest.dodgeTimer = 0;
      this.updateMiniQuestProgress('dodge', 0, true);
    }

    // Önce kalkan karşılar (Shield-Gate Taşma Koruması Kaldırıldı: Fazla hasar gövdeye taşar)
    const hadShield = this.player.shield > 0;
    if (this.player.shield > 0) {
      sounds.playShieldHit();
      vibrate.medium();
      if (this.player.shield >= amount) {
        this.player.shield -= amount;
        amount = 0;
      } else {
        amount -= this.player.shield;
        this.player.shield = 0;
      }
    }

    // Kalkan Parçalanması / Kırılması (Shield-Gate & Crystalline Glass Shatter)
    if (hadShield && this.player.shield <= 0) {
      // Kozmik Eser: Reaktif Aşırı Yükleme EMP Şok Dalgası
      if (this.player.activeRelics && this.player.activeRelics.reactive_overload) {
        sounds.playExplosion(true);
        this.screenShake = Math.max(this.screenShake || 0, 14);
        this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 200);
        this.particles.triggerFlash('#00f0ff', 0.55);
        if (Array.isArray(this.enemyProjectiles)) {
          for (const ep of this.enemyProjectiles) {
            if (Math.hypot(ep.x - this.player.x, ep.y - this.player.y) < 200) ep.toRemove = true;
          }
        }
        for (const ne of this.enemies) {
          if (Math.hypot(ne.x - this.player.x, ne.y - this.player.y) < 200) {
            this.applyCappedEnemyDamage(ne, 45, false);
            ne.stunTimer = Math.max(ne.stunTimer || 0, 90);
          }
        }
      }
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 18);
      sounds.playShieldBreak();
      vibrate.medium();
      this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 55);
      this.particles.spawnFloatingText(this.player.x, this.player.y - 34, '[KALKAN KIRILDI!]', '#00f0ff', 15);
      for (let s = 0; s < 12; s++) {
        this.particles.spawnExplosion(this.player.x + (Math.random() * 20 - 10), this.player.y + (Math.random() * 20 - 10), '#00f0ff', 3, 2.0);
      }
      if (Array.isArray(this.enemyProjectiles)) {
        for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
          const ep = this.enemyProjectiles[i];
          if (!ep) continue;
          if (Math.hypot(ep.x - this.player.x, ep.y - this.player.y) <= 55) {
            ep.toRemove = true;
            this.enemyProjectiles.splice(i, 1);
          }
        }
      }
    }

    // 2. SİNERJİ: Overload Reactor (Kalkan kırılınca EMP şoku yayar ve düşman mermilerini siler)
    if (hadShield && this.player.shield <= 0 && this.player.synergies && this.player.synergies.overloadReactor) {
      sounds.playBomb();
      vibrate.heavy();
      this.screenShake = 12;
      this.whiteFlash = 0.4;
      this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 260);
      this.particles.spawnShockwave(this.player.x, this.player.y, '#bf5af2', 180);
      this.enemyProjectiles = [];
      for (let enemy of this.enemies) {
        if (enemy.hp <= 0 || enemy.toRemove) continue;
        const d = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
        if (d < 260) {
          const applied = this.applyCappedEnemyDamage(enemy, 35);
          this.recordWeaponDamage('special', applied);
          this.particles.spawnExplosion(enemy.x, enemy.y, '#00f0ff', 7, 2.0);
          if (enemy.hp <= 0) {
            this.handleEnemyDeath(enemy);
          }
        }
      }
    }

    const shieldBroke = hadShield && this.player.shield <= 0;
    if (hadShield && amount === 0) {
      const shieldStage = shieldBroke ? 5 : (incoming >= 18 ? 4 : incoming >= 8 ? 3 : incoming >= 3 ? 2 : 1);
      this.playTakenStage(shieldStage, incoming);
    }

    // Kalan hasar cana gider
    if (amount > 0) {
      sounds.playPlayerHit();
      vibrate.heavy();
      this.player.hp -= amount;
      this.player.hitFlash = Math.max(this.player.hitFlash || 0, 7);

      // Eklenti: Chronos Impeller (Gövde hasarında 1.2 sn %70 slow-mo)
      if (this.hasEquippedAugment('chronos_impeller')) {
        this.temporalSlowTimer = Math.max(this.temporalSlowTimer || 0, 72);
      }
      const hpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
      let hurtStage = incoming >= 18 ? 8 : incoming >= 8 ? 7 : 6;
      if (hpRatio < 0.35) hurtStage = Math.max(hurtStage, 9);
      if (hpRatio < 0.15) hurtStage = Math.max(hurtStage, 10);
      if (this.player.hp <= 0) hurtStage = 11;
      this.playTakenStage(hurtStage, amount);
      if (this.player.hp > 0 && this.particles) {
        const hitLabel = this.getDamageSourceLabel(this.lastDamageSource);
        this.particles.spawnFloatingText(this.player.x, this.player.y - 34, `-${amount} HP [${hitLabel}]`, '#ff3b30', 13);
      }

      // Savunma Protokolü: Acil Durum Bariyeri (defense_barrier)
      if (this.masteryTree && (this.masteryTree.defense_barrier || 0) > 0 && !this.player.defenseBarrierUsed) {
        if (this.player.hp > 0 && this.player.hp <= this.player.maxHp * 0.25) {
          this.player.defenseBarrierUsed = true;
          const barrierDuration = 60 + this.masteryTree.defense_barrier * 40;
          this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, barrierDuration);
          this.screenShake = Math.max(this.screenShake || 0, 8);
          this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 240);
          this.particles.spawnFloatingText(this.player.x, this.player.y - 48, '[EMERGENCY BARRIER ACTIVE]', '#00f0ff', 16);
          sounds.playShieldBreak();
          vibrate.medium();
        }
      }
    }

    // Post-Hit Invulnerability (I-Frames): Aynı karede çoklu mermi/düşman tek atmasını engeller
    if (incoming > 0 && (hadShield || amount > 0)) {
      const shieldBroke = hadShield && this.player.shield <= 0;
      const normalInvuln = shieldBroke ? 18 : 28;
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, normalInvuln);
      this.feelPlayerHit(sx, sy, amount > 0);
    }

    if (this.player.hp <= 0) {
      if (this.isTestFlight) {
        this.endShipTestFlight();
        return;
      }

      // Son Nefes / Clutch Gate Koruması (Last-Stand): Koşu başına en fazla 1 kez, kilidi açıksa çalışır!
      const canLastStand = !this.player.lastStandUsed && (
        this.player.hasLastStandUnlocked ||
        this.hasEquippedAugment('reactive_last_stand') ||
        (this.masteryTree && (this.masteryTree.defense_barrier || 0) > 0)
      );
      if (canLastStand) {
        this.player.hp = 1;
        this.player.lastStandUsed = true;
        this.player._lastStandClamped = true;
        this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 60);
        this.temporalSlowTimer = Math.max(this.temporalSlowTimer || 0, 28);
        if (typeof sounds.playBossAlarm === 'function') sounds.playBossAlarm();
        else sounds.playShieldBreak();
        vibrate.heavy();
        this.screenShake = Math.max(this.screenShake || 0, 14);
        this.particles.spawnShockwave(this.player.x, this.player.y, '#ff0055', 165);
        this.particles.spawnShockwave(this.player.x, this.player.y, '#ffbe0b', 115);
        this.particles.spawnFloatingText(this.player.x, this.player.y - 38, '[SON NEFES! KRİTİK HASAR]', '#ffbe0b', 16);
        if (Array.isArray(this.enemyProjectiles)) {
          for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
            const ep = this.enemyProjectiles[i];
            if (!ep) continue;
            if (Math.hypot(ep.x - this.player.x, ep.y - this.player.y) <= 165) {
              ep.toRemove = true;
              this.enemyProjectiles.splice(i, 1);
            }
          }
        }
        this.updateHUD();
        return;
      }

      // Anka Protokolü (Phoenix Shield): Koşu başına en fazla 1 kez dirilme
      if (this.player.hasPhoenix && !this.player.phoenixUsed && (this.revivesUsed || 0) < 1) {
        this.player.phoenixUsed = true;
        this.revivesUsed = (this.revivesUsed || 0) + 1;
        const pLvl = (this.techUpgrades && this.techUpgrades.phoenix) ? this.techUpgrades.phoenix : 1;
        const revivePct = pLvl === 1 ? 0.35 : (pLvl === 2 ? 0.60 : 1.0);
        this.player.hp = Math.round(this.player.maxHp * revivePct);
        this.player.shield = this.player.maxShield;
        this.player.invulnerableTimer = 120; // 2 saniye diriliş dokunulmazlığı
        sounds.playNuke();
        sounds.playLevelUp();
        vibrate.heavy();
        this.screenShake = 16;
        this.whiteFlash = 1.0;
        this.particles.spawnShockwave(this.player.x, this.player.y, '#ffbe0b', 340);
        this.particles.spawnShockwave(this.player.x, this.player.y, '#ff0055', 250);
        this.particles.spawnFloatingText(this.player.x, this.player.y - 30, txt('phoenix_revive'), '#ffbe0b', 18);
        this.enemyProjectiles = [];
        for (let enemy of this.enemies) {
          if (enemy.hp <= 0 || enemy.toRemove) continue;
          const isBossTarget = enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'));
          const applied = this.applyCappedEnemyDamage(enemy, isBossTarget ? 18 : 30);
          this.recordWeaponDamage('special', applied);
          if (enemy.hp <= 0) {
            this.handleEnemyDeath(enemy);
          }
        }
        this.updateHUD();
        return;
      }

      // Keystone: Anka Reaktörü (Keystone Phoenix: %60 Can + Tam Kalkan ile Diriliş & Süpernova)
      if (this.masteryTree && (this.masteryTree.keystone_phoenix || 0) >= 1 && !this.player.masteryPhoenixUsed && (this.revivesUsed || 0) < 1) {
        this.player.masteryPhoenixUsed = true;
        this.revivesUsed = (this.revivesUsed || 0) + 1;
        this.player.hp = Math.round(this.player.maxHp * 0.60);
        this.player.shield = this.player.maxShield;
        this.player.invulnerableTimer = 150;
        sounds.playNuke();
        sounds.playLevelUp();
        vibrate.heavy();
        this.screenShake = 18;
        this.whiteFlash = 1.0;
        this.particles.spawnShockwave(this.player.x, this.player.y, '#ffd700', 360);
        this.particles.spawnShockwave(this.player.x, this.player.y, '#ff0055', 280);
        this.particles.spawnFloatingText(this.player.x, this.player.y - 30, '[ANNO DOMINI · PHOENIX PROTOCOL]', '#ffd700', 18);
        this.enemyProjectiles = [];
        for (let enemy of this.enemies) {
          if (enemy.hp <= 0 || enemy.toRemove) continue;
          const isBossTarget = enemy.isBoss || (enemy.type && enemy.type.startsWith('boss'));
          const applied = this.applyCappedEnemyDamage(enemy, isBossTarget ? 25 : 45);
          this.recordWeaponDamage('special', applied);
          if (enemy.hp <= 0) {
            this.handleEnemyDeath(enemy);
          }
        }
        this.updateHUD();
        return;
      }
      this.player.hp = 0;
      this.player.hitFlash = 10;
      this.player.invulnerableTimer = 40;
      this.hitStopTimer = 0;
      this.modalTransition = null;
      this.merchantSignalTimer = 0;
      const sigBtn = document.getElementById('merchant-signal-btn');
      if (sigBtn) sigBtn.classList.add('hidden');
      this.deathPopMax = 36;
      this.deathPop = 36;
      const killerLabel = this.getDamageSourceLabel(this.lastDamageSource);
      if (this.particles) {
        this.particles.spawnShockwave(this.player.x, this.player.y, '#ff0055', 140);
        this.particles.spawnFloatingText(this.player.x, this.player.y - 42, `[ÖLÜMCÜL DARBE: ${killerLabel}]`, '#ff0055', 16);
      }
      this.updateHUD();
      return;
    }

    this.updateHUD();
  }

  handleEnemyEscaped(enemy) {
    if (enemy) {
      if (!enemy.isSwarmer && enemy.type !== 'asteroid_s' && enemy.type !== 'cosmic_swarmer') {
        const diffScale = this.getDifficultyScale ? this.getDifficultyScale() : 1.0;
        const timeDmgScale = Math.max(1.0, Math.pow(diffScale, 0.55));
        const leakDmg = Math.round(6 * timeDmgScale);
        this.takeDamage(leakDmg, enemy.x, this.height, 'barrier_breach');
        this.comboCount = Math.max(1, Math.floor((this.comboCount || 1) / 2));
        if (this.particles) {
          this.particles.spawnFloatingText(enemy.x, this.height - 25, `-[BARRIER LEAK: ${leakDmg}]`, '#ff3b30', 12);
        }
      }
      enemy.toRemove = true;
    }
    this.updateHUD();
  }

  updateGems(dt = 1.0) {
    const magnetDistance = (this.player.isFever || this.player.vacuumTimer > 0) ? 9999 : this.player.magnetRange;

    // Kristal Havuzunu Sınırla (Maksimum 60 kristal - Fazlalıkları Hyper-Gem olarak birleştir, XP kaybını %100 engelle)
    if (this.gems.length > 60) {
      const excess = this.gems.splice(0, this.gems.length - 60);
      let totalMergedVal = 0;
      let avgX = 0;
      let avgY = 0;
      for (const g of excess) {
        totalMergedVal += (g.value || 1);
        avgX += g.x;
        avgY += g.y;
        gemPool.release(g);
      }
      if (excess.length > 0 && totalMergedVal > 0) {
        avgX /= excess.length;
        avgY /= excess.length;
        this.gems.push(new Gem(avgX, avgY, totalMergedVal));
      }
    }

    for (let i = this.gems.length - 1; i >= 0; i--) {
      const gem = this.gems[i];
      if (gem.toRemove) {
        gemPool.release(gem);
        this.gems.splice(i, 1);
        continue;
      }

      gem.update(this.player.x, this.player.y, magnetDistance, dt, this.height);

      // Oyuncuya Ulaşma
      const dist = Math.hypot(gem.x - this.player.x, gem.y - this.player.y);
      if (dist < gem.radius + this.player.radius) {
        this.collectGem(gem, this.player.x, this.player.y);
        gemPool.release(gem);
        this.gems.splice(i, 1);

        // Seviye Atlama Kontrolü (Dengeli ve Akıcı Roguelite Seviye İlerlemesi)
        if (this.player.xp >= this.player.nextXp) {
          this.checkLevelUp();
          break;
        }
      } else if (gem.y > this.height + 40) {
        gemPool.release(gem);
        this.gems.splice(i, 1);
      }
    }
  }

  drawMenuCyberGrid() {
    const horizonY = this.height * 0.62;
    const gridBottom = this.height;

    ctx.save();
    // 1. Ufuk Çizgisi Radyal Parıltısı
    const glowGrad = ctx.createRadialGradient(
      this.width / 2, horizonY, 5,
      this.width / 2, horizonY, this.width * 0.6
    );
    glowGrad.addColorStop(0, 'rgba(0, 240, 255, 0.16)');
    glowGrad.addColorStop(0.4, 'rgba(255, 0, 119, 0.08)');
    glowGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, horizonY - 40, this.width, gridBottom - horizonY + 40);

    // 2. Neon Ufuk Çizgisi
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(this.width, horizonY);
    ctx.stroke();

    // 3. Merkeze Doğru Yakınsayan Perspektif Çizgileri
    const numLines = 14;
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
    ctx.lineWidth = 1.0;
    const centerX = this.width / 2;
    for (let i = 0; i <= numLines; i++) {
      const bottomX = (this.width / numLines) * i;
      ctx.beginPath();
      ctx.moveTo(centerX + (bottomX - centerX) * 0.08, horizonY);
      ctx.lineTo(bottomX, gridBottom);
      ctx.stroke();
    }

    // 4. İleriye Doğru Kayan Yatay Izgara Çizgileri
    const speed = ((this.frames || 0) * 0.015) % 1;
    for (let i = 0; i < 7; i++) {
      const p = Math.pow((i + speed) / 7, 2.2);
      const lineY = horizonY + p * (gridBottom - horizonY);
      ctx.strokeStyle = `rgba(0, 240, 255, ${0.06 + p * 0.22})`;
      ctx.lineWidth = 1.0 + p * 0.8;
      ctx.beginPath();
      ctx.moveTo(0, lineY);
      ctx.lineTo(this.width, lineY);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawMenuShipShowcase() {
    const cx = this.width / 2;
    const cy = Math.max(170, Math.min(this.height * 0.38, 280));
    const bobY = Math.sin((this.frames || 0) * 0.04) * 7;
    const sy = cy + bobY;
    const previewSkinId = this.skinOrder[this.menuSkinIndex] || this.currentSkinId;
    const skin = this.skins[previewSkinId] || this.skins.cyberpunk;

    ctx.save();
    // 1. Holografik Tarayıcı Halkası (Alt Zemin)
    const haloY = sy + 40;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, haloY, 68, 22, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Dönen kesikli lazer halkası
    ctx.beginPath();
    ctx.ellipse(cx, haloY, 52, 16, 0, 0, Math.PI * 2);
    ctx.setLineDash([5, 7]);
    ctx.lineDashOffset = -((this.frames || 0) * 0.4);
    ctx.strokeStyle = 'rgba(255, 0, 119, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Zemin yukarı dikey mavi projeksiyon konisi
    const beamGrad = ctx.createLinearGradient(cx, haloY, cx, sy - 30);
    beamGrad.addColorStop(0, 'rgba(0, 240, 255, 0.10)');
    beamGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 50, haloY);
    ctx.lineTo(cx - 18, sy - 30);
    ctx.lineTo(cx + 18, sy - 30);
    ctx.lineTo(cx + 50, haloY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Vitrin Gemisi Çizimi
    ctx.save();
    let shipScale = 1.8;
    let shipY = sy;
    if (this.launching) {
      const p = Math.min(1.0, (this.launchProgress || 0) / 26);
      shipScale = 1.8 + Math.pow(p, 2.5) * 5.0;
      shipY = sy + Math.pow(p, 2.5) * 260;
    }
    ctx.translate(cx, shipY);
    const bankRoll = Math.sin((this.frames || 0) * 0.025) * 0.06;
    ctx.rotate(bankRoll);
    ctx.scale(shipScale, shipScale);

    // Motor alevi parçacıkları (Aşağı doğru salınan iyon alevi)
    const flamePulse = 0.8 + Math.sin((this.frames || 0) * 0.3) * 0.35;
    const r = this.player.radius || 18;

    // Alev pırıltısı
    ctx.fillStyle = this.launching ? '#00f0ff' : skin.flame;
    const flameLen = (this.launching ? 24 : 10) * flamePulse;
    ctx.beginPath();
    ctx.moveTo(-9, r * 0.85);
    ctx.lineTo(-6.5, r * 0.85 + flameLen);
    ctx.lineTo(-4, r * 0.85);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(4, r * 0.85);
    ctx.lineTo(6.5, r * 0.85 + flameLen);
    ctx.lineTo(9, r * 0.85);
    ctx.closePath();
    ctx.fill();

    // Geminin kendisi
    const primaryColor = skin.primary;
    const secondaryColor = skin.secondary;
    const cockpitColor = skin.cockpit;

    // Motor podları
    ctx.fillStyle = '#111827';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 1.5;
    ctx.fillRect(-9, r * 0.55, 5, 8);
    ctx.strokeRect(-9, r * 0.55, 5, 8);
    ctx.fillRect(4, r * 0.55, 5, 8);
    ctx.strokeRect(4, r * 0.55, 5, 8);

    // Kanat namluları
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 1.4;
    ctx.fillRect(-r * 1.35, -r * 0.25, 3.5, r * 0.95);
    ctx.strokeRect(-r * 1.35, -r * 0.25, 3.5, r * 0.95);
    ctx.fillRect(r * 1.35 - 3.5, -r * 0.25, 3.5, r * 0.95);
    ctx.strokeRect(r * 1.35 - 3.5, -r * 0.25, 3.5, r * 0.95);

    // Ana gövde
    ctx.fillStyle = '#090d1a';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.55);
    ctx.lineTo(r * 0.26, -r * 0.9);
    ctx.lineTo(r * 0.55, -r * 0.45);
    ctx.lineTo(r * 0.32, -r * 0.25);
    ctx.lineTo(r * 1.35, r * 0.65);
    ctx.lineTo(r * 1.3, r * 1.05);
    ctx.lineTo(r * 0.5, r * 0.65);
    ctx.lineTo(r * 0.3, r * 0.85);
    ctx.lineTo(0, r * 0.6);
    ctx.lineTo(-r * 0.3, r * 0.85);
    ctx.lineTo(-r * 0.5, r * 0.65);
    ctx.lineTo(-r * 1.3, r * 1.05);
    ctx.lineTo(-r * 1.35, r * 0.65);
    ctx.lineTo(-r * 0.32, -r * 0.25);
    ctx.lineTo(-r * 0.55, -r * 0.45);
    ctx.lineTo(-r * 0.26, -r * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // İç zırh plakası
    ctx.fillStyle = '#141e33';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.15);
    ctx.lineTo(r * 0.24, -r * 0.2);
    ctx.lineTo(r * 0.85, r * 0.52);
    ctx.lineTo(r * 0.4, r * 0.48);
    ctx.lineTo(0, r * 0.4);
    ctx.lineTo(-r * 0.4, r * 0.48);
    ctx.lineTo(-r * 0.85, r * 0.52);
    ctx.lineTo(-r * 0.24, -r * 0.2);
    ctx.closePath();
    ctx.fill();

    // Neon enerji akış çizgileri
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, -r * 0.1);
    ctx.lineTo(-r * 0.78, r * 0.48);
    ctx.moveTo(r * 0.22, -r * 0.1);
    ctx.lineTo(r * 0.78, r * 0.48);
    ctx.stroke();

    // Kokpit
    ctx.fillStyle = cockpitColor;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.lineTo(r * 0.24, -r * 0.25);
    ctx.lineTo(r * 0.2, r * 0.25);
    ctx.lineTo(0, r * 0.38);
    ctx.lineTo(-r * 0.2, r * 0.25);
    ctx.lineTo(-r * 0.24, -r * 0.25);
    ctx.closePath();
    ctx.fill();

    // Oyuncu Hasar Alma Efekti (Hit Flash & Zırh Titremesi): Hasar anında gemi beyaz/kırmızı parlar (Sıfır shadowBlur, 60fps)
    if (this.player.hitFlash > 0) {
      this.player.hitFlash -= 1;
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#ff0055';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  drawTacticalZones() {
    if (!this.zoneLineFlashTimer || this.zoneLineFlashTimer <= 0) return;
    const alpha = Math.min(1, this.zoneLineFlashTimer / 35);
    const y = Math.round(this.height * 0.70);
    const isFront = this.zoneLineFlashZone === 'front';
    const color = isFront ? '#00f0ff' : '#ff0055';

    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(this.width, y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '800 10px "Rajdhani", sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'right';
    ctx.fillText(isFront ? txt('tactical_front_zone', '▲ AĞIR BALYOZ HATTI (1.25x)') : txt('tactical_rear_zone', '▼ SERİ MANEVRA HATTI'), this.width - 12, y - 6);
    ctx.restore();
  }

  // === ÇİZİM MOTORU (RENDER) ===
  draw() {
    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2.5);
    if (ctx.resetTransform) ctx.resetTransform();
    else ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = false;

    // 1. Ekranı tamamen temizle ve zemin rengiyle doldur (kenar bozulmalarını ve iz kalmasını önler)
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = this.particles.bgBase || '#070B19';
    ctx.fillRect(-60, -60, this.width + 120, this.height + 120);

    ctx.save();

    // Ekran Sarsıntısı (Screen Shake - Pixel-Snapped Tam Sayı Sarsıntı)
    if (this.screenShake > 0) {
      const shakeAmt = Math.min(10, this.screenShake * 0.65);
      const shakeX = Math.round((Math.random() - 0.5) * shakeAmt);
      const shakeY = Math.round((Math.random() - 0.5) * shakeAmt);
      ctx.translate(shakeX, shakeY);
    }

    // Yıldızlar, Nebulalar, Sektör Közleri & Efektler
    this.particles.render(ctx);

    // Ana Menü Ekranı: Canlı Siber Izgara ve Fırlatma Vitrini
    if (this.state === 'MENU') {
      this.drawMenuCyberGrid();
      if (this.launching) {
        this.drawMenuShipShowcase();
      }
      ctx.restore();
      return;
    }

    // Taktiksel Muharebe Hatlarını Çiz
    this.drawTacticalZones();

    // Kristalleri Çiz
    for (let gem of this.gems) {
      if (!gem.toRemove) gem.draw(ctx);
    }

    // Karadelik Girdapları (Vortices) — Temiz Retro Neon Çember
    if (this.vortices && this.vortices.length > 0) {
      for (let vortex of this.vortices) {
        ctx.save();
        ctx.strokeStyle = '#d946ef';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(vortex.x, vortex.y, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#f0abfc';
        ctx.beginPath();
        ctx.arc(vortex.x, vortex.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Tehlike Uyarılarını Çiz (Kullanıcı İsteği: Lazer ve Güdümlü Füze uyarıları tamamen farklı olsun)
    for (let tel of this.telegraphs) {
      ctx.save();
      const progress = 1 - (tel.timer / tel.maxTimer);
      const alpha = Math.min(1, progress * 0.85 + 0.15);

      if (tel.type === 'laser_beam') {
        // === 1. ENERJİ LAZERİ UYARISI: PARLAYAN DİKEY IŞIN KANALI ===
        const beamW = 34;
        // Zemin enerji yükleme parıltısı
        ctx.fillStyle = `rgba(0, 240, 255, ${alpha * 0.18})`;
        ctx.fillRect(tel.x - beamW / 2, 0, beamW, this.height);

        // Çift neon lazer sınırı
        ctx.strokeStyle = `rgba(0, 240, 255, ${alpha * 0.9})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.moveTo(tel.x - beamW / 2, 0);
        ctx.lineTo(tel.x - beamW / 2, this.height);
        ctx.moveTo(tel.x + beamW / 2, 0);
        ctx.lineTo(tel.x + beamW / 2, this.height);
        ctx.stroke();

        // Merkez enerji çekirdeği (daralan akkor çizgi)
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(tel.x, 0);
        ctx.lineTo(tel.x, this.height);
        ctx.stroke();

        // Lazer İkaz Başlığı
        ctx.font = '900 11px "Rajdhani", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(0, 240, 255, ${alpha})`;
        ctx.fillText(txt('warning_laser_line', '[UYARI] LAZER HATTI!'), tel.x, 38);
      } else {
        // === 2. GÜDÜMLÜ FÜZE UYARISI: HEDEF KİLİDİ & İKAZ NİŞANGAHI ===
        // Kesikli kırmızı tehlike hattı
        ctx.strokeStyle = `rgba(255, 60, 0, ${alpha * 0.8})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(tel.x, 0);
        ctx.lineTo(tel.x, this.height);
        ctx.stroke();
        ctx.setLineDash([]);

        // Oyuncunun bulunduğu derinlikte dönen Hedef Kilit Nişangahı (Crosshair Lock-on)
        const targetY = this.player ? Math.min(this.height - 70, Math.max(90, this.player.y)) : (this.height * 0.7);
        const ringR = 24 - progress * 8; // Kilitlendikçe büzüşen halka

        ctx.strokeStyle = `rgba(255, 30, 0, ${alpha})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(tel.x, targetY, Math.max(12, ringR), 0, Math.PI * 2);
        ctx.stroke();

        // 4 Köşe Kilit Çentikleri
        const rLen = Math.max(14, ringR + 5);
        ctx.beginPath();
        ctx.moveTo(tel.x - rLen, targetY); ctx.lineTo(tel.x - rLen + 6, targetY);
        ctx.moveTo(tel.x + rLen, targetY); ctx.lineTo(tel.x + rLen - 6, targetY);
        ctx.moveTo(tel.x, targetY - rLen); ctx.lineTo(tel.x, targetY - rLen + 6);
        ctx.moveTo(tel.x, targetY + rLen); ctx.lineTo(tel.x, targetY + rLen - 6);
        ctx.stroke();

        // Aşağı Oklar (Dalış Yönü)
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(255, 190, 11, ${alpha})`;
        ctx.fillText('▼', tel.x, targetY - rLen - 8);
        ctx.fillText('▼', tel.x, targetY - rLen - 20);

        // Füze İkaz Başlığı
        ctx.font = '900 11px "Rajdhani", "Segoe UI", sans-serif';
        ctx.fillStyle = `rgba(255, 60, 0, ${alpha})`;
        ctx.fillText(txt('alarm_guided_missile', '[ALARM] GÜDÜMLÜ FÜZE!'), tel.x, 38);
      }

      ctx.restore();
    }

    // Aktif Yıkıcı Enerji Işınlarını (Death Beam) Çiz
    if (this.activeBeams) {
      for (let beam of this.activeBeams) {
        ctx.save();
        const progress = beam.timer / beam.maxTimer;
        const alpha = Math.sin(progress * Math.PI);
        // Dış Parlama
        const grad = ctx.createLinearGradient(beam.x - beam.width, 0, beam.x + beam.width, 0);
        grad.addColorStop(0, 'rgba(255, 0, 85, 0)');
        grad.addColorStop(0.3, `rgba(255, 0, 85, ${0.65 * alpha})`);
        grad.addColorStop(0.5, `rgba(255, 255, 255, ${0.95 * alpha})`);
        grad.addColorStop(0.7, `rgba(255, 0, 85, ${0.65 * alpha})`);
        grad.addColorStop(1, 'rgba(255, 0, 85, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(beam.x - beam.width, 0, beam.width * 2, this.height);

        // İç Beyaz Çekirdek
        ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * alpha})`;
        ctx.fillRect(beam.x - 4, 0, 8, this.height);
        ctx.restore();
      }
    }

    // Güçlendirme Kapsüllerini Çiz
    for (let p of this.powerups) {
      p.draw(ctx);
    }

    // Altın Uzay Sandıklarını Çiz
    for (let chest of this.luckyChests) {
      chest.draw(ctx);
    }

    // Düşman Mermilerini Çiz
    for (let ep of this.enemyProjectiles) {
      ep.draw(ctx);
    }

    // İkili Lazer Bağı Dronları (Tether Drone) Hatlarını Çiz
    this.drawTetherBeams();

    // Düşmanları Çiz
    for (let enemy of this.enemies) {
      enemy.draw(ctx);
    }

    // Süpernova Plazma Havuzlarını ve Kürelerini Çiz
    this.drawSupernovaEffects();

    // Kıyamet Tesla Matrisi Lazer Ağı Çiz
    this.drawTeslaMatrix();

    // Oyuncu Mermilerini Çiz
    this.drawPlayerBullets();

    // Oyuncu Gemisini ve Hayalet İzlerini Çiz
    if (this.state === 'PLAYING' || this.state === 'PAUSED' || this.state === 'LEVEL_UP' || this.state === 'LUCKY_CHEST' || this.state === 'MERCHANT') {
      this.drawPlayerAfterimages();
      this.drawAimGuide();
      this.drawPlayerShip();
      this.drawProtectiveDrones();
      this.drawCryoFrostVignette();
      this.drawWingmen();
      this.drawOrbitalSaws();
      this.drawCompanionDrone();
      this.drawDeathTelemetry();
    }

    // Overdrive / Süper Güç Barı
    if (this.state === 'PLAYING' || this.state === 'PAUSED' || this.state === 'MERCHANT') {
      this.drawOverdriveBar();
    }

    // Gezegen Savunma Bariyeri Hattı (Alt Siber Grid Çizgisi)
    if (this.state === 'PLAYING' || this.state === 'PAUSED' || this.state === 'LEVEL_UP' || this.state === 'LUCKY_CHEST' || this.state === 'MERCHANT') {
      ctx.save();
      const isBarrierHit = this.barrierFlash > 0;
      const barrierY = this.height - 4;
      const sec = SECTORS[this.currentSectorId] || SECTORS.void;
      const bColor = isBarrierHit ? '#ff0055' : sec.color;
      ctx.strokeStyle = bColor;
      ctx.lineWidth = isBarrierHit ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(0, barrierY);
      ctx.lineTo(this.width, barrierY);
      ctx.stroke();

      const toothStep = 24;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let x = 0; x < this.width; x += toothStep) {
        ctx.moveTo(x, barrierY);
        ctx.lineTo(x + 10, barrierY + 4);
      }
      ctx.stroke();
      ctx.restore();
    }

    // === VİNYET / DOĞAL HASAR VE KRİTİK CAN KENAR EFEKTİ (SARI/KIRMIZI KÖŞE FLAŞLARI KALDIRILDI) ===
    if (this.state === 'PLAYING') {
      const isCriticalHp = this.player && (this.player.hp / Math.max(1, this.player.maxHp)) <= 0.20;
      const isDamaged = (this.damageFlash || 0) > 0.04;

      if (isCriticalHp || isDamaged) {
        ctx.save();
        const pulse = 0.5 + Math.sin((this.frames || 0) * 0.08) * 0.5;
        const edgeColor = 'rgba(255, 0, 45, ';
        const maxAlpha = isDamaged ? Math.min(0.32, (this.damageFlash || 0) * 0.45) : (0.12 + pulse * 0.06);

        const radius = Math.max(this.width, this.height) * 0.72;
        const grad = ctx.createRadialGradient(
          this.width / 2, this.height / 2, Math.min(this.width, this.height) * 0.40,
          this.width / 2, this.height / 2, radius
        );
        grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(0.72, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(1, `${edgeColor}${maxAlpha.toFixed(3)})`);

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      }
    }

    // === HANGAR 15 SANİYELİK GEMİ TEST UÇUŞU GERİ SAYIM BANNERI (PART 3.4) ===
    if (this.state === 'PLAYING' && this.isTestFlight) {
      ctx.save();
      const remSec = Math.max(0, Math.ceil((this.testFlightTimer || 0) / 60));
      const bw = Math.min(290, this.width - 32);
      const bh = 32;
      const bx = (this.width - bw) / 2;
      const by = 66;
      ctx.fillStyle = 'rgba(6, 10, 24, 0.88)';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#00f0ff';
      ctx.font = '900 12px "Rajdhani", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t('banner_test_flight', { s: remSec }), this.width / 2, by + bh / 2);
      ctx.restore();
    }

    // Boss Giriş Draması: Ekran Kararması & Kızıl Glitch Tarama Çizgileri
    if ((this.bossEntryDimTimer || 0) > 0) {
      this.bossEntryDimTimer = Math.max(0, this.bossEntryDimTimer - 1);
      const dimAlpha = Math.min(0.45, (this.bossEntryDimTimer / 95) * 0.45);
      ctx.save();
      ctx.fillStyle = `rgba(7, 11, 25, ${dimAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, this.width, this.height);
      const sirenPulse = Math.abs(Math.sin(this.bossEntryDimTimer * 0.25)) * 0.22;
      ctx.strokeStyle = `rgba(255, 0, 85, ${sirenPulse.toFixed(3)})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, this.width - 8, this.height - 8);
      ctx.restore();
    }

    // Canlı Kozmik Lig Rakip Takip Çubuğu (Live Rival Progress Bar)
    if (this.state === 'PLAYING' && !this.isTestFlight) {
      this.drawRivalTracker(ctx);
    }

    // Boss Ölüm Sinematik Beyaz Parlaması
    if (this.whiteFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${this.whiteFlash})`;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
      this.whiteFlash = Math.max(0, this.whiteFlash - 0.04);
    }

    // Kırmızı Hasar Flash Efekti (HP kaybında ekran kırmızıya çakar)
    if (this.damageFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 0, 40, ${this.damageFlash * 0.5})`;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    // Graze (Sıyırma) Siyan Periferik Flaş / Vinyet
    if (this.grazePulse > 0) {
      ctx.save();
      const grad = ctx.createRadialGradient(
        this.width / 2, this.height / 2, Math.min(this.width, this.height) * 0.35,
        this.width / 2, this.height / 2, Math.max(this.width, this.height) * 0.65
      );
      grad.addColorStop(0, 'rgba(0, 240, 255, 0)');
      grad.addColorStop(1, `rgba(0, 240, 255, ${this.grazePulse * 0.35})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    // Jackpot Sandık Açılış Koreografisi (Safkan Pixel Art 5 Adımlı Overlay)
    if (this.chestVfx && this.chestVfx.active) {
      this.chestVfx.render(ctx, this.width, this.height);
    }

    ctx.restore();
  }

  drawRivalTracker(ctx) {
    if (!ctx || !this.player) return;
    const liveScore = Math.floor(this.player.score || 0);
    if (!this._rivalCache || Math.abs(liveScore - this._rivalCache.lastScore) >= 25 || liveScore >= this._rivalCache.targetScore) {
      const liveRank = Math.max(1, 15000 - Math.floor(liveScore / 20));
      const rivalRank = Math.max(1, liveRank - 1);
      const rival = typeof this.getPilotAtRank === 'function'
        ? this.getPilotAtRank(rivalRank, 'storm')
        : { rank: rivalRank, name: 'Viper', score: liveScore + 250 };
      const targetScore = Math.max(liveScore + 100, rival.score || (liveScore + 250));
      const passedRank = (this._rivalCache && liveScore >= this._rivalCache.targetScore) ? this._rivalCache.rivalRank : 0;
      this._rivalCache = {
        lastScore: liveScore,
        rivalRank,
        rivalName: String(rival.name || 'RAKİP').slice(0, 7),
        targetScore,
        passedFlashTimer: passedRank ? 75 : ((this._rivalCache && this._rivalCache.passedFlashTimer) || 0),
        passedRank: passedRank || ((this._rivalCache && this._rivalCache.passedRank) || rivalRank)
      };
    }

    const cache = this._rivalCache;
    if (cache.passedFlashTimer > 0) cache.passedFlashTimer--;
    const isCelebratingPass = cache.passedFlashTimer > 0;
    const pct = isCelebratingPass ? 1 : Math.max(0, Math.min(1, liveScore / Math.max(1, cache.targetScore)));
    const diff = Math.max(0, cache.targetScore - liveScore);

    const w = 108;
    const h = 28;
    const x = Math.max(10, (this.width || 360) - w - 10);
    const y = 108;

    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 25, 0.78)';
    ctx.strokeStyle = isCelebratingPass ? '#ffd700' : 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, 7);
    } else {
      ctx.rect(x, y, w, h);
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isCelebratingPass ? '#ffd700' : '#f8fafc';
    ctx.font = '800 9.5px "Rajdhani", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const labelText = isCelebratingPass
      ? `★ #${cache.passedRank} GEÇİLDİ!`
      : `#${cache.rivalRank} ${cache.rivalName} -${diff}`;
    ctx.fillText(labelText, x + 6, y + 5);

    const barX = x + 6;
    const barY = y + 18;
    const barW = w - 12;
    const barH = 4;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fillRect(barX, barY, barW, barH);

    ctx.fillStyle = isCelebratingPass ? '#ffd700' : '#00f0ff';
    ctx.fillRect(barX, barY, Math.round(barW * pct), barH);
    ctx.restore();
  }

  drawSupernovaEffects() {
    if (this.supernovaWells && this.supernovaWells.length > 0) {
      for (let well of this.supernovaWells) {
        ctx.save();
        ctx.translate(well.x, well.y);
        ctx.rotate(well.pulse);

        // Katmanlı neon halka (Sıfır shadowBlur, 60fps akıcı)
        ctx.strokeStyle = 'rgba(255, 61, 0, 0.45)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, well.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 190, 11, 0.20)';
        ctx.beginPath();
        ctx.arc(0, 0, well.radius * 0.75, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffbe0b';
        for (let f = 0; f < 8; f++) {
          const fa = f * (Math.PI / 4);
          ctx.fillRect(Math.cos(fa) * well.radius * 0.85 - 2.5, Math.sin(fa) * well.radius * 0.85 - 2.5, 5, 5);
        }

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, well.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (this.supernovaOrbs && this.supernovaOrbs.length > 0) {
      for (let orb of this.supernovaOrbs) {
        ctx.save();
        ctx.translate(orb.x, orb.y);
        ctx.fillStyle = 'rgba(255, 61, 0, 0.5)';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff3d00';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  drawTeslaMatrix() {
    if (this.tetheredEnemies && this.tetheredEnemies.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#bf5af2';
      ctx.lineWidth = 1.8;
      for (let e of this.tetheredEnemies) {
        ctx.beginPath();
        ctx.moveTo(this.player.x, this.player.y);
        const midX = (this.player.x + e.x) / 2 + (Math.random() - 0.5) * 12;
        const midY = (this.player.y + e.y) / 2 + (Math.random() - 0.5) * 12;
        ctx.lineTo(midX, midY);
        ctx.lineTo(e.x, e.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawTetherBeams() {
    if (!this.enemies || this.enemies.length === 0) return;
    const drawnPairs = new Set();
    for (let enemy of this.enemies) {
      if (enemy.isTetherDrone && enemy.tetherPartner && !enemy.toRemove && !enemy.tetherPartner.toRemove && enemy.hp > 0 && enemy.tetherPartner.hp > 0) {
        const p = enemy.tetherPartner;
        if (enemy.y < -30 && p.y < -30) continue;
        const pairKey = Math.min(enemy.x, p.x) + '_' + Math.min(enemy.y, p.y);
        if (drawnPairs.has(pairKey)) continue;
        drawnPairs.add(pairKey);

        ctx.save();
        const pulse = 0.65 + Math.sin(Date.now() * 0.02) * 0.35;
        // Dış elektrik halesi (Sıfır shadowBlur, 60fps)
        ctx.strokeStyle = `rgba(0, 240, 255, ${pulse * 0.45})`;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(enemy.x, enemy.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.strokeStyle = `rgba(0, 240, 255, ${pulse * 0.85})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(enemy.x, enemy.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Titrek beyaz lazer çekirdeği
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(enemy.x, enemy.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Hat üstünde kayan yüksek gerilim arkı
        const sparkT = (Date.now() % 900) / 900;
        const sx = enemy.x + (p.x - enemy.x) * sparkT;
        const sy = enemy.y + (p.y - enemy.y) * sparkT;
        ctx.fillStyle = '#ff0055';
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
        ctx.restore();
      }
    }
  }

  drawPlayerBullets() {
    ctx.save();

    for (let b of this.playerBullets) {
      const col = b.color || '#00f0ff';
      const w = b.w || 4;
      const h = b.h || 12;

      if (b.isHyperPlasma) {
        // HYPER PLASMA SCYTHE / ZÜMRÜT TIRPAN DALGASI
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
        // Emerald aura
        ctx.strokeStyle = 'rgba(5, 255, 161, 0.45)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 10, 24, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
        // Inner vivid emerald scythe
        ctx.strokeStyle = '#05ffa1';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 10, 22, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        // White cutting edge
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 10, 21, Math.PI * 1.25, Math.PI * 1.75);
        ctx.stroke();
        ctx.restore();
      } else if (b.isVortexOrb) {
        // 1. VORTEX TEKİLLİK KÜRESİ: Dönen kara delik & mor/mavi olay ufku
        ctx.save();
        ctx.translate(b.x, b.y);
        const spin = (b.traveled || 0) * 0.15;
        ctx.rotate(spin);
        // Dış girdap aurası
        ctx.fillStyle = 'rgba(191, 90, 242, 0.4)';
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.95, 0, Math.PI * 2);
        ctx.fill();
        // Dönen turkuaz girdap kolları
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.75, 0, Math.PI * 1.4);
        ctx.stroke();
        // Kara delik çekirdeği
        ctx.fillStyle = '#070b19';
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (b.isChakram) {
        // 2. CHRONO ALTIN TESTERE ÇAKRAMI: Dönen 4 bıçaklı altın disk
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate((b.traveled || 0) * 0.18);
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
        ctx.fillStyle = '#ffbe0b';
        ctx.fillRect(-w * 0.3, -h * 0.3, w * 0.6, h * 0.6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1.5, -1.5, 3, 3);
        ctx.restore();
      } else if (b.isAcidDrill) {
        // 3. TOXIC DELİP GEÇEN ASİT SONDASI: Kalın zümrüt biyo-matkap ışını
        ctx.fillStyle = 'rgba(5, 255, 161, 0.35)';
        ctx.fillRect(b.x - w * 0.8, b.y - h * 0.5, w * 1.6, h);
        ctx.fillStyle = '#05ffa1';
        ctx.fillRect(b.x - w * 0.4, b.y - h * 0.48, w * 0.8, h * 0.96);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x - w * 0.15, b.y - h * 0.44, w * 0.3, h * 0.9);
      } else if (b.isSolarFlare && (b.w >= 18 || b.isSplash)) {
        // 4. SOLAR SÜPERNOVA BALYOZU: Parlayan devasa 24px güneş küresi
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.fillStyle = 'rgba(255, 61, 0, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffbe0b';
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (b.isSineWave) {
        // 5. VORTEX SARMAL PLAZMA DAMLASI: Parıldayan mor plazma küresi
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(b.x, b.y, w * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, w * 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.isShotgunPellet) {
        // 6. PHANTOM KUANTUM SAÇMASI: Elmas şeklinde turkuaz mermi
        ctx.fillStyle = '#00e5ff';
        ctx.beginPath();
        ctx.moveTo(b.x, b.y - h * 0.5);
        ctx.lineTo(b.x + w * 0.6, b.y);
        ctx.lineTo(b.x, b.y + h * 0.5);
        ctx.lineTo(b.x - w * 0.6, b.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x - 1, b.y - 2, 2, 4);
      } else if (b.isHeavyBeam || b.isRailgun) {
        // CYBERPUNK ASKERİ RAY TÜFEĞİ IŞINI
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(b.x - w * 0.7, b.y - h * 0.5, w * 1.4, h * 1.1);
        ctx.globalAlpha = 1;
        ctx.fillRect(b.x - w * 0.38, b.y - h * 0.48, w * 0.76, h * 1.05);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x - w * 0.16, b.y - h * 0.45, w * 0.32, h);
      } else if (b.piercing || b.isPiercing || (b.pierce && b.pierce > 0)) {
        // Ezici Plazma Testere Dalgası (Crescent Plasma Wave)
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(3, w * 0.7);
        ctx.beginPath();
        ctx.arc(b.x, b.y + 6, Math.max(14, w * 1.8), Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(b.x, b.y + 6, Math.max(14, w * 1.8), Math.PI * 1.25, Math.PI * 1.75);
        ctx.stroke();
      } else {
        // Yüksek Hızlı Lazer Kapsülü (Akkor Beyaz Çekirdekli Neon Lazer - Hızlı Draw)
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y - h * 0.4, Math.max(2, w * 0.6), Math.max(5, h * 0.6), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(b.x, b.y - h * 0.4, Math.max(1, w * 0.26), Math.max(3, h * 0.38), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Güdümlü Mikro Füzeler (Ayrıksı Neon Macross Magenta/Ruby Rengi - Yüksek Performans)
    for (let m of this.homingMissiles) {
      if (m.state === 'stalking') {
        // Kanatta hazır bekleyen füze podu ve kilitlenme çerçevesi
        ctx.fillStyle = '#ff0077';
        ctx.beginPath();
        ctx.arc(m.x, m.y, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 0, 119, 0.7)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(m.x - 4.5, m.y - 4.5, 9, 9);
      } else {
        // Ateşlenmiş ve uçan füze
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(Math.atan2(m.vy, m.vx) + Math.PI / 2);
        ctx.fillStyle = '#ff0055';

        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(3.2, 4);
        ctx.lineTo(0, 2);
        ctx.lineTo(-3.2, 4);
        ctx.closePath();
        ctx.fill();

        // Roket alev ucu
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1, 2, 2, 3);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  triggerSkinOverdriveBurst() {
    const skinId = this.currentSkinId || 'cyberpunk';
    sounds.playLaser();

    if (skinId === 'cyberpunk') {
      // SİBERPUNK: Zaman Bükücü 6'lı Hiper Plazma Mızrağı (Hexa Chrono Spears)
      this.slowMoTimer = Math.max(this.slowMoTimer || 0, 6);
      for (let angle of [-0.30, -0.18, -0.06, 0.06, 0.18, 0.30]) {
        this.playerBullets.push({
          x: this.player.x,
          y: this.player.y - 14,
          vx: Math.sin(angle) * 17,
          vy: -Math.cos(angle) * 17,
          damage: 22,
          radius: 5.5,
          color: '#00f0ff',
          isPiercing: true
        });
      }
      this.particles.spawnShockwave(this.player.x, this.player.y, '#00f0ff', 95);
    } else if (skinId === 'solar') {
      // GÜNEŞ FIRTINASI: Süpernova Güneş Halkası & 8 Yöne Magma Küresi
      this.screenShake = 6;
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ffbe0b', 220);
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ff5500', 150);
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI / 4);
        this.playerBullets.push({
          x: this.player.x,
          y: this.player.y,
          vx: Math.cos(ang) * 11,
          vy: Math.sin(ang) * 11,
          damage: 20,
          radius: 6,
          color: '#ffbe0b',
          isPiercing: true
        });
      }
      for (let enemy of this.enemies) {
        if (!enemy.toRemove && enemy.hp > 0) {
          const d = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
          if (d < 210) {
            this.applyCappedEnemyDamage(enemy, 26);
            this.particles.spawnExplosion(enemy.x, enemy.y, '#ff5500', 6, 2.5);
            if (enemy.hp <= 0) {
              this.handleEnemyDeath(enemy);
            }
          }
        }
      }
    } else if (skinId === 'toxic') {
      // ZEHİR NEON: 10 Yöne Asit Plazma Fırtınası (Radial Piercing Bio-Spores)
      for (let a = 0; a < 10; a++) {
        const ang = (a * Math.PI * 2 / 10) + (Math.random() - 0.5) * 0.12;
        this.playerBullets.push({
          x: this.player.x,
          y: this.player.y,
          vx: Math.cos(ang) * 10.5,
          vy: Math.sin(ang) * 10.5,
          damage: 18,
          radius: 5.5,
          color: '#05ffa1',
          isPiercing: true
        });
      }
      this.particles.spawnShockwave(this.player.x, this.player.y, '#05ffa1', 105);
    } else if (skinId === 'phantom') {
      // HAYALET PLAZMA: 5'li Boyutlar Arası Kuantum Füzesi (Quantum Void Volley)
      for (let m = -2; m <= 2; m++) {
        sounds.playMissile();
        this.homingMissiles.push({
          x: this.player.x + m * 14,
          y: this.player.y - 8,
          vx: m * 1.8,
          vy: -6.5,
          speed: 9.5,
          damage: 20,
          isCluster: false,
          life: 180,
          state: 'active',
          delay: 0,
          targetX: 0,
          targetY: 0
        });
      }
      this.particles.spawnShockwave(this.player.x, this.player.y, '#e0f7fa', 100);
    } else if (skinId === 'vortex') {
      // VORTEX NEBULA: Gravitasyonel Kozmik Çöküş & Karadelik Girdapları
      for (let ox of [-42, 42]) {
        this.vortices.push({
          x: this.player.x + ox,
          y: this.player.y - 80,
          timer: 135,
          radius: 62
        });
      }
      this.particles.spawnShockwave(this.player.x, this.player.y - 40, '#bf5af2', 120);
      this.particles.spawnExplosion(this.player.x, this.player.y - 40, '#bf5af2', 14, 2.8);
    } else if (skinId === 'chrono') {
      // CHRONO APEX: Krono Zaman Durdurma & 7'li Delici İğne
      this.slowMoTimer = Math.max(this.slowMoTimer || 0, 34);
      sounds.playLevelUp();
      for (let angle of [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36]) {
        this.playerBullets.push({
          x: this.player.x,
          y: this.player.y - 18,
          vx: Math.sin(angle) * 20,
          vy: -Math.cos(angle) * 20,
          damage: 32,
          radius: 5.5,
          color: '#ffd700',
          isPiercing: true,
          isCrit: true
        });
      }
      this.particles.spawnShockwave(this.player.x, this.player.y, '#ffd700', 125);
      this.particles.spawnExplosion(this.player.x, this.player.y, '#ffd700', 14, 3);
    }
  }

  drawPlayerAfterimages() {
    return;
  }

  // Parmak Görüşünü Kapatmayan Dinamik Nişan Kılavuzu & Reticle
  drawAimGuide() {
    if (this.state !== 'PLAYING') return;
    const skin = this.skins[this.currentSkinId] || this.skins.cyberpunk;
    ctx.save();
    ctx.strokeStyle = skin.primary || '#00f0ff';
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 1.4;
    if (ctx.setLineDash) ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(this.player.x, this.player.y - 28);
    ctx.lineTo(this.player.x, this.player.y - 95);
    ctx.stroke();
    if (ctx.setLineDash) ctx.setLineDash([]);

    // Mikro odak reticle noktası
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y - 95, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Kriyojenik / Buzul Taşı Dondurma Efekti (Kenar Buzul Aurası)
  drawCryoFrostVignette() {
    if (!this.player || !(this.player.cryoSlowTimer > 0)) return;
    ctx.save();
    const alpha = Math.min(0.38, (this.player.cryoSlowTimer / 75) * 0.38);
    const grad = ctx.createRadialGradient(
      this.width / 2, this.height / 2, this.width * 0.35,
      this.width / 2, this.height / 2, this.width * 0.75
    );
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(1, `rgba(56, 189, 248, ${alpha})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  drawDeathTelemetry() {
    if (!(this.deathPop > 0) || !this.player) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;
    const maxPop = this.deathPopMax || 36;
    const progress = Math.max(0, Math.min(1, 1 - this.deathPop / maxPop));
    const pulse = 0.6 + 0.4 * Math.sin(progress * Math.PI * 6);
    const kx = Math.round(typeof this.lastDamageX === 'number' ? this.lastDamageX : this.player.x);
    const ky = Math.round(typeof this.lastDamageY === 'number' ? this.lastDamageY : this.player.y);
    const px = Math.round(this.player.x);
    const py = Math.round(this.player.y);

    // Katil mermi/düşman ile oyuncu arasında kademeli piksel hedefleme hattı (Stepped Pixel Line)
    const dist = Math.hypot(kx - px, ky - py);
    if (dist > 4) {
      ctx.fillStyle = `rgba(255, 0, 85, ${0.85 * pulse})`;
      const steps = Math.max(2, Math.floor(dist / 8));
      for (let s = 0; s <= steps; s += 2) {
        const lx = Math.round(px + ((kx - px) * s) / steps);
        const ly = Math.round(py + ((ky - py) * s) / steps);
        ctx.fillRect(lx - 2, ly - 2, 4, 4);
      }
    }

    // Katil kaynağı 8-bit piksel nişangah çerçevesi (Stepped Pixel Killer Reticle - Sıfır Arc)
    const halfBox = Math.round(16 + Math.round(Math.sin(progress * Math.PI * 4) * 2) * 2);
    const innerBox = Math.max(6, Math.round(halfBox * 0.55));
    const bracketLen = 8;
    ctx.fillStyle = '#ff0055';
    // 4 Köşe L-Piksel Braketi
    ctx.fillRect(kx - halfBox, ky - halfBox, bracketLen, 3);
    ctx.fillRect(kx - halfBox, ky - halfBox, 3, bracketLen);
    ctx.fillRect(kx + halfBox - bracketLen, ky - halfBox, bracketLen, 3);
    ctx.fillRect(kx + halfBox - 3, ky - halfBox, 3, bracketLen);
    ctx.fillRect(kx - halfBox, ky + halfBox - 3, bracketLen, 3);
    ctx.fillRect(kx - halfBox, ky + halfBox - bracketLen, 3, bracketLen);
    ctx.fillRect(kx + halfBox - bracketLen, ky + halfBox - 3, bracketLen, 3);
    ctx.fillRect(kx + halfBox - 3, ky + halfBox - bracketLen, 3, bracketLen);

    // İç Altın Piksel Kare Çerçeve
    ctx.strokeStyle = '#ffbe0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(kx - innerBox, ky - innerBox, innerBox * 2, innerBox * 2);

    // Ölüm nedeni 3D Piksel Bilgi Etiketi
    const label = `[ÖLÜMCÜL DARBE: ${this.getDamageSourceLabel(this.lastDamageSource)}]`;
    ctx.font = 'bold 12px "Rajdhani", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const by = Math.round(Math.max(36, py - 52));
    const tw = Math.round((ctx.measureText ? ctx.measureText(label).width : label.length * 7) + 20);
    const boxLeft = Math.round(px - tw / 2);
    ctx.fillStyle = '#181425';
    ctx.fillRect(boxLeft + 2, by - 10, tw, 24);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(boxLeft, by - 12, tw, 24);
    ctx.strokeStyle = '#ff0055';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxLeft, by - 12, tw, 24);
    ctx.fillStyle = '#ffbe0b';
    ctx.fillText(label, px, by);
    ctx.restore();
  }

  drawPlayerShip() {
    ctx.save();
    ctx.translate(this.player.x, this.player.y);
    ctx.rotate(this.player.tilt);
    if (this.deathPop > 0) {
      const maxPop = this.deathPopMax || 36;
      const swell = 1 + (1 - this.deathPop / maxPop) * 0.6;
      ctx.scale(swell, swell);
    }
    const isHitFlash = (this.player.hitFlash > 0);
    if (isHitFlash) {
      this.player.hitFlash -= 1;
    }
    const r = this.player.visualRadius || 26;

    // Dokunulmazlık (I-Frame / Shield-Gate / Son Nefes) Stepped Piksel Koruma Çerçevesi
    if (this.player.invulnerableTimer > 0 && !(this.deathPop > 0)) {
      ctx.save();
      const invPulse = 0.45 + 0.35 * Math.sin((this.frames || 0) * 0.55);
      const isLastStand = this.player.lastStandUsed && this.player.hp <= 1;
      const boxR = Math.round(r + 8);
      const cut = 6;
      ctx.fillStyle = isLastStand ? `rgba(255, 190, 11, ${invPulse})` : `rgba(0, 240, 255, ${invPulse})`;
      // 4 Kenar Basamaklı Sekizgen Piksel Kalkan Çerçevesi (Sıfır Arc)
      ctx.fillRect(-boxR + cut, -boxR, (boxR - cut) * 2, 2);
      ctx.fillRect(-boxR + cut, boxR - 2, (boxR - cut) * 2, 2);
      ctx.fillRect(-boxR, -boxR + cut, 2, (boxR - cut) * 2);
      ctx.fillRect(boxR - 2, -boxR + cut, 2, (boxR - cut) * 2);
      // 4 Köşe Basamak Pikseli
      ctx.fillRect(-boxR + 2, -boxR + 2, 4, 2);
      ctx.fillRect(boxR - 6, -boxR + 2, 4, 2);
      ctx.fillRect(-boxR + 2, boxR - 4, 4, 2);
      ctx.fillRect(boxR - 6, boxR - 4, 4, 2);
      ctx.restore();
    }

    // Kostüm Renkleri
    const skin = this.skins[this.currentSkinId] || this.skins.cyberpunk;
    const primaryColor = this.player.isFever ? '#ffbe0b' : skin.primary;
    const secondaryColor = this.player.isFever ? '#ffffff' : skin.secondary;
    const cockpitColor = this.player.isFever ? '#ffffff' : skin.cockpit;

    // Overcharge / Hyper-Start Overdrive Aurası (Dual Cyan & Mor Gradyan ve Şok Halkaları)
    if (this.player.overchargeTimer > 0) {
      ctx.save();
      const pulse1 = Math.sin(this.gameTime * 15) * 3;
      const pulse2 = Math.cos(this.gameTime * 18) * 3;

      // Çift renkli radyal aura
      const auraGrad = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r + 16 + pulse1);
      auraGrad.addColorStop(0, 'rgba(0, 240, 255, 0.15)');
      auraGrad.addColorStop(0.6, 'rgba(191, 90, 242, 0.25)');
      auraGrad.addColorStop(1, 'rgba(191, 90, 242, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r + 18 + pulse1, 0, Math.PI * 2);
      ctx.fill();

      // Dış siyan şok halkası
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 12 + pulse1, 0, Math.PI * 2);
      ctx.stroke();

      // İç mor plazma halkası
      ctx.strokeStyle = '#bf5af2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 8 + pulse2, 0, Math.PI * 2);
      ctx.stroke();

      // Dışa genişleyen dinamik şok halkası
      const expandRadius = r + 10 + ((this.frames * 1.5) % 24);
      const expandAlpha = Math.max(0, 1 - ((this.frames * 1.5) % 24) / 24) * 0.6;
      ctx.strokeStyle = `rgba(0, 240, 255, ${expandAlpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, expandRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    // 1.5. Rezonant Elemental Evrim Aurası (8 Saniyelik Dönen Rünik Halka & Yörünge Düğümleri)
    if (this.player.elementalAuraTimer > 0) {
      ctx.save();
      const auraColor = this.player.elementalAuraColor || '#00f0ff';
      const auraAlpha = Math.min(1.0, this.player.elementalAuraTimer / 45);
      ctx.globalAlpha = auraAlpha;

      // Volumetrik iç parlama
      const runicR = r + 20 + Math.sin((this.frames || 0) * 0.12) * 2;
      const auraGrad = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, runicR);
      auraGrad.addColorStop(0, auraColor + '22');
      auraGrad.addColorStop(0.7, auraColor + '44');
      auraGrad.addColorStop(1, auraColor + '00');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, runicR, 0, Math.PI * 2);
      ctx.fill();

      // Dönen rünik halka
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = 2.4;
      if (ctx.setLineDash) {
        ctx.setLineDash([8, 6, 3, 6]);
        ctx.lineDashOffset = -((this.frames || 0) * 0.6);
      }
      ctx.beginPath();
      ctx.arc(0, 0, runicR, 0, Math.PI * 2);
      ctx.stroke();
      if (ctx.setLineDash) {
        ctx.setLineDash([]);
      }

      // 4 Adet dönen odak düğümü (Orbiting Focus Nodes)
      const numNodes = 4;
      for (let i = 0; i < numNodes; i++) {
        const angle = ((this.frames || 0) * 0.045) + (i * Math.PI * 2 / numNodes);
        const nx = Math.cos(angle) * (r + 26);
        const ny = Math.sin(angle) * (r + 26);

        ctx.fillStyle = auraColor;
        ctx.beginPath();
        ctx.arc(nx, ny, 4.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // 2. İkiz Motor Nozülleri (Twin Afterburner Thruster Pods)
    ctx.fillStyle = '#111827';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 1.5;
    // Sol motor podu
    ctx.fillRect(-9, r * 0.55, 5, 8);
    ctx.strokeRect(-9, r * 0.55, 5, 8);
    // Sağ motor podu
    ctx.fillRect(4, r * 0.55, 5, 8);
    ctx.strokeRect(4, r * 0.55, 5, 8);

    // Motor iç plazma alevi çekirdekleri (Hücum hattında alevler kızıla parlar!)
    const activeTrail = (this.trails && this.trails[this.equippedTrailId]) || null;
    let baseFlame = (activeTrail && activeTrail.id !== 'default') ? activeTrail.color : skin.flame;
    if (activeTrail && activeTrail.id === 'rainbow') {
      baseFlame = `hsl(${((this.frames || 0) * 10) % 360}, 100%, 65%)`;
    }
    let thrusterColor = baseFlame;
    if (this.player.combatZone === 'front') {
      thrusterColor = '#38bdf8';
    } else if (this.player.combatZone === 'rear') {
      thrusterColor = '#ff0055';
    }
    ctx.fillStyle = thrusterColor;
    ctx.fillRect(-8, r * 0.8, 3, 3);
    ctx.fillRect(5, r * 0.8, 3, 3);

    // Motor itki alevleri (Seri hatta ve Overdrive'da daha uzun akkor plazma!)
    const isOvercharge = (this.player.overchargeTimer || 0) > 0;
    const isRearZone = this.player.combatZone === 'rear';
    const flamePulse = 0.8 + Math.sin((this.frames || 0) * 0.35) * 0.3;
    const baseFlameLen = isOvercharge ? 28 : (isRearZone ? 16 : 9);
    const flameLen = baseFlameLen * flamePulse;
    ctx.fillStyle = thrusterColor;

    if (isOvercharge) {
      // Overdrive sırasında çok katmanlı siyan/mor gradyan alev geometrisi ve şok halkaları
      const leftGrad = ctx.createLinearGradient(-6.5, r * 0.85, -6.5, r * 0.85 + flameLen);
      leftGrad.addColorStop(0, '#00f0ff');
      leftGrad.addColorStop(0.5, '#bf5af2');
      leftGrad.addColorStop(1, 'rgba(191, 90, 242, 0)');

      const rightGrad = ctx.createLinearGradient(6.5, r * 0.85, 6.5, r * 0.85 + flameLen);
      rightGrad.addColorStop(0, '#00f0ff');
      rightGrad.addColorStop(0.5, '#bf5af2');
      rightGrad.addColorStop(1, 'rgba(191, 90, 242, 0)');

      // Sol itki alevi (Geniş plazma alevi)
      ctx.fillStyle = leftGrad;
      ctx.beginPath();
      ctx.moveTo(-10.5, r * 0.85);
      ctx.lineTo(-6.5, r * 0.85 + flameLen);
      ctx.lineTo(-2.5, r * 0.85);
      ctx.closePath();
      ctx.fill();

      // Sol iç akkor çekirdek (Beyaz/Siyan)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-8.5, r * 0.85);
      ctx.lineTo(-6.5, r * 0.85 + flameLen * 0.55);
      ctx.lineTo(-4.5, r * 0.85);
      ctx.closePath();
      ctx.fill();

      // Sağ itki alevi (Geniş plazma alevi)
      ctx.fillStyle = rightGrad;
      ctx.beginPath();
      ctx.moveTo(2.5, r * 0.85);
      ctx.lineTo(6.5, r * 0.85 + flameLen);
      ctx.lineTo(10.5, r * 0.85);
      ctx.closePath();
      ctx.fill();

      // Sağ iç akkor çekirdek (Beyaz/Siyan)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(4.5, r * 0.85);
      ctx.lineTo(6.5, r * 0.85 + flameLen * 0.55);
      ctx.lineTo(8.5, r * 0.85);
      ctx.closePath();
      ctx.fill();

      // Nozül arkası plazma şok elips halkaları (Shock Diamonds / Rings)
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
      ctx.lineWidth = 1.2;
      const ringOffset1 = flameLen * 0.35;
      const ringOffset2 = flameLen * 0.65;
      ctx.beginPath();
      ctx.ellipse(-6.5, r * 0.85 + ringOffset1, 3.5, 1.5, 0, 0, Math.PI * 2);
      ctx.ellipse(6.5, r * 0.85 + ringOffset1, 3.5, 1.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(191, 90, 242, 0.5)';
      ctx.beginPath();
      ctx.ellipse(-6.5, r * 0.85 + ringOffset2, 2.5, 1.2, 0, 0, Math.PI * 2);
      ctx.ellipse(6.5, r * 0.85 + ringOffset2, 2.5, 1.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Sol itki alevi
      ctx.beginPath();
      ctx.moveTo(-9, r * 0.85);
      ctx.lineTo(-6.5, r * 0.85 + flameLen);
      ctx.lineTo(-4, r * 0.85);
      ctx.closePath();
      ctx.fill();

      // Sağ itki alevi
      ctx.beginPath();
      ctx.moveTo(4, r * 0.85);
      ctx.lineTo(6.5, r * 0.85 + flameLen);
      ctx.lineTo(9, r * 0.85);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Kanat Ucu Lazer Namlu Kovanları (Wingtip Blaster Pods)
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 1.4;
    // Sol kanat namlusu
    ctx.fillRect(-r * 1.35, -r * 0.25, 3.5, r * 0.95);
    ctx.strokeRect(-r * 1.35, -r * 0.25, 3.5, r * 0.95);
    // Sağ kanat namlusu
    ctx.fillRect(r * 1.35 - 3.5, -r * 0.25, 3.5, r * 0.95);
    ctx.strokeRect(r * 1.35 - 3.5, -r * 0.25, 3.5, r * 0.95);
    // Namlu ucu hazır enerji parıltısı (Hücum hattında akkor plazma)
    let blasterGlow = this.player.isStationary ? '#00f0ff' : primaryColor;
    if (this.player.combatZone === 'front') {
      blasterGlow = '#38bdf8';
    } else if (this.player.combatZone === 'rear') {
      blasterGlow = '#ff0055';
    }
    ctx.fillStyle = this.player.overchargeTimer > 0 ? '#bf5af2' : (this.player.isFever ? '#ffbe0b' : blasterGlow);
    ctx.fillRect(-r * 1.35, -r * 0.45, 3.5, this.player.isStationary ? 4.5 : 3);
    ctx.fillRect(r * 1.35 - 3.5, -r * 0.45, 3.5, this.player.isStationary ? 4.5 : 3);

    // Hareket etmediğinde namlu uçlarında odaklanma halkası
    if (this.player.isStationary) {
      ctx.save();
      const pPulse = 0.5 + Math.sin((this.frames || 0) * 0.22) * 0.5;
      ctx.strokeStyle = `rgba(0, 240, 255, ${0.4 + pPulse * 0.5})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(-r * 1.35 + 1.75, -r * 0.45, 3.5 + pPulse * 1.5, 0, Math.PI * 2);
      ctx.arc(r * 1.35 - 1.75, -r * 0.45, 3.5 + pPulse * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Ana Gemi Gövdesi ve Kanat Yapısı (Yüksek Kontrastlı, Net ve Kusursuz Görsel)
    ctx.save();
    const bodyGrad = ctx.createLinearGradient(0, -r * 1.55, 0, r * 1.05);
    bodyGrad.addColorStop(0, '#1e293b'); // Koyu titanyum gri
    bodyGrad.addColorStop(0.5, '#0f172a'); // Derin metalik donanma mavisi
    bodyGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2.6;

    // 4. Ana Gemi Gövdesi ve Kanat Yapısı: Her Gemiye Özel Özgün Silüet ve Kanat Mimarisi
    const sId = skin.id || 'cyberpunk';
    let noseY = -r * 1.55;
    let wingTipX = r * 1.35;
    let wingTipY = r * 0.65;
    let wingBaseX = r * 1.3;
    let wingBaseY = r * 1.05;
    let canardTipX = r * 0.58;
    let canardTipY = -r * 0.45;

    if (sId === 'solar') {
      // Güneş Fırtınası: Masif köşeli zırhlı bombardıman gövdesi & geniş omuzlar
      wingTipX = r * 1.55;
      wingTipY = r * 0.50;
      wingBaseX = r * 1.45;
      wingBaseY = r * 1.08;
      canardTipX = r * 0.88;
      canardTipY = -r * 0.20;
    } else if (sId === 'toxic') {
      // Zehir Neon: İleri uzanan yırtıcı orak kıskaç kanatlar (forward-swept mantis)
      wingTipX = r * 1.45;
      wingTipY = -r * 0.70;
      wingBaseX = r * 1.15;
      wingBaseY = r * 0.35;
      canardTipX = r * 0.45;
      canardTipY = -r * 0.25;
    } else if (sId === 'vortex') {
      // Vortex Nebula: Katamaran çift gövde & geniş duruş
      wingTipX = r * 1.60;
      wingTipY = r * 0.68;
      wingBaseX = r * 1.38;
      wingBaseY = r * 1.15;
      canardTipX = r * 0.82;
      canardTipY = -r * 0.75;
    } else if (sId === 'phantom') {
      // Hayalet Plazma: İçe kıvrılan Spektral Hilal Kanatları & Kuantum Prizma
      wingTipX = r * 1.65;
      wingTipY = r * 0.35;
      wingBaseX = r * 0.90;
      wingBaseY = r * 0.90;
      canardTipX = r * 0.55;
      canardTipY = -r * 0.10;
    } else if (sId === 'chrono') {
      // Chrono Apex: Üç Kademeli Kutsal İmparatorluk Katedral Kanatları & İnce Gövde Beli
      wingTipX = r * 1.70;
      wingTipY = r * 0.38;
      wingBaseX = r * 1.30;
      wingBaseY = r * 0.98;
      canardTipX = r * 0.85;
      canardTipY = -r * 0.50;
    }

    // Chrono Apex: Dönen Kutsal Zaman Çarkı (Chrono Halo & Radiating Sun Rays)
    if (sId === 'chrono') {
      ctx.save();
      const haloRot = (this.frames || 0) * 0.015;
      ctx.translate(0, -r * 0.15);

      // Yumuşak parlayan altın güneş halesi
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.40)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
      ctx.stroke();

      // Dış kadran çemberi
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.55, 0, Math.PI * 2);
      ctx.stroke();

      // 12 Kollu Göksel Güneş Saat Dişlileri & Prizmaları
      ctx.rotate(haloRot);
      for (let i = 0; i < 12; i++) {
        const ang = (i * Math.PI) / 6;
        const isCardinal = i % 3 === 0;
        const x1 = Math.cos(ang) * (r * 1.35);
        const y1 = Math.sin(ang) * (r * 1.35);
        const x2 = Math.cos(ang) * (r * (isCardinal ? 1.72 : 1.55));
        const y2 = Math.sin(ang) * (r * (isCardinal ? 1.72 : 1.55));
        ctx.strokeStyle = isCardinal ? '#ffffff' : (i % 2 === 0 ? '#ffd700' : '#f59e0b');
        ctx.lineWidth = isCardinal ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Hayalet Plazma: Havada Asılı Kuantum Kristal Şarapnelleri & Kuantum Bozulma Halkası
    if (sId === 'phantom') {
      ctx.save();
      const pShift = Math.sin((this.frames || 0) * 0.2) * 2.5;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.7 + pShift, r * 1.25, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Havada asılı ikiz kristal şarapneller (gövdeye dokunmadan süzülür)
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.4;
      // Sol yüzen kristal
      ctx.beginPath();
      ctx.moveTo(-r * 1.75, -r * 0.35 + pShift);
      ctx.lineTo(-r * 1.50, -r * 0.70 + pShift);
      ctx.lineTo(-r * 1.35, -r * 0.15 + pShift);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Sağ yüzen kristal
      ctx.beginPath();
      ctx.moveTo(r * 1.75, -r * 0.35 + pShift);
      ctx.lineTo(r * 1.50, -r * 0.70 + pShift);
      ctx.lineTo(r * 1.35, -r * 0.15 + pShift);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Transformers / Pokemon Evrim Geometrisi:
    // Hücum (front) bölgesinde: İleri ok gibi açılmış hücum kanatları (Forward-swept assault wings)
    // Sniper (rear) bölgesinde: Gövdeye yapışık, dar süpersonik iğne profili
    // Orta (mid) bölgede: Klasik dengeli delta kanat
    const zone = this.player.combatZone || 'mid';

    if (zone === 'front') {
      // Hücum Hattı: Kanatlar agresif biçimde ileri doğru açılır ve silecek kılıcıyla kenetlenir
      wingTipX *= 1.12;
      wingTipY -= r * 0.35;
      canardTipX *= 1.2;
      canardTipY -= r * 0.15;
    } else if (zone === 'rear') {
      // Sniper Hattı: Kanatlar daralır ve gövde boyunca iğne gibi geriye uzanır
      wingTipX *= 0.82;
      wingTipY += r * 0.25;
      canardTipX *= 0.75;
    }

    // Mekanik Dönüşüm Geçiş İnterpolasyonu (Transformers / Pokemon Evolution Morph Shift)
    const morph = this.player.morphAnim || 0;
    if (morph > 0) {
      const morphShift = Math.sin(morph * Math.PI) * 5;
      wingTipX += morphShift;
      canardTipX += morphShift * 0.6;
    }

    // Güneş Fırtınası: Öne fırlayan masif ikiz plazma topları
    if (sId === 'solar') {
      ctx.save();
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#ffbe0b';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-r * 0.55, -r * 2.1, 4.5, r * 1.0);
      ctx.strokeRect(-r * 0.55, -r * 2.1, 4.5, r * 1.0);
      ctx.fillRect(r * 0.55 - 4.5, -r * 2.1, 4.5, r * 1.0);
      ctx.strokeRect(r * 0.55 - 4.5, -r * 2.1, 4.5, r * 1.0);
      ctx.fillStyle = '#ff3d00';
      ctx.fillRect(-r * 0.55, -r * 2.2, 4.5, 3.5);
      ctx.fillRect(r * 0.55 - 4.5, -r * 2.2, 4.5, 3.5);
      ctx.restore();
    }

    // Tam kanat & gövde poligonu
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.55);
    ctx.lineTo(r * 0.28, -r * 0.9);
    ctx.lineTo(canardTipX, canardTipY);
    ctx.lineTo(r * 0.35, -r * 0.25);
    ctx.lineTo(wingTipX, wingTipY);
    ctx.lineTo(wingBaseX, wingBaseY);
    ctx.lineTo(r * 0.5, r * 0.65);
    ctx.lineTo(r * 0.3, r * 0.85);
    ctx.lineTo(0, r * 0.6);
    ctx.lineTo(-r * 0.3, r * 0.85);
    ctx.lineTo(-r * 0.5, r * 0.65);
    ctx.lineTo(-wingBaseX, wingBaseY);
    ctx.lineTo(-wingTipX, wingTipY);
    ctx.lineTo(-r * 0.35, -r * 0.25);
    ctx.lineTo(-canardTipX, canardTipY);
    ctx.lineTo(-r * 0.28, -r * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // İç Titanyum Zırh Plakaları
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.15);
    ctx.lineTo(r * 0.24, -r * 0.2);
    ctx.lineTo(r * 0.85, r * 0.52);
    ctx.lineTo(r * 0.4, r * 0.48);
    ctx.lineTo(0, r * 0.4);
    ctx.lineTo(-r * 0.4, r * 0.48);
    ctx.lineTo(-r * 0.85, r * 0.52);
    ctx.lineTo(-r * 0.24, -r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Merkez Füzyon Reaktörü Çekirdeği (Her Gemiye Özel Çekirdek Efekti)
    ctx.save();
    if (sId === 'vortex') {
      // Vortex Nebula: Dönen Mor Yerçekimi Tekilliği Çekirdeği
      const vPulse = Math.sin((this.frames || 0) * 0.25) * 1.5;
      const vGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 7 + vPulse);
      vGrad.addColorStop(0, '#ffffff');
      vGrad.addColorStop(0.4, '#bf5af2');
      vGrad.addColorStop(0.8, '#38bdf8');
      vGrad.addColorStop(1, 'rgba(191, 90, 242, 0)');
      ctx.fillStyle = vGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 8 + vPulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (sId === 'chrono') {
      // Chrono Apex: Dönen Altın Zaman Kadranı, Saat Akrebi ve Elmas Kalp
      const cDialRot = (this.frames || 0) * 0.06;
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
      ctx.stroke();

      // 4 ana yön zaman çentiği
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 4.0, Math.sin(a) * 4.0);
        ctx.lineTo(Math.cos(a) * 5.8, Math.sin(a) * 5.8);
        ctx.stroke();
      }

      // Dönen Zaman İbresi (Chronometer Needle)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(cDialRot) * 4.6, Math.sin(cDialRot) * 4.6);
      ctx.stroke();

      // Merkez Parlayan Elmas Çekirdek
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();



    // Neon Enerji Dağıtım Hatları
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, -r * 0.1);
    ctx.lineTo(-r * 0.78, r * 0.48);
    ctx.moveTo(r * 0.22, -r * 0.1);
    ctx.lineTo(r * 0.78, r * 0.48);
    ctx.stroke();

    // Kokpit Camı (Parlak Kristal Saydamlık)
    ctx.fillStyle = cockpitColor;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.lineTo(r * 0.22, -r * 0.25);
    ctx.lineTo(r * 0.18, r * 0.22);
    ctx.lineTo(0, r * 0.35);
    ctx.lineTo(-r * 0.18, r * 0.22);
    ctx.lineTo(-r * 0.22, -r * 0.25);
    ctx.closePath();
    ctx.fill();

    // Kokpit İçi Specular Işık Yansıması
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.65;
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(-r * 0.06, -r * 0.65);
    ctx.lineTo(-r * 0.03, -r * 0.15);
    ctx.lineTo(-r * 0.10, -r * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1.0;
    ctx.restore();

    // === AĞIR BALYOZ (FRONT ZONE): ELEKTRO-RAY HYPER RAILGUN NAMLUSU ===
    if (this.player.combatZone === 'front') {
      ctx.save();
      // Çift ray namlusu (titanyum & neon mavi)
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-2.8, -r * 2.3, 2.0, r * 0.85);
      ctx.strokeRect(0.8, -r * 2.3, 2.0, r * 0.85);

      // Manyetik odaklama halkaları
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(-4.5, -r * 1.9, 9, 2.2);
      ctx.fillRect(-4.5, -r * 2.18, 9, 2.2);

      // Namlu ucunda biriken elektro-plazma çekirdeği
      const rPulse = 0.5 + Math.sin((this.frames || 0) * 0.3) * 0.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -r * 2.32, 2.2 + rPulse * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (isHitFlash) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff3366';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }

    // === MİMARİ MİKRO-KAÇINMA ÇEKİRDEK NOKTASI (HITBOX CORE DOT) ===
    // Yoğun mermi cehennemi ve micro-dodging anlarında oyuncunun gerçek merkezini net gösteren parlak çekirdek
    ctx.save();
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.arc(0, 0, 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // === ANLIK TAKTİKSEL MOD ETİKETİ (FLOATING COMBAT ZONE BADGE) ===
    if (this.player.zoneBannerTimer > 0) {
      const bannerAlpha = Math.min(1.0, this.player.zoneBannerTimer / 20);
      ctx.save();
      ctx.globalAlpha = bannerAlpha;
      const bx = this.player.x;
      const by = this.player.y - 48;

      const text = this.player.zoneBannerText || '';
      const bColor = this.player.zoneBannerColor || '#00f0ff';

      ctx.font = 'bold 12px "Rajdhani", sans-serif';
      const tw = ctx.measureText(text).width;
      const pw = tw + 24;
      const ph = 26;

      // Cyber pill arka plan
      ctx.fillStyle = 'rgba(6, 10, 24, 0.92)';
      ctx.strokeStyle = bColor;
      ctx.lineWidth = 1.8;

      ctx.beginPath();
      ctx.roundRect(bx - pw / 2, by - ph / 2, pw, ph, 13);
      ctx.fill();
      ctx.stroke();

      // Parlak metin
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx, by);

      ctx.restore();
    }
  }

  drawProtectiveDrones() {
    if (!this.player || !this.player.upgrades || this.player.upgrades.drones <= 0) return;
    const droneCount = this.player.upgrades.drones;
    const isBastion = this.player.evolutions && this.player.evolutions.nanoBastion;
    const orbitRadius = isBastion ? 85 : 68;
    const dColor = isBastion ? '#00f0ff' : '#05ffa1';

    ctx.save();
    // Yörünge rehber halkası
    ctx.strokeStyle = isBastion ? 'rgba(0, 240, 255, 0.22)' : 'rgba(5, 255, 161, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, orbitRadius, 0, Math.PI * 2);
    ctx.stroke();

    for (let d = 0; d < droneCount; d++) {
      const angle = this.player.droneAngle + (d * (Math.PI * 2 / droneCount));
      const dx = this.player.x + Math.cos(angle) * orbitRadius;
      const dy = this.player.y + Math.sin(angle) * orbitRadius;

      ctx.save();
      ctx.translate(dx, dy);
      ctx.fillStyle = dColor;
      ctx.shadowColor = dColor;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawOrbitalSaws() {
    if (!this.player.evolutions || !this.player.evolutions.orbitalSaws) return;
    ctx.save();
    const sawDist = 72;
    for (let s = 0; s < 2; s++) {
      const ang = (this.sawAngle || 0) + s * Math.PI;
      const sx = this.player.x + Math.cos(ang) * sawDist;
      const sy = this.player.y + Math.sin(ang) * sawDist;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate((this.frames || 0) * 0.35 + s);

      // Neon Dönen Testere Bıçağı
      ctx.strokeStyle = '#ff0055';
      ctx.fillStyle = '#ffbe0b';
      ctx.lineWidth = 2.2;

      const teeth = 8;
      const rOuter = 16;
      const rInner = 9;
      ctx.beginPath();
      for (let t = 0; t < teeth; t++) {
        const a1 = (t / teeth) * Math.PI * 2;
        const a2 = ((t + 0.5) / teeth) * Math.PI * 2;
        ctx.lineTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
        ctx.lineTo(Math.cos(a2) * rInner, Math.sin(a2) * rInner);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  drawOverdriveBar() {
    const barWidth = Math.min(180, this.width * 0.45);
    const barHeight = 4;
    const x = (this.width - barWidth) / 2;
    const y = this.height - 18;

    ctx.save();
    // Oyuncu ekranın altındaysa arayüz şeffaflaşarak görüşü tıkamaz
    const playerNearBottom = this.player.y > this.height - 90;
    ctx.globalAlpha = playerNearBottom ? 0.3 : 0.85;

    // Arka plan izi
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, barWidth, barHeight, 2) : ctx.rect(x, y, barWidth, barHeight);
    ctx.fill();

    // Doluluk Oranı
    let ratio = 0;
    if (this.player.isFever) {
      ratio = this.player.feverTimer / 360;
      ctx.fillStyle = '#ffbe0b';
    } else {
      ratio = this.player.feverCharge / 100;
      ctx.fillStyle = '#00f0ff';
    }

    const fillW = Math.max(0, Math.min(barWidth, barWidth * ratio));
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, fillW, barHeight, 2) : ctx.rect(x, y, fillW, barHeight);
    ctx.fill();

    // Başlık
    ctx.font = 'bold 10px "Rajdhani", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = this.player.isFever ? '#ffbe0b' : '#94a3b8';
    ctx.fillText(this.player.isFever ? t('overdrive_active') : t('overdrive_ready'), this.width / 2, y - 5);

    ctx.restore();
  }

  drawCompanionDrone() {
    if (!this.companionDrone) return;
    const cd = this.companionDrone;
    ctx.save();
    ctx.translate(cd.x, cd.y);

    if (cd.cfg.type === 'clone') {
      ctx.restore();
      this.drawMiniJet(cd.x, cd.y, 0, 0.62);
      return;
    } else {
      // Drone dış halkası
      ctx.strokeStyle = cd.cfg.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.stroke();

      // Drone iç çekirdeği (nabız gibi atar)
      const p = 0.7 + Math.sin((this.frames || 0) * 0.15) * 0.3;
      ctx.fillStyle = cd.cfg.color;
      ctx.beginPath();
      ctx.arc(0, 0, 3 * p, 0, Math.PI * 2);
      ctx.fill();

      if (cd.cfg.type === 'tesla') {
        // Mini elektrik kıvılcımları
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const a = (this.frames || 0) * 0.2;
        ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        ctx.lineTo(Math.cos(a + 2) * 8, Math.sin(a + 2) * 8);
        ctx.stroke();
      }
    }

    // Drone seviye rozeti
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${cd.level}`, 0, 15);

    ctx.restore();
  }

  syncWingmen() {
    if (!this.player) return;
    if (!this.player.wingmen) this.player.wingmen = [];
    const count = (this.player.upgrades.wingman || 0) > 0 ? 1 : 0;

    if (count === 0) {
      this.player.wingmen = [];
      return;
    }

    if (this.player.wingmen.length === 0) {
      this.player.wingmen = [{
        side: 1,
        x: this.player.x,
        y: this.player.y,
        tilt: 0,
        shootTimer: 40,
        trail: [],
        orbitAngle: Math.random() * Math.PI * 2,
        orbitRadius: 42 + Math.random() * 18,
        orbitSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.012 + Math.random() * 0.016),
        orbitRetarget: 70
      }];
    } else if (this.player.wingmen.length > 1) {
      // 1 taneden fazlaysa sadece ilkini tut
      this.player.wingmen = [this.player.wingmen[0]];
    }
  }

  updateWingmen(dt) {
    if (!this.player) return;
    const wmLevel = this.player.upgrades.wingman || 0;
    if (wmLevel <= 0) return;

    if (!this.player.wingmen || this.player.wingmen.length === 0) {
      this.syncWingmen();
    }

    const skin = this.skins[this.currentSkinId] || this.skins.cyberpunk;
    const bulletColor = this.player.isFever ? '#ffbe0b' : (skin.primary || '#00f0ff');

    const powerRatio = 0.04 + (wmLevel - 1) * 0.04;
    const shootInterval = 150 - (wmLevel - 1) * 28;
    const bulletWidth = 3;
    const bulletHeight = 8;
    const bulletVy = -11;
    const playerBaseDmg = (4.0 + (this.player.upgrades.laser - 1) * 1.6) * (this.player.damageMultiplier || 1.0);
    const petDmg = Math.max(1.2, Math.round(playerBaseDmg * (powerRatio / 0.04) * 0.35 * 10) / 10);

    for (let wm of this.player.wingmen) {
      if (wm.orbitAngle == null) {
        wm.orbitAngle = Math.random() * Math.PI * 2;
        wm.orbitRadius = 40 + Math.random() * 16;
        wm.orbitSpeed = (Math.random() < 0.5 ? -1 : 1) * 0.015;
        wm.orbitRetarget = 60;
      }
      wm.orbitRetarget = (wm.orbitRetarget || 0) - dt;
      if (wm.orbitRetarget <= 0) {
        wm.orbitRetarget = 80 + Math.random() * 160;
        wm.orbitSpeed = (Math.random() < 0.5 ? -1 : 1) * (0.008 + Math.random() * 0.02);
        wm.orbitRadiusTarget = 28 + Math.random() * 40;
      }
      const radiusGoal = wm.orbitRadiusTarget || wm.orbitRadius;
      wm.orbitRadius += (radiusGoal - wm.orbitRadius) * 0.03 * dt;
      wm.orbitAngle += wm.orbitSpeed * dt;
      const targetX = this.player.x + Math.cos(wm.orbitAngle) * wm.orbitRadius;
      const targetY = this.player.y + Math.sin(wm.orbitAngle) * wm.orbitRadius * 0.7;
      wm.x += (targetX - wm.x) * 0.14 * dt;
      wm.y += (targetY - wm.y) * 0.14 * dt;
      wm.tilt = Math.sin(wm.orbitAngle) * 0.4;

      // İtiş izi (Trail)
      if (!wm.trail) wm.trail = [];
      if ((this.frames || 0) % 2 === 0) {
        wm.trail.unshift({ x: wm.x, y: wm.y + 8, alpha: 0.6 });
        if (wm.trail.length > 5) wm.trail.pop();
      }

      // Atış Sayacı & Ateşleme
      wm.shootTimer = (wm.shootTimer || 0) + dt;
      if (wm.shootTimer >= shootInterval) {
        wm.shootTimer = 0;

        const color = bulletColor;
        this.playerBullets.push({
          x: wm.x,
          y: wm.y - 8,
          vx: (Math.random() - 0.5) * 0.2,
          vy: bulletVy,
          damage: petDmg,
          w: bulletWidth,
          h: bulletHeight,
          color: color,
          isWingmanBullet: true,
          piercing: wmLevel >= 3,
          isCrit: false,
          maxRange: 640,
          traveled: 0
        });
        this.particles.spawnExplosion(wm.x, wm.y - 8, color, 1, 0.4);
        sounds.playLaser();
      }
    }
  }

  drawWingmen() {
    if (!this.player) return;
    const wmLevel = this.player.upgrades.wingman || 0;
    if (wmLevel <= 0 || !this.player.wingmen || this.player.wingmen.length === 0) return;

    const skin = this.skins[this.currentSkinId] || this.skins.cyberpunk;
    const primaryColor = this.player.isFever ? '#ffbe0b' : (skin.primary || '#00f0ff');

    for (let wm of this.player.wingmen) {
      // 0. İtiş Partikül / Trail İzi Çizimi
      if (wm.trail && wm.trail.length > 0) {
        for (let i = 0; i < wm.trail.length; i++) {
          const t = wm.trail[i];
          t.alpha *= 0.85;
          ctx.save();
          ctx.fillStyle = primaryColor;
          ctx.globalAlpha = Math.max(0, t.alpha * 0.4);
          ctx.beginPath();
          ctx.arc(t.x, t.y, 1.6 * (1 - i / wm.trail.length), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      this.drawMiniJet(wm.x, wm.y, wm.tilt || 0, 0.55);
    }
  }

  drawMiniJet(x, y, tilt, scale = 1) {
    const skin = this.skins[this.currentSkinId] || this.skins.cyberpunk;
    const primary = this.player.isFever ? '#ffbe0b' : (skin.primary || '#00f0ff');
    const secondary = this.player.isFever ? '#ffffff' : (skin.secondary || '#7dd3fc');
    const cockpit = this.player.isFever ? '#ffffff' : (skin.cockpit || '#fef08a');
    const r = 18;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt || 0);
    ctx.scale(scale, scale);

    const flame = 9 + Math.sin((this.frames || 0) * 0.5) * 3;
    ctx.fillStyle = skin.flame || primary;
    ctx.beginPath();
    ctx.moveTo(-6, r * 0.55);
    ctx.lineTo(-3.4, r * 0.55 + flame);
    ctx.lineTo(-1.2, r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1.2, r * 0.55);
    ctx.lineTo(3.4, r * 0.55 + flame);
    ctx.lineTo(6, r * 0.55);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.4);
    ctx.lineTo(r * 0.3, -r * 0.8);
    ctx.lineTo(r * 0.58, -r * 0.35);
    ctx.lineTo(r * 0.34, -r * 0.1);
    ctx.lineTo(r * 1.2, r * 0.5);
    ctx.lineTo(r * 1.05, r * 0.82);
    ctx.lineTo(r * 0.3, r * 0.55);
    ctx.lineTo(0, r * 0.36);
    ctx.lineTo(-r * 0.3, r * 0.55);
    ctx.lineTo(-r * 1.05, r * 0.82);
    ctx.lineTo(-r * 1.2, r * 0.5);
    ctx.lineTo(-r * 0.34, -r * 0.1);
    ctx.lineTo(-r * 0.58, -r * 0.35);
    ctx.lineTo(-r * 0.3, -r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.22, -r * 0.1);
    ctx.lineTo(r * 0.72, r * 0.35);
    ctx.lineTo(0, r * 0.22);
    ctx.lineTo(-r * 0.72, r * 0.35);
    ctx.lineTo(-r * 0.22, -r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cockpit;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.82);
    ctx.lineTo(r * 0.16, -r * 0.18);
    ctx.lineTo(0, r * 0.08);
    ctx.lineTo(-r * 0.16, -r * 0.18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -r * 0.08, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ana Döngü (120Hz/90Hz/60Hz ekranlarda pürüzsüz ve sabit hız garantisi)
  loop(timestamp = performance.now()) {
    if (!this.lastTime) this.lastTime = timestamp;
    let elapsed = timestamp - this.lastTime;
    this.lastTime = timestamp;

    if (elapsed > 100) elapsed = 100;
    const rawDt = Math.max(0.2, Math.min(2.0, elapsed / 16.667));
    let dt = rawDt;

    // Hitstop mikro-etkisi (Döngüyü dondurmadan yumuşak geçiş)
    if (this.particles && this.particles.hitstopTimer > 0) {
      this.particles.hitstopTimer -= dt;
    }

    // Ağır Çekim (Slow-Motion) Etkisi (Silah evriminde 1.5s freeze: dt *= 0.08)
    if (this.slowMoTimer > 0) {
      const slowScale = this.slowMoFactor !== undefined ? this.slowMoFactor : 0.08;
      dt *= slowScale;
      this.slowMoTimer--;
      if (this.slowMoTimer <= 0) {
        this.slowMoFactor = 0.25;
      }
    }

    // Oyun Ortası Modal (Level-Up / Sandık / Uzay Kaçakçısı) Yumuşak Giriş Yavaşlaması (~0.47 sn)
    let completedTransitionType = null;
    if (this.modalTransition) {
      if (this.state !== 'PLAYING' || this._pendingVictory) {
        this.modalTransition = null;
      } else {
        this.modalTransition.timer += rawDt;
        const dur = this.modalTransition.duration || 28;
        const progress = Math.min(1, this.modalTransition.timer / dur);
        const slowScale = Math.max(0.08, Math.pow(1 - progress, 1.85));
        dt *= slowScale;
        if (this.player) {
          this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer || 0, 60);
        }
        if (this.modalTransition.timer >= dur) {
          completedTransitionType = this.modalTransition.type;
          this.modalTransition = null;
        }
      }
    } else if (this.state === 'PLAYING' && this.resumeRampTimer > 0) {
      // Modal Kapanışı Sonrası Yumuşak Hızlanma (~0.55 sn 0.15x -> 1.0x)
      this.resumeRampTimer = Math.max(0, this.resumeRampTimer - rawDt);
      const dur = this.resumeRampDuration || 34;
      const progress = 1 - (this.resumeRampTimer / dur);
      const ease = 1 - Math.pow(1 - progress, 2.2);
      dt *= (0.15 + 0.85 * ease);
    }

    try {
      this.update(dt);
    } catch (err) {
      console.error("Kritik oyun döngüsü hatası engellendi:", err);
    }
    try {
      if (completedTransitionType && this.state === 'PLAYING' && !this._pendingVictory) {
        this.completeModalTransition(completedTransitionType);
      }
      this.draw();
    } catch (err) {
      console.error("Kritik çizim/geçiş hatası engellendi:", err);
    }
    requestAnimationFrame((t) => this.loop(t));
  }

  onLanguageChanged(newLang) {
    applyTranslationsToDOM();
    this.initLuckyWheel();
    this.updateWheelUI();
    if (this.renderLeaderboard) this.renderLeaderboard(this.lbMode || 'storm');
    if (this.renderLanguageGrid) this.renderLanguageGrid();
    if (this.updateSettingsToggles) this.updateSettingsToggles();
    this.updateMenuShipPreview();
    this.updatePilotRankDisplay();
    this.updateLevelDisplay();
    this.updateAudioButtons();
    if (this.refreshContinueButton) this.refreshContinueButton();
    if (this.updatePauseQuestDisplay) this.updatePauseQuestDisplay();
    if (this.renderTrophies) this.renderTrophies();
    if (this.renderTechUpgrades) this.renderTechUpgrades();
    if (this.renderMasteryTree) this.renderMasteryTree();
    if (this.renderCodex) this.renderCodex();
    const archetypeDesc = document.getElementById('archetype-desc');
    if (archetypeDesc && this.pilots) {
      const p = this.pilots[this.activeArchetype] || this.pilots.interceptor;
      const key = `pilot_${p.id}_desc`;
      archetypeDesc.textContent = (t(key) && t(key) !== key) ? t(key) : p.desc;
    }
    const hangarModal = document.getElementById('hangar-modal');
    if (hangarModal && !hangarModal.classList.contains('hidden')) {
      if (this.renderHangarSkins) this.renderHangarSkins();
      if (this.renderHangarDrones) this.renderHangarDrones();
      if (this.renderHangarTrails) this.renderHangarTrails();
      if (this.renderHangarBoosters) this.renderHangarBoosters();
    }
    if (dailyRewardModal && !dailyRewardModal.classList.contains('hidden')) {
      this.openDailyRewardModal();
    }
    const pauseModalEl = document.getElementById('pause-modal');
    if (pauseModalEl && !pauseModalEl.classList.contains('hidden') && this.state === 'PAUSED') {
      const stageEl = document.getElementById('pause-stage-text');
      const waveEl = document.getElementById('pause-wave-text');
      if (stageEl) stageEl.textContent = this.currentMode === 'classic' ? t('pause_stage_campaign', { n: this.selectedLevel || 1 }) : t('pause_stage_storm');
      if (waveEl) waveEl.textContent = t('pause_wave_n', { n: this.wave || 1 });
      this.renderPauseCodex();
    }
    this.updateHighScoreDisplay();
    this.checkDailyReward();
    this.renderMissions();
    const pauseSoundText = document.getElementById('pause-sound-text');
    if (pauseSoundText) {
      pauseSoundText.textContent = sounds.muted ? t('pause_sound_off') : t('pause_sound_on');
    }
    const gameoverModalEl = document.getElementById('gameover-modal');
    if (gameoverModalEl && !gameoverModalEl.classList.contains('hidden')) {
      this.updateGameOverRestartBtn();
    }
    const pauseVibrateText = document.getElementById('pause-vibrate-text');
    if (pauseVibrateText) {
      pauseVibrateText.textContent = vibrate.enabled ? t('pause_vibrate_on') : t('pause_vibrate_off');
    }
  }
}

// Oyunu Güvenli Başlat (DOMContentLoaded kaçırma ve siyah ekran koruması)
function bootGame() {
  try {
    const game = new Game();
    try { notifications.init(); } catch (e) {}
    game.loop();
  } catch (err) {
    console.error("Oyun başlatma hatası:", err);
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootGame);
} else {
  bootGame();
}
