import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState, useEffect, useCallback } from 'react';
import { AppSettings, MeaningDisplayMode } from '../types';

const SETTINGS_KEY = '@wordapp_settings';

const defaultSettings: AppSettings = {
  meaningDisplayMode: 'both',
  ttsRate: 0.85,
};

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(SETTINGS_KEY);
        if (stored) {
          setSettings({ ...defaultSettings, ...JSON.parse(stored) });
        }
      } catch (e) {
        console.error('설정 불러오기 실패:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const updateSettings = useCallback(
    async (updates: Partial<AppSettings>) => {
      const next = { ...settings, ...updates };
      setSettings(next);
      try {
        await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch (e) {
        console.error('설정 저장 실패:', e);
      }
    },
    [settings]
  );

  return { settings, loading, updateSettings };
}
