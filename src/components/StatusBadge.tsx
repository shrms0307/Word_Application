import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MemorizationStatus } from '../types';
import { Colors, Radius, StatusEmoji, StatusLabels } from '../constants/colors';

interface Props {
  status: MemorizationStatus;
  size?: 'sm' | 'md';
}

export default function StatusBadge({ status, size = 'md' }: Props) {
  const s = Colors.status[status];
  const isSmall = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: s.bg,
          borderColor: s.border,
          paddingHorizontal: isSmall ? 6 : 10,
          paddingVertical: isSmall ? 2 : 4,
        },
      ]}
    >
      <Text style={[styles.text, { color: s.text, fontSize: isSmall ? 11 : 12 }]}>
        {StatusEmoji[status]} {StatusLabels[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: Radius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
