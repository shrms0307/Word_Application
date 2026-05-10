import React, { useEffect, useState } from 'react';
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
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import { SafeAreaView } from 'react-native-safe-area-context';
import MeaningForm from '../../../src/components/MeaningForm';
import WordFormDetailForm from '../../../src/components/WordFormDetailForm';
import {
  getWord,
  updateWord,
  wordExists,
} from '../../../src/database/wordRepository';
import {
  Colors,
  FontSizes,
  Radius,
  Shadow,
  Spacing,
  StatusLabels,
} from '../../../src/constants/colors';
import { useTheme } from '../../../src/context/ThemeContext';
import {
  MemorizationStatus,
  WordEntry,
  WordFormDetail,
  WordForms,
  WordMeaning,
} from '../../../src/types';

export default function EditWordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();

  const [loadingWord, setLoadingWord] = useState(true);
  const [word, setWord] = useState('');
  const [pronunciation, setPronunciation] = useState('');
  const [meanings, setMeanings] = useState<WordMeaning[]>([]);
  const [forms, setForms] = useState<WordForms>({});
  const [formDetails, setFormDetails] = useState<WordFormDetail[]>([]);
  const [synonymInput, setSynonymInput] = useState('');
  const [synonyms, setSynonyms] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<MemorizationStatus>('notStarted');
  const [saving, setSaving] = useState(false);
  const [showForms, setShowForms] = useState(false);

  // ── 기존 단어 데이터 로드
  useEffect(() => {
    (async () => {
      if (!id) return;
      try {
        const existing = await getWord(id);
        if (!existing) {
          Alert.alert('오류', '단어를 찾을 수 없습니다.', [
            { text: '확인', onPress: () => router.back() },
          ]);
          return;
        }
        setWord(existing.word);
        setPronunciation(existing.pronunciation ?? '');
        setMeanings(
          existing.meanings.length > 0
            ? existing.meanings
            : [
                {
                  id: Crypto.randomUUID(),
                  partOfSpeech: '',
                  koreanMeaning: '',
                  englishMeaning: '',
                  exampleSentences: [],
                  sortOrder: 0,
                },
              ]
        );
        setForms(existing.forms ?? {});
        setFormDetails(existing.formDetails ?? []);
        setSynonyms(existing.synonyms ?? []);
        setNotes(existing.notes ?? '');
        setStatus(existing.memorizationStatus);
        // 형태 변화가 있으면 섹션 펼쳐두기
        const hasForms = Object.values(existing.forms ?? {}).some(
          (v) => v && (typeof v === 'string' ? v.trim() : (v as string[]).length > 0)
        );
        if (hasForms) setShowForms(true);
      } catch (e) {
        console.error(e);
        Alert.alert('오류', '데이터 로드에 실패했습니다.', [
          { text: '확인', onPress: () => router.back() },
        ]);
      } finally {
        setLoadingWord(false);
      }
    })();
  }, [id]);

  // ── 동의어 추가/제거
  const addSynonym = () => {
    const trimmed = synonymInput.trim();
    if (!trimmed || synonyms.includes(trimmed)) {
      setSynonymInput('');
      return;
    }
    setSynonyms([...synonyms, trimmed]);
    setSynonymInput('');
  };

  const removeSynonym = (s: string) =>
    setSynonyms(synonyms.filter((x) => x !== s));

  // ── 저장
  const handleSave = async () => {
    if (!id) return;
    const trimmedWord = word.trim();
    if (!trimmedWord) {
      Alert.alert('입력 오류', '단어를 입력해 주세요.');
      return;
    }

    const hasAnyMeaning = meanings.some(
      (m) => m.koreanMeaning.trim() || m.englishMeaning.trim()
    );
    if (!hasAnyMeaning) {
      Alert.alert('입력 오류', '뜻을 최소 하나 이상 입력해 주세요.');
      return;
    }

    setSaving(true);
    try {
      // 단어명 변경 시 중복 확인
      const exists = await wordExists(trimmedWord, id);
      if (exists) {
        Alert.alert(
          '중복 단어',
          `"${trimmedWord}" 단어가 이미 등록되어 있습니다.`,
          [{ text: '확인', onPress: () => setSaving(false) }]
        );
        return;
      }
      await doSave(id, trimmedWord);
    } catch (e) {
      Alert.alert('오류', '단어 수정에 실패했습니다.');
      setSaving(false);
    }
  };

  const doSave = async (wordId: string, trimmedWord: string) => {
    try {
      await updateWord(wordId, {
        word: trimmedWord,
        pronunciation: pronunciation.trim() || undefined,
        meanings: meanings.filter(
          (m) => m.koreanMeaning.trim() || m.englishMeaning.trim()
        ),
        forms,
        formDetails,
        synonyms,
        notes,
        memorizationStatus: status,
      });
      router.back();
    } catch (e) {
      Alert.alert('오류', '단어 수정에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  if (loadingWord) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
            <FieldLabel label="단어 *" theme={theme} />
            <TextInput
              style={[styles.inputLarge, { backgroundColor: theme.background, borderColor: theme.primary, color: theme.text.primary }]}
              value={word}
              onChangeText={setWord}
              placeholder="영어 단어 입력"
              placeholderTextColor={theme.text.light}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
            <FieldLabel label="발음 기호" theme={theme} />
            <TextInput
              style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text.primary }]}
              value={pronunciation}
              onChangeText={setPronunciation}
              placeholder="예: rʌn"
              placeholderTextColor={theme.text.light}
            />
          </View>
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
            <FieldLabel label="의미 *" theme={theme} />
            <MeaningForm meanings={meanings} onChange={setMeanings} />
          </View>
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
            <TouchableOpacity style={styles.toggleHeader} onPress={() => setShowForms((v) => !v)}>
              <Ionicons name="git-branch-outline" size={18} color={theme.primary} />
              <Text style={[styles.toggleHeaderText, { color: theme.text.primary }]}>단어 형태 변화</Text>
              <Ionicons name={showForms ? 'chevron-up' : 'chevron-down'} size={18} color={theme.text.light} />
            </TouchableOpacity>
            {showForms && (
              <WordFormDetailForm
                forms={forms}
                formDetails={formDetails}
                onFormsChange={setForms}
                onFormDetailsChange={setFormDetails}
              />
            )}
          </View>
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
            <FieldLabel label="동의어 / 유의어" theme={theme} />
            <View style={styles.synonymInputRow}>
              <TextInput
                style={[styles.input, { flex: 1, backgroundColor: theme.background, borderColor: theme.border, color: theme.text.primary }]}
                value={synonymInput}
                onChangeText={setSynonymInput}
                placeholder="동의어 입력 후 추가"
                placeholderTextColor={theme.text.light}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={addSynonym}
              />
              <TouchableOpacity style={[styles.addBtn, { backgroundColor: theme.primary }]} onPress={addSynonym}>
                <Ionicons name="add" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            {synonyms.length > 0 && (
              <View style={styles.tagRow}>
                {synonyms.map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.tag, { backgroundColor: theme.primaryBg, borderColor: theme.primaryLight }]}
                    onPress={() => removeSynonym(s)}
                  >
                    <Text style={[styles.tagText, { color: theme.primary }]}>{s}</Text>
                    <Ionicons name="close" size={12} color={theme.primary} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
            <FieldLabel label="메모" theme={theme} />
            <TextInput
              style={[styles.input, styles.textarea, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text.primary }]}
              value={notes}
              onChangeText={setNotes}
              placeholder="단어에 대한 메모를 입력하세요"
              placeholderTextColor={theme.text.light}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
            <FieldLabel label="암기 상태" theme={theme} />
            <View style={styles.statusRow}>
              {(['notStarted', 'memorized', 'confused', 'wrong'] as MemorizationStatus[]).map(
                (s) => (
                  <TouchableOpacity
                    key={s}
                    style={[
                      styles.statusBtn,
                      { backgroundColor: Colors.status[s].bg, borderColor: Colors.status[s].border },
                      status === s && styles.statusBtnActive,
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
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: theme.primary }, saving && { backgroundColor: theme.text.light }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={styles.saveBtnText}>
              {saving ? '저장 중...' : '수정 완료'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function FieldLabel({ label, theme }: { label: string; theme: any }) {
  return <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>{label}</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  kav: { flex: 1 },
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
  section: {
    borderRadius: Radius.lg,
    padding: Spacing.base,
    borderWidth: 1,
    ...Shadow.sm,
    gap: 8,
  },
  fieldLabel: {
    fontSize: FontSizes.sm,
    fontWeight: '700',
    marginBottom: 2,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: FontSizes.base,
  },
  inputLarge: {
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    fontSize: FontSizes.xl,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  textarea: {
    minHeight: 96,
    paddingTop: Spacing.md,
  },
  toggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toggleHeaderText: {
    flex: 1,
    fontSize: FontSizes.base,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  formsGrid: {
    gap: 8,
  },
  formFieldWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  formFieldLabel: {
    fontSize: FontSizes.sm,
    color: Colors.text.secondary,
    width: 72,
    flexShrink: 0,
    fontWeight: '500',
  },
  formFieldInput: {
    flex: 1,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    fontSize: FontSizes.base,
    color: Colors.text.primary,
  },
  synonymInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addBtn: {
    width: 44,
    height: 44,
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryBg,
    borderColor: Colors.primaryLight,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: FontSizes.sm,
    color: Colors.primary,
    fontWeight: '500',
  },
  statusRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  statusBtn: {
    flex: 1,
    minWidth: '22%',
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  statusBtnActive: {
    borderWidth: 2,
  },
  statusBtnText: {
    fontSize: FontSizes.xs,
    fontWeight: '700',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.base,
    ...Shadow.md,
  },
  saveBtnText: {
    fontSize: FontSizes.md,
    color: '#fff',
    fontWeight: '700',
  },
});
