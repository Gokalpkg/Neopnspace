import './harness.js';
import assert from 'node:assert';
import { compareVersions, APP_CURRENT_VERSION, APP_CURRENT_VERSION_CODE } from '../src/update-checker.js';
import { CATALOG } from '../src/catalog-i18n.js';

console.log('--- TEST: Update Prompt & Version Checker Suite ---');

// 1. Version Comparison Tests
console.log('1. Testing compareVersions...');
assert.strictEqual(compareVersions('1.8.7', '1.8.6'), 1, '1.8.7 should be greater than 1.8.6');
assert.strictEqual(compareVersions('1.8.6', '1.8.6'), 0, '1.8.6 should equal 1.8.6');
assert.strictEqual(compareVersions('1.8.5', '1.8.6'), -1, '1.8.5 should be less than 1.8.6');
assert.strictEqual(compareVersions('1.9.0', '1.8.6'), 1, '1.9.0 should be greater than 1.8.6');
assert.strictEqual(compareVersions('2.0.0', '1.8.6'), 1, '2.0.0 should be greater than 1.8.6');
assert.strictEqual(compareVersions('v1.8.7', '1.8.6'), 1, 'v prefix should be parsed properly');
assert.strictEqual(compareVersions('1.8.6', 'v1.8.6'), 0, 'v prefix equality');
assert.strictEqual(compareVersions('1.10.0', '1.9.9'), 1, '1.10.0 should be greater than 1.9.9');
console.log('PASS: compareVersions works for all semver cases.');

// 2. Localization Coverage Tests (All 9 languages)
console.log('2. Testing i18n update dictionary in all 9 languages...');
const languages = ['en-GB', 'tr-TR', 'fr-FR', 'fr-CA', 'de-DE', 'zh-HK', 'zh-CN', 'zh-TW', 'ja-JP'];
const requiredKeys = [
  'update_title',
  'update_sub',
  'update_msg',
  'update_btn_action',
  'update_btn_later',
  'update_toast_postponed'
];

for (const lang of languages) {
  assert.ok(CATALOG[lang], `CATALOG should have language ${lang}`);
  for (const key of requiredKeys) {
    const val = CATALOG[lang][key];
    assert.ok(val && typeof val === 'string' && val.length > 0, `Language ${lang} must have valid string for ${key}`);
  }
}
console.log('PASS: All 9 languages contain valid translations for all update keys.');
console.log('  Turkish [tr-TR]:', CATALOG['tr-TR']['update_title'], '| Action:', CATALOG['tr-TR']['update_btn_action'], '| Later:', CATALOG['tr-TR']['update_btn_later']);
console.log('  English [en-GB]:', CATALOG['en-GB']['update_title'], '| Action:', CATALOG['en-GB']['update_btn_action'], '| Later:', CATALOG['en-GB']['update_btn_later']);
console.log('  German  [de-DE]:', CATALOG['de-DE']['update_title'], '| Action:', CATALOG['de-DE']['update_btn_action'], '| Later:', CATALOG['de-DE']['update_btn_later']);
console.log('  French  [fr-FR]:', CATALOG['fr-FR']['update_title'], '| Action:', CATALOG['fr-FR']['update_btn_action'], '| Later:', CATALOG['fr-FR']['update_btn_later']);
console.log('  Japanese[ja-JP]:', CATALOG['ja-JP']['update_title'], '| Action:', CATALOG['ja-JP']['update_btn_action'], '| Later:', CATALOG['ja-JP']['update_btn_later']);
console.log('  Chinese [zh-CN]:', CATALOG['zh-CN']['update_title'], '| Action:', CATALOG['zh-CN']['update_btn_action'], '| Later:', CATALOG['zh-CN']['update_btn_later']);

// 3. HTML Modal Structure Check
console.log('3. Testing HTML structure for update modal...');
import fs from 'fs';
const indexHtml = fs.readFileSync('index.html', 'utf8');

assert.ok(indexHtml.includes('id="update-prompt-modal"'), 'index.html must include update-prompt-modal');
assert.ok(indexHtml.includes('id="update-current-ver"'), 'index.html must include update-current-ver');
assert.ok(indexHtml.includes('id="update-latest-ver"'), 'index.html must include update-latest-ver');
assert.ok(indexHtml.includes('id="btn-update-now"'), 'index.html must include btn-update-now');
assert.ok(indexHtml.includes('id="btn-update-later"'), 'index.html must include btn-update-later');
console.log('PASS: HTML modal contains all necessary elements and IDs.');

// 4. Game Integration Check
console.log('4. Testing game.js integration...');
const gameJs = fs.readFileSync('src/game.js', 'utf8');
assert.ok(gameJs.includes("from './update-checker.js'"), 'game.js must import update-checker');
assert.ok(gameJs.includes('this.checkAppUpdate();'), 'game.js must trigger checkAppUpdate in constructor');
assert.ok(gameJs.includes('checkAppUpdate(options'), 'game.js must expose checkAppUpdate method');
console.log('PASS: game.js is properly integrated with update checking.');

console.log('ALL TESTS PASSED SUCCESSFULLY! (4/4)');
process.exit(0);
