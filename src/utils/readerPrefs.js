import AsyncStorage from '@react-native-async-storage/async-storage';

// Reading preferences set on the Profile tab and applied by the story reader.
const STORAGE_KEY = '@albor_reader_prefs';

export const TEXT_SIZES = { small: 15, medium: 17, large: 20 };
export const NARRATION_RATES = [0.75, 1, 1.25, 1.5, 2];
export const DEFAULT_READER_PREFS = { textSize: 'medium', narrationRate: 1 };

export const loadReaderPrefs = async () => {
  try {
    const stored = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY)) || {};
    return {
      textSize: TEXT_SIZES[stored.textSize] ? stored.textSize : DEFAULT_READER_PREFS.textSize,
      narrationRate: NARRATION_RATES.includes(stored.narrationRate)
        ? stored.narrationRate : DEFAULT_READER_PREFS.narrationRate,
    };
  } catch {
    return DEFAULT_READER_PREFS;
  }
};

/** Throws when the value could not be stored, so the caller can offer a retry. */
export const saveReaderPrefs = async (patch) => {
  const next = { ...(await loadReaderPrefs()), ...patch };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
};
