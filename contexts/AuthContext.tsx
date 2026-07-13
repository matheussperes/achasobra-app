/**
 * AuthContext — única fonte de verdade da autenticação do AchaSobra.
 *
 * Princípios (herdados do app web, pós-incidente do deadlock):
 *   1. Apenas este arquivo escuta onAuthStateChange e busca profile.
 *   2. Telas consomem estado via useAuth(), nunca consultam auth direto.
 *   3. O callback do onAuthStateChange é SÍNCRONO — nunca fazer await
 *      dentro dele (deadlock com o lock interno do Supabase). Queries
 *      disparam via setTimeout(…, 0) para sair do call stack.
 *   4. loading só vira false depois que sessão E profile foram resolvidos.
 */
import type { User } from '@supabase/supabase-js'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { fetchEmpresaDoUsuario, type Empresa } from '@/lib/empresas'
import { supabase } from '@/lib/supabase'

export type Profile = {
  id: string
  nome: string | null
  empresa: string | null
  cidade: string | null
  estado: string | null
  telefone: string | null
  whatsapp: string | null
  foto_url: string | null
  created_at: string | null
}

/** Colunas lidas do banco — manter em sincronia com o tipo Profile */
const SELECT_PROFILE =
  'id, nome, empresa, cidade, estado, telefone, whatsapp, foto_url, created_at'

type AuthContextValue = {
  /** Usuário autenticado, null se não logado */
  user: User | null
  /** Perfil na tabela profiles, null se não logado ou sem perfil */
  profile: Profile | null
  /** Empresa do usuário (todo usuário tem uma — trigger de signup) */
  empresa: Empresa | null
  /** true enquanto sessão inicial + profile + empresa não foram resolvidos */
  loading: boolean
  /** true quando nome e cidade estão preenchidos no banco */
  profileCompleto: boolean
  signOut: () => Promise<void>
  /** Recarrega profile e empresa do banco — usar após editar o perfil */
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [empresa, setEmpresa] = useState<Empresa | null>(null)
  const [loading, setLoading] = useState(true)
  const mountedRef = useRef(true)

  const fetchProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select(SELECT_PROFILE)
      .eq('id', userId)
      .single()

    if (error) {
      if (error.code !== 'PGRST116') {
        console.error('[AUTH] Erro ao buscar perfil:', error)
      }
      return null
    }
    return data as Profile
  }, [])

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    const userId = data.session?.user.id
    if (!userId) return
    // Recarrega os dois juntos: a sincronia profile→empresa do banco muda
    // a empresa quando o dono edita o perfil.
    const p = await fetchProfile(userId)
    const e = await fetchEmpresaDoUsuario(userId)
    if (mountedRef.current) {
      setProfile(p)
      setEmpresa(e)
    }
  }, [fetchProfile])

  useEffect(() => {
    mountedRef.current = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mountedRef.current) return

      const newUser = session?.user ?? null
      setUser(newUser)

      if (newUser) {
        // Volta pra loading=true em toda troca real de sessão (login,
        // sessão inicial persistida) — sem isso, o guard de rotas decide
        // o destino com o `profile` antigo (null, de antes do login) até
        // o fetch abaixo terminar, e manda o usuário pra completar-perfil
        // por engano antes de corrigir sozinho pro marketplace. Exceção:
        // TOKEN_REFRESHED é silencioso e não deve piscar a splash screen
        // pra quem já está navegando no app.
        if (event !== 'TOKEN_REFRESHED') {
          setLoading(true)
        }
        // Fetch FORA do callback para não competir com o lock interno do
        // Supabase auth. Await direto aqui deadlocka signInWithPassword
        // e signOut (antipattern documentado pelo Supabase).
        setTimeout(async () => {
          const p = await fetchProfile(newUser.id)
          const e = await fetchEmpresaDoUsuario(newUser.id)
          if (mountedRef.current) {
            setProfile(p)
            setEmpresa(e)
            setLoading(false)
          }
        }, 0)
      } else {
        setProfile(null)
        setEmpresa(null)
        setLoading(false)
      }
    })

    return () => {
      mountedRef.current = false
      subscription.unsubscribe()
    }
  }, [fetchProfile])

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut()
    } catch (err) {
      console.error('[AUTH] Erro no signOut:', err)
    }
    // onAuthStateChange dispara com session null e limpa user/profile;
    // o guard do layout raiz cuida do redirect para /login.
  }, [])

  const profileCompleto =
    !!profile?.nome && profile.nome !== '' && !!profile?.cidade && profile.cidade !== ''

  return (
    <AuthContext.Provider
      value={{ user, profile, empresa, loading, profileCompleto, signOut, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um <AuthProvider>.')
  }
  return context
}
