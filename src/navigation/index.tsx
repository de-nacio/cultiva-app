import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Text } from 'react-native'

import { useAuthStore } from '../stores/auth.store'
import { colors } from '../constants/theme'

import LoginScreen from '../screens/LoginScreen'
import DashboardScreen from '../screens/DashboardScreen'
import ActivitiesScreen from '../screens/ActivitiesScreen'
import NewActivityScreen from '../screens/NewActivityScreen'
import FieldsScreen from '../screens/FieldsScreen'
import HarvestsScreen from '../screens/HarvestsScreen'
import NewHarvestScreen from '../screens/NewHarvestScreen'
import InputsScreen from '../screens/InputsScreen'
import AlertsScreen from '../screens/AlertsScreen'

export type RootStackParams = {
  Auth: undefined
  Main: undefined
  NewActivity: undefined
  NewHarvest: undefined
}

export type TabParams = {
  Dashboard: undefined
  Activities: undefined
  Fields: undefined
  Harvests: undefined
  Inputs: undefined
  Alerts: undefined
}

const Stack = createNativeStackNavigator<RootStackParams>()
const Tab = createBottomTabNavigator<TabParams>()

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const icons: Record<string, string> = {
    Dashboard: '⊞',
    Activities: '✓',
    Fields: '◈',
    Harvests: '🌾',
    Inputs: '📦',
    Alerts: '⚑',
  }
  return (
    <Text style={{ fontSize: 16, color: focused ? colors.green400 : colors.textMuted }}>
      {icons[name] ?? '•'}
    </Text>
  )
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bgCard,
          borderTopColor: colors.bgBorder,
          paddingBottom: 8,
          paddingTop: 6,
          height: 62,
        },
        tabBarActiveTintColor: colors.green400,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ tabBarLabel: 'Painel' }} />
      <Tab.Screen name="Activities" component={ActivitiesScreen} options={{ tabBarLabel: 'Atividades' }} />
      <Tab.Screen name="Fields" component={FieldsScreen} options={{ tabBarLabel: 'Talhões' }} />
      <Tab.Screen name="Harvests" component={HarvestsScreen} options={{ tabBarLabel: 'Colheitas' }} />
      <Tab.Screen name="Inputs" component={InputsScreen} options={{ tabBarLabel: 'Insumos' }} />
      <Tab.Screen name="Alerts" component={AlertsScreen} options={{ tabBarLabel: 'Alertas' }} />
    </Tab.Navigator>
  )
}

export default function Navigation() {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) return null

  return (
    <NavigationContainer
      theme={{
        dark: true,
        colors: {
          primary: colors.green500,
          background: colors.bgBase,
          card: colors.bgCard,
          text: colors.textPrimary,
          border: colors.bgBorder,
          notification: colors.red,
        },
        fonts: {
          regular: { fontFamily: 'System', fontWeight: '400' },
          medium: { fontFamily: 'System', fontWeight: '500' },
          bold: { fontFamily: 'System', fontWeight: '700' },
          heavy: { fontFamily: 'System', fontWeight: '900' },
        },
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen
              name="NewActivity"
              component={NewActivityScreen}
              options={{
                presentation: 'modal',
                headerShown: true,
                title: 'Nova Atividade',
                headerStyle: { backgroundColor: colors.bgCard },
                headerTintColor: colors.textPrimary,
              }}
            />
            <Stack.Screen
              name="NewHarvest"
              component={NewHarvestScreen}
              options={{
                presentation: 'modal',
                headerShown: true,
                title: 'Registrar Colheita',
                headerStyle: { backgroundColor: colors.bgCard },
                headerTintColor: colors.textPrimary,
              }}
            />
          </>
        ) : (
          <Stack.Screen name="Auth" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  )
}
