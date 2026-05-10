import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSizes, Radius, Spacing } from '../constants/colors';
import { Recording } from '../types';
import { useRecording } from '../hooks/useRecording';
import * as WordRepository from '../database/wordRepository';
import { useTheme } from '../context/ThemeContext';

interface Props {
  wordId: string;
  wordText: string;
  recordings: Recording[];
  onRecordingsChanged: (recordings: Recording[]) => void;
}

const BAR_COUNT = 9;
const BAR_MIN = 4;
const BAR_MAX = 34;

export default function RecordingSection({
  wordId,
  wordText,
  recordings,
  onRecordingsChanged,
}: Props) {
  const {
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
  } = useRecording();

  const [activePlayId, setActivePlayId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { theme } = useTheme();

  // 미저장 임시 URI — ref로 관리해 cleanup stale closure 방지
  const pendingUriRef = useRef<string | null>(null);
  const [pendingUri, setPendingUri] = useState<string | null>(null);
  const setPending = (uri: string | null) => {
    pendingUriRef.current = uri;
    setPendingUri(uri);
  };

  // ── 파형 애니메이션
  const barAnims = useRef(
    Array.from({ length: BAR_COUNT }, () => new Animated.Value(BAR_MIN))
  ).current;
  const isAnimatingRef = useRef(false);

  const animateBar = useCallback((anim: Animated.Value) => {
    if (!isAnimatingRef.current) return;
    const toValue = BAR_MIN + Math.random() * (BAR_MAX - BAR_MIN);
    Animated.timing(anim, {
      toValue,
      duration: 100 + Math.random() * 220,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished && isAnimatingRef.current) animateBar(anim);
    });
  }, []);

  const startWave = useCallback(() => {
    isAnimatingRef.current = true;
    barAnims.forEach((anim) => animateBar(anim));
  }, [barAnims, animateBar]);

  const stopWave = useCallback(() => {
    isAnimatingRef.current = false;
    barAnims.forEach((anim) => {
      anim.stopAnimation();
      Animated.timing(anim, {
        toValue: BAR_MIN,
        duration: 150,
        useNativeDriver: false,
      }).start();
    });
  }, [barAnims]);

  // ── 단어 변경 또는 언마운트 시 미저장 파일 자동 삭제
  useEffect(() => {
    return () => {
      isAnimatingRef.current = false;
      if (pendingUriRef.current) {
        deleteRecordingFile(pendingUriRef.current).catch(() => {});
        pendingUriRef.current = null;
      }
    };
  }, [wordId]);

  // ── 녹음 시작
  const handleStart = async () => {
    if (pendingUriRef.current) {
      await deleteRecordingFile(pendingUriRef.current).catch(() => {});
      setPending(null);
      resetState();
    }
    const granted = await requestPermission();
    if (!granted) {
      Alert.alert(
        '마이크 권한 필요',
        `Expo Go 앱에 마이크 권한이 없습니다.\n\n기기 설정 → Expo Go → 마이크 → 허용 으로 이동해 주세요.`,
        [
          { text: '취소', style: 'cancel' },
          { text: '설정 열기', onPress: () => Linking.openSettings() },
        ]
      );
      return;
    }
    const ok = await startRecording();
    if (ok) {
      startWave();
    } else {
      Alert.alert('녹음 오류', '녹음을 시작할 수 없습니다.\n다른 앱에서 마이크를 사용 중일 수 있습니다.');
    }
  };

  // ── 녹음 종료 → preview 대기
  const handleStopRecording = async () => {
    stopWave();
    const tmpUri = await stopRecording();
    if (tmpUri) setPending(tmpUri);
  };

  // ── 저장
  const handleSave = async () => {
    if (!pendingUriRef.current) return;
    setLoading(true);
    try {
      const savedPath = await saveRecordingFile(pendingUriRef.current, wordId);
      setPending(null);
      resetState();
      const rec = await WordRepository.addRecording(wordId, wordText, savedPath);
      onRecordingsChanged([rec, ...recordings]);
    } catch {
      Alert.alert('오류', '녹음 저장에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // ── 다시 녹음 (preview 폐기)
  const handleDiscard = async () => {
    if (pendingUriRef.current) {
      await deleteRecordingFile(pendingUriRef.current).catch(() => {});
      setPending(null);
      resetState();
    }
  };

  // ── 저장된 녹음 재생
  const handlePlay = async (rec: Recording) => {
    if (activePlayId === rec.id && isPlaying) {
      await stopPlaying();
      setActivePlayId(null);
      return;
    }
    setActivePlayId(rec.id);
    await playRecording(rec.filePath);
  };

  // ── 저장된 녹음 삭제
  const handleDelete = (rec: Recording) => {
    Alert.alert('녹음 삭제', '이 녹음 파일을 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          await deleteRecordingFile(rec.filePath);
          await WordRepository.deleteRecording(rec.id);
          onRecordingsChanged(recordings.filter((r) => r.id !== rec.id));
          if (activePlayId === rec.id) setActivePlayId(null);
        },
      },
    ]);
  };

  const isRec = recordingState === 'recording';
  const isPreviewing = pendingUri !== null;

  return (
    <View style={styles.container}>

      {/* ── 녹음 컨트롤 or 미리보기 */}
      {!isPreviewing ? (
        <View style={styles.recControl}>
          {/* 큰 원형 버튼 */}
          <TouchableOpacity
            style={[styles.bigBtn, isRec ? styles.bigBtnStop : styles.bigBtnRecord]}
            onPress={isRec ? handleStopRecording : handleStart}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Ionicons name={isRec ? 'pause' : 'mic'} size={38} color="#fff" />
          </TouchableOpacity>

          {/* 파형 */}
          {isRec ? (
            <View style={styles.waveRow}>
              {barAnims.map((anim, i) => (
                <Animated.View key={i} style={[styles.waveBar, { height: anim }]} />
              ))}
            </View>
          ) : (
            <View style={styles.waveRowPlaceholder} />
          )}

          <Text style={[styles.recLabel, isRec && styles.recLabelActive]}>
            {isRec ? '녹음 중 · 탭하여 종료' : '탭하여 녹음 시작'}
          </Text>
        </View>
      ) : (
        /* ── 미리보기 (저장 대기) */
        <View style={[styles.previewBox, { backgroundColor: theme.primaryBg, borderColor: theme.primaryLight }]}>
          <Ionicons name="checkmark-circle-outline" size={32} color={theme.primary} />
          <Text style={[styles.previewTitle, { color: theme.primary }]}>녹음 완료</Text>
          <Text style={[styles.previewSub, { color: theme.text.secondary }]}>저장하거나 다시 녹음하세요</Text>
          <View style={styles.previewActions}>
            <TouchableOpacity style={[styles.discardBtn, { borderColor: theme.border, backgroundColor: theme.surface }]} onPress={handleDiscard} disabled={loading}>
              <Ionicons name="refresh" size={16} color={theme.text.secondary} />
              <Text style={[styles.discardBtnText, { color: theme.text.secondary }]}>다시 녹음</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: theme.primary }]} onPress={handleSave} disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="checkmark" size={16} color="#fff" />
              )}
              <Text style={styles.saveBtnText}>저장</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── 저장된 녹음 목록 */}
      {recordings.length > 0 && (
        <View style={styles.list}>
          <Text style={[styles.listTitle, { color: theme.text.light }]}>저장된 녹음 {recordings.length}개</Text>
          {recordings.map((rec, idx) => {
            const playing = activePlayId === rec.id && isPlaying;
            const dateStr = new Date(rec.createdAt).toLocaleDateString('ko-KR');
            return (
              <View key={rec.id} style={[styles.recRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.borderLight }]}>
                <TouchableOpacity
                  style={[styles.playBtn, { backgroundColor: theme.primaryBg, borderColor: theme.primaryLight }, playing && styles.playBtnActive, playing && { backgroundColor: theme.primary, borderColor: theme.primary }]}
                  onPress={() => handlePlay(rec)}
                >
                  <Ionicons
                    name={playing ? 'pause' : 'play'}
                    size={15}
                    color={playing ? '#fff' : theme.primary}
                  />
                </TouchableOpacity>
                <View style={styles.recInfo}>
                  <Text style={[styles.recIndex, { color: theme.primary }]}>#{recordings.length - idx}</Text>
                  <Text style={[styles.recDate, { color: theme.text.light }]}>{dateStr}</Text>
                </View>
                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(rec)}>
                  <Ionicons name="trash-outline" size={16} color={Colors.error} />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}

      {recordings.length === 0 && !isRec && !isPreviewing && (
        <Text style={[styles.emptyText, { color: theme.text.light }]}>아직 저장된 녹음이 없습니다.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },

  // ── 녹음 컨트롤
  recControl: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  bigBtn: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 7,
  },
  bigBtnRecord: {
    backgroundColor: Colors.error,
  },
  bigBtnStop: {
    backgroundColor: '#546E7A',
  },
  recLabel: {
    fontSize: FontSizes.sm,
  },
  recLabelActive: {
    color: Colors.error,
    fontWeight: '600',
  },

  // ── 파형
  waveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 40,
  },
  waveRowPlaceholder: {
    height: 40,
  },
  waveBar: {
    width: 5,
    borderRadius: 3,
    backgroundColor: Colors.error,
    opacity: 0.75,
  },

  // ── 미리보기
  previewBox: {
    alignItems: 'center',
    borderRadius: Radius.lg,
    padding: Spacing.base,
    gap: 6,
    borderWidth: 1,
  },
  previewTitle: {
    fontSize: FontSizes.base,
    fontWeight: '700',
  },
  previewSub: {
    fontSize: FontSizes.xs,
    marginBottom: 4,
  },
  previewActions: {
    flexDirection: 'row',
    gap: 12,
  },
  discardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  discardBtnText: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 9,
    borderRadius: Radius.md,
  },
  saveBtnText: {
    fontSize: FontSizes.sm,
    color: '#fff',
    fontWeight: '700',
  },

  // ── 저장된 녹음 목록
  list: {
    gap: 6,
  },
  listTitle: {
    fontSize: FontSizes.xs,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    borderWidth: 1,
  },
  playBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  playBtnActive: {},
  recInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recIndex: {
    fontSize: FontSizes.sm,
    fontWeight: '700',
  },
  recDate: {
    fontSize: FontSizes.xs,
  },
  deleteBtn: {
    padding: 6,
  },
  emptyText: {
    fontSize: FontSizes.sm,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: Spacing.sm,
  },
});
