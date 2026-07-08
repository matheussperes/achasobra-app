import { Feather } from '@expo/vector-icons'
import { Tabs, useRouter } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { cores } from '@/lib/theme'

/**
 * Bottom tab bar: Marketplace / Meus Anúncios / Anunciar (botão central
 * destacado) / Perfil. O item "Anunciar" não troca de tab — abre a tela
 * de novo anúncio como modal irmão dos tabs (ver app/(app)/_layout.tsx),
 * nunca dentro da stack de nenhuma tab.
 */
export default function AppTabsLayout() {
  const router = useRouter()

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
              onPress={() => router.push('/(app)/novo-anuncio')}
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
