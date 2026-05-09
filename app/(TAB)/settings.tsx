import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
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
  Colors,
  FontSizes,
  Radius,
  Spacing,
} from '../../src/constants/colors';
import { MeaningDisplayMode } from '../../src/types';

export default function SettingsScreen() {
  const { settings, updateSettings } = useSettings();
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
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* ── 뜻 표시 방식 */}
        <SectionHeader title="뜻 표시 방식" />
        <View style={styles.card}>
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
                  idx < arr.length - 1 && styles.divider,
                ]}
                onPress={() => setDisplayMode(item.key)}
              >
                <View style={styles.optionInfo}>
                  <Text style={styles.optionLabel}>{item.label}</Text>
                  <Text style={styles.optionDesc}>{item.desc}</Text>
                </View>
                {settings.meaningDisplayMode === item.key && (
                  <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
                )}
              </TouchableOpacity>
            )
          )}
        </View>

        {/* ── TTS 속도 */}
        <SectionHeader title="TTS 속도" />
        <View style={styles.card}>
          <View style={styles.sliderRow}>
            <Ionicons name="turtle-outline" size={18} color={Colors.text.light} />
            <Text style={styles.sliderValue}>
              {(settings.ttsRate * 100).toFixed(0)}%
            </Text>
            <Ionicons name="flash-outline" size={18} color={Colors.text.light} />
          </View>
          <Text style={styles.sliderLabel}>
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
                  Math.abs(settings.ttsRate - rate) < 0.05 && styles.presetBtnActive,
                ]}
                onPress={() => updateSettings({ ttsRate: rate })}
              >
                <Text
                  style={[
                    styles.presetBtnText,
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
        <SectionHeader title="데이터 관리" />
        <View style={styles.card}>
          <ActionRow
            icon="share-outline"
            label="데이터 내보내기"
            desc="단어장을 JSON 파일로 내보냅니다"
            onPress={handleExport}
            loading={exporting}
            color={Colors.info}
          />
          <View style={styles.divider} />
          <ActionRow
            icon="download-outline"
            label="데이터 가져오기"
            desc="JSON 파일에서 단어를 가져옵니다"
            onPress={handleImport}
            loading={importing}
            color={Colors.success}
          />
          <View style={styles.divider} />
          <ActionRow
            icon="sparkles-outline"
            label="AI 연동 JSON 가이드"
            desc="AI로 JSON 생성하는 방법 보기"
            onPress={() => router.push('/guide/import')}
            color={Colors.primary}
          />
          <View style={styles.divider} />
          <ActionRow
            icon="trash-outline"
            label="전체 데이터 초기화"
            desc="모든 단어와 학습 기록을 삭제합니다"
            onPress={handleClear}
            color={Colors.error}
            destructive
          />
        </View>

        {/* ── 앱 정보 */}
        <SectionHeader title="앱 정보" />
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>버전</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
          <View style={[styles.infoRow, styles.divider]}>
            <Text style={styles.infoLabel}>저장 방식</Text>
            <Text style={styles.infoValue}>로컬 SQLite</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>플랫폼</Text>
            <Text style={styles.infoValue}>iOS / Android</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <Text style={styles.sectionHeader}>{title}</Text>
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
}: {
  icon: any;
  label: string;
  desc: string;
  onPress: () => void;
  loading?: boolean;
  color: string;
  destructive?: boolean;
}) {
  return (
    <TouchableOpacity style={styles.actionRow} onPress={onPress} disabled={loading}>
      <View style={[styles.actionIcon, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={styles.actionInfo}>
        <Text style={[styles.actionLabel, destructive && { color: Colors.error }]}>
          {loading ? '처리 중...' : label}
        </Text>
        <Text style={styles.actionDesc}>{desc}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={Colors.text.light} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: { flex: 1 },
  content: {
    padding: Spacing.base,
    paddingBottom: 40,
  },
  sectionHeader: {
    fontSize: FontSizes.sm,
    fontWeight: '700',
    color: Colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: Spacing.base,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.base,
    gap: 12,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  optionInfo: { flex: 1 },
  optionLabel: {
    fontSize: FontSizes.base,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  optionDesc: {
    fontSize: FontSizes.xs,
    color: Colors.text.light,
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
    color: Colors.primary,
    textAlign: 'center',
  },
  sliderLabel: {
    textAlign: 'center',
    fontSize: FontSizes.sm,
    color: Colors.text.secondary,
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
    borderColor: Colors.border,
    alignItems: 'center',
  },
  presetBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  presetBtnText: {
    fontSize: FontSizes.xs,
    color: Colors.text.secondary,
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
    color: Colors.text.primary,
  },
  actionDesc: {
    fontSize: FontSizes.xs,
    color: Colors.text.light,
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
    color: Colors.text.secondary,
  },
  infoValue: {
    fontSize: FontSizes.base,
    color: Colors.text.primary,
    fontWeight: '600',
  },
});
