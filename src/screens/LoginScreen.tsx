import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuthStore } from '../stores/auth.store'
import { colors, spacing, radius, font } from '../constants/theme'

export default function LoginScreen() {
  const [email, setEmail] = useState('admin@fazendaboavista.com')
  const [password, setPassword] = useState('senha123')
  const { login, isLoading, error, clearError } = useAuthStore()

  async function handleLogin() {
    clearError()
    try {
      await login(email.trim(), password)
    } catch {
      Alert.alert('Erro', error ?? 'Falha no login')
    }
  }

  return (
    <SafeAreaView style={s.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={s.inner}
      >
        <View style={s.header}>
          <Text style={s.logo}>CULTIVA</Text>
          <Text style={s.subtitle}>Gestao Rural Inteligente</Text>
        </View>

        <View style={s.form}>
          <Text style={s.label}>E-mail</Text>
          <TextInput
            style={s.input}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            placeholderTextColor={colors.textMuted}
            placeholder="seu@email.com"
          />

          <Text style={s.label}>Senha</Text>
          <TextInput
            style={s.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            placeholderTextColor={colors.textMuted}
            placeholder="••••••••"
          />

          {error && <Text style={s.errorText}>{error}</Text>}

          <TouchableOpacity
            style={[s.button, isLoading && s.buttonDisabled]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading
              ? <ActivityIndicator color={colors.bgBase} />
              : <Text style={s.buttonText}>Entrar</Text>}
          </TouchableOpacity>
        </View>

        <Text style={s.footer}>Funciona offline. Sincroniza quando conectado.</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgBase },
  inner: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  header: { alignItems: 'center', marginBottom: spacing.xl * 1.5 },
  logo: {
    fontSize: font.xxxl + 4,
    fontWeight: '900',
    color: colors.green400,
    letterSpacing: 8,
  },
  subtitle: { fontSize: font.md, color: colors.textMuted, marginTop: spacing.xs, letterSpacing: 1 },
  form: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.bgBorder,
  },
  label: { fontSize: font.sm, color: colors.textSecondary, marginBottom: spacing.xs, fontWeight: '600' },
  input: {
    backgroundColor: colors.bgInput,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.bgBorder,
    padding: spacing.md,
    color: colors.textPrimary,
    fontSize: font.md,
    marginBottom: spacing.md,
  },
  errorText: { color: colors.red, fontSize: font.sm, marginBottom: spacing.sm },
  button: {
    backgroundColor: colors.green500,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: colors.bgBase, fontSize: font.lg, fontWeight: '700' },
  footer: { textAlign: 'center', color: colors.textMuted, fontSize: font.sm, marginTop: spacing.xl },
})
