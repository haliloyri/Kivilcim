// StoryBody — renders P1 ("podcast" format) story segments.
// Parsing lives in utils/storyMarkup.js; this component only maps segments
// to views. Legacy stories keep their original renderer in StoryDetailScreen.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import { withDailyPalette } from '../../theme/theme';
import { toUpperFor } from '../../utils/locale';
import { isLayerLabel } from '../../utils/storyCards';
import { parseInline } from '../../utils/storyMarkup';

const SECTION_TITLE_KEYS = {
  story: 'storySectionStory',
  lessons: 'storySectionLessons',
  reflect: 'storySectionReflect',
  use: 'storySectionUse',
  pocket: 'storySectionPocket',
};

// iOS does not synthesize italics for custom fonts, so italic runs switch to
// the real italic faces loaded in App.js.
const ITALIC = { fontFamily: 'Inter_400Regular_Italic' };
const BOLD_ITALIC = { fontFamily: 'Inter_700Bold_Italic' };

/** Text with **bold**, *italic* and ##highlight## runs. */
const RichText = ({ text, style, boldStyle, highlightStyle, ...rest }) => (
  <Text style={style} {...rest}>
    {parseInline(text).map((run, i) => {
      let runStyle = null;
      if (run.bold && run.italic) runStyle = [boldStyle, BOLD_ITALIC];
      else if (run.bold) runStyle = boldStyle;
      else if (run.italic) runStyle = ITALIC;
      if (run.highlight) runStyle = [highlightStyle, runStyle];
      return <Text key={i} style={runStyle}>{run.text}</Text>;
    })}
  </Text>
);

const UseCaseCard = ({ seg, styles, actionColor, fontSize, lineSpacing, lang, onTry }) => (
  <View style={styles.useCard}>
    {seg.label ? (
      <Text style={styles.useLabel}>{seg.label}</Text>
    ) : null}
    <Text style={[styles.useLine, { fontSize, lineHeight: Math.round(fontSize * lineSpacing) }]}>
      “{seg.line}”
    </Text>
    {onTry ? (
      <TouchableOpacity
        onPress={() => onTry(seg)}
        accessibilityRole="button"
        accessibilityLabel={t('useCaseTry', lang)}
        style={styles.useCopy}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={styles.useCopyText}>{t('useCaseTry', lang)}</Text>
        <Ionicons name="arrow-forward" size={14} color={actionColor} />
      </TouchableOpacity>
    ) : null}
  </View>
);

/**
 * @param {object} props
 * @param {object[]} props.segments        from parseStoryMarkup(...).segments (format 'p1')
 * @param {number}   props.fontSize        reader font size
 * @param {{accent:string,borderColor:string,backgroundColor:string}} props.categoryTheme
 * @param {string}   props.lang
 * @param {(seg:object) => React.ReactNode} [props.renderLessonFooter]
 * @param {(seg:object) => void} [props.onTryUseCase]
 * @param {boolean}  [props.carded]        drawn inside a reader card: no frames of its own
 */
const StoryBody = ({
  segments,
  fontSize,
  lineSpacing = 1.55,
  categoryTheme,
  lang,
  renderLessonFooter,
  onTryUseCase,
  carded = false,
}) => {
  const { colors: baseColors, isDark } = useTheme();
  const colors = withDailyPalette(baseColors, isDark);
  const accent = categoryTheme?.accent || colors.primary;
  const textAccent = categoryTheme?.textAccent || colors.primaryText;
  const border = categoryTheme?.borderColor || colors.border;
  const tint = categoryTheme?.backgroundColor || (isDark ? colors.backgroundDark : colors.background);
  const styles = makeStyles(colors, isDark);
  const lh = (size, k = lineSpacing) => Math.round(size * k);
  // Cards to say to someone live on the conversation screen; only personal
  // ('self') cards stay on the reading page.
  const hasSelfCard = segments.some((s) => s.type === 'usecase' && s.context === 'self');

  const renderSegment = (seg, idx) => {
        const key = `${seg.type}-${idx}`;
        switch (seg.type) {
          case 'section': {
            if (seg.section === 'use') {
              if (!hasSelfCard) return null;
              return (
                <View key={key} style={styles.sectionHead} accessibilityRole="header">
                  <View style={[styles.sectionBar, { backgroundColor: accent }]} />
                  <Text style={[styles.sectionTitle, { fontSize: fontSize + 3, lineHeight: lh(fontSize + 3, 1.3) }]}>
                    {t('storySectionFirstStep', lang)}
                  </Text>
                </View>
              );
            }
            const titleKey = SECTION_TITLE_KEYS[seg.section];
            if (!titleKey) return null; // [[open]] has no heading
            return (
              <View key={key} style={styles.sectionHead} accessibilityRole="header">
                <View style={[styles.sectionBar, { backgroundColor: accent }]} />
                <Text style={[styles.sectionTitle, { fontSize: fontSize + 3, lineHeight: lh(fontSize + 3, 1.3) }]}>
                  {t(titleKey, lang)}
                </Text>
              </View>
            );
          }

          case 'text':
            return (
              <RichText
                key={key}
                text={seg.content}
                style={[
                  styles.body,
                  { fontSize, lineHeight: lh(fontSize) },
                  seg.section === 'open' && !carded && [styles.openText, { borderLeftColor: accent }],
                  isLayerLabel(seg) && styles.layerLabel,
                ]}
                boldStyle={styles.bold}
                highlightStyle={styles.highlightRun}
                accessibilityRole={isLayerLabel(seg) ? 'header' : undefined}
              />
            );

          case 'quote':
            return (
              <View key={key} style={[styles.quoteLine, { borderLeftColor: border }]}>
                <RichText
                  text={seg.content}
                  style={[styles.quoteLineText, { fontSize, lineHeight: lh(fontSize) }]}
                  boldStyle={styles.bold}
                />
              </View>
            );

          case 'highlight':
            if (carded) {
              return (
                <View key={key} style={[styles.insight, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
                  <Ionicons name="search" size={18} color={colors.primary} style={styles.insightIcon} />
                  <RichText
                    text={seg.content}
                    style={[styles.insightText, { fontSize, lineHeight: lh(fontSize) }]}
                    boldStyle={styles.bold}
                  />
                </View>
              );
            }
            return (
              <View key={key} style={[styles.highlight, { borderLeftColor: accent }]}>
                <RichText
                  text={seg.content}
                  style={[styles.highlightText, { fontSize: fontSize + 2, lineHeight: lh(fontSize + 2) }]}
                  boldStyle={styles.bold}
                />
              </View>
            );

          case 'bullet':
            return (
              <View key={key} style={styles.bulletRow}>
                <View style={[styles.bulletDot, { backgroundColor: accent, marginTop: Math.round(fontSize * 0.62) }]} />
                <RichText
                  text={seg.content}
                  style={[styles.body, styles.bulletText, { fontSize, lineHeight: lh(fontSize) }]}
                  boldStyle={styles.bold}
                />
              </View>
            );

          case 'lesson':
            return (
              <View key={key} style={carded ? styles.lessonPlain : styles.lessonCard}>
                <View style={styles.lessonHead}>
                  {carded ? null : (
                    <View style={[styles.lessonBadge, { backgroundColor: tint }]}>
                      <Text style={[styles.lessonBadgeText, { color: textAccent }]}>{seg.index}</Text>
                    </View>
                  )}
                  {seg.title ? (
                    <Text style={[styles.lessonTitle, { fontSize: fontSize + 1, lineHeight: lh(fontSize + 1, 1.4) }]}>
                      {seg.title}
                    </Text>
                  ) : null}
                </View>
                {seg.body ? (
                  <RichText
                    text={seg.body}
                    style={[styles.lessonBody, { fontSize, lineHeight: lh(fontSize) }]}
                    boldStyle={styles.bold}
                  />
                ) : null}
                {renderLessonFooter ? renderLessonFooter(seg) : null}
              </View>
            );

          case 'reflection':
            return (
              <View key={key} style={styles.reflectionBox}>
                <View style={styles.labelRow}>
                  <Ionicons name="chatbubble-ellipses-outline" size={15} color={accent} />
                  <Text style={[styles.smallLabel, { color: textAccent }]}>{toUpperFor(t('reflectionLabel', lang), lang)}</Text>
                </View>
                <RichText
                  text={seg.content}
                  style={[styles.reflectionText, { fontSize: fontSize + 1, lineHeight: lh(fontSize + 1) }]}
                  boldStyle={styles.bold}
                />
              </View>
            );

          case 'usecase':
            if (seg.context !== 'self') return null;
            return (
              <UseCaseCard
                key={key}
                seg={seg}
                styles={styles}
                actionColor={colors.primaryText}
                fontSize={fontSize}
                lineSpacing={lineSpacing}
                lang={lang}
              />
            );

          case 'pocket':
            return (
              <View key={key} style={[styles.pocket, { backgroundColor: tint, borderColor: border }]}>
                <RichText
                  text={seg.content}
                  style={[styles.pocketText, { fontSize: fontSize + 5, lineHeight: lh(fontSize + 5, 1.35) }]}
                  boldStyle={styles.bold}
                />
              </View>
            );

          case 'contrast':
            return (
              <View key={key} style={styles.contrastRow}>
                <View style={[styles.contrastCol, { backgroundColor: isDark ? colors.backgroundDark : `${colors.border}55` }]}>
                  <Text style={styles.contrastLabel}>{t('contrastBeforeLabel', lang)}</Text>
                  <Text style={[styles.contrastText, { color: colors.textSecondary }]}>{seg.before}</Text>
                </View>
                <View style={[styles.contrastCol, { backgroundColor: tint, borderColor: border, borderWidth: 1 }]}>
                  <Text style={[styles.contrastLabel, { color: textAccent }]}>{t('contrastAfterLabel', lang)}</Text>
                  <Text style={[styles.contrastText, { color: colors.text }]}>{seg.after}</Text>
                </View>
              </View>
            );

          default:
            return null;
        }
  };

  return (
    <View>
      {segments.map(renderSegment)}
    </View>
  );
};

const makeStyles = (colors, isDark) => StyleSheet.create({
  body: {
    fontFamily: 'Inter_400Regular',
    color: colors.text,
    marginBottom: 16,
  },
  bold: {
    fontFamily: 'Inter_700Bold',
    color: colors.text,
  },
  // A marked part of a sentence.
  highlightRun: {
    fontFamily: 'Inter_700Bold',
    color: colors.primaryText,
  },
  openText: {
    fontFamily: 'Inter_400Regular',
    borderLeftWidth: 3,
    paddingLeft: 12,
    color: colors.textSecondary,
  },
  sectionHead: {
    marginTop: 18,
    marginBottom: 14,
  },
  sectionBar: {
    width: 28,
    height: 3,
    borderRadius: 2,
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: 'Lora_700Bold',
    color: colors.text,
  },
  quoteLine: {
    borderLeftWidth: 2,
    paddingLeft: 14,
    marginLeft: 4,
    marginBottom: 16,
  },
  quoteLineText: {
    fontFamily: 'Inter_500Medium_Italic',
    color: colors.text,
  },
  highlight: {
    borderLeftWidth: 4,
    paddingLeft: 16,
    paddingVertical: 2,
    marginVertical: 14,
  },
  highlightText: {
    fontFamily: 'Inter_500Medium',
    color: colors.text,
  },
  insight: {
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  insightIcon: {
    marginTop: 4,
  },
  insightText: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    color: colors.text,
  },
  // A layer of questions: set off from the layer above, close to its own.
  layerLabel: {
    marginTop: 10,
    marginBottom: 10,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingLeft: 4,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  bulletText: {
    flex: 1,
    marginBottom: 10,
  },
  lessonCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardBackground,
    padding: 16,
    marginBottom: 12,
  },
  lessonPlain: {
    marginBottom: 16,
  },
  lessonHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  lessonBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  lessonBadgeText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 12,
  },
  lessonTitle: {
    flex: 1,
    fontFamily: 'Inter_700Bold',
    color: colors.text,
  },
  lessonBody: {
    fontFamily: 'Inter_400Regular',
    color: colors.text,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  smallLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  reflectionBox: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 16,
    marginTop: 4,
    marginBottom: 18,
  },
  reflectionText: {
    fontFamily: 'Inter_500Medium_Italic',
    color: colors.text,
  },
  useCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    backgroundColor: colors.cardBackground,
  },
  useLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
    color: colors.textSecondary,
  },
  useLine: {
    fontFamily: 'Inter_500Medium_Italic',
    color: colors.text,
  },
  useCopy: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
    marginTop: 4,
  },
  useCopyText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: colors.primaryText,
  },
  pocket: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 18,
    marginTop: 4,
    marginBottom: 8,
  },
  pocketText: {
    fontFamily: 'Lora_700Bold',
    color: colors.text,
  },
  contrastRow: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 12,
  },
  contrastCol: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
  },
  contrastLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 1,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  contrastText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
    lineHeight: 22,
  },
});

export default StoryBody;
