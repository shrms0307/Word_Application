import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius } from '../constants/colors';
import { useTheme } from '../context/ThemeContext';

interface Props {
  text: string;
  language?: 'en-US' | 'ko-KR';
  onPress: (text: string, language: string) => void;
  isSpeaking?: boolean;
  size?: number;
  style?: ViewStyle;
  color?: string;
}

export default function TTSButton({
  text,
  language = 'en-US',
  onPress,
  isSpeaking = false,
  size = 22,
  style,
  color,
}: Props) {
  const { theme } = useTheme();
  const iconColor = color ?? theme.primary;

  return (
    <TouchableOpacity
      style={[styles.btn, style]}
      onPress={() => onPress(text, language)}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityLabel="발음 듣기"
    >
      {isSpeaking ? (
        <ActivityIndicator size="small" color={iconColor} />
      ) : (
        <Ionicons name="volume-high-outline" size={size} color={iconColor} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    padding: 4,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
