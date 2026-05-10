import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSettings } from '../../src/hooks/useSettings';
import { exportToJSON, importFromJSON } from '../../src/utils/exportUtils';
import { clearAllData } from '../../src/database/wordRepository';
import {
  FontSizes,
  Radius,
  Spacing,
} from '../../src/constants/colors';
import { useTheme } from '../../src/context/ThemeContext';
import { MeaningDisplayMode } from '../../src/types';

export default function SettingsScreen() {
  const { settings, updateSettings } = useSettings();
  const { theme, isDark, toggleDark } = useTheme();
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  // ── 뜻 표시 방식 변경
  const setDisplayMode = (mode: MeaningDisplayMode) => {
    updateSettings({ meaningDisplayMode: mode });
  };

  // ── 데이터 내보내기
  const handleExport = async () => {
    setExporting(true);
    try {
      await exportToJSON();
    } catch (e: any) {
      Alert.alert('내보내기 오류', e.message ?? '오류가 발생했습니다.');
    } finally {
      setExporting(false);
    }
  };

  // ── 데이터 가져오기
  const handleImport = async () => {
    setImporting(true);
    try {
      const { imported, skipped, errors } = await importFromJSON();
      Alert.alert(
        '가져오기 완료',
        `추가: ${imported}개\n중복 건너뜀: ${skipped}개\n오류: ${errors}개`
      );
    } catch (e: any) {
      Alert.alert('가져오기 오류', e.message ?? '올바른 파일이 아닙니다.');
    } finally {
      setImporting(false);
    }
  };

  // ── 데이터 초기화
  const handleClear = () => {
    Alert.alert(
      '전체 데이터 초기화',
      '모든 단어와 학습 기록이 삭제됩니다. 이 작업은 되돌릴 수 없습니다.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '초기화',
          style: 'destructive',
          onPress: async () => {
            Alert.alert(
              '마지막 확인',
              '정말로 모든 데이터를 삭제하시겠습니까?',
              [
                { text: '취소', style: 'cancel' },
                {
                  text: '삭제',
                  style: 'destructive',
                  onPress: async () => {
                    await clearAllData();
                    Alert.alert('완료', '모든 데이터가 삭제되었습니다.');
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

        {/* ── 화면 모드 */}
        <SectionHeader title="화면 모드" theme={theme} />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
          <View style={styles.optionRow}>
            <View style={[styles.actionIcon, { backgroundColor: isDark ? '#2A2D40' : '#F3E5F5' }]}>
              <Ionicons name={isDark ? 'moon' : 'sunny-outline'} size={20} color={isDark ? '#7986CB' : '#FF8F00'} />
            </View>
            <View style={styles.optionInfo}>
              <Text style={[styles.optionLabel, { color: theme.text.primary }]}>
                {isDark ? '야간 모드' : '주간 모드'}
              </Text>
              <Text style={[styles.optionDesc, { color: theme.text.light }]}>
                {isDark ? '눈에 편안한 어두운 화면' : '밝은 화면으로 보기'}
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleDark}
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor={isDark ? '#fff' : '#fff'}
            />
          </View>
        </View>

        {/* ── 뜻 표시 방식 */}
        <SectionHeader title="뜻 표시 방식" theme={theme} />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
          {([
            { key: 'korean', label: '한국어 뜻', desc: '한국어 뜻만 표시' },
            { key: 'english', label: 'English', desc: '영어 뜻만 표시' },
            { key: 'both', label: '둘 다', desc: '영어 + 한국어 함께 표시' },
          ] as { key: MeaningDisplayMode; label: string; desc: string }[]).map(
            (item, idx, arr) => (
              <TouchableOpacity
                key={item.key}
                style={[
                  styles.optionRow,
                  idx < arr.length - 1 && [styles.divider, { borderTopColor: theme.borderLight }],
                ]}
                onPress={() => setDisplayMode(item.key)}
              >
                <View style={styles.optionInfo}>
                  <Text style={[styles.optionLabel, { color: theme.text.primary }]}>{item.label}</Text>
                  <Text style={[styles.optionDesc, { color: theme.text.light }]}>{item.desc}</Text>
                </View>
                {settings.meaningDisplayMode === item.key && (
                  <Ionicons name="checkmark-circle" size={22} color={theme.primary} />
                )}
              </TouchableOpacity>
            )
          )}
        </View>

        {/* ── TTS 속도 */}
        <SectionHeader title="TTS 속도" theme={theme} />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
          <View style={styles.sliderRow}>
            <Ionicons name="walk-outline" size={18} color={theme.text.light} />
            <Text style={[styles.sliderValue, { color: theme.primary }]}>
              {(settings.ttsRate * 100).toFixed(0)}%
            </Text>
            <Ionicons name="flash-outline" size={18} color={theme.text.light} />
          </View>
          <Text style={[styles.sliderLabel, { color: theme.text.secondary }]}>
            {settings.ttsRate < 0.6
              ? '느리게'
              : settings.ttsRate < 1.0
              ? '보통'
              : '빠르게'}
          </Text>
          <View style={styles.ttsPresets}>
            {[0.5, 0.75, 1.0, 1.25, 1.5].map((rate) => (
              <TouchableOpacity
                key={rate}
                style={[
                  styles.presetBtn,
                  { borderColor: theme.border },
                  Math.abs(settings.ttsRate - rate) < 0.05 && { backgroundColor: theme.primary, borderColor: theme.primary },
                ]}
                onPress={() => updateSettings({ ttsRate: rate })}
              >
                <Text
                  style={[
                    styles.presetBtnText,
                    { color: theme.text.secondary },
                    Math.abs(settings.ttsRate - rate) < 0.05 && styles.presetBtnTextActive,
                  ]}
                >
                  x{rate}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── 데이터 관리 */}
        <SectionHeader title="데이터 관리" theme={theme} />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
          <ActionRow
            icon="share-outline"
            label="데이터 내보내기"
            desc="단어장을 JSON 파일로 내보냅니다"
            onPress={handleExport}
            loading={exporting}
            color={theme.info}
            theme={theme}
          />
          <View style={[styles.divider, { borderTopColor: theme.borderLight }]} />
          <ActionRow
            icon="download-outline"
            label="데이터 가져오기"
            desc="JSON 파일에서 단어를 가져옵니다"
            onPress={handleImport}
            loading={importing}
            color={theme.success}
            theme={theme}
          />
          <View style={[styles.divider, { borderTopColor: theme.borderLight }]} />
          <ActionRow
            icon="sparkles-outline"
            label="AI 연동 JSON 가이드"
            desc="AI로 JSON 생성하는 방법 보기"
            onPress={() => router.push('/guide/import')}
            color={theme.primary}
            theme={theme}
          />
          <View style={[styles.divider, { borderTopColor: theme.borderLight }]} />
          <ActionRow
            icon="trash-outline"
            label="전체 데이터 초기화"
            desc="모든 단어와 학습 기록을 삭제합니다"
            onPress={handleClear}
            color={theme.error}
            theme={theme}
            destructive
          />
        </View>

        {/* ── 앱 정보 */}
        <SectionHeader title="앱 정보" theme={theme} />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: theme.text.secondary }]}>버전</Text>
            <Text style={[styles.infoValue, { color: theme.text.primary }]}>1.0.0</Text>
          </View>
          <View style={[styles.infoRow, styles.divider, { borderTopColor: theme.borderLight }]}>
            <Text style={[styles.infoLabel, { color: theme.text.secondary }]}>저장 방식</Text>
            <Text style={[styles.infoValue, { color: theme.text.primary }]}>로컬 SQLite</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: theme.text.secondary }]}>플랫폼</Text>
            <Text style={[styles.infoValue, { color: theme.text.primary }]}>iOS / Android</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeader({ title, theme }: { title: string; theme: any }) {
  return (
    <Text style={[styles.sectionHeader, { color: theme.text.secondary }]}>{title}</Text>
  );
}

function ActionRow({
  icon,
  label,
  desc,
  onPress,
  loading,
  color,
  destructive,
  theme,
}: {
  icon: any;
  label: string;
  desc: string;
  onPress: () => void;
  loading?: boolean;
  color: string;
  destructive?: boolean;
  theme: any;
}) {
  return (
    <TouchableOpacity style={styles.actionRow} onPress={onPress} disabled={loading}>
      <View style={[styles.actionIcon, { backgroundColor: `${color}25` }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={styles.actionInfo}>
        <Text style={[styles.actionLabel, { color: destructive ? theme.error : theme.text.primary }]}>
          {loading ? '처리 중...' : label}
        </Text>
        <Text style={[styles.actionDesc, { color: theme.text.light }]}>{desc}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={theme.text.light} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: { flex: 1 },
  content: {
    padding: Spacing.base,
    paddingBottom: 40,
  },
  sectionHeader: {
    fontSize: FontSizes.sm,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: Spacing.base,
    paddingHorizontal: 4,
  },
  card: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.base,
    gap: 12,
  },
  divider: {
    borderTopWidth: 1,
  },
  optionInfo: { flex: 1 },
  optionLabel: {
    fontSize: FontSizes.base,
    fontWeight: '600',
  },
  optionDesc: {
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.md,
    gap: 8,
  },
  sliderValue: {
    flex: 1,
    fontSize: FontSizes.md,
    fontWeight: '700',
    textAlign: 'center',
  },
  sliderLabel: {
    textAlign: 'center',
    fontSize: FontSizes.sm,
    paddingBottom: 4,
  },
  ttsPresets: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    gap: 6,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetBtnText: {
    fontSize: FontSizes.xs,
    fontWeight: '600',
  },
  presetBtnTextActive: {
    color: '#fff',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.base,
    gap: 12,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionInfo: { flex: 1 },
  actionLabel: {
    fontSize: FontSizes.base,
    fontWeight: '600',
  },
  actionDesc: {
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.base,
  },
  infoLabel: {
    fontSize: FontSizes.base,
  },
  infoValue: {
    fontSize: FontSizes.base,
    fontWeight: '600',
  },
});
