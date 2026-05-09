import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { getDatabase } from '../src/database/database';
import { Colors } from '../src/constants/colors';

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    // 앱 시작 시 DB 초기화
    getDatabase()
      .then(() => setDbReady(true))
      .catch((e) => {
        console.error('DB 초기화 실패:', e);
        setDbReady(true); // 오류 시에도 앱은 열기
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
    <>
      <StatusBar style="light" />
      <Stack>
        <Stack.Screen name="(TAB)" options={{ headerShown: false }} />
        <Stack.Screen
          name="word/[id]"
          options={{
            title: '단어 상세',
            headerStyle: { backgroundColor: Colors.primary },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
          }}
        />
        <Stack.Screen
          name="word/add"
          options={{
            title: '단어 추가',
            headerStyle: { backgroundColor: Colors.primary },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="word/edit/[id]"
          options={{
            title: '단어 수정',
            headerStyle: { backgroundColor: Colors.primary },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="study/[id]"
          options={{
            title: '단어 암기',
            headerStyle: { backgroundColor: Colors.primary },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
          }}
        />
        <Stack.Screen
          name="guide/import"
          options={{
            title: 'JSON 가져오기 가이드',
            headerStyle: { backgroundColor: Colors.primary },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
          }}
        />
      </Stack>
    </>
  );
}
