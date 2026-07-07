/**
 * Filtro global de cidade do marketplace.
 *
 * Precedência na inicialização: MMKV > cidade do perfil > Taubaté/SP.
 * Editar a cidade no perfil NÃO muda o filtro — ele só muda pelo
 * CitySelector (mesma decisão B1 do app web). Valor persistido é validado
 * contra a lista de cidades; valor inválido é descartado.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { CIDADE_DEFAULT, buscarCidadePorNome, type Cidade } from '@/lib/cidades'
import { storage } from '@/lib/storage'

const CHAVE_FILTRO = 'achasobra:cidade-filtro'

type CityFilterContextValue = {
  cidade: string
  estado: string
  setCidade: (cidade: Cidade) => void
}

const CityFilterContext = createContext<CityFilterContextValue | undefined>(undefined)

export function CityFilterProvider({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth()
  const [cidade, setCidadeState] = useState<Cidade>(CIDADE_DEFAULT)
  const inicializadoRef = useRef(false)

  // Snapshot único quando o auth resolve: storage > perfil > default.
  useEffect(() => {
    if (loading || inicializadoRef.current) return
    inicializadoRef.current = true

    const salva = storage.getString(CHAVE_FILTRO)
    const cidadeSalva = salva ? buscarCidadePorNome(salva) : undefined
    if (cidadeSalva) {
      setCidadeState(cidadeSalva)
      return
    }

    const cidadePerfil = profile?.cidade ? buscarCidadePorNome(profile.cidade) : undefined
    if (cidadePerfil) {
      setCidadeState(cidadePerfil)
    }
  }, [loading, profile])

  const setCidade = useCallback((nova: Cidade) => {
    setCidadeState(nova)
    storage.set(CHAVE_FILTRO, nova.nome)
  }, [])

  return (
    <CityFilterContext.Provider
      value={{ cidade: cidade.nome, estado: cidade.estado, setCidade }}
    >
      {children}
    </CityFilterContext.Provider>
  )
}

export function useCityFilter(): CityFilterContextValue {
  const context = useContext(CityFilterContext)
  if (context === undefined) {
    throw new Error('useCityFilter deve ser usado dentro de um <CityFilterProvider>.')
  }
  return context
}
