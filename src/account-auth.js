// === NEON SPACE SURVIVOR — ACCOUNT LINKING BRIDGE (GOOGLE / APPLE SIGN-IN) ===
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  linkWithPopup,
  linkWithCredential,
  signInWithCredential
} from 'firebase/auth';
import { firebaseConfig, ensureAnonymousAuth } from './leaderboard.js';

const LINKED_META_KEY = 'neon_linked_account_meta';

function getFirebaseAuthSafe() {
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    return getAuth(app);
  } catch (e) {
    return null;
  }
}

export function getRuntimePlatform() {
  try {
    if (typeof window !== 'undefined' && window.Capacitor && typeof window.Capacitor.getPlatform === 'function') {
      return window.Capacitor.getPlatform();
    }
    if (typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent || '')) {
      return 'ios';
    }
    if (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '')) {
      return 'android';
    }
  } catch (e) {}
  return 'web';
}

export function getLinkedAccountState() {
  const auth = getFirebaseAuthSafe();
  const user = auth && auth.currentUser;
  if (user) {
    const providers = Array.isArray(user.providerData)
      ? user.providerData.map(p => p && p.providerId).filter(Boolean)
      : [];
    const linked = !user.isAnonymous && providers.length > 0;
    const state = {
      uid: user.uid,
      isAnonymous: !linked,
      linked,
      providers,
      hasGoogle: providers.includes('google.com'),
      hasApple: providers.includes('apple.com'),
      email: user.email || null,
      displayName: user.displayName || null
    };
    try {
      localStorage.setItem(LINKED_META_KEY, JSON.stringify(state));
    } catch (e) {}
    return state;
  }

  try {
    const cached = JSON.parse(localStorage.getItem(LINKED_META_KEY) || 'null');
    if (cached && typeof cached === 'object') return cached;
  } catch (e) {}

  return {
    uid: (typeof localStorage !== 'undefined' && localStorage.getItem('neon_player_uid')) || null,
    isAnonymous: true,
    linked: false,
    providers: [],
    hasGoogle: false,
    hasApple: false,
    email: null,
    displayName: null
  };
}

function saveLinkedMetadata(providerId, profile = {}) {
  const prev = getLinkedAccountState();
  const providers = Array.from(new Set([...(prev.providers || []), providerId]));
  const next = {
    uid: profile.uid || prev.uid,
    isAnonymous: false,
    linked: true,
    providers,
    hasGoogle: providers.includes('google.com'),
    hasApple: providers.includes('apple.com'),
    email: profile.email || prev.email || null,
    displayName: profile.displayName || prev.displayName || null,
    linkedAt: Date.now()
  };
  try {
    localStorage.setItem(LINKED_META_KEY, JSON.stringify(next));
  } catch (e) {}
  return next;
}

async function linkCredentialWithFallback(auth, credential, providerId) {
  if (!auth || !credential) return { success: false, error: 'auth_unavailable' };
  const user = auth.currentUser;
  try {
    if (user) {
      const result = await linkWithCredential(user, credential);
      const u = result && result.user;
      return {
        success: true,
        provider: providerId,
        uid: u ? u.uid : user.uid,
        state: saveLinkedMetadata(providerId, {
          uid: u ? u.uid : user.uid,
          email: u && u.email,
          displayName: u && u.displayName
        })
      };
    }
    const signRes = await signInWithCredential(auth, credential);
    const u = signRes && signRes.user;
    return {
      success: true,
      provider: providerId,
      uid: u ? u.uid : null,
      state: saveLinkedMetadata(providerId, {
        uid: u ? u.uid : null,
        email: u && u.email,
        displayName: u && u.displayName
      })
    };
  } catch (err) {
    if (err && err.code === 'auth/credential-already-in-use') {
      // Account already exists — sign into existing cloud account safely
      try {
        const signRes = await signInWithCredential(auth, credential);
        const u = signRes && signRes.user;
        return {
          success: true,
          mergedExisting: true,
          provider: providerId,
          uid: u ? u.uid : null,
          state: saveLinkedMetadata(providerId, {
            uid: u ? u.uid : null,
            email: u && u.email,
            displayName: u && u.displayName
          })
        };
      } catch (signErr) {
        return { success: false, error: (signErr && signErr.code) || 'merge_failed' };
      }
    }
    return { success: false, error: (err && (err.code || err.message)) || 'link_failed' };
  }
}

/**
 * Link current guest/anonymous pilot profile with Google Account.
 * Supports Capacitor native plugins (FirebaseAuthentication / GoogleAuth) and Web popup fallback.
 */
export async function linkGoogleAccount() {
  const auth = getFirebaseAuthSafe();
  await ensureAnonymousAuth();

  // 1. Native Capacitor bridge (Android / iOS)
  const capPlugins = (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins) || {};
  const nativeAuth = capPlugins.FirebaseAuthentication || capPlugins.GoogleAuth || (typeof window !== 'undefined' && window.GoogleAuth);
  if (nativeAuth) {
    try {
      let tokenData = null;
      if (typeof nativeAuth.signInWithGoogle === 'function') {
        tokenData = await nativeAuth.signInWithGoogle();
      } else if (typeof nativeAuth.signIn === 'function') {
        tokenData = await nativeAuth.signIn();
      }
      const idToken = tokenData && (tokenData.credential?.idToken || tokenData.authentication?.idToken || tokenData.idToken);
      const accessToken = tokenData && (tokenData.credential?.accessToken || tokenData.authentication?.accessToken || tokenData.accessToken);
      if (idToken || accessToken) {
        const cred = GoogleAuthProvider.credential(idToken || null, accessToken || null);
        return await linkCredentialWithFallback(auth, cred, 'google.com');
      }
      if (tokenData && tokenData.user && tokenData.user.uid) {
        return {
          success: true,
          provider: 'google.com',
          uid: tokenData.user.uid,
          state: saveLinkedMetadata('google.com', {
            uid: tokenData.user.uid,
            email: tokenData.user.email,
            displayName: tokenData.user.displayName
          })
        };
      }
    } catch (err) {
      return { success: false, error: (err && (err.code || err.message)) || 'native_google_cancelled' };
    }
  }

  // 2. Web Popup Fallback
  if (auth && auth.currentUser && typeof window !== 'undefined' && typeof linkWithPopup === 'function') {
    try {
      const provider = new GoogleAuthProvider();
      const res = await linkWithPopup(auth.currentUser, provider);
      const u = res && res.user;
      return {
        success: true,
        provider: 'google.com',
        uid: u ? u.uid : auth.currentUser.uid,
        state: saveLinkedMetadata('google.com', {
          uid: u ? u.uid : auth.currentUser.uid,
          email: u && u.email,
          displayName: u && u.displayName
        })
      };
    } catch (err) {
      return { success: false, error: (err && (err.code || err.message)) || 'web_google_unavailable' };
    }
  }

  return { success: false, unavailable: true, error: 'google_signin_unavailable' };
}

/**
 * Link current guest/anonymous pilot profile with Apple ID.
 * Supports Capacitor native SignInWithApple / FirebaseAuthentication and Web OAuth fallback.
 */
export async function linkAppleAccount() {
  const auth = getFirebaseAuthSafe();
  await ensureAnonymousAuth();

  const capPlugins = (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins) || {};
  const nativeApple = capPlugins.FirebaseAuthentication || capPlugins.SignInWithApple || (typeof window !== 'undefined' && window.SignInWithApple);
  if (nativeApple) {
    try {
      let res = null;
      if (typeof nativeApple.signInWithApple === 'function') {
        res = await nativeApple.signInWithApple();
      } else if (typeof nativeApple.authorize === 'function') {
        res = await nativeApple.authorize({ scopes: 'email name' });
      }
      const idToken = res && (res.credential?.idToken || res.response?.identityToken || res.identityToken);
      const rawNonce = res && (res.credential?.nonce || res.nonce);
      if (idToken) {
        const provider = new OAuthProvider('apple.com');
        const cred = provider.credential({ idToken, rawNonce });
        return await linkCredentialWithFallback(auth, cred, 'apple.com');
      }
      if (res && res.user && res.user.uid) {
        return {
          success: true,
          provider: 'apple.com',
          uid: res.user.uid,
          state: saveLinkedMetadata('apple.com', {
            uid: res.user.uid,
            email: res.user.email,
            displayName: res.user.displayName
          })
        };
      }
    } catch (err) {
      return { success: false, error: (err && (err.code || err.message)) || 'native_apple_cancelled' };
    }
  }

  if (auth && auth.currentUser && typeof window !== 'undefined' && typeof linkWithPopup === 'function') {
    try {
      const provider = new OAuthProvider('apple.com');
      provider.addScope('email');
      provider.addScope('name');
      const res = await linkWithPopup(auth.currentUser, provider);
      const u = res && res.user;
      return {
        success: true,
        provider: 'apple.com',
        uid: u ? u.uid : auth.currentUser.uid,
        state: saveLinkedMetadata('apple.com', {
          uid: u ? u.uid : auth.currentUser.uid,
          email: u && u.email,
          displayName: u && u.displayName
        })
      };
    } catch (err) {
      return { success: false, error: (err && (err.code || err.message)) || 'web_apple_unavailable' };
    }
  }

  return { success: false, unavailable: true, error: 'apple_signin_unavailable' };
}

if (typeof window !== 'undefined') {
  window.getLinkedAccountState = getLinkedAccountState;
  window.linkGoogleAccount = linkGoogleAccount;
  window.linkAppleAccount = linkAppleAccount;
}
