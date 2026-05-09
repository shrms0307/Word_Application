import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { useCallback, useRef, useState } from 'react';

// expo-av v16 호환 녹음 옵션
const RECORDING_OPTIONS: Audio.RecordingOptions = {
  android: {
    extension: '.m4a',
    outputFormat: Audio.AndroidOutputFormat.MPEG_4,
    audioEncoder: Audio.AndroidAudioEncoder.AAC,
    sampleRate: 44100,
    numberOfChannels: 2,
    bitRate: 128000,
  },
  ios: {
    extension: '.m4a',
    outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
    audioQuality: Audio.IOSAudioQuality.HIGH,
    sampleRate: 44100,
    numberOfChannels: 2,
    bitRate: 128000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {},
};

export type RecordingState = 'idle' | 'recording' | 'stopped';

export function useRecording() {
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [isPlaying, setIsPlaying] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  /** 마이크 권한 요청 */
  const requestPermission = useCallback(async (): Promise<boolean> => {
    const { status, canAskAgain } = await Audio.requestPermissionsAsync();
    console.log('[useRecording] 권한 상태:', status, '재요청 가능:', canAskAgain);
    return status === 'granted';
  }, []);

  /** 녹음 시작 */
  const startRecording = useCallback(async (): Promise<boolean> => {
    try {
      const hasPermission = await requestPermission();
      if (!hasPermission) return false;

      // 기존 재생 중지
      if (soundRef.current) {
        await soundRef.current.stopAsync().catch(() => null);
        await soundRef.current.unloadAsync().catch(() => null);
        soundRef.current = null;
        setIsPlaying(false);
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(RECORDING_OPTIONS);

      recordingRef.current = recording;
      setRecordingState('recording');
      return true;
    } catch (error) {
      console.error('[useRecording] 녹음 시작 오류:', error);
      setRecordingState('idle');
      return false;
    }
  }, [requestPermission]);

  /** 녹음 종료 — 임시 URI 반환 */
  const stopRecording = useCallback(async (): Promise<string | null> => {
    if (!recordingRef.current) return null;
    try {
      await recordingRef.current.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      setRecordingState('stopped');
      return uri ?? null;
    } catch (error) {
      console.error('녹음 종료 오류:', error);
      setRecordingState('idle');
      return null;
    }
  }, []);

  /** 녹음 파일을 앱 영구 디렉터리에 저장 */
  const saveRecordingFile = useCallback(
    async (tmpUri: string, wordId: string): Promise<string> => {
      const dir = `${FileSystem.documentDirectory}recordings/`;
      await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
      const filename = `${wordId}_${Date.now()}.m4a`;
      const dest = `${dir}${filename}`;
      await FileSystem.moveAsync({ from: tmpUri, to: dest });
      return dest;
    },
    []
  );

  /** 저장된 녹음 재생 */
  const playRecording = useCallback(async (uri: string): Promise<void> => {
    try {
      // 기존 사운드 정리
      if (soundRef.current) {
        await soundRef.current.stopAsync().catch(() => null);
        await soundRef.current.unloadAsync().catch(() => null);
        soundRef.current = null;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true }
      );
      soundRef.current = sound;
      setIsPlaying(true);

      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setIsPlaying(false);
          sound.unloadAsync().catch(() => null);
          soundRef.current = null;
        }
      });
    } catch (error) {
      console.error('재생 오류:', error);
      setIsPlaying(false);
    }
  }, []);

  /** 재생 중지 */
  const stopPlaying = useCallback(async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync().catch(() => null);
      setIsPlaying(false);
    }
  }, []);

  /** 로컬 파일 삭제 */
  const deleteRecordingFile = useCallback(async (filePath: string) => {
    try {
      await FileSystem.deleteAsync(filePath, { idempotent: true });
    } catch (error) {
      console.error('파일 삭제 오류:', error);
    }
  }, []);

  /** 상태 idle 초기화 (미저장 preview 취소 시 사용) */
  const resetState = useCallback(() => {
    setRecordingState('idle');
  }, []);

  return {
    recordingState,
    isPlaying,
    startRecording,
    stopRecording,
    saveRecordingFile,
    playRecording,
    stopPlaying,
    deleteRecordingFile,
    requestPermission,
    resetState,
  };
}
