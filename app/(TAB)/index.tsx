import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getStats } from '../../src/database/wordRepository';
import {
  Colors,
  FontSizes,
  Radius,
  Shadow,
  Spacing,
  StatusLabels,
} from '../../src/constants/colors';
import { AppStats, MemorizationStatus } from '../../src/types';

export default function HomeScreen() {
  const [stats, setStats] = useState<AppStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const s = await getStats();
      setStats(s);
    } catch (e) {
      console.error(e);
    }
  }, []);

  // 탭에 포커스될 때마다 통계 갱신
  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* 총계 카드 */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>전체 단어</Text>
          <Text style={styles.totalCount}>{stats?.total ?? 0}</Text>
          <Text style={styles.totalSub}>오늘 학습한 단어: {stats?.studiedToday ?? 0}개</Text>
        </View>

        {/* 상태별 통계 그리드 */}
        <Text style={styles.sectionTitle}>암기 현황</Text>
        <View style={styles.grid}>
          <StatCard
            status="memorized"
            count={stats?.memorized ?? 0}
            total={stats?.total ?? 1}
          />
          <StatCard
            status="confused"
            count={stats?.confused ?? 0}
            total={stats?.total ?? 1}
          />
          <StatCard
            status="wrong"
            count={stats?.wrong ?? 0}
            total={stats?.total ?? 1}
          />
          <StatCard
            status="notStarted"
            count={stats?.notStarted ?? 0}
            total={stats?.total ?? 1}
          />
        </View>

        {/* 빠른 실행 버튼 */}
        <Text style={styles.sectionTitle}>바로가기</Text>
        <View style={styles.shortcuts}>
          <ShortcutBtn
            icon="add-circle"
            label="단어 추가"
            color={Colors.primary}
            onPress={() => router.push('/word/add')}
          />
          <ShortcutBtn
            icon="book"
            label="단어 목록"
            color="#00897B"
            onPress={() => router.push('/words')}
          />
          <ShortcutBtn
            icon="pencil"
            label="스펠링 연습"
            color="#F57C00"
            onPress={() => router.push('/spelling')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── 상태 통계 카드
function StatCard({
  status,
  count,
  total,
}: {
  status: MemorizationStatus;
  count: number;
  total: number;
}) {
  const s = Colors.status[status];
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;

  return (
    <View style={[styles.statCard, { backgroundColor: s.bg, borderColor: s.border }]}>
      <Text style={[styles.statCount, { color: s.text }]}>{count}</Text>
      <Text style={[styles.statLabel, { color: s.text }]}>{StatusLabels[status]}</Text>
      <View style={styles.progressBg}>
        <View
          style={[styles.progressFill, { width: `${pct}%`, backgroundColor: s.badge }]}
        />
      </View>
      <Text style={[styles.statPct, { color: s.text }]}>{pct}%</Text>
    </View>
  );
}

// ── 바로가기 버튼
function ShortcutBtn({
  icon,
  label,
  color,
  onPress,
}: {
  icon: any;
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.shortcutBtn} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.shortcutIcon, { backgroundColor: color }]}>
        <Ionicons name={icon} size={28} color="#fff" />
      </View>
      <Text style={styles.shortcutLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: Spacing.base,
    paddingBottom: 32,
  },
  totalCard: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    alignItems: 'center',
    ...Shadow.md,
  },
  totalLabel: {
    fontSize: FontSizes.base,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  totalCount: {
    fontSize: 56,
    fontWeight: '800',
    color: '#fff',
    lineHeight: 68,
  },
  totalSub: {
    fontSize: FontSizes.sm,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: FontSizes.md,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
    marginTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  statCount: {
    fontSize: FontSizes.xxl,
    fontWeight: '800',
    lineHeight: 36,
  },
  statLabel: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
    marginBottom: 8,
  },
  progressBg: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  statPct: {
    fontSize: FontSizes.xs,
    fontWeight: '600',
    marginTop: 4,
  },
  shortcuts: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: Spacing.sm,
  },
  shortcutBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  shortcutIcon: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
  },
  shortcutLabel: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
    color: Colors.text.secondary,
    textAlign: 'center',
  },
});
