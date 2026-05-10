import React, { useState } from 'react';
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
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import { SafeAreaView } from 'react-native-safe-area-context';
import MeaningForm from '../../src/components/MeaningForm';
import WordFormDetailForm from '../../src/components/WordFormDetailForm';
import { createWord, wordExists } from '../../src/database/wordRepository';
import {
  Colors,
  FontSizes,
  Radius,
  Shadow,
  Spacing,
  StatusLabels,
} from '../../src/constants/colors';
import { useTheme } from '../../src/context/ThemeContext';
import {
  MemorizationStatus,
  WordFormDetail,
  WordForms,
  WordMeaning,
} from '../../src/types';

export default function AddWordScreen() {
  const { theme } = useTheme();
  const [word, setWord] = useState('');
  const [pronunciation, setPronunciation] = useState('');
  const [meanings, setMeanings] = useState<WordMeaning[]>([
    {
      id: Crypto.randomUUID(),
      partOfSpeech: '',
      koreanMeaning: '',
      englishMeaning: '',
      exampleSentences: [],
      sortOrder: 0,
    },
  ]);
  const [forms, setForms] = useState<WordForms>({});
  const [formDetails, setFormDetails] = useState<WordFormDetail[]>([]);
  const [synonymInput, setSynonymInput] = useState('');
  const [synonyms, setSynonyms] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<MemorizationStatus>('notStarted');
  const [saving, setSaving] = useState(false);
  const [showForms, setShowForms] = useState(false);

  // 동의어 추가
  const addSynonym = () => {
    const trimmed = synonymInput.trim();
    if (!trimmed) return;
    if (synonyms.includes(trimmed)) {
      setSynonymInput('');
      return;
    }
    setSynonyms([...synonyms, trimmed]);
    setSynonymInput('');
  };

  const removeSynonym = (s: string) =>
    setSynonyms(synonyms.filter((x) => x !== s));

  // 단어 저장
  const handleSave = async () => {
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
      // 중복 확인
      const exists = await wordExists(trimmedWord);
      if (exists) {
        Alert.alert(
          '중복 단어',
          `"${trimmedWord}" 단어가 이미 등록되어 있습니다. 계속 추가하시겠습니까?`,
          [
            { text: '취소', style: 'cancel', onPress: () => setSaving(false) },
            { text: '추가', onPress: () => saveWord(trimmedWord) },
          ]
        );
        return;
      }
      await saveWord(trimmedWord);
    } catch (e) {
      Alert.alert('오류', '단어 저장에 실패했습니다.');
      setSaving(false);
    }
  };

  const saveWord = async (trimmedWord: string) => {
    try {
      const id = await createWord({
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
      router.replace(`/word/${id}`);
    } catch (e) {
      Alert.alert('오류', '단어 저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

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
          {/* 단어 입력 */}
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

          {/* 단어 발음 */}
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
            <FieldLabel label="발음 기호" theme={theme} />
            <TextInput
              style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text.primary }]}
              value={pronunciation}
              onChangeText={setPronunciation}
              placeholder="예) /rʌn/"
              placeholderTextColor={theme.text.light}
            />
          </View>

          {/* 단어 뜻 */}
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
            <FieldLabel label="뜻 *" theme={theme} />
            <MeaningForm meanings={meanings} onChange={setMeanings} />
          </View>

          {/* 단어 형태 변화 */}
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
            <TouchableOpacity
              style={styles.toggleHeader}
              onPress={() => setShowForms((v) => !v)}
            >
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

          {/* 단어 동의어 */}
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

          {/* 단어 메모 */}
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

          {/* 단어 암기 상태 */}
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

          {/* 단어 저장 버튼 */}
          <TouchableOpacity
            style={[styles.saveBtn, saving && { backgroundColor: theme.text.light }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={styles.saveBtnText}>
              {saving ? '저장 중...' : '단어 저장'}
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
  },
  formsGrid: { gap: 8 },
  formFieldWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  formFieldLabel: {
    fontSize: FontSizes.sm,
    width: 72,
    flexShrink: 0,
    fontWeight: '500',
  },
  formFieldInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    fontSize: FontSizes.base,
  },
  synonymInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addBtn: {
    width: 44,
    height: 44,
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
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: FontSizes.sm,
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
  statusBtnActive: { borderWidth: 2 },
  statusBtnText: {
    fontSize: FontSizes.xs,
    fontWeight: '700',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.base,
    ...Shadow.md,
  },
  saveBtnText: {
    fontSize: FontSizes.base,
    color: '#fff',
    fontWeight: '700',
  },
});
