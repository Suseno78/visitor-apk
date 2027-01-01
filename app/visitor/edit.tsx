import { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Alert } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useVisitors } from '../../hooks/useVisitors';
import { VisitorStorage } from '../../storage/storage';
import { FormInput } from '../../components/FormInput';
import { FormSelect } from '../../components/FormSelect';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../constants/colors';
import { VISITOR_CATEGORIES as CATEGORIES } from '../../constants/formOptions';
import { useResponsive } from '../../constants/layout';
import { VisitorCategory } from '../../types';

export default function EditVisitorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { visitors, loading, loadVisitors } = useVisitors();
  const { statusBarPadding, horizontalPadding, isTablet, contentMaxWidth } = useResponsive();

  const existing = visitors.find((v) => v.id === id);

  // Profile fields only
  const initialCategory: VisitorCategory =
    existing?.category === 'VIP' || existing?.category === 'Family' ? existing.category : 'Reguler';
  const [category, setCategory] = useState<VisitorCategory>(initialCategory);
  const [name, setName] = useState(existing?.name || '');
  const [address, setAddress] = useState(existing?.address || '');
  const [occupation, setOccupation] = useState(existing?.occupation || '');
  const [phone, setPhone] = useState(existing?.phone || '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);

  useEffect(() => {
    if (existing) {
      const cat: VisitorCategory =
        existing.category === 'VIP' || existing.category === 'Family' ? existing.category : 'Reguler';
      setCategory(cat);
      setName(existing.name || '');
      setAddress(existing.address || '');
      setOccupation(existing.occupation || '');
      setPhone(existing.phone || '');
    }
  }, [existing?.id]);

  const handleSave = async () => {
    if (savingRef.current) return;
    if (!name.trim()) {
      setError('Nama lengkap harus diisi');
      return;
    }
    if (!address.trim()) {
      setError('Alamat harus diisi');
      return;
    }
    if (!existing) return;

    savingRef.current = true;
    setIsSaving(true);
    try {
      await VisitorStorage.updateProfile(existing.id, {
        name: name.trim(),
        category,
        occupation: occupation.trim() || undefined,
        address: address.trim(),
        phone: phone.trim() || undefined,
      });
      await loadVisitors();
      router.back();
    } catch {
      Alert.alert(
        'Gagal',
        'Gagal menyimpan data. Silakan coba lagi.'
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  if (loading && !existing) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!existing) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <Ionicons name="alert-circle-outline" size={48} color={Colors.textTertiary} />
        <Text style={[Typography.body, { color: Colors.textSecondary, marginTop: Spacing.md }]}>Visitor tidak ditemukan</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View
        style={{
          backgroundColor: Colors.primary,
          paddingTop: statusBarPadding,
          paddingBottom: Spacing.md + 4,
          paddingHorizontal: horizontalPadding,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 36, height: 36, borderRadius: 10,
            backgroundColor: 'rgba(255,255,255,0.1)',
            alignItems: 'center', justifyContent: 'center',
            marginRight: Spacing.md,
          }}
        >
          <Ionicons name="chevron-back" size={20} color={Colors.white} />
        </TouchableOpacity>
        <Text style={[Typography.h3, { color: Colors.white }]}>
          Edit Visitor
        </Text>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            padding: horizontalPadding,
            paddingBottom: 40,
            flexGrow: 1,
            ...(isTablet ? { alignSelf: 'center', maxWidth: contentMaxWidth, width: '100%' } : {}),
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
        {/* Data Section */}
        <Text style={[Typography.caption, { color: Colors.textSecondary, textTransform: 'uppercase', marginBottom: Spacing.sm, marginTop: Spacing.md }]}>
          Data Visitor
        </Text>
        <View style={{ backgroundColor: Colors.card, borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.lg, ...Shadows.sm }}>
          <FormSelect label="Kategori" value={category} options={CATEGORIES} onSelect={(v) => setCategory(v as VisitorCategory)} placeholder="Pilih" icon="grid-outline" />
          <FormInput label="Nama Lengkap" value={name} onChangeText={(t) => { setName(t); setError(''); }} />
          <FormInput label="Alamat" value={address} onChangeText={(t) => { setAddress(t); setError(''); }} />
          <FormInput label="Pekerjaan" value={occupation} onChangeText={setOccupation} optional />
          <FormInput label="No. Telp" value={phone} onChangeText={setPhone} optional />
        </View>

        {error ? <Text style={{ color: Colors.danger, fontSize: 13, marginBottom: Spacing.md }}>{error}</Text> : null}
      </ScrollView>

      {/* Bottom Buttons */}
      <View
        style={{
          paddingHorizontal: horizontalPadding,
          paddingBottom: Spacing.xl,
          paddingTop: Spacing.sm,
          ...(isTablet ? { alignSelf: 'center', maxWidth: contentMaxWidth, width: '100%' } : {}),
        }}
      >
        <View style={{ flexDirection: 'row', gap: Spacing.md }}>
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.7}
            style={{
              flex: 1, height: 50, borderRadius: Radius.md,
              backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.borderLight,
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Text style={{ color: Colors.textSecondary, fontWeight: '600', fontSize: 14 }}>Batal</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.8}
            style={{
              flex: 1.3, height: 50, borderRadius: Radius.md,
              backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
              opacity: isSaving ? 0.6 : 1,
            }}
          >
            <Text style={{ color: Colors.white, fontWeight: '600', fontSize: 14 }}>
              {isSaving ? 'Menyimpan...' : 'Simpan'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      </KeyboardAvoidingView>
    </View>
  );
}
