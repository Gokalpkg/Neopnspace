import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getGame } from './harness.js';
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from '../src/i18n.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}\n         ${err.stack || err.message}`);
    failed++;
  }
}

console.log('==============================================================================');
console.log(' v1.8.44 RETENTION / FTUE / NEXT-GOAL / D1 HOOK / AAB SIZE SUITE');
console.log('==============================================================================');

test('1. Stage 1 Mini-Boss pacing: spawns at 26s, fair HP=68, shootTimer=68, epic chest when evo ready', () => {
  const game = getGame();
  const gameSrc = fs.readFileSync(path.join(ROOT, 'src', 'game.js'), 'utf8');
  assert.ok(gameSrc.includes('this.gameTime >= 26 && !this.intermissionEvents.stage1MiniBoss'), 'Stage 1 Mini-Boss should trigger at 26s');
  assert.ok(gameSrc.includes('const stage1FirstMult = isFirstStage1Clear ? 0.85 : 1.0;'), 'Stage 1 first-clear boss should use 0.85x HP mult');

  game.enemies = [];
  const mb = game.spawnStage1MiniBoss(1.0);
  assert.strictEqual(mb.hp, 68, 'Stage 1 Mini-Boss HP must be 68');
  assert.strictEqual(mb.maxHp, 68);
  assert.strictEqual(mb.shootTimer, 68, 'Stage 1 Mini-Boss opening shootTimer must be 68');
  assert.strictEqual(mb.isStage1MiniBoss, true);
});

test('2. Run 1 Crystal Guarantee (>= 180 CR) fires once on Flight 1 and never repeats', () => {
  const game = getGame();
  localStorage.removeItem('neon_first_run_crystal_floor');
  game.totalCrystals = 40;
  game.crystalsEarnedThisRun = 40;

  const added1 = game.applyFirstRunCrystalGuarantee(1);
  assert.strictEqual(added1, 140, 'Should add 140 CR to reach 180 CR floor');
  assert.strictEqual(game.totalCrystals, 180);
  assert.strictEqual(game.crystalsEarnedThisRun, 180);
  assert.strictEqual(localStorage.getItem('neon_first_run_crystal_floor'), '1');

  // Calling again on Flight 1 or Flight 2 must not grant extra crystals
  const addedRepeat = game.applyFirstRunCrystalGuarantee(1);
  assert.strictEqual(addedRepeat, 0);
  const addedRun2 = game.applyFirstRunCrystalGuarantee(2);
  assert.strictEqual(addedRun2, 0);

  // Edge case: Run 1 already earned 250 CR -> adds 0
  localStorage.removeItem('neon_first_run_crystal_floor');
  game.totalCrystals = 250;
  game.crystalsEarnedThisRun = 250;
  const addedHigh = game.applyFirstRunCrystalGuarantee(1);
  assert.strictEqual(addedHigh, 0);
  assert.strictEqual(game.totalCrystals, 250);
});

test('3. computeNextMetaGoal & renderNextGoalCard cover first upgrade, ship progress, and saving states', () => {
  const game = getGame();

  // Case A: 0 tech upgrades, 180 CR -> First Workshop Upgrade Ready! (100%, glowing CTA)
  game.totalCrystals = 180;
  game.techUpgrades = {};
  const g1 = game.computeNextMetaGoal();
  assert.ok(g1, 'Goal must be computed');
  assert.strictEqual(g1.type, 'workshop_first_ready');
  assert.strictEqual(g1.pct, 100);
  assert.strictEqual(g1.canAfford, true);

  const goRendered = game.renderNextGoalCard('go');
  assert.strictEqual(goRendered.type, 'workshop_first_ready');
  const vicRendered = game.renderNextGoalCard('victory');
  assert.strictEqual(vicRendered.type, 'workshop_first_ready');

  // Case B: 1+ tech upgrade, low CR -> Ship progress percentage & 'skins' tab routing
  game.techUpgrades = { dmg: 1 };
  game.totalCrystals = 10;
  const g2 = game.computeNextMetaGoal();
  assert.strictEqual(g2.type, 'ship_progress');
  assert.strictEqual(g2.targetTab, 'skins', 'Ship progress goal must target skins tab');
  assert.ok(g2.pct >= 0 && g2.pct < 100, 'Ship progress pct should be between 0 and 99');
  assert.strictEqual(g2.canAfford, false);

  // Verify CTA click routes to openHangar(nextShip.id, 'skins') instead of hardcoded 'tech'
  const origOpenHangar = game.openHangar;
  let capturedHangarArgs = null;
  game.openHangar = (skinId, tab) => { capturedHangarArgs = { skinId, tab }; };
  try {
    game.renderNextGoalCard('go');
    const goCta = document.getElementById('go-next-goal-cta');
    assert.ok(goCta && typeof goCta.onclick === 'function', 'go-next-goal-cta must bind onclick');
    goCta.onclick();
    assert.deepStrictEqual(capturedHangarArgs, { skinId: g2.nextShip.id, tab: 'skins' }, 'Ship goal CTA must open skins tab with nextShip focused');

    game.techUpgrades = {};
    game.totalCrystals = 220;
    game.renderNextGoalCard('victory');
    const vicCta = document.getElementById('victory-next-goal-cta');
    vicCta.onclick();
    assert.deepStrictEqual(capturedHangarArgs, { skinId: null, tab: 'tech' }, 'Workshop goal CTA must open tech tab');
  } finally {
    game.openHangar = origOpenHangar;
  }

  // Case C: 0 tech upgrades, low CR -> Workshop progress percentage
  game.techUpgrades = {};
  game.totalCrystals = 20;
  const g3 = game.computeNextMetaGoal();
  assert.strictEqual(g3.type, 'workshop_progress');
  assert.strictEqual(g3.targetTab, 'tech');
  assert.ok(g3.pct > 0 && g3.pct < 100);
  assert.strictEqual(g3.canAfford, false);
});

test('4. 7-Day / Day-2 Striker Drone Menu Hook: hidden on Flight 0, visible after Flight 1', () => {
  const game = getGame();
  const hookBtn = document.getElementById('menu-d1-streak-hook');
  assert.ok(hookBtn, '#menu-d1-streak-hook element must exist in DOM');

  // Flight 0 -> hidden
  localStorage.setItem('neon_games_played', '0');
  game.pilotStats = { ...(game.pilotStats || {}), totalFlights: 0 };
  game.updateMenuD1StreakHook();
  assert.ok(hookBtn.classList.contains('hidden'), 'D1 hook must stay hidden on Flight 0');

  // After Flight 1 -> visible & ready for Day 1 claim
  localStorage.setItem('neon_games_played', '1');
  localStorage.removeItem('neon_daily_reward_date');
  localStorage.removeItem('neon_daily_streak');
  game.pilotStats.totalFlights = 1;
  game.updateMenuD1StreakHook();
  assert.ok(!hookBtn.classList.contains('hidden'), 'D1 hook must be visible after Flight 1');
  assert.ok(hookBtn.classList.contains('d1-hook-ready'), 'Day 1 claimable should highlight hook');

  // Day 1 claimed -> shows Day 2 Tomorrow Striker Drone hook
  const today = game.getLocalTodayStr();
  localStorage.setItem('neon_daily_reward_date', today);
  localStorage.setItem('neon_daily_streak', '1');
  localStorage.removeItem('neon_drone_striker_bought');
  game.droneLevels = { ...(game.droneLevels || {}), striker: 0 };
  game.updateMenuD1StreakHook();
  assert.ok(!hookBtn.classList.contains('hidden'));
  assert.ok(!hookBtn.classList.contains('d1-hook-ready'));
  const dotsEl = document.getElementById('d1-hook-dots');
  assert.ok(dotsEl && dotsEl.innerHTML.includes('d1-hook-dot'), '7-day progress dots must render');
});

test('5. All 22 v1.8.44 i18n keys exist across all 9 languages with 0 emojis and 0 stray Turkish chars', () => {
  const requiredKeys = [
    'meta_goal_workshop_first_title',
    'meta_goal_workshop_ready_title',
    'meta_goal_workshop_cta',
    'meta_goal_ship_progress',
    'meta_goal_ship_ready',
    'meta_goal_workshop_progress',
    'toast_first_run_crystal_bonus',
    'd1_hook_day1_claim',
    'd1_hook_day2_tomorrow',
    'd1_hook_day2_ready',
    'd1_hook_streak_progress',
    'd1_hook_cta_claim',
    'd1_hook_cta_view',
    'victory_stage_cleared_title',
    'victory_all_cleared_title',
    'victory_all_cleared_sub',
    'victory_stage1_subtitle',
    'victory_stage_sub',
    'victory_next_stage_reward',
    'victory_campaign_done_btn',
    'victory_hangar_stage1_cta',
    'float_tactical_shield'
  ];
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const turkishOnlyChars = /[ğĞşŞıİ]/;

  assert.strictEqual(SUPPORTED_LANGUAGES.length, 9, 'Must support 9 languages');
  for (const langObj of SUPPORTED_LANGUAGES) {
    const code = langObj.code;
    const dict = TRANSLATIONS[code];
    assert.ok(dict, `Missing dictionary for ${code}`);
    for (const key of requiredKeys) {
      const val = dict[key];
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing key "${key}" in ${code}`);
      assert.ok(!emojiRegex.test(val), `Emoji found in ${code}.${key}: ${val}`);
      if (code !== 'tr-TR') {
        assert.ok(!turkishOnlyChars.test(val), `Stray Turkish char in ${code}.${key}: ${val}`);
      }
    }
  }
});

test('6. AAB Size Optimization: compact Android splash, removed unused bloat, active promo images intact', () => {
  const nodpiSplash = path.join(ROOT, 'android/app/src/main/res/drawable-nodpi/splash.jpg');
  assert.ok(fs.existsSync(nodpiSplash), 'drawable-nodpi/splash.jpg must exist');
  assert.ok(fs.statSync(nodpiSplash).size < 450 * 1024, 'Optimized splash.jpg must be < 450 KB');

  const removedDupes = [
    'android/app/src/main/res/drawable/splash.png',
    'android/app/src/main/res/drawable-port-mdpi/splash.png',
    'android/app/src/main/res/drawable-port-hdpi/splash.png',
    'android/app/src/main/res/drawable-port-xhdpi/splash.png',
    'android/app/src/main/res/drawable-port-xxhdpi/splash.png',
    'android/app/src/main/res/drawable-port-xxxhdpi/splash.png',
    'public/splash.jpg',
    'public/icon.jpg'
  ];
  for (const rel of removedDupes) {
    assert.ok(!fs.existsSync(path.join(ROOT, rel)), `Bloat asset should be removed: ${rel}`);
  }

  const activeAssets = [
    'public/kaunos_games.png',
    'public/games/neonspace.png',
    'public/games/blockfreeze.png',
    'public/games/kirmatas.png',
    'public/icon.svg'
  ];
  for (const rel of activeAssets) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Active asset must remain intact: ${rel}`);
  }
});

console.log('==============================================================================');
console.log(` v1.8.44 SUITE RESULT: ${passed} passed, ${failed} failed`);
console.log('==============================================================================');
if (failed > 0) process.exit(1);
process.exit(0);
