import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TTSButton from './TTSButton';
import {
  Colors,
  FontSizes,
  PartOfSpeechLabels,
  Radius,
  Shadow,
  Spacing,
} from '../constants/colors';
import { MeaningDisplayMode, WordMeaning } from '../types';
import { useTTS } from '../hooks/useTTS';
import { useTheme } from '../context/ThemeContext';

interface Props {
  meanings: WordMeaning[];
  displayMode: MeaningDisplayMode;
  ttsRate?: number;
}

export default function MeaningSection({
  meanings,
  displayMode,
  ttsRate = 0.85,
}: Props) {
  const { speak, isSpeaking } = useTTS(ttsRate);

  return (
    <View style={styles.container}>
      {meanings.map((meaning, idx) => (
        <MeaningItem
          key={meaning.id}
          meaning={meaning}
          index={idx + 1}
          displayMode={displayMode}
          onSpeak={speak}
          isSpeaking={isSpeaking}
        />
      ))}
    </View>
  );
}

// ──────────────────────────────────────────────
// 개별 의미 항목
// ──────────────────────────────────────────────
interface ItemProps {
  meaning: WordMeaning;
  index: number;
  displayMode: MeaningDisplayMode;
  onSpeak: (text: string, lang: string) => void;
  isSpeaking: boolean;
}

function MeaningItem({ meaning, index, displayMode, onSpeak, isSpeaking }: ItemProps) {
  const { theme } = useTheme();

  const posLabel = meaning.partOfSpeech
    ? (PartOfSpeechLabels[meaning.partOfSpeech] ?? meaning.partOfSpeech)
    : null;

  const posColor =
    (Colors.pos as Record<string, string>)[meaning.partOfSpeech] ??
    theme.text.secondary;

  return (
    <View style={[styles.meaningCard, {
      backgroundColor: theme.surface,
      borderLeftColor: theme.primaryLight,
      borderColor: theme.borderLight,
    }]}>
      {/* 번호 + 품사 */}
      <View style={styles.meaningHeader}>
        <View style={[styles.indexBadge, { backgroundColor: theme.primary }]}>
          <Text style={styles.indexText}>{index}</Text>
        </View>
        {posLabel && (
          <Text style={[styles.pos, { color: posColor }]}>{posLabel}</Text>
        )}
      </View>

      {/* 뜻 표시 */}
      {(displayMode === 'korean' || displayMode === 'both') &&
        meaning.koreanMeaning ? (
          <View style={styles.meaningRow}>
            <Text style={styles.korLabel}>한</Text>
            <Text style={[styles.korMeaning, { color: theme.text.primary }]}>{meaning.koreanMeaning}</Text>
          </View>
        ) : null}

      {(displayMode === 'english' || displayMode === 'both') &&
        meaning.englishMeaning ? (
          <View style={styles.meaningRow}>
            <Text style={[styles.engLabel, { backgroundColor: theme.primary }]}>EX</Text>
            <Text style={[styles.engMeaning, { color: theme.text.secondary }]}>{meaning.englishMeaning}</Text>
            <TTSButton
              text={meaning.englishMeaning}
              onPress={onSpeak}
              isSpeaking={isSpeaking}
              size={16}
              style={styles.ttsBtnInline}
            />
          </View>
        ) : null}

      {/* 예문 */}
      {meaning.exampleSentences.length > 0 && (
        <View style={styles.sentencesWrap}>
          {meaning.exampleSentences.map((s) => (
            <View key={s.id} style={[styles.sentenceCard, { backgroundColor: theme.surfaceAlt }]}>
              <View style={styles.sentenceRow}>
                <Ionicons
                  name="chatbubble-outline"
                  size={12}
                  color={theme.primary}
                  style={styles.sentenceIcon}
                />
                <Text style={[styles.sentenceEng, { color: theme.text.primary }]} numberOfLines={3}>
                  {s.english}
                </Text>
                <TTSButton
                  text={s.english}
                  onPress={onSpeak}
                  isSpeaking={isSpeaking}
                  size={14}
                  style={styles.ttsBtnInline}
                />
              </View>
              {s.korean ? (
                <Text style={[styles.sentenceKor, { color: theme.text.secondary }]}>{s.korean}</Text>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  meaningCard: {
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderLeftWidth: 3,
    ...Shadow.sm,
    borderWidth: 1,
  },
  meaningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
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
  pos: {
    fontSize: FontSizes.xs,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  meaningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
    gap: 6,
  },
  korLabel: {
    fontSize: FontSizes.xs,
    fontWeight: '700',
    color: '#fff',
    backgroundColor: '#E91E63',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 1,
    flexShrink: 0,
  },
  engLabel: {
    fontSize: FontSizes.xs,
    fontWeight: '700',
    color: '#fff',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 1,
    flexShrink: 0,
  },
  korMeaning: {
    fontSize: FontSizes.base,
    fontWeight: '500',
    flex: 1,
    lineHeight: 22,
  },
  engMeaning: {
    fontSize: FontSizes.sm,
    flex: 1,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  ttsBtnInline: {
    marginLeft: 4,
  },
  sentencesWrap: {
    marginTop: 8,
    gap: 6,
  },
  sentenceCard: {
    borderRadius: Radius.sm,
    padding: Spacing.sm,
  },
  sentenceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
  },
  sentenceIcon: {
    marginTop: 3,
    flexShrink: 0,
  },
  sentenceEng: {
    flex: 1,
    fontSize: FontSizes.sm,
    lineHeight: 19,
  },
  sentenceKor: {
    fontSize: FontSizes.xs,
    marginTop: 3,
    marginLeft: 16,
    lineHeight: 17,
  },
});
