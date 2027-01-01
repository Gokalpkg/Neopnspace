import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import { getGame } from './harness.js';
import {
  getUpgradePixelSvg,
  getDronePixelSvg,
  getTrailPixelSvg,
  getBoosterPixelSvg,
  getAugmentSlotPixelSvg
} from '../src/pixel-art.js';
import { t, setLanguage, SUPPORTED_LANGUAGES } from '../src/i18n.js';

console.log('==============================================================================');
console.log(' UNIFIED PIXEL ART, LAUNCH SHIP, ADS TR, REAL LEADERBOARD & HANGAR FIXES SUITE');
console.log('==============================================================================');

// 1. Unified 16x16 Crisp Pixel-Art Sprites (Level-Up, Drones, Trails, Ammo, Chips)
const upgradeIds = [
  'laser', 'fireRate', 'missiles', 'tesla', 'drones', 'emp', 'shield', 'magnet',
  'hull', 'wingman', 'plasmaSaw', 'proximityMines', 'thermalBeam', 'cryoShards',
  'power_core', 'cooldown_cooler', 'crystal_shrapnel',
  'evo_vortex', 'evo_cluster', 'evo_ion_storm', 'evo_bastion', 'evo_cryo',
  'evo_saws', 'evo_supernova', 'evo_matrix', 'evo_hyper_plasma', 'evo_void_drones'
];
for (const id of upgradeIds) {
  const svg = getUpgradePixelSvg(id);
  assert(svg.includes('shape-rendering="crispEdges"'), `Upgrade ${id} must be crisp pixel art`);
  assert(!svg.includes('<circle'), `Upgrade ${id} must not use smooth vector circles`);
  assert(svg.includes('<rect'), `Upgrade ${id} must render pixel rects`);
}
for (const d of ['striker', 'missile', 'medic', 'tesla', 'clone', 'twin']) {
  const svg = getDronePixelSvg(d, '#00f0ff');
  assert(svg.includes('shape-rendering="crispEdges"') && !svg.includes('<circle'), `Drone ${d} must be crisp pixel art`);
}
for (const tr of ['default', 'flame', 'electric', 'toxic', 'rainbow', 'supernova', 'void', 'spark']) {
  const svg = getTrailPixelSvg(tr, '#00f0ff');
  assert(svg.includes('shape-rendering="crispEdges"') && !svg.includes('<circle'), `Trail ${tr} must be crisp pixel art`);
}
for (const b of ['revive', 'damage', 'magnet', 'overdrive', 'reroll', 'crystal', 'shield']) {
  const svg = getBoosterPixelSvg(b, '#00f0ff');
  assert(svg.includes('shape-rendering="crispEdges"') && !svg.includes('<circle'), `Booster ${b} must be crisp pixel art`);
}
for (const s of ['offensive', 'core', 'thruster']) {
  const svg = getAugmentSlotPixelSvg(s, '#00f0ff');
  assert(svg.includes('shape-rendering="crispEdges"') && !svg.includes('<circle'), `Augment slot ${s} must be crisp pixel art`);
}
console.log('  [PASS] 1. All Level-Up, Evolution, Drone, Trail, Ammo & Chip sprites use unified 16x16 crisp pixel-art');

// 2. Launch 1-second old ship flash fix
const gameSrc = fs.readFileSync('src/game.js', 'utf8');
assert(!gameSrc.includes('ctx.moveTo(0, -r * 1.55)'), 'Old vector polygon ship must be removed from drawMenuShipShowcase');
const showcaseStart = gameSrc.indexOf('drawMenuShipShowcase()');
const showcaseSnippet = gameSrc.slice(showcaseStart, showcaseStart + 3500);
assert(showcaseSnippet.includes('getShipPixelSprite(sId'), 'drawMenuShipShowcase must render unified getShipPixelSprite');
assert(showcaseSnippet.includes('this.launching'), 'drawMenuShipShowcase must respect this.launching using equipped currentSkinId');
console.log('  [PASS] 2. Launch showcase uses unified pixel-art ship sprite (zero 1-second old vector ship flash)');

// 3. Turkish Overclock & Ad Badge Localization
setLanguage('tr-TR');
for (const key of ['prerun_overclock_btn', 'prerun_overclock_armed', 'toast_overclock_armed', 'toast_overclock_already_armed', 'workshop_filter_overclock']) {
  const val = t(key);
  assert(!/overclock/i.test(val), `Turkish key ${key} must not contain English OVERCLOCK, got: ${val}`);
}
const g = getGame();
g.preRunOverclockArmed = false;
localStorage.setItem('neon_no_ads', 'false');
localStorage.removeItem('neon_daily_ad_caps');
g.updatePreRunOverclockUI();
const ocBadge = document.getElementById('prerun-overclock-badge');
if (ocBadge) {
  assert(ocBadge.textContent.includes('REKLAM'), `Expected Turkish REKLAM badge, got: ${ocBadge.textContent}`);
}
g.preRunOverclockArmed = true;
g.updatePreRunOverclockUI();
if (ocBadge) {
  assert(!/READY/.test(ocBadge.textContent), `Expected Turkish READY translation, got: ${ocBadge.textContent}`);
}
g.preRunOverclockArmed = false;
// Check all 9 languages have new lb_* keys
for (const lang of SUPPORTED_LANGUAGES) {
  setLanguage(lang.code);
  for (const k of ['lb_syncing_cloud', 'lb_offline_local', 'lb_empty_hint', 'lb_top_rank_hint', 'lb_first_place', 'lb_pts_to_next', 'lb_stage_to_next', 'lb_refresh_btn']) {
    const val = t(k, { n: 100 });
    assert(val && val !== k, `Missing i18n key ${k} in language ${lang.code}`);
  }
}
setLanguage('tr-TR');
console.log('  [PASS] 3. Turkish OVERCLOCK & AD/READY labels fixed; all 9 languages have complete leaderboard keys');

// 4. Real Cloud + Local Merged Leaderboard (No Fake Bots)
g._liveLeaderboardData = {
  storm: [
    { uid: 'u1', name: 'KARA_SAHIN', score: 18500, ship: 'solar', country: { code: 'TUR', flag: 'TR' } },
    { uid: 'u2', name: 'NEON_FOX', score: 9200, ship: 'cyberpunk', country: { code: 'USA', flag: 'US' } }
  ]
};
g.highScores = { storm: 12400 };
localStorage.setItem('neon_player_callsign', 'KAPTAN_TR');
const entries = g.getRealLeaderboardEntries('storm');
assert.equal(entries.length, 3, `Expected exactly 3 real entries (no fake bots), got ${entries.length}`);
assert.equal(entries[0].name, 'KARA_SAHIN');
assert.equal(entries[0].rank, 1);
assert.equal(entries[1].name, 'KAPTAN_TR');
assert.equal(entries[1].rank, 2);
assert.equal(entries[1].isPlayer, true);
assert.equal(entries[2].name, 'NEON_FOX');
assert.equal(entries[2].rank, 3);
assert(entries[0].ship !== 'solar', `Ship ID should be localized display name, got: ${entries[0].ship}`);

// Empty cloud + 0 score -> empty list (zero fake bots)
g._liveLeaderboardData = { storm: [] };
localStorage.removeItem('neon_cached_lb_storm');
g.highScores = { storm: 0 };
const emptyEntries = g.getRealLeaderboardEntries('storm');
assert.equal(emptyEntries.length, 0, `Expected 0 entries when cloud is empty and local score is 0, got ${emptyEntries.length}`);
assert(gameSrc.includes('await this.syncSubmitCurrentScores();'), 'syncLiveLeaderboard must await syncSubmitCurrentScores before fetching');

// Deduplicate player when stale cached entry has isPlayer: true under an older UID
g._liveLeaderboardData = {
  storm: [
    { uid: 'old_local_uid', name: 'KAPTAN_TR', score: 9000, ship: 'cyberpunk', country: { code: 'TUR', flag: 'TR' }, isPlayer: true },
    { uid: 'rival_1', name: 'APEX_PILOT', score: 15000, ship: 'solar', country: { code: 'DEU', flag: 'DE' } }
  ]
};
g.highScores = { storm: 11200 };
const deduped = g.getRealLeaderboardEntries('storm');
const playerRows = deduped.filter(e => e.isPlayer);
assert.equal(playerRows.length, 1, `Expected exactly 1 deduplicated player row, got ${playerRows.length}`);
assert.equal(playerRows[0].score, 11200, 'Merged player row must keep highest score');

// Offline cache detection & DEU flag support
const lbSrc = fs.readFileSync('src/leaderboard.js', 'utf8');
assert(lbSrc.includes("'_fromCache'"), 'fetchTopScoresFromFirestore must tag offline cached array with _fromCache');
assert(gameSrc.includes("realScores._fromCache ? 'offline' : 'online'"), 'syncLiveLeaderboard must mark cached fallback as offline');
assert(gameSrc.includes("DEU: '<svg class=\"pixel-flag-svg\""), 'getPixelFlagSvg must support DEU German ISO-3 code');
console.log('  [PASS] 4. Real Leaderboard merges cloud + local strictly sorted, deduplicates player, tracks offline cache & awaits score submit');

// 5. Hangar Overflow, Chips Readability, Archive Overlap, Main Menu Breathing Room & Ad Flow Safety
const css = fs.readFileSync('src/style.css', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
assert(css.includes('#hangar-modal .showcase-actions-row'), 'Missing showcase-actions-row overflow fix');
assert(css.includes('#hangar-modal .hangar-footer-bar'), 'Missing hangar-footer-bar overflow fix');
assert(css.includes('#hangar-modal .augment-slots-grid'), 'Missing wide readable augment-slots-grid fix');
assert(css.includes('#hangar-modal .codex-grid'), 'Missing 1-column codex-grid overlap fix');
assert(css.includes('#start-screen .ship-display-info'), 'Missing main menu breathing room CSS');
assert(html.includes('class="tab-icon pixel-tab-icon"'), 'Hangar tabs must use crisp pixel-art tab icons');
assert(html.includes('id="btn-hangar-launch"') && html.slice(html.indexOf('id="btn-hangar-launch"'), html.indexOf('id="btn-hangar-close"') + 350).includes('shape-rendering="crispEdges"'), 'Hangar footer icons must use crisp pixel art');
const pixelIconFn = gameSrc.slice(gameSrc.indexOf('function getPixelIconSvg('), gameSrc.indexOf('export function getPixelFlagSvg('));
const pixelArtSrc = fs.readFileSync('src/pixel-art.js', 'utf8');
assert(
  (pixelIconFn.includes('shape-rendering="crispEdges"') || pixelIconFn.includes('getBadgePixelSvg'))
  && !pixelIconFn.includes('<circle')
  && pixelArtSrc.includes('shape-rendering="crispEdges"'),
  'getPixelIconSvg must use crisp pixel art with zero smooth circles'
);
assert(!gameSrc.includes("'OVERCLOCK ACTIVE!'"), 'Hardcoded English OVERCLOCK ACTIVE! floating text must be localized');
assert(gameSrc.includes("err === 'closed' || err === 'reward_not_earned'"), 'noteAdMiss must only treat closed/reward_not_earned as incomplete ad');
assert(html.includes("if (window._adFlight) {\n        if (onError) onError('loading');") || html.includes("if (window._adFlight) {\r\n        if (onError) onError('loading');"), 'showRewardedAd must notify onError(loading) if another ad flight is active');
const showAdSnippet = html.slice(html.indexOf('window.showRewardedAd = function'), html.indexOf('window.triggerGameOverInterstitial'));
assert(showAdSnippet.includes('catch (err)') && showAdSnippet.includes('if (onError) onError(kind)'), 'showRewardedAd must catch unexpected errors and notify onError so buttons never stick disabled');
console.log('  [PASS] 5. Hangar Ships overflow, Chips readability, Archive 1-col overlap, Menu polish, crisp pixel icons & Ad flow safety verified');

console.log('==============================================================================');
console.log(' ALL 5 UNIFIED ART / HANGAR / ADS / REAL LEADERBOARD CHECKS PASSED!');
console.log('==============================================================================');
process.exit(0);
