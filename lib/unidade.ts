/**
 * Preferência universal de unidade (cm / mm).
 *
 * Regra de armazenamento (fixa, nunca muda): no banco, `altura` e
 * `largura` são sempre centímetros; `espessura` é sempre milímetros
 * (como já era). A preferência do usuário só afeta EXIBIÇÃO e ENTRADA
 * nas telas — nunca o que é salvo no Supabase.
 */

export type UnidadeMedida = 'cm' | 'mm'

export const UNIDADE_PADRAO: UnidadeMedida = 'cm'

function arredondar(n: number): number {
  return Math.round(n * 100) / 100
}

function formatarNumero(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}

/** altura/largura vêm do banco em cm — converte pra unidade de exibição. */
export function converterCmParaExibicao(valorCm: number, unidade: UnidadeMedida): number {
  return unidade === 'mm' ? arredondar(valorCm * 10) : valorCm
}

/** Converte o valor digitado (na unidade atual) de volta pra cm, pra salvar. */
export function converterExibicaoParaCm(valor: number, unidade: UnidadeMedida): number {
  return unidade === 'mm' ? valor / 10 : valor
}

/** espessura vem do banco em mm — converte pra unidade de exibição. */
export function converterEspessuraParaExibicao(valorMm: number, unidade: UnidadeMedida): number {
  return unidade === 'cm' ? arredondar(valorMm / 10) : valorMm
}

/** Ex.: "120 cm" ou "1200 mm" a partir de um valor armazenado em cm. */
export function formatarMedida(valorCm: number, unidade: UnidadeMedida): string {
  return `${formatarNumero(converterCmParaExibicao(valorCm, unidade))} ${unidade}`
}

/** Ex.: "120 × 60 cm · 1.8 cm" ou "1200 × 600 mm · 18 mm", conforme a preferência. */
export function formatarMedidasComUnidade(
  medidas: { altura: number; largura: number; espessura: number },
  unidade: UnidadeMedida
): string {
  const altura = formatarNumero(converterCmParaExibicao(medidas.altura, unidade))
  const largura = formatarNumero(converterCmParaExibicao(medidas.largura, unidade))
  const espessura = formatarNumero(converterEspessuraParaExibicao(medidas.espessura, unidade))
  return `${altura} × ${largura} ${unidade} · ${espessura} ${unidade}`
}

/** Ex.: "120 x 60 x 1.8 cm" — os 3 valores num sufixo só, pro destaque da tela de detalhe. */
export function formatarDimensoesDestaque(
  medidas: { altura: number; largura: number; espessura: number },
  unidade: UnidadeMedida
): string {
  const altura = formatarNumero(converterCmParaExibicao(medidas.altura, unidade))
  const largura = formatarNumero(converterCmParaExibicao(medidas.largura, unidade))
  const espessura = formatarNumero(converterEspessuraParaExibicao(medidas.espessura, unidade))
  return `${altura} x ${largura} x ${espessura} ${unidade}`
}
