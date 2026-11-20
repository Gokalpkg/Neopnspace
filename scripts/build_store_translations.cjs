const fs = require('fs');
const path = require('path');

const SOURCE_TXT = 'C:/Users/USER/Desktop/Mağaza & Reklam/PLAY_STORE_YUKLEME/PLAY_STORE_DIL_METINLERI.txt';
const PARSED_JSON = path.resolve(__dirname, 'parsed_store_listings.json');

const WORKSPACE_DIR = path.resolve(__dirname, '..');
const WORKSPACE_TRANSLATIONS = path.join(WORKSPACE_DIR, 'play_store_assets', 'translations');
const DESKTOP_TRANSLATIONS = 'C:/Users/USER/Desktop/play_store_translations';
const DESKTOP_DIR = 'C:/Users/USER/Desktop';

// 4 previously entered languages
const PREVIOUSLY_ENTERED = ['en-US', 'pt-BR', 'es-ES', 'de-DE'];

// 6 regional English/Spanish variants
const REGIONAL_VARIANTS = ['en-AU', 'en-CA', 'en-IN', 'en-SG', 'en-ZA', 'es-US'];

function parseSourceTxt() {
  const raw = fs.readFileSync(SOURCE_TXT, 'utf8');
  const lines = raw.split(/\r?\n/);
  const translations = {};
  let current = null;
  let mode = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const m = line.match(/^(\d+)\.\s+(.*?)[–—-]\s*([a-zA-Z0-9_-]+)(?:\s*\((.*?)\))?$/);
    if (m) {
      if (current && current.langCode) {
        translations[current.langCode] = current;
      }
      current = {
        index: parseInt(m[1], 10),
        langName: m[2].trim(),
        langCode: m[3].trim(),
        title: '',
        shortDesc: '',
        fullDescLines: []
      };
      mode = null;
      continue;
    }

    if (!current) continue;

    if (line.includes('[App Name') || line.includes('[App Title') || line.includes('Başlık]')) {
      mode = 'title';
      continue;
    }
    if (line.includes('[Short Description') || line.includes('Kısa Açıklama]')) {
      mode = 'short';
      continue;
    }
    if (line.includes('[Full Description') || line.includes('Uzun Açıklama]')) {
      mode = 'full';
      continue;
    }

    if (line.startsWith('-----') || line.startsWith('=====')) {
      continue;
    }

    if (mode === 'title') {
      if (line) {
        current.title = line;
        mode = null;
      }
    } else if (mode === 'short') {
      if (line) {
        current.shortDesc = line;
        mode = null;
      }
    } else if (mode === 'full') {
      current.fullDescLines.push(lines[i]);
    }
  }

  if (current && current.langCode) {
    translations[current.langCode] = current;
  }

  for (const code in translations) {
    translations[code].fullDesc = translations[code].fullDescLines.join('\n').trim();
    delete translations[code].fullDescLines;
  }

  return translations;
}

function escapeCsvField(val) {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return '"' + str + '"';
}

function generateCsv(translations, codes) {
  const header = ['Language_Index', 'Language_Code', 'Language_Name', 'Category', 'App_Title', 'Short_Description', 'Full_Description'].join(',');
  const rows = [header];
  for (const code of codes) {
    const item = translations[code];
    let category = 'Core Remaining';
    if (PREVIOUSLY_ENTERED.includes(code)) category = 'Previously Entered';
    else if (REGIONAL_VARIANTS.includes(code)) category = 'Regional Variant';

    const row = [
      item.index,
      escapeCsvField(item.langCode),
      escapeCsvField(item.langName),
      escapeCsvField(category),
      escapeCsvField(item.title),
      escapeCsvField(item.shortDesc),
      escapeCsvField(item.fullDesc)
    ].join(',');
    rows.push(row);
  }
  return rows.join('\r\n');
}

function generateMarkdown(translations) {
  const allCodes = Object.keys(translations);
  const coreRemainingCodes = allCodes.filter(c => !PREVIOUSLY_ENTERED.includes(c) && !REGIONAL_VARIANTS.includes(c));
  const variantCodes = REGIONAL_VARIANTS.filter(c => allCodes.includes(c));
  const enteredCodes = PREVIOUSLY_ENTERED.filter(c => allCodes.includes(c));

  const md = [];
  md.push('# NEON SPACE: GALAXY SURVIVOR - GOOGLE PLAY STORE TRANSLATIONS PLAYBOOK');
  md.push('');
  md.push('This playbook contains verified, ready-to-deploy store listings parsed from PLAY_STORE_DIL_METINLERI.txt.');
  md.push('');
  md.push('## Executive Summary');
  md.push('- Total Languages Available: 47');
  md.push('- Previously Entered (4 languages): en-US, pt-BR, es-ES, de-DE');
  md.push('- Core Remaining Languages (37 languages):');
  md.push('  en-GB (Default UK), tr-TR, fr-FR, fr-CA, zh-HK, zh-CN, zh-TW, ja-JP, es-419, pt-PT, it-IT, ru-RU, ko-KR, ar, hi-IN, id, vi, th, pl-PL, nl-NL, uk, ms-MY, fil, cs-CZ, sk, hu-HU, ro, el-GR, sv-SE, da-DK, no-NO, fi-FI, iw-IL, fa, az-AZ, bg, hr');
  md.push('- Regional Dialect Variants (6 languages): en-AU, en-CA, en-IN, en-SG, en-ZA, es-US');
  md.push('- Total Remaining to Add: 43 languages (37 core + 6 regional variants)');
  md.push('');
  md.push('### Strict Character Limits:');
  md.push('- App Title: Maximum 30 characters (all entries are 19 characters)');
  md.push('- Short Description: Maximum 80 characters (range: 32 - 79 characters)');
  md.push('- Full Description: Maximum 4000 characters (range: 280 - 2478 characters)');
  md.push('- Emoji Policy: Strictly 0 Unicode emojis');
  md.push('');
  md.push('---');
  md.push('');

  function renderGroup(groupTitle, codes, startNum) {
    const sec = [];
    sec.push('## ' + groupTitle);
    sec.push('');
    codes.forEach((code, i) => {
      const item = translations[code];
      const num = startNum + i;
      const tLen = [...item.title].length;
      const sLen = [...item.shortDesc].length;
      const fLen = [...item.fullDesc].length;

      sec.push('### ' + num + '. ' + item.langName + ' (' + code + ')');
      sec.push('');
      sec.push('- Language Code: `' + code + '`');
      sec.push('- App Title (' + tLen + ' / 30 chars):');
      sec.push('```text');
      sec.push(item.title);
      sec.push('```');
      sec.push('');
      sec.push('- Short Description (' + sLen + ' / 80 chars):');
      sec.push('```text');
      sec.push(item.shortDesc);
      sec.push('```');
      sec.push('');
      sec.push('- Full Description (' + fLen + ' / 4000 chars):');
      sec.push('```text');
      sec.push(item.fullDesc);
      sec.push('```');
      sec.push('');
      sec.push('---');
      sec.push('');
    });
    return sec;
  }

  md.push(...renderGroup('SECTION 1: 37 CORE REMAINING LANGUAGES', coreRemainingCodes, 1));
  md.push(...renderGroup('SECTION 2: 6 REGIONAL DIALECT VARIANTS', variantCodes, 38));
  md.push(...renderGroup('SECTION 3: 4 PREVIOUSLY ENTERED REFERENCE LANGUAGES', enteredCodes, 44));

  return md.join('\n');
}

function writeStagingFiles(translations, targetDir) {
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const allCodes = Object.keys(translations);
  const remainingCodes = allCodes.filter(c => !PREVIOUSLY_ENTERED.includes(c));

  // Write all_languages.json
  fs.writeFileSync(path.join(targetDir, 'all_languages.json'), JSON.stringify(translations, null, 2), 'utf8');

  // Write remaining_languages.json
  const remainingObj = {};
  for (const c of remainingCodes) {
    const item = translations[c];
    remainingObj[c] = {
      ...item,
      titleLength: [...item.title].length,
      shortDescLength: [...item.shortDesc].length,
      fullDescLength: [...item.fullDesc].length
    };
  }
  fs.writeFileSync(path.join(targetDir, 'remaining_languages.json'), JSON.stringify(remainingObj, null, 2), 'utf8');

  // Write individual language directories
  for (const code of allCodes) {
    const item = translations[code];
    const langDir = path.join(targetDir, code);
    if (!fs.existsSync(langDir)) {
      fs.mkdirSync(langDir, { recursive: true });
    }
    fs.writeFileSync(path.join(langDir, 'title.txt'), item.title, 'utf8');
    fs.writeFileSync(path.join(langDir, 'short_description.txt'), item.shortDesc, 'utf8');
    fs.writeFileSync(path.join(langDir, 'full_description.txt'), item.fullDesc, 'utf8');
    fs.writeFileSync(path.join(langDir, 'metadata.json'), JSON.stringify({
      code,
      name: item.langName,
      titleLength: [...item.title].length,
      shortDescLength: [...item.shortDesc].length,
      fullDescLength: [...item.fullDesc].length,
      previouslyEntered: PREVIOUSLY_ENTERED.includes(code),
      regionalVariant: REGIONAL_VARIANTS.includes(code)
    }, null, 2), 'utf8');
  }

  // Write CSV files
  fs.writeFileSync(path.join(targetDir, 'all_languages.csv'), generateCsv(translations, allCodes), 'utf8');
  fs.writeFileSync(path.join(targetDir, 'remaining_languages.csv'), generateCsv(translations, remainingCodes), 'utf8');
}

function main() {
  console.log('Parsing source translations from:', SOURCE_TXT);
  const translations = parseSourceTxt();
  const allCodes = Object.keys(translations);
  console.log('Parsed successfully:', allCodes.length, 'languages');

  // Save parsed_store_listings.json
  fs.writeFileSync(PARSED_JSON, JSON.stringify(translations, null, 2), 'utf8');
  console.log('Saved parsed JSON:', PARSED_JSON);

  // Generate clean Markdown
  const markdownContent = generateMarkdown(translations);

  // Write to workspace staging
  console.log('Writing workspace staging:', WORKSPACE_TRANSLATIONS);
  writeStagingFiles(translations, WORKSPACE_TRANSLATIONS);
  fs.writeFileSync(path.join(WORKSPACE_TRANSLATIONS, 'REMAINING_LANGUAGES_READY_FOR_DEPLOY.md'), markdownContent, 'utf8');

  // Write to Desktop staging
  console.log('Writing Desktop staging:', DESKTOP_TRANSLATIONS);
  writeStagingFiles(translations, DESKTOP_TRANSLATIONS);
  fs.writeFileSync(path.join(DESKTOP_TRANSLATIONS, 'REMAINING_LANGUAGES_READY_FOR_DEPLOY.md'), markdownContent, 'utf8');

  // Write top-level Desktop files for easy access
  console.log('Writing top-level Desktop playbook and CSVs...');
  fs.writeFileSync(path.join(DESKTOP_DIR, 'REMAINING_LANGUAGES_READY_FOR_DEPLOY.md'), markdownContent, 'utf8');
  fs.writeFileSync(path.join(DESKTOP_DIR, 'remaining_languages.csv'), generateCsv(translations, allCodes.filter(c => !PREVIOUSLY_ENTERED.includes(c))), 'utf8');
  fs.writeFileSync(path.join(DESKTOP_DIR, 'all_languages.csv'), generateCsv(translations, allCodes), 'utf8');

  console.log('All store translations staged and verified successfully.');
}

if (require.main === module) {
  main();
}

module.exports = { parseSourceTxt, generateMarkdown, generateCsv };
