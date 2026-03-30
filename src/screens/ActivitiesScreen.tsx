import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { getActivities } from '../database/db'
import { useSyncStore } from '../stores/sync.store'
import { useAuthStore } from '../stores/auth.store'
import { colors, spacing, radius, font } from '../constants/theme'
import ActivityCard from '../components/ActivityCard'
import SyncStatusBar from '../components/SyncStatusBar'
import { RootStackParams } from '../navigation'

type Nav = NativeStackNavigationProp<RootStackParams>

export default function ActivitiesScreen() {
  const navigation = useNavigation<Nav>()
  const { user } = useAuthStore()
  const { sync } = useSyncStore()
  const [activities, setActivities] = useState<any[]>([])
  const [refreshing, setRefreshing] = useState(false)

  const farmId = user?.farmId ?? ''

  const load = useCallback(async () => {
    const acts = await getActivities(farmId, 100)
    setActivities(acts)
  }, [farmId])

  useEffect(() => { load() }, [load])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await sync(farmId)
    await load()
    setRefreshing(false)
  }, [farmId, sync, load])

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <SyncStatusBar />
      <View style={s.header}>
        <Text style={s.title}>Atividades</Text>
        <TouchableOpacity style={s.addBtn} onPress={() => navigation.navigate('NewActivity')}>
          <Text style={s.addBtnText}>+ Nova</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={activities}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ActivityCard activity={item} />}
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
            <Text style={s.emptyText}>Nenhuma atividade encontrada.</Text>
            <Text style={s.emptyHint}>Toque em "+ Nova" para registrar offline.</Text>
          </View>
        }
      />
    </SafeAreaView>
  )
}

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
  list: { padding: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  empty: { alignItems: 'center', paddingVertical: spacing.xl },
  emptyText: { color: colors.textMuted, fontSize: font.md },
  emptyHint: { color: colors.textMuted, fontSize: font.sm, marginTop: spacing.xs },
})
