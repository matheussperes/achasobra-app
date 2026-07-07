/**
 * Iniciais para o avatar placeholder: primeira letra do primeiro nome +
 * primeira letra da última palavra do nome. Ex.: "Matheus Gonçalves Peres" → "MP".
 */
export function iniciaisDoNome(nome: string | null | undefined): string {
  if (!nome) return '?'
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0][0] ?? ''
  const ultima = partes.length > 1 ? (partes[partes.length - 1][0] ?? '') : ''
  return (primeira + ultima).toUpperCase() || '?'
}
