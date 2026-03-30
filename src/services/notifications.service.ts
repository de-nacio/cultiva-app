import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { getSyncMeta, setSyncMeta } from '../database/db'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
})

export async function registerNotifications(): Promise<void> {
  const { status: existing } = await Notifications.getPermissionsAsync()
  let finalStatus = existing

  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync()
    finalStatus = status
  }

  if (finalStatus !== 'granted') return

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('cultiva_alerts', {
      name: 'Alertas da Fazenda',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#22c55e',
    })
  }
}

export async function notifyNewAlert(
  alertId: string,
  title: string,
  message: string,
): Promise<void> {
  const shown = await getSyncMeta(`notif_${alertId}`)
  if (shown) return

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body: message,
      data: { alertId },
      sound: true,
      ...(Platform.OS === 'android' && { channelId: 'cultiva_alerts' }),
    },
    trigger: null, // immediate
  })

  await setSyncMeta(`notif_${alertId}`, '1')
}

export function addNotificationResponseListener(
  handler: (response: Notifications.NotificationResponse) => void,
): Notifications.Subscription {
  return Notifications.addNotificationResponseReceivedListener(handler)
}
