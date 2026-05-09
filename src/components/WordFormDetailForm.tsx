/**
 * WordFormDetailForm
 * 단어 형태 변화 입력 폼 (형태 단어 + 뜻 + 예문 포함)
 */
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import { Colors, FontSizes, Radius, Spacing } from '../constants/colors';
import { ExampleSentence, WordFormDetail, WordForms } from '../types';

const FORM_KEYS: { key: keyof WordForms; label: string }[] = [
  { key: 'base', label: '기본형' },
  { key: 'verb', label: '동사형' },
  { key: 'past', label: '과거형' },
  { key: 'pastParticiple', label: '과거분사' },
  { key: 'presentParticiple', label: '현재분사' },
  { key: 'noun', label: '명사형' },
  { key: 'adjective', label: '형용사형' },
  { key: 'adverb', label: '부사형' },
  { key: 'plural', label: '복수형' },
];

interface Props {
  forms: WordForms;
  formDetails: WordFormDetail[];
  onFormsChange: (forms: WordForms) => void;
  onFormDetailsChange: (details: WordFormDetail[]) => void;
}

export default function WordFormDetailForm({
  forms,
  formDetails,
  onFormsChange,
  onFormDetailsChange,
}: Props) {
  // 어떤 formKey가 뜻/예문 입력창을 열고 있는지
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(
    () =>
      new Set(
        formDetails
          .filter((d) => d.meaning.trim() || d.exampleSentences.length > 0)
          .map((d) => d.formKey)
      )
  );

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  // ── 형태 단어 변경
  const handleFormValueChange = (key: string, value: string) => {
    onFormsChange({ ...forms, [key]: value });
  };

  // ── 해당 formKey의 detail 가져오기 (없으면 빈 객체 생성)
  const getOrCreateDetail = (formKey: string): WordFormDetail => {
    return (
      formDetails.find((d) => d.formKey === formKey) ?? {
        id: Crypto.randomUUID(),
        formKey,
        meaning: '',
        exampleSentences: [],
      }
    );
  };

  const updateDetail = (updated: WordFormDetail) => {
    const exists = formDetails.some((d) => d.formKey === updated.formKey);
    if (exists) {
      onFormDetailsChange(
        formDetails.map((d) => (d.formKey === updated.formKey ? updated : d))
      );
    } else {
      onFormDetailsChange([...formDetails, updated]);
    }
  };

  // ── 뜻 변경
  const handleMeaningChange = (formKey: string, meaning: string) => {
    updateDetail({ ...getOrCreateDetail(formKey), meaning });
  };

  // ── 예문 추가
  const addExample = (formKey: string) => {
    const detail = getOrCreateDetail(formKey);
    updateDetail({
      ...detail,
      exampleSentences: [
        ...detail.exampleSentences,
        { id: Crypto.randomUUID(), english: '', korean: '' },
      ],
    });
  };

  // ── 예문 변경
  const updateExample = (
    formKey: string,
    sentenceId: string,
    field: keyof ExampleSentence,
    value: string
  ) => {
    const detail = getOrCreateDetail(formKey);
    updateDetail({
      ...detail,
      exampleSentences: detail.exampleSentences.map((s) =>
        s.id === sentenceId ? { ...s, [field]: value } : s
      ),
    });
  };

  // ── 예문 삭제
  const removeExample = (formKey: string, sentenceId: string) => {
    const detail = getOrCreateDetail(formKey);
    updateDetail({
      ...detail,
      exampleSentences: detail.exampleSentences.filter((s) => s.id !== sentenceId),
    });
  };

  return (
    <View style={styles.container}>
      {FORM_KEYS.map(({ key, label }) => {
        const formValue = (forms as any)[key] ?? '';
        const detail = formDetails.find((d) => d.formKey === key as string);
        const isExpanded = expandedKeys.has(key as string);

        return (
          <View key={key} style={styles.formBlock}>
            {/* 형태 단어 행 */}
            <View style={styles.row}>
              <Text style={styles.keyLabel}>{label}</Text>
              <TextInput
                style={styles.formInput}
                value={formValue}
                onChangeText={(v) => handleFormValueChange(key as string, v)}
                placeholder={label}
                placeholderTextColor={Colors.text.light}
                autoCapitalize="none"
              />
              {/* 뜻/예문 토글 버튼 (형태 단어가 있을 때만 표시) */}
              {formValue.trim() ? (
                <TouchableOpacity
                  style={[styles.toggleBtn, isExpanded && styles.toggleBtnActive]}
                  onPress={() => toggleExpand(key as string)}
                >
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'book-outline'}
                    size={14}
                    color={isExpanded ? Colors.primary : Colors.text.light}
                  />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* 뜻 + 예문 입력 영역 */}
            {isExpanded && formValue.trim() ? (
              <View style={styles.detailBox}>
                {/* 뜻 */}
                <TextInput
                  style={styles.meaningInput}
                  value={detail?.meaning ?? ''}
                  onChangeText={(v) => handleMeaningChange(key as string, v)}
                  placeholder="이 형태의 뜻 (선택)"
                  placeholderTextColor={Colors.text.light}
                  multiline
                />

                {/* 예문 목록 */}
                {(detail?.exampleSentences ?? []).map((s) => (
                  <View key={s.id} style={styles.exampleBlock}>
                    <View style={styles.exampleRow}>
                      <TextInput
                        style={[styles.exampleInput, { flex: 1 }]}
                        value={s.english}
                        onChangeText={(v) =>
                          updateExample(key as string, s.id, 'english', v)
                        }
                        placeholder="영어 예문"
                        placeholderTextColor={Colors.text.light}
                      />
                      <TouchableOpacity
                        onPress={() => removeExample(key as string, s.id)}
                        style={styles.removeBtn}
                      >
                        <Ionicons name="close-circle" size={18} color={Colors.error} />
                      </TouchableOpacity>
                    </View>
                    <TextInput
                      style={styles.exampleInput}
                      value={s.korean}
                      onChangeText={(v) =>
                        updateExample(key as string, s.id, 'korean', v)
                      }
                      placeholder="한국어 해석"
                      placeholderTextColor={Colors.text.light}
                    />
                  </View>
                ))}

                {/* 예문 추가 버튼 */}
                <TouchableOpacity
                  style={styles.addExBtn}
                  onPress={() => addExample(key as string)}
                >
                  <Ionicons name="add" size={14} color={Colors.primary} />
                  <Text style={styles.addExText}>예문 추가</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  formBlock: {
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  keyLabel: {
    fontSize: FontSizes.sm,
    color: Colors.text.secondary,
    width: 68,
    flexShrink: 0,
    fontWeight: '500',
  },
  formInput: {
    flex: 1,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    fontSize: FontSizes.base,
    color: Colors.text.primary,
  },
  toggleBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  toggleBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryBg,
  },
  detailBox: {
    marginLeft: 74,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  meaningInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    fontSize: FontSizes.sm,
    color: Colors.text.primary,
    minHeight: 36,
  },
  exampleBlock: {
    gap: 4,
  },
  exampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  exampleInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    fontSize: FontSizes.sm,
    color: Colors.text.primary,
  },
  removeBtn: {
    padding: 2,
  },
  addExBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    backgroundColor: Colors.primaryBg,
  },
  addExText: {
    fontSize: FontSizes.xs,
    color: Colors.primary,
    fontWeight: '600',
  },
});
