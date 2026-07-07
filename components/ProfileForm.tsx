import { Feather } from '@expo/vector-icons'
import { zodResolver } from '@hookform/resolvers/zod'
import * as ImagePicker from 'expo-image-picker'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Alert, Pressable, Text, View } from 'react-native'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useAuth, type Profile } from '@/contexts/AuthContext'
import { NOMES_ESTADOS, cidadesPorEstado, ESTADOS_DISPONIVEIS } from '@/lib/cidades'
import { uploadAvatar, type FotoLocal } from '@/lib/imagens'
import { supabase } from '@/lib/supabase'
import { formatarTelefone } from '@/lib/telefone'
import { profileSchema, type ProfileFormValues } from '@/lib/validations/profile'

type ProfileFormProps = {
  /** Perfil atual para pré-preencher (null no primeiro preenchimento) */
  profile: Profile | null
  textoBotao?: string
  /** Chamado após salvar com sucesso (o refreshProfile já foi feito) */
  onSalvo?: () => void
  onCancelar?: () => void
}

/**
 * Formulário de perfil — usado no completar-perfil (primeiro acesso) e
 * no modo edição da tela de perfil. Salva via UPDATE em profiles (a linha
 * é criada pelo trigger on_auth_user_created, nunca por INSERT do app).
 */
export function ProfileForm({ profile, textoBotao = 'Salvar', onSalvo, onCancelar }: ProfileFormProps) {
  const { user, refreshProfile } = useAuth()
  const [novaFoto, setNovaFoto] = useState<FotoLocal | null>(null)

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      nome: profile?.nome ?? '',
      empresa: profile?.empresa ?? '',
      telefone: profile?.telefone ?? '',
      whatsapp: profile?.whatsapp ?? '',
      estado: profile?.estado ?? 'SP',
      cidade: profile?.cidade ?? '',
    },
  })

  const estadoSelecionado = watch('estado')

  async function escolherFoto() {
    const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!permissao.granted) {
      Alert.alert('Permissão necessária', 'Autorize o acesso às fotos para trocar o avatar.')
      return
    }
    // Corte quadrado obrigatório + compressão 0.7 (PRD de unificação)
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    })
    if (resultado.canceled) return
    const a = resultado.assets[0]
    setNovaFoto({ uri: a.uri, width: a.width, height: a.height })
  }

  async function salvar(values: ProfileFormValues) {
    if (!user) return

    let fotoUrl = profile?.foto_url ?? null
    if (novaFoto) {
      try {
        fotoUrl = await uploadAvatar(novaFoto, user.id)
      } catch (err) {
        console.error('[PERFIL] Erro no upload do avatar:', err)
        Alert.alert('Erro', 'Não foi possível enviar a foto. Tente novamente.')
        return
      }
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        nome: values.nome,
        empresa: values.empresa || null,
        telefone: values.telefone || null,
        whatsapp: values.whatsapp,
        cidade: values.cidade,
        estado: values.estado,
        foto_url: fotoUrl,
      })
      .eq('id', user.id)

    if (error) {
      console.error('[PERFIL] Erro ao salvar:', error)
      Alert.alert('Erro', 'Não foi possível salvar o perfil. Tente novamente.')
      return
    }

    await refreshProfile()
    onSalvo?.()
  }

  return (
    <View className="gap-4">
      {/* Foto de perfil */}
      <View className="items-center gap-2">
        <Pressable accessibilityRole="button" accessibilityLabel="Trocar foto de perfil" onPress={() => void escolherFoto()}>
          <Avatar
            nome={profile?.nome}
            fotoUrl={novaFoto?.uri ?? profile?.foto_url}
            tamanho={88}
          />
          <View className="absolute -bottom-1 -right-1 h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-brand-action">
            <Feather name="camera" size={14} color="#FFFFFF" />
          </View>
        </Pressable>
        <Text className="text-xs text-muted">Toque para {profile?.foto_url || novaFoto ? 'trocar' : 'adicionar'} a foto</Text>
      </View>

      <Controller
        control={control}
        name="nome"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="Nome completo *"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            erro={errors.nome?.message}
            autoCapitalize="words"
            autoComplete="name"
            placeholder="Seu nome"
          />
        )}
      />

      <Controller
        control={control}
        name="empresa"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="Empresa / marcenaria"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            erro={errors.empresa?.message}
            autoCapitalize="words"
            placeholder="Nome da sua marcenaria (opcional)"
          />
        )}
      />

      {/* Localização em cascata: Estado → Cidade */}
      <Controller
        control={control}
        name="estado"
        render={({ field: { value, onChange } }) => (
          <Select
            label="Estado *"
            valor={value}
            opcoes={ESTADOS_DISPONIVEIS.map((uf) => ({ label: NOMES_ESTADOS[uf], value: uf }))}
            onSelecionar={(uf) => {
              onChange(uf)
              setValue('cidade', '')
            }}
            placeholder="Selecione o estado"
            erro={errors.estado?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="cidade"
        render={({ field: { value, onChange } }) => (
          <Select
            label="Cidade *"
            valor={value}
            opcoes={cidadesPorEstado(estadoSelecionado).map((c) => ({
              label: c.nome,
              value: c.nome,
            }))}
            onSelecionar={onChange}
            placeholder="Selecione a sua cidade"
            erro={errors.cidade?.message}
            habilitado={!!estadoSelecionado}
          />
        )}
      />

      <Controller
        control={control}
        name="whatsapp"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="WhatsApp *"
            value={value}
            onChangeText={(texto) => onChange(formatarTelefone(texto))}
            onBlur={onBlur}
            erro={errors.whatsapp?.message}
            keyboardType="phone-pad"
            placeholder="(12) 99999-9999"
          />
        )}
      />

      <Controller
        control={control}
        name="telefone"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="Telefone fixo"
            value={value}
            onChangeText={(texto) => onChange(formatarTelefone(texto))}
            onBlur={onBlur}
            erro={errors.telefone?.message}
            keyboardType="phone-pad"
            placeholder="(12) 3600-0000 (opcional)"
          />
        )}
      />

      <Button
        titulo={textoBotao}
        loading={isSubmitting}
        onPress={handleSubmit(salvar)}
        className="mt-2"
      />
      {onCancelar ? (
        <Button titulo="Cancelar" variante="outline" onPress={onCancelar} disabled={isSubmitting} />
      ) : null}
    </View>
  )
}
