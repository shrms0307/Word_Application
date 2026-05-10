import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { getDatabase } from '../src/database/database';
import { Colors } from '../src/constants/colors';
import { ThemeProvider, useTheme } from '../src/context/ThemeContext';

function AppStack() {
  const { theme, isDark } = useTheme();
  const headerStyle = { backgroundColor: theme.primary };

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'light'} />
      <Stack>
        <Stack.Screen name="(TAB)" options={{ headerShown: false }} />
        <Stack.Screen
          name="word/[id]"
          options={{
            title: '단어 상세',
            headerStyle,
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
          }}
        />
        <Stack.Screen
          name="word/add"
          options={{
            title: '단어 추가',
            headerStyle,
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="word/edit/[id]"
          options={{
            title: '단어 수정',
            headerStyle,
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="study/[id]"
          options={{
            title: '단어 암기',
            headerStyle,
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
          }}
        />
        <Stack.Screen
          name="guide/import"
          options={{
            title: 'JSON 가져오기 가이드',
            headerStyle,
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    getDatabase()
      .then(() => setDbReady(true))
      .catch((e) => {
        console.error('DB 초기화 실패:', e);
        setDbReady(true);
      });
  }, []);

  if (!dbReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <ThemeProvider>
      <AppStack />
    </ThemeProvider>
  );
}
