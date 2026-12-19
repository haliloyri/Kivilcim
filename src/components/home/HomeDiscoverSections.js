import React from 'react';
import {
  ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import { HOME_PALETTE } from '../../theme/theme';
import StoryCover from './StoryCover';

const useHomePalette = () => HOME_PALETTE[useTheme().isDark ? 'dark' : 'light'];

const metaFor = (story, getCategoryLabel) => [
  getCategoryLabel?.(story) || story.parent_cat || story.cat,
  story.author || story.source_book,
].filter(Boolean).join(' · ');

/** Category and author line; a locked story carries its lock here, not on the artwork. */
const StoryMeta = ({ text, locked }) => {
  const c = useHomePalette();
  return (
    <View style={styles.metaRow}>
      {locked ? <Ionicons name="lock-closed" size={11} color={c.textSecondary} /> : null}
      <Text numberOfLines={1} style={[styles.meta, { color: c.textSecondary }]}>{text}</Text>
    </View>
  );
};

/**
 * Section heading. With `actionLabel` the link sits on the right ("Tümünü gör");
 * without it the title itself is the link and carries the arrow.
 */
export const HomeSectionHeader = ({ title, actionLabel, onPress }) => {
  const { layout } = useTheme();
  const c = useHomePalette();
  const titleText = <Text accessibilityRole="header" numberOfLines={1} style={[styles.sectionTitle, { color: c.text }]}>{title}</Text>;
  return (
    <View style={[styles.sectionHeader, { paddingHorizontal: layout.padding.horizontal }]}>
      {actionLabel || !onPress ? titleText : (
        <TouchableOpacity onPress={onPress} hitSlop={HIT_SLOP} accessibilityRole="button" accessibilityLabel={title} style={styles.sectionLink}>
          {titleText}
          <Ionicons name="arrow-forward" size={15} color={c.text} />
        </TouchableOpacity>
      )}
      {actionLabel ? (
        <TouchableOpacity onPress={onPress} hitSlop={HIT_SLOP} accessibilityRole="button" accessibilityLabel={`${actionLabel}: ${title}`} style={styles.sectionAction}>
          <Text style={[styles.sectionActionText, { color: c.text }]}>{actionLabel}</Text>
          <Ionicons name="arrow-forward" size={14} color={c.text} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export const HomeCategoryChips = ({ categories = [], activeFilter, onSelectFilter }) => {
  const { layout, lang } = useTheme();
  const c = useHomePalette();
  if (!categories.length) return null;
  return (
    <View style={styles.chipsSection}>
      <Text style={[styles.chipsLabel, { color: c.text, paddingHorizontal: layout.padding.horizontal }]}>{t('homeAreasLabel', lang)}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: layout.padding.horizontal, gap: 8 }}>
        {categories.map((item) => {
          const active = item.key === activeFilter;
          return (
            <TouchableOpacity
              key={String(item.key)}
              onPress={() => onSelectFilter(item.key)}
              activeOpacity={0.82}
              hitSlop={{ top: 5, bottom: 5 }}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={item.label}
              style={[styles.chip, { backgroundColor: active ? c.petrol : c.card, borderColor: active ? c.petrol : c.border }]}
            >
              <Text style={[styles.chipText, { color: active ? c.onPetrol : c.petrol }]}>{item.label}</Text>
              {active ? <View style={[styles.chipDot, { backgroundColor: c.amber }]} /> : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

/** Two equal cards with the artwork on top. */
export const HomeStoryPair = ({ stories = [], width, getCategoryLabel, isLocked, onStoryPress }) => {
  const { layout } = useTheme();
  const c = useHomePalette();
  const cardWidth = (width - layout.padding.horizontal * 2 - PAIR_GAP) / 2;
  return (
    <View style={[styles.pair, { paddingHorizontal: layout.padding.horizontal }]}>
      {stories.map((story) => (
        <TouchableOpacity
          key={story.story_id}
          onPress={() => onStoryPress(story)}
          activeOpacity={0.84}
          accessibilityRole="button"
          accessibilityLabel={`${story.title}, ${metaFor(story, getCategoryLabel)}`}
          style={[styles.pairCard, { width: cardWidth, backgroundColor: c.card, borderColor: c.border }]}
        >
          <StoryCover story={story} width={cardWidth} height={84} />
          <View style={styles.pairCopy}>
            <StoryMeta text={metaFor(story, getCategoryLabel)} locked={Boolean(isLocked?.(story.story_id))} />
            <Text numberOfLines={2} style={[styles.cardTitle, { color: c.text }]}>{story.title}</Text>
            {story.description ? <Text numberOfLines={1} style={[styles.note, { color: c.textSecondary }]}>{story.description}</Text> : null}
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

export const HomeRankedList = ({ stories = [], getCategoryLabel, isLocked, isFavorite, onToggleFavorite, onStoryPress }) => {
  const { layout, lang } = useTheme();
  const c = useHomePalette();
  return (
    <View style={[styles.ranked, { marginHorizontal: layout.padding.horizontal, backgroundColor: c.card, borderColor: c.border }]}>
      {stories.map((story, index) => {
        const saved = Boolean(isFavorite?.(story.story_id));
        return (
          <View key={story.story_id} style={[styles.rankedRow, index > 0 && { borderTopWidth: 1, borderTopColor: c.border }]}>
            <TouchableOpacity
              onPress={() => onStoryPress(story)}
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel={`${index + 1}. ${story.title}, ${metaFor(story, getCategoryLabel)}`}
              style={styles.rankedMain}
            >
              <View style={[styles.rankNumber, { backgroundColor: c.petrol }]}>
                <Text style={[styles.rankNumberText, { color: c.onPetrol }]}>{index + 1}</Text>
              </View>
              <StoryCover story={story} width={62} height={46} radius={9} />
              <View style={styles.rankedCopy}>
                <Text numberOfLines={2} style={[styles.cardTitle, { color: c.text }]}>{story.title}</Text>
                <StoryMeta text={metaFor(story, getCategoryLabel)} locked={Boolean(isLocked?.(story.story_id))} />
              </View>
              <Ionicons name="chevron-forward" size={17} color={c.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onToggleFavorite?.(story.story_id)}
              accessibilityRole="button"
              accessibilityState={{ selected: saved }}
              accessibilityLabel={`${t('readerFavorite', lang)}: ${story.title}`}
              style={styles.bookmark}
            >
              <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={19} color={saved ? c.amber : c.petrol} />
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
};

/** Sideways shelf: small artwork on the left, text on the right. */
export const HomeStoryShelf = ({ stories = [], width, getCategoryLabel, getNote, isLocked, onStoryPress }) => {
  const { layout } = useTheme();
  const c = useHomePalette();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: layout.padding.horizontal, gap: 10 }}>
      {stories.map((story) => {
        const note = getNote?.(story) || story.description;
        return (
          <TouchableOpacity
            key={story.story_id}
            onPress={() => onStoryPress(story)}
            activeOpacity={0.84}
            accessibilityRole="button"
            accessibilityLabel={`${story.title}, ${metaFor(story, getCategoryLabel)}`}
            style={[styles.shelfCard, { width: Math.min(300, Math.round(width * 0.68)), backgroundColor: c.card, borderColor: c.border }]}
          >
            <StoryCover story={story} width={74} height={78} radius={10} />
            <View style={styles.shelfCopy}>
              <StoryMeta text={metaFor(story, getCategoryLabel)} locked={Boolean(isLocked?.(story.story_id))} />
              <Text numberOfLines={2} style={[styles.cardTitle, { color: c.text }]}>{story.title}</Text>
              {note ? <Text numberOfLines={2} style={[styles.note, { color: c.textSecondary }]}>{note}</Text> : null}
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

export const HomePremiumBanner = ({ dailyQuota, onPress }) => {
  const { layout, lang } = useTheme();
  const c = useHomePalette();
  const body = t('homePremiumBody', lang, { count: dailyQuota });
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      accessibilityRole="button"
      accessibilityLabel={`${t('homePremiumTitle', lang)}. ${body}`}
      style={[styles.premium, { left: layout.padding.horizontal, right: layout.padding.horizontal, backgroundColor: c.amber }]}
    >
      <View style={styles.premiumCopy}>
        <View style={styles.premiumTitleRow}>
          <Ionicons name="sparkles" size={14} color="#FFE3A3" />
          <Text numberOfLines={1} style={[styles.premiumTitle, { color: c.onAmber }]}>{t('homePremiumTitle', lang)}</Text>
        </View>
        <Text numberOfLines={3} style={[styles.premiumBody, { color: c.onAmber }]}>{body}</Text>
      </View>
      <View style={styles.premiumDivider} />
      <Text style={[styles.premiumCta, { color: c.onAmber }]}>{t('homePremiumCta', lang)}</Text>
      <Ionicons name="arrow-forward" size={16} color={c.onAmber} />
    </TouchableOpacity>
  );
};

const PAIR_GAP = 12;
const HIT_SLOP = { top: 12, bottom: 12, left: 8, right: 8 };

const styles = StyleSheet.create({
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 20, marginBottom: 9 },
  sectionTitle: { flexShrink: 1, fontFamily: 'Inter_600SemiBold', fontSize: 15, lineHeight: 20 },
  sectionLink: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sectionActionText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  chipsSection: { marginTop: 18 },
  chipsLabel: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 1, marginBottom: 8 },
  chip: { height: 36, borderRadius: 18, borderWidth: 1, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 7 },
  chipText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  chipDot: { width: 6, height: 6, borderRadius: 3 },
  pair: { flexDirection: 'row', gap: PAIR_GAP },
  pairCard: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  pairCopy: { paddingHorizontal: 11, paddingTop: 8, paddingBottom: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { flexShrink: 1, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 15 },
  cardTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 17, marginVertical: 1 },
  note: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 15 },
  ranked: { borderWidth: 1, borderRadius: 16, paddingLeft: 12 },
  rankedRow: { flexDirection: 'row', alignItems: 'center' },
  rankedMain: { flex: 1, minWidth: 0, minHeight: 66, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rankNumber: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rankNumberText: { fontFamily: 'Inter_700Bold', fontSize: 11 },
  rankedCopy: { flex: 1, minWidth: 0 },
  bookmark: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  shelfCard: { borderWidth: 1, borderRadius: 16, padding: 10, flexDirection: 'row', gap: 11 },
  shelfCopy: { flex: 1, minWidth: 0 },
  premium: {
    position: 'absolute', bottom: 10, minHeight: 60, borderRadius: 16, paddingLeft: 15, paddingRight: 14, paddingVertical: 10,
    flexDirection: 'row', alignItems: 'center', gap: 7,
    shadowColor: '#000000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.16, shadowRadius: 10, elevation: 5,
  },
  premiumCopy: { flex: 1, minWidth: 0 },
  premiumTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  premiumTitle: { flexShrink: 1, fontFamily: 'Inter_700Bold', fontSize: 14 },
  premiumBody: { fontFamily: 'Inter_500Medium', fontSize: 11, lineHeight: 15, marginTop: 2 },
  premiumDivider: { width: 1, height: 28, marginHorizontal: 5, backgroundColor: 'rgba(255,255,255,0.4)' },
  premiumCta: { fontFamily: 'Inter_700Bold', fontSize: 14 },
});
