import React, { useState, useEffect } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, Image,
} from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { useNavigation } from '@react-navigation/native'
import { useAuthStore } from '../stores/auth.store'
import { useSyncStore } from '../stores/sync.store'
import { upsertActivity } from '../database/db'
import { getFields, LocalField } from '../database/db'
import { colors, spacing, radius, font } from '../constants/theme'

const ACTIVITY_TYPES = [
  { value: 'PLANTING', label: 'Plantio' },
  { value: 'FERTILIZING', label: 'Adubacao' },
  { value: 'SPRAYING', label: 'Aplicacao' },
  { value: 'IRRIGATION', label: 'Irrigacao' },
  { value: 'HARVEST', label: 'Colheita' },
  { value: 'SOIL_ANALYSIS', label: 'Analise Solo' },
  { value: 'OBSERVATION', label: 'Observacao' },
  { value: 'MAINTENANCE', label: 'Manutencao' },
  { value: 'OTHER', label: 'Outro' },
]

export default function NewActivityScreen() {
  const navigation = useNavigation()
  const { user } = useAuthStore()
  const { refreshPendingCount } = useSyncStore()

  const [type, setType] = useState('OBSERVATION')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [area, setArea] = useState('')
  const [fieldId, setFieldId] = useState<string | undefined>()
  const [fields, setFields] = useState<LocalField[]>([])
  const [photoUri, setPhotoUri] = useState<string | undefined>()
  const [saving, setSaving] = useState(false)

  const farmId = user?.farmId ?? ''

  useEffect(() => {
    getFields(farmId).then(setFields)
  }, [farmId])

  async function handleCamera() {
    const permission = await ImagePicker.requestCameraPermissionsAsync()
    if (!permission.granted) {
      Alert.alert('Permissão necessária', 'Permita acesso à câmera nas configurações.')
      return
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
      allowsEditing: true,
      aspect: [4, 3],
    })
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri)
    }
  }

  async function handleGallery() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!permission.granted) {
      Alert.alert('Permissão necessária', 'Permita acesso à galeria nas configurações.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
      allowsEditing: true,
      aspect: [4, 3],
    })
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri)
    }
  }

  async function handleSave() {
    if (!description.trim()) {
      Alert.alert('Campo obrigatorio', 'Insira uma descricao para a atividade.')
      return
    }

    setSaving(true)
    try {
      const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2)}`
      const now = new Date().toISOString()
      const activity = {
        id: localId,
        localId,
        farmId,
        fieldId,
        type,
        description: description.trim(),
        date,
        area: area ? parseFloat(area) : undefined,
        photoUri,
        syncStatus: 'PENDING' as const,
        createdAt: now,
        rawJson: JSON.stringify({
          localId,
          farmId,
          fieldId,
          type,
          description: description.trim(),
          date,
          area: area ? parseFloat(area) : undefined,
          createdAt: now,
        }),
      }
      await upsertActivity(activity)
      await refreshPendingCount()
      navigation.goBack()
    } catch (e) {
      Alert.alert('Erro', 'Nao foi possivel salvar a atividade.')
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

        {/* Type selector */}
        <Text style={s.label}>Tipo de Atividade</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.typeScroll}>
          {ACTIVITY_TYPES.map((t) => (
            <TouchableOpacity
              key={t.value}
              style={[s.typeChip, type === t.value && s.typeChipActive]}
              onPress={() => setType(t.value)}
            >
              <Text style={[s.typeChipText, type === t.value && s.typeChipTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Field selector */}
        {fields.length > 0 && (
          <>
            <Text style={s.label}>Talhao (opcional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.typeScroll}>
              <TouchableOpacity
                style={[s.typeChip, !fieldId && s.typeChipActive]}
                onPress={() => setFieldId(undefined)}
              >
                <Text style={[s.typeChipText, !fieldId && s.typeChipTextActive]}>Nenhum</Text>
              </TouchableOpacity>
              {fields.map((f) => (
                <TouchableOpacity
                  key={f.id}
                  style={[s.typeChip, fieldId === f.id && s.typeChipActive]}
                  onPress={() => setFieldId(f.id)}
                >
                  <Text style={[s.typeChipText, fieldId === f.id && s.typeChipTextActive]}>
                    {f.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}

        {/* Description */}
        <Text style={s.label}>Descricao *</Text>
        <TextInput
          style={[s.input, s.inputMulti]}
          value={description}
          onChangeText={setDescription}
          placeholder="Descreva a atividade realizada..."
          placeholderTextColor={colors.textMuted}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        {/* Date */}
        <Text style={s.label}>Data</Text>
        <TextInput
          style={s.input}
          value={date}
          onChangeText={setDate}
          placeholder="AAAA-MM-DD"
          placeholderTextColor={colors.textMuted}
          keyboardType="numeric"
        />

        {/* Area */}
        <Text style={s.label}>Area (ha) — opcional</Text>
        <TextInput
          style={s.input}
          value={area}
          onChangeText={setArea}
          placeholder="Ex: 12.5"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
        />

        {/* Photo */}
        <Text style={s.label}>Foto (opcional)</Text>
        {photoUri ? (
          <View style={s.photoContainer}>
            <Image source={{ uri: photoUri }} style={s.photoPreview} />
            <TouchableOpacity style={s.photoRemove} onPress={() => setPhotoUri(undefined)}>
              <Text style={s.photoRemoveText}>Remover</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.photoButtons}>
            <TouchableOpacity style={s.photoBtn} onPress={handleCamera}>
              <Text style={s.photoBtnText}>📷  Câmera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.photoBtn} onPress={handleGallery}>
              <Text style={s.photoBtnText}>🖼  Galeria</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={s.offlineBanner}>
          <Text style={s.offlineBannerText}>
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
            : <Text style={s.saveBtnText}>Salvar Atividade</Text>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgBase },
  scroll: { padding: spacing.md, paddingBottom: spacing.xl },
  label: { fontSize: font.sm, color: colors.textSecondary, marginBottom: spacing.xs, fontWeight: '600', marginTop: spacing.md },
  input: {
    backgroundColor: colors.bgInput,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.bgBorder,
    padding: spacing.md,
    color: colors.textPrimary,
    fontSize: font.md,
  },
  inputMulti: { height: 100 },
  typeScroll: { marginBottom: spacing.sm },
  typeChip: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginRight: spacing.xs,
    borderWidth: 1,
    borderColor: colors.bgBorder,
  },
  typeChipActive: { backgroundColor: colors.green900, borderColor: colors.green500 },
  typeChipText: { color: colors.textMuted, fontSize: font.sm, fontWeight: '600' },
  typeChipTextActive: { color: colors.green400 },
  photoContainer: { marginBottom: spacing.sm },
  photoPreview: { width: '100%', height: 180, borderRadius: radius.md, marginBottom: spacing.xs },
  photoRemove: { alignSelf: 'flex-end' },
  photoRemoveText: { fontSize: font.sm, color: colors.red },
  photoButtons: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  photoBtn: {
    flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.bgBorder,
    padding: spacing.md, alignItems: 'center',
  },
  photoBtnText: { color: colors.textSecondary, fontSize: font.sm, fontWeight: '600' },
  offlineBanner: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: colors.bgBorder,
    flexDirection: 'row',
    alignItems: 'center',
  },
  offlineBannerText: { color: colors.textMuted, fontSize: font.sm, flex: 1 },
  saveBtn: {
    backgroundColor: colors.green500,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: colors.bgBase, fontSize: font.lg, fontWeight: '700' },
})
