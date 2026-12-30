import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import { DAILY_PALETTE, SCRIM } from '../theme/theme';
import { t } from '../locales/i18n';
import { declinePreviousAccount, restorePreviousAccount } from '../services/accountLink';

/** Asked once after a reinstall, in the language used before it. */
const RecoveryPrompt = ({ records, onClose }) => {
  const { isDark, lang: currentLang, setLang } = useTheme();
  const c = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  const lang = records.lang || currentLang;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const load = async () => {
    setBusy(true);
    setMessage(null);
    const { status } = await restorePreviousAccount();
    if (status === 'error') {
      setMessage('accountLinkError');
      setBusy(false);
      return;
    }
    // A language picked since the reinstall stays.
    if (records.lang && !(await AsyncStorage.getItem('lang').catch(() => null))) setLang(records.lang);
    onClose();
  };
  const startFresh = async () => {
    await declinePreviousAccount();
    onClose();
  };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <View style={[styles.overlay, { backgroundColor: SCRIM }]}>
        <View accessibilityViewIsModal style={[styles.card, { backgroundColor: c.page }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: c.title }]}>{t('recoveryTitle', lang)}</Text>
          <Text style={[styles.text, { color: c.body }]}>{t('recoverySub', lang)}</Text>
          <Text accessibilityLiveRegion="polite" style={[styles.note, { color: message ? c.accent : c.muted }]}>
            {t(message || 'recoveryNote', lang)}
          </Text>
          {busy ? <ActivityIndicator style={styles.busy} color={c.accent} /> : (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={load}
                style={({ pressed }) => [styles.primary, { backgroundColor: c.primary }, pressed && styles.pressed]}
              >
                <Text style={[styles.buttonText, { color: c.onPrimary }]}>{t('recoveryLoad', lang)}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={startFresh}
                style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
              >
                <Text style={[styles.buttonText, { color: c.accent }]}>{t('recoveryFresh', lang)}</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 22 },
  card: { borderRadius: 26, padding: 24 },
  title: { fontFamily: 'Lora_700Bold', fontSize: 23, lineHeight: 30, marginBottom: 10 },
  text: { fontFamily: 'Inter_400Regular', fontSize: 15.2, lineHeight: 22 },
  note: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, marginTop: 10, marginBottom: 18 },
  primary: { minHeight: 54, borderRadius: 15, alignItems: 'center', justifyContent: 'center', padding: 12 },
  secondary: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  buttonText: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22 },
  pressed: { opacity: 0.7 },
  busy: { height: 108 },
});

export default RecoveryPrompt;
