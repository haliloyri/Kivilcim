/**
 * recoveryKey.js — keeps the account's refresh token in the iOS Keychain,
 * which usually survives deleting the app (Apple does not guarantee it), so a
 * reinstall can offer the earlier records (accountLink.js).
 *
 * Two slots: the account in use, and the one found after a reinstall:
 * { userId, refresh_token, lang, declined?, older? }. The server replaces the token on
 * every refresh, so the slot is rewritten on every session change.
 *
 * iOS only: Android's secure storage is erased together with the app.
 * Never throws; without the Keychain there is simply nothing to recover.
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const CURRENT = 'albor_account';
const PREVIOUS = 'albor_previous_account';

const read = async (slot) => {
  if (Platform.OS !== 'ios') return null;
  try {
    return JSON.parse(await SecureStore.getItemAsync(slot));
  } catch {
    return null;
  }
};

const write = async (slot, value) => {
  if (Platform.OS !== 'ios') return;
  try {
    if (!value) await SecureStore.deleteItemAsync(slot);
    else {
      await SecureStore.setItemAsync(slot, JSON.stringify(value), {
        // Readable by background token refreshes; never copied to another device.
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      });
    }
  } catch (error) {
    console.warn('[recoveryKey] keychain write failed:', error?.message);
  }
};

/** Auth listener: mirrors the session in use. */
export const mirrorSession = async (event, session) => {
  if (event === 'SIGNED_OUT') await write(CURRENT, null);
  else if (session?.refresh_token) {
    await write(CURRENT, {
      userId: session.user.id,
      refresh_token: session.refresh_token,
      lang: await AsyncStorage.getItem('lang').catch(() => null),
    });
  }
};

/**
 * Call before opening a new account: a key without a session means the app was
 * reinstalled. An earlier account still waiting for an answer is kept; a
 * declined one stays behind the newer account, which may turn out to be empty.
 */
export const setAsidePreviousAccount = async () => {
  const found = await read(CURRENT);
  if (!found) return;
  const waiting = await read(PREVIOUS);
  if (!waiting) await write(PREVIOUS, found);
  else if (waiting.declined) {
    const { userId, refresh_token, lang } = waiting;
    await write(PREVIOUS, { ...found, older: { userId, refresh_token, lang } });
  }
};

export const getPreviousAccount = () => read(PREVIOUS);
export const savePreviousAccount = (account) => write(PREVIOUS, account);
export const forgetPreviousAccount = () => write(PREVIOUS, null);
/** Drops an empty or deleted account; the older one, if any, takes its place. */
export const skipPreviousAccount = async () => write(PREVIOUS, (await read(PREVIOUS))?.older);
