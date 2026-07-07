import { Feather } from '@expo/vector-icons'
import { zodResolver } from '@hookform/resolvers/zod'
import * as Linking from 'expo-linking'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { supabase } from '@/lib/supabase'
import { cores } from '@/lib/theme'
import { recuperarSenhaSchema, type RecuperarSenhaFormValues } from '@/lib/validations/auth'

export default function RecuperarSenhaScreen() {
  const router = useRouter()
  const [enviado, setEnviado] = useState(false)
  const [erroGeral, setErroGeral] = useState<string | null>(null)

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RecuperarSenhaFormValues>({
    resolver: zodResolver(recuperarSenhaSchema),
    defaultValues: { email: '' },
  })

  async function enviar(values: RecuperarSenhaFormValues) {
    setErroGeral(null)
    // Deep link de volta para o app (achasobra://auth/confirm em build
    // nativa; exp://…/auth/confirm no Expo Go). Precisa estar cadastrado
    // nas Redirect URLs do Supabase.
    const redirectTo = Linking.createURL('auth/confirm')
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, { redirectTo })

    if (error) {
      setErroGeral('Não foi possível enviar o e-mail agora. Tente novamente em instantes.')
      return
    }
    setEnviado(true)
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(public)/login'))}
            className="mb-6 h-12 w-12 items-center justify-center self-start rounded-full active:bg-stone-200"
          >
            <Feather name="arrow-left" size={24} color={cores.textoPrincipal} />
          </Pressable>

          {enviado ? (
            <View className="items-center py-8">
              <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100">
                <Feather name="mail" size={30} color={cores.verdeEscuro} />
              </View>
              <Text className="text-center text-2xl font-extrabold text-brand">
                Confira seu e-mail
              </Text>
              <Text className="mt-3 max-w-xs text-center text-base leading-6 text-muted">
                Enviamos um link para redefinir a sua senha. Abra o e-mail neste
                celular e toque no link para voltar ao app.
              </Text>
              <Button
                titulo="Voltar para o login"
                variante="outline"
                className="mt-8 w-full"
                onPress={() => router.replace('/(public)/login')}
              />
            </View>
          ) : (
            <>
              <Text className="text-3xl font-extrabold text-brand">Recuperar senha</Text>
              <Text className="mb-8 mt-2 text-base text-muted">
                Informe o e-mail da sua conta e enviaremos um link para criar uma
                nova senha.
              </Text>

              <View className="gap-4">
                <Controller
                  control={control}
                  name="email"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <Input
                      label="E-mail"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      erro={errors.email?.message}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                      placeholder="voce@exemplo.com"
                    />
                  )}
                />

                {erroGeral ? (
                  <View className="rounded-lg bg-red-50 p-3">
                    <Text className="text-sm text-red-700">{erroGeral}</Text>
                  </View>
                ) : null}

                <Button titulo="Enviar link" loading={isSubmitting} onPress={handleSubmit(enviar)} />
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
