import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { colors, spacing, radius, font } from '../constants/theme'

const TYPE_LABELS: Record<string, string> = {
  PLANTING: 'Plantio',
  FERTILIZING: 'Adubacao',
  SPRAYING: 'Aplicacao',
  IRRIGATION: 'Irrigacao',
  HARVEST: 'Colheita',
  SOIL_ANALYSIS: 'Analise Solo',
  OBSERVATION: 'Observacao',
  MAINTENANCE: 'Manutencao',
  OTHER: 'Outro',
}

const SYNC_CONFIG: Record<string, { color: string; label: string }> = {
  PENDING: { color: colors.yellow, label: 'Pendente' },
  SYNCED: { color: colors.green400, label: 'Sincronizado' },
  CONFLICT: { color: colors.red, label: 'Conflito' },
  ERROR: { color: colors.red, label: 'Erro' },
}

interface Props {
  activity: {
    id: string
    type: string
    description: string
    date: string
    area?: number
    syncStatus: string
  }
}

export default function ActivityCard({ activity }: Props) {
  const sync = SYNC_CONFIG[activity.syncStatus] ?? SYNC_CONFIG.PENDING

  const dateStr = (() => {
    try {
      return format(new Date(activity.date), "d MMM yyyy", { locale: ptBR })
    } catch {
      return activity.date
    }
  })()

  return (
    <View style={s.card}>
      <View style={s.header}>
        <View style={s.typeBadge}>
          <Text style={s.typeText}>{TYPE_LABELS[activity.type] ?? activity.type}</Text>
        </View>
        <View style={[s.syncDot, { backgroundColor: sync.color }]} />
        <Text style={[s.syncLabel, { color: sync.color }]}>{sync.label}</Text>
      </View>
      <Text style={s.description} numberOfLines={2}>{activity.description}</Text>
      <View style={s.footer}>
        <Text style={s.date}>{dateStr}</Text>
        {activity.area != null && (
          <Text style={s.area}>{activity.area.toFixed(1)} ha</Text>
        )}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.bgBorder,
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xs },
  typeBadge: {
    backgroundColor: colors.green900,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    marginRight: spacing.sm,
  },
  typeText: { color: colors.green400, fontSize: font.sm, fontWeight: '700' },
  syncDot: { width: 6, height: 6, borderRadius: 3, marginRight: 4 },
  syncLabel: { fontSize: font.sm },
  description: { fontSize: font.md, color: colors.textPrimary, marginBottom: spacing.sm, lineHeight: 20 },
  footer: { flexDirection: 'row', justifyContent: 'space-between' },
  date: { fontSize: font.sm, color: colors.textMuted },
  area: { fontSize: font.sm, color: colors.textSecondary },
})
