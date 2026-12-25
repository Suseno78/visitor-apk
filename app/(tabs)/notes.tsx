import { useCallback } from 'react';
import { View, Text, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Colors, Spacing, Typography } from '../../constants/colors';
import { useResponsive, TAB_BAR_TOTAL_HEIGHT } from '../../constants/layout';
import { useNotes } from '../../hooks/useNotes';
import { SearchBar } from '../../components/SearchBar';
import { NoteCard } from '../../components/NoteCard';
import { EmptyState } from '../../components/EmptyState';
import { FloatingActionButton } from '../../components/FloatingActionButton';

export default function NotesTabScreen() {
  const { notes, searchQuery, setSearchQuery, loadNotes } = useNotes();
  const { statusBarPadding, horizontalPadding, isTablet, contentMaxWidth } = useResponsive();

  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, [loadNotes])
  );

  const handleAddPress = () => {
    router.push('/notes/add');
  };

  const handleNotePress = (id: string) => {
    router.push(`/notes/${id}`);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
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
        <Text style={[Typography.h2, { color: Colors.white }]}>Catatan</Text>
      </View>

      {/* Search Header */}
      <View
        style={{
          paddingHorizontal: horizontalPadding,
          paddingVertical: Spacing.md,
          backgroundColor: Colors.white,
          borderBottomWidth: 1,
          borderBottomColor: Colors.borderLight,
        }}
      >
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Cari catatan..."
          style={isTablet ? { alignSelf: 'center', maxWidth: contentMaxWidth, width: '100%' } : undefined}
        />
      </View>

      <FlatList
        data={notes}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <NoteCard note={item} onPress={() => handleNotePress(item.id)} />
        )}
        contentContainerStyle={{
          padding: horizontalPadding,
          paddingTop: Spacing.md,
          paddingBottom: TAB_BAR_TOTAL_HEIGHT + 80,
          ...(isTablet ? { alignSelf: 'center', maxWidth: contentMaxWidth, width: '100%' } : {}),
        }}
        ListEmptyComponent={
          <EmptyState
            icon="document-text-outline"
            title={searchQuery ? 'Pencarian Tidak Ditemukan' : 'Belum Ada Catatan'}
            description={
              searchQuery
                ? `Tidak ada catatan yang cocok dengan "${searchQuery}"`
                : 'Mulai dengan menambahkan catatan baru.'
            }
          />
        }
      />

      <FloatingActionButton onPress={handleAddPress} bottom={TAB_BAR_TOTAL_HEIGHT + 20} />
    </KeyboardAvoidingView>
  );
}
