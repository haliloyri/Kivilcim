import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { getCategoryPillImage, getCategoryTheme } from '../utils/categoryImages';
import { readableTextOn, darkenHex } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

const CategoryPill = ({
  label,
  categoryName,
  active = false,
  isDark = false,
  compact = false,
  vertical = false,
  inline = false,
  onPress,
  disabled = false,
  activeColor,
  activeTextColor,
  showImage = true,
  useCategoryTextColor = false,
}) => {
  const { colors: themePalette } = useTheme();
  const displayLabel = String(label || categoryName || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
  const pillImage = showImage
    ? getCategoryPillImage(categoryName || label, isDark)
    : { source: null };

  // Each category carries its own accent. When selected, the pill is filled
  // with that category's colour instead of a single shared gold. An explicit
  // `activeColor` prop still overrides it if a caller needs to.
  const catTheme = getCategoryTheme(categoryName || label, isDark);
  const baseActiveColor = activeColor || catTheme.accent || '#C29B4C';

  // A few lighter/warmer accents (gold "Tümü", orange "Büyüme"/"İletişim") sit
  // right on the luminance tie-break line, so readableTextOn() picks dark text
  // for them while every other (cooler/darker) category reads white — visually
  // inconsistent. When the caller isn't already forcing its own colours, nudge
  // the fill a shade richer so the *same* contrast check reliably lands on
  // white, instead of hardcoding white on a fill that wouldn't support it.
  const autoTextColorMode = !activeColor && !activeTextColor;
  const resolvedActiveColor = autoTextColorMode && readableTextOn(baseActiveColor) === '#1A1A1A'
    ? darkenHex(baseActiveColor, 0.35)
    : baseActiveColor;

  const neutral = isDark
    ? { background: '#232326', border: '#34343A', text: '#B7B9BE' }
    : { background: '#F1ECE1', border: '#E4DBCB', text: '#857E6E' };

  const backgroundColor = active ? resolvedActiveColor : neutral.background;
  const borderColor = active ? resolvedActiveColor : neutral.border;
  // The filled colour varies per category (gold/blue/green…), so derive the
  // label colour from contrast instead of hardcoding white — light accents
  // (e.g. dark-mode gold #E5C27A) get dark text, dark accents get white.
  // Callers using a single shared accent (e.g. Profile's gold pills) can pass an
  // explicit `activeTextColor` (typically the theme's onPrimary token) to force it.
  const onActiveColor = activeTextColor || readableTextOn(resolvedActiveColor);
  const inactiveLabelColor = useCategoryTextColor
    ? (catTheme.borderColor || neutral.text)
    : neutral.text;
  const labelColor = active ? onActiveColor : inactiveLabelColor;
  const iconWrapBg = active
    ? (onActiveColor === '#FFFFFF' ? 'rgba(255,255,255,0.20)' : 'rgba(0,0,0,0.12)')
    : 'transparent';

  // Vertical (home category) cards: only the selected card carries colour
  // (filled with the category's own Ana Renk). Unselected cards stay neutral —
  // paper surface, hairline border, secondary text — and keep just their
  // coloured icon, so a row of categories doesn't compete with the page's
  // primary action.
  const verticalBackground = active ? resolvedActiveColor : (isDark ? themePalette.cardBackground : themePalette.surfaceContainerLowest);
  const verticalBorder = active ? resolvedActiveColor : themePalette.border;
  const verticalTextColor = active ? onActiveColor : themePalette.textSecondary;

  if (inline) {
    const inlineBackground = active ? (activeColor || themePalette.primary) : themePalette.cardBackground;
    const inlineBorder = active ? (activeColor || themePalette.primary) : themePalette.border;
    const inlineText = active ? (activeTextColor || themePalette.onPrimary) : themePalette.text;
    return (
      <TouchableOpacity
        activeOpacity={0.82}
        disabled={disabled}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={displayLabel}
        style={[styles.inlineBase, { borderColor: inlineBorder, backgroundColor: inlineBackground }]}
      >
        {pillImage.source ? (
          <View style={[styles.inlineIconWrap, { backgroundColor: active ? (isDark ? 'rgba(20,20,19,0.55)' : 'rgba(255,255,255,0.9)') : (isDark && /^#[0-9a-f]{6}$/i.test(catTheme.accent || '') ? `${catTheme.accent}4D` : isDark ? 'rgba(255,255,255,0.12)' : 'rgba(36,33,30,0.05)') }]}>
            <Image source={pillImage.source} style={styles.inlineIconImage} resizeMode="contain" />
          </View>
        ) : null}
        <Text numberOfLines={1} style={[styles.inlineLabel, { color: inlineText }]}>{displayLabel}</Text>
      </TouchableOpacity>
    );
  }

  if (vertical) {
    return (
      <TouchableOpacity
        activeOpacity={0.82}
        disabled={disabled}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={displayLabel}
        style={[
          styles.verticalBase,
          { borderColor: verticalBorder, backgroundColor: verticalBackground },
          active && styles.activeElevation,
          active && {
            shadowColor: resolvedActiveColor,
            transform: [{ scale: 1.03 }],
          },
        ]}
      >
        {pillImage.source ? (
          <View style={styles.verticalIconWrap}>
            <Image source={pillImage.source} style={styles.verticalIconImage} resizeMode="contain" />
          </View>
        ) : null}
        <Text
          numberOfLines={2}
          style={[styles.verticalLabel, { color: verticalTextColor }]}
        >
          {displayLabel}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.base,
        compact ? styles.compact : styles.regular,
        { borderColor, backgroundColor },
        active && styles.activeElevation,
        active && {
          shadowColor: resolvedActiveColor,
          transform: [{ scale: 1.03 }],
        },
      ]}
    >
      {pillImage.source ? (
        <View
          style={[
            styles.iconWrap,
            compact ? styles.iconWrapCompact : null,
            { backgroundColor: iconWrapBg },
          ]}
        >
          <Image source={pillImage.source} style={styles.iconImage} resizeMode="contain" />
        </View>
      ) : null}
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          compact ? styles.labelCompact : null,
          { color: labelColor },
        ]}
      >
        {displayLabel}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  activeElevation: {
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  regular: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  compact: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  iconWrap: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginLeft: -3,
  },
  iconWrapCompact: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  iconImage: {
    width: '100%',
    height: '100%',
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  labelCompact: {
    fontSize: 12,
  },
  inlineBase: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 16,
  },
  inlineIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  inlineIconImage: {
    width: '100%',
    height: '100%',
  },
  inlineLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  verticalBase: {
    minWidth: 72,
    minHeight: 66,
    borderWidth: 1,
    borderRadius: 18,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 10,
    gap: 2,
  },
  verticalIconWrap: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verticalIconImage: {
    width: '100%',
    height: '100%',
  },
  verticalLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 13,
  },
});

export default CategoryPill;
