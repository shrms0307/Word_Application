import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import {
  Colors,
  FontSizes,
  PartOfSpeechList,
  Radius,
  Spacing,
} from '../constants/colors';
import { useTheme } from '../context/ThemeContext';
import { ExampleSentence, WordMeaning } from '../types';

interface Props {
  meanings: WordMeaning[];
  onChange: (meanings: WordMeaning[]) => void;
}

export default function MeaningForm({ meanings, onChange }: Props) {
  const { theme } = useTheme();

  // ── 의미 추가
  const addMeaning = () => {
    const newMeaning: WordMeaning = {
      id: Crypto.randomUUID(),
      partOfSpeech: '',
      koreanMeaning: '',
      englishMeaning: '',
      exampleSentences: [],
      sortOrder: meanings.length,
    };
    onChange([...meanings, newMeaning]);
  };

  // ── 의미 삭제
  const removeMeaning = (id: string) => {
    onChange(meanings.filter((m) => m.id !== id));
  };

  // ── 의미 필드 변경
  const updateMeaning = (id: string, field: keyof WordMeaning, value: any) => {
    onChange(
      meanings.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  // ── 예문 추가
  const addSentence = (meaningId: string) => {
    const newSentence: ExampleSentence = {
      id: Crypto.randomUUID(),
      english: '',
      korean: '',
    };
    onChange(
      meanings.map((m) =>
        m.id === meaningId
          ? { ...m, exampleSentences: [...m.exampleSentences, newSentence] }
          : m
      )
    );
  };

  // ── 예문 삭제
  const removeSentence = (meaningId: string, sentenceId: string) => {
    onChange(
      meanings.map((m) =>
        m.id === meaningId
          ? {
              ...m,
              exampleSentences: m.exampleSentences.filter(
                (s) => s.id !== sentenceId
              ),
            }
          : m
      )
    );
  };

  // ── 예문 변경
  const updateSentence = (
    meaningId: string,
    sentenceId: string,
    field: keyof ExampleSentence,
    value: string
  ) => {
    onChange(
      meanings.map((m) =>
        m.id === meaningId
          ? {
              ...m,
              exampleSentences: m.exampleSentences.map((s) =>
                s.id === sentenceId ? { ...s, [field]: value } : s
              ),
            }
          : m
      )
    );
  };

  return (
    <View>
      {meanings.map((meaning, idx) => (
        <View key={meaning.id} style={[styles.meaningBlock, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
          {/* 헤더 */}
          <View style={styles.meaningHeader}>
            <View style={[styles.indexBadge, { backgroundColor: theme.primary }]}>
              <Text style={styles.indexText}>{idx + 1}</Text>
            </View>
            <Text style={[styles.meaningTitle, { color: theme.text.primary }]}>의미 {idx + 1}</Text>
            <TouchableOpacity
              onPress={() => removeMeaning(meaning.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close-circle" size={20} color={Colors.error} />
            </TouchableOpacity>
          </View>

          {/* 품사 선택 */}
          <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>품사</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.posPicker}
            contentContainerStyle={styles.posPickerContent}
          >
            {PartOfSpeechList.map((p) => (
              <TouchableOpacity
                key={p.key}
                style={[
                  styles.posChip,
                  { borderColor: theme.border, backgroundColor: theme.surface },
                  meaning.partOfSpeech === p.key && styles.posChipActive,
                  meaning.partOfSpeech === p.key && { backgroundColor: theme.primary, borderColor: theme.primary },
                ]}
                onPress={() => updateMeaning(meaning.id, 'partOfSpeech', p.key)}
              >
                <Text
                  style={[
                    styles.posChipText,
                    { color: theme.text.secondary },
                    meaning.partOfSpeech === p.key && styles.posChipTextActive,
                  ]}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* 한국어 뜻 */}
          <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>한국어 뜻</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text.primary }]}
            value={meaning.koreanMeaning}
            onChangeText={(v) => updateMeaning(meaning.id, 'koreanMeaning', v)}
            placeholder="예: 달리다, 운영하다"
            placeholderTextColor={theme.text.light}
          />

          {/* 영어 뜻 */}
          <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>영어 뜻</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text.primary }]}
            value={meaning.englishMeaning}
            onChangeText={(v) => updateMeaning(meaning.id, 'englishMeaning', v)}
            placeholder="예: to move quickly on foot"
            placeholderTextColor={theme.text.light}
          />

          {/* 예문 */}
          {meaning.exampleSentences.map((s) => (
            <View key={s.id} style={[styles.sentenceBlock, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
              <View style={styles.sentenceHeader}>
                <Ionicons
                  name="chatbubble-outline"
                  size={14}
                  color={theme.primary}
                />
                <Text style={[styles.sentenceTitle, { color: theme.primary }]}>예문</Text>
                <TouchableOpacity
                  onPress={() => removeSentence(meaning.id, s.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={16} color={Colors.error} />
                </TouchableOpacity>
              </View>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text.primary }]}
                value={s.english}
                onChangeText={(v) =>
                  updateSentence(meaning.id, s.id, 'english', v)
                }
                placeholder="영어 예문"
                placeholderTextColor={theme.text.light}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text.primary }]}
                value={s.korean}
                onChangeText={(v) =>
                  updateSentence(meaning.id, s.id, 'korean', v)
                }
                placeholder="한국어 해석"
                placeholderTextColor={theme.text.light}
              />
            </View>
          ))}

          {/* 예문 추가 버튼 */}
          <TouchableOpacity
            style={styles.addSubBtn}
            onPress={() => addSentence(meaning.id)}
          >
            <Ionicons name="add-circle-outline" size={16} color={theme.primary} />
            <Text style={[styles.addSubBtnText, { color: theme.primary }]}>예문 추가</Text>
          </TouchableOpacity>
        </View>
      ))}

      {/* 의미 추가 버튼 */}
      <TouchableOpacity style={[styles.addMeaningBtn, { borderColor: theme.primary }]} onPress={addMeaning}>
        <Ionicons name="add-circle" size={18} color={theme.primary} />
        <Text style={[styles.addMeaningText, { color: theme.primary }]}>뜻 추가</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  meaningBlock: {
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
  },
  meaningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.sm,
  },
  indexBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  meaningTitle: {
    flex: 1,
    fontSize: FontSizes.base,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
    marginBottom: 4,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: FontSizes.base,
    marginBottom: 4,
  },
  posPicker: {
    marginBottom: 4,
  },
  posPickerContent: {
    gap: 6,
    paddingVertical: 4,
  },
  posChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  posChipActive: {},
  posChipText: {
    fontSize: FontSizes.xs,
    fontWeight: '500',
  },
  posChipTextActive: {
    color: '#fff',
  },
  sentenceBlock: {
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginTop: 8,
    borderWidth: 1,
  },
  sentenceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  sentenceTitle: {
    flex: 1,
    fontSize: FontSizes.sm,
    fontWeight: '600',
  },
  addSubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  addSubBtnText: {
    fontSize: FontSizes.sm,
    fontWeight: '500',
  },
  addMeaningBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    marginTop: 4,
  },
  addMeaningText: {
    fontSize: FontSizes.base,
    fontWeight: '600',
  },
});
