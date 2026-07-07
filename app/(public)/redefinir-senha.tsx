import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { supabase } from '@/lib/supabase'
import { redefinirSenhaSchema, type RedefinirSenhaFormValues } from '@/lib/validations/auth'

/**
 * Acessada via deep link de recuperação (após /auth/confirm trocar o code
 * por sessão). A sessão de recovery já está ativa — só falta a nova senha.
 */
export default function RedefinirSenhaScreen() {
  const router = useRouter()
  const [erroGeral, setErroGeral] = useState<string | null>(null)

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RedefinirSenhaFormValues>({
    resolver: zodResolver(redefinirSenhaSchema),
    defaultValues: { senha: '', confirmarSenha: '' },
  })

  async function redefinir(values: RedefinirSenhaFormValues) {
    setErroGeral(null)
    const { error } = await supabase.auth.updateUser({ password: values.senha })

    if (error) {
      if (error.message.toLowerCase().includes('should be different')) {
        setErroGeral('A nova senha precisa ser diferente da anterior.')
      } else {
        setErroGeral(
          'Não foi possível redefinir a senha. O link pode ter expirado — peça um novo em "Esqueci minha senha".'
        )
      }
      return
    }

    Alert.alert('Senha alterada', 'Sua nova senha já está valendo.')
    router.replace('/(app)/marketplace')
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow justify-center px-6 py-8"
          keyboardShouldPersistTaps="handled"
        >
          <Text className="text-3xl font-extrabold text-brand">Nova senha</Text>
          <Text className="mb-8 mt-2 text-base text-muted">
            Escolha a nova senha da sua conta.
          </Text>

          <View className="gap-4">
            <Controller
              control={control}
              name="senha"
              render={({ field: { value, onChange, onBlur } }) => (
                <Input
                  label="Nova senha"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  erro={errors.senha?.message}
                  senha
                  autoComplete="new-password"
                  placeholder="Mínimo 6 caracteres"
                />
              )}
            />
            <Controller
              control={control}
              name="confirmarSenha"
              render={({ field: { value, onChange, onBlur } }) => (
                <Input
                  label="Confirmar nova senha"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  erro={errors.confirmarSenha?.message}
                  senha
                  autoComplete="new-password"
                  placeholder="Repita a nova senha"
                />
              )}
            />

            {erroGeral ? (
              <View className="rounded-lg bg-red-50 p-3">
                <Text className="text-sm text-red-700">{erroGeral}</Text>
              </View>
            ) : null}

            <Button titulo="Salvar nova senha" loading={isSubmitting} onPress={handleSubmit(redefinir)} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
