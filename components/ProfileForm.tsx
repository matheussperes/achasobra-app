import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Alert, View } from 'react-native'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Picker } from '@/components/ui/Picker'
import { useAuth, type Profile } from '@/contexts/AuthContext'
import { cidadesPorEstado } from '@/lib/cidades'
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

  const {
    control,
    handleSubmit,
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

  async function salvar(values: ProfileFormValues) {
    if (!user) return
    const { error } = await supabase
      .from('profiles')
      .update({
        nome: values.nome,
        empresa: values.empresa || null,
        telefone: values.telefone || null,
        whatsapp: values.whatsapp || null,
        cidade: values.cidade,
        estado: values.estado,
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

      <Controller
        control={control}
        name="cidade"
        render={({ field: { value, onChange } }) => (
          <Picker
            label="Cidade *"
            valor={value}
            opcoes={cidadesPorEstado('SP').map((c) => c.nome)}
            onSelecionar={onChange}
            placeholder="Selecione a sua cidade"
            erro={errors.cidade?.message}
          />
        )}
      />

      <Input label="Estado" value="SP" editable={false} className="bg-stone-100 text-muted" />

      <Controller
        control={control}
        name="telefone"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="Telefone"
            value={value}
            onChangeText={(texto) => onChange(formatarTelefone(texto))}
            onBlur={onBlur}
            erro={errors.telefone?.message}
            keyboardType="phone-pad"
            placeholder="(12) 0000-0000 (opcional)"
          />
        )}
      />

      <Controller
        control={control}
        name="whatsapp"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="WhatsApp"
            value={value}
            onChangeText={(texto) => onChange(formatarTelefone(texto))}
            onBlur={onBlur}
            erro={errors.whatsapp?.message}
            keyboardType="phone-pad"
            placeholder="(12) 00000-0000 (opcional)"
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
