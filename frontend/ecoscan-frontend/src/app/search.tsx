import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, ActivityIndicator, Keyboard
} from 'react-native';
import { router, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import BackButton from '@/components/BackButton';

const BASE_URL = (() => {
  if (typeof window !== 'undefined') return `http://${window.location.hostname}:4000/api`;
  return 'http://10.0.2.2:4000/api';
})();

const TIER_COLOR: Record<string, string> = { A: colors.tierA, B: colors.tierB, C: colors.tierC };

type SearchResult = {
  id: number; name: string; carbon_kg: number;
  category: string; tier: string; confidence: string;
};

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(async () => {
    if (query.trim().length < 2) return;
    Keyboard.dismiss();
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`${BASE_URL}/search?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      setResults(data.results || []);
      setElapsed(data.elapsed_ms);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <BackButton />
        <Text style={styles.headerTitle}>Product Search</Text>
        <View style={{ width: 60 }} />
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="Search products... (e.g. Chicken, Oat Milk)"
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          autoFocus
        />
        <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
          <Text style={styles.searchBtnText}>Go</Text>
        </TouchableOpacity>
      </View>

      {elapsed !== null && !loading && (
        <Text style={styles.speedLabel}>
          Found {results.length} results in {elapsed}ms ⚡
        </Text>
      )}

      {loading && (
        <View style={styles.loaderRow}>
          <ActivityIndicator color={colors.gold} />
          <Text style={styles.loadingText}>Searching cache...</Text>
        </View>
      )}

      {!loading && searched && results.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🔍</Text>
          <Text style={styles.emptyTitle}>No results found</Text>
          <Text style={styles.emptySubtitle}>Try a different search term or scan the product barcode instead.</Text>
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={item => item.id?.toString() || item.name}
        renderItem={({ item }) => (
          <View style={styles.resultCard}>
            <View style={styles.resultLeft}>
              <View style={[styles.tierBadge, { backgroundColor: `${TIER_COLOR[item.tier]}22` }]}>
                <Text style={[styles.tierLabel, { color: TIER_COLOR[item.tier] }]}>{item.tier}</Text>
              </View>
              <View>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productCategory}>{item.category}</Text>
              </View>
            </View>
            <View style={styles.resultRight}>
              <Text style={styles.carbonValue}>{item.carbon_kg}</Text>
              <Text style={styles.carbonUnit}>kg CO2e</Text>
              <Text style={[styles.confidenceBadge, { color: item.confidence === 'API-verified' ? colors.tierA : colors.sage }]}>
                {item.confidence === 'API-verified' ? '✅ Verified' : '🤖 Estimated'}
              </Text>
            </View>
          </View>
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  searchRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 10, marginBottom: 8 },
  input: { flex: 1, backgroundColor: colors.bgCard, borderRadius: 14, padding: 14, color: colors.textPrimary, fontSize: 15, borderWidth: 1, borderColor: colors.border },
  searchBtn: { backgroundColor: colors.gold, borderRadius: 14, paddingHorizontal: 20, justifyContent: 'center' },
  searchBtnText: { color: colors.bgPrimary, fontWeight: '700', fontSize: 15 },
  speedLabel: { color: colors.textMuted, fontSize: 12, paddingHorizontal: 20, marginBottom: 8 },
  loaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 20 },
  loadingText: { color: colors.textSecondary, fontSize: 14 },
  emptyState: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 40 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  list: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 60 },
  resultCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  resultLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  tierBadge: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tierLabel: { fontSize: 16, fontWeight: '800' },
  productName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 2 },
  productCategory: { fontSize: 11, color: colors.textMuted },
  resultRight: { alignItems: 'flex-end' },
  carbonValue: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  carbonUnit: { fontSize: 10, color: colors.textMuted, marginBottom: 4 },
  confidenceBadge: { fontSize: 10, fontWeight: '600' },
});
