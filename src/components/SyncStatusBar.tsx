import React from 'react'
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native'
import { useSyncStore } from '../stores/sync.store'
import { colors, spacing, font } from '../constants/theme'

export default function SyncStatusBar() {
  const { phase, pendingCount, conflicts } = useSyncStore()

  if (phase === 'idle' && pendingCount === 0) return null

  const config: Record<string, { bg: string; text: string; icon?: string }> = {
    syncing: { bg: colors.bgBorder, text: 'Sincronizando...', icon: '↺' },
    success: { bg: colors.green900, text: 'Sincronizado', icon: '✓' },
    error: { bg: '#3b1010', text: 'Erro na sincronizacao', icon: '✕' },
    offline: { bg: '#2a2508', text: 'Sem conexao — dados locais', icon: '○' },
    idle: { bg: colors.bgBorder, text: `${pendingCount} pendente${pendingCount !== 1 ? 's' : ''}` },
  }

  const c = config[phase] ?? config.idle

  return (
    <View style={[s.bar, { backgroundColor: c.bg }]}>
      {phase === 'syncing'
        ? <ActivityIndicator size="small" color={colors.green400} style={s.icon} />
        : c.icon && <Text style={s.icon}>{c.icon}</Text>}
      <Text style={s.text}>{c.text}</Text>
      {conflicts > 0 && (
        <Text style={s.conflicts}> • {conflicts} conflito{conflicts !== 1 ? 's' : ''}</Text>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  icon: { marginRight: spacing.xs, color: colors.green400, fontSize: font.sm },
  text: { fontSize: font.sm, color: colors.textSecondary, fontWeight: '600' },
  conflicts: { fontSize: font.sm, color: colors.yellow },
})
