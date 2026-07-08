/**
 * Preferência universal de unidade (cm/mm) — equivalente ao filtro de
 * cidade em estrutura: estado local + persistência via storage (MMKV no
 * nativo, memória no Expo Go). Chave "achasobra:unidade-medida".
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { storage } from '@/lib/storage'
import { UNIDADE_PADRAO, type UnidadeMedida } from '@/lib/unidade'

const CHAVE_UNIDADE = 'achasobra:unidade-medida'

type UnidadeContextValue = {
  unidade: UnidadeMedida
  setUnidade: (unidade: UnidadeMedida) => void
}

const UnidadeContext = createContext<UnidadeContextValue | undefined>(undefined)

export function UnidadeProvider({ children }: { children: React.ReactNode }) {
  const [unidade, setUnidadeState] = useState<UnidadeMedida>(UNIDADE_PADRAO)
  const inicializadoRef = useRef(false)

  useEffect(() => {
    if (inicializadoRef.current) return
    inicializadoRef.current = true
    const salva = storage.getString(CHAVE_UNIDADE)
    if (salva === 'cm' || salva === 'mm') setUnidadeState(salva)
  }, [])

  const setUnidade = useCallback((nova: UnidadeMedida) => {
    setUnidadeState(nova)
    storage.set(CHAVE_UNIDADE, nova)
  }, [])

  return (
    <UnidadeContext.Provider value={{ unidade, setUnidade }}>{children}</UnidadeContext.Provider>
  )
}

export function useUnidade(): UnidadeContextValue {
  const context = useContext(UnidadeContext)
  if (context === undefined) {
    throw new Error('useUnidade deve ser usado dentro de um <UnidadeProvider>.')
  }
  return context
}
