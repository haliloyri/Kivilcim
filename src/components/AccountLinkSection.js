import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import Svg, { Path } from 'react-native-svg';
import { t } from '../locales/i18n';
import {
  getLinkedAccount, hasPreviousAccount, isAppleLinkAvailable, linkAccount,
  restorePreviousAccount, signOutAccount, switchToExistingAccount,
} from '../services/accountLink';
import LucideIcon from './icons/LucideIcon';

const PROVIDER_NAMES = { google: 'Google', apple: 'Apple' };

// Google's sign-in mark; its colours are fixed by Google's brand rules.
const GoogleMark = () => (
  <Svg width={18} height={18} viewBox="0 0 48 48">
    <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </Svg>
);

/** Google / Apple linking at the top of Profile > Account and privacy. */
const AccountLinkSection = ({ c, lang, isDark }) => {
  const [account, setAccount] = useState(undefined); // undefined until read
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    const [linked, apple, previous] = await Promise.all([
      getLinkedAccount(), isAppleLinkAvailable(), hasPreviousAccount(),
    ]);
    if (!mounted.current) return;
    setAccount(linked);
    setAppleAvailable(apple);
    setHasPrevious(previous);
  }, []);
  useEffect(() => {
    mounted.current = true;
    refresh();
    return () => { mounted.current = false; };
  }, [refresh]);

  const finish = async (status) => {
    await refresh();
    if (mounted.current) setBusy(false);
    if (status === 'error') Alert.alert(t('alert_error', lang), t('accountLinkError', lang));
    if (status === 'signOutError') Alert.alert(t('alert_error', lang), t('accountSignOutError', lang));
    if (status === 'pending') Alert.alert(t('accountLinkPendingTitle', lang), t('accountLinkPendingSub', lang));
    if (status === 'merged') Alert.alert(t('accountLinkMergedTitle', lang), t('accountLinkMergedSub', lang));
  };

  const link = async (provider) => {
    if (busy) return;
    setBusy(true);
    const { status, credential } = await linkAccount(provider);
    if (status !== 'exists') { await finish(status); return; }
    const name = PROVIDER_NAMES[provider];
    Alert.alert(t('accountLinkExistsTitle', lang), t('accountLinkExistsSub', lang, { provider: name }), [
      { text: t('profileCancel', lang), style: 'cancel', onPress: () => finish('cancelled') },
      {
        text: t('accountLinkExistsCta', lang),
        onPress: async () => finish((await switchToExistingAccount(provider, credential)).status),
      },
    ]);
  };

  const loadPrevious = async () => {
    setBusy(true);
    await finish((await restorePreviousAccount()).status);
  };

  const signOut = () => {
    Alert.alert(t('accountSignOutTitle', lang), t('accountSignOutSub', lang, { provider: PROVIDER_NAMES[account.provider] }), [
      { text: t('profileCancel', lang), style: 'cancel' },
      {
        text: t('accountSignOut', lang),
        onPress: async () => {
          setBusy(true);
          const { status } = await signOutAccount();
          await finish(status === 'error' ? 'signOutError' : status);
        },
      },
    ]);
  };

  if (account === undefined) return null;

  if (account) {
    return (
      <View style={[styles.linked, { backgroundColor: c.surface }]}>
        <LucideIcon name="Check" size={18} color={c.accent} />
        <View style={styles.linkedText}>
          <Text style={[styles.title, { color: c.title }]}>
            {t('accountLinkedWith', lang, { provider: PROVIDER_NAMES[account.provider] })}
          </Text>
          {account.email ? <Text style={[styles.sub, { color: c.muted }]}>{account.email}</Text> : null}
        </View>
        {busy ? <ActivityIndicator color={c.accent} /> : (
          <Pressable
            accessibilityRole="button"
            onPress={signOut}
            style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
          >
            <Text style={[styles.title, { color: c.accent }]}>{t('accountSignOut', lang)}</Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <Text style={[styles.sub, { color: c.muted }]}>{t('accountLinkSub', lang)}</Text>
      {busy ? (
        <ActivityIndicator style={styles.busy} color={c.accent} accessibilityLabel={t('accountLinkBusy', lang)} />
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('accountLinkGoogle', lang)}
            onPress={() => link('google')}
            style={({ pressed }) => [styles.google, pressed && styles.pressed]}
          >
            <GoogleMark />
            <Text style={styles.googleText}>{t('accountLinkGoogle', lang)}</Text>
          </Pressable>
          {appleAvailable ? (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={isDark
                ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={12}
              style={styles.apple}
              onPress={() => link('apple')}
            />
          ) : null}
          {hasPrevious ? (
            <Pressable
              accessibilityRole="button"
              onPress={loadPrevious}
              style={({ pressed }) => [styles.previous, pressed && styles.pressed]}
            >
              <Text style={[styles.title, { color: c.accent }]}>{t('recoveryLater', lang)}</Text>
            </Pressable>
          ) : null}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: 10, marginBottom: 10 },
  sub: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 21 },
  linked: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 10 },
  linkedText: { flex: 1 },
  signOut: { minHeight: 44, justifyContent: 'center' },
  google: {
    minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: '#747775', backgroundColor: '#FFFFFF',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10,
  },
  googleText: { fontFamily: 'Inter_600SemiBold', fontSize: 16, lineHeight: 22, color: '#1F1F1F' },
  pressed: { opacity: 0.7 },
  apple: { height: 48 },
  previous: { minHeight: 48, justifyContent: 'center' },
  busy: { height: 106 },
});

export default AccountLinkSection;
