// CardReader — P1 stories as one focused card at a time.
// Splitting and snap maths live in utils/storyCards.js; completion, narration,
// sharing and the summary stay in StoryDetailScreen and arrive as props.
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import { DAILY_PALETTE } from '../../theme/theme';
import { toUpperFor } from '../../utils/locale';
import { buildStoryCards, CARD_GAP, getActiveCard, getSnapOffsets } from '../../utils/storyCards';
import StoryCover from '../home/StoryCover';
import StoryBody from './StoryBody';
import StoryEnding, { getStoryEnding } from './StoryEnding';

const CARD_NAME_KEYS = { lesson: 'storySectionLessons', questions: 'readerQuestionsCard', apply: 'readerApplyCard' };
const COVER_HEIGHT = 150;
const GUTTER = 22;

// The title shares its row with three buttons, so longer ones step down in size.
const titleSize = ({ length }) => {
  if (length <= 26) return { fontSize: 20, lineHeight: 25 };
  if (length <= 45) return { fontSize: 18, lineHeight: 23 };
  return { fontSize: 16, lineHeight: 21 };
};

const CardReader = ({
  story, title, segments, meta, collection, lang, fontSize, lineSpacing, categoryTheme,
  listen, menuActive, onOpenMenu, onClose,
  summaryAction, sources, renderLessonFooter, onConversation, onFinish, finished = false,
  onScroll, onViewportLayout, onContentSizeChange,
  initialCard = null, onCardChange,
}) => {
  const { isDark } = useTheme();
  const c = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  const styles = makeStyles(c);
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const scrollRef = React.useRef(null);
  const [viewport, setViewport] = React.useState(0);
  const [layouts, setLayouts] = React.useState({});
  const [active, setActive] = React.useState(0);
  // Card to return to after the text size changes, or the saved chapter of a
  // half-read story on open; dropped once the reader moves.
  const restoreCard = React.useRef(Number(initialCard) > 0 ? Number(initialCard) : null);

  const cards = React.useMemo(() => buildStoryCards(segments), [segments]);
  const total = cards.length;
  const current = Math.min(active, total - 1);
  const isLast = current === total - 1;
  React.useEffect(() => { onCardChange?.(current, total); }, [current, total, onCardChange]);
  const applyIndex = cards.findIndex((card) => card.kind === 'questions' || card.kind === 'apply');
  // The closing card: the story's question and first step, when it has them.
  const lastCard = cards[total - 1];
  const ending = React.useMemo(
    () => (lastCard?.kind === 'apply' ? getStoryEnding(lastCard.segments) : null),
    [lastCard],
  );
  const { starts, stops } = React.useMemo(() => {
    const measured = cards.map((_, i) => layouts[i]);
    return viewport > 0 && measured.every(Boolean)
      ? getSnapOffsets(measured, viewport)
      : { starts: [], stops: [] };
  }, [cards, layouts, viewport]);

  const textSize = `${fontSize}:${lineSpacing}`;
  const lastTextSize = React.useRef(textSize);
  if (lastTextSize.current !== textSize) {
    lastTextSize.current = textSize;
    restoreCard.current = current;
  }
  React.useEffect(() => {
    if (restoreCard.current === null || starts[restoreCard.current] === undefined) return;
    scrollRef.current?.scrollTo({ y: starts[restoreCard.current], animated: false });
  }, [starts]);

  const measureCard = (index, { y, height }) => setLayouts((prev) => (
    prev[index]?.y === y && prev[index]?.height === height ? prev : { ...prev, [index]: { y, height } }
  ));

  const goTo = (index) => {
    if (starts[index] === undefined) return;
    restoreCard.current = null;
    scrollRef.current?.scrollTo({ y: starts[index], animated: !reduceMotion });
  };

  const chapter = t('readerChapter', lang);
  const cardName = (card) => (CARD_NAME_KEYS[card.kind] ? t(CARD_NAME_KEYS[card.kind], lang) : '');

  const roundButton = (icon, label, onPress, props = {}) => (
    <TouchableOpacity
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(props.disabled) }}
      {...props}
      style={styles.round}
    >
      {icon}
    </TouchableOpacity>
  );

  const currentName = cards[current] ? cardName(cards[current]) : '';

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text
          style={[styles.title, titleSize(title)]}
          numberOfLines={3}
          maxFontSizeMultiplier={1.2}
          accessibilityRole="header"
        >
          {title}
        </Text>
        <View style={styles.tools}>
          {roundButton(listen.disabled
            ? <MaterialCommunityIcons name="headphones-off" size={24} color={c.muted} />
            : <Ionicons name={listen.playing ? 'pause' : 'headset-outline'} size={24} color={c.title} />, listen.label, listen.onPress, { disabled: listen.disabled })}
          {roundButton(<Ionicons name="menu" size={26} color={menuActive ? c.accent : c.title} />, t('readerMore', lang), onOpenMenu)}
          {roundButton(<Ionicons name="close" size={26} color={c.title} />, t('career.close', lang), onClose)}
        </View>
      </View>

      <View style={styles.progress}>
        <View style={styles.progressRow} accessible accessibilityLiveRegion="polite">
          <Text style={styles.progressCount}>{`${chapter} ${current + 1} / ${total}`}</Text>
          {currentName ? <Text style={styles.progressName} numberOfLines={1}>{currentName}</Text> : null}
        </View>
        <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.fill, { width: `${((current + 1) / total) * 100}%` }]} />
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        snapToOffsets={stops.length ? stops : undefined}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onLayout={(event) => {
          setViewport(event.nativeEvent.layout.height);
          onViewportLayout(event);
        }}
        onContentSizeChange={onContentSizeChange}
        onScrollBeginDrag={() => { restoreCard.current = null; }}
        onScroll={(event) => {
          setActive(getActiveCard(starts, event.nativeEvent.contentOffset.y, viewport));
          onScroll(event);
        }}
      >
        {cards.map((card, index) => {
          const name = cardName(card);
          // The card label already names these, so their own heading would repeat it.
          const body = card.kind === 'apply' ? card.segments : card.segments.filter((s) => s.type !== 'section');
          const isEnding = Boolean(ending) && index === total - 1;
          return (
            <View
              key={index}
              onLayout={(event) => measureCard(index, event.nativeEvent.layout)}
              style={[styles.card, isEnding && styles.endingCard, viewport > 0 && { minHeight: viewport - CARD_GAP * 2 }]}
            >
              {isEnding ? null : name ? (
                <View style={styles.sectionHead}>
                  <View style={styles.sectionBar} />
                  <View style={styles.sectionText}>
                    <Text style={styles.sectionTitle} accessibilityRole="header">{name}</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.kickerRow}>
                  <View style={styles.dot} />
                  <Text style={styles.kicker}>{toUpperFor(`${chapter} ${index + 1}`, lang)}</Text>
                  {index === 0 && collection ? (
                    <Ionicons name={collection.icon} size={15} color={c.accent} accessibilityLabel={t(collection.label, lang)} />
                  ) : null}
                </View>
              )}

              {isEnding ? <StoryEnding ending={ending} lang={lang} onConversation={onConversation} /> : <StoryBody
                segments={body}
                fontSize={fontSize}
                lineSpacing={lineSpacing}
                categoryTheme={categoryTheme}
                lang={lang}
                renderLessonFooter={renderLessonFooter}
                carded
              />}

              {index === 0 ? (
                <View style={styles.intro}>
                  <StoryCover story={story} height={COVER_HEIGHT} radius={12} />
                  <Text style={styles.meta}>{meta}</Text>
                  {summaryAction}
                </View>
              ) : null}

              {index === total - 1 ? (
                isEnding ? <View style={styles.endingPad}>{sources}</View> : sources
              ) : (
                <Text style={styles.hint}>{t('readerSwipeHint', lang)}</Text>
              )}
            </View>
          );
        })}
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {isLast || applyIndex < 0 ? (
          <>
            {/* The closing card carries its own conversation link. */}
            {ending ? null : (
              <TouchableOpacity onPress={onConversation} accessibilityRole="button" accessibilityLabel={t('story_detail_use_cta', lang)} style={styles.chat}>
                <Ionicons name="chatbubbles-outline" size={20} color={c.accent} />
                <Text style={styles.chatText}>{t('story_detail_use_cta', lang)}</Text>
                <Ionicons name="arrow-forward" size={18} color={c.accent} />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onFinish} accessibilityRole="button" style={styles.main}>
              <Text style={styles.mainText}>{t(finished ? 'readerBackHome' : 'readerFinish', lang)}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity onPress={() => goTo(current >= applyIndex ? current + 1 : applyIndex)} accessibilityRole="button" accessibilityLabel={t('readerForYou', lang)} style={styles.pill}>
            <Text style={styles.pillText}>{t('readerForYou', lang)}</Text>
            <Ionicons name="sparkles" size={16} color={c.onPrimary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const makeStyles = (c) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.page },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: GUTTER, paddingRight: 10, paddingTop: 8, paddingBottom: 10 },
  title: { flex: 1, fontFamily: 'Lora_700Bold', color: c.title },
  tools: { flexDirection: 'row', marginLeft: 'auto' },
  round: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  progress: { paddingHorizontal: GUTTER, paddingBottom: 8, gap: 10 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  progressCount: { fontFamily: 'Inter_700Bold', fontSize: 13, lineHeight: 18, color: c.muted },
  progressName: { flexShrink: 1, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, color: c.muted },
  track: { height: 3, borderRadius: 2, overflow: 'hidden', backgroundColor: c.divider },
  fill: { height: '100%', borderRadius: 2, backgroundColor: c.accent },
  scroll: { flex: 1 },
  content: { paddingHorizontal: GUTTER, paddingVertical: CARD_GAP, gap: CARD_GAP },
  card: {},
  // The closing card draws its hero edge to edge and pads its own text.
  endingCard: { marginHorizontal: -GUTTER },
  endingPad: { paddingHorizontal: GUTTER },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.accent },
  kicker: { flexShrink: 1, fontFamily: 'Inter_600SemiBold', fontSize: 12, letterSpacing: 1, color: c.accent },
  intro: { gap: 12, marginTop: 16, marginBottom: 16 },
  sectionHead: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  sectionBar: { width: 3.5, borderRadius: 2, backgroundColor: c.accent },
  sectionText: { flex: 1, gap: 4 },
  sectionTitle: { fontFamily: 'Lora_700Bold', fontSize: 18, lineHeight: 24, color: c.accent },
  meta: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, color: c.muted },
  hint: { marginTop: 'auto', paddingTop: 8, fontFamily: 'Inter_400Regular', fontSize: 12, color: c.muted },
  bar: { alignItems: 'flex-end', gap: 10, paddingHorizontal: GUTTER, paddingTop: 8 },
  chat: {
    alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    minHeight: 48,
  },
  chatText: { fontFamily: 'Inter_700Bold', fontSize: 16, color: c.accent },
  main: {
    alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', minHeight: 54,
    paddingVertical: 12, paddingHorizontal: 16, borderRadius: 15, backgroundColor: c.primary,
  },
  mainText: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22, color: c.onPrimary, textAlign: 'center' },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 22,
    borderRadius: 24, backgroundColor: c.primary,
  },
  pillText: { fontFamily: 'Inter_700Bold', fontSize: 16, color: c.onPrimary, textAlign: 'center' },
});

export default CardReader;
