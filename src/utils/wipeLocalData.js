import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, Paths } from 'expo-file-system';
import { INSTALL_AT_KEY } from './installGrace';

// Not user data: without these, deleting the account would restart the ad-free
// days and allow a referral bonus to be claimed twice.
const KEPT_KEYS = [INSTALL_AT_KEY, '@albor_referral_claimed'];

// Where expo-audio saves recordings inside the cache directory.
const recordingsDirectory = () => new Directory(Paths.cache, Platform.OS === 'ios' ? 'ExpoAudio' : 'Audio');

/**
 * Account deletion: removes the voice recording files and every AsyncStorage
 * key. Throws when something could not be deleted, so the caller can say so.
 */
export const wipeLocalData = async () => {
  const recordings = recordingsDirectory();
  if (recordings.exists) recordings.delete();
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((key) => !KEPT_KEYS.includes(key)));
};
