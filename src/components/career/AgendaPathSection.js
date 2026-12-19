import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import { toUpperFor } from '../../utils/locale';
import CareerSectionHeading from './CareerSectionHeading';

const storyIdOf = (story) => String(story?.story_id ?? story?.id ?? '');

/**
 * "Gündem Yolu" on the path tab: this month's path, the earned notebook pages
 * and the earlier paths. Presentational: data and callbacks come from props.
 * `title` and `idea` are already localized data, so they never go through t().
 */
const AgendaPathSection = ({ agenda, onOpenStory, onSharePage, p }) => {
  const { lang } = useTheme();
  const [openPathId, setOpenPathId] = useState(null);
  const current = agenda?.current || null;
  const archive = agenda?.archive || [];
  const pages = agenda?.pages || [];
  if (!current && !archive.length && !pages.length) return null;

  const eyebrow = (key) => <Text style={[styles.eyebrow, { color: p.textSecondary }]}>{toUpperFor(t(key, lang), lang)}</Text>;

  const storyRows = (path) => path.stories.map(({ story, read }) => {
    const id = storyIdOf(story);
    return (
      <TouchableOpacity
        key={id}
        accessibilityRole="button"
        accessibilityLabel={story?.title}
        accessibilityState={{ checked: read }}
        activeOpacity={0.75}
        disabled={!onOpenStory}
        onPress={() => onOpenStory?.(id)}
        style={[styles.storyRow, { borderColor: p.hairline }]}
      >
        <Ionicons name={read ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={read ? p.petrol : p.textSecondary} />
        <Text style={[styles.storyTitle, { color: read ? p.textSecondary : p.text }]}>{story?.title}</Text>
        {onOpenStory ? <Ionicons name="chevron-forward" size={16} color={p.textSecondary} /> : null}
      </TouchableOpacity>
    );
  });

  const progress = (path) => t('agenda.progress', lang, { read: path.readCount, total: path.total });

  return (
    <View style={styles.section}>
      <CareerSectionHeading p={p}>{t('agenda.title', lang)}</CareerSectionHeading>

      {current ? (
        <View style={styles.block}>
          {eyebrow('agenda.thisMonth')}
          <View style={[styles.card, { borderColor: p.hairline, backgroundColor: p.surfaceSoft }]}>
            <View pointerEvents="none" style={[styles.strip, { backgroundColor: p.amber }]} />
            <Text style={[styles.pathTitle, { color: p.petrol }]}>{current.title}</Text>
            {current.idea ? <Text style={[styles.body, { color: p.text }]}>{current.idea}</Text> : null}
            <View style={styles.progressRow}>
              <View style={[styles.track, { backgroundColor: p.amberTrack }]}>
                <View style={[styles.fill, { backgroundColor: p.petrol, width: `${current.total > 0 ? Math.round((current.readCount / current.total) * 100) : 0}%` }]} />
              </View>
              <Text style={[styles.caption, { color: p.textSecondary }]}>{progress(current)}</Text>
            </View>
            {current.completed ? (
              <View style={styles.markRow}>
                <Ionicons name="bookmark" size={16} color={p.amberText} />
                <Text style={[styles.mark, { color: p.amberText }]}>{t('agenda.completed', lang)}</Text>
              </View>
            ) : null}
            {current.inWindow ? <Text style={[styles.caption, { color: p.textSecondary }]}>{t('agenda.inWindow', lang)}</Text> : null}
            {!current.completed && current.readCount === current.total && !current.hasDeep
              ? <Text style={[styles.body, { color: p.textSecondary }]}>{t('agenda.needsDeep', lang)}</Text>
              : null}
            <View>{storyRows(current)}</View>
            {current.nextStory ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t('agenda.continue', lang)}
                activeOpacity={0.8}
                disabled={!onOpenStory}
                onPress={() => onOpenStory?.(storyIdOf(current.nextStory))}
                style={[styles.cta, { backgroundColor: p.petrol }]}
              >
                <Text style={[styles.ctaText, { color: p.onPetrol }]}>{t('agenda.continue', lang)}</Text>
                <Ionicons name="arrow-forward" size={16} color={p.onPetrol} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : null}

      {pages.length ? (
        <View testID="agenda-notebook" style={styles.block}>
          {eyebrow('agenda.notebook')}
          {pages.map((page) => {
            const content = (
              <>
                <Ionicons name="bookmark" size={18} color={p.amberText} />
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { color: p.text }]}>{page.title}</Text>
                  {page.inWindow ? <Text style={[styles.caption, { color: p.textSecondary }]}>{t('agenda.inWindow', lang)}</Text> : null}
                </View>
                {onSharePage ? <Ionicons name="share-outline" size={16} color={p.textSecondary} /> : null}
              </>
            );
            return onSharePage ? (
              <TouchableOpacity key={page.id} accessibilityRole="button" accessibilityLabel={page.title} activeOpacity={0.75} onPress={() => onSharePage(page)} style={[styles.row, { borderColor: p.hairline }]}>
                {content}
              </TouchableOpacity>
            ) : (
              <View key={page.id} style={[styles.row, { borderColor: p.hairline }]}>{content}</View>
            );
          })}
        </View>
      ) : null}

      {archive.length ? (
        <View style={styles.block}>
          {eyebrow('agenda.archive')}
          {archive.map((path) => {
            const expanded = openPathId === path.id;
            return (
              <View key={path.id}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={path.title}
                  accessibilityState={{ expanded }}
                  activeOpacity={0.75}
                  onPress={() => setOpenPathId(expanded ? null : path.id)}
                  style={[styles.row, { borderColor: p.hairline }]}
                >
                  <View style={styles.rowText}>
                    <Text style={[styles.rowTitle, { color: p.text }]}>{path.title}</Text>
                    <Text style={[styles.caption, { color: p.textSecondary }]}>{path.completed ? t('agenda.completed', lang) : progress(path)}</Text>
                  </View>
                  <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={p.textSecondary} />
                </TouchableOpacity>
                {expanded ? <View style={styles.nested}>{storyRows(path)}</View> : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: 16, marginTop: 24 },
  block: { gap: 8 },
  eyebrow: { fontFamily: 'Inter_500Medium', fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' },
  card: { borderWidth: 1, borderLeftWidth: 0, borderRadius: 16, paddingVertical: 14, paddingLeft: 20, paddingRight: 16, gap: 10, overflow: 'hidden' },
  strip: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  pathTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 19, lineHeight: 25 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { flex: 1, height: 6, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  caption: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 16 },
  markRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mark: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  storyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 8, borderBottomWidth: 1 },
  storyTitle: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 14, lineHeight: 19 },
  cta: { minHeight: 44, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  ctaText: { flexShrink: 1, fontFamily: 'Inter_600SemiBold', fontSize: 15, textAlign: 'center' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15, lineHeight: 20 },
  nested: { paddingLeft: 12 },
});

export default AgendaPathSection;
