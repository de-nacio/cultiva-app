import * as Network from 'expo-network'
import { api } from './api'
import {
  getSyncMeta,
  setSyncMeta,
  getPendingActivities,
  markActivitySynced,
  upsertActivity,
  upsertField,
  upsertAlert,
  upsertHarvest,
  markHarvestSynced,
  getPendingHarvests,
  upsertInput,
} from '../database/db'
import { notifyNewAlert } from './notifications.service'

export interface SyncResult {
  synced: number
  conflicts: number
  errors: number
  serverTimestamp: string
  pulled: number
}

export async function isOnline(): Promise<boolean> {
  const state = await Network.getNetworkStateAsync()
  return state.isConnected === true && state.isInternetReachable !== false
}

export async function syncPull(farmId: string): Promise<number> {
  const since = await getSyncMeta('last_pull_at')
  const params = since ? { since } : {}
  const { data } = await api.get('/sync/pull', { params })

  let count = 0

  for (const activity of data.activities ?? []) {
    await upsertActivity({
      id: activity.id,
      localId: activity.localId ?? activity.id,
      farmId: activity.farmId ?? farmId,
      fieldId: activity.fieldId,
      type: activity.type,
      description: activity.description,
      date: activity.date,
      area: activity.area,
      syncStatus: 'SYNCED',
      createdAt: activity.createdAt,
      rawJson: JSON.stringify(activity),
    })
    count++
  }

  for (const field of data.fields ?? []) {
    await upsertField({
      id: field.id,
      farmId: field.farmId ?? farmId,
      name: field.name,
      area: field.area,
      cropType: field.cropType,
      soilType: field.soilType,
      irrigated: field.irrigated ?? false,
      rawJson: JSON.stringify(field),
    })
  }

  for (const alert of data.alerts ?? []) {
    await upsertAlert({
      id: alert.id,
      farmId: alert.farmId ?? farmId,
      severity: alert.severity,
      title: alert.title,
      message: alert.message,
      type: alert.type,
      read: alert.read ?? false,
      createdAt: alert.createdAt,
    })
    if (!alert.read) {
      await notifyNewAlert(alert.id, alert.title, alert.message).catch(() => {})
    }
  }

  for (const harvest of data.harvests ?? []) {
    await upsertHarvest({
      id: harvest.id,
      localId: harvest.localId ?? harvest.id,
      farmId: harvest.farmId ?? farmId,
      fieldId: harvest.fieldId ?? '',
      date: harvest.date,
      quantity: harvest.quantity,
      area: harvest.area ?? 0,
      yieldPerHa: harvest.yieldPerHa ?? 0,
      humidity: harvest.humidity,
      salePrice: harvest.salePrice,
      notes: harvest.notes,
      syncStatus: 'SYNCED',
      createdAt: harvest.createdAt,
      rawJson: JSON.stringify(harvest),
    })
    count++
  }

  for (const input of data.inputs ?? []) {
    await upsertInput({
      id: input.id,
      farmId: input.farmId ?? farmId,
      name: input.name,
      category: input.category,
      quantity: input.quantity,
      unit: input.unit,
      costPerUnit: input.costPerUnit,
      supplier: input.supplier,
      rawJson: JSON.stringify(input),
    })
  }

  await setSyncMeta('last_pull_at', data.serverTimestamp)
  return count
}

export async function syncPush(): Promise<{ synced: number; conflicts: number; errors: number }> {
  const [pendingActivities, pendingHarvests] = await Promise.all([
    getPendingActivities(),
    getPendingHarvests(),
  ])

  if (pendingActivities.length === 0 && pendingHarvests.length === 0) {
    return { synced: 0, conflicts: 0, errors: 0 }
  }

  const lastSyncAt = await getSyncMeta('last_push_at')

  const { data } = await api.post<{ synced: number; conflicts: number; errors: number; serverTimestamp: string }>(
    '/sync/push',
    {
      deviceId: await getOrCreateDeviceId(),
      lastSyncAt,
      activities: pendingActivities.map((a) => JSON.parse(a.rawJson)),
      harvests: pendingHarvests.map((h) => JSON.parse(h.rawJson)),
    },
  )

  for (const a of pendingActivities) {
    await markActivitySynced(a.localId)
  }
  for (const h of pendingHarvests) {
    await markHarvestSynced(h.localId)
  }

  await setSyncMeta('last_push_at', data.serverTimestamp)
  return { synced: data.synced, conflicts: data.conflicts, errors: data.errors }
}

export async function fullSync(farmId: string): Promise<SyncResult> {
  const online = await isOnline()
  if (!online) throw new Error('offline')

  const [pulled, pushResult] = await Promise.all([
    syncPull(farmId),
    syncPush(),
  ])

  return { ...pushResult, pulled, serverTimestamp: new Date().toISOString() }
}

async function getOrCreateDeviceId(): Promise<string> {
  const existing = await getSyncMeta('device_id')
  if (existing) return existing
  const id = `mobile-${Date.now()}-${Math.random().toString(36).slice(2)}`
  await setSyncMeta('device_id', id)
  return id
}
