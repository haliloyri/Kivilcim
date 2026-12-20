import React, { useRef, useState } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useUserData } from '../context/UserDataContext';
import { DAILY_PALETTE, DAILY_TYPE } from '../theme/theme';
import { t } from '../locales/i18n';
import { ensureNotificationPermission, registerAndSavePushToken } from '../utils/notifications';
import { getCachedDeviceUserId } from '../services/supabase';
import { ANALYTICS_EVENTS, trackEvent } from '../utils/analytics';
import LucideIcon from '../components/icons/LucideIcon';
import Albi from '../components/Albi';

// Reading reminder (Albor flow kit, screen 04). Opened only by the reader, from
// Home's "Set a reading reminder" link after a first finished story. One daily
// local time; notification permission is requested on confirm, never before.

// 'pending' from onboarding until the reader sets a reminder or skips; then 'done'.
export const REMINDER_OFFER_KEY = '@albor_reminder_offer';

const PRESETS = [
  { id: 'morning', icon: 'Sun', label: 'reminder_morning', time: { hour: 8, minute: 0 } },
  { id: 'noon', icon: 'SunMedium', label: 'reminder_noon', time: { hour: 13, minute: 0 } },
  { id: 'evening', icon: 'Moon', label: 'reminder_evening', time: { hour: 21, minute: 0 } },
];
// Same step as the reminder time on the Profile tab.
const MINUTE_STEP = 15;

const pad = (n) => String(n).padStart(2, '0');
const timeLabel = ({ hour, minute }) => `${pad(hour)}:${pad(minute)}`;
const pressed = ({ pressed: isPressed }) => (isPressed ? { opacity: 0.7 } : null);
const type = (role) => {
  const [fontFamily, fontSize, lineHeight] = DAILY_TYPE[role];
  return { fontFamily, fontSize, lineHeight };
};

/** Hour or minute with its − and + buttons. */
const Stepper = ({ c, id, label, value, onStep }) => (
  <View style={styles.stepper}>
    {[['Minus', -1, '−', 'minus'], ['Plus', 1, '+', 'plus']].map(([icon, direction, sign, name]) => (
      <Pressable
        key={icon}
        testID={`reminder-${id}-${name}`}
        accessibilityRole="button"
        accessibilityLabel={`${label} ${sign}`}
        accessibilityValue={{ text: pad(value) }}
        onPress={() => onStep(direction)}
        style={(state) => [styles.stepButton, pressed(state)]}
      >
        <LucideIcon name={icon} size={18} color={c.accent} />
      </Pressable>
    ))}
    <Text style={[styles.stepValue, { color: c.title }]} accessible={false}>{pad(value)}</Text>
  </View>
);

const ReadingReminderScreen = ({ navigation }) => {
  const { isDark, lang } = useTheme();
  const { preferences, updatePreferences } = useUserData();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale = 1 } = useWindowDimensions();
  const c = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  const gutter = width < 360 ? 16 : 22;

  const [choice, setChoice] = useState('evening');
  const [custom, setCustom] = useState(preferences?.reminderTime || PRESETS[2].time);
  const [saving, setSaving] = useState(false);
  const [denied, setDenied] = useState(false);
  const savingRef = useRef(false);

  const time = choice === 'custom' ? custom : PRESETS.find((preset) => preset.id === choice).time;
  const confirmLabel = t('reminder_set_for', lang).replace('{{time}}', timeLabel(time));
  // The picture gives way first on short screens and at large text sizes.
  const albiSize = Math.round(Math.min(150, height * 0.18) / Math.max(1, fontScale));

  const select = (id) => {
    Haptics.selectionAsync().catch(() => {});
    setChoice(id);
  };

  const closeOffer = () => AsyncStorage.setItem(REMINDER_OFFER_KEY, 'done').catch(() => {});

  const confirm = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const granted = await ensureNotificationPermission().catch(() => false);
      trackEvent(ANALYTICS_EVENTS.NOTIFICATION_PERMISSION_RESULT, { granted, source: 'reading_reminder', lang });
      await closeOffer();
      if (!granted) {
        // Without permission nothing would be delivered, so the reminder stays off.
        setDenied(true);
        return;
      }
      // Startup only registers a device that already had permission.
      registerAndSavePushToken(getCachedDeviceUserId()).catch(() => {});
      await updatePreferences({ remindersEnabled: true, reminderTime: time });
      navigation.goBack();
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const skip = async () => {
    await closeOffer();
    navigation.goBack();
  };

  const row = ({ id, icon, label, value, selected, role }) => (
    <Pressable
      key={id}
      testID={`reminder-${id}`}
      accessibilityRole={role}
      accessibilityLabel={`${label}, ${value}`}
      accessibilityState={role === 'radio' ? { selected } : { expanded: selected }}
      onPress={() => select(id)}
      style={(state) => [styles.row, { borderBottomColor: c.divider }, pressed(state)]}
    >
      <LucideIcon name={icon} size={22} color={c.accent} />
      <Text style={[styles.rowLabel, { color: c.title }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: c.muted }]}>{value}</Text>
      {role === 'radio' ? (
        <View style={[styles.radio, selected ? { backgroundColor: c.accent, borderColor: c.accent } : { borderColor: c.muted }]}>
          {selected ? <LucideIcon name="Check" size={14} color={c.page} strokeWidth={2.75} /> : null}
        </View>
      ) : (
        <View style={styles.radioSlot}>
          <LucideIcon name="ChevronRight" size={20} color={c.muted} />
        </View>
      )}
    </Pressable>
  );

  return (
    <View style={[styles.root, { backgroundColor: c.page, paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={c.page} />
      <View style={[styles.header, { paddingHorizontal: gutter - 12 }]}>
        <Pressable
          testID="reminder-back"
          accessibilityRole="button"
          accessibilityLabel={t('back', lang)}
          onPress={() => navigation.goBack()}
          style={(state) => [styles.back, pressed(state)]}
        >
          <LucideIcon name="ArrowLeft" size={24} color={c.title} />
        </Pressable>
        <Text numberOfLines={1} style={[styles.headerTitle, { color: c.title }]}>{t('profBell', lang)}</Text>
        <View style={styles.back} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 20 }}>
        <View style={styles.albi}>
          <Albi pose="gece" size={albiSize} />
        </View>
        <Text accessibilityRole="header" style={[type('hero'), styles.center, { color: c.title }]}>
          {t('reminder_heading', lang)}
        </Text>
        <Text style={[styles.sub, { color: c.body }]}>{t('reminder_sub', lang)}</Text>
        <View accessibilityRole="radiogroup">
          {PRESETS.map((preset) => row({
            id: preset.id,
            icon: preset.icon,
            label: t(preset.label, lang),
            value: timeLabel(preset.time),
            selected: choice === preset.id,
            role: 'radio',
          }))}
        </View>
        {row({
          id: 'custom',
          icon: 'Clock',
          label: t('reminder_other_time', lang),
          value: choice === 'custom' ? timeLabel(custom) : t('reminder_choose', lang),
          selected: choice === 'custom',
          role: 'button',
        })}
        {choice === 'custom' ? (
          <View style={[styles.time, { backgroundColor: c.surface }]} accessibilityLabel={timeLabel(custom)}>
            <Stepper
              c={c} id="hour" label={t('profHour', lang)} value={custom.hour}
              onStep={(d) => setCustom({ ...custom, hour: (custom.hour + d + 24) % 24 })}
            />
            <Text style={[styles.stepColon, { color: c.title }]} accessible={false}>:</Text>
            <Stepper
              c={c} id="minute" label={t('profMinute', lang)} value={custom.minute}
              onStep={(d) => setCustom({ ...custom, minute: (custom.minute + d * MINUTE_STEP + 60) % 60 })}
            />
          </View>
        ) : null}
        {denied ? (
          <Text testID="reminder-denied" accessibilityRole="alert" style={[styles.note, { color: c.accent }]}>
            {`${t('profileRemindersOff', lang)}. ${t('profileRemindersOffSub', lang)}`}
          </Text>
        ) : (
          <Text style={[styles.note, { color: c.muted }]}>{t('reminder_permission_note', lang)}</Text>
        )}
      </ScrollView>
      <View style={{ paddingHorizontal: gutter, paddingBottom: Math.max(insets.bottom, 12) + 4 }}>
        <Pressable
          testID="reminder-confirm"
          accessibilityRole="button"
          accessibilityLabel={confirmLabel}
          accessibilityState={{ disabled: saving, busy: saving }}
          disabled={saving}
          onPress={confirm}
          style={(state) => [styles.primary, { backgroundColor: c.primary }, pressed(state)]}
        >
          {saving
            ? <ActivityIndicator color={c.onPrimary} />
            : <Text style={[type('button'), styles.center, { color: c.onPrimary }]}>{confirmLabel}</Text>}
        </Pressable>
        <Pressable
          testID="reminder-skip"
          accessibilityRole="button"
          accessibilityLabel={t('reminder_skip', lang)}
          onPress={skip}
          style={(state) => [styles.skip, pressed(state)]}
        >
          <Text style={[styles.skipText, { color: c.accent }]}>{t('reminder_skip', lang)}</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { textAlign: 'center' },
  header: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  albi: { alignItems: 'center', marginTop: 4, marginBottom: 20 },
  sub: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 22, textAlign: 'center', marginTop: 12, marginBottom: 12 },
  row: { minHeight: 59, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  rowLabel: { flex: 1, fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22 },
  rowValue: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, marginRight: 12 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  radioSlot: { width: 22, alignItems: 'center' },
  time: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, marginTop: 12, paddingVertical: 4 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: 132 },
  stepButton: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  stepValue: { position: 'absolute', left: 48, right: 48, textAlign: 'center', fontFamily: 'Inter_700Bold', fontSize: 18, lineHeight: 24 },
  stepColon: { fontFamily: 'Inter_700Bold', fontSize: 18, lineHeight: 24 },
  note: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: 24 },
  primary: { minHeight: 54, borderRadius: 15, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  skip: { minHeight: 48, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
  skipText: { fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 21, textAlign: 'center' },
});

export default ReadingReminderScreen;
