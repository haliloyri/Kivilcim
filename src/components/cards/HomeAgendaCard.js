import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import { toUpperFor } from '../../utils/locale';
import { HOME_PALETTE } from '../../theme/theme';
import StoryCover from '../home/StoryCover';

/** One-row link to the next story of this month's agenda path; draws nothing when there is no next story. */
const HomeAgendaCard = ({ path, onPress }) => {
  const { layout, lang, isDark } = useTheme();
  if (!path || path.completed || !path.nextStory) return null;
  const c = HOME_PALETTE[isDark ? 'dark' : 'light'];
  const frame = t('agenda.thisMonth', lang);
  const progress = t('agenda.progress', lang, { read: path.readCount, total: path.total });

  return (
    <TouchableOpacity
      onPress={() => onPress?.(path.nextStory)}
      activeOpacity={0.82}
      accessibilityRole="button"
      accessibilityLabel={`${frame}: ${path.title}, ${progress}`}
      style={[styles.card, { marginHorizontal: layout.padding.horizontal, backgroundColor: c.card, borderColor: c.border }]}
    >
      <StoryCover story={path.nextStory} width={48} height={48} radius={10} />
      <View style={styles.copy}>
        <Text numberOfLines={1} style={[styles.frame, { color: c.amberText }]}>{toUpperFor(frame, lang)}</Text>
        <Text numberOfLines={2} style={[styles.title, { color: c.text }]}>{path.title}</Text>
        <Text numberOfLines={1} style={[styles.progress, { color: c.textSecondary }]}>{progress}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: { minHeight: 66, marginTop: 10, padding: 9, borderWidth: 1, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 11 },
  copy: { flex: 1, minWidth: 0 },
  frame: { fontFamily: 'Inter_600SemiBold', fontSize: 9, letterSpacing: 0.35 },
  title: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 17, marginTop: 2 },
  progress: { fontFamily: 'Inter_400Regular', fontSize: 10, marginTop: 3 },
});

export default HomeAgendaCard;
