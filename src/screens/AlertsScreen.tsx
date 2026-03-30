import React, { useEffect, useState, useCallback } from 'react'
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useAuthStore } from '../stores/auth.store'
import { useSyncStore } from '../stores/sync.store'
import { getAlerts, markAlertRead, LocalAlert } from '../database/db'
import { colors, spacing, radius, font } from '../constants/theme'
import SyncStatusBar from '../components/SyncStatusBar'

const SEVERITY_COLORS: Record<string, string> = {
  INFO: colors.blue,
  WARNING: colors.yellow,
  DANGER: colors.red,
}

const SEVERITY_LABELS: Record<string, string> = {
  INFO: 'Info',
  WARNING: 'Atencao',
  DANGER: 'Critico',
}

export default function AlertsScreen() {
  const { user } = useAuthStore()
  const { sync } = useSyncStore()
  const [alerts, setAlerts] = useState<LocalAlert[]>([])
  const [refreshing, setRefreshing] = useState(false)
  const farmId = user?.farmId ?? ''

  const load = useCallback(async () => {
    const a = await getAlerts(farmId)
    setAlerts(a)
  }, [farmId])

  useEffect(() => { load() }, [load])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await sync(farmId)
    await load()
    setRefreshing(false)
  }, [farmId, sync, load])

  const handleRead = useCallback(async (id: string) => {
    await markAlertRead(id)
    await load()
  }, [load])

  const unread = alerts.filter((a) => !a.read).length

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <SyncStatusBar />
      <View style={s.header}>
        <Text style={s.title}>Alertas</Text>
        {unread > 0 && (
          <View style={s.badge}>
            <Text style={s.badgeText}>{unread} novos</Text>
          </View>
        )}
      </View>

      <FlatList
        data={alerts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <AlertCard alert={item} onRead={() => handleRead(item.id)} />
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
            <Text style={s.emptyText}>Nenhum alerta.</Text>
          </View>
        }
      />
    </SafeAreaView>
  )
}

function AlertCard({ alert, onRead }: { alert: LocalAlert; onRead: () => void }) {
  const severityColor = SEVERITY_COLORS[alert.severity] ?? colors.blue
  const dateStr = (() => {
    try {
      return format(new Date(alert.createdAt), "d MMM 'as' HH:mm", { locale: ptBR })
    } catch {
      return alert.createdAt
    }
  })()

  return (
    <TouchableOpacity
      style={[ac.card, !alert.read && ac.unread]}
      onPress={onRead}
      activeOpacity={0.7}
    >
      <View style={[ac.severityBar, { backgroundColor: severityColor }]} />
      <View style={ac.content}>
        <View style={ac.row}>
          <Text style={[ac.severity, { color: severityColor }]}>
            {SEVERITY_LABELS[alert.severity] ?? alert.severity}
          </Text>
          {!alert.read && <View style={ac.dot} />}
          <Text style={ac.date}>{dateStr}</Text>
        </View>
        <Text style={ac.title}>{alert.title}</Text>
        <Text style={ac.message} numberOfLines={2}>{alert.message}</Text>
      </View>
    </TouchableOpacity>
  )
}

const ac = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.bgBorder,
    overflow: 'hidden',
  },
  unread: { borderColor: colors.green900 },
  severityBar: { width: 4 },
  content: { flex: 1, padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  severity: { fontSize: font.sm, fontWeight: '700', marginRight: spacing.xs },
  dot: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: colors.green400, marginRight: spacing.xs,
  },
  date: { fontSize: font.sm, color: colors.textMuted, marginLeft: 'auto' },
  title: { fontSize: font.md, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 },
  message: { fontSize: font.sm, color: colors.textMuted, lineHeight: 18 },
})

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgBase },
  header: {
    flexDirection: 'row', alignItems: 'center',
    padding: spacing.md, paddingBottom: spacing.sm,
  },
  title: { fontSize: font.xxl, fontWeight: '700', color: colors.textPrimary },
  badge: {
    backgroundColor: colors.red, borderRadius: radius.full,
    paddingHorizontal: spacing.sm, paddingVertical: 2, marginLeft: spacing.sm,
  },
  badgeText: { color: colors.white, fontSize: font.sm, fontWeight: '700' },
  list: { padding: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  empty: { alignItems: 'center', paddingVertical: spacing.xl },
  emptyText: { color: colors.textMuted, fontSize: font.md },
})
