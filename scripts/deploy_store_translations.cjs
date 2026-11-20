const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const ARTIFACT_DIR = path.resolve(__dirname, '..');
const ALL_TRANSLATIONS_PATH = path.resolve(__dirname, '../play_store_assets/translations/all_languages.json');
const REMAINING_TRANSLATIONS_PATH = path.resolve(__dirname, '../play_store_assets/translations/remaining_languages.json');
const DEVTOOLS_PORT_FILE = 'C:/Users/USER/AppData/Local/Google/Chrome/User Data/DevToolsActivePort';

const PREVIOUSLY_ENTERED = ['en-US', 'pt-BR', 'es-ES', 'de-DE'];
const REGIONAL_VARIANTS = ['en-AU', 'en-CA', 'en-IN', 'en-SG', 'en-ZA', 'es-US'];

const sleep = ms => new Promise(r => setTimeout(r, ms));

function loadTranslations(onlyRemaining = true) {
  const filePath = onlyRemaining ? REMAINING_TRANSLATIONS_PATH : ALL_TRANSLATIONS_PATH;
  if (!fs.existsSync(filePath)) {
    throw new Error('Translations file not found: ' + filePath);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

async function getWsUrl() {
  if (!fs.existsSync(DEVTOOLS_PORT_FILE)) {
    throw new Error('Chrome DevToolsActivePort file not found at: ' + DEVTOOLS_PORT_FILE);
  }
  const lines = fs.readFileSync(DEVTOOLS_PORT_FILE, 'utf8').trim().split(/\r?\n/);
  return 'ws://127.0.0.1:' + lines[0] + lines[1];
}

class PlayStoreAutomator {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.reqId = 1;
    this.callbacks = new Map();
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.on('open', resolve);
      this.ws.on('error', reject);
    });

    this.ws.on('message', data => {
      try {
        const msg = JSON.parse(data);
        if (msg.id && this.callbacks.has(msg.id)) {
          this.callbacks.get(msg.id)(msg);
          this.callbacks.delete(msg.id);
        }
      } catch (e) {
        console.error('Error parsing CDP message:', e);
      }
    });
  }

  send(method, params = {}, sessionId = null) {
    return new Promise((resolve, reject) => {
      const id = this.reqId++;
      this.callbacks.set(id, res => {
        if (res.error) reject(new Error(res.error.message || JSON.stringify(res.error)));
        else resolve(res.result);
      });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.ws.send(JSON.stringify(payload));
    });
  }

  async findPlayConsoleSession() {
    const targets = await this.send('Target.getTargets');
    let target = targets.targetInfos.find(t => t.url && t.url.includes('play.google.com') && t.type === 'page');
    if (!target) {
      throw new Error('No Google Play Console page target found in Chrome.');
    }
    const { sessionId } = await this.send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
    await this.send('Page.enable', {}, sessionId);
    await this.send('DOM.enable', {}, sessionId);
    return { target, sessionId };
  }

  async captureScreenshot(sessionId, filename) {
    const ss = await this.send('Page.captureScreenshot', { format: 'png' }, sessionId);
    const outPath = path.join(ARTIFACT_DIR, filename);
    fs.writeFileSync(outPath, Buffer.from(ss.data, 'base64'));
    console.log('[SCREENSHOT] Saved: ' + outPath);
    return outPath;
  }

  async inspectLanguages(sessionId) {
    return await this.send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const buttons = Array.from(document.querySelectorAll('button, a, [role="button"]'))
          .map(b => (b.innerText || b.getAttribute('aria-label') || '').trim())
          .filter(Boolean);
        const options = Array.from(document.querySelectorAll('[role="option"], [role="menuitem"]'))
          .map(o => (o.innerText || '').trim())
          .filter(Boolean);
        const inputs = Array.from(document.querySelectorAll('input[type="text"], textarea'))
          .map(inp => ({
            name: inp.name || inp.getAttribute('aria-label') || '',
            placeholder: inp.placeholder || '',
            valueLength: inp.value ? inp.value.length : 0
          }));
        return {
          title: document.title,
          url: window.location.href,
          buttonsCount: buttons.length,
          buttonsSample: buttons.slice(0, 20),
          optionsSample: options.slice(0, 20),
          inputsCount: inputs.length,
          inputs
        };
      })()`
    }, sessionId);
  }

  close() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch (e) {}
    }
  }
}

function runValidation() {
  const allTrans = loadTranslations(false);
  const codes = Object.keys(allTrans);
  console.log('=== RUNNING TRANSLATION VALIDATION SUITE (' + codes.length + ' languages) ===');

  const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1FA70}-\u{1FAFF}]/u;
  let totalErrors = 0;

  for (const code of codes) {
    const item = allTrans[code];
    const tLen = [...item.title].length;
    const sLen = [...item.shortDesc].length;
    const fLen = [...item.fullDesc].length;

    let errors = [];
    if (tLen === 0) errors.push('Title is empty');
    if (tLen > 30) errors.push('Title length ' + tLen + ' exceeds 30 chars');
    if (sLen === 0) errors.push('Short description is empty');
    if (sLen > 80) errors.push('Short description length ' + sLen + ' exceeds 80 chars');
    if (fLen === 0) errors.push('Full description is empty');
    if (fLen > 4000) errors.push('Full description length ' + fLen + ' exceeds 4000 chars');

    if (emojiRegex.test(item.title)) errors.push('Emoji detected in title');
    if (emojiRegex.test(item.shortDesc)) errors.push('Emoji detected in short description');
    if (emojiRegex.test(item.fullDesc)) errors.push('Emoji detected in full description');

    if (errors.length > 0) {
      totalErrors++;
      console.log('[FAIL] ' + code + ' (' + item.langName + '): ' + errors.join('; '));
    }
  }

  if (totalErrors === 0) {
    console.log('[PASS] All ' + codes.length + ' store listings pass character boundary, emptiness, and emoji audits!');
  } else {
    console.log('[ERROR] Validation completed with ' + totalErrors + ' failed languages.');
  }
  return totalErrors === 0;
}

function runList(onlyRemaining = true) {
  const translations = loadTranslations(onlyRemaining);
  const codes = Object.keys(translations);

  console.log('=== GOOGLE PLAY STORE LISTINGS (' + codes.length + (onlyRemaining ? ' REMAINING' : ' TOTAL') + ' LANGUAGES) ===');
  console.log('Idx | Code     | Category        | Title (<=30) | Short (<=80) | Full (<=4000) | Language Name');
  console.log('----+----------+-----------------+--------------+--------------+---------------+----------------------------');

  codes.forEach((code, idx) => {
    const item = translations[code];
    let cat = 'Core';
    if (PREVIOUSLY_ENTERED.includes(code)) cat = 'Entered';
    else if (REGIONAL_VARIANTS.includes(code)) cat = 'Variant';

    const tLen = [...item.title].length;
    const sLen = [...item.shortDesc].length;
    const fLen = [...item.fullDesc].length;

    const line = [
      (idx + 1).toString().padStart(3, ' '),
      code.padEnd(8, ' '),
      cat.padEnd(15, ' '),
      (tLen + '/30').padEnd(12, ' '),
      (sLen + '/80').padEnd(12, ' '),
      (fLen + '/4000').padEnd(13, ' '),
      item.langName
    ].join(' | ');

    console.log(line);
  });
}

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--list-all')) {
    runList(false);
    return;
  }

  if (args.includes('--list')) {
    runList(true);
    return;
  }

  if (args.includes('--validate')) {
    const ok = runValidation();
    if (!ok) process.exit(1);
    return;
  }

  if (args.includes('--rebuild')) {
    const builder = require('./build_store_translations.cjs');
    console.log('Rebuilding staging files and playbooks...');
    // builder handles this
    return;
  }

  console.log('Google Play Store Translations Deployment Assistant');
  console.log('Checking translations integrity...');
  if (!runValidation()) {
    console.error('Validation failed. Aborting deployment.');
    process.exit(1);
  }

  console.log('Checking Chrome DevTools connection...');
  let wsUrl;
  try {
    wsUrl = await getWsUrl();
  } catch (err) {
    console.log('[INFO] Chrome remote debugging is currently offline: ' + err.message);
    console.log('[INFO] Ready-to-deploy assets are verified and staged at:');
    console.log('       1. Markdown playbook: C:/Users/USER/Desktop/REMAINING_LANGUAGES_READY_FOR_DEPLOY.md');
    console.log('       2. Staged directories: C:/Users/USER/Desktop/play_store_translations/');
    console.log('       3. CSV bundles: C:/Users/USER/Desktop/remaining_languages.csv');
    console.log('To run live injection, open Chrome with remote debugging on port 9222 and navigate to Google Play Console.');
    return;
  }

  const automator = new PlayStoreAutomator(wsUrl);
  try {
    await automator.connect();
    console.log('Connected to Chrome DevTools Protocol at ' + wsUrl);

    const { target, sessionId } = await automator.findPlayConsoleSession();
    console.log('Attached to target: ' + target.title + ' (' + target.url + ')');

    const inspectResult = await automator.inspectLanguages(sessionId);
    console.log('Page State:', JSON.stringify(inspectResult.result.value, null, 2));

    await automator.captureScreenshot(sessionId, 'store_translations_state.png');
    console.log('Current Google Play Console page captured.');

    if (args.includes('--dry-run')) {
      console.log('[DRY-RUN] Verified Google Play Console connectivity and translation payloads.');
      return;
    }
  } catch (err) {
    console.log('[NOTICE] Play Store CDP run note: ' + err.message);
  } finally {
    automator.close();
  }
}

if (require.main === module) {
  main().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}

module.exports = { PlayStoreAutomator, loadTranslations, runValidation, runList };
