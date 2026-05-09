import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import StatusBadge from '../../src/components/StatusBadge';
import TTSButton from '../../src/components/TTSButton';
import {
  checkSpelling,
  getHint,
  SpellingResult,
} from '../../src/utils/spellingUtils';
import {
  getWordsForSpelling,
  updateMemorizationStatus,
  updateStudyStats,
} from '../../src/database/wordRepository';
import {
  Colors,
  FontSizes,
  Radius,
  Shadow,
  Spacing,
  StatusLabels,
} from '../../src/constants/colors';
import { MemorizationStatus, WordListItem } from '../../src/types';
import { useTTS } from '../../src/hooks/useTTS';
import { useSettings } from '../../src/hooks/useSettings';

export default function SpellingScreen() {
  const { settings } = useSettings();
  const { speak, isSpeaking } = useTTS(settings.ttsRate);

  const [words, setWords] = useState<WordListItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState<SpellingResult | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState<1 | 2 | 3>(1);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionWrong, setSessionWrong] = useState(0);
  const [excludeMemorized, setExcludeMemorized] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const current = words[currentIdx] ?? null;

  // 단어 로드
  const loadWords = useCallback(async () => {
    try {
      const w = await getWordsForSpelling(excludeMemorized);
      setWords(w);
      setCurrentIdx(0);
      resetQuestion();
    } catch (e) {
      console.error(e);
    }
  }, [excludeMemorized]);

  useFocusEffect(
    useCallback(() => {
      loadWords();
    }, [loadWords])
  );

  const resetQuestion = () => {
    setInput('');
    setResult(null);
    setHint(null);
    setHintLevel(1);
  };

  // 정답 확인
  const checkAnswer = async () => {
    if (!current || !input.trim()) return;
    const res = checkSpelling(input, current.word);
    setResult(res);

    await updateStudyStats(current.id, res.isCorrect);
    if (res.isCorrect) {
      setSessionCorrect((n) => n + 1);
    } else {
      setSessionWrong((n) => n + 1);
    }
  };

  // 다음 단어
  const nextWord = () => {
    if (currentIdx < words.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      // 다시 처음부터 섞어서 로드
      loadWords();
    }
    resetQuestion();
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  // 힌트 표시
  const showHint = () => {
    if (!current) return;
    const h = getHint(current.word, hintLevel);
    setHint(h);
    if (hintLevel < 3) setHintLevel((l) => (l + 1) as 1 | 2 | 3);
  };

  // 암기 상태 변경
  const setStatus = async (status: MemorizationStatus) => {
    if (!current) return;
    await updateMemorizationStatus(current.id, status);
    const updated = words.map((w, i) =>
      i === currentIdx ? { ...w, memorizationStatus: status } : w
    );
    setWords(updated);
  };

  if (words.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.empty}>
          <Ionicons name="pencil-outline" size={60} color={Colors.text.light} />
          <Text style={styles.emptyTitle}>연습할 단어가 없습니다</Text>
          <Text style={styles.emptySub}>먼저 단어장에 단어를 추가해 보세요.</Text>
          {excludeMemorized && (
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => setExcludeMemorized(false)}
            >
              <Text style={styles.emptyBtnText}>외운 단어 포함하기</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* 세션 통계 */}
          <View style={styles.statsRow}>
            <View style={[styles.statChip, { backgroundColor: '#E8F5E9' }]}>
              <Ionicons name="checkmark-circle" size={14} color={Colors.status.memorized.badge} />
              <Text style={[styles.statChipText, { color: Colors.status.memorized.text }]}>
                {sessionCorrect}
              </Text>
            </View>
            <View style={[styles.statChip, { backgroundColor: '#FFEBEE' }]}>
              <Ionicons name="close-circle" size={14} color={Colors.status.wrong.badge} />
              <Text style={[styles.statChipText, { color: Colors.status.wrong.text }]}>
                {sessionWrong}
              </Text>
            </View>
            <View style={styles.progressChip}>
              <Text style={styles.progressText}>
                {currentIdx + 1} / {words.length}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.excludeBtn}
              onPress={() => setExcludeMemorized((v) => !v)}
            >
              <Text style={styles.excludeBtnText}>
                {excludeMemorized ? '전체' : '미완성만'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 문제 카드 */}
          {current && (
            <View style={styles.questionCard}>
              {/* 한국어 뜻 표시 */}
              <View style={styles.clueBg}>
                {current.firstKoreanMeaning ? (
                  <Text style={styles.clueKor}>{current.firstKoreanMeaning}</Text>
                ) : (
                  <Text style={styles.clueKor}>뜻 없음</Text>
                )}
              </View>

              {/* TTS 버튼 (뜻 듣기) */}
              <TouchableOpacity
                style={styles.listenBtn}
                onPress={() => speak(current.word)}
              >
                <Ionicons name="volume-high" size={18} color={Colors.primary} />
                <Text style={styles.listenBtnText}>단어 듣기</Text>
              </TouchableOpacity>

              {/* 힌트 */}
              {hint && (
                <View style={styles.hintBox}>
                  <Text style={styles.hintLabel}>힌트</Text>
                  <Text style={styles.hintText}>{hint}</Text>
                </View>
              )}
            </View>
          )}

          {/* 입력 */}
          <View style={styles.inputWrap}>
            <TextInput
              ref={inputRef}
              style={[
                styles.spellingInput,
                result &&
                  (result.isCorrect
                    ? styles.spellingInputCorrect
                    : styles.spellingInputWrong),
              ]}
              value={input}
              onChangeText={setInput}
              placeholder="스펠링을 입력하세요"
              placeholderTextColor={Colors.text.light}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!result}
              onSubmitEditing={result ? nextWord : checkAnswer}
              returnKeyType={result ? 'next' : 'done'}
            />
          </View>

          {/* 결과 표시 */}
          {result && (
            <View
              style={[
                styles.resultCard,
                result.isCorrect ? styles.resultCorrect : styles.resultWrong,
              ]}
            >
              <View style={styles.resultHeader}>
                <Ionicons
                  name={result.isCorrect ? 'checkmark-circle' : 'close-circle'}
                  size={24}
                  color={result.isCorrect ? Colors.status.memorized.badge : Colors.status.wrong.badge}
                />
                <Text
                  style={[
                    styles.resultTitle,
                    { color: result.isCorrect ? Colors.status.memorized.text : Colors.status.wrong.text },
                  ]}
                >
                  {result.isCorrect ? '정답! 🎉' : `오답 (점수: ${result.score}점)`}
                </Text>
              </View>

              {!result.isCorrect && current && (
                <>
                  <Text style={styles.correctWordLabel}>정답:</Text>
                  <View style={styles.diffRow}>
                    {result.diffs.map((d, i) => (
                      <Text
                        key={i}
                        style={[
                          styles.diffChar,
                          {
                            color:
                              d.status === 'correct'
                                ? Colors.spelling.correct
                                : d.status === 'missing'
                                ? Colors.spelling.missing
                                : d.status === 'extra'
                                ? Colors.spelling.extra
                                : Colors.spelling.wrong,
                            textDecorationLine:
                              d.status === 'extra' ? 'line-through' : 'none',
                          },
                        ]}
                      >
                        {d.status === 'missing' ? d.correctChar : d.char}
                      </Text>
                    ))}
                  </View>
                  <Text style={styles.correctWord}>{current.word}</Text>
                </>
              )}

              {/* 상태 저장 버튼 */}
              <View style={styles.statusBtns}>
                {(['memorized', 'confused', 'wrong'] as MemorizationStatus[]).map(
                  (s) => (
                    <TouchableOpacity
                      key={s}
                      style={[
                        styles.statusBtn,
                        { backgroundColor: Colors.status[s].bg, borderColor: Colors.status[s].border },
                        current?.memorizationStatus === s && styles.statusBtnActive,
                      ]}
                      onPress={() => setStatus(s)}
                    >
                      <Text style={[styles.statusBtnText, { color: Colors.status[s].text }]}>
                        {StatusLabels[s]}
                      </Text>
                    </TouchableOpacity>
                  )
                )}
              </View>
            </View>
          )}

          {/* 하단 액션 버튼 */}
          <View style={styles.actions}>
            {!result ? (
              <>
                <TouchableOpacity style={styles.hintActionBtn} onPress={showHint}>
                  <Ionicons name="bulb-outline" size={18} color={Colors.warning} />
                  <Text style={styles.hintActionText}>힌트</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.checkBtn, !input.trim() && styles.checkBtnDisabled]}
                  onPress={checkAnswer}
                  disabled={!input.trim()}
                >
                  <Text style={styles.checkBtnText}>정답 확인</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity style={styles.nextBtn} onPress={nextWord}>
                <Text style={styles.nextBtnText}>다음 단어</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  kav: { flex: 1 },
  scroll: { flex: 1 },
  content: {
    padding: Spacing.base,
    paddingBottom: 40,
    gap: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  statChipText: {
    fontSize: FontSizes.sm,
    fontWeight: '700',
  },
  progressChip: {
    flex: 1,
    alignItems: 'center',
  },
  progressText: {
    fontSize: FontSizes.sm,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  excludeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  excludeBtnText: {
    fontSize: FontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  questionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    ...Shadow.md,
    gap: Spacing.sm,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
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
  clueBg: {
    backgroundColor: Colors.primaryBg,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 4,
  },
  clueKor: {
    fontSize: FontSizes.xl,
    fontWeight: '700',
    color: Colors.text.primary,
    textAlign: 'center',
  },
  clueEng: {
    fontSize: FontSizes.base,
    color: Colors.text.secondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  cluePos: {
    fontSize: FontSizes.sm,
    color: Colors.text.light,
    textAlign: 'center',
    marginTop: 2,
  },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
  },
  listenBtnText: {
    fontSize: FontSizes.sm,
    color: Colors.primary,
    fontWeight: '600',
  },
  hintBox: {
    backgroundColor: '#FFF9C4',
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  hintLabel: {
    fontSize: FontSizes.xs,
    fontWeight: '700',
    color: '#F57F17',
  },
  hintText: {
    fontSize: FontSizes.base,
    color: '#5D4037',
    fontWeight: '600',
    letterSpacing: 2,
  },
  inputWrap: {},
  spellingInput: {
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    fontSize: FontSizes.xl,
    color: Colors.text.primary,
    textAlign: 'center',
    fontWeight: '600',
    letterSpacing: 2,
  },
  spellingInputCorrect: {
    borderColor: Colors.spelling.correct,
    backgroundColor: '#F1F8E9',
  },
  spellingInputWrong: {
    borderColor: Colors.spelling.wrong,
    backgroundColor: '#FFEBEE',
  },
  resultCard: {
    borderRadius: Radius.lg,
    padding: Spacing.base,
    gap: 10,
    borderWidth: 1,
  },
  resultCorrect: {
    backgroundColor: '#F1F8E9',
    borderColor: Colors.spelling.correct,
  },
  resultWrong: {
    backgroundColor: '#FFEBEE',
    borderColor: Colors.spelling.wrong,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resultTitle: {
    fontSize: FontSizes.lg,
    fontWeight: '700',
  },
  correctWordLabel: {
    fontSize: FontSizes.sm,
    color: Colors.text.secondary,
  },
  diffRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  diffChar: {
    fontSize: FontSizes.xxl,
    fontWeight: '800',
    letterSpacing: 1,
  },
  correctWord: {
    fontSize: FontSizes.xl,
    fontWeight: '700',
    color: Colors.text.primary,
    letterSpacing: 1,
  },
  statusBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  statusBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  statusBtnActive: {
    opacity: 1,
    borderWidth: 2,
  },
  statusBtnText: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  hintActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.warning,
    backgroundColor: '#FFF8E1',
  },
  hintActionText: {
    fontSize: FontSizes.base,
    color: Colors.warning,
    fontWeight: '600',
  },
  checkBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  checkBtnDisabled: {
    backgroundColor: Colors.border,
  },
  checkBtnText: {
    fontSize: FontSizes.base,
    color: '#fff',
    fontWeight: '700',
  },
  nextBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  nextBtnText: {
    fontSize: FontSizes.base,
    color: '#fff',
    fontWeight: '700',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: Spacing.xl,
  },
  emptyTitle: {
    fontSize: FontSizes.lg,
    fontWeight: '700',
    color: Colors.text.secondary,
  },
  emptySub: {
    fontSize: FontSizes.base,
    color: Colors.text.light,
    textAlign: 'center',
  },
  emptyBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  emptyBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: FontSizes.base,
  },
});
