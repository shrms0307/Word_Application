import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import MeaningSection from '../../src/components/MeaningSection';
import SynonymTags from '../../src/components/SynonymTags';
import WordFormsSection from '../../src/components/WordFormsSection';
import RecordingSection from '../../src/components/RecordingSection';
import {
  getAllWords,
  getWord,
  updateMemorizationStatus,
} from '../../src/database/wordRepository';
import { useTTS } from '../../src/hooks/useTTS';
import {
  Colors,
  FontSizes,
  Radius,
  Spacing,
  StatusLabels,
} from '../../src/constants/colors';
import { MemorizationStatus, Recording, WordEntry, WordListItem } from '../../src/types';
import { useSettings } from '../../src/hooks/useSettings';

type StudyMode = 'en-ko' | 'ko-en';

const STATUS_CYCLE: MemorizationStatus[] = ['notStarted', 'wrong', 'confused', 'memorized'];
const STATUS_BADGE: Record<MemorizationStatus, string> = {
  memorized: Colors.status.memorized.badge,
  confused: Colors.status.confused.badge,
  wrong: Colors.status.wrong.badge,
  notStarted: Colors.status.notStarted.badge,
};

export default function StudyFromWordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { settings } = useSettings();
  const { speak, isSpeaking } = useTTS(settings.ttsRate);

  const [displayWords, setDisplayWords] = useState<WordListItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mode, setMode] = useState<StudyMode>('en-ko');
  const [revealed, setRevealed] = useState(false);
  const [wordData, setWordData] = useState<WordEntry | null>(null);

  const scrollRef = useRef<ScrollView>(null);

  // 전체 단어 로드 후 시작 단어 index 설정
  useEffect(() => {
    getAllWords({}).then((result) => {
      setDisplayWords(result);
      const startIdx = result.findIndex((w) => w.id === id);
      setCurrentIndex(startIdx >= 0 ? startIdx : 0);
    });
  }, [id]);

  // 현재 인덱스 변경 시 단어 전체 데이터 로드
  useEffect(() => {
    const item = displayWords[currentIndex];
    if (!item) return;
    setWordData(null);
    getWord(item.id).then(setWordData);
  }, [currentIndex, displayWords]);

  // 카드 전환 시 스크롤 최상단 이동
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ y: 0, animated: false });
    }
  }, [currentIndex, revealed]);

  const currentItem = displayWords[currentIndex];
  const currentStatus: MemorizationStatus = currentItem?.memorizationStatus ?? 'notStarted';
  const englishWord = currentItem?.word ?? '';

  const hasWordForms = wordData
    ? Object.values(wordData.forms).some(
        (v) => v && (typeof v === 'string' ? v.trim() !== '' : (v as string[]).length > 0)
      )
    : false;
  const koreanMeanings = wordData?.meanings.map((m) => m.koreanMeaning) ??
    (currentItem?.firstKoreanMeaning ? [currentItem.firstKoreanMeaning] : []);

  const goNext = () => {
    if (currentIndex < displayWords.length - 1) {
      setCurrentIndex((i) => i + 1);
      setRevealed(false);
    }
  };

  const goPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
      setRevealed(false);
    }
  };

  const handleStatusCycle = async () => {
    if (!currentItem) return;
    const idx = STATUS_CYCLE.indexOf(currentItem.memorizationStatus);
    const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    await updateMemorizationStatus(currentItem.id, next);
    setDisplayWords((prev) =>
      prev.map((w) => (w.id === currentItem.id ? { ...w, memorizationStatus: next } : w))
    );
  };

  const toggleMode = () => {
    setMode((m) => (m === 'en-ko' ? 'ko-en' : 'en-ko'));
    setRevealed(false);
  };

  const handleRecordingsChanged = useCallback(
    (recordings: Recording[]) => {
      setWordData((prev) => (prev ? { ...prev, recordings } : prev));
    },
    []
  );

  if (displayWords.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>단어 로딩 중...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── 질문 영역
  const renderQuestion = () =>
    mode === 'en-ko' ? (
      <Text style={styles.mainWord}>{englishWord}</Text>
    ) : (
      <View style={styles.chips}>
        {koreanMeanings.map((m, i) => (
          <View key={i} style={styles.chip}>
            <Text style={styles.chipText}>{m}</Text>
          </View>
        ))}
      </View>
    );

  // ── 답 + 상세 정보 영역
  const renderAnswer = () => (
    <View style={styles.answerArea}>
      {/* 답 */}
      {mode === 'en-ko' ? (
        <View style={styles.chips}>
          {koreanMeanings.map((m, i) => (
            <View key={i} style={styles.chip}>
              <Text style={styles.chipText}>{m}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.mainWord}>{englishWord}</Text>
      )}

      {/* 상세 정보 (wordData 로드 후) */}
      {wordData && (
        <>
          {/* 의미 + 예문 */}
          {wordData.meanings.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>뜻 & 예문</Text>
              <MeaningSection
                meanings={wordData.meanings}
                displayMode="both"
                ttsRate={settings.ttsRate}
              />
            </View>
          )}

          {/* 단어 형태 변화 */}
          {hasWordForms && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>단어 형태 변화</Text>
              <WordFormsSection forms={wordData.forms} formDetails={wordData.formDetails} />
            </View>
          )}

          {/* 동의어/유의어 */}
          {wordData.synonyms.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>동의어 / 유의어</Text>
              <SynonymTags
                synonyms={wordData.synonyms}
                onPressSynonym={(s) => speak(s)}
              />
            </View>
          )}

          {/* 메모 */}
          {!!wordData.notes && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>메모</Text>
              <Text style={styles.notes}>{wordData.notes}</Text>
            </View>
          )}

          {/* 녹음 */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>내 발음 녹음</Text>
            <RecordingSection
              wordId={wordData.id}
              wordText={wordData.word}
              recordings={wordData.recordings}
              onRecordingsChanged={handleRecordingsChanged}
            />
          </View>
        </>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      {/* 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.modeBtn} onPress={toggleMode}>
          <Ionicons name="swap-horizontal-outline" size={15} color={Colors.primary} />
          <Text style={styles.modeBtnText}>
            {mode === 'en-ko' ? '영어 → 한국어' : '한국어 → 영어'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.counter}>
          {currentIndex + 1} / {displayWords.length}
        </Text>
      </View>

      {/* 스크롤 가능한 카드 본문 */}
      <ScrollView
        ref={scrollRef}
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 질문 */}
        <View style={styles.questionCard}>
          {renderQuestion()}
        </View>

        {/* 답 / 상세 토글 */}
        {revealed ? (
          <>
            <View style={styles.divider} />
            {renderAnswer()}
          </>
        ) : (
          <TouchableOpacity
            style={styles.revealBtn}
            onPress={() => setRevealed(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="eye-outline" size={18} color={Colors.primary} />
            <Text style={styles.revealText}>탭하여 확인</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* 하단 컨트롤 */}
      <View style={styles.controls}>
        {/* TTS */}
        <TouchableOpacity style={styles.iconBtn} onPress={() => speak(englishWord)}>
          <Ionicons
            name={isSpeaking ? 'volume-high' : 'volume-high-outline'}
            size={24}
            color={isSpeaking ? Colors.primary : Colors.text.secondary}
          />
        </TouchableOpacity>

        {/* 이전 */}
        <TouchableOpacity
          style={[styles.iconBtn, currentIndex === 0 && styles.dimmed]}
          onPress={goPrev}
          disabled={currentIndex === 0}
        >
          <Ionicons
            name="chevron-back"
            size={28}
            color={currentIndex === 0 ? Colors.text.light : Colors.text.primary}
          />
        </TouchableOpacity>

        {/* 상태 버튼 */}
        <TouchableOpacity
          style={[styles.statusBtn, { backgroundColor: STATUS_BADGE[currentStatus] }]}
          onPress={handleStatusCycle}
        >
          <Text style={styles.statusBtnText}>{StatusLabels[currentStatus]}</Text>
        </TouchableOpacity>

        {/* 다음 */}
        <TouchableOpacity
          style={[styles.iconBtn, currentIndex === displayWords.length - 1 && styles.dimmed]}
          onPress={goNext}
          disabled={currentIndex === displayWords.length - 1}
        >
          <Ionicons
            name="chevron-forward"
            size={28}
            color={currentIndex === displayWords.length - 1 ? Colors.text.light : Colors.text.primary}
          />
        </TouchableOpacity>

        {/* 단어 수정으로 이동 */}
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.push(`/word/edit/${currentItem?.id}`)}
        >
          <Ionicons name="pencil-outline" size={22} color={Colors.text.secondary} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: Colors.surface,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
  },
  modeBtnText: {
    fontSize: FontSizes.sm,
    color: Colors.primary,
    fontWeight: '600',
  },
  counter: {
    fontSize: FontSizes.sm,
    color: Colors.text.light,
    fontWeight: '500',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.xl,
  },
  questionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
    marginTop: Spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  mainWord: {
    fontSize: 38,
    fontWeight: '700',
    color: Colors.text.primary,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  chip: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipText: {
    fontSize: FontSizes.lg,
    color: Colors.text.primary,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.md,
  },
  revealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: Spacing.md,
    paddingVertical: 14,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryBg,
  },
  revealText: {
    fontSize: FontSizes.base,
    color: Colors.primary,
    fontWeight: '600',
  },
  answerArea: {
    gap: Spacing.base,
    alignItems: 'center',
  },
  section: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSizes.sm,
    fontWeight: '700',
    color: Colors.text.light,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  notes: {
    fontSize: FontSizes.base,
    color: Colors.text.secondary,
    lineHeight: 22,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    paddingBottom: Spacing.lg,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  iconBtn: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  dimmed: {
    opacity: 0.3,
  },
  statusBtn: {
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: Radius.full,
    minWidth: 90,
    alignItems: 'center',
  },
  statusBtnText: {
    fontSize: FontSizes.base,
    fontWeight: '700',
    color: '#fff',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: FontSizes.lg,
    color: Colors.text.secondary,
  },
});
