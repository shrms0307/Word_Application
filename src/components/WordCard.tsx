import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import StatusBadge from './StatusBadge';
import TTSButton from './TTSButton';
import {
  Colors,
  FontSizes,
  PartOfSpeechLabels,
  Radius,
  Shadow,
  Spacing,
} from '../constants/colors';
import { MeaningDisplayMode, WordListItem } from '../types';
import { useTTS } from '../hooks/useTTS';

interface Props {
  item: WordListItem;
  displayMode: MeaningDisplayMode;
  ttsRate?: number;
}

export default function WordCard({ item, displayMode, ttsRate = 0.85 }: Props) {
  const { speak, isSpeaking } = useTTS(ttsRate);

  const handlePress = () => {
    router.push(`/study/${item.id}`);
  };

  const posLabel = item.firstPartOfSpeech
    ? (PartOfSpeechLabels[item.firstPartOfSpeech] ?? item.firstPartOfSpeech)
    : null;

  const meaningLine = (() => {
    if (displayMode === 'english') return item.firstEnglishMeaning;
    if (displayMode === 'korean') return item.firstKoreanMeaning;
    const parts = [item.firstKoreanMeaning, item.firstEnglishMeaning]
      .filter(Boolean)
      .join(' / ');
    return parts || undefined;
  })();

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={handlePress}
      activeOpacity={0.75}
    >
      {/* 상단: 단어 + TTS + 상태 */}
      <View style={styles.header}>
        <View style={styles.wordRow}>
          <Text style={styles.word} numberOfLines={1}>
            {item.word}
          </Text>
          <TTSButton
            text={item.word}
            onPress={speak}
            isSpeaking={isSpeaking}
            size={18}
            style={styles.tts}
          />
        </View>
        <StatusBadge status={item.memorizationStatus} size="sm" />
      </View>

      {/* 발음 */}
      {item.pronunciation ? (
        <Text style={styles.pronunciation}>[{item.pronunciation}]</Text>
      ) : null}

      {/* 품사 */}
      {posLabel ? (
        <View style={styles.posWrap}>
          <Text style={[styles.pos, { color: getPosColor(item.firstPartOfSpeech) }]}>
            {posLabel}
          </Text>
        </View>
      ) : null}

      {/* 뜻 */}
      {meaningLine ? (
        <Text style={styles.meaning} numberOfLines={2}>
          {meaningLine}
        </Text>
      ) : (
        <Text style={styles.noMeaning}>뜻이 없습니다</Text>
      )}
    </TouchableOpacity>
  );
}

function getPosColor(pos?: string): string {
  if (!pos) return Colors.text.secondary;
  return (Colors.pos as Record<string, string>)[pos] ?? Colors.text.secondary;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    marginHorizontal: Spacing.base,
    marginBottom: Spacing.sm,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  word: {
    fontSize: FontSizes.lg,
    fontWeight: '700',
    color: Colors.text.primary,
    marginRight: 6,
    flexShrink: 1,
  },
  tts: {
    marginLeft: 2,
  },
  pronunciation: {
    fontSize: FontSizes.sm,
    color: Colors.text.light,
    marginBottom: 4,
  },
  posWrap: {
    marginBottom: 4,
  },
  pos: {
    fontSize: FontSizes.xs,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  meaning: {
    fontSize: FontSizes.base,
    color: Colors.text.secondary,
    lineHeight: 20,
  },
  noMeaning: {
    fontSize: FontSizes.sm,
    color: Colors.text.light,
    fontStyle: 'italic',
  },
});
