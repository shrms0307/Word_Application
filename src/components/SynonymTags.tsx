import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSizes, Radius, Spacing } from '../constants/colors';

interface Props {
  synonyms: string[];
  onPressSynonym?: (synonym: string) => void;
}

export default function SynonymTags({ synonyms, onPressSynonym }: Props) {
  if (synonyms.length === 0) return null;

  return (
    <View style={styles.wrap}>
      {synonyms.map((s, i) => (
        <TouchableOpacity
          key={i}
          style={styles.tag}
          onPress={() => onPressSynonym?.(s)}
          activeOpacity={0.7}
        >
          <Text style={styles.tagText}>{s}</Text>
          {onPressSynonym && (
            <Ionicons
              name="arrow-forward"
              size={11}
              color={Colors.primary}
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
    backgroundColor: Colors.primaryBg,
    borderColor: Colors.primaryLight,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: FontSizes.sm,
    color: Colors.primary,
    fontWeight: '500',
  },
  arrow: {
    marginLeft: 3,
  },
});
