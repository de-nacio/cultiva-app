import React, { useEffect, useRef } from 'react'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { initDatabase } from './src/database/db'
import { useAuthStore } from './src/stores/auth.store'
import { useSyncStore } from './src/stores/sync.store'
import { registerNotifications, addNotificationResponseListener } from './src/services/notifications.service'
import Navigation from './src/navigation'

export default function App() {
  const initAuth = useAuthStore((s) => s.init)
  const { sync, refreshPendingCount } = useSyncStore()
  const user = useAuthStore((s) => s.user)
  const notifSub = useRef<any>(null)

  useEffect(() => {
    async function bootstrap() {
      await initDatabase()
      await initAuth()
      await registerNotifications()
    }
    bootstrap()

    notifSub.current = addNotificationResponseListener((response) => {
      const alertId = response.notification.request.content.data?.alertId
      if (alertId) {
        // Navigation to alerts tab could be added here via navigationRef
      }
    })

    return () => {
      notifSub.current?.remove()
    }
  }, [])

  // Auto-sync on login
  useEffect(() => {
    if (user?.farmId) {
      refreshPendingCount()
      sync(user.farmId)
    }
  }, [user?.farmId])

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#080e0a" />
      <Navigation />
    </SafeAreaProvider>
  )
}
