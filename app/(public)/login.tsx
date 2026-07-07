import { Feather } from '@expo/vector-icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useRouter } from 'expo-router'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { supabase } from '@/lib/supabase'
import { cores } from '@/lib/theme'
import { loginSchema, type LoginFormValues } from '@/lib/validations/auth'

export default function LoginScreen() {
  const router = useRouter()
  const [erroGeral, setErroGeral] = useState<string | null>(null)

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', senha: '' },
  })

  async function entrar(values: LoginFormValues) {
    setErroGeral(null)
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.senha,
    })

    if (error) {
      if (error.message.toLowerCase().includes('invalid login credentials')) {
        setErroGeral('E-mail ou senha incorretos. Confira e tente de novo.')
      } else {
        setErroGeral('Não foi possível entrar agora. Tente novamente em instantes.')
      }
      return
    }
    // Sucesso: o onAuthStateChange atualiza o contexto e o RouteGuard
    // decide o destino (completar-perfil ou marketplace).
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
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(public)'))}
            className="mb-6 h-12 w-12 items-center justify-center self-start rounded-full active:bg-stone-200"
          >
            <Feather name="arrow-left" size={24} color={cores.textoPrincipal} />
          </Pressable>

          <Text className="text-3xl font-extrabold text-brand">Entrar</Text>
          <Text className="mb-8 mt-2 text-base text-muted">
            Bom te ver de novo. Acesse para ver as sobras da sua região.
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
            <Controller
              control={control}
              name="senha"
              render={({ field: { value, onChange, onBlur } }) => (
                <Input
                  label="Senha"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  erro={errors.senha?.message}
                  senha
                  autoComplete="current-password"
                  placeholder="Sua senha"
                />
              )}
            />

            {erroGeral ? (
              <View className="rounded-lg bg-red-50 p-3">
                <Text className="text-sm text-red-700">{erroGeral}</Text>
              </View>
            ) : null}

            <Button titulo="Entrar" loading={isSubmitting} onPress={handleSubmit(entrar)} />

            <Link href="/(public)/recuperar-senha" asChild>
              <Pressable accessibilityRole="button" className="min-h-12 items-center justify-center">
                <Text className="text-base font-semibold text-brand-action">
                  Esqueci minha senha
                </Text>
              </Pressable>
            </Link>
          </View>

          <View className="mt-8 flex-row items-center justify-center gap-1">
            <Text className="text-base text-muted">Ainda não tem conta?</Text>
            <Link href="/(public)/cadastro" asChild>
              <Pressable accessibilityRole="button" className="min-h-12 justify-center px-1">
                <Text className="text-base font-bold text-brand-action">Criar conta</Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
