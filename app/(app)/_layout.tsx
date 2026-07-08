import { Stack } from 'expo-router'
import { cores } from '@/lib/theme'

/**
 * Stack raiz da área logada: contém o tab navigator e telas que precisam
 * viver FORA do stack interno de uma tab específica — como "Anunciar".
 *
 * Se "Anunciar" fosse empurrado dentro do stack da tab Meus Anúncios (como
 * era antes), o React Navigation preserva aquela tela ao trocar de tab: o
 * primeiro toque em "Meus Anúncios" volta pro estado salvo (com a tela de
 * novo anúncio no topo) e só o segundo toque reresetava a stack pro topo.
 * Como modal irmão dos tabs, "Anunciar" nunca fica pendurado na stack de
 * nenhuma tab.
 */
export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cores.creme } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="novo-anuncio" options={{ presentation: 'modal' }} />
    </Stack>
  )
}
