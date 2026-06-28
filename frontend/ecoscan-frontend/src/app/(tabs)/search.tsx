import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, ActivityIndicator, Keyboard
} from 'react-native';
import { router, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme/colors';
import BackButton from '@/components/BackButton';

const BASE_URL = (() => {
  if (typeof window !== 'undefined') return `http://${window.location.hostname}:4000/api`;
  return 'http://10.0.2.2:4000/api';
})();

const TIER_COLOR: Record<string, string> = { A: colors.tierA, B: colors.tierB, C: colors.tierC };

type SearchResult = {
  id: number; name: string; brand?: string; carbon_kg: number;
  category: string; tier: string; confidence: string; source: string;
  sizes?: { size: string; carbon_kg: number }[]; default_size_idx?: number;
};

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [searched, setSearched] = useState(false);
  const [aiUsed, setAiUsed] = useState(false);
  const [noMatch, setNoMatch] = useState(false);

  const handleSearch = useCallback(async () => {
    if (query.trim().length < 2) return;
    Keyboard.dismiss();
    setLoading(true);
    setSearched(true);
    setNoMatch(false);
    setAiUsed(false);
    try {
      const res = await fetch(`${BASE_URL}/search?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      setResults(data.results || []);
      setElapsed(data.elapsed_ms);
      setAiUsed(!!data.ai_used);
      setNoMatch(!!data.ai_no_match);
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
          <Ionicons name="search" size={18} color={colors.bgPrimary} />
        </TouchableOpacity>
      </View>

      {elapsed !== null && !loading && (
        <View style={styles.metaRow}>
          <Text style={styles.speedLabel}>
            {results.length} result{results.length !== 1 ? 's' : ''} in {elapsed}ms
          </Text>
          {aiUsed && (
            <View style={styles.aiPill}>
              <Ionicons name="sparkles" size={10} color={colors.bgPrimary} />
              <Text style={styles.aiPillText}>AI Search</Text>
            </View>
          )}
        </View>
      )}

      {loading && (
        <View style={styles.loaderRow}>
          <ActivityIndicator color={colors.gold} />
          <Text style={styles.loadingText}>
            {aiUsed ? '🤖 Asking AI...' : '⚡ Searching cache...'}
          </Text>
        </View>
      )}

      {/* No match state */}
      {!loading && searched && noMatch && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🤷</Text>
          <Text style={styles.emptyTitle}>No match found</Text>
          <Text style={styles.emptySubtitle}>
            Our AI couldn't identify "{query}" as a product.{`\n`}Try a clearer name or scan the barcode.
          </Text>
        </View>
      )}

      {!loading && searched && !noMatch && results.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🔍</Text>
          <Text style={styles.emptyTitle}>No results found</Text>
          <Text style={styles.emptySubtitle}>Try a different search term or scan the product barcode instead.</Text>
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={item => item.id?.toString() || item.name}
        renderItem={({ item }) => {
          const isAI = item.source === 'ai';
          return (
            <TouchableOpacity
              style={styles.resultCard}
              activeOpacity={0.82}
              onPress={() => {
                const mockResult = {
                  product: { id: item.id, name: item.name, carbon_kg: item.carbon_kg, category: item.category },
                  carbon_kg: item.carbon_kg,
                  tier: item.tier,
                  sizes: item.sizes || [],
                  default_size_idx: item.default_size_idx || 0,
                  eco_twin_advice: { advice: '', alternatives: [] },
                };
                router.push({ pathname: '/results', params: { data: JSON.stringify(mockResult) } } as any);
              }}
            >
              {/* Source badge */}
              <View style={[styles.sourcePill, isAI ? styles.sourcePillAI : styles.sourcePillCache]}>
                <Text style={styles.sourcePillText}>
                  {isAI ? '🤖 AI Estimated' : '✅ DB Verified'}
                </Text>
              </View>

              <View style={styles.cardBody}>
                <View style={[styles.tierBadge, { backgroundColor: `${TIER_COLOR[item.tier]}22` }]}>
                  <Text style={[styles.tierLabel, { color: TIER_COLOR[item.tier] }]}>{item.tier}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.productName}>{item.name}</Text>
                  {item.brand && item.brand !== 'Generic' && (
                    <Text style={styles.brandText}>{item.brand}</Text>
                  )}
                  <Text style={styles.productCategory}>{item.category}</Text>
                </View>
                <View style={styles.resultRight}>
                  <Text style={styles.carbonValue}>{item.carbon_kg.toFixed(1)}</Text>
                  <Text style={styles.carbonUnit}>kg CO2e</Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.textMuted} style={{ marginTop: 4 }} />
                </View>
              </View>

              {/* Size pills preview */}
              {Array.isArray(item.sizes) && item.sizes.length > 0 && (
                <View style={styles.sizesPreview}>
                  {item.sizes.map((s: any, i: number) => (
                    <View key={i} style={[
                      styles.sizePill,
                      i === (item.default_size_idx || 0) && styles.sizePillActive
                    ]}>
                      <Text style={[
                        styles.sizePillText,
                        i === (item.default_size_idx || 0) && styles.sizePillTextActive
                      ]}>{s.size}</Text>
                    </View>
                  ))}
                </View>
              )}
            </TouchableOpacity>
          );
        }}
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
  searchBtn: { backgroundColor: colors.gold, borderRadius: 14, paddingHorizontal: 18, justifyContent: 'center', alignItems: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 8, gap: 8 },
  speedLabel: { color: colors.textMuted, fontSize: 12 },
  aiPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.gold, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  aiPillText: { color: colors.bgPrimary, fontSize: 10, fontWeight: '700' },
  loaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 20 },
  loadingText: { color: colors.textSecondary, fontSize: 14 },
  emptyState: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 40 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  list: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 60 },
  resultCard: { backgroundColor: colors.bgCard, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  sourcePill: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start', marginBottom: 8 },
  sourcePillCache: { backgroundColor: 'rgba(127,176,105,0.15)', borderWidth: 1, borderColor: 'rgba(127,176,105,0.3)' },
  sourcePillAI: { backgroundColor: 'rgba(232,196,106,0.15)', borderWidth: 1, borderColor: 'rgba(232,196,106,0.3)' },
  sourcePillText: { fontSize: 10, fontWeight: '700', color: colors.textSecondary },
  cardBody: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tierBadge: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tierLabel: { fontSize: 18, fontWeight: '800' },
  productName: { fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginBottom: 1 },
  brandText: { fontSize: 11, color: colors.gold, fontWeight: '600', marginBottom: 1 },
  productCategory: { fontSize: 11, color: colors.textMuted, textTransform: 'capitalize' },
  resultRight: { alignItems: 'flex-end' },
  carbonValue: { fontSize: 20, fontWeight: '800', color: colors.textPrimary },
  carbonUnit: { fontSize: 10, color: colors.textMuted },
  sizesPreview: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  sizePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: colors.bgCardElevated, borderWidth: 1, borderColor: colors.border },
  sizePillActive: { borderColor: colors.gold, backgroundColor: 'rgba(232,196,106,0.12)' },
  sizePillText: { fontSize: 11, color: colors.textSecondary },
  sizePillTextActive: { color: colors.gold, fontWeight: '700' },
});

