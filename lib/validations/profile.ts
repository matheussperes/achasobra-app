import { z } from 'zod'
import { ESTADOS_DISPONIVEIS, cidadesPorEstado } from '@/lib/cidades'
import { telefoneValido } from '@/lib/telefone'

const telefoneOpcional = z
  .string()
  .refine((val) => val === '' || telefoneValido(val), { message: 'Telefone inválido' })

export const profileSchema = z
  .object({
    nome: z
      .string()
      .trim()
      .min(2, { message: 'Informe seu nome (mínimo 2 letras)' })
      .max(100, { message: 'Máximo de 100 caracteres' }),
    empresa: z.string().trim().max(100, { message: 'Máximo de 100 caracteres' }),
    telefone: telefoneOpcional,
    whatsapp: telefoneOpcional,
    estado: z
      .string()
      .refine((val) => (ESTADOS_DISPONIVEIS as readonly string[]).includes(val), {
        message: 'Selecione um estado',
      }),
    cidade: z.string().min(1, { message: 'Selecione uma cidade da lista' }),
  })
  .refine(
    (data) => cidadesPorEstado(data.estado).some((c) => c.nome === data.cidade),
    { message: 'Cidade inválida para o estado selecionado', path: ['cidade'] }
  )

export type ProfileFormValues = z.infer<typeof profileSchema>
