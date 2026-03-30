import React, { useState, useEffect } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useAuthStore } from '../stores/auth.store'
import { useSyncStore } from '../stores/sync.store'
import { upsertHarvest, getFields, LocalField } from '../database/db'
import { colors, spacing, radius, font } from '../constants/theme'

export default function NewHarvestScreen() {
  const navigation = useNavigation()
  const { user } = useAuthStore()
  const { refreshPendingCount } = useSyncStore()

  const [fieldId, setFieldId] = useState<string>('')
  const [fields, setFields] = useState<LocalField[]>([])
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [quantity, setQuantity] = useState('')
  const [area, setArea] = useState('')
  const [humidity, setHumidity] = useState('')
  const [salePrice, setSalePrice] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const farmId = user?.farmId ?? ''

  useEffect(() => {
    getFields(farmId).then((f) => {
      setFields(f)
      if (f.length > 0) setFieldId(f[0].id)
    })
  }, [farmId])

  async function handleSave() {
    if (!quantity.trim() || isNaN(parseFloat(quantity))) {
      Alert.alert('Campo obrigatorio', 'Informe a quantidade colhida.')
      return
    }
    if (!area.trim() || isNaN(parseFloat(area))) {
      Alert.alert('Campo obrigatorio', 'Informe a area colhida em hectares.')
      return
    }
    if (!fieldId) {
      Alert.alert('Campo obrigatorio', 'Selecione um talhao.')
      return
    }

    setSaving(true)
    try {
      const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2)}`
      const now = new Date().toISOString()
      const qty = parseFloat(quantity)
      const areaHa = parseFloat(area)
      const yieldPerHa = qty / areaHa

      const harvest = {
        id: localId,
        localId,
        farmId,
        fieldId,
        date,
        quantity: qty,
        area: areaHa,
        yieldPerHa,
        humidity: humidity ? parseFloat(humidity) : undefined,
        salePrice: salePrice ? parseFloat(salePrice) : undefined,
        notes: notes.trim() || undefined,
        syncStatus: 'PENDING' as const,
        createdAt: now,
        rawJson: JSON.stringify({
          localId,
          farmId,
          fieldId,
          date,
          quantity: qty,
          area: areaHa,
          yieldPerHa,
          humidity: humidity ? parseFloat(humidity) : undefined,
          salePrice: salePrice ? parseFloat(salePrice) : undefined,
          notes: notes.trim() || undefined,
          createdAt: now,
        }),
      }

      await upsertHarvest(harvest)
      await refreshPendingCount()
      navigation.goBack()
    } catch {
      Alert.alert('Erro', 'Nao foi possivel salvar a colheita.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={s.container}
    >
      <ScrollView contentContainerStyle={s.scroll}>
        {/* Field selector */}
        {fields.length > 0 && (
          <>
            <Text style={s.label}>Talhao *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipScroll}>
              {fields.map((f) => (
                <TouchableOpacity
                  key={f.id}
                  style={[s.chip, fieldId === f.id && s.chipActive]}
                  onPress={() => setFieldId(f.id)}
                >
                  <Text style={[s.chipText, fieldId === f.id && s.chipTextActive]}>
                    {f.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}

        <Text style={s.label}>Data</Text>
        <TextInput
          style={s.input}
          value={date}
          onChangeText={setDate}
          placeholder="AAAA-MM-DD"
          placeholderTextColor={colors.textMuted}
          keyboardType="numeric"
        />

        <Text style={s.label}>Quantidade (kg) *</Text>
        <TextInput
          style={s.input}
          value={quantity}
          onChangeText={setQuantity}
          placeholder="Ex: 150000"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
        />

        <Text style={s.label}>Area colhida (ha) *</Text>
        <TextInput
          style={s.input}
          value={area}
          onChangeText={setArea}
          placeholder="Ex: 50.0"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
        />

        {quantity && area && !isNaN(parseFloat(quantity)) && !isNaN(parseFloat(area)) && (
          <View style={s.calcBanner}>
            <Text style={s.calcText}>
              Produtividade: {(parseFloat(quantity) / parseFloat(area)).toFixed(0)} kg/ha
            </Text>
          </View>
        )}

        <Text style={s.label}>Umidade (%) — opcional</Text>
        <TextInput
          style={s.input}
          value={humidity}
          onChangeText={setHumidity}
          placeholder="Ex: 14.0"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
        />

        <Text style={s.label}>Preco por kg (R$) — opcional</Text>
        <TextInput
          style={s.input}
          value={salePrice}
          onChangeText={setSalePrice}
          placeholder="Ex: 0.85"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
        />

        <Text style={s.label}>Observacoes — opcional</Text>
        <TextInput
          style={[s.input, s.inputMulti]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Observacoes sobre a colheita..."
          placeholderTextColor={colors.textMuted}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />

        <View style={s.offlineBanner}>
          <Text style={s.offlineText}>
            Salvo localmente. Sera sincronizado quando online.
          </Text>
        </View>

        <TouchableOpacity
          style={[s.saveBtn, saving && s.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color={colors.bgBase} />
            : <Text style={s.saveBtnText}>Registrar Colheita</Text>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgBase },
  scroll: { padding: spacing.md, paddingBottom: spacing.xl },
  label: {
    fontSize: font.sm, color: colors.textSecondary, marginBottom: spacing.xs,
    fontWeight: '600', marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.bgInput, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.bgBorder,
    padding: spacing.md, color: colors.textPrimary, fontSize: font.md,
  },
  inputMulti: { height: 80 },
  chipScroll: { marginBottom: spacing.sm },
  chip: {
    backgroundColor: colors.bgCard, borderRadius: radius.full,
    paddingHorizontal: spacing.md, paddingVertical: spacing.xs,
    marginRight: spacing.xs, borderWidth: 1, borderColor: colors.bgBorder,
  },
  chipActive: { backgroundColor: colors.green900, borderColor: colors.green500 },
  chipText: { color: colors.textMuted, fontSize: font.sm, fontWeight: '600' },
  chipTextActive: { color: colors.green400 },
  calcBanner: {
    backgroundColor: colors.green900, borderRadius: radius.md, padding: spacing.sm,
    marginTop: spacing.sm, borderWidth: 1, borderColor: colors.green500,
  },
  calcText: { color: colors.green400, fontSize: font.sm, fontWeight: '700', textAlign: 'center' },
  offlineBanner: {
    backgroundColor: colors.bgCard, borderRadius: radius.md, padding: spacing.sm,
    marginTop: spacing.lg, borderWidth: 1, borderColor: colors.bgBorder,
  },
  offlineText: { color: colors.textMuted, fontSize: font.sm },
  saveBtn: {
    backgroundColor: colors.green500, borderRadius: radius.md,
    padding: spacing.md, alignItems: 'center', marginTop: spacing.md,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: colors.bgBase, fontSize: font.lg, fontWeight: '700' },
})
