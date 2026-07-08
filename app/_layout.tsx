import '@/global.css'

import { Stack, useRouter, useSegments } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { CityFilterProvider } from '@/contexts/CityFilterContext'
import { UnidadeProvider } from '@/contexts/UnidadeContext'
import { cores } from '@/lib/theme'

/**
 * Proteção de rotas (mesmas regras do app web):
 *   - não logado           → sempre em (public); tentativas de (app) ou
 *     completar-perfil voltam para /login
 *   - logado sem perfil    → sempre em /completar-perfil
 *   - logado com perfil    → sai das rotas públicas para o marketplace
 *
 * Exceções: /auth/confirm (deep link de recuperação) e /redefinir-senha
 * (sessão de recovery é semanticamente diferente de sessão normal).
 */
function RouteGuard({ children }: { children: React.ReactNode }) {
  const { user, profileCompleto, loading } = useAuth()
  const segments = useSegments()
  const router = useRouter()

  useEffect(() => {
    if (loading) return

    const partes = segments as string[]
    const grupo = partes[0] as string | undefined
    const emPublic = grupo === '(public)' || grupo === undefined
    const emApp = grupo === '(app)'
    const emCompletarPerfil = grupo === 'completar-perfil'
    const emAuthConfirm = grupo === 'auth'
    const emRedefinirSenha = grupo === '(public)' && partes[1] === 'redefinir-senha'

    if (!user) {
      if (emApp || emCompletarPerfil) {
        router.replace('/(public)/login')
      }
      return
    }

    // Fluxo de recuperação de senha corre com sessão ativa — não interferir
    if (emAuthConfirm || emRedefinirSenha) return

    if (!profileCompleto) {
      if (!emCompletarPerfil) {
        router.replace('/completar-perfil')
      }
      return
    }

    if (emPublic || emCompletarPerfil) {
      router.replace('/(app)/marketplace')
    }
  }, [loading, user, profileCompleto, segments, router])

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-brand">
        <Text className="text-3xl font-extrabold text-cream">AchaSobra</Text>
        <ActivityIndicator color={cores.creme} className="mt-6" />
      </View>
    )
  }

  return <>{children}</>
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CityFilterProvider>
          <UnidadeProvider>
            <StatusBar style="light" />
            <RouteGuard>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: cores.creme },
                }}
              />
            </RouteGuard>
          </UnidadeProvider>
        </CityFilterProvider>
      </AuthProvider>
    </SafeAreaProvider>
  )
}
