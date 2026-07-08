import { Feather } from '@expo/vector-icons'
import { Modal, Pressable, Text, View } from 'react-native'
import { cores } from '@/lib/theme'

type OpcaoActionSheet = {
  label: string
  icone?: keyof typeof Feather.glyphMap
  destrutivo?: boolean
  onPress: () => void
}

type ActionSheetProps = {
  visivel: boolean
  titulo?: string
  opcoes: OpcaoActionSheet[]
  onFechar: () => void
}

/**
 * Menu de ações em bottom sheet (ex.: "tirar foto" / "escolher da
 * galeria"). Substitui Alert.alert com 3+ botões — no React Native Web
 * esse caso não é suportado (a implementação só trata 1 ou 2 botões) e
 * nenhum callback dispara, deixando o botão "sem fazer nada".
 */
export function ActionSheet({ visivel, titulo, opcoes, onFechar }: ActionSheetProps) {
  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={onFechar}>
      <Pressable className="flex-1 bg-black/40" onPress={onFechar} />
      <View className="rounded-t-3xl bg-white px-4 pb-8 pt-2">
        <View className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-stone-300" />
        {titulo ? <Text className="px-1 pb-3 pt-1 text-center text-sm text-muted">{titulo}</Text> : null}
        <View className="gap-2">
          {opcoes.map((opcao) => (
            <Pressable
              key={opcao.label}
              accessibilityRole="button"
              onPress={opcao.onPress}
              className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-stone-100 px-4 active:bg-stone-200"
            >
              {opcao.icone ? (
                <Feather
                  name={opcao.icone}
                  size={18}
                  color={opcao.destrutivo ? cores.erro : cores.textoPrincipal}
                />
              ) : null}
              <Text
                className={`text-base font-semibold ${opcao.destrutivo ? 'text-red-600' : 'text-ink'}`}
              >
                {opcao.label}
              </Text>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={onFechar}
            className="min-h-12 items-center justify-center rounded-xl bg-stone-100 px-4 active:bg-stone-200"
          >
            <Text className="text-base font-semibold text-muted">Cancelar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}
