/**
 * Compressão e upload de fotos de anúncio.
 *
 * Regras: até 5 fotos, maior lado limitado a 1600px, alvo de ~1MB por foto.
 * Comprimimos com expo-image-manipulator para JPEG (o bucket aceita
 * image/jpeg mesmo com extensão .webp no path — decisão da spec).
 */
import { SaveFormat, manipulateAsync } from 'expo-image-manipulator'
import { decode } from 'base64-arraybuffer'
import { supabase } from '@/lib/supabase'

export const MAX_FOTOS = 5
export const MAX_DIMENSAO = 1600
const MAX_BYTES = 1024 * 1024
// Qualidade inicial 0.7 (decisão do PRD de unificação) com degraus de
// fallback até a foto caber em ~1MB.
const QUALIDADES = [0.7, 0.5, 0.35]

export const BUCKET_ANUNCIOS = 'anuncios-imagens'
export const BUCKET_AVATARES = 'avatares'

export type FotoLocal = {
  /** uri local (file://) da foto escolhida no picker */
  uri: string
  width: number
  height: number
}

type Comprimida = {
  base64: string
  bytes: number
}

function bytesDoBase64(base64: string): number {
  return Math.floor((base64.length * 3) / 4)
}

/**
 * Redimensiona para no máximo 1600px no maior lado e reduz a qualidade
 * até a foto caber em ~1MB.
 */
async function comprimirFoto(foto: FotoLocal): Promise<Comprimida> {
  const maiorLado = Math.max(foto.width, foto.height)
  const resize =
    maiorLado > MAX_DIMENSAO
      ? foto.width >= foto.height
        ? [{ resize: { width: MAX_DIMENSAO } }]
        : [{ resize: { height: MAX_DIMENSAO } }]
      : []

  for (const qualidade of QUALIDADES) {
    const resultado = await manipulateAsync(foto.uri, resize, {
      compress: qualidade,
      format: SaveFormat.JPEG,
      base64: true,
    })
    if (!resultado.base64) throw new Error('Falha ao comprimir a imagem')
    const bytes = bytesDoBase64(resultado.base64)
    if (bytes <= MAX_BYTES || qualidade === QUALIDADES[QUALIDADES.length - 1]) {
      return { base64: resultado.base64, bytes }
    }
  }
  throw new Error('Falha ao comprimir a imagem')
}

/**
 * Comprime e sobe uma foto para o bucket público.
 * Path: {empresa_id}/{anuncio_id}/{timestamp}.webp — a RLS do bucket
 * autoriza escrita por eh_membro(pasta), então qualquer membro da
 * empresa consegue subir/apagar as fotos dos anúncios dela.
 */
export async function uploadFotoAnuncio(
  foto: FotoLocal,
  empresaId: string,
  anuncioId: string,
  indice: number
): Promise<string> {
  const { base64 } = await comprimirFoto(foto)
  const path = `${empresaId}/${anuncioId}/${Date.now()}-${indice}.webp`

  const { error } = await supabase.storage
    .from(BUCKET_ANUNCIOS)
    .upload(path, decode(base64), { contentType: 'image/jpeg' })

  if (error) throw error

  const { data } = supabase.storage.from(BUCKET_ANUNCIOS).getPublicUrl(path)
  return data.publicUrl
}

/**
 * Sobe a foto de perfil (já cortada em quadrado pelo picker) para o
 * bucket público de avatares. Path: {user_id}/{timestamp}.webp — retorna
 * a URL pública.
 */
export async function uploadAvatar(foto: FotoLocal, userId: string): Promise<string> {
  const { base64 } = await comprimirFoto(foto)
  const path = `${userId}/${Date.now()}.webp`

  const { error } = await supabase.storage
    .from(BUCKET_AVATARES)
    .upload(path, decode(base64), { contentType: 'image/jpeg' })

  if (error) throw error

  const { data } = supabase.storage.from(BUCKET_AVATARES).getPublicUrl(path)
  return data.publicUrl
}

/**
 * Extrai o path interno do Storage a partir da URL pública.
 * Ex.: https://xxx.supabase.co/storage/v1/object/public/anuncios-imagens/uid/a.webp
 *      → "uid/a.webp"
 */
export function pathDaUrlPublica(url: string, bucket: string = BUCKET_ANUNCIOS): string | null {
  const marcador = `/object/public/${bucket}/`
  const idx = url.indexOf(marcador)
  if (idx === -1) return null
  return decodeURIComponent(url.slice(idx + marcador.length))
}

/** Remove do Storage as fotos cujas URLs foram tiradas do anúncio. */
export async function removerFotosDoStorage(urls: string[]): Promise<void> {
  const paths = urls
    .map((u) => pathDaUrlPublica(u))
    .filter((p): p is string => p !== null)
  if (paths.length === 0) return
  const { error } = await supabase.storage.from(BUCKET_ANUNCIOS).remove(paths)
  if (error) {
    // Foto órfã no bucket não deve impedir o fluxo principal
    console.warn('[IMAGENS] Falha ao remover fotos do storage:', error.message)
  }
}
