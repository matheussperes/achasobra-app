import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef } from 'react'
import { ActivityIndicator, Alert, Text, View } from 'react-native'
import { supabase } from '@/lib/supabase'
import { cores } from '@/lib/theme'

/**
 * Destino do deep link de recuperação de senha do Supabase
 * (achasobra://auth/confirm?code=…). Troca o code por sessão via PKCE e
 * segue para a tela de nova senha.
 */
export default function AuthConfirmScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>()
  const router = useRouter()
  const processadoRef = useRef(false)

  useEffect(() => {
    if (processadoRef.current) return
    processadoRef.current = true

    async function trocarCode() {
      if (!code) {
        Alert.alert('Link inválido', 'Abra o link do e-mail novamente ou peça um novo.')
        router.replace('/(public)/login')
        return
      }

      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (error) {
        console.error('[AUTH] Erro no exchangeCodeForSession:', error)
        Alert.alert(
          'Link expirado',
          'Este link não é mais válido. Peça um novo em "Esqueci minha senha".'
        )
        router.replace('/(public)/login')
        return
      }

      router.replace('/(public)/redefinir-senha')
    }

    void trocarCode()
  }, [code, router])

  return (
    <View className="flex-1 items-center justify-center bg-brand">
      <ActivityIndicator color={cores.creme} />
      <Text className="mt-4 text-base text-emerald-100">Validando o link…</Text>
    </View>
  )
}
