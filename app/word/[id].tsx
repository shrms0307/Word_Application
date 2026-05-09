import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import StatusBadge from '../../src/components/StatusBadge';
import TTSButton from '../../src/components/TTSButton';
import MeaningSection from '../../src/components/MeaningSection';
import WordFormsSection from '../../src/components/WordFormsSection';
import SynonymTags from '../../src/components/SynonymTags';
import RecordingSection from '../../src/components/RecordingSection';
import {
  deleteWord,
  getWord,
  updateMemorizationStatus,
} from '../../src/database/wordRepository';
import {
  Colors,
  FontSizes,
  Radius,
  Shadow,
  Spacing,
  StatusLabels,
} from '../../src/constants/colors';
import {
  MemorizationStatus,
  MeaningDisplayMode,
  Recording,
  WordEntry,
} from '../../src/types';
import { useTTS } from '../../src/hooks/useTTS';
import { useSettings } from '../../src/hooks/useSettings';

export default function WordDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { settings } = useSettings();
  const { speak, isSpeaking } = useTTS(settings.ttsRate);

  const [word, setWord] = useState<WordEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [displayMode, setDisplayMode] = useState<MeaningDisplayMode>(
    settings.meaningDisplayMode
  );

  // 섹션 접기/펴기 상태
  const [expanded, setExpanded] = useState({
    meanings: true,
    forms: false,
    synonyms: true,
    notes: true,
    recordings: false,
  });

  const toggleSection = (key: keyof typeof expanded) =>
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  const loadWord = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const w = await getWord(id);
      setWord(w);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadWord();
    }, [loadWord])
  );

  // ── 암기 상태 변경
  const handleStatusChange = async (status: MemorizationStatus) => {
    if (!word) return;
    await updateMemorizationStatus(word.id, status);
    setWord((prev) => (prev ? { ...prev, memorizationStatus: status } : prev));
  };

  // ── 단어 삭제
  const handleDelete = () => {
    Alert.alert('단어 삭제', `"${word?.word}" 단어를 삭제하시겠습니까?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          if (!word) return;
          await deleteWord(word.id);
          router.back();
        },
      },
    ]);
  };

  // ── 동의어 클릭
  const handleSynonymPress = (synonym: string) => {
    // 향후: 해당 단어로 검색 이동
    Alert.alert(synonym, '검색 기능은 단어 목록에서 이용해 주세요.', [
      { text: '확인' },
    ]);
  };

  // ── 녹음 목록 갱신
  const handleRecordingsChanged = (recordings: Recording[]) => {
    setWord((prev) => (prev ? { ...prev, recordings } : prev));
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadingText}>불러오는 중...</Text>
      </View>
    );
  }

  if (!word) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>단어를 찾을 수 없습니다.</Text>
      </View>
    );
  }

  const hasWordForms = Object.values(word.forms).some(
    (v) => v && (typeof v === 'string' ? v.trim() : (v as string[]).length > 0)
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* ── 상단 카드 */}
        <View style={styles.headerCard}>
          <View style={styles.wordRow}>
            <Text style={styles.wordText}>{word.word}</Text>
            <TTSButton
              text={word.word}
              onPress={speak}
              isSpeaking={isSpeaking}
              size={26}
              style={styles.ttsBtn}
            />
          </View>

          {word.pronunciation ? (
            <Text style={styles.pronunciation}>[{word.pronunciation}]</Text>
          ) : null}

          <StatusBadge status={word.memorizationStatus} />

          {/* 암기 상태 변경 버튼 */}
          <View style={styles.statusRow}>
            {(['memorized', 'confused', 'wrong', 'notStarted'] as MemorizationStatus[]).map(
              (s) => (
                <TouchableOpacity
                  key={s}
                  style={[
                    styles.statusBtn,
                    {
                      backgroundColor: Colors.status[s].bg,
                      borderColor: Colors.status[s].border,
                      opacity: word.memorizationStatus === s ? 1 : 0.55,
                    },
                    word.memorizationStatus === s && styles.statusBtnSelected,
                  ]}
                  onPress={() => handleStatusChange(s)}
                >
                  <Text style={[styles.statusBtnText, { color: Colors.status[s].text }]}>
                    {StatusLabels[s]}
                  </Text>
                </TouchableOpacity>
              )
            )}
          </View>
        </View>

        {/* ── 뜻 표시 모드 토글 */}
        <View style={styles.modeRow}>
          <Text style={styles.modeLabel}>뜻 표시:</Text>
          {(['korean', 'english', 'both'] as MeaningDisplayMode[]).map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.modeBtn, displayMode === m && styles.modeBtnActive]}
              onPress={() => setDisplayMode(m)}
            >
              <Text
                style={[styles.modeBtnText, displayMode === m && styles.modeBtnTextActive]}
              >
                {m === 'korean' ? '한국어' : m === 'english' ? 'English' : '둘 다'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── 의미 */}
        <Section
          title="의미"
          icon="book-outline"
          expanded={expanded.meanings}
          onToggle={() => toggleSection('meanings')}
        >
          {word.meanings.length > 0 ? (
            <MeaningSection
              meanings={word.meanings}
              displayMode={displayMode}
              ttsRate={settings.ttsRate}
            />
          ) : (
            <Text style={styles.emptySection}>등록된 뜻이 없습니다.</Text>
          )}
        </Section>

        {/* ── 단어 형태 변화 */}
        {hasWordForms && (
          <Section
            title="단어 형태 변화"
            icon="git-branch-outline"
            expanded={expanded.forms}
            onToggle={() => toggleSection('forms')}
          >
          <WordFormsSection forms={word.forms} formDetails={word.formDetails} />
          </Section>
        )}

        {/* ── 동의어 */}
        {word.synonyms.length > 0 && (
          <Section
            title="동의어 / 유의어"
            icon="swap-horizontal-outline"
            expanded={expanded.synonyms}
            onToggle={() => toggleSection('synonyms')}
          >
            <SynonymTags
              synonyms={word.synonyms}
              onPressSynonym={handleSynonymPress}
            />
          </Section>
        )}

        {/* ── 메모 */}
        <Section
          title="메모"
          icon="create-outline"
          expanded={expanded.notes}
          onToggle={() => toggleSection('notes')}
        >
          {word.notes.trim() ? (
            <Text style={styles.notesText}>{word.notes}</Text>
          ) : (
            <Text style={styles.emptySection}>메모가 없습니다.</Text>
          )}
        </Section>

        {/* ── 녹음 */}
        <Section
          title={`녹음 (${word.recordings.length})`}
          icon="mic-outline"
          expanded={expanded.recordings}
          onToggle={() => toggleSection('recordings')}
        >
          <RecordingSection
            wordId={word.id}
            wordText={word.word}
            recordings={word.recordings}
            onRecordingsChanged={handleRecordingsChanged}
          />
        </Section>

        {/* ── 학습 통계 */}
        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>학습 통계</Text>
          <View style={styles.statsRow}>
            <StatItem label="정답" count={word.studyStats.spellingCorrectCount} color={Colors.success} />
            <StatItem label="오답" count={word.studyStats.spellingWrongCount} color={Colors.error} />
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>마지막 학습</Text>
              <Text style={styles.statValue}>
                {word.studyStats.lastStudiedAt
                  ? new Date(word.studyStats.lastStudiedAt).toLocaleDateString('ko-KR')
                  : '-'}
              </Text>
            </View>
          </View>
        </View>

        {/* ── 수정 / 삭제 버튼 */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => router.push(`/word/edit/${word.id}`)}
          >
            <Ionicons name="pencil-outline" size={18} color="#fff" />
            <Text style={styles.editBtnText}>수정</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
            <Ionicons name="trash-outline" size={18} color={Colors.error} />
            <Text style={styles.deleteBtnText}>삭제</Text>
          </TouchableOpacity>
        </View>

        {/* 등록일 */}
        <Text style={styles.dateText}>
          등록일: {new Date(word.createdAt).toLocaleDateString('ko-KR')}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── 접기/펴기 섹션 래퍼
function Section({
  title,
  icon,
  children,
  expanded,
  onToggle,
}: {
  title: string;
  icon: any;
  children: React.ReactNode;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <View style={sectionStyles.container}>
      <TouchableOpacity style={sectionStyles.header} onPress={onToggle}>
        <Ionicons name={icon} size={18} color={Colors.primary} />
        <Text style={sectionStyles.title}>{title}</Text>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={Colors.text.light}
        />
      </TouchableOpacity>
      {expanded && <View style={sectionStyles.body}>{children}</View>}
    </View>
  );
}

function StatItem({
  label,
  count,
  color,
}: {
  label: string;
  count: number;
  color: string;
}) {
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statCount, { color }]}>{count}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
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
    gap: Spacing.sm,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: FontSizes.base,
    color: Colors.text.secondary,
  },
  errorText: {
    fontSize: FontSizes.base,
    color: Colors.error,
  },
  headerCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    ...Shadow.md,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordText: {
    fontSize: FontSizes.xxl,
    fontWeight: '800',
    color: Colors.text.primary,
    flex: 1,
  },
  ttsBtn: {},
  pronunciation: {
    fontSize: FontSizes.base,
    color: Colors.text.light,
    fontStyle: 'italic',
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  statusBtn: {
    flex: 1,
    minWidth: '22%',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  statusBtnSelected: {
    borderWidth: 2,
  },
  statusBtnText: {
    fontSize: FontSizes.xs,
    fontWeight: '700',
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
  },
  modeLabel: {
    fontSize: FontSizes.sm,
    color: Colors.text.secondary,
    fontWeight: '600',
    marginRight: 4,
  },
  modeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  modeBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  modeBtnText: {
    fontSize: FontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  modeBtnTextActive: {
    color: '#fff',
  },
  emptySection: {
    fontSize: FontSizes.sm,
    color: Colors.text.light,
    fontStyle: 'italic',
  },
  notesText: {
    fontSize: FontSizes.base,
    color: Colors.text.primary,
    lineHeight: 22,
  },
  statsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  statsTitle: {
    fontSize: FontSizes.sm,
    fontWeight: '700',
    color: Colors.text.secondary,
    marginBottom: 10,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.base,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statCount: {
    fontSize: FontSizes.xl,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: FontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: '500',
  },
  statValue: {
    fontSize: FontSizes.sm,
    color: Colors.text.primary,
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: Colors.border,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  editBtnText: {
    fontSize: FontSizes.base,
    color: '#fff',
    fontWeight: '700',
  },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.error,
    backgroundColor: Colors.surface,
  },
  deleteBtnText: {
    fontSize: FontSizes.base,
    color: Colors.error,
    fontWeight: '700',
  },
  dateText: {
    fontSize: FontSizes.xs,
    color: Colors.text.light,
    textAlign: 'center',
  },
});

const sectionStyles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadow.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: Spacing.md,
    paddingHorizontal: Spacing.base,
  },
  title: {
    flex: 1,
    fontSize: FontSizes.base,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  body: {
    padding: Spacing.base,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
});
