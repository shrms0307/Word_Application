import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FontSizes, Radius, Spacing } from '../constants/colors';
import { WordFormDetail, WordForms } from '../types';

const FORM_LABELS: { key: keyof WordForms; label: string }[] = [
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
  formDetails?: WordFormDetail[];
}

export default function WordFormsSection({ forms, formDetails = [] }: Props) {
  const rows = FORM_LABELS.filter(
    ({ key }) => forms[key] && (forms[key] as string).trim() !== ''
  );
  const otherForms = (forms.otherForms ?? []).filter((f) => f.trim());

  if (rows.length === 0 && otherForms.length === 0) return null;

  const detailMap = new Map(formDetails.map((d) => [d.formKey, d]));

  return (
    <View style={styles.container}>
      {rows.map(({ key, label }) => {
        const detail = detailMap.get(key as string);
        return (
          <View key={key} style={styles.formBlock}>
            {/* 형태 단어 행 */}
            <View style={styles.row}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.value}>{forms[key] as string}</Text>
            </View>
            {/* 뜻 */}
            {detail?.meaning ? (
              <Text style={styles.meaning}>{detail.meaning}</Text>
            ) : null}
            {/* 예문 */}
            {detail?.exampleSentences.map((s, i) => (
              <View key={s.id ?? i} style={styles.exampleBox}>
                {s.english ? (
                  <Text style={styles.exampleEn}>
                    <Text style={styles.exLabel}>EX </Text>
                    {s.english}
                  </Text>
                ) : null}
                {s.korean ? (
                  <Text style={styles.exampleKo}>{s.korean}</Text>
                ) : null}
              </View>
            ))}
          </View>
        );
      })}
      {otherForms.length > 0 && (
        <View style={styles.row}>
          <Text style={styles.label}>기타</Text>
          <Text style={styles.value}>{otherForms.join(', ')}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 10,
  },
  formBlock: {
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: FontSizes.sm,
    color: Colors.text.light,
    width: 72,
    flexShrink: 0,
  },
  value: {
    fontSize: FontSizes.base,
    color: Colors.text.primary,
    fontWeight: '600',
    flex: 1,
  },
  meaning: {
    fontSize: FontSizes.sm,
    color: Colors.text.secondary,
    marginLeft: 80,
    lineHeight: 20,
  },
  exampleBox: {
    marginLeft: 80,
    marginTop: 2,
    gap: 1,
  },
  exLabel: {
    fontSize: FontSizes.xs,
    fontWeight: '700',
    color: Colors.primary,
  },
  exampleEn: {
    fontSize: FontSizes.sm,
    color: Colors.text.primary,
    lineHeight: 20,
  },
  exampleKo: {
    fontSize: FontSizes.xs,
    color: Colors.text.secondary,
    lineHeight: 18,
  },
});
