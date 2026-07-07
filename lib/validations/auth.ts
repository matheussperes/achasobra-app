import { z } from 'zod'
import { telefoneValido } from '@/lib/telefone'

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: 'E-mail inválido' }))

export const loginSchema = z.object({
  email: emailSchema,
  senha: z.string().min(6, { message: 'A senha deve ter pelo menos 6 caracteres' }),
})

export const cadastroSchema = z
  .object({
    email: emailSchema,
    // WhatsApp obrigatório desde o cadastro: sem ele o vendedor não é
    // contatável e o marketplace não cumpre a proposta.
    whatsapp: z
      .string()
      .min(1, { message: 'Informe o seu WhatsApp' })
      .refine(telefoneValido, { message: 'WhatsApp inválido — use (XX) 9XXXX-XXXX' }),
    senha: z.string().min(6, { message: 'A senha deve ter pelo menos 6 caracteres' }),
    confirmarSenha: z.string().min(1, { message: 'Confirme a sua senha' }),
  })
  .refine((data) => data.senha === data.confirmarSenha, {
    message: 'As senhas não conferem',
    path: ['confirmarSenha'],
  })

export const recuperarSenhaSchema = z.object({
  email: emailSchema,
})

export const redefinirSenhaSchema = z
  .object({
    senha: z.string().min(6, { message: 'A senha deve ter pelo menos 6 caracteres' }),
    confirmarSenha: z.string().min(1, { message: 'Confirme a sua senha' }),
  })
  .refine((data) => data.senha === data.confirmarSenha, {
    message: 'As senhas não conferem',
    path: ['confirmarSenha'],
  })

export type LoginFormValues = z.infer<typeof loginSchema>
export type CadastroFormValues = z.infer<typeof cadastroSchema>
export type RecuperarSenhaFormValues = z.infer<typeof recuperarSenhaSchema>
export type RedefinirSenhaFormValues = z.infer<typeof redefinirSenhaSchema>
