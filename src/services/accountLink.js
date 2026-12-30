/**
 * accountLink.js — links the device's anonymous account to Google or Apple.
 *
 * Linking keeps the account id, so every record stays where it is. When the
 * Google/Apple account already belongs to another Albor account (an earlier
 * phone), linkAccount() reports 'exists' and changes nothing; the caller asks
 * the reader and then calls switchToExistingAccount(), which signs in there,
 * merges both sets of records and removes the replaced anonymous account.
 *
 * Google uses the system browser, Apple the native iOS sheet.
 *
 * After a reinstall findPreviousRecords() reports the earlier account kept in
 * the Keychain, and restorePreviousAccount() switches to it the same way.
 *
 * signOutAccount() leaves the linked account; the records stay on the phone.
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { createClient } from '@supabase/supabase-js';
import {
  SUPABASE_LIVE, SUPABASE_URL, SUPABASE_ANON, supabase,
  ensureDeviceSession, getStoredUser, rememberDeviceUser,
} from './supabase';
import { migrateLocalToServer } from './migrateLocalToServer';
import { flushOfflineQueue, isBackfillDone } from './offlineQueue';
import { isOnline, onReconnect } from './connectivity';
import {
  forgetPreviousAccount, getPreviousAccount, savePreviousAccount, skipPreviousAccount,
} from './recoveryKey';
import { registerAndSavePushToken, unregisterPushToken } from '../utils/notifications';
import { setAnalyticsContext } from '../utils/analytics';

const REDIRECT_URL = 'albor://auth/callback';
// Session of the anonymous account that was replaced, until it is deleted.
const REPLACED_SESSION_KEY = '@albor_replaced_session';
const PROVIDERS = ['google', 'apple'];

export const isAppleLinkAvailable = async () => (
  Platform.OS === 'ios' && AppleAuthentication.isAvailableAsync().catch(() => false)
);

/** { provider, email } of the linked account, or null while it is anonymous. */
export const getLinkedAccount = async () => {
  if (!SUPABASE_LIVE) return null;
  const user = await getStoredUser();
  const provider = PROVIDERS.find((p) => user?.app_metadata?.providers?.includes(p));
  return provider ? { provider, email: user.email || null } : null;
};

const readCallback = (url) => {
  const params = {};
  for (const part of url.split(/[?#]/).slice(1)) {
    new URLSearchParams(part).forEach((value, key) => { params[key] = value; });
  }
  return params;
};

// A client for another account's session; it never touches this phone's own.
const openSecondClient = () => createClient(SUPABASE_URL, SUPABASE_ANON, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'albor-second' },
});

const failure = (code, message) => Object.assign(new Error(message || code), { code });

// Opens the Google page and turns the callback into a session.
const finishInBrowser = async ({ data, error }) => {
  if (error) throw error;
  const result = await WebBrowser.openAuthSessionAsync(data.url, REDIRECT_URL);
  if (result.type !== 'success') throw failure('cancelled');
  const params = readCallback(result.url);
  if (!params.code) throw failure(params.error_code || params.error || 'no_code', params.error_description);
  const { data: session, error: exchangeError } = await supabase.auth.exchangeCodeForSession(
    params.code, data.flowId ? { flowId: data.flowId } : undefined,
  );
  if (exchangeError) throw exchangeError;
  return session.user;
};

const askApple = async () => {
  const nonce = Crypto.randomUUID();
  try {
    const { identityToken } = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce),
    });
    return { provider: 'apple', token: identityToken, nonce };
  } catch (error) {
    throw error?.code === 'ERR_REQUEST_CANCELED' ? failure('cancelled') : error;
  }
};

const withResult = async (run) => {
  try {
    return await run();
  } catch (error) {
    if (error?.code === 'cancelled') return { status: 'cancelled' };
    console.warn('[accountLink] failed:', error?.code, error?.message);
    return { status: 'error' };
  }
};

/**
 * @param {'google'|'apple'} provider
 * @returns {Promise<{status: 'linked'|'exists'|'cancelled'|'error', credential?: object}>}
 *   'exists' carries what switchToExistingAccount() needs.
 */
export const linkAccount = (provider) => withResult(async () => {
  if (!SUPABASE_LIVE || !(await ensureDeviceSession())) return { status: 'error' };
  const credential = provider === 'apple' ? await askApple() : null;
  try {
    if (credential) {
      const { error } = await supabase.auth.linkIdentity(credential);
      if (error) throw error;
    } else {
      await finishInBrowser(await supabase.auth.linkIdentity({
        provider,
        options: { redirectTo: REDIRECT_URL, queryParams: { prompt: 'select_account' } },
      }));
    }
    return { status: 'linked' };
  } catch (error) {
    if (error?.code !== 'identity_already_exists') throw error;
    return { status: 'exists', credential };
  }
});

// Runs signIn() and merges this phone's records into the account it returns.
// Status 'pending' means the sign-in worked but the merge could not finish; it
// is retried on reconnect, and by App.js on the next start.
const switchAccount = async (signIn) => {
  const { data: { session: previous } } = await supabase.auth.getSession();
  // Saved before the sign-in: closing the app midway must not lose it.
  if (previous?.user?.is_anonymous) {
    await AsyncStorage.setItem(REPLACED_SESSION_KEY, JSON.stringify({
      userId: previous.user.id, access_token: previous.access_token, refresh_token: previous.refresh_token,
    }));
  }

  let user;
  try {
    user = await signIn();
  } catch (error) {
    await AsyncStorage.removeItem(REPLACED_SESSION_KEY);
    throw error;
  }

  rememberDeviceUser(user);
  setAnalyticsContext({ userId: user.id });
  if (await finishMerge()) return { status: 'merged' };
  const stop = onReconnect(async () => { if (await finishMerge()) stop(); });
  return { status: 'pending' };
};

const finishMerge = async () => {
  const result = await migrateLocalToServer();
  if (!result.migrated && result.reason !== 'already_migrated') return false;
  await removeReplacedAccount();
  return true;
};

/**
 * Signs in to the Albor account the Google/Apple account already belongs to.
 * @returns {Promise<{status: 'merged'|'pending'|'cancelled'|'error'}>}
 */
export const switchToExistingAccount = (provider, credential = null) => withResult(() => switchAccount(async () => {
  if (!credential) {
    return finishInBrowser(await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: REDIRECT_URL } }));
  }
  const { data, error } = await supabase.auth.signInWithIdToken(credential);
  if (error) throw error;
  return data.user;
}));

// Opens an anonymous account and copies this phone's records into it.
const startGuestAccount = async () => {
  const user = await ensureDeviceSession();
  if (!user) return false;
  setAnalyticsContext({ userId: user.id });
  await registerAndSavePushToken(user.id);
  const result = await migrateLocalToServer();
  return result.migrated || result.reason === 'already_migrated';
};

/**
 * Signs out of the linked account. It keeps its records on the server, and this
 * phone keeps its own copy under a new anonymous account.
 * @returns {Promise<{status: 'signed_out'|'error'}>}
 */
export const signOutAccount = () => withResult(async () => {
  if (!(await isOnline())) return { status: 'error' };
  await flushOfflineQueue();
  // Only the token's owner may remove it, so this has to happen while signed in.
  await unregisterPushToken(await registerAndSavePushToken((await getStoredUser())?.id));
  // The session is removed from the phone even when the server returns an error.
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) console.warn('[accountLink] sign-out not confirmed by the server:', error.message);
  rememberDeviceUser(null);
  if (!(await startGuestAccount())) {
    const stop = onReconnect(async () => { if (await startGuestAccount()) stop(); });
  }
  return { status: 'signed_out' };
});

// Opens the account kept from before the reinstall. Null when there is none or
// it no longer exists; throws when the server can't be reached.
const openPreviousAccount = async () => {
  const account = await getPreviousAccount();
  if (!account) return null;
  const client = openSecondClient();
  const { data, error } = await client.auth.refreshSession({ refresh_token: account.refresh_token });
  if (error?.name === 'AuthRetryableFetchError' || error?.status === 429) throw error;
  if (error || !data.session) {
    await skipPreviousAccount();
    return null;
  }
  // The old token is used up now.
  await savePreviousAccount({ ...account, refresh_token: data.session.refresh_token });
  return { client, session: data.session };
};

/**
 * After a reinstall: { lang } of the earlier account when it has read or saved
 * stories and the reader hasn't been asked yet, otherwise null.
 */
export const findPreviousRecords = async () => {
  try {
    const account = await getPreviousAccount();
    if (!account || account.declined) return null;
    const previous = await openPreviousAccount();
    if (!previous) return findPreviousRecords(); // gone: try the older one
    const counts = await Promise.all(['user_reads', 'user_favorites', 'user_collections', 'user_career_events'].map(async (table) => {
      const { count, error } = await previous.client.from(table)
        .select('*', { count: 'exact', head: true }).eq('user_id', account.userId);
      if (error) throw new Error(`${table}: ${error.message}`);
      return count;
    }));
    if (counts.some((count) => count > 0)) return { lang: account.lang };
    await skipPreviousAccount();
    return findPreviousRecords();
  } catch (error) {
    console.warn('[accountLink] earlier records not checked yet:', error?.message);
    return null;
  }
};

/** True while records from before a reinstall can still be loaded. */
export const hasPreviousAccount = async () => Boolean(await getPreviousAccount());

/** "Start fresh": don't ask again. Profile still offers the earlier records. */
export const declinePreviousAccount = async () => {
  const account = await getPreviousAccount();
  if (account) await savePreviousAccount({ ...account, declined: true });
};

/** @returns {Promise<{status: 'merged'|'pending'|'error'}>} */
export const restorePreviousAccount = () => withResult(async () => {
  const previous = await openPreviousAccount();
  if (!previous) return { status: 'error' };
  return switchAccount(async () => {
    const { access_token, refresh_token } = previous.session;
    const { data, error } = await supabase.auth.setSession({ access_token, refresh_token });
    if (error) throw error;
    await forgetPreviousAccount(); // it is the account in use again
    return data.user;
  });
});

/**
 * Deletes the anonymous account left behind by switchToExistingAccount(), once
 * its records are in the current account. Safe to call on every start.
 */
export const removeReplacedAccount = async () => {
  try {
    const stored = await AsyncStorage.getItem(REPLACED_SESSION_KEY);
    if (!stored) return;
    const { userId, access_token, refresh_token } = JSON.parse(stored);
    const current = await getStoredUser();
    // The sign-in never happened: the "replaced" account is still in use.
    if (!current || current.id === userId) {
      await AsyncStorage.removeItem(REPLACED_SESSION_KEY);
      return;
    }
    if (!(await isBackfillDone(current.id))) return;

    const old = openSecondClient();
    const { error: sessionError } = await old.auth.setSession({ access_token, refresh_token });
    // Retry later when the server can't be reached; any other error is final.
    if (sessionError?.name === 'AuthRetryableFetchError') return;
    if (!sessionError) {
      const { error } = await old.rpc('delete_my_account');
      if (error) throw error;
    }
    await AsyncStorage.removeItem(REPLACED_SESSION_KEY);
    // The push token row belonged to the deleted account.
    await registerAndSavePushToken(current.id);
  } catch (error) {
    console.warn('[accountLink] replaced account not removed yet:', error?.message);
  }
};
