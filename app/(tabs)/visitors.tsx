import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, type ScrollViewInstance, TouchableOpacity, FlatList, LayoutAnimation, Keyboard, Animated, Platform, ListRenderItem } from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useVisitors } from '../../hooks/useVisitors';
import { VisitorCard } from '../../components/VisitorCard';
import { VisitorStatsRow } from '../../components/VisitorStatsRow';
import { SearchBar } from '../../components/SearchBar';
import { FilterSheet, FilterState } from '../../components/FilterSheet';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { FloatingActionButton } from '../../components/FloatingActionButton';
import { EmptyState } from '../../components/EmptyState';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../constants/colors';
import { useResponsive, TAB_BAR_TOTAL_HEIGHT } from '../../constants/layout';
import { Visitor, VisitorCategory } from '../../types';

type TabKey = 'Semua' | VisitorCategory;
const tabs: TabKey[] = ['Semua', 'VIP', 'Reguler', 'Family'];

const tabColors: Record<TabKey, string> = {
  Semua: Colors.primary,
  VIP: Colors.category.VIP,
  Reguler: Colors.category.Reguler,
  Family: Colors.category.Family,
};

export default function VisitorsScreen() {
  const router = useRouter();
  const routeParams = useLocalSearchParams<{ category?: string }>();
  const { visitors, filterByCategory, deleteMultipleVisitors } = useVisitors();
  const [selectedTab, setSelectedTab] = useState<TabKey>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [filter, setFilter] = useState<FilterState>({ category: 'Semua', time: 'all' });
  const { statusBarPadding, horizontalPadding, isTablet, contentMaxWidth } = useResponsive();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const snackbarAnim = useRef(new Animated.Value(0)).current;

  // If navigated with category param (e.g. from Dashboard shortcut)
  useEffect(() => {
    if (routeParams.category && tabs.includes(routeParams.category as TabKey)) {
      const cat = routeParams.category as TabKey;
      setSelectedTab(cat);
      setFilter((prev) => ({ ...prev, category: cat }));
    }
  }, [routeParams.category]);

  // Synchronized category selection handler
  const handleTabChange = (tab: TabKey) => {
    setSelectedTab(tab);
    setFilter((prev) => ({ ...prev, category: tab }));
  };

  // Memoized filtered visitors list based on tab, time filter, and search query
  const filtered = useMemo(() => {
    let result = filterByCategory(selectedTab);

    // Time filter from FilterSheet (if any)
    if (filter.time !== 'all') {
      const now = new Date();
      result = result.filter((v) => {
        if (!v.createdAt) return true;
        const createdDate = new Date(v.createdAt);
        if (isNaN(createdDate.getTime())) return true;

        if (filter.time === 'today') {
          return (
            createdDate.getDate() === now.getDate() &&
            createdDate.getMonth() === now.getMonth() &&
            createdDate.getFullYear() === now.getFullYear()
          );
        }
        if (filter.time === 'week') {
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return createdDate >= weekAgo;
        }
        if (filter.time === 'month') {
          return (
            createdDate.getMonth() === now.getMonth() &&
            createdDate.getFullYear() === now.getFullYear()
          );
        }
        return true;
      });
    }

    // Apply inline search
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      result = result.filter(
        (v) =>
          v.name.toLowerCase().includes(query) ||
          v.category.toLowerCase().includes(query) ||
          (v.occupation || '').toLowerCase().includes(query) ||
          (v.address || '').toLowerCase().includes(query)
      );
    }

    return result;
  }, [visitors, selectedTab, filter.time, searchQuery, filterByCategory]);

  const toggleSearchMode = useCallback((active: boolean) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsSearchMode(active);
    if (!active) {
      setSearchQuery('');
      Keyboard.dismiss();
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        setIsSearchMode(false);
        setSearchQuery('');
        Keyboard.dismiss();
      };
    }, [])
  );

  const isSelectionMode = selectedIds.length > 0;

  const handleLongPress = useCallback((id: string) => {
    if (!isSelectionMode) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setSelectedIds([id]);
    }
  }, [isSelectionMode]);

  const handlePress = useCallback((id: string) => {
    if (isSelectionMode) {
      setSelectedIds((prev) => {
        const newSelection = prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id];
        if (newSelection.length === 0) {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        }
        return newSelection;
      });
    } else {
      router.push(`/visitor/${id}`);
    }
  }, [isSelectionMode]);

  const showSnackbar = useCallback(() => {
    setSnackbarVisible(true);
    Animated.sequence([
      Animated.timing(snackbarAnim, { toValue: 1, duration: 300, useNativeDriver: Platform.OS !== 'web' }),
      Animated.delay(2500),
      Animated.timing(snackbarAnim, { toValue: 0, duration: 300, useNativeDriver: Platform.OS !== 'web' }),
    ]).start(() => setSnackbarVisible(false));
  }, []);

  const handleDelete = async () => {
    setShowConfirmDelete(false);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    await deleteMultipleVisitors(selectedIds);
    setSelectedIds([]);
    showSnackbar();
  };



  const statsItems = useMemo(() => {
    let totalVisits = 0;
    let todayNew = 0;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayStartTime = todayStart.getTime();

    for (let i = 0; i < visitors.length; i++) {
      const v = visitors[i];
      if (v.createdAt >= todayStartTime) {
        todayNew++;
      }
      if (v.visits) {
        totalVisits += v.visits.length;
      }
    }

    return [
      {
        icon: 'people-outline' as const,
        iconColor: Colors.primary,
        iconBg: Colors.primarySurface,
        label: 'Semua',
        value: visitors.length,
        subtitle: 'Visitor',
      },
      {
        icon: 'sparkles-outline' as const,
        iconColor: Colors.statsGreen,
        iconBg: Colors.successLight,
        label: 'Baru',
        value: todayNew,
        subtitle: 'Hari ini',
      },
      {
        icon: 'calendar-outline' as const,
        iconColor: Colors.statsAmber,
        iconBg: Colors.warningLight,
        label: 'Kunjungan',
        value: totalVisits,
        subtitle: 'Total',
      },
    ];
  }, [visitors]);

  const renderVisitorItem: ListRenderItem<Visitor> = useCallback(
    ({ item }) => (
      <VisitorCard
        visitor={item}
        onPress={() => handlePress(item.id)}
        onLongPress={() => handleLongPress(item.id)}
        isSelected={selectedIds.includes(item.id)}
        isSelectionMode={isSelectionMode}
      />
    ),
    [handlePress, handleLongPress, selectedIds, isSelectionMode]
  );

  const keyExtractor = useCallback((item: Visitor) => item.id, []);

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      {/* Header */}
      <View
        style={{
          backgroundColor: Colors.primary,
          paddingTop: statusBarPadding,
          paddingBottom: Spacing.md + 4,
          paddingHorizontal: horizontalPadding,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        {isSelectionMode ? (
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TouchableOpacity
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setSelectedIds([]);
                }}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Ionicons name="close" size={24} color={Colors.white} style={{ marginRight: Spacing.md }} />
              </TouchableOpacity>
              <Text style={[Typography.h2, { color: Colors.white }]}>
                {selectedIds.length} Terpilih
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowConfirmDelete(true)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={{
                width: 36,
                height: 36,
                borderRadius: Radius.sm + 2,
                backgroundColor: 'rgba(255,255,255,0.1)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="trash-outline" size={20} color={Colors.white} />
            </TouchableOpacity>
          </View>
        ) : isSearchMode ? (
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              onBack={() => toggleSearchMode(false)}
              placeholder="Cari nama, kategori, pekerjaan, alamat..."
              autoFocus
              style={{ flex: 1, borderWidth: 0, height: 46 }}
            />
          </View>
        ) : (
          <>
            <Text style={[Typography.h2, { color: Colors.white }]}>
              Visitor
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                onPress={() => toggleSearchMode(true)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: Radius.sm + 2,
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="search-outline" size={20} color={Colors.white} />
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>


      {/* Category Tabs */}
      <View style={{ backgroundColor: Colors.white, ...Shadows.sm }}>
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingVertical: Spacing.md,
            gap: Spacing.sm,
          }}
        >
          {tabs.map((tab) => {
            const isActive = selectedTab === tab;
            const color = tabColors[tab];
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => handleTabChange(tab)}
                activeOpacity={0.7}
                style={{
                  paddingHorizontal: Spacing.md + 4,
                  paddingVertical: Spacing.sm,
                  borderRadius: Radius.pill,
                  backgroundColor: isActive ? color : Colors.background,
                }}
              >
                <Text
                  style={[
                    Typography.bodySmall,
                    {
                      fontWeight: isActive ? '600' : '500',
                      color: isActive ? Colors.white : Colors.textSecondary,
                    },
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Content */}
      <View style={{ flex: 1, alignItems: isTablet ? 'center' : undefined }}>
        <View style={{ flex: 1, maxWidth: isTablet ? contentMaxWidth : undefined, width: '100%' }}>
          {/* Stats Row */}
          <View style={{ paddingHorizontal: horizontalPadding, marginTop: Spacing.md }}>
            <VisitorStatsRow stats={statsItems} />
          </View>

          {/* Daftar Visitor Header */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: horizontalPadding,
              marginTop: Spacing.md,
              marginBottom: Spacing.sm,
            }}
          >
            <Text style={[Typography.h4, { color: Colors.textPrimary }]}>
              Daftar Visitor
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>

              <TouchableOpacity
                onPress={() => setShowFilter(true)}
                activeOpacity={0.7}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: Colors.primarySurface,
                  paddingHorizontal: Spacing.sm + 2,
                  paddingVertical: 5,
                  borderRadius: Radius.pill,
                }}
              >
                <Ionicons name="funnel-outline" size={14} color={Colors.primary} />
                <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600', marginLeft: 4 }}>
                  Filter
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Visitor List */}
          {filtered.length === 0 ? (
            <View style={{ flex: 1, paddingTop: 20 }}>
              {searchQuery.trim() ? (
                <EmptyState
                  icon="search-outline"
                  title="Tidak Ditemukan"
                  description={`Tidak ditemukan pengunjung yang cocok dengan pencarian "${searchQuery.trim()}".`}
                  buttonTitle={`Tambah "${searchQuery.trim()}"`}
                  onAddPress={() =>
                    router.push({
                      pathname: '/visitor/add',
                      params: { initialName: searchQuery.trim() },
                    })
                  }
                />
              ) : selectedTab !== 'Semua' ? (
                <EmptyState
                  icon="people-outline"
                  title={`Belum Ada Visitor ${selectedTab}`}
                  description={`Belum ada data pengunjung yang terdaftar dalam kategori ${selectedTab}.`}
                  buttonTitle="Tambah Visitor Baru"
                  onAddPress={() => router.push('/visitor/add')}
                />
              ) : (
                <EmptyState onAddPress={() => router.push('/visitor/add')} />
              )}
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={keyExtractor}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                paddingBottom: TAB_BAR_TOTAL_HEIGHT + 80,
              }}
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              bounces={false}
              renderItem={renderVisitorItem}
              initialNumToRender={10}
              maxToRenderPerBatch={10}
              windowSize={5}
              removeClippedSubviews={Platform.OS === 'android'}
            />
          )}
        </View>
      </View>

      {/* Floating Action Button */}
      <FloatingActionButton onPress={() => router.push('/visitor/add')} />

      {/* Filter Sheet */}
      <FilterSheet
        visible={showFilter}
        onClose={() => setShowFilter(false)}
        currentFilter={filter}
        onApply={(f) => {
          setFilter(f);
          setSelectedTab(f.category);
          setShowFilter(false);
        }}
      />

      <ConfirmationModal
        visible={showConfirmDelete}
        title="Hapus Visitor?"
        message="Data visitor yang dipilih akan dihapus secara permanen dan tidak dapat dikembalikan."
        confirmLabel="Hapus"
        onConfirm={handleDelete}
        onCancel={() => setShowConfirmDelete(false)}
        destructive
      />

      {snackbarVisible && (
        <Animated.View
          style={{
            position: 'absolute',
            bottom: TAB_BAR_TOTAL_HEIGHT + Spacing.md,
            left: Spacing.md,
            right: Spacing.md,
            backgroundColor: '#333333',
            borderRadius: Radius.md,
            padding: Spacing.md,
            alignItems: 'center',
            opacity: snackbarAnim,
            transform: [
              {
                translateY: snackbarAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0],
                }),
              },
            ],
            ...Shadows.md,
          }}
        >
          <Text style={[Typography.bodySemibold, { color: Colors.white }]}>
            Visitor berhasil dihapus
          </Text>
        </Animated.View>
      )}
    </View>
  );
}
