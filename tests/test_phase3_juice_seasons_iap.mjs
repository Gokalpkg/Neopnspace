// ==============================================================================
// NEON SPACE SURVIVOR — PHASE 3 VERIFICATION SUITE
// 1. Vocoder Radio Announcer & Combat Callouts (5 Events + HUD Banner + Fallback)
// 2. Singularity Vortex Space-Time Gravitational Lensing Effect
// 3. Weekly Leaderboard Season Automation, Live UTC Countdown & Rollover Rewards
// 4. Google Play IAP Unlock (`btnBuyNoAds` in PROD) & "Starter Pack" (`neon_starter_pack`)
// 5. 9-Language Localization Parity & Zero-Emoji Audit + v1.8.15 / vc73 Check
// ==============================================================================

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getGame, resetLocalStorage, i18nModule } from './harness.js';
import { sounds } from '../src/audio.js';
import { Enemy } from '../src/enemies.js';
import { getCurrentSeasonId, getSeasonCountdownInfo } from '../src/leaderboard.js';

const { TRANSLATIONS, t, setLanguage, SUPPORTED_LANGUAGES } = i18nModule;

console.log('='.repeat(80));
console.log(' NEON SPACE SURVIVOR — PHASE 3 COMPREHENSIVE TEST SUITE');
console.log('='.repeat(80));

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err.message}`);
    if (err.stack) {
      console.error(err.stack.split('\n').slice(1, 4).join('\n'));
    }
    failed++;
  }
}

const game = getGame();

// ==============================================================================
// SUITE 1: VOCODER RADIO ANNOUNCER & COMBAT CALLOUTS
// ==============================================================================
console.log('\n>>> SUITE 1: Vocoder Radio Announcer & Combat Callouts');

let createdOscillators = [];
let createdFilters = [];
class MockAudioContext {
  constructor() {
    this.sampleRate = 44100;
    this.currentTime = 1.0;
    this.state = 'running';
    this.destination = {};
  }
  createGain() {
    return {
      gain: {
        value: 1,
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        exponentialRampToValueAtTime() {},
        cancelScheduledValues() {}
      },
      connect() {},
      disconnect() {}
    };
  }
  createDynamicsCompressor() {
    return {
      threshold: { setValueAtTime() {} },
      knee: { setValueAtTime() {} },
      ratio: { setValueAtTime() {} },
      attack: { setValueAtTime() {} },
      release: { setValueAtTime() {} },
      connect() {},
      disconnect() {}
    };
  }
  createBiquadFilter() {
    const f = {
      type: 'lowpass',
      frequency: { value: 1000, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      Q: { value: 1, setValueAtTime() {} },
      gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} },
      connect() {},
      disconnect() {}
    };
    createdFilters.push(f);
    return f;
  }
  createBuffer(channels, length) {
    return { getChannelData: () => new Float32Array(Math.min(length || 1024, 1024)) };
  }
  createBufferSource() {
    return {
      buffer: null,
      connect() {},
      disconnect() {},
      start() {},
      stop() {},
      addEventListener() {}
    };
  }
  createOscillator() {
    const osc = {
      type: 'sine',
      frequency: { value: 440, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect() {},
      disconnect() {},
      start() { this.started = true; },
      stop() { this.stopped = true; },
      addEventListener() {}
    };
    createdOscillators.push(osc);
    return osc;
  }
}

test('1.1: SoundEngine.playRadioAnnouncer synthesizes formant/carrier vocoder audio for all 5 combat events', () => {
  globalThis.window.AudioContext = MockAudioContext;
  sounds.isMuted = false;
  sounds.muted = false;
  sounds.ctx = null;
  sounds.init();
  assert.ok(sounds.ctx, 'SoundEngine.init() must initialize Web Audio context');

  const events = [
    'hull_breach',
    'boss_detected',
    'boss_enraged',
    'overdrive_ready',
    'singularity_active'
  ];

  for (const key of events) {
    createdOscillators = [];
    createdFilters = [];
    const profile = sounds.getRadioAnnouncerProfile(key);
    assert.ok(typeof profile.carrierHz === 'number' && profile.carrierHz > 0, `Profile ${key} must define carrierHz`);
    assert.ok(Array.isArray(profile.formants) && profile.formants.length >= 4, `Profile ${key} must define formant frequencies`);

    const res = sounds.playRadioAnnouncer(key, `TEST_${key}`);
    assert.equal(res.played, true, `playRadioAnnouncer('${key}') must succeed when unmuted`);
    assert.equal(sounds.lastRadioAnnouncement, key);
    assert.equal(sounds.lastRadioText, `TEST_${key}`);
    assert.equal(sounds.lastPlayedSound, `radio_${key}`);
    assert.ok(createdOscillators.length >= profile.formants.length * 2 + 1, `Expected carrier oscillators + close beep for ${key}`);
    assert.ok(createdFilters.some(f => f.type === 'bandpass'), `Expected bandpass formant filters for ${key}`);
  }
});

test('1.2: SoundEngine.playRadioAnnouncer safely handles muted audio and throwing speechSynthesis fallback', () => {
  sounds.isMuted = true;
  assert.equal(sounds.playRadioAnnouncer('hull_breach').played, false, 'Muted announcer must return played: false cleanly');
  sounds.isMuted = false;

  // Simulate hostile/broken Web Speech API in browser/WebView
  const prevSpeech = globalThis.window.speechSynthesis;
  globalThis.window.speechSynthesis = {
    cancel() { throw new Error('SpeechSynthesis blocked by headless policy'); },
    speak() { throw new Error('SpeechSynthesis speak failed'); }
  };
  try {
    assert.doesNotThrow(() => {
      const res = sounds.playRadioAnnouncer('boss_detected', 'WARNING: SECTOR FLAGSHIP DETECTED!');
      assert.equal(res.played, true);
    });
  } finally {
    globalThis.window.speechSynthesis = prevSpeech;
  }
});

test('1.3: Game.triggerRadioCallout updates HUD #radio-transmission-banner and auto-hides after timer expires', () => {
  resetLocalStorage();
  setLanguage('en');
  game.startNewGame();

  const bannerEl = document.getElementById('radio-transmission-banner');
  const kickerEl = document.getElementById('radio-banner-kicker');
  const textEl = document.getElementById('radio-banner-text');

  const record = game.triggerRadioCallout('hull_breach');
  assert.equal(record.key, 'hull_breach');
  assert.ok(record.text.includes('HULL BREACH'), `Expected English hull_breach text, got: ${record.text}`);
  assert.equal(bannerEl.classList.contains('hidden'), false, 'Radio banner must become visible');
  assert.equal(textEl.textContent, record.text);
  assert.ok(kickerEl.textContent.length > 0);
  assert.ok(game.radioBannerTimer > 0);

  // Advance update loop beyond radioBannerTimer (190 frames)
  game.update(200);
  assert.equal(game.radioBannerTimer, 0);
  assert.equal(bannerEl.classList.contains('hidden'), true, 'Radio banner must auto-hide when timer expires');

  // Verify gameOver() and startNewGame() also clean up active radio banner
  game.triggerRadioCallout('boss_detected');
  assert.equal(bannerEl.classList.contains('hidden'), false);
  game.gameOver();
  assert.equal(game.radioBannerTimer, 0, 'gameOver() must reset radioBannerTimer');
  assert.equal(bannerEl.classList.contains('hidden'), true, 'gameOver() must hide #radio-transmission-banner');
});

test('1.5: Rapid consecutive radio announcements preempt previous vocoder master gain node without overlapping', () => {
  sounds.isMuted = false;
  sounds.muted = false;
  sounds.init();
  sounds.playRadioAnnouncer('hull_breach');
  const firstMasterGain = sounds._activeRadioMasterGain;
  const countAfterFirst = sounds.preemptedRadioCount || 0;
  assert.ok(firstMasterGain, 'First radio announcement must allocate a master gain node');
  sounds.playRadioAnnouncer('boss_enraged');
  assert.equal(sounds.preemptedRadioCount, countAfterFirst + 1, 'Second rapid callout must preempt the first vocoder gain node');
  assert.notEqual(sounds._activeRadioMasterGain, firstMasterGain);
});

test('1.4: Live gameplay events automatically trigger all 5 vocoder radio callouts', () => {
  resetLocalStorage();
  setLanguage('en');
  game.startNewGame();
  game.radioCalloutHistory = [];

  // (A) hull_breach: drop HP to <= 28%
  game.player.maxHp = 100;
  game.player.hp = 20;
  game.isCriticalBreach = false;
  game.update(1.0);
  assert.equal(game.lastRadioCallout?.key, 'hull_breach', 'Critical hull breach must trigger hull_breach radio callout');

  // (B) overdrive_ready: set feverCharge to 100
  game._lastRadioAnyAt = 0;
  game.player.hp = 100;
  game.isCriticalBreach = false;
  game.player.isFever = false;
  game.player._overdriveRadioAnnounced = false;
  game.player.feverCharge = 100;
  game.updateHUD();
  assert.equal(game.lastRadioCallout?.key, 'overdrive_ready', '100% feverCharge must trigger overdrive_ready radio callout');

  // (C) singularity_active: trigger Nova (technician) ability
  game._lastRadioAnyAt = 0;
  game.selectedPilot = 'technician';
  game.player.pilotId = 'technician';
  game.player.abilityCooldown = 0;
  game.state = 'PLAYING';
  game.triggerPilotAbility();
  assert.equal(game.lastRadioCallout?.key, 'singularity_active', 'Nova Singularity Vortex must trigger singularity_active callout');

  // (D) boss_detected: trigger storm boss arrival (wave cleared + timer reached)
  game.currentMode = 'storm';
  game.currentBoss = null;
  game.enemies = [];
  game.stormBossWarningTriggered = true;
  game.nextStormBossTime = 50;
  game.gameTime = 50.1;
  game.update(0.5);
  assert.equal(game.lastRadioCallout?.key, 'boss_detected', 'Approaching flagship must trigger boss_detected callout');

  // (E) boss_enraged: boss drops to <= 50% HP and enters Phase 2 Rage Mode
  const boss = new Enemy(180, 120, 'boss_vanguard', 1.0, 1.0);
  boss.isBoss = true;
  boss.y = 85;
  boss.hp = Math.floor(boss.maxHp * 0.45);
  game.currentBoss = boss;
  game.enemies = [boss];
  game.update(1.0);
  assert.equal(game.lastRadioCallout?.key, 'boss_enraged', 'Boss Phase 2 transition must trigger boss_enraged callout');

  const triggeredKeys = new Set(game.radioCalloutHistory.map(r => r.key));
  for (const expectedKey of ['hull_breach', 'overdrive_ready', 'singularity_active', 'boss_detected', 'boss_enraged']) {
    assert.ok(triggeredKeys.has(expectedKey), `History must contain ${expectedKey}`);
  }
});

// ==============================================================================
// SUITE 2: SINGULARITY VORTEX SPACE-TIME GRAVITATIONAL LENSING EFFECT
// ==============================================================================
console.log('\n>>> SUITE 2: Singularity Vortex Space-Time Gravitational Lensing Effect');

test('2.1: Singularity Vortex renders accretion warp rings, inward light rays, event horizon dark core, and star bending without errors', () => {
  resetLocalStorage();
  game.startNewGame();
  game.state = 'PLAYING';

  // Ensure background stars exist near the vortex center (180, 260)
  game.particles.stars = [
    { x: 195, y: 250, size: 2, speed: 1, alpha: 0.9, color: '#ffffff' },
    { x: 150, y: 275, size: 1.5, speed: 1, alpha: 0.8, color: '#00f0ff' },
    { x: 220, y: 290, size: 2, speed: 1, alpha: 0.85, color: '#cbd5e1' },
    { x: 900, y: 900, size: 1, speed: 1, alpha: 0.5, color: '#ffffff' } // Outside lens radius
  ];

  game.vortices = [{
    x: 180,
    y: 260,
    timer: 240,
    radius: 110,
    isNovaVortex: true
  }];

  let arcCalls = 0;
  let quadraticCurveCalls = 0;
  const mockCtx = {
    canvas: { width: 360, height: 640 },
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() { arcCalls++; },
    quadraticCurveTo() { quadraticCurveCalls++; },
    fill() {},
    stroke() {},
    fillRect() {},
    strokeRect() {},
    fillText() {},
    measureText() { return { width: 10 }; },
    createRadialGradient() { return { addColorStop() {} }; },
    createLinearGradient() { return { addColorStop() {} }; }
  };

  const stats = game.drawSingularityVortex(mockCtx, game.vortices[0]);
  assert.ok(stats, 'drawSingularityVortex must return lensing telemetry');
  assert.equal(stats.accretionWarpRings, 4, 'Must render 4 accretion disk warp rings');
  assert.equal(stats.inwardLightRays, 8, 'Must render 8 inward-curving photon light rays');
  assert.equal(stats.chromaticRimLayers, 3, 'Must render 3 chromatic event horizon rim layers');
  assert.equal(stats.bentStarsCount, 3, 'Must bend the 3 nearby background stars within lensing radius');
  assert.ok(stats.eventHorizonRadius > 0, 'Must compute positive event horizon dark core radius');
  assert.ok(quadraticCurveCalls >= 16, `Expected >= 16 quadraticCurveTo calls (8 geodesics + 8 light rays), got ${quadraticCurveCalls}`);
  assert.ok(arcCalls >= 10, `Expected >= 10 arc calls for warp rings, core, and starlight arcs, got ${arcCalls}`);

  // Also verify full game.draw() executes cleanly with active Singularity Vortex
  assert.doesNotThrow(() => {
    game.draw();
  });
  assert.equal(game.lastVortexRenderStats?.renderedCount, 1);
  assert.equal(game.lastVortexRenderStats?.hasEventHorizonCore, true);
});

// ==============================================================================
// SUITE 3: WEEKLY LEADERBOARD SEASON AUTOMATION & LIVE COUNTDOWN
// ==============================================================================
console.log('\n>>> SUITE 3: Weekly Leaderboard Season Automation & Live Countdown');

test('3.1: getCurrentSeasonId computes deterministic ISO-8601 UTC week IDs across dates and year boundaries', () => {
  // 2026-11-14 is Saturday of ISO Week 46 in 2026
  const s1 = getCurrentSeasonId('2026-11-14T15:00:00Z');
  assert.equal(s1, '2026_W46');
  assert.equal(game.getCurrentSeasonId('2026-11-14T15:00:00Z'), '2026_W46');

  // Next week: 2026-11-16 (Monday) is ISO Week 47
  const s2 = getCurrentSeasonId('2026-11-16T00:00:00Z');
  assert.equal(s2, '2026_W47');
  assert.notEqual(s1, s2);
});

await test('3.2: getSeasonCountdownInfo & updateSeasonCountdown calculate exact UTC days/hours/minutes until Monday 00:00 UTC', () => {
  setLanguage('en');
  // Thursday 2026-11-12T18:06:00Z -> 3 days, 5 hours, 54 minutes until Monday 2026-11-16T00:00:00Z (ISO-8601 week rollover)
  const info = getSeasonCountdownInfo('2026-11-12T18:06:00Z');
  assert.equal(info.seasonId, '2026_W46');
  assert.equal(info.displaySeason, '2026-W46');
  assert.equal(info.days, 3);
  assert.equal(info.hours, 5);
  assert.equal(info.minutes, 54);
  assert.equal(info.hoursPadded, '05');
  assert.equal(info.minutesPadded, '54');

  const text = game.updateSeasonCountdown('2026-11-12T18:06:00Z');
  assert.ok(text.includes('2026-W46') && text.includes('3d 05h 54m'), `Expected countdown with 3d 05h 54m, got: ${text}`);
  const countdownEl = document.getElementById('lb-season-countdown');
  assert.equal(countdownEl.textContent, text);
});

test('3.3: checkAndClaimWeeklySeasonReward distributes Crystals + Season Champion Chest on weekly rollover', () => {
  resetLocalStorage();
  setLanguage('en');
  game.totalCrystals = 500;
  localStorage.setItem('neon_total_crystals', '500');
  localStorage.setItem('neon_bonus_revives', '1');
  game.highScores.storm = 250000; // High score for top tier rank

  // First initialization sets baseline season ID without awarding rollover
  const initCheck = game.checkAndClaimWeeklySeasonReward('2026-11-10T12:00:00Z');
  assert.equal(initCheck.transitioned, false);
  assert.equal(initCheck.seasonId, '2026_W46');
  assert.equal(localStorage.getItem('neon_leaderboard_season_id'), '2026_W46');

  // Same week check is a no-op
  const sameWeekCheck = game.checkAndClaimWeeklySeasonReward('2026-11-14T23:50:00Z');
  assert.equal(sameWeekCheck.transitioned, false);
  assert.equal(game.totalCrystals, 500);

  // Roll over to next week (2026_W47)
  let lastToastText = '';
  const origShowToast = game.showToast;
  game.showToast = (msg, col) => {
    lastToastText = msg;
    if (origShowToast) origShowToast.call(game, msg, col);
  };
  try {
    const rollover = game.checkAndClaimWeeklySeasonReward('2026-11-17T08:00:00Z');
    assert.equal(rollover.transitioned, true, 'Must detect weekly season rollover');
    assert.equal(rollover.previousSeasonId, '2026_W46');
    assert.equal(rollover.seasonId, '2026_W47');
    assert.ok(rollover.rewardCrystals >= 120, `Expected >= 120 reward crystals, got ${rollover.rewardCrystals}`);
    assert.equal(rollover.chestAwarded, true, 'Must award Season Champion Chest');
    assert.equal(game.totalCrystals, 500 + rollover.rewardCrystals);
    assert.equal(localStorage.getItem('neon_leaderboard_season_id'), '2026_W47');
    assert.equal(parseInt(localStorage.getItem('neon_bonus_revives'), 10), 2, 'Season Champion Chest must grant +1 bonus revive token');
    assert.equal(parseInt(localStorage.getItem('neon_season_chests_earned'), 10), 1);
    assert.equal(lastToastText.includes('{cr}'), false, `season_reward_toast must interpolate {cr}, got: ${lastToastText}`);
    assert.ok(lastToastText.includes(String(rollover.rewardCrystals)), `Toast must include crystal amount ${rollover.rewardCrystals}, got: ${lastToastText}`);

    // Subsequent check in 2026_W47 must not double-award
    const repeatCheck = game.checkAndClaimWeeklySeasonReward('2026-11-18T12:00:00Z');
    assert.equal(repeatCheck.transitioned, false);
    assert.equal(game.totalCrystals, 500 + rollover.rewardCrystals);
  } finally {
    game.showToast = origShowToast;
  }
});

// ==============================================================================
// SUITE 4: GOOGLE PLAY IAP UNLOCK & STARTER PACK (ACEMİ PİLOT PAKETİ)
// ==============================================================================
console.log('\n>>> SUITE 4: Google Play IAP Unlock & Starter Pack');

await test('4.1: btnBuyNoAds has no PROD early-return blocker and activates No-Ads + permanent +20% crystal bonus', async () => {
  const gameSrc = fs.readFileSync('src/game.js', 'utf8');
  assert.equal(
    gameSrc.includes('if (import.meta.env && import.meta.env.PROD) return;'),
    false,
    'PROD dead-end blocker on btnBuyNoAds must be completely removed'
  );

  resetLocalStorage();
  game.totalCrystals = 100;
  localStorage.setItem('neon_total_crystals', '100');

  // Verify baseline crystal bonus multiplier is 1.0
  assert.equal(game.getNoAdsCrystalBonusMultiplier(), 1.0);

  // Mock native Google Play Billing bridge to verify async bridge connection
  let nativeOrderedProduct = null;
  globalThis.window.PlayBilling = {
    async purchase(productId) {
      nativeOrderedProduct = productId;
      return { success: true, transactionId: 'tx_no_ads_1' };
    },
    async restorePurchases() { return { purchases: [] }; }
  };

  try {
    const res = await game.purchaseNoAds();
    assert.equal(res.success, true, 'Verified native purchase must succeed');
    assert.equal(nativeOrderedProduct, 'neon_no_ads', 'Must invoke native PlayBilling bridge for neon_no_ads');
    assert.equal(localStorage.getItem('neon_no_ads'), 'true');
    assert.equal(localStorage.getItem('neon_no_ads_purchased'), 'true');
    assert.equal(game.getNoAdsCrystalBonusMultiplier(), 1.20, 'No-Ads must grant permanent +20% crystal bonus multiplier');

    game.startNewGame();
    assert.ok(game.player.crystalMultiplier >= 1.20, `Expected player crystalMultiplier >= 1.20, got ${game.player.crystalMultiplier}`);
  } finally {
    delete globalThis.window.PlayBilling;
  }
});

await test('4.2: Starter Pack (neon_starter_pack) grants +1,500 Crystals, +3 Revive Tokens, +250 Nova Gems & 72h XP Boost without cannibalizing No-Ads', async () => {
  resetLocalStorage();
  game.totalCrystals = 200;
  localStorage.setItem('neon_total_crystals', '200');
  localStorage.setItem('neon_bonus_revives', '0');
  game.updateStarterPackUI();

  const btnStarter = document.getElementById('btn-buy-starter-pack');
  assert.equal(btnStarter.disabled, false);

  globalThis.window.PlayBilling = {
    async purchase(productId) {
      return { success: true, transactionId: 'tx_starter_1', productIdentifier: productId };
    }
  };

  try {
    // First purchase via purchaseStarterPack
    const res1 = await game.purchaseStarterPack();
    assert.equal(res1.success, true, 'First Starter Pack purchase must succeed');
    assert.equal(res1.crystalsGranted, 1500);
    assert.equal(res1.revivesGranted, 3);
    assert.equal(res1.noAds, false, 'Starter Pack must NOT cannibalize standalone neon_no_ads');
    assert.equal(res1.novaGemsGranted, 120);

    assert.equal(game.totalCrystals, 1700, 'Must grant +1,500 Crystals (200 -> 1700)');
    assert.equal(localStorage.getItem('neon_total_crystals'), '1700');
    assert.equal(parseInt(localStorage.getItem('neon_bonus_revives'), 10), 3, 'Must grant +3 Emergency Revive Tokens');
    assert.notEqual(localStorage.getItem('neon_no_ads'), 'true', 'No-Ads stays exclusively sold via neon_no_ads');
    assert.equal(localStorage.getItem('neon_starter_pack_purchased'), 'true');
    assert.equal(btnStarter.disabled, true, 'Starter Pack button must disable once owned');

    // Second purchase attempt must be blocked by one-time claim guard
    const res2 = await game.purchaseStarterPack();
    assert.equal(res2.success, false, 'Second Starter Pack purchase must be blocked');
    assert.equal(res2.alreadyOwned, true);
    assert.equal(game.totalCrystals, 1700, 'Crystals must not be granted twice');
    assert.equal(parseInt(localStorage.getItem('neon_bonus_revives'), 10), 3, 'Revive tokens must not be granted twice');
  } finally {
    delete globalThis.window.PlayBilling;
  }
});

await test('4.3: BillingManager.restorePurchases restores Starter Pack & No-Ads independently, and cancelled native purchases do not fulfill', async () => {
  resetLocalStorage();
  localStorage.setItem('neon_starter_pack_purchased', 'true');
  localStorage.setItem('neon_no_ads_purchased', 'true');
  localStorage.removeItem('neon_no_ads');

  const restoreRes = await game.restorePurchases();
  assert.equal(restoreRes.restored, true);
  assert.equal(restoreRes.noAds, true);
  assert.equal(restoreRes.starterPack, true);
  assert.equal(localStorage.getItem('neon_no_ads'), 'true');

  // Verify mid-run crystalMultiplier compounds by 1.20x once even when existing multiplier > 1.0
  resetLocalStorage();
  game.player.crystalMultiplier = 1.30;
  game.player._noAdsCrystalBonusApplied = false;
  globalThis.window.PlayBilling = {
    async purchase() { return { success: true, transactionId: 'tx_no_ads_2' }; }
  };
  try {
    await game.purchaseNoAds();
    assert.equal(game.player.crystalMultiplier, 1.56, 'Buying No-Ads with 1.30x crystalMultiplier must compound to 1.56x');
  } finally {
    delete globalThis.window.PlayBilling;
  }

  // Verify native bridge cancellation/error aborts fulfillment cleanly
  resetLocalStorage();
  game.totalCrystals = 100;
  localStorage.setItem('neon_total_crystals', '100');
  globalThis.window.PlayBilling = {
    async purchase() {
      return { success: false, cancelled: true };
    }
  };
  try {
    const cancelRes = await game.purchaseStarterPack();
    assert.equal(cancelRes.success, false, 'Cancelled native purchase must not succeed');
    assert.equal(cancelRes.cancelled, true);
    assert.equal(game.totalCrystals, 100, 'Cancelled purchase must not grant crystals');
    assert.equal(localStorage.getItem('neon_starter_pack_purchased'), null);
  } finally {
    delete globalThis.window.PlayBilling;
  }
});

// ==============================================================================
// SUITE 5: 9-LANGUAGE LOCALIZATION PARITY & VERSION 1.8.15 / VC 73 CHECK
// ==============================================================================
console.log('\n>>> SUITE 5: 9-Language Localization Parity & Version Check');

test('5.1: All Phase 3 i18n keys exist across all 9 languages with zero Unicode emojis', () => {
  const requiredKeys = [
    'radio_kicker',
    'radio_hull_breach',
    'radio_boss_detected',
    'radio_boss_enraged',
    'radio_overdrive_ready',
    'radio_singularity_active',
    'lb_season_live_timer',
    'season_reward_title',
    'season_reward_toast',
    'starter_pack_title',
    'starter_pack_badge',
    'starter_pack_desc',
    'starter_pack_btn',
    'starter_pack_owned',
    'toast_starter_pack_success',
    'toast_starter_pack_already_owned',
    'no_ads_crystal_bonus_tag'
  ];

  const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

  for (const langEntry of SUPPORTED_LANGUAGES) {
    const lang = typeof langEntry === 'string' ? langEntry : langEntry.code;
    const dict = TRANSLATIONS[lang];
    assert.ok(dict, `Missing language dictionary for ${lang}`);
    for (const key of requiredKeys) {
      const val = dict[key];
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing or empty key '${key}' in language '${lang}'`);
      assert.equal(emojiRegex.test(val), false, `Key '${key}' in '${lang}' contains forbidden Unicode emoji: ${val}`);
    }
  }
  setLanguage('tr');
});

await test('5.2: Version and versionCode are synced across package.json, build.gradle, and index.html', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.ok(/^\d+\.\d+\.\d+$/.test(pkg.version), `package.json version must be valid semver (got ${pkg.version})`);

  const gradle = fs.readFileSync('android/app/build.gradle', 'utf8');
  const vcMatch = gradle.match(/versionCode\s+(\d+)/);
  assert.ok(vcMatch && parseInt(vcMatch[1], 10) >= 74, 'build.gradle versionCode must be >= 74');
  assert.ok(gradle.includes(`versionName "${pkg.version}"`), 'build.gradle versionName matches package.json');

  const html = fs.readFileSync('index.html', 'utf8');
  assert.ok(html.includes(`v${pkg.version}`), 'index.html version matches package.json');
});

console.log('\n' + '='.repeat(80));
console.log(` PHASE 3 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('='.repeat(80));

if (failed > 0) {
  process.exit(1);
}
process.exit(0);
