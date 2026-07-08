import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AnuncioForm } from '@/components/AnuncioForm'

/**
 * Conteúdo da aba "Anunciar" — formulário de novo anúncio.
 *
 * A `key` incrementa a cada foco da aba, forçando o AnuncioForm a
 * remontar do zero (campos, fotos) sempre que o usuário volta pra essa
 * aba — sem isso o formulário ficaria com os dados da última tentativa.
 */
export default function AnunciarScreen() {
  const router = useRouter()
  const [key, setKey] = useState(0)

  useFocusEffect(
    useCallback(() => {
      setKey((k) => k + 1)
    }, [])
  )

  return (
    <View className="flex-1 bg-cream">
      <SafeAreaView edges={['top']} className="bg-brand">
        <View className="px-4 pb-3 pt-2">
          <Text className="text-xl font-extrabold text-cream">Anunciar sobra</Text>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="p-4 pb-12" keyboardShouldPersistTaps="handled">
          <AnuncioForm key={key} onSalvo={() => router.replace('/(app)/meus-anuncios')} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}
