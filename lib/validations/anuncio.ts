import { z } from 'zod'
import { CATEGORIAS_ANUNCIO, ESPESSURAS_MDF } from '@/lib/anuncios'
import type { UnidadeMedida } from '@/lib/unidade'

/**
 * Campos numéricos ficam como string no form (inputs simples aceitando
 * vírgula decimal) e são convertidos com paraNumero() no submit.
 * Cidade/estado NÃO estão no schema: são herdados do perfil no submit.
 *
 * altura/largura são digitadas na unidade atual do usuário (cm ou mm) —
 * o schema por isso é uma factory que recebe a unidade ativa, pra
 * validar o limite físico (sempre 1000 cm) na mesma unidade da tela.
 */

export function paraNumero(val: string): number {
  return Number(val.trim().replace(/\./g, '').replace(',', '.'))
}

const numeroValido = (val: string) => {
  const n = paraNumero(val)
  return Number.isFinite(n) && n > 0
}

const medida = (label: string, maxCm: number, unidade: UnidadeMedida) => {
  const maxNaUnidade = unidade === 'mm' ? maxCm * 10 : maxCm
  return z
    .string()
    .trim()
    .min(1, { message: `Informe a ${label}` })
    .refine(numeroValido, { message: `${label} inválida` })
    .refine((v) => !numeroValido(v) || paraNumero(v) <= maxNaUnidade, {
      message: `${label} máxima: ${maxNaUnidade} ${unidade}`,
    })
}

export function criarAnuncioSchema(unidade: UnidadeMedida) {
  return z.object({
    marca: z.string().min(1, { message: 'Selecione a marca' }),
    nome_cor: z
      .string()
      .trim()
      .min(2, { message: 'Informe a cor/padrão (mínimo 2 letras)' })
      .max(80, { message: 'Máximo de 80 caracteres' }),
    /** id do padrão no catálogo padroes_mdf; null = padrão personalizado */
    padrao_id: z.string().nullable(),
    categoria: z
      .string()
      .refine((v) => (CATEGORIAS_ANUNCIO as readonly string[]).includes(v), {
        message: 'Selecione a categoria',
      }),
    altura: medida('altura', 1000, unidade),
    largura: medida('largura', 1000, unidade),
    espessura: z
      .string()
      .refine((v) => ESPESSURAS_MDF.some((e) => String(e) === v), {
        message: 'Selecione a espessura',
      }),
    preco: z
      .string()
      .trim()
      .min(1, { message: 'Informe o preço' })
      .refine(numeroValido, { message: 'Preço inválido' })
      .refine((v) => !numeroValido(v) || paraNumero(v) <= 100000, {
        message: 'Preço máximo: R$ 100.000',
      }),
    descricao: z
      .string()
      .trim()
      .max(500, { message: 'Máximo de 500 caracteres' }),
  })
}

export type AnuncioFormValues = z.infer<ReturnType<typeof criarAnuncioSchema>>
