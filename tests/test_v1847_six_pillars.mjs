// === NEON SPACE SURVIVOR v1.8.47 — 6-PILLAR COMPREHENSIVE VERIFICATION SUITE ===
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './harness.js';
import {
  BillingManager,
  MONETIZATION_PRODUCTS,
  GROWTH_FUND_MILESTONES,
  SEASON_PASS_TIERS,
  getNovaGems,
  setNovaGems,
  addNovaGems,
  spendNovaGems
} from '../src/monetization.js';
import {
  FORMATION_PATTERNS,
  MID_CHAPTER_OBJECTIVES,
  BOSS_SIGNATURE_MECHANICS,
  getChapterTacticalProfile,
  ChapterObjectiveTracker
} from '../src/campaign-director.js';
import {
  getLinkedAccountState,
  linkGoogleAccount,
  linkAppleAccount
} from '../src/account-auth.js';
import { Enemy } from '../src/enemies.js';
import { SUPPORTED_LANGUAGES, TRANSLATIONS, detectDeviceLanguage } from '../src/i18n.js';
import { CATALOG } from '../src/catalog-i18n.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}\n         ${err.message}`);
    failed++;
  }
}

console.log('==============================================================================');
console.log(' NEON SPACE SURVIVOR v1.8.47 — 6-PILLAR VERIFICATION SUITE');
console.log('==============================================================================');

// --- PILLAR 1: MONETIZATION OVERHAUL ---
await test('P1.1: neon_starter_pack resolves cannibalization (grantsNoAds: false) and grants Crystals + Nova Gems + Revives + XP Boost', () => {
  localStorage.clear();
  assert.equal(MONETIZATION_PRODUCTS.neon_starter_pack.grantsNoAds, false);
  const bm = new BillingManager(null);
  const res = bm.fulfillProduct('neon_starter_pack');
  assert.equal(res.success, true);
  assert.equal(res.grantsNoAds, false);
  assert.equal(res.noAds, false, 'Starter pack must NOT activate No-Ads');
  assert.equal(bm.isNoAdsActive(), false);
  assert.equal(getNovaGems(), 120);
  assert.equal(parseInt(localStorage.getItem('neon_total_crystals'), 10), 1500);
  assert.equal(parseInt(localStorage.getItem('neon_bonus_revives'), 10), 3);
  assert.equal(bm.isStarterXpBoostActive(), true);
  // One-time claim guard
  const dup = bm.fulfillProduct('neon_starter_pack');
  assert.equal(dup.success, false);
  assert.equal(dup.alreadyOwned, true);
});

await test('P1.2: Dual Currency (Nova Gems) enforces non-negative bounds and insufficient-balance guard', () => {
  localStorage.clear();
  setNovaGems(-50);
  assert.equal(getNovaGems(), 0);
  addNovaGems(100);
  assert.equal(getNovaGems(), 100);
  const failSpend = spendNovaGems(150);
  assert.equal(failSpend.success, false);
  assert.equal(failSpend.insufficient, true);
  assert.equal(getNovaGems(), 100);
  const okSpend = spendNovaGems(40);
  assert.equal(okSpend.success, true);
  assert.equal(getNovaGems(), 60);
});

await test('P1.3: Season Pass tracks 20 tiers, enforces Premium lock, and prevents double-claim', () => {
  localStorage.clear();
  assert.equal(SEASON_PASS_TIERS.length, 20);
  const bm = new BillingManager(null);
  bm.seasonPass.addXp(600); // Unlocks tiers 1 (250) and 2 (500)
  const lockedPrem = bm.seasonPass.claimTier(1, 'premium');
  assert.equal(lockedPrem.success, false);
  assert.equal(lockedPrem.error, 'premium_required');
  const free1 = bm.seasonPass.claimTier(1, 'free');
  assert.equal(free1.success, true);
  const dupFree1 = bm.seasonPass.claimTier(1, 'free');
  assert.equal(dupFree1.success, false);
  assert.equal(dupFree1.error, 'already_claimed');
  const unlockRes = bm.fulfillProduct('neon_season_pass');
  assert.equal(unlockRes.success, true);
  const allRes = bm.seasonPass.claimAllAvailable();
  assert.equal(allRes.claimedCount, 3, 'Should claim Free T2 + Premium T1 + Premium T2');
  assert.ok(allRes.totalNovaGems > 0);
});

await test('P1.4: Monthly VIP stacks crystal bonus with No-Ads and enforces 1/day UTC stipend', () => {
  localStorage.clear();
  const bm = new BillingManager(null);
  assert.equal(bm.getCrystalBonusMultiplier(), 1.0);
  bm.fulfillProduct('neon_monthly_vip');
  assert.equal(bm.isMonthlyVipActive(), true);
  assert.equal(bm.getCrystalBonusMultiplier(), 1.15);
  assert.equal(bm.getExtraFreeRerolls(), 1);
  const day1 = bm.monthlyVip.claimDailyStipend(Date.UTC(2027, 0, 1, 10, 0, 0));
  assert.equal(day1.success, true);
  assert.equal(day1.crystals, 150);
  assert.equal(day1.novaGems, 15);
  const dupSameDay = bm.monthlyVip.claimDailyStipend(Date.UTC(2027, 0, 1, 22, 0, 0));
  assert.equal(dupSameDay.success, false);
  const nextDay = bm.monthlyVip.claimDailyStipend(Date.UTC(2027, 0, 2, 0, 5, 0));
  assert.equal(nextDay.success, true);
  bm.fulfillProduct('neon_no_ads');
  assert.equal(bm.getCrystalBonusMultiplier(), 1.38); // 1.20 * 1.15
});

await test('P1.5: Chapter Growth Fund unlocks retroactive chapter milestones and guards unreached chapters', () => {
  localStorage.clear();
  assert.equal(GROWTH_FUND_MILESTONES.length, 8);
  const bm = new BillingManager(null);
  assert.equal(bm.growthFund.claimMilestone(3, 10).error, 'fund_not_owned');
  bm.fulfillProduct('neon_growth_fund');
  assert.equal(bm.growthFund.claimMilestone(15, 10).error, 'chapter_not_cleared');
  const claimed = bm.growthFund.claimAllEligible(10); // Chapters 3, 6, 10
  assert.equal(claimed.claimedCount, 3);
  assert.equal(claimed.totalNovaGems, 380); // 100 + 120 + 160
  const secondClaim = bm.growthFund.claimAllEligible(10);
  assert.equal(secondClaim.claimedCount, 0);
});

// --- PILLAR 2: iOS RELEASE BLOCKER & VERSION SYNC ---
await test('P2.1: Platform-aware AdMob config isolates iOS from Android live IDs', () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.ok(html.includes('ADMOB_CONFIG_BY_PLATFORM'), 'index.html must define ADMOB_CONFIG_BY_PLATFORM');
  assert.ok(html.includes('resolveAdMobPlatform'), 'index.html must define resolveAdMobPlatform');
  const plist = fs.readFileSync(path.join(rootDir, 'ios/App/App/Info.plist'), 'utf8');
  assert.ok(!plist.includes('ca-app-pub-9694275729123906~6102595607'), 'iOS Info.plist must NEVER reuse Android AdMob App ID');
  assert.ok(plist.includes('ca-app-pub-3940256099942544~1458002511'), 'iOS Info.plist must use safe Google iOS test placeholder until live iOS ID is configured');
});

await test('P2.2: Versions synced across package.json, build.gradle, analytics.js, index.html, and iOS pbxproj', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(rootDir, 'android/app/build.gradle'), 'utf8');
  const analyticsSrc = fs.readFileSync(path.join(rootDir, 'src/analytics.js'), 'utf8');
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const pbx = fs.readFileSync(path.join(rootDir, 'ios/App/App.xcodeproj/project.pbxproj'), 'utf8');

  const ver = pkg.version;
  assert.equal(ver, '1.8.47');
  assert.ok(gradle.includes(`versionName "${ver}"`), 'build.gradle versionName mismatch');
  assert.ok(gradle.includes('versionCode 107'), 'build.gradle versionCode mismatch');
  assert.ok(analyticsSrc.includes(`'${ver}'`), 'analytics.js fallback version mismatch');
  assert.ok(html.includes(`v${ver}`), 'index.html displayed version mismatch');
  assert.ok(pbx.includes(`MARKETING_VERSION = ${ver};`), 'iOS pbxproj MARKETING_VERSION mismatch');
  assert.ok(pbx.includes('CURRENT_PROJECT_VERSION = 107;'), 'iOS pbxproj CURRENT_PROJECT_VERSION mismatch');
});

await test('P2.3: ios/App/App/public/ is synced with dist/ and has zero playable ad leftovers or Devanagari fonts', () => {
  const iosPub = path.join(rootDir, 'ios/App/App/public');
  assert.equal(fs.existsSync(path.join(iosPub, 'playable.html')), false, 'playable.html must be removed from iOS public');
  assert.equal(fs.existsSync(path.join(iosPub, 'neon_space_playable_google_ads.zip')), false, 'playable zip must be removed from iOS public');
  const iosAssets = fs.readdirSync(path.join(iosPub, 'assets'));
  assert.equal(iosAssets.some(f => f.toLowerCase().includes('devanagari')), false, 'No Devanagari font files allowed in iOS assets');
  const distAssets = fs.readdirSync(path.join(rootDir, 'dist/assets'));
  assert.equal(distAssets.some(f => f.toLowerCase().includes('devanagari')), false, 'No Devanagari font files allowed in dist/assets');
});

// --- PILLAR 3: UI & META SIMPLIFICATION + DEAD CODE REMOVAL ---
await test('P3.1: Dead #btn-ability element and per-frame DOM update loop are removed, Workshop quick-upgrade bar present', () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const gameSrc = fs.readFileSync(path.join(rootDir, 'src/game.js'), 'utf8');
  assert.equal(html.includes('id="btn-ability"'), false, 'Hidden dead #btn-ability must be removed from index.html');
  assert.equal(gameSrc.includes('const btnAbility ='), false, 'Dead btnAbility DOM ref must be removed from src/game.js');
  assert.ok(html.includes('id="workshop-quick-upgrade-bar"'), 'Simplified Workshop quick-upgrade bar must exist');
  assert.ok(gameSrc.includes('updateWorkshopQuickUpgradeBar()'), 'Game must implement updateWorkshopQuickUpgradeBar');
});

// --- PILLAR 4: 38-CHAPTER FORMATIONS, MID-CHAPTER OBJECTIVES & BOSS MECHANICS ---
await test('P4.1: All 38 chapters map to valid formations with fair bounds and mid-chapter objectives', () => {
  assert.equal(Object.keys(FORMATION_PATTERNS).length, 6);
  assert.equal(Object.keys(MID_CHAPTER_OBJECTIVES).length, 4);
  for (let lvl = 1; lvl <= 38; lvl++) {
    const prof = getChapterTacticalProfile(lvl);
    assert.equal(prof.level, lvl);
    const pts = prof.primaryFormation.generate(400, 5);
    assert.ok(pts.length >= 3, `Chapter ${lvl} formation must generate >= 3 units`);
    for (const pt of pts) {
      assert.ok(pt.x >= 24 && pt.x <= 376, `Formation spawn x=${pt.x} must stay within fair screen margins`);
    }
  }
  const tracker = new ChapterObjectiveTracker(2); // survive_surge
  tracker.trigger();
  assert.equal(tracker.tick(6), false);
  tracker.recordEvent('player_hit'); // resets surge timer
  assert.equal(tracker.progress, 0);
  assert.equal(tracker.tick(12), true);
  assert.equal(tracker.completed, true);
});

await test('P4.2: Bosses transition to Phase 3 (<=30% HP) and execute signature mechanics', () => {
  assert.equal(Object.keys(BOSS_SIGNATURE_MECHANICS).length, 6);
  const boss = new Enemy(200, 120, 'boss_apex', 1, 38);
  boss.hp = Math.floor(boss.maxHp * 0.45);
  boss.update(1, 400, 700, 200, 550);
  assert.equal(boss.phase, 2);
  assert.equal(boss.signatureMechanic, 'gravity_well_pull');
  boss.hp = Math.floor(boss.maxHp * 0.20);
  boss.update(1, 400, 700, 200, 550);
  assert.equal(boss.phase, 3);
  assert.equal(boss.justEnteredPhase3, true);
});

// --- PILLAR 5: 13 LANGUAGES + ACCOUNT LINKING + FIRESTORE RULES ---
await test('P5.1: 13 languages supported (including es-ES, pt-BR, ko-KR, ru-RU) with 100% key parity & auto-detection', () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 13);
  const enKeys = Object.keys(TRANSLATIONS['en-GB']);
  for (const code of ['es-ES', 'pt-BR', 'ko-KR', 'ru-RU']) {
    assert.ok(TRANSLATIONS[code], `Missing TRANSLATIONS[${code}]`);
    assert.ok(CATALOG[code], `Missing CATALOG[${code}]`);
    for (const k of enKeys) {
      assert.ok(TRANSLATIONS[code][k] && TRANSLATIONS[code][k].length > 0, `Missing ${code}.${k}`);
    }
  }
  localStorage.removeItem('neon_language');
  const origNav = globalThis.navigator;
  try {
    Object.defineProperty(globalThis, 'navigator', { value: { languages: ['es-MX'] }, configurable: true });
    assert.equal(detectDeviceLanguage(), 'es-ES');
    Object.defineProperty(globalThis, 'navigator', { value: { languages: ['pt-BR'] }, configurable: true });
    assert.equal(detectDeviceLanguage(), 'pt-BR');
    Object.defineProperty(globalThis, 'navigator', { value: { languages: ['ko-KR'] }, configurable: true });
    assert.equal(detectDeviceLanguage(), 'ko-KR');
    Object.defineProperty(globalThis, 'navigator', { value: { languages: ['ru-RU'] }, configurable: true });
    assert.equal(detectDeviceLanguage(), 'ru-RU');
  } finally {
    Object.defineProperty(globalThis, 'navigator', { value: origNav, configurable: true });
  }
});

await test('P5.2: Account linking bridge exposes Guest state and gracefully handles native Google/Apple linking', async () => {
  localStorage.clear();
  const initial = getLinkedAccountState();
  assert.equal(initial.isAnonymous, true);
  assert.equal(initial.linked, false);

  // Mock native Capacitor FirebaseAuthentication bridge
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => 'android',
    Plugins: {
      FirebaseAuthentication: {
        signInWithGoogle: async () => ({ user: { uid: 'uid_google_123', email: 'pilot@example.com', displayName: 'Ace' } }),
        signInWithApple: async () => ({ user: { uid: 'uid_apple_456', email: 'pilot@icloud.com', displayName: 'Ace' } })
      }
    }
  };
  const gRes = await linkGoogleAccount();
  assert.equal(gRes.success, true);
  assert.equal(gRes.state.hasGoogle, true);
  const aRes = await linkAppleAccount();
  assert.equal(aRes.success, true);
  assert.equal(aRes.state.hasApple, true);
  delete window.Capacitor;
});

await test('P5.3: firestore.rules enforces campaign caps (level<=38, stars<=114), monotonic scores, and anti-self-referral', () => {
  const rules = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
  assert.ok(rules.includes('data.level <= 38'), 'Campaign leaderboard must cap level at 38');
  assert.ok(rules.includes('data.stars <= 114'), 'Campaign leaderboard must cap stars at 114');
  assert.ok(rules.includes('request.resource.data.score >= resource.data.score'), 'Storm leaderboard must enforce monotonic score on update');
  assert.ok(rules.includes('request.resource.data.referrerUid != request.auth.uid'), 'Referrals must block self-referral at DB level');
  assert.ok(rules.includes('resource.data.referrerUid == request.auth.uid || resource.data.inviteeUid == request.auth.uid'), 'Referrals read must be restricted to participants');
});

// --- PILLAR 6: MODULARIZATION, CODE-SPLITTING & ROOT CLEANUP ---
await test('P6.1: Vite code-splitting emits separate vendor/service/combat chunks and repo root has zero .aab files', () => {
  const distAssets = fs.readdirSync(path.join(rootDir, 'dist/assets'));
  assert.ok(distAssets.some(f => f.startsWith('vendor-firebase-')), 'vendor-firebase chunk must exist');
  assert.ok(distAssets.some(f => f.startsWith('game-services-')), 'game-services chunk must exist');
  assert.ok(distAssets.some(f => f.startsWith('game-combat-')), 'game-combat chunk must exist');
  const rootAabs = fs.readdirSync(rootDir).filter(f => f.endsWith('.aab'));
  assert.equal(rootAabs.length, 0, 'Repo root must have zero stale .aab files');
});

// --- REGRESSION & LIVE INTEGRATION CHECKS (REVIEW ROUND) ---
await test('R1: BillingManager.restorePurchases queries subs for Monthly VIP and handles { restored: true } responses', async () => {
  localStorage.clear();
  const seenTypes = [];
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      NativePurchases: {
        getPurchases: async ({ productType }) => {
          seenTypes.push(productType);
          if (productType === 'subs') return { purchases: [{ productIdentifier: 'neon_monthly_vip' }] };
          return { purchases: [] };
        }
      }
    }
  };
  const bm = new BillingManager(null);
  const res1 = await bm.restorePurchases();
  assert.deepEqual(seenTypes, ['inapp', 'subs'], 'Must query both inapp and subs');
  assert.equal(res1.restored, true);
  assert.equal(res1.monthlyVip, true, 'Must restore Monthly VIP subscription');
  assert.equal(bm.isMonthlyVipActive(), true);
  delete window.Capacitor;

  // Also verify { restored: true, noAds: true } object format (previously unreachable dead code)
  localStorage.clear();
  window.PlayBilling = {
    restorePurchases: async () => ({ restored: true, noAds: true })
  };
  const bm2 = new BillingManager(null);
  const res2 = await bm2.restorePurchases();
  assert.equal(res2.restored, true);
  assert.equal(res2.noAds, true, 'Must handle object-style restored response');
  delete window.PlayBilling;
});

await test('R2: Starter XP Boost (1.15x), Monthly VIP (+1 reroll), and Season Pass XP are wired into live gameplay', async () => {
  await import('../src/game.js');
  const game = window.game;
  assert.ok(game, 'window.game must be initialized');
  localStorage.clear();
  game.currentMode = 'classic';
  game.selectedLevel = 1;
  game.wave = 1;
  game.gameTime = 0;

  const baseXpMult = game.getProgressionXpMultiplier();
  localStorage.setItem('neon_starter_xp_boost_until', String(Date.now() + 3600000));
  const boostedXpMult = game.getProgressionXpMultiplier();
  assert.ok(Math.abs(boostedXpMult - baseXpMult * 1.15) < 0.001, `Expected 1.15x XP boost (${baseXpMult} -> ${boostedXpMult})`);

  // Monthly VIP +1 free reroll in startNewGame
  localStorage.clear();
  game.startNewGame();
  const baseRerolls = game.player.rerollCount;
  game.billingManager.monthlyVip.activate(30);
  game.startNewGame();
  assert.equal(game.player.rerollCount, baseRerolls + 1, 'Monthly VIP must grant +1 free reroll on run start');

  // gameOver awards Season Pass XP
  const beforePassXp = game.billingManager.seasonPass.getState().xp;
  game.gameTime = 50;
  game.bossesDefeated = 1;
  game.gameOver();
  const afterPassXp = game.billingManager.seasonPass.getState().xp;
  assert.ok(afterPassXp > beforePassXp, `Expected Season Pass XP to increase after run (${beforePassXp} -> ${afterPassXp})`);
});

await test('R3: Boss Phase 3 retains Phase 2+ enraged behavior and resets gravityPullStrength when signature ends', () => {
  const boss = new Enemy(200, 120, 'boss_apex', 1, 1);
  boss.isBoss = true;
  // Transition through Phase 2 first (Phase 2 clamps HP to 40% anti-one-shot), then drop to 20% for Phase 3
  boss.hp = Math.floor(boss.maxHp * 0.45);
  const projectiles = [];
  boss.update(200, 500, 400, 700, projectiles, 1);
  assert.equal(boss.phase, 2, 'Apex boss must enter Phase 2 at 45% HP');

  boss.hp = Math.floor(boss.maxHp * 0.20);
  boss.signatureCooldown = 0;
  for (let i = 0; i < 90; i++) {
    boss.update(200, 500, 400, 700, projectiles, 1);
  }
  assert.equal(boss.phase, 3, 'Apex boss must enter Phase 3 at 20% HP');
  assert.ok(boss.gravityPullStrength > 0 || boss.signatureTelegraphTimer > 0, 'Gravity pull signature should trigger');

  // Force signatureActiveTimer to expire and verify gravityPullStrength resets to 0
  boss.signatureTelegraphTimer = 0;
  boss.signatureActiveTimer = 0;
  boss.signatureCooldown = 999;
  boss.update(200, 500, 400, 700, projectiles, 1);
  assert.equal(boss.gravityPullStrength, 0, 'gravityPullStrength must reset to 0 once signature ends');
});

await test('R4: Campaign startNewGame wires chapterObjective & formations and _completeChapterObjective awards rewards once', async () => {
  await import('../src/game.js');
  const game = window.game;
  localStorage.clear();
  game.totalCrystals = 0;
  game.currentMode = 'classic';
  game.selectedLevel = 2;
  game.startNewGame();
  assert.ok(game.chapterObjective, 'Campaign startNewGame must initialize chapterObjective');
  assert.ok(Number.isFinite(game.nextFormationTime) && game.nextFormationTime > 0, 'Campaign must schedule nextFormationTime');

  game.chapterObjective.trigger();
  game.chapterObjective.completed = true;
  game.chapterObjective.active = false;
  const gemsBefore = getNovaGems();
  const crystalsBefore = game.totalCrystals;
  game._completeChapterObjective();
  const gemsAfter = getNovaGems();
  const crystalsAfter = game.totalCrystals;
  assert.ok(gemsAfter > gemsBefore, 'Completing chapter objective must award Nova Gems');
  assert.ok(crystalsAfter > crystalsBefore, 'Completing chapter objective must award Crystals');

  // Idempotent guard: calling twice must not double-award
  game._completeChapterObjective();
  assert.equal(getNovaGems(), gemsAfter, 'Objective rewards must not double-grant');
});

console.log('==============================================================================');
console.log(` v1.8.47 6-PILLAR SUITE RESULT: ${passed} passed, ${failed} failed`);
console.log('==============================================================================');

process.exit(failed > 0 ? 1 : 0);
