import { Feather } from '@expo/vector-icons'
import { Tabs } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { cores } from '@/lib/theme'

/**
 * Bottom tab bar: Marketplace / Meus Anúncios / Anunciar (botão central
 * destacado) / Perfil.
 *
 * "Anunciar" é uma aba de verdade (própria stack isolada, tabBarButton só
 * troca o visual do botão) — não um push dentro da stack de outra aba.
 * Isso evita dois problemas do React Navigation: (1) empurrar uma tela
 * pra dentro da stack de OUTRA aba faz o React Navigation preservar
 * aquela tela ao trocar de aba, exigindo um segundo toque pra voltar ao
 * topo; (2) apresentar como modal cobre a tab bar inteira. Uma aba normal
 * não sofre nenhum dos dois. O formulário volta em branco a cada vez que
 * a aba ganha foco (ver app/(app)/anunciar.tsx, que remonta via key).
 */
export default function AppTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: cores.verdeEscuro,
        tabBarInactiveTintColor: cores.inativo,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: cores.borda,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: cores.creme },
      }}
    >
      <Tabs.Screen
        name="marketplace"
        options={{
          title: 'Marketplace',
          tabBarIcon: ({ color, size }) => <Feather name="shopping-bag" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="meus-anuncios"
        options={{
          title: 'Meus Anúncios',
          tabBarIcon: ({ color, size }) => <Feather name="tag" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="anunciar"
        options={{
          title: 'Anunciar',
          tabBarButton: (props) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Anunciar sobra"
              style={props.style}
              className="items-center justify-center"
              onPress={props.onPress}
            >
              <View className="-mt-4 h-14 w-14 items-center justify-center rounded-2xl bg-brand shadow-lg">
                <Feather name="plus" size={28} color={cores.creme} />
              </View>
              <Text className="mt-0.5 text-[11px] font-semibold text-brand">Anunciar</Text>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, size }) => <Feather name="user" size={size} color={color} />,
        }}
      />
    </Tabs>
  )
}
