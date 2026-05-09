import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import { useCallback, useRef, useState } from 'react';

export function useTTS(rate: number = 0.85) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speaking = useRef(false);

  /**
   * 텍스트를 TTS로 읽어줍니다.
   * @param text 읽을 텍스트
   * @param language 언어 코드 (기본: 'en-US')
   */
  const speak = useCallback(
    async (text: string, language = 'en-US') => {
      if (!text.trim()) return;
      try {
        const isAlreadySpeaking = await Speech.isSpeakingAsync();
        if (isAlreadySpeaking) {
          await Speech.stop();
        }
        // 무음 모드에서도 TTS가 재생되도록 오디오 세션 설정
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          allowsRecordingIOS: false,
        });
        speaking.current = true;
        setIsSpeaking(true);

        Speech.speak(text, {
          language,
          rate,
          onStart: () => {
            speaking.current = true;
            setIsSpeaking(true);
          },
          onDone: () => {
            speaking.current = false;
            setIsSpeaking(false);
          },
          onStopped: () => {
            speaking.current = false;
            setIsSpeaking(false);
          },
          onError: () => {
            speaking.current = false;
            setIsSpeaking(false);
          },
        });
      } catch (error) {
        console.error('TTS 오류:', error);
        speaking.current = false;
        setIsSpeaking(false);
      }
    },
    [rate]
  );

  /** 현재 TTS 중지 */
  const stop = useCallback(async () => {
    try {
      await Speech.stop();
    } catch (_) {
      // ignore
    }
    speaking.current = false;
    setIsSpeaking(false);
  }, []);

  /** 한국어 읽기 */
  const speakKorean = useCallback(
    (text: string) => speak(text, 'ko-KR'),
    [speak]
  );

  return { speak, speakKorean, stop, isSpeaking };
}
