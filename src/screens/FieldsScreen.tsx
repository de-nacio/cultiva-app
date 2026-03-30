import React, { useEffect, useState, useCallback } from 'react'
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuthStore } from '../stores/auth.store'
import { useSyncStore } from '../stores/sync.store'
import { getFields, LocalField } from '../database/db'
import { colors, spacing, radius, font } from '../constants/theme'
import SyncStatusBar from '../components/SyncStatusBar'

const CROP_LABELS: Record<string, string> = {
  SOY: 'Soja', CORN: 'Milho', COTTON: 'Algodao', SUGARCANE: 'Cana',
  COFFEE: 'Cafe', WHEAT: 'Trigo', RICE: 'Arroz', BEANS: 'Feijao',
  CATTLE: 'Pecuaria', OTHER: 'Outro',
}

export default function FieldsScreen() {
  const { user } = useAuthStore()
  const { sync } = useSyncStore()
  const [fields, setFields] = useState<LocalField[]>([])
  const [refreshing, setRefreshing] = useState(false)
  const farmId = user?.farmId ?? ''

  const load = useCallback(async () => {
    const f = await getFields(farmId)
    setFields(f)
  }, [farmId])

  useEffect(() => { load() }, [load])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await sync(farmId)
    await load()
    setRefreshing(false)
  }, [farmId, sync, load])

  const totalArea = fields.reduce((sum, f) => sum + f.area, 0)

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <SyncStatusBar />
      <View style={s.header}>
        <Text style={s.title}>Talhoes</Text>
        <Text style={s.sub}>{fields.length} talhoes • {totalArea.toFixed(1)} ha total</Text>
      </View>

      <FlatList
        data={fields}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <FieldCard field={item} />}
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
            <Text style={s.emptyText}>Nenhum talhao sincronizado.</Text>
            <Text style={s.emptyHint}>Puxe para baixo para sincronizar.</Text>
          </View>
        }
      />
    </SafeAreaView>
  )
}

function FieldCard({ field }: { field: LocalField }) {
  return (
    <View style={fc.card}>
      <View style={fc.row}>
        <Text style={fc.name}>{field.name}</Text>
        <View style={fc.cropBadge}>
          <Text style={fc.cropText}>{CROP_LABELS[field.cropType] ?? field.cropType}</Text>
        </View>
      </View>
      <View style={fc.row}>
        <Text style={fc.area}>{field.area.toFixed(1)} ha</Text>
        {field.irrigated && <Text style={fc.irrigated}>Irrigado</Text>}
        {field.soilType && <Text style={fc.soil}>{field.soilType}</Text>}
      </View>
    </View>
  )
}

const fc = StyleSheet.create({
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.bgBorder,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  name: { fontSize: font.lg, fontWeight: '700', color: colors.textPrimary, flex: 1 },
  cropBadge: {
    backgroundColor: colors.green900, borderRadius: radius.full,
    paddingHorizontal: spacing.sm, paddingVertical: 2,
  },
  cropText: { color: colors.green400, fontSize: font.sm, fontWeight: '600' },
  area: { fontSize: font.md, color: colors.textSecondary, fontWeight: '600' },
  irrigated: { fontSize: font.sm, color: colors.blue, marginLeft: spacing.sm },
  soil: { fontSize: font.sm, color: colors.textMuted, marginLeft: spacing.sm },
})

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgBase },
  header: { padding: spacing.md, paddingBottom: spacing.sm },
  title: { fontSize: font.xxl, fontWeight: '700', color: colors.textPrimary },
  sub: { fontSize: font.sm, color: colors.textMuted, marginTop: 2 },
  list: { padding: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  empty: { alignItems: 'center', paddingVertical: spacing.xl },
  emptyText: { color: colors.textMuted, fontSize: font.md },
  emptyHint: { color: colors.textMuted, fontSize: font.sm, marginTop: spacing.xs },
})
