/**
 * Tipos, constantes e helpers do domínio de anúncios.
 *
 * O select usa '*' de propósito (mesma decisão do app web): roundtrip
 * garantido de toda coluna e resiliência quando uma coluna nova entra no
 * banco antes do app atualizar.
 */

export const CATEGORIAS_ANUNCIO = ['MDF', 'MDP', 'Compensado', 'OSB', 'Outro'] as const
export type CategoriaAnuncio = (typeof CATEGORIAS_ANUNCIO)[number]

/** Espessuras de chapa padrão de mercado (mm) */
export const ESPESSURAS_MDF = [6, 9, 12, 15, 18, 25] as const

export type StatusAnuncio = 'disponivel' | 'vendido'

export type Anuncio = {
  id: string
  /** Quem fisicamente criou (proveniência, imutável). Posse é da empresa. */
  user_id: string
  /** Empresa dona do anúncio — contato, cidade e permissões vêm dela */
  empresa_id: string
  nome_cor: string
  categoria: string
  /** altura/largura em cm, espessura em mm */
  altura: number
  largura: number
  espessura: number
  preco: number
  imagens: string[]
  status: StatusAnuncio
  cidade: string | null
  estado: string | null
  marca: string | null
  /**
   * FK para padroes_mdf. Null = padrão personalizado (digitado fora do
   * catálogo) ou anúncio anterior ao catálogo. nome_cor sempre guarda o nome.
   */
  padrao_id: string | null
  descricao: string | null
  created_at: string
  expira_em: string
}

/**
 * Dados de quem criou, embutidos via join anuncios → profiles.
 * SEM whatsapp de propósito: o número de contato é o da EMPRESA e só é
 * lido via getWhatsAppDaEmpresa() (lib/empresas.ts) — regra da Fase 3.
 */
export type VendedorResumo = {
  nome: string | null
  empresa: string | null
  cidade: string | null
  estado: string | null
  foto_url: string | null
}

/** Empresa dona, embutida via join anuncios → empresas (sem whatsapp — idem). */
export type EmpresaDoAnuncio = {
  id: string
  nome: string | null
  cidade: string | null
  estado: string | null
}

export type AnuncioComVendedor = Anuncio & {
  vendedor: VendedorResumo | null
  empresa: EmpresaDoAnuncio | null
}

export const SELECT_ANUNCIO = '*'

/** Select do detalhe: criador (exibição) + empresa dona (contato/retirada) */
export const SELECT_ANUNCIO_COM_VENDEDOR =
  '*, vendedor:profiles(nome, empresa, cidade, estado, foto_url), empresa:empresas(id, nome, cidade, estado)'

/** Lembrete de expiração começa 7 dias antes */
export const LIMIAR_LEMBRETE_DIAS = 7

// ---------------------------------------------------------------------------
// Helpers de expiração
// ---------------------------------------------------------------------------

export function diasAteExpirar(anuncio: Pick<Anuncio, 'expira_em'>): number {
  const ms = new Date(anuncio.expira_em).getTime() - Date.now()
  return Math.ceil(ms / (1000 * 60 * 60 * 24))
}

export function estaExpirado(anuncio: Pick<Anuncio, 'expira_em'>): boolean {
  return diasAteExpirar(anuncio) <= 0
}

export function expiraEmBreve(anuncio: Pick<Anuncio, 'expira_em'>): boolean {
  const dias = diasAteExpirar(anuncio)
  return dias > 0 && dias <= LIMIAR_LEMBRETE_DIAS
}

// ---------------------------------------------------------------------------
// Helpers de formatação
// ---------------------------------------------------------------------------

export function formatarPreco(preco: number): string {
  // Intl no Hermes formata BRL corretamente, mas montamos manualmente para
  // garantir o mesmo resultado em qualquer engine.
  const [inteiro, decimal] = preco.toFixed(2).split('.')
  const comMilhar = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `R$ ${comMilhar},${decimal}`
}

function formatarNumero(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',')
}

/** Ex.: "120 × 60 cm · 15 mm" */
export function formatarMedidas(
  anuncio: Pick<Anuncio, 'altura' | 'largura' | 'espessura'>
): string {
  return `${formatarNumero(anuncio.altura)} × ${formatarNumero(anuncio.largura)} cm · ${formatarNumero(anuncio.espessura)} mm`
}

/** Tempo relativo em PT-BR: "agora há pouco", "há 3 h", "há 2 dias" */
export function tempoRelativo(isoDate: string): string {
  const ms = Date.now() - new Date(isoDate).getTime()
  const minutos = Math.floor(ms / 60000)
  if (minutos < 1) return 'agora há pouco'
  if (minutos < 60) return `há ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `há ${horas} h`
  const dias = Math.floor(horas / 24)
  if (dias === 1) return 'há 1 dia'
  if (dias < 30) return `há ${dias} dias`
  const meses = Math.floor(dias / 30)
  return meses === 1 ? 'há 1 mês' : `há ${meses} meses`
}

const WEB_URL_PADRAO = 'https://achasobra-app.vercel.app'

/** URL pública da página do anúncio (versão web), usada na mensagem do WhatsApp. */
export function linkDoAnuncio(anuncioId: string): string {
  const base = process.env.EXPO_PUBLIC_WEB_URL || WEB_URL_PADRAO
  return `${base}/marketplace/${anuncioId}`
}

/**
 * Monta o link do WhatsApp com mensagem pré-preenchida.
 * O número salvo no perfil é a string mascarada "(12) 99999-9999" —
 * limpamos para dígitos e prefixamos o DDI 55.
 */
export function linkWhatsApp(
  whatsapp: string,
  anuncio: Pick<
    Anuncio,
    'id' | 'nome_cor' | 'categoria' | 'marca' | 'altura' | 'largura' | 'espessura' | 'cidade'
  >
): string {
  const digits = whatsapp.replace(/\D/g, '')
  const numero = digits.startsWith('55') ? digits : `55${digits}`
  const marca = anuncio.marca ? ` ${anuncio.marca}` : ''
  const mensagem =
    `Olá! Vi seu anúncio no AchaSobra: ${anuncio.categoria} ${anuncio.nome_cor}${marca} ` +
    `de ${formatarMedidas(anuncio)}. Ainda está disponível para retirada em ${anuncio.cidade}? ` +
    `${linkDoAnuncio(anuncio.id)}`
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`
}
