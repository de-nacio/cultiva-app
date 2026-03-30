import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList,
  RefreshControl, SectionList,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getInputs, LocalInput } from '../database/db'
import { useSyncStore } from '../stores/sync.store'
import { useAuthStore } from '../stores/auth.store'
import { colors, spacing, radius, font } from '../constants/theme'
import SyncStatusBar from '../components/SyncStatusBar'

const CATEGORY_LABELS: Record<string, string> = {
  SEEDS: 'Sementes',
  FERTILIZERS: 'Fertilizantes',
  PESTICIDES: 'Defensivos',
  FUEL: 'Combustível',
  LUBRICANTS: 'Lubrificantes',
  PARTS: 'Peças',
  OTHER: 'Outros',
}

export default function InputsScreen() {
  const { user } = useAuthStore()
  const { sync } = useSyncStore()
  const [inputs, setInputs] = useState<LocalInput[]>([])
  const [refreshing, setRefreshing] = useState(false)

  const farmId = user?.farmId ?? ''

  const load = useCallback(async () => {
    const items = await getInputs(farmId)
    setInputs(items)
  }, [farmId])

  useEffect(() => { load() }, [load])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await sync(farmId)
    await load()
    setRefreshing(false)
  }, [farmId, sync, load])

  // Group by category
  const grouped = inputs.reduce<Record<string, LocalInput[]>>((acc, item) => {
    const cat = item.category
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(item)
    return acc
  }, {})

  const sections = Object.entries(grouped).map(([key, data]) => ({
    title: CATEGORY_LABELS[key] ?? key,
    data,
  }))

  const totalValue = inputs.reduce((sum, i) => {
    return sum + i.quantity * (i.costPerUnit ?? 0)
  }, 0)

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <SyncStatusBar />
      <View style={s.header}>
        <Text style={s.title}>Insumos</Text>
        {inputs.length > 0 && (
          <View style={s.badge}>
            <Text style={s.badgeText}>{inputs.length} itens</Text>
          </View>
        )}
      </View>

      {inputs.length > 0 && totalValue > 0 && (
        <View style={s.totalBanner}>
          <Text style={s.totalLabel}>Valor total em estoque</Text>
          <Text style={s.totalValue}>
            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalValue)}
          </Text>
        </View>
      )}

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <InputCard input={item} />}
        renderSectionHeader={({ section }) => (
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>{section.title}</Text>
          </View>
        )}
        contentContainerStyle={s.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.green500}
            colors={[colors.green500]}
          />
        }
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyText}>Nenhum insumo cadastrado.</Text>
            <Text style={s.emptyHint}>Cadastre insumos no painel web e sincronize.</Text>
          </View>
        }
      />
    </SafeAreaView>
  )
}

function InputCard({ input }: { input: LocalInput }) {
  const hasValue = input.costPerUnit !== undefined && input.costPerUnit > 0
  const totalValue = hasValue ? input.quantity * input.costPerUnit! : undefined

  return (
    <View style={ic.card}>
      <View style={ic.row}>
        <View style={ic.dot} />
        <View style={ic.info}>
          <Text style={ic.name}>{input.name}</Text>
          <Text style={ic.qty}>
            {input.quantity.toLocaleString('pt-BR')} {input.unit}
            {input.supplier ? ` · ${input.supplier}` : ''}
          </Text>
        </View>
        {totalValue !== undefined && (
          <Text style={ic.value}>
            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 }).format(totalValue)}
          </Text>
        )}
      </View>
    </View>
  )
}

const ic = StyleSheet.create({
  card: {
    backgroundColor: colors.bgCard, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.bgBorder,
    padding: spacing.md, marginBottom: spacing.xs,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: colors.green500, flexShrink: 0,
  },
  info: { flex: 1 },
  name: { fontSize: font.md, fontWeight: '600', color: colors.textPrimary },
  qty: { fontSize: font.sm, color: colors.textMuted, marginTop: 2 },
  value: { fontSize: font.sm, fontWeight: '700', color: colors.green400, flexShrink: 0 },
})

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgBase },
  header: {
    flexDirection: 'row', alignItems: 'center',
    padding: spacing.md, paddingBottom: spacing.sm,
  },
  title: { fontSize: font.xxl, fontWeight: '700', color: colors.textPrimary, flex: 1 },
  badge: {
    backgroundColor: colors.bgCard, borderRadius: radius.full,
    borderWidth: 1, borderColor: colors.bgBorder,
    paddingHorizontal: spacing.sm, paddingVertical: 2,
  },
  badgeText: { color: colors.textMuted, fontSize: font.sm, fontWeight: '600' },
  totalBanner: {
    marginHorizontal: spacing.md, marginBottom: spacing.sm,
    backgroundColor: colors.green900, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.green500,
    padding: spacing.md,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  totalLabel: { fontSize: font.sm, color: colors.textSecondary },
  totalValue: { fontSize: font.lg, fontWeight: '700', color: colors.green400 },
  sectionHeader: {
    backgroundColor: colors.bgBase,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    fontSize: font.sm, fontWeight: '700', color: colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  list: { paddingHorizontal: spacing.md, paddingTop: spacing.xs, paddingBottom: spacing.xl },
  empty: { alignItems: 'center', paddingVertical: spacing.xl },
  emptyText: { color: colors.textMuted, fontSize: font.md },
  emptyHint: { color: colors.textMuted, fontSize: font.sm, marginTop: spacing.xs, textAlign: 'center' },
})
