import AsyncStorage from '@react-native-async-storage/async-storage';
import { SCHEMA_VERSION } from './migration';

// One AsyncStorage value holds the whole ledger: earned ids, evidence and the
// pending celebration. A single setItem keeps an award and its celebration
// together, so a crash cannot store one without the other.

export const LEDGER_KEY = '@albor_achievements_v1';
const NEXT_KEY = '@albor_achievements_v1_next';
// Untouched copy of every legacy source, written once before the first switch.
export const BACKUP_KEY = '@albor_achievements_backup_v1';

// Writes run one after another, in call order.
let chain = Promise.resolve();
const serial = (task) => {
  const run = chain.then(task, task);
  chain = run.catch(() => {});
  return run;
};

const parse = (raw) => {
  if (!raw) return null;
  const value = JSON.parse(raw);
  return value && typeof value === 'object' ? value : null;
};

/** The active ledger, or null before the first migration. Rejects when storage fails. */
export const loadLedger = async () => {
  const ledger = parse(await AsyncStorage.getItem(LEDGER_KEY));
  return ledger?.schemaVersion === SCHEMA_VERSION ? ledger : null;
};

/**
 * Activates a migrated ledger: keep a backup of the old sources, write the
 * candidate beside the active key, read it back, and only then switch. On any
 * failure the active key is left as it was and false is returned.
 */
export const activateLedger = (ledger, legacyBackup) => serial(async () => {
  try {
    if (!(await AsyncStorage.getItem(BACKUP_KEY))) {
      await AsyncStorage.setItem(BACKUP_KEY, JSON.stringify({ savedAt: new Date().toISOString(), ...legacyBackup }));
    }
    const payload = JSON.stringify(ledger);
    await AsyncStorage.setItem(NEXT_KEY, payload);
    if ((await AsyncStorage.getItem(NEXT_KEY)) !== payload) return false;
    await AsyncStorage.setItem(LEDGER_KEY, payload);
    await AsyncStorage.removeItem(NEXT_KEY);
    return true;
  } catch (error) {
    console.warn('[achievements] migration not activated:', error?.message);
    return false;
  }
});

export const saveLedger = (ledger) => serial(() => AsyncStorage.setItem(LEDGER_KEY, JSON.stringify(ledger)));

export const clearLedger = () => serial(() => AsyncStorage.multiRemove([LEDGER_KEY, NEXT_KEY]));
