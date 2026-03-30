import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuthStore } from '../stores/auth.store'
import { useSyncStore } from '../stores/sync.store'
import { getActivities, getAlerts, getUnreadAlertCount } from '../database/db'
import { api } from '../services/api'
import { colors, spacing, radius, font } from '../constants/theme'
import SyncStatusBar from '../components/SyncStatusBar'
import ActivityCard from '../components/ActivityCard'

export default function DashboardScreen() {
  const { user } = useAuthStore()
  const { sync, phase } = useSyncStore()
  const [activities, setActivities] = useState<any[]>([])
  const [unreadAlerts, setUnreadAlerts] = useState(0)
  const [weatherSummary, setWeatherSummary] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const farmId = user?.farmId ?? ''

  const loadLocal = useCallback(async () => {
    const [acts, count] = await Promise.all([
      getActivities(farmId, 5),
      getUnreadAlertCount(farmId),
    ])
    setActivities(acts)
    setUnreadAlerts(count)
  }, [farmId])

  const loadWeather = useCallback(async () => {
    try {
      const { data } = await api.get('/weather')
      const w = data?.current
      if (w) setWeatherSummary(`${Math.round(w.temperature)}°C — ${w.condition}`)
    } catch {
      // offline, ignore
    }
  }, [])

  useEffect(() => {
    loadLocal()
    loadWeather()
  }, [loadLocal, loadWeather])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await sync(farmId)
    await loadLocal()
    await loadWeather()
    setRefreshing(false)
  }, [farmId, sync, loadLocal, loadWeather])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
  const firstName = user?.name?.split(' ')[0] ?? 'Usuário'

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <SyncStatusBar />
      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.green500}
            colors={[colors.green500]}
          />
        }
      >
        {/* Header */}
        <View style={s.header}>
          <View>
            <Text style={s.greeting}>{greeting}, {firstName}</Text>
            <Text style={s.farmName}>{user?.role}</Text>
          </View>
          <View style={s.syncBadge}>
            {phase === 'syncing'
              ? <ActivityIndicator size="small" color={colors.green400} />
              : <Text style={s.syncBadgeText}>↺</Text>
            }
          </View>
        </View>

        {/* Stats row */}
        <View style={s.statsRow}>
          <StatCard label="Atividades" value={activities.length.toString()} sub="recentes" />
          <StatCard label="Alertas" value={unreadAlerts.toString()} sub="nao lidos" accent={unreadAlerts > 0} />
          {weatherSummary && (
            <StatCard label="Clima" value={weatherSummary.split('—')[0].trim()} sub={weatherSummary.split('—')[1]?.trim()} />
          )}
        </View>

        {/* Recent activities */}
        <Text style={s.sectionTitle}>Atividades Recentes</Text>
        {activities.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyText}>Nenhuma atividade registrada.</Text>
            <Text style={s.emptyHint}>Puxe para baixo para sincronizar.</Text>
          </View>
        ) : (
          activities.map((a) => <ActivityCard key={a.id} activity={a} />)
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <View style={[sc.card, accent && sc.accentCard]}>
      <Text style={sc.label}>{label}</Text>
      <Text style={[sc.value, accent && sc.accentValue]}>{value}</Text>
      {sub && <Text style={sc.sub}>{sub}</Text>}
    </View>
  )
}

const sc = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.bgBorder,
    marginHorizontal: spacing.xs / 2,
  },
  accentCard: { borderColor: colors.red },
  label: { fontSize: font.sm, color: colors.textMuted, marginBottom: 2 },
  value: { fontSize: font.xl, fontWeight: '700', color: colors.textPrimary },
  accentValue: { color: colors.red },
  sub: { fontSize: font.sm - 1, color: colors.textMuted, marginTop: 2 },
})

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgBase },
  scroll: { padding: spacing.md, paddingBottom: spacing.xl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  greeting: { fontSize: font.xl, fontWeight: '700', color: colors.textPrimary },
  farmName: { fontSize: font.sm, color: colors.textMuted, marginTop: 2 },
  syncBadge: {
    width: 36, height: 36, borderRadius: radius.full,
    backgroundColor: colors.bgCard, borderWidth: 1,
    borderColor: colors.bgBorder, alignItems: 'center', justifyContent: 'center',
  },
  syncBadgeText: { fontSize: font.lg, color: colors.green400 },
  statsRow: { flexDirection: 'row', marginBottom: spacing.lg },
  sectionTitle: {
    fontSize: font.lg, fontWeight: '700', color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  empty: { alignItems: 'center', paddingVertical: spacing.xl },
  emptyText: { color: colors.textMuted, fontSize: font.md },
  emptyHint: { color: colors.textMuted, fontSize: font.sm, marginTop: spacing.xs },
})
