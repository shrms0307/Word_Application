import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import WordCard from '../../src/components/WordCard';
import { getAllWords } from '../../src/database/wordRepository';
import {
  Colors,
  FontSizes,
  Radius,
  Spacing,
  StatusLabels,
} from '../../src/constants/colors';
import {
  MemorizationStatus,
  MeaningDisplayMode,
  SortOption,
  WordFilter,
  WordListItem,
} from '../../src/types';
import { useSettings } from '../../src/hooks/useSettings';

const STATUS_FILTERS: { key: 'all' | MemorizationStatus; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'memorized', label: StatusLabels.memorized },
  { key: 'confused', label: StatusLabels.confused },
  { key: 'wrong', label: StatusLabels.wrong },
  { key: 'notStarted', label: StatusLabels.notStarted },
];

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: 'newest', label: '최신순' },
  { key: 'oldest', label: '오래된순' },
  { key: 'alphabetical', label: '알파벳순' },
  { key: 'mostWrong', label: '많이 틀린순' },
  { key: 'confused', label: '헷갈림 우선' },
];

export default function WordsScreen() {
  const { settings } = useSettings();
  const [words, setWords] = useState<WordListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MemorizationStatus>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showSortMenu, setShowSortMenu] = useState(false);

  const loadWords = useCallback(async () => {
    setLoading(true);
    try {
      const filter: WordFilter = {
        status: statusFilter,
        searchQuery: searchQuery.trim() || undefined,
        sortBy,
      };
      const result = await getAllWords(filter);
      setWords(result);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, sortBy]);

  // 탭 포커스 / 필터 변경 시 재로드
  useFocusEffect(
    useCallback(() => {
      loadWords();
    }, [loadWords])
  );

  const displayMode: MeaningDisplayMode = settings.meaningDisplayMode;

  const renderEmpty = () => (
    <View style={styles.empty}>
      <Ionicons name="book-outline" size={56} color={Colors.text.light} />
      <Text style={styles.emptyTitle}>단어가 없습니다</Text>
      <Text style={styles.emptySub}>
        {searchQuery
          ? '검색 결과가 없습니다.'
          : '+ 버튼을 눌러 단어를 추가해 보세요.'}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      {/* 검색창 */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={Colors.text.light} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="단어 검색..."
            placeholderTextColor={Colors.text.light}
            returnKeyType="search"
            onSubmitEditing={loadWords}
            clearButtonMode="while-editing"
          />
        </View>
        {/* 정렬 버튼 */}
        <TouchableOpacity
          style={styles.sortBtn}
          onPress={() => setShowSortMenu((v) => !v)}
        >
          <Ionicons name="funnel-outline" size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* 정렬 드롭다운 */}
      {showSortMenu && (
        <View style={styles.sortMenu}>
          {SORT_OPTIONS.map((o) => (
            <TouchableOpacity
              key={o.key}
              style={[styles.sortOption, sortBy === o.key && styles.sortOptionActive]}
              onPress={() => {
                setSortBy(o.key);
                setShowSortMenu(false);
              }}
            >
              <Text
                style={[
                  styles.sortOptionText,
                  sortBy === o.key && styles.sortOptionTextActive,
                ]}
              >
                {o.label}
              </Text>
              {sortBy === o.key && (
                <Ionicons name="checkmark" size={16} color={Colors.primary} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* 상태 필터 탭 */}
      <View style={styles.filterRow}>
        <FlatList
          horizontal
          data={STATUS_FILTERS}
          keyExtractor={(i) => i.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.filterChip,
                statusFilter === item.key && styles.filterChipActive,
              ]}
              onPress={() => setStatusFilter(item.key)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  statusFilter === item.key && styles.filterChipTextActive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* 단어 목록 */}
      <FlatList
        data={words}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <WordCard item={item} displayMode={displayMode} ttsRate={settings.ttsRate} />
        )}
        ListEmptyComponent={!loading ? renderEmpty : null}
        refreshing={loading}
        onRefresh={loadWords}
        contentContainerStyle={styles.list}
      />

      {/* 단어 추가 FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/word/add')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSizes.base,
    color: Colors.text.primary,
    padding: 0,
  },
  sortBtn: {
    width: 44,
    height: 44,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortMenu: {
    marginHorizontal: Spacing.base,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    zIndex: 10,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  sortOptionActive: {
    backgroundColor: Colors.primaryBg,
  },
  sortOptionText: {
    fontSize: FontSizes.base,
    color: Colors.text.secondary,
  },
  sortOptionTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  filterRow: {
    paddingBottom: 8,
  },
  filterContent: {
    paddingHorizontal: Spacing.base,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: FontSizes.sm,
    color: Colors.text.secondary,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  list: {
    paddingTop: Spacing.xs,
    paddingBottom: 80,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: {
    fontSize: FontSizes.lg,
    fontWeight: '700',
    color: Colors.text.secondary,
  },
  emptySub: {
    fontSize: FontSizes.base,
    color: Colors.text.light,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  fab: {
    position: 'absolute',
    right: Spacing.base,
    bottom: Spacing.base,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...require('../../src/constants/colors').Shadow.lg,
  },
});
