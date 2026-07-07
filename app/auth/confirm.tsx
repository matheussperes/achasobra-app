import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef } from 'react'
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native'
import { supabase } from '@/lib/supabase'
import { cores } from '@/lib/theme'

/**
 * Destino do redirect de recuperação de senha do Supabase.
 *
 * Nativo: deep link achasobra://auth/confirm?code=… — trocamos o code por
 * sessão manualmente via PKCE (exchangeCodeForSession).
 *
 * Web: detectSessionInUrl está ligado, então o supabase-js troca o code
 * sozinho no carregamento da página — aqui só esperamos a sessão aparecer.
 */
export default function AuthConfirmScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>()
  const router = useRouter()
  const processadoRef = useRef(false)

  useEffect(() => {
    if (processadoRef.current) return
    processadoRef.current = true

    function falhou() {
      Alert.alert(
        'Link expirado',
        'Este link não é mais válido. Peça um novo em "Esqueci minha senha".'
      )
      router.replace('/(public)/login')
    }

    async function processar() {
      if (Platform.OS === 'web') {
        // Dá tempo do detectSessionInUrl concluir a troca automática
        for (let tentativa = 0; tentativa < 6; tentativa++) {
          const { data } = await supabase.auth.getSession()
          if (data.session) {
            router.replace('/(public)/redefinir-senha')
            return
          }
          await new Promise((r) => setTimeout(r, 500))
        }
        falhou()
        return
      }

      if (!code) {
        Alert.alert('Link inválido', 'Abra o link do e-mail novamente ou peça um novo.')
        router.replace('/(public)/login')
        return
      }

      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (error) {
        console.error('[AUTH] Erro no exchangeCodeForSession:', error)
        falhou()
        return
      }

      router.replace('/(public)/redefinir-senha')
    }

    void processar()
  }, [code, router])

  return (
    <View className="flex-1 items-center justify-center bg-brand">
      <ActivityIndicator color={cores.creme} />
      <Text className="mt-4 text-base text-emerald-100">Validando o link…</Text>
    </View>
  )
}
