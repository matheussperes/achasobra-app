/**
 * Cliente Supabase — singleton único do app.
 *
 * Uma única instância evita que múltiplos GoTrueClient disputem o lock
 * interno de auth (mesma lição do app web — post-mortem do deadlock).
 *
 * Universal (Web + iOS + Android):
 *   - storage: AsyncStorage no nativo; no navegador o supabase-js usa o
 *     localStorage por padrão (não passamos storage na Web).
 *   - detectSessionInUrl: true só na Web — o redirect de recuperação de
 *     senha chega como URL de página; no nativo o deep link é tratado
 *     manualmente em app/auth/confirm.tsx via exchangeCodeForSession.
 */
import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import { AppState, Platform } from 'react-native'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Variáveis EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY não configuradas. ' +
      'Copie .env.example para .env e preencha as credenciais.'
  )
}

const ehWeb = Platform.OS === 'web'

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    ...(ehWeb ? {} : { storage: AsyncStorage }),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: ehWeb,
    flowType: 'pkce',
  },
})

// O refresh automático de token só deve rodar com o app em primeiro plano.
// Padrão recomendado pela doc oficial do Supabase para React Native — na
// Web o supabase-js já gerencia isso sozinho (visibilitychange).
if (!ehWeb) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh()
    } else {
      supabase.auth.stopAutoRefresh()
    }
  })
}
