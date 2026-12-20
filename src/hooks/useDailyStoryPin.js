import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DAILY_STORY_PIN_KEY, parseDailyPin } from '../utils/dailyHome';

/**
 * Today's story pin, kept on the device so a restart, a language change or a
 * theme change cannot swap or "un-finish" the day's story. `save` resolves
 * only after the write lands and rejects if it fails, so callers can keep the
 * old story on error. A write that finishes late never overrides a newer one.
 */
const useDailyStoryPin = () => {
  const [pin, setPin] = useState(undefined); // undefined while loading
  const writeSeq = useRef(0);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(DAILY_STORY_PIN_KEY)
      .then((raw) => { if (alive) setPin((current) => (current === undefined ? parseDailyPin(raw) : current)); })
      .catch(() => { if (alive) setPin((current) => (current === undefined ? null : current)); });
    return () => { alive = false; };
  }, []);

  const save = useCallback(async (next) => {
    const seq = ++writeSeq.current;
    await AsyncStorage.setItem(DAILY_STORY_PIN_KEY, JSON.stringify(next));
    if (seq === writeSeq.current) setPin(next);
    return next;
  }, []);

  return { pin: pin ?? null, ready: pin !== undefined, save };
};

export default useDailyStoryPin;
