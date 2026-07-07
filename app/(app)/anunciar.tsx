import { Redirect } from 'expo-router'

/**
 * Rota placeholder do botão central "Anunciar" — o botão da tab bar
 * intercepta o toque e empurra /meus-anuncios/novo. Se a rota for aberta
 * por outro caminho, redireciona para o mesmo destino.
 */
export default function AnunciarRedirect() {
  return <Redirect href="/(app)/meus-anuncios/novo" />
}
