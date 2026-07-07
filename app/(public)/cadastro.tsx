import { Feather } from '@expo/vector-icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useRouter } from 'expo-router'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { formatarTelefone } from '@/lib/telefone'
import { cores } from '@/lib/theme'
import { cadastroSchema, type CadastroFormValues } from '@/lib/validations/auth'

export default function CadastroScreen() {
  const router = useRouter()
  const { refreshProfile } = useAuth()
  const [erroGeral, setErroGeral] = useState<string | null>(null)

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CadastroFormValues>({
    resolver: zodResolver(cadastroSchema),
    defaultValues: { email: '', whatsapp: '', senha: '', confirmarSenha: '' },
  })

  async function cadastrar(values: CadastroFormValues) {
    setErroGeral(null)
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.senha,
    })

    if (error) {
      if (error.message.toLowerCase().includes('already registered')) {
        setErroGeral('Este e-mail já tem conta. Tente entrar ou recuperar a senha.')
      } else {
        setErroGeral('Não foi possível criar a conta agora. Tente novamente em instantes.')
      }
      return
    }

    // Confirmação de e-mail está desabilitada: o signUp já loga o usuário.
    // Grava o WhatsApp na linha de profiles criada pelo trigger, para o
    // completar-perfil já vir pré-preenchido.
    if (data.user) {
      const { error: erroWhatsapp } = await supabase
        .from('profiles')
        .update({ whatsapp: values.whatsapp })
        .eq('id', data.user.id)
      if (erroWhatsapp) {
        // Não bloqueia o fluxo: o completar-perfil exige o campo de novo
        console.warn('[CADASTRO] Falha ao salvar WhatsApp inicial:', erroWhatsapp.message)
      }
      await refreshProfile()
    }
    // O RouteGuard detecta perfil incompleto e leva para /completar-perfil.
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

          <Text className="text-3xl font-extrabold text-brand">Criar conta</Text>
          <Text className="mb-8 mt-2 text-base text-muted">
            Leva menos de um minuto. Depois você completa os dados da marcenaria.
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
              name="whatsapp"
              render={({ field: { value, onChange, onBlur } }) => (
                <Input
                  label="WhatsApp"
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
              name="senha"
              render={({ field: { value, onChange, onBlur } }) => (
                <Input
                  label="Senha"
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
                  label="Confirmar senha"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  erro={errors.confirmarSenha?.message}
                  senha
                  autoComplete="new-password"
                  placeholder="Repita a senha"
                />
              )}
            />

            {erroGeral ? (
              <View className="rounded-lg bg-red-50 p-3">
                <Text className="text-sm text-red-700">{erroGeral}</Text>
              </View>
            ) : null}

            <Button titulo="Criar conta" loading={isSubmitting} onPress={handleSubmit(cadastrar)} />
          </View>

          <View className="mt-8 flex-row items-center justify-center gap-1">
            <Text className="text-base text-muted">Já tem conta?</Text>
            <Link href="/(public)/login" asChild>
              <Pressable accessibilityRole="button" className="min-h-12 justify-center px-1">
                <Text className="text-base font-bold text-brand-action">Entrar</Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
