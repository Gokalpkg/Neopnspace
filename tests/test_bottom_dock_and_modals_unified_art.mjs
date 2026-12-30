import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import { getGame } from './harness.js';
import { getUiPixelIconSvg } from '../src/pixel-art.js';
import { t, setLanguage, SUPPORTED_LANGUAGES } from '../src/i18n.js';

console.log('==============================================================================');
console.log(' BOTTOM DOCK & ALL BOTTOM MODALS UNIFIED PIXEL-ART, MOBILE & I18N SUITE');
console.log('==============================================================================');

// 1. Unified 16x16 Crisp Pixel-Art UI Icons in src/pixel-art.js
const uiIconNames = [
  'dock_hangar', 'dock_missions', 'dock_menu', 'dock_supply', 'dock_leaderboard',
  'clock', 'gear', 'sound_on', 'sound_off', 'vibrate_on', 'vibrate_off',
  'music_note', 'play', 'reactor'
];
for (const name of uiIconNames) {
  const svg = getUiPixelIconSvg(name);
  assert(svg.includes('shape-rendering="crispEdges"'), `UI icon ${name} must use shape-rendering="crispEdges"`);
  assert(svg.includes('<rect'), `UI icon ${name} must render stepped <rect> pixels`);
  assert(!/<(circle|ellipse|polygon|line|polyline)\b/i.test(svg), `UI icon ${name} must not contain smooth vector primitives`);
}
console.log('  [PASS] 1. All 14 UI & Bottom Dock pixel-art icons render crisp stepped <rect> SVGs');

// 2. Static HTML Audit: Zero smooth SVGs in Bottom Dock, Main Menu & All Bottom Modals
const html = fs.readFileSync('index.html', 'utf8');
function extractSectionById(source, id) {
  const marker = `id="${id}"`;
  const start = source.indexOf(marker);
  assert(start !== -1, `Section ${id} not found in index.html`);
  // Find matching closing </div> by depth counting
  const openTagStart = source.lastIndexOf('<div', start);
  let idx = openTagStart;
  let depth = 0;
  const tagRe = /<\/?div\b/gi;
  tagRe.lastIndex = idx;
  let m;
  while ((m = tagRe.exec(source)) !== null) {
    if (m[0].startsWith('</')) depth--;
    else depth++;
    if (depth === 0) {
      return source.slice(openTagStart, tagRe.lastIndex + 1);
    }
  }
  throw new Error(`Unclosed div for ${id}`);
}

const auditedSections = [
  'start-screen',
  'menu-bottom-dock',
  'privacy-modal',
  'settings-modal',
  'more-games-modal',
  'daily-reward-modal',
  'welcome-pilot-modal',
  'lucky-wheel-modal',
  'offline-earnings-modal',
  'update-prompt-modal',
  'leaderboard-modal',
  'missions-modal',
  'stats-modal'
];

let totalSvgsAudited = 0;
for (const secId of auditedSections) {
  const snippet = extractSectionById(html, secId);
  const svgs = snippet.match(/<svg[\s\S]*?<\/svg>/gi) || [];
  for (const svg of svgs) {
    totalSvgsAudited++;
    assert(svg.includes('shape-rendering="crispEdges"'), `[${secId}] SVG missing shape-rendering="crispEdges": ${svg.slice(0, 100)}`);
    assert(!/<(circle|ellipse|polygon|line|polyline)\b/i.test(svg), `[${secId}] SVG contains smooth primitive: ${svg.slice(0, 120)}`);
    assert(!/<radialGradient/i.test(svg), `[${secId}] SVG contains smooth radialGradient: ${svg.slice(0, 120)}`);
  }
}
assert(totalSvgsAudited >= 40, `Expected at least 40 audited SVGs across dock & modals, got ${totalSvgsAudited}`);
console.log(`  [PASS] 2. Audited ${totalSvgsAudited} SVGs across Bottom Dock, Main Menu & 9 Modals: 100% crispEdges, 0 smooth primitives`);

// 3. Runtime DOM Verification: Missions, Daily Supply, Career Records, Leaderboard & Audio Toggles
setLanguage('tr-TR');
const g = getGame();

// 3a. Missions Modal
g.openMissions();
const missionsHtml = document.getElementById('missions-container').innerHTML;
assert(missionsHtml.includes('shape-rendering="crispEdges"'), 'Rendered mission items must use crisp pixel art icons');
assert(!/<(circle|polygon|line)\b/i.test(missionsHtml), 'Rendered mission items must have zero smooth SVG primitives');
g.closeMissions();

// 3b. Daily Supply Modal (Day 2 Striker Drone + Claim Play Icon)
localStorage.setItem('neon_daily_streak', '1');
localStorage.setItem('neon_daily_last_claim', '2020-01-01');
localStorage.removeItem('neon_drone_striker_bought');
if (g.droneLevels) g.droneLevels.striker = 0;
g.openDailyRewardModal();
const dailyGridHtml = document.getElementById('daily-streak-grid').innerHTML;
const claimBtnHtml = document.getElementById('btn-claim-daily').innerHTML;
assert(dailyGridHtml.includes('shape-rendering="crispEdges"'), 'Daily streak grid must use crisp pixel art');
assert(!/<(circle|polygon|line)\b/i.test(dailyGridHtml), 'Daily streak grid must not contain smooth SVG primitives');
assert(claimBtnHtml.includes('shape-rendering="crispEdges"') && !/<polygon\b/i.test(claimBtnHtml), 'Daily claim play button must use crisp pixel play icon');

// 3c. Career Records Tab
g.renderCareerRecords();
const careerHtml = document.getElementById('lb-career-view').innerHTML;
assert(careerHtml.includes('career-card-ico'), 'Career records cards must render crisp pixel icon frames');
assert(careerHtml.includes('shape-rendering="crispEdges"'), 'Career records icons must use crispEdges');
assert(!careerHtml.includes('M8 1L14 6L8 15L2 6Z'), 'Old diagonal vector crystal path must be removed from Career Records');

// 3d. Leaderboard Turkish Percentile (No English TOP %)
g._liveLeaderboardData = {
  storm: [
    { uid: 'u1', name: 'PILOT_ONE', score: 20000, ship: 'solar', country: { code: 'TUR', flag: 'TR' } }
  ]
};
g.highScores = { storm: 15000 };
g.lbMainTab = 'league';
g.renderLeaderboard('storm', false);
const pctEl = document.getElementById('lb-player-percentile');
assert(pctEl && !/TOP/i.test(pctEl.textContent), `Turkish leaderboard percentile must not contain English TOP, got: ${pctEl && pctEl.textContent}`);

// 3e. Audio / Vibrate Buttons
g.updateAudioButtons();
const soundBtnHtml = document.getElementById('btn-sound-menu').innerHTML;
const vibBtnHtml = document.getElementById('btn-vibrate-menu').innerHTML;
assert(soundBtnHtml.includes('shape-rendering="crispEdges"') && !/<line\b/i.test(soundBtnHtml), 'Sound toggle button must use crisp pixel icon');
assert(vibBtnHtml.includes('shape-rendering="crispEdges"') && !/<line\b/i.test(vibBtnHtml), 'Vibrate toggle button must use crisp pixel icon');

// 3f. Country Flags & Rank Delta Badges (Leaderboard)
const flagCodes = ['TUR', 'USA', 'GER', 'DEU', 'JPN', 'GBR', 'UK', 'FRA', 'AZE', 'KOR', 'BRA', 'CAN', 'ESP', 'ITA', 'NLD', 'SWE', 'AUS', 'GLB'];
for (const code of flagCodes) {
  const fsvg = g.getCountryFlagBadge({ code });
  assert(fsvg.includes('shape-rendering="crispEdges"'), `Flag ${code} must use shape-rendering="crispEdges"`);
  assert(!/<(circle|ellipse|path|polygon|polyline|line)\b/i.test(fsvg), `Flag ${code} must use crisp stepped <rect> only, got: ${fsvg.slice(0, 120)}`);
}
let sawNewRankBadge = false;
for (let r = 1; r <= 40; r++) {
  const dHtml = g.getRankDeltaHtml(r);
  if (dHtml.includes('<svg')) {
    assert(dHtml.includes('shape-rendering="crispEdges"'), `Rank delta SVG (rank ${r}) must use shape-rendering="crispEdges"`);
    assert(!/<polygon\b/i.test(dHtml), `Rank delta SVG (rank ${r}) must not use smooth <polygon>`);
  }
  if (dHtml.includes('rank-delta new')) {
    sawNewRankBadge = true;
    assert(!/\bNEW\b/.test(dHtml) && dHtml.includes('YENİ'), `Turkish rank-delta new badge must be localized YENİ, got: ${dHtml}`);
  }
}
assert(sawNewRankBadge, 'Expected at least one rank-delta new badge across ranks 1..40');

// 3g. Dynamic PGS Trophy & Settings No-Ads Icons in src/game.js
const gameSrc = fs.readFileSync('src/game.js', 'utf8');
assert(!gameSrc.includes('viewBox="0 0 24 24" width="16" height="16"'), 'Smooth Material 24x24 PGS trophy SVG must be removed from src/game.js');
assert(!gameSrc.includes('M10 2L4 8 2 6l-1 1 3 3 7-7z'), 'Smooth diagonal Settings No-Ads check path must be removed from src/game.js');
console.log('  [PASS] 3. Runtime DOM renders crisp pixel art in Missions, Daily Supply, Career, Leaderboard, Flags, Rank Delta & Audio toggles');

// 4. Turkish English-Leak Check & All 9 Languages Completeness
setLanguage('tr-TR');
assert.equal(t('dock_hangar'), 'HANGAR', 'TR dock_hangar must be concise HANGAR for 5-col 360px dock');
assert.equal(t('lb_rank_new'), 'YENİ', 'TR lb_rank_new must be YENİ');
assert(!/TOP/i.test(t('lb_view_top50')), `TR lb_view_top50 must not contain TOP: ${t('lb_view_top50')}`);
assert(!/TOP/i.test(t('lb_top_pct', { n: 10 })), `TR lb_top_pct must not contain TOP: ${t('lb_top_pct', { n: 10 })}`);
assert(!/\bPTS\b/i.test(t('lb_pts_to_next', { n: 500 })), `TR lb_pts_to_next must not contain PTS: ${t('lb_pts_to_next', { n: 500 })}`);
assert(!/\bPTS\b/i.test(t('lb_rival_left', { r: 2, n: 500 })), `TR lb_rival_left must not contain PTS: ${t('lb_rival_left', { r: 2, n: 500 })}`);
assert(!/\bOnline\b/i.test(t('lb_gpg_connected')), `TR lb_gpg_connected must not contain English Online: ${t('lb_gpg_connected')}`);
assert(!/DELETE/i.test(t('privacy_delete_cloud')), `TR privacy_delete_cloud must not contain DELETE: ${t('privacy_delete_cloud')}`);
assert(!/STRIKER/i.test(t('daily_watch_day2_drone')), `TR daily_watch_day2_drone must not contain STRIKER: ${t('daily_watch_day2_drone')}`);

const requiredNewKeys = [
  'dock_hangar', 'lb_view_top50', 'lb_top_pct', 'lb_gpg_connected',
  'lb_next_rank_pts', 'lb_rank_new', 'daily_watch_day2_drone', 'privacy_delete_cloud',
  'stats_subtitle', 'stats_flights', 'stats_asteroids', 'stats_bosses',
  'stats_combo', 'stats_time', 'stats_crystals'
];
for (const lang of SUPPORTED_LANGUAGES) {
  setLanguage(lang.code);
  for (const k of requiredNewKeys) {
    const val = t(k, { n: 10, r: 2 });
    assert(val && val !== k, `Missing i18n key ${k} in language ${lang.code}`);
  }
}
setLanguage('tr-TR');
console.log('  [PASS] 4. Turkish bottom-bar & modal labels have zero English leaks; all 9 languages complete');

// 5. CSS Mobile 360px-412px Zero-Overflow & Unified Hangar Arcade Style Rules
const css = fs.readFileSync('src/style.css', 'utf8');
for (const selector of [
  '#menu-bottom-dock.menu-bottom-dock',
  '#missions-modal .mission-claim-group',
  '#daily-reward-modal .daily-streak-grid',
  '#leaderboard-modal .lb-main-tabs',
  '#leaderboard-modal .lb-podium-container',
  '#leaderboard-modal .career-grid',
  '#settings-modal .language-grid',
  '#settings-modal .control-preset-row',
  '#more-games-modal .game-promo-card',
  '#stats-modal .pilot-stats-grid'
]) {
  assert(css.includes(selector), `Missing unified mobile CSS rule: ${selector}`);
}
console.log('  [PASS] 5. Unified Hangar pixel-arcade CSS & 360px-412px zero-overflow rules verified');

console.log('==============================================================================');
console.log(' ALL 5 BOTTOM DOCK & ALL BOTTOM MODALS UNIFIED ART CHECKS PASSED!');
console.log('==============================================================================');
process.exit(0);
