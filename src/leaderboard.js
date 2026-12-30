import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  collection,
  query,
  orderBy,
  limit
} from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: "AIzaSyDgWd0zp7rVdM9tw-YS7vIam009uuopwqo",
  authDomain: "neon-space-survivor.firebaseapp.com",
  projectId: "neon-space-survivor",
  storageBucket: "neon-space-survivor.firebasestorage.app",
  messagingSenderId: "871503811212",
  appId: "1:871503811212:web:197e8e82e7da898606e1a9",
  measurementId: "G-YV36V0764F"
};

export const PGS_CONFIG = {
  projectId: "871503811212",
  leaderboards: {
    storm: "CgkIjKWzza4ZEAIQAA",
    campaign: "CgkIjKWzza4ZEAIQAQ"
  },
  // Google Play Console Achievements (Başarımlar - Canlı Üretim Kimlikleri)
  achievements: {
    // 1. Kategori: İlk Adımlar (1 saat içinde açılanlar)
    first_flight: "CgkIjKWzza4ZEAIQDQ",     // Kozmik Ateşleme (10 Puan)
    first_blood: "CgkIjKWzza4ZEAIQEw",      // İlk Kan (10 Puan)
    first_upgrade: "CgkIjKWzza4ZEAIQFg",    // Gelişmiş Donanım (15 Puan)
    boss_vanguard: "CgkIjKWzza4ZEAIQEA",    // Öncü Tehdit (25 Puan)
    crystal_magnet: "CgkIjKWzza4ZEAIQBw",   // Kozmik Mıknatıs (15 Puan)

    // 2. Kategori: Artımlı Maratonlar (Incremental)
    kills_500: "CgkIjKWzza4ZEAIQFw",       // Uzay Temizliği I (20 Puan)
    kills_2500: "CgkIjKWzza4ZEAIQDg",      // Uzay Temizliği II (40 Puan)
    kills_10000: "CgkIjKWzza4ZEAIQGw",     // Uzay Temizliği III (100 Puan)
    crystals_1000: "CgkIjKWzza4ZEAIQFQ",   // Kristal Madencisi I (20 Puan)
    crystals_10000: "CgkIjKWzza4ZEAIQAg",  // Kristal Madencisi II (50 Puan)
    crystals_50000: "CgkIjKWzza4ZEAIQIA",  // Kristal Zengini III (100 Puan)
    pilot_level_50: "CgkIjKWzza4ZEAIQGA",  // Kıdemli Pilot (35 Puan)
    asteroids_300: "CgkIjKWzza4ZEAIQDw",   // Göktaşı Kırıcı (30 Puan)

    // 3. Kategori: Sektör & Boss Hakimiyeti
    boss_dreadnought: "CgkIjKWzza4ZEAIQHQ",// Karanlığın Sonu (30 Puan)
    boss_nebula: "CgkIjKWzza4ZEAIQAw",     // Nebula Körlüğü (40 Puan)
    boss_titan: "CgkIjKWzza4ZEAIQBQ",      // Demir Kıran (50 Puan)
    boss_chrono: "CgkIjKWzza4ZEAIQBA",     // Zaman Hırsızı (70 Puan)
    boss_apex: "CgkIjKWzza4ZEAIQEQ",       // Boyut Hakimi (150 Puan)

    // 4. Kategori: Hangar, Filo & Atölye
    ship_unlock_2: "CgkIjKWzza4ZEAIQGg",   // Yeni Bir Kanat (25 Puan)
    fleet_commander: "CgkIjKWzza4ZEAIQCg", // Filo Komutanı (100 Puan)
    tech_master: "CgkIjKWzza4ZEAIQHg",     // Mühendislik Harikası (60 Puan)
    ship_5star: "CgkIjKWzza4ZEAIQBg",      // Yıldız Yağmuru (75 Puan)
    wheel_10: "CgkIjKWzza4ZEAIQDA",        // Şanslı Pilot (25 Puan)

    // 5. Kategori: Beceri, Kombo & Hayatta Kalma
    graze_master: "CgkIjKWzza4ZEAIQCA",    // Refleks Ustası (35 Puan)
    combo_50: "CgkIjKWzza4ZEAIQHA",        // Durdurulamaz Kombo (50 Puan)
    storm_survivor: "CgkIjKWzza4ZEAIQGQ",  // Fırtına Süvarisi (65 Puan)
    hyper_slayer: "CgkIjKWzza4ZEAIQHw",    // Hiper Tehdit (80 Puan)
    flawless_victory: "CgkIjKWzza4ZEAIQEg",// Kusursuz Zafer (100 Puan)

    // 6. Kategori: Gizli Başarımlar (Hidden)
    edge_of_death: "CgkIjKWzza4ZEAIQFA",   // Ölümün Kıyısında (40 Puan)
    pacifist_run: "CgkIjKWzza4ZEAIQCw",    // Pasifist Manevra (50 Puan)
    overload_combo: "CgkIjKWzza4ZEAIQIQ",  // Aşırı Yükleme (45 Puan)
    time_freeze_12: "CgkIjKWzza4ZEAIQCQ"   // Zamanı Durduran (75 Puan)
  }
};

function isNativePlatformSafe() {
  return typeof window !== 'undefined'
    && window.Capacitor
    && typeof window.Capacitor.isNativePlatform === 'function'
    && window.Capacitor.isNativePlatform();
}

export function isPlayGamesAvailable() {
  if (!isNativePlatformSafe()) return false;
  const pg = window.PlayGames || window.Capacitor?.Plugins?.PlayGames;
  return !!(pg && (typeof pg.showAchievements === 'function' || typeof pg.unlockAchievement === 'function' || typeof pg.unlock === 'function'));
}

/**
 * Google Play Games Başarımını Kilidini Açar (Unlock)
 * Hem doğrudan ID hem de semantik anahtar (örn: 'first_flight') destekler.
 */
export function unlockPlayGamesAchievement(keyOrId) {
  if (!keyOrId) return;
  const achId = (PGS_CONFIG.achievements && PGS_CONFIG.achievements[keyOrId]) || keyOrId;
  const cacheKey = 'neon_pgs_ach_' + keyOrId;

  // Çevrimdışı / mükerrer çağrı engelleme
  if (localStorage.getItem(cacheKey) === 'true') return;

  console.log(`[PGS Achievement] Unlocking: ${keyOrId} -> ${achId}`);

  if (isNativePlatformSafe()) {
    const pg = window.PlayGames || window.Capacitor?.Plugins?.PlayGames;
    if (pg) {
      try {
        const callPromise = typeof pg.unlockAchievement === 'function'
          ? pg.unlockAchievement({ achievementId: achId })
          : (typeof pg.unlock === 'function' ? pg.unlock({ achievementId: achId }) : null);
        if (callPromise && typeof callPromise.then === 'function') {
          callPromise
            .then(() => {
              try { localStorage.setItem(cacheKey, 'true'); } catch (e) {}
            })
            .catch(err => {
              console.warn('[PGS Achievement] Native unlock rejected:', err);
            });
          return;
        }
      } catch (err) {
        console.warn('[PGS Achievement] Native unlock error:', err);
        return;
      }
    }
  }

  try {
    localStorage.setItem(cacheKey, 'true');
  } catch (e) {}
}

/**
 * Google Play Games Artımlı Başarımını İlerletir (Increment)
 */
export function incrementPlayGamesAchievement(keyOrId, steps = 1) {
  if (!keyOrId) return;
  const achId = (PGS_CONFIG.achievements && PGS_CONFIG.achievements[keyOrId]) || keyOrId;

  if (isNativePlatformSafe()) {
    const pg = window.PlayGames || window.Capacitor?.Plugins?.PlayGames;
    if (pg) {
      try {
        const numSteps = Math.max(1, Math.round(steps));
        const callPromise = typeof pg.incrementAchievement === 'function'
          ? pg.incrementAchievement({ achievementId: achId, steps: numSteps })
          : (typeof pg.increment === 'function' ? pg.increment({ achievementId: achId, steps: numSteps }) : null);
        if (callPromise && typeof callPromise.catch === 'function') {
          callPromise.catch(err => {
            console.warn('[PGS Achievement] Native increment rejected:', err);
          });
        }
      } catch (err) {
        console.warn('[PGS Achievement] Native increment error:', err);
      }
    }
  }
}

/**
 * Google Play Games Başarımlar Arayüzünü Ekrana Getirir
 */
export function showPlayGamesAchievements() {
  if (isNativePlatformSafe()) {
    const pg = window.PlayGames || window.Capacitor?.Plugins?.PlayGames;
    if (pg) {
      try {
        if (typeof pg.showAchievements === 'function') {
          const callPromise = pg.showAchievements();
          if (callPromise && typeof callPromise.catch === 'function') {
            callPromise.catch(err => {
              console.warn('[PGS Achievement] Show achievements rejected:', err);
            });
          }
          return true;
        }
      } catch (err) {
        console.warn('[PGS Achievement] Show achievements error:', err);
      }
    }
  }
  return false;
}

/**
 * Google Play Games Liderlik Tablosuna Skor Gönderir
 */
export function submitPlayGamesScore(mode, score) {
  const safeScore = Math.max(0, Math.floor(Number(score) || 0));
  if (safeScore <= 0) return false;
  const lbId = mode === 'campaign' ? PGS_CONFIG.leaderboards.campaign : PGS_CONFIG.leaderboards.storm;
  if (!lbId) return false;
  if (isNativePlatformSafe()) {
    const pg = window.PlayGames || window.Capacitor?.Plugins?.PlayGames;
    if (pg && typeof pg.submitScore === 'function') {
      try {
        const callPromise = pg.submitScore({ leaderboardId: lbId, score: safeScore });
        if (callPromise && typeof callPromise.catch === 'function') {
          callPromise.catch(err => {
            console.warn('[PGS Leaderboard] Submit score rejected:', err);
          });
        }
        return true;
      } catch (err) {
        console.warn('[PGS Leaderboard] Submit score error:', err);
      }
    }
  }
  return false;
}

/**
 * Google Play Games Liderlik Tablosu Arayüzünü Ekrana Getirir
 */
export function showPlayGamesLeaderboard(mode = 'storm') {
  const lbId = mode === 'campaign' ? PGS_CONFIG.leaderboards.campaign : PGS_CONFIG.leaderboards.storm;
  if (isNativePlatformSafe()) {
    const pg = window.PlayGames || window.Capacitor?.Plugins?.PlayGames;
    if (pg && typeof pg.showLeaderboard === 'function') {
      try {
        const callPromise = pg.showLeaderboard({ leaderboardId: lbId });
        if (callPromise && typeof callPromise.catch === 'function') {
          callPromise.catch(err => {
            console.warn('[PGS Leaderboard] Show leaderboard rejected:', err);
          });
        }
        return true;
      } catch (err) {
        console.warn('[PGS Leaderboard] Show leaderboard error:', err);
      }
    }
  }
  return false;
}

if (typeof window !== 'undefined') {
  window.isPlayGamesAvailable = isPlayGamesAvailable;
  window.unlockPlayGamesAchievement = unlockPlayGamesAchievement;
  window.incrementPlayGamesAchievement = incrementPlayGamesAchievement;
  window.showPlayGamesAchievements = showPlayGamesAchievements;
  window.submitPlayGamesScore = submitPlayGamesScore;
  window.showPlayGamesLeaderboard = showPlayGamesLeaderboard;
}

const COUNTRY_CODE_TO_FLAG = {
  TUR: 'TR', USA: 'US', GBR: 'GB', DEU: 'DE', FRA: 'FR', ESP: 'ES',
  ITA: 'IT', BRA: 'BR', RUS: 'RU', JPN: 'JP', KOR: 'KR', CHN: 'CN',
  CAN: 'CA', AUS: 'AU', NLD: 'NL', POL: 'PL', IND: 'IN', MEX: 'MX',
  AZE: 'AZ', UKR: 'UA', SWE: 'SE', NOR: 'NO', FIN: 'FI', GLB: 'GLB'
};

export function getTwoLetterFlag(code) {
  const upper = String(code || 'GLB').toUpperCase();
  if (COUNTRY_CODE_TO_FLAG[upper]) return COUNTRY_CODE_TO_FLAG[upper];
  if (upper.length === 2) return upper;
  return 'GLB';
}

export function inferDefaultCountry() {
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('neon_player_country') : null;
    if (stored) {
      const code = stored.toUpperCase();
      return { code, flag: getTwoLetterFlag(code) };
    }
    const lang = (typeof navigator !== 'undefined' && (navigator.language || (navigator.languages && navigator.languages[0]))) || '';
    const norm = String(lang).toLowerCase();
    if (norm.startsWith('tr')) return { code: 'TUR', flag: 'TR' };
    if (norm.startsWith('de')) return { code: 'DEU', flag: 'DE' };
    if (norm.startsWith('fr')) return { code: 'FRA', flag: 'FR' };
    if (norm.startsWith('es')) return { code: 'ESP', flag: 'ES' };
    if (norm.startsWith('pt-br')) return { code: 'BRA', flag: 'BR' };
    if (norm.startsWith('ru')) return { code: 'RUS', flag: 'RU' };
    if (norm.startsWith('ja')) return { code: 'JPN', flag: 'JP' };
    if (norm.startsWith('ko')) return { code: 'KOR', flag: 'KR' };
    if (norm.startsWith('zh')) return { code: 'CHN', flag: 'CN' };
    if (norm.startsWith('en-us')) return { code: 'USA', flag: 'US' };
    if (norm.startsWith('en-gb')) return { code: 'GBR', flag: 'GB' };
  } catch (e) {}
  return { code: 'GLB', flag: 'GLB' };
}

const PROFANITY_PATTERNS = [
  /\b(fuck|shit|bitch|cunt|dick|cock|pussy|asshole|nigger|nigga|faggot|whore|slut|retard|nazi|hitler)\b/i,
  /(amk|aq|orospu|pi[cç]|siktir|sikim|sikeyim|sikerim|yarrak|yarak|g[oö]tveren|g[oö]t[uü]|ibne|kahpe|pezevenk|pu[sş]t|anan[iı]|bac[iı]n|amc[iı]k|am[iı]na)/i
];

export function sanitizeCallsign(rawName) {
  const cleaned = String(rawName || '')
    .replace(/[<>"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  if (!cleaned) return 'PILOT_ALPHA';
  const normalized = cleaned
    .replace(/[_\-.]+/g, ' ')
    .replace(/[0@]/g, 'o')
    .replace(/[1!]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[4]/g, 'a')
    .replace(/[5$]/g, 's');
  for (const rx of PROFANITY_PATTERNS) {
    if (rx.test(cleaned) || rx.test(normalized)) {
      return 'PILOT_ALPHA';
    }
  }
  return cleaned;
}

let db = null;
let authInstance = null;
let isInitialized = false;
let authReadyPromise = null;

export function getPlayerUid() {
  if (authInstance && authInstance.currentUser && authInstance.currentUser.uid) {
    const authUid = authInstance.currentUser.uid;
    try {
      localStorage.setItem('neon_player_uid', authUid);
      localStorage.setItem('neon_analytics_uid', authUid);
    } catch (e) {}
    return authUid;
  }
  let uid = localStorage.getItem('neon_player_uid') || localStorage.getItem('neon_analytics_uid');
  if (!uid) {
    uid = 'pilot_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
  }
  try {
    localStorage.setItem('neon_player_uid', uid);
    localStorage.setItem('neon_analytics_uid', uid);
  } catch (e) {}
  return uid;
}

export async function ensureAnonymousAuth() {
  if (authInstance && authInstance.currentUser) {
    return authInstance.currentUser.uid;
  }
  if (authReadyPromise) return authReadyPromise;
  authReadyPromise = (async () => {
    try {
      const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
      if (!authInstance) authInstance = getAuth(app);
      if (authInstance.currentUser) {
        const uid = authInstance.currentUser.uid;
        try {
          localStorage.setItem('neon_player_uid', uid);
          localStorage.setItem('neon_analytics_uid', uid);
          if (typeof window !== 'undefined' && window.neonAnalytics && typeof window.neonAnalytics.setUserId === 'function') {
            window.neonAnalytics.setUserId(uid);
          }
        } catch (e) {}
        return uid;
      }
      const cred = await signInAnonymously(authInstance);
      const uid = cred && cred.user && cred.user.uid;
      if (uid) {
        try {
          localStorage.setItem('neon_player_uid', uid);
          localStorage.setItem('neon_analytics_uid', uid);
          if (typeof window !== 'undefined' && window.neonAnalytics && typeof window.neonAnalytics.setUserId === 'function') {
            window.neonAnalytics.setUserId(uid);
          }
        } catch (e) {}
        return uid;
      }
    } catch (err) {
      console.warn('[Auth] Firebase Anonymous Auth warning (offline/fallback):', err);
    } finally {
      authReadyPromise = null;
    }
    return getPlayerUid();
  })();
  return authReadyPromise;
}

export function initLeaderboard() {
  if (isInitialized) return db;
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    db = getFirestore(app);
    authInstance = getAuth(app);
    isInitialized = true;
    ensureAnonymousAuth().catch(() => {});
    console.log('[Leaderboard] Firebase Cloud Firestore & Anonymous Auth initialized.');
  } catch (err) {
    console.warn('[Leaderboard] Firebase initialization error (offline fallback active):', err);
    db = null;
  }
  return db;
}

/**
 * Submit player score to Firestore. Only writes if score is higher than current saved score.
 */
export async function submitScoreToFirestore(mode, scoreData) {
  const firestore = initLeaderboard();
  if (!firestore) return false;

  const uid = await ensureAnonymousAuth();
  const collectionName = mode === 'campaign' ? 'leaderboard_campaign' : 'leaderboard_storm';
  const playerRef = doc(firestore, collectionName, uid);

  try {
    let bestScore = mode === 'storm' ? Math.max(0, Math.floor(scoreData.score || 0)) : undefined;
    let bestLevel = mode !== 'storm' ? Math.max(1, Math.floor(scoreData.level || 1)) : undefined;
    let bestStars = mode !== 'storm' ? Math.max(1, Math.floor(scoreData.stars || 1)) : undefined;

    const existingSnap = await getDoc(playerRef);
    if (existingSnap.exists()) {
      const current = existingSnap.data();
      if (mode === 'storm') {
        bestScore = Math.max(current.score || 0, scoreData.score || 0);
      } else {
        const curScoreVal = (current.level || 1) * 1000 + (current.stars || 0);
        const newScoreVal = (scoreData.level || 1) * 1000 + (scoreData.stars || 0);
        if (curScoreVal > newScoreVal) {
          bestLevel = current.level || 1;
          bestStars = current.stars || 0;
        }
      }
    }

    const defaultCountry = inferDefaultCountry();
    const rawCountry = scoreData.country || defaultCountry;
    const normCountry = typeof rawCountry === 'string'
      ? { code: rawCountry.toUpperCase(), flag: getTwoLetterFlag(rawCountry) }
      : { code: (rawCountry.code || defaultCountry.code).toUpperCase(), flag: getTwoLetterFlag(rawCountry.flag || rawCountry.code || defaultCountry.code) };

    const payload = {
      uid,
      name: sanitizeCallsign(scoreData.name || 'PILOT_ALPHA'),
      country: normCountry,
      ship: scoreData.shipId || scoreData.ship || 'cyberpunk',
      updatedAt: Date.now()
    };

    if (mode === 'storm') {
      payload.score = Math.max(0, Math.floor(bestScore || 0));
    } else {
      payload.level = Math.max(1, Math.floor(bestLevel || 1));
      payload.stars = Math.max(0, Math.floor(bestStars || 0));
      payload.score = payload.level * 1000 + payload.stars;
    }

    await setDoc(playerRef, payload, { merge: true });
    submitPlayGamesScore(mode, payload.score);
    console.log(`[Leaderboard] Real score submitted to ${collectionName}:`, payload);
    return true;
  } catch (err) {
    console.warn(`[Leaderboard] Failed to submit score to ${collectionName}:`, err);
    return false;
  }
}

/**
 * Update pilot profile name & country across all leaderboard records immediately.
 */
export async function updatePlayerProfileInFirestore(callsign, country, ship) {
  const firestore = initLeaderboard();
  if (!firestore) return false;
  const uid = await ensureAnonymousAuth();
  const defaultCountry = inferDefaultCountry();
  const rawCountry = country || defaultCountry;
  const normCountry = typeof rawCountry === 'string'
    ? { code: rawCountry.toUpperCase(), flag: getTwoLetterFlag(rawCountry) }
    : { code: (rawCountry.code || defaultCountry.code).toUpperCase(), flag: getTwoLetterFlag(rawCountry.flag || rawCountry.code || defaultCountry.code) };
  const updateData = {
    uid,
    name: sanitizeCallsign(callsign),
    country: normCountry,
    ship: ship || 'cyberpunk',
    updatedAt: Date.now()
  };
  try {
    const campaignRef = doc(firestore, 'leaderboard_campaign', uid);
    const promises = [setDoc(campaignRef, updateData, { merge: true })];
    const stormHigh = parseInt(localStorage.getItem('neon_high_score_storm') || '0', 10) || 0;
    if (stormHigh > 0) {
      const stormRef = doc(firestore, 'leaderboard_storm', uid);
      promises.push(setDoc(stormRef, updateData, { merge: true }));
    }
    await Promise.allSettled(promises);
    return true;
  } catch (err) {
    console.warn('[Leaderboard] updatePlayerProfileInFirestore error:', err);
    return false;
  }
}

/**
 * Fetch top scores from Firestore.
 */
export async function fetchTopScoresFromFirestore(mode = 'storm', limitCount = 50) {
  const firestore = initLeaderboard();
  if (!firestore) return null;

  const collectionName = mode === 'campaign' ? 'leaderboard_campaign' : 'leaderboard_storm';
  try {
    const colRef = collection(firestore, collectionName);
    const q = query(colRef, orderBy('score', 'desc'), limit(limitCount));
    const querySnapshot = await getDocs(q);

    const scores = [];
    const myUid = getPlayerUid();
    const myCallsign = sanitizeCallsign(localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA');
    const myCountry = inferDefaultCountry();

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const rawScore = Number(data.score) || 0;
      if (mode === 'storm' && rawScore <= 0) return;
      const docUid = data.uid || docSnap.id;
      const isMe = docUid === myUid;
      const dataCountry = data.country && typeof data.country === 'object'
        ? { code: (data.country.code || 'GLB').toUpperCase(), flag: getTwoLetterFlag(data.country.flag || data.country.code) }
        : { code: 'GLB', flag: 'GLB' };
      scores.push({
        uid: docUid,
        name: isMe ? myCallsign : sanitizeCallsign(data.name),
        country: isMe ? myCountry : dataCountry,
        score: rawScore,
        level: data.level || 1,
        stars: data.stars || 0,
        ship: data.ship || 'cyberpunk',
        isPlayer: isMe,
        updatedAt: data.updatedAt || Date.now()
      });
    });

    if (scores.length > 0) {
      localStorage.setItem(`neon_cached_lb_${mode}`, JSON.stringify(scores));
    }
    return scores;
  } catch (err) {
    console.warn(`[Leaderboard] Error fetching top scores from ${collectionName}:`, err);
    const cached = localStorage.getItem(`neon_cached_lb_${mode}`);
    if (cached) {
      try {
        const myUid = getPlayerUid();
        const myCallsign = sanitizeCallsign(localStorage.getItem('neon_player_callsign') || 'PILOT_ALPHA');
        const myCountry = inferDefaultCountry();
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          parsed.forEach(item => {
            if (item.uid === myUid) {
              item.isPlayer = true;
              item.name = myCallsign;
              item.country = myCountry;
            } else {
              item.isPlayer = false;
            }
          });
          Object.defineProperty(parsed, '_fromCache', { value: true, enumerable: false });
        }
        return parsed;
      } catch (e) {
        return null;
      }
    }
    return null;
  }
}

/**
 * Google Play Veri Güvenliği (Data Deletion) Politikası Gereği
 * Kullanıcının bulut liderlik tablosu kaydını kalıcı olarak siler.
 */
export async function deletePlayerDataFromFirestore() {
  try {
    const firestore = initLeaderboard();
    const uid = await ensureAnonymousAuth();
    if (firestore && uid) {
      await Promise.allSettled([
        deleteDoc(doc(firestore, 'leaderboard_storm', uid)),
        deleteDoc(doc(firestore, 'leaderboard_campaign', uid)),
        deleteDoc(doc(firestore, 'cloud_saves', uid))
      ]);
    }
  } catch (err) {
    console.warn('[Leaderboard] Cloud data delete warning:', err);
  }
  try {
    localStorage.removeItem('neon_player_uid');
    localStorage.removeItem('neon_analytics_uid');
    localStorage.removeItem('neon_player_callsign');
    localStorage.removeItem('neon_cached_lb_storm');
    localStorage.removeItem('neon_cached_lb_campaign');
  } catch (e) {}
  return true;
}

/**
 * Otomatik Bulut Yedekleme (Auto Cloud Backup)
 */
export async function autoSaveBackupToCloud(saveString) {
  if (!saveString) return false;
  try {
    const firestore = initLeaderboard();
    if (!firestore) return false;
    const uid = await ensureAnonymousAuth();
    const backupRef = doc(firestore, 'cloud_saves', uid);
    await setDoc(backupRef, {
      uid,
      saveData: saveString,
      updatedAt: Date.now()
    }, { merge: true });
    return true;
  } catch (err) {
    console.warn('[CloudSave] Auto save error:', err);
    return false;
  }
}

/**
 * Deterministic ISO-8601 UTC Weekly Season Identifier (e.g., '2026_W46')
 */
export function getCurrentSeasonId(dateInput = new Date()) {
  const d = dateInput instanceof Date ? new Date(dateInput.getTime()) : new Date(dateInput);
  if (isNaN(d.getTime())) return '2026_W01';
  const utcDate = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utcDate.getUTCDay() || 7; // Monday = 1 .. Sunday = 7
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utcDate - yearStart) / 86400000) + 1) / 7);
  const isoYear = utcDate.getUTCFullYear();
  const weekStr = String(weekNo).padStart(2, '0');
  return `${isoYear}_W${weekStr}`;
}

/**
 * Live UTC Weekly Season Countdown Calculator (until next Monday 00:00 UTC — aligned with ISO-8601 week rollover)
 */
export function getSeasonCountdownInfo(dateInput = new Date()) {
  const d = dateInput instanceof Date ? new Date(dateInput.getTime()) : new Date(dateInput);
  const validDate = isNaN(d.getTime()) ? new Date() : d;
  const seasonId = getCurrentSeasonId(validDate);
  const displaySeason = seasonId.replace('_', '-');
  const utcDay = validDate.getUTCDay(); // 0 = Sunday, 1 = Monday .. 6 = Saturday
  const daysToNextMonday = utcDay === 0 ? 1 : (8 - utcDay);
  const nextResetUtcMs = Date.UTC(
    validDate.getUTCFullYear(),
    validDate.getUTCMonth(),
    validDate.getUTCDate() + daysToNextMonday,
    0, 0, 0, 0
  );
  const remainingMs = Math.max(0, nextResetUtcMs - validDate.getTime());
  const totalMinutes = Math.floor(remainingMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  const hoursPadded = String(hours).padStart(2, '0');
  const minutesPadded = String(minutes).padStart(2, '0');

  return {
    seasonId,
    displaySeason,
    nextResetUtcMs,
    remainingMs,
    days,
    hours,
    minutes,
    hoursPadded,
    minutesPadded,
    formattedEn: `Season ${displaySeason} - Resets in ${days}d ${hoursPadded}h ${minutesPadded}m`
  };
}

export async function autoRestoreBackupFromCloud() {
  try {
    const firestore = initLeaderboard();
    if (!firestore) return null;
    const uid = await ensureAnonymousAuth();
    const backupRef = doc(firestore, 'cloud_saves', uid);
    const snap = await getDoc(backupRef);
    if (snap.exists() && snap.data()?.saveData) {
      return snap.data().saveData;
    }
  } catch (err) {
    console.warn('[CloudSave] Auto restore error:', err);
  }
  return null;
}

if (typeof window !== 'undefined') {
  window.deletePlayerDataFromFirestore = deletePlayerDataFromFirestore;
  window.autoSaveBackupToCloud = autoSaveBackupToCloud;
  window.autoRestoreBackupFromCloud = autoRestoreBackupFromCloud;
  window.getCurrentSeasonId = getCurrentSeasonId;
  window.getSeasonCountdownInfo = getSeasonCountdownInfo;
  window.sanitizeCallsign = sanitizeCallsign;
  window.inferDefaultCountry = inferDefaultCountry;
}
