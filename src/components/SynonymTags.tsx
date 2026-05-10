import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FontSizes, Radius, Spacing } from '../constants/colors';
import { useTheme } from '../context/ThemeContext';

interface Props {
  synonyms: string[];
  onPressSynonym?: (synonym: string) => void;
}

export default function SynonymTags({ synonyms, onPressSynonym }: Props) {
  const { theme } = useTheme();

  if (synonyms.length === 0) return null;

  return (
    <View style={styles.wrap}>
      {synonyms.map((s, i) => (
        <TouchableOpacity
          key={i}
          style={[styles.tag, { backgroundColor: theme.primaryBg, borderColor: theme.primaryLight }]}
          onPress={() => onPressSynonym?.(s)}
          activeOpacity={0.7}
        >
          <Text style={[styles.tagText, { color: theme.primary }]}>{s}</Text>
          {onPressSynonym && (
            <Ionicons
              name="arrow-forward"
              size={11}
              color={theme.primary}
              style={styles.arrow}
            />
          )}
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: FontSizes.sm,
    fontWeight: '500',
  },
  arrow: {
    marginLeft: 3,
  },
});
