import React, { forwardRef, useState } from 'react';
import {
  FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { DAILY_PALETTE, SCRIM, SHEET_RADIUS } from '../../theme/theme';
import { t } from '../../locales/i18n';
import LucideIcon from '../icons/LucideIcon';
import StoryCover from '../home/StoryCover';
import { getDailyArt } from '../home/HomeDaily';
import { getBookCoverUri } from '../../utils/storyImages';
import useReducedMotion from '../../hooks/useReducedMotion';

export const GUTTER = 22;
export const COMPACT_GUTTER = 16;
export const STORY_GAP = 16;
export const COVER_RATIO = 1.25;
const BOOK_COVER_RATIO = 1.4;
// Cloth colours for books without a picture; the same in both themes, all dark enough for cream text.
const BOOK_CLOTHS = ['#2C4A6E', '#7A3B22', '#35523F', '#5A3A4E', '#6B4E1F'];
const BOOK_CLOTH_TEXT = '#FFF9EF';

export const useLibraryTheme = () => {
  const { isDark, lang } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const gutter = width < 360 ? COMPACT_GUTTER : GUTTER;
  // Two columns unless the screen or the text size leaves them too narrow.
  const columns = (width - gutter * 2 - STORY_GAP) / 2 < 140 || (fontScale || 1) >= 1.6 ? 1 : 2;
  return { c: DAILY_PALETTE[isDark ? 'dark' : 'light'], isDark, lang, width, gutter, columns };
};

const pressed = ({ pressed: isPressed }) => (isPressed ? { opacity: 0.7 } : null);
const hidden = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };

/** Story artwork: bundled design-kit art, the remote story image, or the category scene. */
export const StoryArt = ({ story, width, height, radius }) => {
  const { isDark } = useTheme();
  const source = getDailyArt(story?.story_id, width / height, isDark);
  if (!source) return <StoryCover story={story} width={width} height={height} radius={radius} />;
  // The category scene stays underneath while a remote image loads or if it fails.
  return (
    <View {...hidden} style={{ width, height, borderRadius: radius, overflow: 'hidden' }}>
      {typeof source === 'number' ? null : <StoryCover story={story} width={width} height={height} radius={radius} />}
      <Image source={source} resizeMode="cover" style={[StyleSheet.absoluteFill, { borderRadius: radius }]} />
    </View>
  );
};

export const BookmarkButton = ({ story, saved, onToggle, size = 18 }) => {
  const { c, lang } = useLibraryTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t(saved ? 'libUnsave' : 'libSave', lang)}: ${story.title}`}
      accessibilityState={{ selected: saved }}
      onPress={() => onToggle?.(story)}
      hitSlop={14}
      style={(state) => [styles.bookmark, pressed(state)]}
    >
      <LucideIcon name={saved ? 'BookmarkCheck' : 'Bookmark'} size={size} color={saved ? c.accent : c.muted} strokeWidth={saved ? 2.1 : 1.75} />
    </Pressable>
  );
};

/** Grid card: cover, topic, bookmark and title. The bookmark is its own button. */
export const StoryGridCard = ({ story, width, topic, saved, onPress, onToggleSave }) => {
  const { c } = useLibraryTheme();
  const coverHeight = Math.round(width / COVER_RATIO);
  return (
    <View style={{ width }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[topic, story.title].filter(Boolean).join(', ')}
        onPress={() => onPress?.(story)}
        style={pressed}
      >
        <StoryArt story={story} width={width} height={coverHeight} radius={13} />
        <Text style={[styles.cardTopic, { color: c.accent }]}>{topic}</Text>
        <Text style={[styles.cardTitle, { color: c.title }]}>{story.title}</Text>
      </Pressable>
      <View style={[styles.cardBookmark, { top: coverHeight + 2 }]}>
        <BookmarkButton story={story} saved={saved} onToggle={onToggleSave} />
      </View>
    </View>
  );
};

/** Row used by search results and the saved list. */
export const StoryListRow = ({ story, topic, saved, onPress, onToggleSave }) => {
  const { c } = useLibraryTheme();
  return (
    <View style={styles.listRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[topic, story.title].filter(Boolean).join(', ')}
        onPress={() => onPress?.(story)}
        style={(state) => [styles.listRowMain, pressed(state)]}
      >
        <StoryArt story={story} width={72} height={72} radius={13} />
        <View style={styles.flex}>
          {topic ? <Text style={[styles.meta, { color: c.accent }]}>{topic}</Text> : null}
          <Text style={[styles.rowTitle, { color: c.title }]}>{story.title}</Text>
        </View>
      </Pressable>
      <BookmarkButton story={story} saved={saved} onToggle={onToggleSave} size={22} />
    </View>
  );
};

/** Square book picture; the book icon shows when there is none or it fails to load. */
export const BookCover = ({ bookNo }) => {
  const { c } = useLibraryTheme();
  const uri = getBookCoverUri(bookNo, 1);
  const [failedUri, setFailedUri] = useState(null);
  return (
    <View {...hidden} style={[styles.bookCover, { backgroundColor: c.surface }]}>
      <LucideIcon name="BookOpen" size={28} color={c.accent} />
      {uri && uri !== failedUri ? (
        <Image source={{ uri }} resizeMode="cover" onError={() => setFailedUri(uri)} style={StyleSheet.absoluteFill} />
      ) : null}
    </View>
  );
};

export const BookRow = ({ book, onPress }) => {
  const { c, lang } = useLibraryTheme();
  const count = t(book.storyCount === 1 ? 'libStoryCountOne' : 'libStoryCount', lang, { count: book.storyCount });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[book.title, book.author, count].filter(Boolean).join(', ')}
      onPress={() => onPress?.(book)}
      style={(state) => [styles.bookRow, pressed(state)]}
    >
      <BookCover bookNo={book.bookNo} />
      <View style={styles.flex}>
        <Text style={[styles.bookTitle, { color: c.title }]}>{book.title}</Text>
        {book.author ? <Text style={[styles.author, { color: c.muted }]}>{book.author}</Text> : null}
        <Text style={[styles.count, { color: c.accent }]}>{count}</Text>
      </View>
      <LucideIcon name="ChevronRight" size={20} color={c.muted} />
    </Pressable>
  );
};

/**
 * Portrait book cover for the Books tab: the book's picture, or its title on a
 * plain cloth colour. The title stays underneath while the picture loads or if it fails.
 */
const PortraitBookCover = ({ book, width, height }) => {
  const uri = getBookCoverUri(book.bookNo, width / height);
  const [failedUri, setFailedUri] = useState(null);
  const color = BOOK_CLOTHS[(Number(book.bookNo ?? book.id) || 0) % BOOK_CLOTHS.length];
  return (
    <View {...hidden} style={[styles.portraitCover, { width, height, backgroundColor: color }]}>
      <Text maxFontSizeMultiplier={1.2} numberOfLines={6} style={styles.portraitTitle}>{book.title}</Text>
      {uri && uri !== failedUri ? (
        <Image source={{ uri }} resizeMode="cover" onError={() => setFailedUri(uri)} style={StyleSheet.absoluteFill} />
      ) : null}
      <View style={styles.portraitSpine} />
    </View>
  );
};

/** Books tab card: portrait cover with the title, author and story count below. */
export const BookGridCard = ({ book, width, onPress }) => {
  const { c, lang } = useLibraryTheme();
  const count = t(book.storyCount === 1 ? 'libStoryCountOne' : 'libStoryCount', lang, { count: book.storyCount });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[book.title, book.author, count].filter(Boolean).join(', ')}
      onPress={() => onPress?.(book)}
      style={(state) => [{ width }, pressed(state)]}
    >
      <PortraitBookCover book={book} width={width} height={Math.round(width * BOOK_COVER_RATIO)} />
      <Text numberOfLines={2} style={[styles.gridBookTitle, { color: c.title }]}>{book.title}</Text>
      {book.author ? <Text numberOfLines={1} style={[styles.author, { color: c.muted }]}>{book.author}</Text> : null}
      <Text style={[styles.count, { color: c.accent }]}>{count}</Text>
    </Pressable>
  );
};

export const TopicTile = ({ topic, width, onPress }) => {
  const { c } = useLibraryTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={topic.name}
      onPress={() => onPress?.(topic)}
      style={(state) => [styles.topic, { width, backgroundColor: c.surface }, pressed(state)]}
    >
      <LucideIcon name={topic.icon} size={22} color={c.accent} />
      <Text style={[styles.topicName, { color: c.title }]}>{topic.name}</Text>
    </Pressable>
  );
};

export const Divider = ({ style }) => {
  const { c } = useLibraryTheme();
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: c.divider }, style]} />;
};

export const SectionHeader = ({ title, actionLabel, actionIcon, onAction, actionA11y }) => {
  const { c } = useLibraryTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: c.title }]}>{title}</Text>
      {onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionA11y || actionLabel}
          onPress={onAction}
          hitSlop={8}
          style={(state) => [styles.sectionAction, pressed(state)]}
        >
          {actionIcon ? <LucideIcon name={actionIcon} size={20} color={c.accent} /> : null}
          <Text style={[styles.actionText, { color: c.accent }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

export const LinkButton = ({ label, onPress, icon, center }) => {
  const { c } = useLibraryTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={(state) => [styles.link, center && styles.linkCenter, pressed(state)]}
    >
      <Text style={[styles.linkText, { color: c.accent }]}>{label}</Text>
      {icon ? <LucideIcon name={icon} size={18} color={c.accent} /> : null}
    </Pressable>
  );
};

export const PrimaryButton = ({ label, onPress, style }) => {
  const { c } = useLibraryTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={(state) => [styles.primary, { backgroundColor: c.primary }, style, pressed(state)]}
    >
      <Text style={[styles.primaryText, { color: c.onPrimary }]}>{label}</Text>
    </Pressable>
  );
};

/** Back arrow and centred title for the Library's inner pages. */
export const BackHeader = ({ title, onBack, icon }) => {
  const { c, lang, gutter } = useLibraryTheme();
  return (
    <View style={{ paddingHorizontal: gutter }}>
      <View style={styles.backHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('libBack', lang)}
          onPress={onBack}
          style={(state) => [styles.backButton, pressed(state)]}
        >
          <LucideIcon name="ArrowLeft" size={24} color={c.title} />
        </Pressable>
        <View style={styles.backTitleWrap}>
          {icon ? <LucideIcon name={icon} size={22} color={c.accent} /> : null}
          <Text accessibilityRole="header" style={[styles.backTitle, { color: c.title }]}>{title}</Text>
        </View>
        <View style={styles.backButton} />
      </View>
      <Divider />
    </View>
  );
};

/** Message with an optional single main action; used for loading errors and empty results. */
export const StatusMessage = ({ title, body, actionLabel, onAction, linkLabel, onLink }) => {
  const { c } = useLibraryTheme();
  return (
    <View style={styles.status} accessibilityLiveRegion="polite">
      {title ? <Text style={[styles.statusTitle, { color: c.title }]}>{title}</Text> : null}
      {body ? <Text style={[styles.statusBody, { color: c.body }]}>{body}</Text> : null}
      {onAction ? <PrimaryButton label={actionLabel} onPress={onAction} style={styles.stretch} /> : null}
      {onLink ? <LinkButton label={linkLabel} onPress={onLink} center /> : null}
    </View>
  );
};

/** Bottom sheet over a dimmed page; the tab bar underneath cannot be touched. */
export const BottomSheet = ({ visible, title, onClose, children, footer }) => {
  const { c, lang, gutter } = useLibraryTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.sheetRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('libClose', lang)}
          onPress={onClose}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
        />
        <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: c.page, paddingBottom: insets.bottom + 16 }]}>
          <View style={[styles.handle, { backgroundColor: c.divider }]} />
          <View style={{ paddingHorizontal: gutter }}>
            <View style={styles.sheetHeader}>
              <Text accessibilityRole="header" style={[styles.sheetTitle, { color: c.title }]}>{title}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('libClose', lang)}
                onPress={onClose}
                style={(state) => [styles.backButton, pressed(state)]}
              >
                <LucideIcon name="X" size={24} color={c.title} />
              </Pressable>
            </View>
            <Divider />
          </View>
          <ScrollView style={styles.sheetScroll} contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 8 }}>
            {children}
          </ScrollView>
          {footer ? <View style={{ paddingHorizontal: gutter }}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
};

/** Pill used by the filter and sort sheets; `role` is radio or checkbox. */
export const Chip = ({ label, selected, onPress, role = 'radio' }) => {
  const { c } = useLibraryTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={(state) => [styles.chip, { backgroundColor: selected ? c.primary : c.surface }, pressed(state)]}
    >
      <Text style={[styles.chipText, { color: selected ? c.onPrimary : c.title }]}>{label}</Text>
    </Pressable>
  );
};

/** Story label for cards: the translated topic name. */
export const topicLabelOf = (story, lang) => {
  const raw = story?.parent_cat || story?.cat || '';
  return raw ? t(raw, lang) || raw : '';
};

/** Two-column story grid (one column on narrow screens or very large text). */
export const StoryGridList = forwardRef(({ stories, header, empty, footer, isSaved, onOpen, onToggleSave, contentStyle }, ref) => {
  const { lang, gutter, columns, width } = useLibraryTheme();
  const cardWidth = Math.floor((width - gutter * 2 - STORY_GAP * (columns - 1)) / columns);
  return (
    <FlatList
      ref={ref}
      key={`grid-${columns}`}
      data={stories}
      numColumns={columns}
      keyExtractor={(story) => String(story.story_id)}
      columnWrapperStyle={columns > 1 ? { gap: STORY_GAP, paddingHorizontal: gutter } : undefined}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={footer}
      contentContainerStyle={contentStyle}
      ItemSeparatorComponent={GridGap}
      renderItem={({ item }) => (
        <View style={columns > 1 ? null : { paddingHorizontal: gutter }}>
          <StoryGridCard
            story={item}
            width={cardWidth}
            topic={topicLabelOf(item, lang)}
            saved={isSaved(item.story_id)}
            onPress={onOpen}
            onToggleSave={onToggleSave}
          />
        </View>
      )}
    />
  );
});

const GridGap = () => <View style={{ height: 24 }} />;

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 4 },
  stretch: { alignSelf: 'stretch' },
  bookmark: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  cardBookmark: { position: 'absolute', right: -6 },
  cardTopic: { fontFamily: 'Inter_700Bold', fontSize: 12, lineHeight: 16, marginTop: 12, paddingRight: 32 },
  cardTitle: { fontFamily: 'Lora_700Bold', fontSize: 17, lineHeight: 22, marginTop: 4 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  listRowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16 },
  meta: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
  rowTitle: { fontFamily: 'Lora_700Bold', fontSize: 17, lineHeight: 22 },
  bookCover: { width: 72, height: 72, borderRadius: 13, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  bookRow: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16 },
  bookTitle: { fontFamily: 'Lora_700Bold', fontSize: 17.5, lineHeight: 23 },
  author: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 19 },
  count: { fontFamily: 'Inter_700Bold', fontSize: 12.5, lineHeight: 17, marginTop: 4 },
  portraitCover: { borderTopLeftRadius: 4, borderBottomLeftRadius: 4, borderTopRightRadius: 12, borderBottomRightRadius: 12, overflow: 'hidden' },
  portraitTitle: { fontFamily: 'Lora_700Bold', fontSize: 18, lineHeight: 24, color: BOOK_CLOTH_TEXT, paddingTop: 20, paddingLeft: 24, paddingRight: 12 },
  portraitSpine: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 10, backgroundColor: 'rgba(0,0,0,0.22)' },
  gridBookTitle: { fontFamily: 'Lora_700Bold', fontSize: 16, lineHeight: 21, marginTop: 12, marginBottom: 2 },
  topic: { minHeight: 79, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 12, justifyContent: 'space-between', gap: 10 },
  topicName: { fontFamily: 'Lora_700Bold', fontSize: 16, lineHeight: 21 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 24, marginBottom: 16 },
  sectionTitle: { fontFamily: 'Lora_700Bold', fontSize: 21, lineHeight: 27, flexShrink: 1 },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  actionText: { fontFamily: 'Inter_700Bold', fontSize: 13, lineHeight: 18 },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start' },
  linkCenter: { alignSelf: 'center' },
  linkText: { fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 21 },
  primary: { minHeight: 54, borderRadius: 15, paddingHorizontal: 20, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22, textAlign: 'center' },
  backHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 8 },
  backButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  backTitleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  backTitle: { fontFamily: 'Lora_700Bold', fontSize: 21, lineHeight: 27, textAlign: 'center', flexShrink: 1 },
  status: { paddingVertical: 32, gap: 16, alignItems: 'center' },
  statusTitle: { fontFamily: 'Lora_700Bold', fontSize: 23, lineHeight: 29, textAlign: 'center' },
  statusBody: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, textAlign: 'center' },
  sheetRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: SCRIM },
  sheet: { borderTopLeftRadius: SHEET_RADIUS, borderTopRightRadius: SHEET_RADIUS, maxHeight: '88%' },
  handle: { alignSelf: 'center', width: 46, height: 4, borderRadius: 2, marginTop: 12 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 64 },
  sheetTitle: { fontFamily: 'Lora_700Bold', fontSize: 23, lineHeight: 29, flexShrink: 1 },
  sheetScroll: { flexGrow: 0 },
  chip: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'center' },
  chipText: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 20 },
});
