/**
 * Domínio de empresas (marcenarias) — Fase 1.
 *
 * Todo usuário pertence a exatamente uma empresa (marceneiro solo =
 * empresa de 1 dono; o trigger de signup garante isso). Multiempresa não
 * existe no MVP — por isso "a empresa do usuário" é a primeira (única).
 */
import { supabase } from '@/lib/supabase'

export type Empresa = {
  id: string
  nome: string | null
  cidade: string | null
  estado: string | null
}

/** Resumo da empresa embutido em joins (mesma forma, sem whatsapp). */
export type EmpresaResumo = Empresa

/**
 * A empresa do usuário logado, via empresa_membros (a RLS garante que só
 * vêm os vínculos dele).
 */
export async function fetchEmpresaDoUsuario(userId: string): Promise<Empresa | null> {
  const { data, error } = await supabase
    .from('empresa_membros')
    .select('empresa:empresas(id, nome, cidade, estado)')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('[EMPRESA] Erro ao buscar empresa do usuário:', error)
    return null
  }
  return (data?.empresa as unknown as Empresa) ?? null
}

/**
 * ÚNICO ponto do app que lê empresas.whatsapp — nunca ler a coluna em
 * joins ou selects espalhados. Na Fase 3 este corpo vira uma chamada de
 * RPC SECURITY DEFINER (confere o plano, registra o contato e só então
 * devolve o número) sem tocar em nenhuma tela.
 */
export async function getWhatsAppDaEmpresa(empresaId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('empresas')
    .select('whatsapp')
    .eq('id', empresaId)
    .maybeSingle()

  if (error) {
    console.error('[EMPRESA] Erro ao buscar WhatsApp da empresa:', error)
    return null
  }
  return data?.whatsapp ?? null
}
