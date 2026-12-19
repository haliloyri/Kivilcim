import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../../locales/i18n';
import CareerNodeMark from './CareerNodeMark';
import CareerSectionHeading from './CareerSectionHeading';

const MARK = 40;

const nodeProgress = (node) => {
  const rows = node?.requirementRows || [];
  if (!rows.length) return 0;
  return rows.reduce((sum, row) => sum + Math.min(1, row.target > 0 ? row.current / row.target : 1), 0) / rows.length;
};

/**
 * "Fikir Haritası": hairline rows that show where I came from (shared path,
 * finished ranks), where I am (current rank) and what is ahead (locked ranks
 * and the summit). `p` is a HOME_PALETTE entry.
 */
const CareerMap = ({ career, activePathDefinition, p, isDark, lang, summitLabel, onOpenNode, onSwitchPath }) => {
  const [showCommon, setShowCommon] = useState(false);
  const pathNodes = activePathDefinition ? career.paths[activePathDefinition.id] || [] : [];
  const nodes = activePathDefinition ? pathNodes : career.commonNodes;
  const commonNodes = career.commonNodes || [];
  const doneCount = nodes.filter((node) => node.status === 'completed').length;
  const border = { borderColor: p.hairline };

  const row = (node) => {
    const done = node.status === 'completed';
    const current = !done && career.nextNode?.id === node.id;
    const progress = Math.round(nodeProgress(node) * 100);
    const stateLabel = t(done ? 'career.map.done' : current ? 'career.map.current' : 'career.map.ahead', lang);
    return (
      <TouchableOpacity
        key={node.id}
        accessibilityRole="button"
        accessibilityLabel={`${t(node.titleKey, lang)}. ${stateLabel}.`}
        onPress={() => onOpenNode(node)}
        activeOpacity={0.8}
        style={[styles.row, border]}
      >
        <CareerNodeMark node={node} status={done ? 'completed' : current ? 'current' : 'future'} isDark={isDark} size={MARK} />
        <View style={styles.rowText}>
          <View style={styles.titleLine}>
            <Text selectable style={[styles.rowTitle, { color: done || current ? p.text : p.textSecondary }]}>{t(node.titleKey, lang)}</Text>
            {current ? <Text selectable style={[styles.here, { color: p.amberText }]}>{t('career.map.here', lang)}</Text> : null}
          </View>
          <Text selectable style={[styles.rowSub, { color: p.textSecondary }]}>{stateLabel}</Text>
          {current ? <View style={[styles.track, { backgroundColor: p.amberTrack }]}><View style={[styles.fill, { width: `${Math.max(4, progress)}%`, backgroundColor: p.petrol }]} /></View> : null}
        </View>
        <Ionicons name="chevron-forward" size={17} color={p.textSecondary} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.section}>
      <CareerSectionHeading
        p={p}
        subtitle={activePathDefinition
          ? t('career.map.progress', lang, { path: t(activePathDefinition.titleKey, lang), done: doneCount, total: nodes.length })
          : t('career.map.progressCommon', lang, { done: doneCount, total: nodes.length })}
      >
        {t('career.map.title', lang)}
      </CareerSectionHeading>

      <View>
        {activePathDefinition && commonNodes.length ? (
          <>
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: showCommon }} onPress={() => setShowCommon((open) => !open)} style={[styles.row, border]}>
              <Text selectable style={[styles.rowTitle, { flex: 1, color: p.text }]}>{t('career.map.common', lang, { count: commonNodes.filter((node) => node.status === 'completed').length })}</Text>
              <Ionicons name={showCommon ? 'chevron-down' : 'chevron-forward'} size={17} color={p.textSecondary} />
            </TouchableOpacity>
            {showCommon ? commonNodes.map(row) : null}
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${t('career.map.fork', lang, { path: t(activePathDefinition.titleKey, lang) })}. ${t('career.switchPath', lang)}`} onPress={onSwitchPath} style={[styles.row, border]}>
              <View style={[styles.forkIcon, { backgroundColor: p.amberTrack }]}><Ionicons name="git-branch-outline" size={20} color={p.amberText} /></View>
              <View style={styles.rowText}>
                <Text selectable style={[styles.rowTitle, { color: p.text }]}>{t('career.map.fork', lang, { path: t(activePathDefinition.titleKey, lang) })}</Text>
                <Text selectable style={[styles.rowSub, { color: p.textSecondary }]}>{t('career.switchPath', lang)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={p.textSecondary} />
            </TouchableOpacity>
          </>
        ) : null}
        {nodes.map(row)}
      </View>

      <View style={[styles.summit, border]}>
        <Ionicons name="trophy-outline" size={20} color={p.amberText} />
        <Text selectable style={[styles.summitText, { color: p.textSecondary }]}>{summitLabel}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: 10, marginTop: 14 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  rowText: { flex: 1, gap: 2 },
  titleLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8 },
  rowTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  rowSub: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
  forkIcon: { width: MARK, height: MARK, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  track: { height: 5, borderRadius: 3, overflow: 'hidden', marginTop: 5 },
  fill: { height: '100%', borderRadius: 3 },
  here: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 0.5 },
  summit: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  summitText: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
});

export default CareerMap;
