// === NEON SPACE SURVIVOR - IN-APP UPDATE CHECKER & PROMPT SİSTEMİ ===
import { doc, getDoc } from 'firebase/firestore';
import { initLeaderboard } from './leaderboard.js';
import { t } from './i18n.js';
import { sounds } from './audio.js';
import { vibrate } from './vibration.js';

export const APP_CURRENT_VERSION = (typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__) ? String(__APP_VERSION__) : '1.8.40';
export const APP_CURRENT_VERSION_CODE = (typeof __APP_VERSION_CODE__ !== 'undefined' && Number.isFinite(Number(__APP_VERSION_CODE__))) ? Number(__APP_VERSION_CODE__) : 100;
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.kaunos.neonspace';
export const PLAY_STORE_MARKET_URI = 'market://details?id=com.kaunos.neonspace';

const POSTPONE_SESSION_KEY = 'neon_update_postponed_session';
const LAST_PROMPT_TIME_KEY = 'neon_update_last_prompt_time';

/**
 * Semver versiyon karşılaştırması (örn: "1.8.7" vs "1.8.6")
 * @returns {number} 1 if v1 > v2, -1 if v1 < v2, 0 if equal
 */
export function compareVersions(v1, v2) {
  if (!v1 || !v2) return 0;
  const p1 = String(v1).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const p2 = String(v2).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const len = Math.max(p1.length, p2.length);
  for (let i = 0; i < len; i++) {
    const a = p1[i] || 0;
    const b = p2[i] || 0;
    if (a > b) return 1;
    if (a < b) return -1;
  }
  return 0;
}

/**
 * Uzak sunucudan (Firebase Firestore 'app_config/version') en güncel sürüm bilgisini çeker.
 */
export async function fetchRemoteVersionInfo() {
  // 1. Manuel test amaçlı geliştirici override kontrolü
  try {
    const testOverride = localStorage.getItem('neon_test_remote_version');
    if (testOverride) {
      console.log('[UpdateChecker] Using local test version override:', testOverride);
      return {
        latestVersion: testOverride,
        latestVersionCode: 999,
        updateUrl: PLAY_STORE_URL,
        releaseNotes: 'Test Update Build'
      };
    }
  } catch (e) {}

  // 2. Firebase Cloud Firestore üzerinden 'app_config/version' dokümanı sorgulanır
  try {
    const db = initLeaderboard();
    if (db) {
      const configRef = doc(db, 'app_config', 'version');
      const snap = await getDoc(configRef);
      if (snap.exists()) {
        const data = snap.data();
        console.log('[UpdateChecker] Remote config fetched from Firestore:', data);
        return {
          latestVersion: data.latestVersion || data.versionName || null,
          latestVersionCode: data.latestVersionCode || data.versionCode || null,
          updateUrl: data.updateUrl || data.storeUrl || PLAY_STORE_URL,
          releaseNotes: data.releaseNotes || null
        };
      }
    }
  } catch (err) {
    console.warn('[UpdateChecker] Firestore version fetch error (offline fallback):', err);
  }

  return null;
}

/**
 * Oyuncuyu Google Play Store sayfasına yönlendirir.
 */
export function openPlayStore(targetUrl = PLAY_STORE_URL) {
  const isNative = typeof window !== 'undefined' && window.Capacitor && window.Capacitor.isNativePlatform;
  
  if (isNative) {
    try {
      // Android native market:// protokolü cihazdaki Google Play uygulamasını doğrudan açar
      window.open(PLAY_STORE_MARKET_URI, '_system');
      return;
    } catch (e) {
      console.warn('[UpdateChecker] Market URI launch failed, falling back to HTTPS URL:', e);
    }
  }

  // Web tarayıcısı veya fallback durumunda HTTPS linki
  window.open(targetUrl || PLAY_STORE_URL, '_system');
}

/**
 * Güncelleme modalını ekranda gösterir ve buton aksiyonlarını bağlar.
 */
export function showUpdateModal({
  latestVersion = '1.8.7',
  updateUrl = PLAY_STORE_URL,
  game = null,
  isForced = false
} = {}) {
  const modal = document.getElementById('update-prompt-modal');
  if (!modal) return;

  const curVerElem = document.getElementById('update-current-ver');
  const latestVerElem = document.getElementById('update-latest-ver');
  const btnUpdate = document.getElementById('btn-update-now');
  const btnLater = document.getElementById('btn-update-later');

  if (curVerElem) curVerElem.textContent = 'v' + APP_CURRENT_VERSION;
  if (latestVerElem) latestVerElem.textContent = 'v' + latestVersion;

  // Buton metinlerini ve durumlarını ayarla
  if (btnLater) {
    btnLater.style.display = isForced ? 'none' : 'block';
  }

  modal.classList.remove('hidden');

  if (btnUpdate) {
    btnUpdate.onclick = () => {
      if (sounds.playCardSelect) sounds.playCardSelect();
      vibrate.light();
      openPlayStore(updateUrl);
    };
  }

  if (btnLater) {
    btnLater.onclick = () => {
      if (sounds.playCardSelect) sounds.playCardSelect();
      vibrate.light();
      modal.classList.add('hidden');

      // Mevcut oyun oturumunda oyuncuyu tekrar rahatsız etmemek için sessionStorage'a erteleme kaydedilir.
      // Oyuncu uygulamadan çıkıp yeniden girdiğinde (yeni oturum) tekrar seçenek olarak sunulur.
      try {
        sessionStorage.setItem(POSTPONE_SESSION_KEY, 'true');
        localStorage.setItem(LAST_PROMPT_TIME_KEY, Date.now().toString());
      } catch (e) {}

      if (game && game.showToast) {
        game.showToast(t('update_toast_postponed') || 'Update postponed.', '#00f0ff');
      }
    };
  }
}

/**
 * Ana Oyun Girişinde veya Arka Plandan Dönüşte Sürüm Kontrolü Yapar
 */
export async function checkAppUpdate(game = null, { ignoreSessionCache = false } = {}) {
  // İlk uçuşunu yapmamış (flights === 0) oyuncuya ilk açılışta asla güncelleme modalı açılmamalı
  try {
    const gamesPlayed = parseInt(localStorage.getItem('neon_games_played') || '0', 10) || 0;
    const totalFlights = (game && game.pilotStats && typeof game.pilotStats.totalFlights === 'number')
      ? game.pilotStats.totalFlights
      : gamesPlayed;
    if (totalFlights === 0 && gamesPlayed === 0) {
      return;
    }
  } catch (e) {}

  // Eğer oyuncu bu oturumda ertele dediyse ve zorla sorma denmediyse sessizce geç
  if (!ignoreSessionCache) {
    try {
      if (sessionStorage.getItem(POSTPONE_SESSION_KEY) === 'true') {
        return;
      }
    } catch (e) {}
  }

  try {
    const remoteInfo = await fetchRemoteVersionInfo();
    if (!remoteInfo || !remoteInfo.latestVersion) return;

    // Uzaktaki sürüm yerel sürümden büyük mü? (Örn: "1.8.7" > "1.8.6")
    const hasNewerSemver = compareVersions(remoteInfo.latestVersion, APP_CURRENT_VERSION) > 0;
    const hasNewerCode = remoteInfo.latestVersionCode && remoteInfo.latestVersionCode > APP_CURRENT_VERSION_CODE;

    if (hasNewerSemver || hasNewerCode) {
      console.log(`[UpdateChecker] New version detected! Current: ${APP_CURRENT_VERSION} (code ${APP_CURRENT_VERSION_CODE}), Remote: ${remoteInfo.latestVersion} (code ${remoteInfo.latestVersionCode})`);
      
      // Oyun döngüsü / savaş sırasında pat diye açılmaması için kontrol
      if (game && game.state && game.state !== 'MENU') {
        // Menüye dönene kadar bekle
        return;
      }

      showUpdateModal({
        latestVersion: remoteInfo.latestVersion,
        updateUrl: remoteInfo.updateUrl,
        game,
        isForced: false
      });
    }
  } catch (err) {
    console.warn('[UpdateChecker] Check update execution error:', err);
  }
}

// Geliştirici Test Kolaylığı İçin Global Tanımlar
if (typeof window !== 'undefined') {
  window.checkAppUpdate = checkAppUpdate;
  window.showUpdateModal = showUpdateModal;
  window.testUpdateModal = (mockVersion = '1.8.7') => {
    showUpdateModal({ latestVersion: mockVersion, isForced: false });
  };
  window.clearUpdatePostpone = () => {
    try {
      sessionStorage.removeItem(POSTPONE_SESSION_KEY);
      localStorage.removeItem('neon_test_remote_version');
      console.log('[UpdateChecker] Postpone cache & mock test overrides cleared.');
    } catch (e) {}
  };
}
