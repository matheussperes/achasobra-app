import { Feather } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ProfileForm } from '@/components/ProfileForm'
import { useAuth } from '@/contexts/AuthContext'
import { cores } from '@/lib/theme'

/**
 * Primeiro acesso após o cadastro: nome e cidade são obrigatórios para
 * liberar o app. O RouteGuard mantém o usuário aqui até completar.
 */
export default function CompletarPerfilScreen() {
  const { profile, signOut } = useAuth()
  const router = useRouter()

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow px-6 py-6"
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-6 flex-row items-center justify-between">
            <Text className="text-2xl font-extrabold text-brand">Complete seu perfil</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void signOut()}
              className="min-h-12 flex-row items-center gap-1.5 rounded-lg px-2 active:bg-stone-200"
            >
              <Feather name="log-out" size={18} color={cores.textoSecundario} />
              <Text className="text-base font-semibold text-muted">Sair</Text>
            </Pressable>
          </View>

          <Text className="mb-6 text-base leading-6 text-muted">
            Conta criada! Agora diga quem você é e de onde fala — é o que os
            outros marceneiros vão ver nos seus anúncios.
          </Text>

          <ProfileForm
            profile={profile}
            textoBotao="Começar a usar"
            onSalvo={() => router.replace('/(app)/marketplace')}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
