import { Feather } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AnuncioForm } from '@/components/AnuncioForm'
import { cores } from '@/lib/theme'

export default function NovoAnuncioScreen() {
  const router = useRouter()

  return (
    <View className="flex-1 bg-cream">
      <SafeAreaView edges={['top']} className="bg-brand">
        <View className="flex-row items-center gap-2 px-2 pb-3 pt-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/(app)/meus-anuncios')
            }
            className="h-11 w-11 items-center justify-center rounded-full active:bg-emerald-950"
          >
            <Feather name="arrow-left" size={22} color={cores.creme} />
          </Pressable>
          <Text className="text-xl font-extrabold text-cream">Anunciar sobra</Text>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerClassName="p-4 pb-12"
          keyboardShouldPersistTaps="handled"
        >
          <AnuncioForm onSalvo={() => router.replace('/(app)/meus-anuncios')} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}
