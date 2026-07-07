/**
 * Cliente Supabase — singleton único do app.
 *
 * Uma única instância evita que múltiplos GoTrueClient disputem o lock
 * interno de auth (mesma lição do app web — post-mortem do deadlock).
 */
import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import { AppState } from 'react-native'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Variáveis EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY não configuradas. ' +
      'Copie .env.example para .env e preencha as credenciais.'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Não há URL de página no mobile — deep links são tratados manualmente
    // em app/auth/confirm.tsx via exchangeCodeForSession.
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
})

// O refresh automático de token só deve rodar com o app em primeiro plano.
// Padrão recomendado pela doc oficial do Supabase para React Native.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh()
  } else {
    supabase.auth.stopAutoRefresh()
  }
})
