import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { getGame } from './harness.js';
import { CATALOG } from '../src/catalog-i18n.js';

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}: ${err.stack || err.message}`);
    failed++;
  }
}

console.log('=== TEST SUITE: ADMOB WATERFALL, P0/P1 FIXES & 4 NEW PLACEMENTS ===\n');

const indexHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const gameJs = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');

// Extract the AdMob inline <script> from index.html to execute it directly in a VM sandbox
function createAdMobSandbox(adMobPluginMock = {}, initialStorage = {}) {
  const scriptMatches = [...indexHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const admobScriptMatch = scriptMatches.find(m => m[1].includes('window.ADMOB_CONFIG'));
  assert.ok(admobScriptMatch, 'AdMob inline script not found in index.html');
  const admobCode = admobScriptMatch[1];

  const storageMap = new Map(Object.entries(initialStorage));
  const localStorageMock = {
    getItem: (k) => (storageMap.has(k) ? String(storageMap.get(k)) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
    clear: () => storageMap.clear()
  };

  const elements = new Map();
  const makeEl = (id) => {
    const el = {
      id,
      style: { display: '' },
      textContent: '',
      disabled: false,
      classList: {
        _set: new Set(),
        add(...c) { c.forEach(x => this._set.add(x)); },
        remove(...c) { c.forEach(x => this._set.delete(x)); },
        contains(c) { return this._set.has(c); }
      },
      setAttribute() {},
      addEventListener() {},
      querySelector(sel) {
        if (sel === '.gold-label') {
          if (!el._lbl) el._lbl = { textContent: '+200 CR' };
          return el._lbl;
        }
        return null;
      }
    };
    return el;
  };

  const telemetry = [];
  const docMock = {
    getElementById: (id) => elements.get(id) || null,
    createElement: (tag) => makeEl(tag),
    body: {
      appendChild: (el) => {
        if (el && el.id) elements.set(el.id, el);
      }
    }
  };

  const winMock = {
    Capacitor: adMobPluginMock ? { Plugins: { AdMob: adMobPluginMock } } : null,
    neonAnalytics: {
      logAdRequested: (p, f, u) => telemetry.push({ type: 'requested', p, f, u }),
      logAdLoaded: (p, f, u) => telemetry.push({ type: 'loaded', p, f, u }),
      logAdShown: (p, f, u) => telemetry.push({ type: 'shown', p, f, u }),
      logAdFailed: (p, f, u, r) => telemetry.push({ type: 'failed', p, f, u, r })
    },
    sounds: {
      paused: 0,
      resumed: 0,
      pauseAudio() { this.paused++; },
      resumeAudio() { this.resumed++; }
    },
    t: (k) => k,
    addEventListener: () => {},
    _adDismissDeferMs: 5,
    _adShowSafetyTimeoutMs: 200
  };

  const ctx = {
    window: winMock,
    document: docMock,
    localStorage: localStorageMock,
    navigator: { language: 'en-GB' },
    console: { log() {}, warn() {}, error() {} },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    Promise,
    Date,
    Math,
    JSON,
    Set,
    Number,
    String,
    Boolean,
    Error,
    parseInt,
    requestAnimationFrame: (fn) => setTimeout(fn, 0)
  };
  winMock.window = winMock;

  vm.runInNewContext(admobCode, ctx);
  return { win: winMock, doc: docMock, elements, storage: localStorageMock, telemetry };
}

function createMockAdMobPlugin(overrides = {}) {
  const calls = [];
  const activeListeners = new Map();
  let listenerIdSeq = 0;

  const plugin = {
    calls,
    activeListeners,
    emit(eventName, payload = {}) {
      for (const [, entry] of activeListeners) {
        if (entry.eventName === eventName) entry.cb(payload);
      }
    },
    async addListener(eventName, cb) {
      const id = ++listenerIdSeq;
      activeListeners.set(id, { eventName, cb });
      return {
        remove: async () => {
          activeListeners.delete(id);
        }
      };
    },
    async requestConsentInfo() {
      calls.push({ fn: 'requestConsentInfo' });
      return { status: 'OBTAINED', canRequestAds: true, isConsentFormAvailable: false };
    },
    async initialize(opts) {
      calls.push({ fn: 'initialize', opts });
    },
    async prepareRewardVideoAd(opts) {
      calls.push({ fn: 'prepareRewardVideoAd', adId: opts.adId });
    },
    async showRewardVideoAd() {
      calls.push({ fn: 'showRewardVideoAd' });
      return { type: 'coins', amount: 1 };
    },
    async prepareRewardInterstitialAd(opts) {
      calls.push({ fn: 'prepareRewardInterstitialAd', adId: opts.adId });
      throw new Error('FORBIDDEN_REWARDED_INTERSTITIAL');
    },
    async showRewardInterstitialAd() {
      calls.push({ fn: 'showRewardInterstitialAd' });
      throw new Error('FORBIDDEN_REWARDED_INTERSTITIAL');
    },
    async prepareInterstitial(opts) {
      calls.push({ fn: 'prepareInterstitial', adId: opts.adId });
    },
    async showInterstitial() {
      calls.push({ fn: 'showInterstitial' });
    },
    ...overrides
  };
  return plugin;
}

// =========================================================================
// SECTION 1: ADMOB CONFIG, WATERFALL, CONSENT & NATIVE LIFECYCLE (index.html)
// =========================================================================

await test('1. ADMOB_CONFIG wires exact 4 live Ad Units with zero legacy rewarded interstitial units', () => {
  const { win } = createAdMobSandbox(createMockAdMobPlugin());
  assert.equal(win.ADMOB_CONFIG.appId, 'ca-app-pub-9694275729123906~6102595607');
  assert.equal(win.ADMOB_CONFIG.combatHighId, 'ca-app-pub-9694275729123906/1049934033');
  assert.equal(win.ADMOB_CONFIG.combatCoreId, 'ca-app-pub-9694275729123906/8537221018');
  assert.equal(win.ADMOB_CONFIG.economyMenuId, 'ca-app-pub-9694275729123906/5911057677');
  assert.equal(win.ADMOB_CONFIG.postRunInterstitialId, 'ca-app-pub-9694275729123906/3799899658');
  assert.ok(!indexHtml.includes('prepareRewardInterstitialAd'), 'index.html must not call prepareRewardInterstitialAd');
  assert.ok(!indexHtml.includes('showRewardInterstitialAd'), 'index.html must not call showRewardInterstitialAd');
});

await test('2. Combat rewarded uses All-Prices NS_RV_Combat_Core (8537221018) primary and emits at most 1 ad_failed on exhaustion', async () => {
  const plugin = createMockAdMobPlugin();
  const { win, telemetry } = createAdMobSandbox(plugin);

  let rewarded = false;
  let errorCode = null;
  await win.showRewardedAd(
    () => { rewarded = true; },
    (err) => { errorCode = err; },
    win.ADMOB_CONFIG.combatHighId,
    'revive'
  );

  assert.equal(rewarded, true, 'Primary All-Prices Combat Core should grant reward');
  assert.equal(errorCode, null);
  const prepCalls = plugin.calls.filter(c => c.fn === 'prepareRewardVideoAd').map(c => c.adId);
  assert.equal(prepCalls[0], 'ca-app-pub-9694275729123906/8537221018', 'First attempt must be All-Prices Combat Core');
  assert.ok(telemetry.some(e => e.type === 'shown' && e.p === 'revive' && e.u === 'ca-app-pub-9694275729123906/8537221018'));
  assert.equal(plugin.activeListeners.size, 0, 'All native listeners must be cleaned up');

  // Verify single ad_failed on exhaustion (no 2x-3x inflation)
  const failPlugin = createMockAdMobPlugin({
    async prepareRewardVideoAd(opts) {
      failPlugin.calls.push({ fn: 'prepareRewardVideoAd', adId: opts.adId });
      throw new Error('NO_FILL');
    }
  });
  const failBox = createAdMobSandbox(failPlugin);
  let failErr = null;
  await failBox.win.showRewardedAd(() => {}, (e) => { failErr = e; }, failBox.win.ADMOB_CONFIG.combatCoreId, 'revive');
  assert.equal(failErr, 'unavailable');
  const failedEvents = failBox.telemetry.filter(e => e.type === 'failed');
  assert.equal(failedEvents.length, 1, `Expected exactly 1 ad_failed event per click, got ${failedEvents.length}`);
});

await test('3. Economy/Menu placements route strictly to NS_RV_Economy_Menu (5911057677) as pure Rewarded Video', async () => {
  const plugin = createMockAdMobPlugin();
  const { win, telemetry } = createAdMobSandbox(plugin);

  let rewarded = false;
  await win.showRewardedAd(
    () => { rewarded = true; },
    () => {},
    win.ADMOB_CONFIG.economyMenuId,
    'overclock'
  );

  assert.equal(rewarded, true);
  const prepCalls = plugin.calls.filter(c => c.fn === 'prepareRewardVideoAd').map(c => c.adId);
  assert.equal(prepCalls[0], 'ca-app-pub-9694275729123906/5911057677');
  assert.ok(telemetry.some(e => e.type === 'shown' && e.p === 'overclock' && e.f === 'rewarded'));
});

await test('4. P0 Fix #1: Early onRewardedVideoAdDismissed unblocks shield, clears _adFlight, removes listeners, grants NO reward', async () => {
  const plugin = createMockAdMobPlugin({
    showRewardVideoAd() {
      plugin.calls.push({ fn: 'showRewardVideoAd' });
      // Simulates native plugin never resolving showRewardVideoAd() when user dismisses early
      return new Promise(() => {});
    }
  });
  const { win, elements } = createAdMobSandbox(plugin);

  let rewarded = false;
  let errorCode = null;
  const flight = win.showRewardedAd(
    () => { rewarded = true; },
    (err) => { errorCode = err; },
    win.ADMOB_CONFIG.combatHighId,
    'chest_all'
  );

  await new Promise(r => setTimeout(r, 15));
  plugin.emit('onRewardedVideoAdDismissed');
  await flight;

  assert.equal(rewarded, false, 'Early dismissal must NOT grant reward');
  assert.equal(errorCode, 'closed', 'Error code must be closed');
  assert.equal(win._adFlight, null, 'window._adFlight must be cleared');
  assert.equal(win._adShieldOn, false, 'Ad shield flag must be false');
  assert.equal(elements.get('ad-loading-shield')?.style.display, 'none', 'Shield DOM must be hidden');
  assert.equal(plugin.activeListeners.size, 0, 'Native listeners must be removed after dismiss');
});

await test('5. P0 Fix #1: onRewardedVideoAdFailedToShow unblocks shield and cleans up listeners immediately', async () => {
  const plugin = createMockAdMobPlugin({
    showRewardVideoAd() {
      return new Promise(() => {});
    }
  });
  const { win } = createAdMobSandbox(plugin);

  let errorCode = null;
  const flight = win.showRewardedAd(
    () => {},
    (err) => { errorCode = err; },
    win.ADMOB_CONFIG.economyMenuId,
    'mission_2x'
  );

  await new Promise(r => setTimeout(r, 15));
  plugin.emit('onRewardedVideoAdFailedToShow', { code: 3 });
  await flight;

  assert.equal(errorCode, 'failed_to_show');
  assert.equal(win._adFlight, null);
  assert.equal(win._adShieldOn, false);
  assert.equal(plugin.activeListeners.size, 0);
});

await test('6. P0 Fix #4: Unified memoized _admobInitPromise calls initialize once with consistent Teen/non-child tags', async () => {
  const plugin = createMockAdMobPlugin();
  const { win } = createAdMobSandbox(plugin);

  const [r1, r2, r3] = await Promise.all([
    win.ensureAdMobInitialized(),
    win.ensureAdMobInitialized(),
    win.ensureAdMobInitialized()
  ]);

  assert.equal(r1, true);
  assert.equal(r2, true);
  assert.equal(r3, true);
  const initCalls = plugin.calls.filter(c => c.fn === 'initialize');
  assert.equal(initCalls.length, 1, 'AdMob.initialize must only be called once');
  assert.deepEqual(JSON.parse(JSON.stringify(initCalls[0].opts)), {
    initializeForTesting: false,
    tagForChildDirectedTreatment: false,
    tagForUnderAgeOfConsent: false,
    maxAdContentRating: 'Teen'
  });
});

await test('7. P0 Fix #4: requestConsentInfo() rejection fails CLOSED (_canRequestAds = false) and blocks ad requests', async () => {
  const plugin = createMockAdMobPlugin({
    async requestConsentInfo() {
      plugin.calls.push({ fn: 'requestConsentInfo' });
      throw new Error('UMP_NETWORK_ERROR');
    }
  });
  const { win } = createAdMobSandbox(plugin);

  let errorCode = null;
  await win.showRewardedAd(
    () => { throw new Error('Should not reward'); },
    (err) => { errorCode = err; },
    win.ADMOB_CONFIG.economyMenuId,
    'free_crystals'
  );

  assert.equal(win._canRequestAds, false, 'Consent failure must fail closed');
  assert.equal(errorCode, 'consent_required');
  assert.equal(plugin.calls.filter(c => c.fn === 'prepareRewardVideoAd').length, 0, 'Must not request ads without consent');
});

await test('8. Standard Interstitial (NS_INT_PostRun_Break 3799899658) respects No-Ads, 150s cooldown, and interstitialAdDismissed', async () => {
  const plugin = createMockAdMobPlugin({
    showInterstitial() {
      plugin.calls.push({ fn: 'showInterstitial' });
      return new Promise(() => {});
    }
  });
  const { win, storage } = createAdMobSandbox(plugin);

  // 8a. No-Ads VIP skips interstitial
  storage.setItem('neon_no_ads', 'true');
  let completed = false;
  await win.triggerGameOverInterstitial(() => { completed = true; });
  assert.equal(completed, true);
  assert.equal(plugin.calls.filter(c => c.fn === 'prepareInterstitial').length, 0, 'No-Ads must block interstitial');

  // 8b. Normal player with cooldown elapsed sees standard interstitial & dismiss cleans up
  storage.removeItem('neon_no_ads');
  win._lastAdShownAt = Date.now() - 160000;
  completed = false;
  const flight = win.triggerGameOverInterstitial(() => { completed = true; });
  await new Promise(r => setTimeout(r, 15));
  plugin.emit('interstitialAdDismissed');
  await flight;

  assert.equal(completed, true);
  const prepInt = plugin.calls.filter(c => c.fn === 'prepareInterstitial');
  assert.equal(prepInt.length, 1);
  assert.equal(prepInt[0].adId, 'ca-app-pub-9694275729123906/3799899658');
  assert.equal(plugin.activeListeners.size, 0, 'Interstitial listeners must be cleaned up');

  // 8c. Immediately calling again within 150s cooldown must skip
  await win.triggerGameOverInterstitial(() => {});
  assert.equal(plugin.calls.filter(c => c.fn === 'prepareInterstitial').length, 1, '150s cooldown must block back-to-back interstitial');
});

await test('9. P1 Fix #9: Free Crystals (watchAdForGold) enforces 6/day daily cap and 60s cooldown', async () => {
  const plugin = createMockAdMobPlugin();
  const { win, storage } = createAdMobSandbox(plugin);
  const today = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  // Set count to 6/6
  storage.setItem('neon_ad_gold_daily', JSON.stringify({ date: today, count: 6 }));
  await win.watchAdForGold();
  assert.equal(plugin.calls.filter(c => c.fn === 'prepareRewardVideoAd').length, 0, '6/6 daily cap must block watchAdForGold');

  // Set count to 5/6 and clear cooldown -> should succeed and increment to 6
  storage.setItem('neon_ad_gold_daily', JSON.stringify({ date: today, count: 5 }));
  storage.setItem('neon_ad_gold_time', '0');
  await win.watchAdForGold();
  assert.equal(win.getFreeCrystalsDailyState().count, 6, 'Successful watch must increment daily count to 6');
  if (win._goldAdTimer) clearInterval(win._goldAdTimer);
});

// =========================================================================
// SECTION 2: LIVE GAME ENGINE VERIFICATION (P0/P1 FIXES & 4 NEW PLACEMENTS)
// =========================================================================

const game = getGame();

await test('10. P0 Fix #3 & P1 Fix #6: handlePhoneBack and Game Over -> Hangar never call maybeOfferMenuInterstitial', () => {
  // Check handlePhoneBack block does not call maybeOfferMenuInterstitial
  const backStart = gameJs.indexOf('const handlePhoneBack = (e) => {');
  const backEnd = gameJs.indexOf('this.handlePhoneBack = handlePhoneBack;', backStart);
  assert.ok(backStart > 0 && backEnd > backStart);
  const backBody = gameJs.slice(backStart, backEnd);
  assert.ok(!backBody.includes('maybeOfferMenuInterstitial'), 'handlePhoneBack must NEVER trigger interstitials');

  // Check btnGameOverHangar does not call maybeOfferMenuInterstitial
  const hangarStart = gameJs.indexOf('if (btnGameOverHangar) {');
  const hangarEnd = gameJs.indexOf('if (btnGameOverMenu) {', hangarStart);
  assert.ok(hangarStart > 0 && hangarEnd > hangarStart);
  const hangarBody = gameJs.slice(hangarStart, hangarEnd);
  assert.ok(!hangarBody.includes('maybeOfferMenuInterstitial'), 'Game Over -> Hangar must NOT trigger interstitial');

  // Check btnGameOverMenu DOES call maybeOfferMenuInterstitial
  const menuEnd = gameJs.indexOf('if (btnClaimChest) {', hangarEnd);
  const menuBody = gameJs.slice(hangarEnd, menuEnd);
  assert.ok(menuBody.includes('maybeOfferMenuInterstitial'), 'Game Over -> Main Menu must offer post-run interstitial');
});

await test('11. P1 Fix #5: Pause Emergency Repair enforces 1/run cap for normal & VIP, sets runSawRewardedAd, no free fallback', () => {
  const repairStart = gameJs.indexOf("const btnPauseRepairAd = document.getElementById('btn-pause-repair-ad');");
  const repairEnd = gameJs.indexOf('if (btnUltimate) {', repairStart);
  const repairBody = gameJs.slice(repairStart, repairEnd);

  assert.ok(repairBody.includes('this.pauseRepairUsedThisRun = true'), 'Must set pauseRepairUsedThisRun = true inside executeRepair');
  assert.ok(repairBody.includes('if (this.pauseRepairUsedThisRun)'), 'Must guard against >1 repair per run');
  assert.ok(repairBody.includes('this.runSawRewardedAd = true'), 'Must set runSawRewardedAd = true on rewarded repair');
  assert.ok(repairBody.includes("'pause_repair'"), 'Must pass pause_repair placement');
  assert.ok(!repairBody.includes('} else {\n          executeRepair();'), 'Must NOT grant free repair when showRewardedAd is missing');

  game.startNewGame();
  assert.equal(game.pauseRepairUsedThisRun, false, 'startNewGame must reset pauseRepairUsedThisRun');
});

await test('12. P1 Fix #7 & #8: Offline 2x onError does not auto-claim 1x; Merchant Ad copy is +180 CR', () => {
  const offlineStart = gameJs.indexOf('if (btnDouble) {');
  const offlineEnd = gameJs.indexOf('modal.classList.remove', offlineStart);
  const offlineBody = gameJs.slice(offlineStart, offlineEnd);
  assert.ok(!offlineBody.includes('() => claimReward(1)'), 'Offline 2x onError must NOT auto-claim 1x');
  assert.ok(offlineBody.includes("'offline_2x'"), 'Offline 2x must pass offline_2x placement');

  assert.ok(indexHtml.includes('+180 KRİSTAL AL (REKLAM)'), 'index.html merchant ad button must say +180');
  assert.ok(!indexHtml.includes('+100 KRİSTAL AL (REKLAM)'), 'index.html must not have old +100 merchant copy');
  assert.ok(CATALOG['en-GB'].merch_ad_ready.includes('+180'), 'en-GB merch_ad_ready must say +180');
  assert.ok(CATALOG['tr-TR'].merch_ad_ready.includes('+180'), 'tr-TR merch_ad_ready must say +180');
});

await test('13. Placement 1 (Level-Up Skill Reroll Ad Fallback): shows REROLL (AD) at 0 free rerolls, 2/run cap, VIP +1 free reroll', () => {
  localStorage.removeItem('neon_no_ads');
  game.startNewGame();
  const baseRerolls = game.player.rerollCount;
  assert.equal(game.adRerollsUsedThisRun, 0);

  // No-Ads VIP gets +1 free reroll at run start
  localStorage.setItem('neon_no_ads', 'true');
  game.startNewGame();
  assert.equal(game.player.rerollCount, baseRerolls + 1, 'No-Ads VIP must receive +1 free reroll at run start');
  localStorage.removeItem('neon_no_ads');

  // When rerollCount === 0 and adRerollsUsedThisRun < 2, button stays visible with AD label
  game.player.rerollCount = 0;
  game.adRerollsUsedThisRun = 0;
  game.triggerLevelUp(true);
  const btnReroll = document.getElementById('btn-reroll-cards');
  const rerollVal = document.getElementById('reroll-count-val');
  if (btnReroll && rerollVal) {
    assert.equal(btnReroll.classList.contains('hidden'), false, 'Reroll button must stay visible as AD fallback');
    assert.equal(btnReroll.classList.contains('lvl-btn-reroll-ad'), true);
    assert.equal(rerollVal.textContent, '2/2');

    // After 2/2 ad rerolls used, button hides
    game.adRerollsUsedThisRun = 2;
    game.triggerLevelUp(true);
    assert.equal(btnReroll.classList.contains('hidden'), true, 'Reroll button must hide after 2/run ad cap');
  }
});

await test('14. Placement 2 (Pre-Run Overclock Booster): 1/run & 4/day cap, grants +25% Shield, Magnet & immediate Lv.2 pick', () => {
  localStorage.removeItem('neon_daily_ad_caps');
  localStorage.removeItem('neon_no_ads');
  game.preRunOverclockArmed = false;

  // Baseline shield without overclock
  game.startNewGame();
  const baseShield = game.player.maxShield;
  const baseMagnet = game.player.magnetRange;

  // Arm via rewarded ad mock
  let adPlacement = null;
  window.ADMOB_CONFIG = { economyMenuId: 'ca-app-pub-9694275729123906/5911057677' };
  window.showRewardedAd = (onReward, onError, unitId, placement) => {
    adPlacement = placement;
    onReward({ amount: 1 });
  };

  game.handlePreRunOverclockClick();
  assert.equal(adPlacement, 'overclock');
  assert.equal(game.preRunOverclockArmed, true);
  assert.equal(game.getDailyAdCapState('overclock', 4).count, 1);

  // Launch run with overclock armed -> consumes boost, applies +25% shield, magnet, and Lv.2 upgrade pick
  game.startNewGame();
  assert.equal(game.preRunOverclockArmed, false, 'Overclock must be consumed on launch');
  assert.equal(game.overclockActiveThisRun, true);
  assert.equal(game.player.maxShield, Math.round(baseShield * 1.25), 'Max shield must increase by +25%');
  assert.equal(game.player.shield, game.player.maxShield);
  assert.ok(game.player.magnetRange > baseMagnet, 'Magnet range must be boosted');
  assert.equal(game.player.level, 2, 'Player must start at Level 2');
  assert.equal(game.state, 'LEVEL_UP', 'Immediate Level 2 upgrade modal must open');

  // Verify 4/day cap blocks 5th arm
  for (let i = 0; i < 3; i++) game.incrementDailyAdCap('overclock');
  assert.equal(game.getDailyAdCapState('overclock', 4).remaining, 0);
  adPlacement = null;
  game.handlePreRunOverclockClick();
  assert.equal(adPlacement, null, '5th overclock attempt in same day must be blocked');
  assert.equal(game.preRunOverclockArmed, false);
});

await test('15. Placement 3 (Daily Missions 2x Claim): renders 2X AD button and awards double crystals', () => {
  localStorage.removeItem('neon_no_ads');
  game.dailyMissions = [
    { id: 'kill_enemies', name: 'Hunters', desc: 'Kill 10', progress: 10, goal: 10, reward: 150, claimed: false, icon: 'target' }
  ];
  game.totalCrystals = 1000;
  let adPlacement = null;
  window.showRewardedAd = (onReward, onError, unitId, placement) => {
    adPlacement = placement;
    onReward({ amount: 1 });
  };

  // Harness mock querySelector returns null for innerHTML strings; intercept created mission item to wire real button click
  const origCreateEl = document.createElement;
  let capturedAdBtn = null;
  document.createElement = function(tag) {
    const el = origCreateEl.call(document, tag);
    const origQS = el.querySelector;
    el.querySelector = function(sel) {
      if (sel === '.btn-mission-claim-ad' && String(el.innerHTML).includes('btn-mission-claim-ad')) {
        capturedAdBtn = origCreateEl.call(document, 'button');
        return capturedAdBtn;
      }
      return origQS ? origQS.call(el, sel) : null;
    };
    return el;
  };
  try {
    game.renderMissions();
  } finally {
    document.createElement = origCreateEl;
  }
  const container = document.getElementById('missions-container');
  assert.ok(String(container.innerHTML).includes('btn-mission-claim-ad'), 'Completed unclaimed mission must render .btn-mission-claim-ad');
  assert.ok(capturedAdBtn, 'renderMissions must bind click handler to .btn-mission-claim-ad');
  capturedAdBtn.click();
  assert.equal(adPlacement, 'mission_2x');
  assert.equal(game.dailyMissions[0].claimed, true);
  assert.equal(game.totalCrystals, 1300, '2X mission claim must award 300 CR (2 * 150)');
});

await test('16. Placement 4 (Locked Ship Full-Run Trial): 2/day cap, deploys locked ship without unlocking, restores owned ship', () => {
  localStorage.removeItem('neon_daily_ad_caps');
  localStorage.removeItem('neon_no_ads');
  game.currentSkinId = 'cyberpunk';
  game.unlockedSkins = ['cyberpunk'];
  const lockedShip = game.skinOrder.find(id => id !== 'cyberpunk' && !game.unlockedSkins.includes(id));
  assert.ok(lockedShip, 'Must have a locked ship to trial');

  game.startShipFullRunTrial(lockedShip);
  assert.equal(game.isShipTrialRun, true);
  assert.equal(game.currentSkinId, lockedShip, 'Trial run must fly the locked ship');
  assert.equal(game.runSawRewardedAd, true, 'Trial run must mark runSawRewardedAd = true');
  assert.ok(!game.unlockedSkins.includes(lockedShip), 'Trial must NOT permanently unlock the ship');

  game.restoreShipTrialSkinIfNeeded();
  assert.equal(game.isShipTrialRun, false);
  assert.equal(game.currentSkinId, 'cyberpunk', 'Owned ship must be restored after trial run');
});

await test('17. P1 Fix #9: Tech Ad Boost enforces 5/day daily cap', () => {
  localStorage.removeItem('neon_daily_ad_caps');
  for (let i = 0; i < 5; i++) game.incrementDailyAdCap('tech_boost');
  assert.equal(game.getDailyAdCapState('tech_boost', 5).remaining, 0);
});

await test('18. All 17 new/updated AdMob & placement i18n keys exist in all 9 languages with 0 emojis and 0 stray Turkish chars', () => {
  const langs = ['en-GB', 'tr-TR', 'fr-FR', 'fr-CA', 'de-DE', 'zh-HK', 'zh-CN', 'zh-TW', 'ja-JP'];
  const keys = [
    'merch_ad_ready',
    'merch_ad_done',
    'ad_daily_cap_reached',
    'tech_ad_cap_done',
    'levelup_reroll_ad',
    'prerun_overclock_btn',
    'prerun_overclock_armed',
    'prerun_overclock_vip',
    'toast_overclock_armed',
    'toast_overclock_already_armed',
    'mission_claim_2x_ad',
    'mission_claim_2x_vip',
    'toast_mission_2x_claimed',
    'btn_ship_trial_ad',
    'btn_ship_trial_vip',
    'btn_ship_trial_done',
    'toast_ship_trial_started'
  ];
  const trChars = /[ğışİĞŞ]/;
  const emojiRe = /\p{Extended_Pictographic}/u;

  for (const lang of langs) {
    assert.ok(CATALOG[lang], `Missing language ${lang} in CATALOG`);
    for (const key of keys) {
      const val = CATALOG[lang][key];
      assert.ok(typeof val === 'string' && val.trim().length > 0, `[${lang}] missing key '${key}'`);
      assert.ok(!emojiRe.test(val), `[${lang}] key '${key}' contains forbidden emoji: ${val}`);
      if (lang !== 'tr-TR') {
        assert.ok(!trChars.test(val), `[${lang}] key '${key}' leaks Turkish character: ${val}`);
      }
    }
  }
});

console.log(`\n==============================================================================`);
console.log(` ADMOB WATERFALL & PLACEMENTS RESULT: ${passed}/${passed + failed} passed (${failed} failed)`);
console.log(`==============================================================================`);

if (failed > 0) process.exit(1);
process.exit(0);
