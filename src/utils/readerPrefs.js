import AsyncStorage from '@react-native-async-storage/async-storage';

// Reading preferences, set on the Profile tab or in the reader's own settings.
// The reader steps point by point (`fontSize`); Profile offers three named sizes
// (`textSize`). Saving one keeps the other in step.
const STORAGE_KEY = '@albor_reader_prefs';

export const TEXT_SIZES = { small: 15, medium: 17, large: 20 };
export const NARRATION_RATES = [0.75, 1, 1.25, 1.5, 2];
const LINE_SPACINGS = [1.4, 1.55, 1.8];
export const DEFAULT_READER_PREFS = { textSize: 'medium', fontSize: TEXT_SIZES.medium, lineSpacing: 1.55, narrationRate: 1 };

const nearestTextSize = (fontSize) => Object.keys(TEXT_SIZES)
  .reduce((best, key) => (Math.abs(TEXT_SIZES[key] - fontSize) < Math.abs(TEXT_SIZES[best] - fontSize) ? key : best));

export const loadReaderPrefs = async () => {
  try {
    const stored = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY)) || {};
    const textSize = TEXT_SIZES[stored.textSize] ? stored.textSize : DEFAULT_READER_PREFS.textSize;
    return {
      textSize,
      fontSize: stored.fontSize >= 12 && stored.fontSize <= 24 ? stored.fontSize : TEXT_SIZES[textSize],
      lineSpacing: LINE_SPACINGS.includes(stored.lineSpacing) ? stored.lineSpacing : DEFAULT_READER_PREFS.lineSpacing,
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
  if (patch.textSize) next.fontSize = TEXT_SIZES[patch.textSize];
  else if (patch.fontSize) next.textSize = nearestTextSize(patch.fontSize);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
};
