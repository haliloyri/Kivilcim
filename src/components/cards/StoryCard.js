import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import { getCategoryImage, getCategoryTheme } from '../../utils/categoryImages';
import { getStoryImage } from '../../utils/storyImages';
import { intlLocaleFor } from '../../utils/locale';
import { localToday } from '../../utils/localDate';

const { width } = Dimensions.get('window');

export const getCatIcon = (catName) => {
  // Defensive: strip stray leading/trailing emoji/symbols so dirty source
  // data (e.g. "📈 Growth") still matches below instead of falling through
  // to the generic default icon.
  const cleanName = String(catName || '')
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/[^\p{L}\p{N}]+$/u, '')
    .trim();
  if (cleanName === 'Tümü' || cleanName === 'All') return 'grid-outline';
  switch (cleanName) {
    case 'Finans': case 'Finance': return 'wallet-outline';
    case 'Psikoloji': case 'Psychology': return 'heart-outline';
    case 'Tarih': case 'History': return 'hourglass-outline';
    case 'Liderlik': case 'Leadership': return 'flag-outline';
    case 'Sağlık': case 'Health': return 'fitness-outline';
    case 'Bilim': case 'Science': return 'flask-outline';
    case 'Felsefe': case 'Philosophy': return 'leaf-outline';
    case 'Kişisel Gelişim': case 'Personal Growth': return 'trending-up-outline';
    case 'Verimlilik': case 'Productivity': return 'rocket-outline';
    case 'İletişim': case 'Communication': return 'chatbubbles-outline';
    case 'İş & Girişim': case 'Business': return 'briefcase-outline';
    // Parent category raw names (English DB keys) and their localized forms
    case 'Mind & Psychology': case 'Zihin ve Psikoloji': case 'Mente y Psicología': case 'Geist und Psychologie': return 'heart-outline';
    case 'Career & Success': case 'Kariyer ve Başarı': case 'Carrera y Éxito': case 'Karriere und Erfolg': return 'briefcase-outline';
    case 'Science & Future': case 'Bilim ve Gelecek': case 'Ciencia y Futuro': case 'Wissenschaft und Zukunft': return 'flask-outline';
    case 'Society & World': case 'Toplum ve Dünya': case 'Sociedad y Mundo': case 'Gesellschaft und Welt': return 'earth-outline';
    case 'Social Skills': case 'Sosyal Beceriler': case 'Habilidades Sociales': case 'Soziale Fähigkeiten': return 'chatbubbles-outline';
    default: return 'book-outline';
  }
};

const toPascalCase = (value = '') => {
  const normalized = String(value || '').trim();
  if (!normalized) return '';

  return normalized
    .split(/\s+/)
    .map((part) => {
      const lower = part.toLocaleLowerCase('tr-TR');
      return lower.charAt(0).toLocaleUpperCase('tr-TR') + lower.slice(1);
    })
    .join(' ');
};

const StoryCard = ({ story, locked, isRead, onPress, type = 'standard', hideCategory = false, supportText = null, stackIndex = 0, stackTotal = 1, onUseInConversation, usageDate, hasRecording = false, flat = false }) => {
  const { colors, typography, layout, lang, isDark } = useTheme();
  const isHero = type === 'hero';
  const isCompact = type === 'compact';
  const isReady = type === 'ready';
  const isPhone = width < 768;
  const isSmallPhone = width < 390;
  const isVerySmallPhone = width < 360;
  
  const todayStr = localToday();
  const isSaved = Boolean(
    story?.isSaved || story?.saved || story?.savedForLater || story?.isFavorite || story?.favorite || story?.bookmarked || story?.saved_for_later
  );
  const isNew = story.publishDate === todayStr;
  // DB already returns translated content for the active language
  const displayTitle = story.title || '';
  const displaySrc = story.source_book || '';
  const sourceLine = [displaySrc, story.author].filter(Boolean).join(' · ');
  // Teaser: the story's hook, else its description. Caller-supplied supportText wins.
  const teaser = supportText ? '' : String(story.hook || story.description || '').trim();
  // Always use the main category (parent_cat) for display label
  const rawDisplayCat = t(story.parent_cat || story.cat, lang) || '';
  const displayCat = toPascalCase(rawDisplayCat);
  const categoryTheme = getCategoryTheme(story.parent_cat_raw || story.parent_cat || story.cat, isDark);

  const stackRotate = isCompact ? `${Math.max(-6, Math.min(6, (stackIndex - 1) * 1.8))}deg` : '0deg';
  const stackTranslateY = isCompact ? Math.max(0, stackIndex) * 3 : 0;
  const storyImage = getStoryImage(story.story_id, isHero ? 2 : 1, story.parent_cat_raw || story.parent_cat || story.cat, story.book_no);
  const catImg = storyImage
    ? { source: storyImage, rotate: '0deg', flip: false, tint: 'transparent' }
    : getCategoryImage(story.parent_cat_raw || story.parent_cat || story.cat, isDark);
  const readMins = Number(story?.min || story?.possible_read_minutes) || null;

  const styles = StyleSheet.create({
    card: {
      backgroundColor: categoryTheme.backgroundColor,
      borderRadius: layout.radius.card,
      borderWidth: 1.5,
      borderColor: categoryTheme.borderColor,
      overflow: 'hidden',
      padding: isCompact ? 12 : 16,
      marginBottom: isCompact ? 0 : 16,
      width: isCompact ? (width - (layout.padding.horizontal * 2) - 16) / 2 : '100%',
      justifyContent: 'space-between',
      minHeight: isHero ? 200 : isCompact ? 130 : 120,
      shadowColor: colors.border,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
    },
    readyCard: {
      flexDirection: 'row',
      alignItems: 'stretch',
      backgroundColor: isDark ? '#1F1A16' : '#F6EFE4',
      borderRadius: layout.radius.card,
      borderTopWidth: 1,
      borderRightWidth: 1,
      borderBottomWidth: 1,
      borderLeftWidth: 6,
      borderTopColor: isDark ? '#4A3E34' : '#D5C5B0',
      borderRightColor: isDark ? '#4A3E34' : '#D5C5B0',
      borderBottomColor: isDark ? '#4A3E34' : '#D5C5B0',
      borderLeftColor: categoryTheme.borderColor,
      paddingLeft: 0,
      paddingRight: 0,
      paddingVertical: 0,
      marginBottom: 16,
      minHeight: isVerySmallPhone ? 110 : isSmallPhone ? 120 : 130,
      gap: 0,
      maxWidth: '100%',
      overflow: 'hidden',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: isDark ? 0.24 : 0.2,
      shadowRadius: 12,
      elevation: 4,
    },
    readyLeft: {
      width: '28%',
      alignItems: 'stretch',
      justifyContent: 'flex-start',
      flexShrink: 0,
      borderRadius: 0,
      overflow: 'hidden',
      paddingVertical: 0,
      paddingHorizontal: 0,
    },
    readyCategoryLabel: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: isVerySmallPhone ? 10 : 12,
      color: isDark ? 'rgba(246,237,225,0.85)' : 'rgba(62,47,36,0.75)',
      letterSpacing: 0.3,
      textAlign: 'center',
      borderWidth: 0,
      borderColor: 'transparent',
      borderRadius: 0,
      paddingHorizontal: isVerySmallPhone ? 4 : 6,
      paddingVertical: isVerySmallPhone ? 2 : 3,
      maxWidth: '90%',
      backgroundColor: 'transparent',
    },
    readyImageWrapper: {
      flex: 1,
      alignSelf: 'stretch',
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? '#2B231D' : '#E9DDCB',
      padding: 0,
    },
    readyImage: {
      ...StyleSheet.absoluteFillObject,
      width: '100%',
      height: '100%',
      opacity: isDark ? 0.85 : 0.95,
    },
    readyImagePlaceholder: {
      backgroundColor: isDark ? colors.surfaceContainerHigh : colors.surfaceContainerLowest,
    },
    readyBody: {
      flex: 1,
      justifyContent: 'space-between',
      minWidth: 0,
      paddingLeft: 8,
    },
    readyTitle: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: isVerySmallPhone ? 16 : 18,
      lineHeight: isVerySmallPhone ? 22 : 24,
      color: isDark ? '#F6EDE1' : colors.text,
      marginBottom: 6,
    },
    readyMeta: {
      display: 'none',
    },
    readyDivider: {
      width: 1,
      alignSelf: 'stretch',
      opacity: 0.55,
      marginVertical: 0,
      marginRight: isVerySmallPhone ? 6 : 8,
      marginLeft: 0,
    },
    readyRight: {
      display: 'none',
    },
    readyStatusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: isVerySmallPhone ? 6 : 8,
      marginBottom: isVerySmallPhone ? 8 : 12,
    },
    readyActionBtn: {
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(246,237,225,0.56)' : 'rgba(62,47,36,0.28)',
      backgroundColor: isDark ? 'rgba(246,237,225,0.08)' : 'rgba(255,255,255,0.5)',
      maxWidth: '100%',
      marginBottom: 3,
      width: '100%',
    },
    readyActionText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
      color: isDark ? '#F6EDE1' : '#3E2F24',
      textAlign: 'center',
    },
    heroCard: {
      backgroundColor: categoryTheme.strongBackgroundColor,
      borderWidth: 1.5,
    },
    lockedCard: {
      opacity: 1,
    },
    readCard: {
      opacity: 0.5,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    badge: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: isDark ? colors.background : colors.surfaceContainerLowest,
      borderWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      flexShrink: 1,
    },
    badgeText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
      color: categoryTheme.accent,
      letterSpacing: 0.5,
      textTransform: 'none',
      flexShrink: 1,
    },
    cardTitle: {
      fontFamily: 'PlayfairDisplay_600SemiBold',
      fontSize: 20,
      color: colors.text,
      lineHeight: 26,
    },
    cardTitleHero: {
      fontSize: 24,
      lineHeight: 30,
    },
    cardTitleCompact: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: 17,
      lineHeight: 23,
    },
    cardFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 16,
    },
    supportText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 12,
      lineHeight: 18,
      color: locked ? colors.primaryText : colors.textSecondary,
      marginTop: 8,
    },
    sourceLine: {
      fontFamily: 'Inter_500Medium',
      fontSize: 12,
      lineHeight: 17,
      color: colors.textSecondary,
      marginTop: 6,
    },
    cardMeta: {
      fontFamily: 'Inter_400Regular',
      fontSize: 13,
      color: colors.textSecondary,
    },
    cardArrow: {
      fontSize: 18,
      color: colors.primaryText,
    },
    lockIcon: {
      fontSize: 16,
      color: colors.textSecondary,
    },
    readyLockBadge: {
      width: isVerySmallPhone ? 24 : 28,
      height: isVerySmallPhone ? 24 : 28,
      borderRadius: isVerySmallPhone ? 12 : 14,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(246,237,225,0.42)' : 'rgba(62,47,36,0.28)',
      backgroundColor: isDark ? 'rgba(18,17,15,0.45)' : 'rgba(255,255,255,0.62)',
    },
    newBadge: {
      backgroundColor: colors.success,
      borderColor: colors.success,
    },
    newBadgeText: {
      color: colors.onPrimary,
    },
    surfaceOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: isDark ? 'transparent' : colors.overlaySoft,
    },
    readyContentGroup: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'stretch',
      paddingVertical: 12,
      paddingRight: 12,
    },
  });

  if (isReady) {
    // Compact list row: small category icon chip + serif title + meta + action.
    // Matches the home "Today's insights" rows for one consistent system.
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onPress}
        style={[{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          backgroundColor: isDark ? colors.cardBackground : colors.surfaceContainerLowest,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: locked ? colors.border : `${categoryTheme.borderColor}55`,
          padding: 12,
          opacity: isRead ? 0.6 : 1,
        }, flat && { backgroundColor: 'transparent', borderRadius: 0, borderWidth: 0, paddingHorizontal: 0 }]}
      >
        <View style={{ width: 56, height: 56, flexShrink: 0 }}>
          <View style={{
            width: '100%', height: '100%', borderRadius: flat ? layout.radius.thumb : 14, overflow: 'hidden',
            alignItems: 'center', justifyContent: 'center',
            backgroundColor: categoryTheme.backgroundColor,
          }}>
            {catImg.source ? (
              <Image source={catImg.source} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            ) : (
              <Ionicons name={getCatIcon(rawDisplayCat)} size={26} color={categoryTheme.accent} />
            )}
            {locked ? (
              <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,8,6,0.5)', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="lock-closed" size={22} color="#F6EDE1" />
              </View>
            ) : null}
          </View>
          {hasRecording && !locked ? (
            <View style={{
              position: 'absolute', bottom: -3, right: -3,
              width: 22, height: 22, borderRadius: 11,
              backgroundColor: categoryTheme.accent,
              borderWidth: 2, borderColor: flat ? colors.background : isDark ? colors.cardBackground : colors.surfaceContainerLowest,
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Ionicons name="mic" size={11} color="#FFFFFF" />
            </View>
          ) : null}
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={2} style={{
            fontFamily: flat ? 'PlayfairDisplay_600SemiBold' : 'PlayfairDisplay_700Bold',
            fontSize: isVerySmallPhone ? 15 : 16,
            lineHeight: isVerySmallPhone ? 20 : 21,
            color: colors.text,
          }}>
            {displayTitle}
          </Text>
          {usageDate ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
              <Ionicons name="checkmark-done" size={13} color={categoryTheme.accent} />
              <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 11, color: colors.textSecondary }}>
                {t('storyCraftedLabel', lang, { date: new Date(usageDate).toLocaleDateString(intlLocaleFor(lang)) })}
              </Text>
            </View>
          ) : (
            <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: colors.textSecondary, marginTop: 3 }}>
              <Text style={{ color: categoryTheme.textColor, fontFamily: 'Inter_600SemiBold' }}>{displayCat}</Text>
              {readMins ? `  ·  ${readMins} ${t('minLabel', lang)}` : ''}
            </Text>
          )}
          {!usageDate && sourceLine ? (
            <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>{sourceLine}</Text>
          ) : null}
        </View>

        {locked ? (
          <Ionicons name="lock-closed" size={20} color={colors.textSecondary} style={{ marginLeft: 8 }} />
        ) : onUseInConversation ? (
          <TouchableOpacity
            onPress={onUseInConversation}
            activeOpacity={0.85}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t('story_detail_use_cta', lang)}
            style={[{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: `${categoryTheme.accent}1A`, marginLeft: 6, flexShrink: 0 }, flat && { width: 44, height: 44, backgroundColor: 'transparent', marginLeft: 0 }]}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={flat ? colors.textSecondary : categoryTheme.accent} />
          </TouchableOpacity>
        ) : (
          <Ionicons name="arrow-forward" size={20} color={colors.textSecondary} style={{ marginLeft: 8 }} />
        )}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity 
      activeOpacity={0.7} 
      onPress={onPress}
      style={[
        styles.card, 
        isHero && styles.heroCard, 
        locked && styles.lockedCard,
        isRead && styles.readCard,
        isHero && { padding: 0, overflow: 'hidden' }, // Overlap hero card padding for image
        isCompact ? {
          transform: [{ rotate: stackRotate }, { translateY: stackTranslateY }],
          zIndex: Math.max(1, stackTotal - stackIndex),
        } : null,
      ]}
    >
      {isHero && (() => {
        if (!catImg.source) return (
          <View style={StyleSheet.absoluteFill}>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? colors.overlayDark : colors.overlaySoft }]} />
          </View>
        );
        return (
          <View style={StyleSheet.absoluteFill}>
            <Image 
              source={catImg.source} 
              style={{ 
                width: '100%', 
                height: '100%',
                opacity: isDark ? 0.22 : 1,
                transform: [
                  { rotate: catImg.rotate },
                  { scaleX: catImg.flip ? -1 : 1 }
                ]
              }}
              resizeMode="cover"
            />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: catImg.tint }]} />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? colors.overlayDark : colors.overlaySoft }]} />
            <LinearGradient
              colors={isDark ? ['rgba(25,21,15,0.5)', 'rgba(18,17,15,0.1)'] : ['rgba(252,232,194,0.38)', 'rgba(244,236,220,0.08)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={{ position: 'absolute', width: 180, height: 180, borderRadius: 90, top: -30, left: -20, backgroundColor: 'rgba(255,214,138,0.22)' }} />
            <View style={{ position: 'absolute', width: 200, height: 200, borderRadius: 100, bottom: -60, right: -40, backgroundColor: 'rgba(188,108,37,0.18)' }} />
            <View style={{ position: 'absolute', width: 120, height: 120, borderRadius: 60, top: 72, right: 42, backgroundColor: 'rgba(255,246,220,0.2)' }} />
          </View>
        );
      })()}
      {!isHero && <View pointerEvents="none" style={styles.surfaceOverlay} />}

      <View style={isHero ? { padding: 24, flex: 1, justifyContent: 'space-between' } : null}>
        <View>
          <View style={[styles.cardHeader, (!hideCategory || isNew || isRead || locked) ? null : { marginBottom: 0 }]}>
            {!hideCategory && (
              <View style={isHero ? { marginBottom: -8 } : styles.badge}>
                <Text style={isHero ? [styles.badgeText, { color: categoryTheme.accent, fontSize: 13, textTransform: 'none', fontFamily: 'Inter_600SemiBold', backgroundColor: colors.surfaceContainerLowest, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }] : styles.badgeText} numberOfLines={1}>
                  {isHero ? displayCat : displayCat}
                </Text>
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', flexShrink: 0 }}>
              {locked && <Ionicons name="lock-closed" size={15} color={colors.textSecondary} />}
            </View>
          </View>
          <Text 
            numberOfLines={isHero ? 3 : 2} 
            style={[
              styles.cardTitle, 
              isHero && styles.cardTitleHero,
              isCompact && styles.cardTitleCompact
            ]}
          >
            {displayTitle}
          </Text>
          {sourceLine ? (
            <Text numberOfLines={1} style={styles.sourceLine}>{sourceLine}</Text>
          ) : null}
          {teaser && !isCompact ? (
            <Text numberOfLines={2} style={styles.supportText}>{teaser}</Text>
          ) : null}
          {supportText ? (
            <Text numberOfLines={2} style={styles.supportText}>{supportText}</Text>
          ) : null}
        </View>

        <View style={styles.cardFooter}>
          <View style={{ flexShrink: 1, paddingRight: 8 }} />
          {!isCompact && onUseInConversation && (
            <TouchableOpacity
              onPress={onUseInConversation}
              activeOpacity={0.85}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingVertical: 6,
                paddingHorizontal: 10,
                borderRadius: 8,
                backgroundColor: isDark ? `${colors.primary}20` : `${colors.primary}14`,
                borderWidth: 1,
                borderColor: `${colors.primary}45`,
              }}
            >
              <Ionicons name="chatbubbles" size={12} color={colors.primaryText} />
              <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 11, color: colors.primaryText }}>
                {t('story_detail_use_cta', lang)}
              </Text>
            </TouchableOpacity>
          )}
          {!isCompact && !onUseInConversation && <Text style={[styles.cardArrow, isHero && { color: colors.text }]}>→</Text>}
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default StoryCard;
