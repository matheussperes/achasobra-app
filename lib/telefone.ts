/**
 * Máscara dinâmica de telefone brasileiro.
 * 10 dígitos (fixo)   → (00) 0000-0000
 * 11 dígitos (celular) → (00) 00000-0000
 */

export function formatarTelefone(valor: string): string {
  const digits = valor.replace(/\D/g, '').slice(0, 11)
  if (digits.length === 0) return ''
  if (digits.length <= 2) return `(${digits}`
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

export function telefoneValido(valor: string): boolean {
  const digits = valor.replace(/\D/g, '')
  return digits.length === 10 || digits.length === 11
}
