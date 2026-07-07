import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/ui/Button'
import { cores } from '@/lib/theme'

/** Landing para quem ainda não entrou: apresentação + CTA de login/cadastro. */
export default function LandingScreen() {
  const router = useRouter()

  return (
    <View className="flex-1 bg-brand">
      <SafeAreaView className="flex-1 justify-between px-6 py-8">
        <View className="flex-1 items-center justify-center">
          <View className="mb-6 h-20 w-20 items-center justify-center rounded-3xl bg-emerald-800">
            <MaterialCommunityIcons name="texture-box" size={44} color={cores.creme} />
          </View>
          <Text className="text-4xl font-extrabold text-cream">AchaSobra</Text>
          <Text className="mt-4 max-w-xs text-center text-base leading-6 text-emerald-100">
            Sobras de MDF entre marceneiros do Vale do Paraíba. Anuncie o que
            sobrou, ache o que falta e combine pelo WhatsApp.
          </Text>
        </View>

        <View className="gap-3">
          <Button titulo="Entrar" onPress={() => router.push('/(public)/login')} />
          <Button
            titulo="Criar conta"
            variante="outline"
            className="border-emerald-600 active:bg-emerald-800"
            classNameTexto="text-cream"
            onPress={() => router.push('/(public)/cadastro')}
          />
        </View>
      </SafeAreaView>
    </View>
  )
}
