import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { getHarvests, LocalHarvest } from '../database/db'
import { useSyncStore } from '../stores/sync.store'
import { useAuthStore } from '../stores/auth.store'
import { colors, spacing, radius, font } from '../constants/theme'
import SyncStatusBar from '../components/SyncStatusBar'
import { RootStackParams } from '../navigation'

type Nav = NativeStackNavigationProp<RootStackParams>

export default function HarvestsScreen() {
  const navigation = useNavigation<Nav>()
  const { user } = useAuthStore()
  const { sync } = useSyncStore()
  const [harvests, setHarvests] = useState<LocalHarvest[]>([])
  const [refreshing, setRefreshing] = useState(false)

  const farmId = user?.farmId ?? ''

  const load = useCallback(async () => {
    const h = await getHarvests(farmId, 100)
    setHarvests(h)
  }, [farmId])

  useEffect(() => { load() }, [load])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await sync(farmId)
    await load()
    setRefreshing(false)
  }, [farmId, sync, load])

  const totalKg = harvests.reduce((sum, h) => sum + h.quantity, 0)
  const avgYield = harvests.length > 0
    ? harvests.reduce((sum, h) => sum + h.yieldPerHa, 0) / harvests.length
    : 0

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <SyncStatusBar />
      <View style={s.header}>
        <Text style={s.title}>Colheitas</Text>
        <TouchableOpacity style={s.addBtn} onPress={() => navigation.navigate('NewHarvest')}>
          <Text style={s.addBtnText}>+ Nova</Text>
        </TouchableOpacity>
      </View>

      {harvests.length > 0 && (
        <View style={s.statsRow}>
          <StatChip label="Total" value={`${(totalKg / 1000).toFixed(1)} t`} />
          <StatChip label="Produtividade" value={`${avgYield.toFixed(0)} kg/ha`} />
          <StatChip label="Registros" value={harvests.length.toString()} />
        </View>
      )}

      <FlatList
        data={harvests}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <HarvestCard harvest={item} />}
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
            <Text style={s.emptyText}>Nenhuma colheita registrada.</Text>
            <Text style={s.emptyHint}>Puxe para sincronizar ou toque em "+ Nova".</Text>
          </View>
        }
      />
    </SafeAreaView>
  )
}

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <View style={sc.chip}>
      <Text style={sc.chipLabel}>{label}</Text>
      <Text style={sc.chipValue}>{value}</Text>
    </View>
  )
}

function HarvestCard({ harvest }: { harvest: LocalHarvest }) {
  const dateStr = (() => {
    try {
      return format(new Date(harvest.date), "dd MMM yyyy", { locale: ptBR })
    } catch { return harvest.date }
  })()

  const isPending = harvest.syncStatus === 'PENDING'

  return (
    <View style={hc.card}>
      <View style={hc.row}>
        <View style={hc.iconBox}>
          <Text style={hc.icon}>🌾</Text>
        </View>
        <View style={hc.info}>
          <View style={hc.topRow}>
            <Text style={hc.quantity}>{harvest.quantity.toLocaleString('pt-BR')} kg</Text>
            {isPending && (
              <View style={hc.pendingBadge}>
                <Text style={hc.pendingText}>Pendente</Text>
              </View>
            )}
          </View>
          <Text style={hc.sub}>{harvest.yieldPerHa.toFixed(0)} kg/ha · {dateStr}</Text>
          {harvest.humidity !== undefined && (
            <Text style={hc.detail}>Umidade: {harvest.humidity}%</Text>
          )}
          {harvest.salePrice !== undefined && (
            <Text style={hc.detail}>
              Valor: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(harvest.quantity * harvest.salePrice)}
            </Text>
          )}
        </View>
      </View>
    </View>
  )
}

const sc = StyleSheet.create({
  chip: {
    flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.bgBorder,
    padding: spacing.sm, alignItems: 'center',
    marginHorizontal: spacing.xs / 2,
  },
  chipLabel: { fontSize: font.sm - 1, color: colors.textMuted, marginBottom: 2 },
  chipValue: { fontSize: font.md, fontWeight: '700', color: colors.green400 },
})

const hc = StyleSheet.create({
  card: {
    backgroundColor: colors.bgCard, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.bgBorder,
    padding: spacing.md, marginBottom: spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  iconBox: {
    width: 40, height: 40, borderRadius: radius.md,
    backgroundColor: colors.green900, alignItems: 'center', justifyContent: 'center',
  },
  icon: { fontSize: 20 },
  info: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: 2 },
  quantity: { fontSize: font.lg, fontWeight: '700', color: colors.textPrimary },
  pendingBadge: {
    backgroundColor: colors.bgCard, borderRadius: radius.full,
    borderWidth: 1, borderColor: colors.yellow,
    paddingHorizontal: spacing.xs, paddingVertical: 1,
  },
  pendingText: { fontSize: font.sm - 1, color: colors.yellow, fontWeight: '600' },
  sub: { fontSize: font.sm, color: colors.textMuted, marginBottom: 2 },
  detail: { fontSize: font.sm, color: colors.textSecondary },
})

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgBase },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: spacing.md, paddingBottom: spacing.sm,
  },
  title: { fontSize: font.xxl, fontWeight: '700', color: colors.textPrimary },
  addBtn: {
    backgroundColor: colors.green500, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  addBtnText: { color: colors.bgBase, fontWeight: '700', fontSize: font.md },
  statsRow: {
    flexDirection: 'row', paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm, gap: spacing.xs,
  },
  list: { padding: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  empty: { alignItems: 'center', paddingVertical: spacing.xl },
  emptyText: { color: colors.textMuted, fontSize: font.md },
  emptyHint: { color: colors.textMuted, fontSize: font.sm, marginTop: spacing.xs },
})
