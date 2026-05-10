import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ──────────────────────────────────────────────
// 눈에 가장 편안한 다크 팔레트 (순수 검정 사용 안 함)
// 배경: 따뜻한 어두운 회색, 텍스트: 약간 따뜻한 흰색
// ──────────────────────────────────────────────
export const LightTheme = {
  isDark: false,
  primary: '#5C6BC0',
  primaryDark: '#3949AB',
  primaryLight: '#9FA8DA',
  primaryBg: '#E8EAF6',

  background: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceAlt: '#F8F9FF',
  surfaceElevated: '#FFFFFF',
  border: '#E2E6F0',
  borderLight: '#EEF0F8',
  shadow: 'rgba(92, 107, 192, 0.12)',

  text: {
    primary: '#1A1D2E',
    secondary: '#5A6070',
    light: '#9CA3AF',
    inverse: '#FFFFFF',
    link: '#5C6BC0',
  },

  tabBar: {
    background: '#FFFFFF',
    border: '#E2E6F0',
    active: '#5C6BC0',
    inactive: '#9CA3AF',
  },

  success: '#4CAF50',
  error: '#F44336',
  warning: '#FF9800',
  info: '#2196F3',
};

export const DarkTheme = {
  isDark: true,
  // 포인트 컬러는 밝기를 낮춰 눈 부담 감소
  primary: '#7986CB',
  primaryDark: '#5C6BC0',
  primaryLight: '#3D4A8A',
  primaryBg: '#1E2140',

  // 순수 검정(#000) 대신 따뜻한 다크 그레이 계열
  background: '#12141C',   // 메인 배경: 짙은 네이비 블랙
  surface: '#1C1F2E',      // 카드/서피스
  surfaceAlt: '#22263A',   // 약간 밝은 서피스
  surfaceElevated: '#262B3E', // 모달/팝업
  border: '#2E3350',
  borderLight: '#252840',
  shadow: 'rgba(0, 0, 0, 0.4)',

  text: {
    primary: '#E8EAF0',    // 순백보다 따뜻한 흰색 (눈 부담 감소)
    secondary: '#9BA3BA',
    light: '#5A6280',
    inverse: '#12141C',
    link: '#7986CB',
  },

  tabBar: {
    background: '#1C1F2E',
    border: '#2E3350',
    active: '#7986CB',
    inactive: '#5A6280',
  },

  success: '#66BB6A',
  error: '#EF5350',
  warning: '#FFA726',
  info: '#42A5F5',
};

export type Theme = typeof LightTheme;

// ──────────────────────────────────────────────
// Context
// ──────────────────────────────────────────────
const DARK_MODE_KEY = '@wordapp_dark_mode';

interface ThemeContextValue {
  theme: Theme;
  isDark: boolean;
  toggleDark: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: LightTheme,
  isDark: false,
  toggleDark: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(DARK_MODE_KEY).then((v) => {
      if (v === 'true') setIsDark(true);
    });
  }, []);

  const toggleDark = async () => {
    const next = !isDark;
    setIsDark(next);
    await AsyncStorage.setItem(DARK_MODE_KEY, String(next));
  };

  return (
    <ThemeContext.Provider value={{ theme: isDark ? DarkTheme : LightTheme, isDark, toggleDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
