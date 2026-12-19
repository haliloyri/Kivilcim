// narrationQuota.js — free users may start story narration a limited number of
// times in total; after that the Premium paywall opens instead.
//
// A "listen" is a fresh playback start. Resuming a paused player is not counted.

import AsyncStorage from '@react-native-async-storage/async-storage';

export const FREE_NARRATION_LIMIT = 3;
export const FREE_NARRATIONS_STORAGE_KEY = '@albor_free_narrations_used';

export const canStartNarration = ({ isPremium, used }) =>
  Boolean(isPremium) || used < FREE_NARRATION_LIMIT;

export const getFreeNarrationsUsed = async () => {
  try {
    const value = Number.parseInt(await AsyncStorage.getItem(FREE_NARRATIONS_STORAGE_KEY), 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
};

export const recordFreeNarration = async () => {
  const used = (await getFreeNarrationsUsed()) + 1;
  try {
    await AsyncStorage.setItem(FREE_NARRATIONS_STORAGE_KEY, String(used));
  } catch {
    // Storage failure only means this listen is not counted.
  }
  return used;
};
