/**
 * Catálogo de padrões MDF (tabela padroes_mdf do Supabase).
 *
 * Somente leitura no app — o catálogo é administrado via service role.
 * Usado pelo formulário de anúncio: select de marca + autocomplete de
 * padrão (540+ padrões, sempre filtrados pela marca escolhida).
 */
import { supabase } from '@/lib/supabase'

export type PadraoMdf = {
  id: string
  marca: string
  nome: string
  categoria: string
  linha: string
}

/** Fallback local: as 10 marcas de MDF do mercado brasileiro. */
export const MARCAS_MDF = [
  'Arauco',
  'Berneck',
  'Duratex',
  'Eucatex',
  'Fibraplac',
  'Greenplac',
  'Guararapes',
  'Masisa',
  'Placas do Paraná',
  'Sudati',
] as const

/**
 * Marcas distintas do catálogo, em ordem alfabética.
 * Se o catálogo estiver indisponível, cai na lista estática.
 */
export async function buscarMarcas(): Promise<string[]> {
  const { data, error } = await supabase.from('padroes_mdf').select('marca').order('marca')

  if (error || !data || data.length === 0) return [...MARCAS_MDF]
  return [...new Set(data.map((r) => r.marca as string))]
}

/** Escapa curingas do LIKE para o texto digitado ser tratado literalmente */
function escaparLike(texto: string): string {
  return texto.replace(/[\\%_]/g, '\\$&')
}

/**
 * Autocomplete: padrões da marca cujo nome contém o texto digitado
 * (case-insensitive). Sem texto, retorna os primeiros da marca.
 */
export async function buscarPadroes(marca: string, texto: string): Promise<PadraoMdf[]> {
  let query = supabase
    .from('padroes_mdf')
    .select('id, marca, nome, categoria, linha')
    .eq('marca', marca)
    .order('nome')
    .limit(20)

  const t = texto.trim()
  if (t) query = query.ilike('nome', `%${escaparLike(t)}%`)

  const { data, error } = await query
  if (error || !data) return []
  return data as PadraoMdf[]
}
