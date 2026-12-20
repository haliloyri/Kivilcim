import React from 'react';
import {
  Image, Pressable, StyleSheet, Text, View,
} from 'react-native';
import { t } from '../../locales/i18n';
import LucideIcon from '../../components/icons/LucideIcon';
import { useLibraryTheme } from '../../components/library/LibraryParts';
import { ACHIEVEMENT_BY_ID, isCategorySlot } from './catalog';
import { metalOf, titleOf } from './copy';
import { CATEGORY_SLOT_BY_ID } from './metrics';
import { medalFor } from './visuals';

// Shared pieces of the achievement screens.

const hidden = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };
const pressed = ({ pressed: isPressed }) => (isPressed ? { opacity: 0.7 } : null);

/** A medal image; not yet earned medals are faded. Missing art falls back to an icon. */
export const Medal = ({ id, size, earned = true, style }) => {
  const { c } = useLibraryTheme();
  const source = medalFor(id);
  if (!source) {
    return (
      <View {...hidden} style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }, style]}>
        <LucideIcon name="Award" size={size * 0.45} color={earned ? c.accent : c.muted} />
      </View>
    );
  }
  return <Image {...hidden} source={source} resizeMode="contain" style={[{ width: size, height: size, opacity: earned ? 1 : 0.42 }, style]} />;
};

export const ProgressBar = ({ ratio, style }) => {
  const { c } = useLibraryTheme();
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
  return (
    <View {...hidden} style={[styles.track, { backgroundColor: c.divider }, style]}>
      <View style={[styles.fill, { width: `${clamped * 100}%`, backgroundColor: c.accent }]} />
    </View>
  );
};

/** State line under a medal: earned, metal level for categories, or progress. Never colour alone. */
export const cellState = (cell, lang) => {
  if (cell.earned) {
    return isCategorySlot(cell.slot) ? metalOf(cell.earned, lang) : t('ach.stateEarned', lang);
  }
  return t('ach.stateProgress', lang, { current: cell.progress?.current ?? 0, target: cell.progress?.target ?? cell.shown.target });
};

export const cellTitle = (cell, lang) => (isCategorySlot(cell.slot) ? t(`ach.cat.${cell.slot}`, lang) : titleOf(cell.shown, lang));

export const MedalCell = ({ cell, width, onPress, medalSize = 72 }) => {
  const { c, lang } = useLibraryTheme();
  const title = cellTitle(cell, lang);
  const state = cellState(cell, lang);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${isCategorySlot(cell.slot) ? `${title}, ${titleOf(cell.shown, lang)}` : title}, ${state}`}
      onPress={onPress}
      style={(s) => [styles.cell, { width }, pressed(s)]}
    >
      <Medal id={cell.shown.id} size={medalSize} earned={Boolean(cell.earned)} />
      <Text style={[styles.cellTitle, { color: c.title }]}>{title}</Text>
      <Text style={[styles.cellState, { color: cell.earned ? c.accent : c.muted }]}>{state}</Text>
    </Pressable>
  );
};

/** Earned achievements, newest first; undated ones after the dated ones. */
export const recentEarned = (earned, limit = Infinity) => Object.entries(earned || {})
  .filter(([id]) => ACHIEVEMENT_BY_ID[id])
  .sort(([idA, a], [idB, b]) => {
    if (a.at && b.at) return b.at.localeCompare(a.at);
    if (a.at || b.at) return a.at ? -1 : 1;
    return ACHIEVEMENT_BY_ID[idB].priority - ACHIEVEMENT_BY_ID[idA].priority;
  })
  .slice(0, limit)
  .map(([id, entry]) => ({ def: ACHIEVEMENT_BY_ID[id], entry }));

const CATEGORY_ID_BY_SLOT = Object.fromEntries(Object.entries(CATEGORY_SLOT_BY_ID).map(([id, slot]) => [slot, Number(id)]));

/**
 * Where a target leads, or null when no screen helps with it (sharing and
 * conversation start from a story, so there is no dead-end button for them).
 */
export const targetFor = (def, lang) => {
  switch (def.metric) {
    case 'read':
    case 'days':
    case 'categories':
    case 'all':
      return { label: t('ach.goStories', lang), route: ['LibraryTab'] };
    case 'readByCategory':
      return {
        label: t('ach.goCategory', lang, { category: t(`ach.cat.${def.slot}`, lang) }),
        route: ['LibraryTab', { screen: 'LibraryStories', params: { kind: 'topic', id: CATEGORY_ID_BY_SLOT[def.slot], title: t(`ach.cat.${def.slot}`, lang) }, initial: false }],
      };
    case 'routes':
      return { label: t('ach.goRoutes', lang), route: ['ProgressTab', { screen: 'YolumHome' }] };
    case 'saved':
      return { label: t('ach.goSaved', lang), route: ['LibraryTab', { screen: 'LibrarySaved', initial: false }] };
    default:
      return null;
  }
};

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  cell: { alignItems: 'center', paddingHorizontal: 4, minHeight: 48 },
  cellTitle: { fontFamily: 'Inter_700Bold', fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: 8 },
  cellState: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: 2 },
});
