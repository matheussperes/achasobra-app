import { Feather } from '@expo/vector-icons'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { Alert, Pressable, ScrollView, Text, View } from 'react-native'
import { MAX_FOTOS, type FotoLocal } from '@/lib/imagens'
import { cores } from '@/lib/theme'

/**
 * Foto do formulário de anúncio: pode ser uma URL já salva no Storage
 * (edição) ou um arquivo local recém escolhido (uri file://).
 */
export type FotoForm =
  | { tipo: 'remota'; url: string }
  | { tipo: 'local'; foto: FotoLocal }

type FotoPickerProps = {
  fotos: FotoForm[]
  onChange: (fotos: FotoForm[]) => void
}

/** Grid de até 5 fotos com botões de adicionar (câmera/galeria) e remover. */
export function FotoPicker({ fotos, onChange }: FotoPickerProps) {
  const podeAdicionar = fotos.length < MAX_FOTOS

  async function adicionarDaGaleria() {
    const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!permissao.granted) {
      Alert.alert('Permissão necessária', 'Autorize o acesso às fotos para anunciar.')
      return
    }
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsMultipleSelection: true,
      selectionLimit: MAX_FOTOS - fotos.length,
      quality: 0.7,
    })
    if (resultado.canceled) return
    const novas: FotoForm[] = resultado.assets.map((a) => ({
      tipo: 'local',
      foto: { uri: a.uri, width: a.width, height: a.height },
    }))
    onChange([...fotos, ...novas].slice(0, MAX_FOTOS))
  }

  async function adicionarDaCamera() {
    const permissao = await ImagePicker.requestCameraPermissionsAsync()
    if (!permissao.granted) {
      Alert.alert('Permissão necessária', 'Autorize o uso da câmera para fotografar a sobra.')
      return
    }
    const resultado = await ImagePicker.launchCameraAsync({ quality: 0.7 })
    if (resultado.canceled) return
    const a = resultado.assets[0]
    onChange(
      [...fotos, { tipo: 'local' as const, foto: { uri: a.uri, width: a.width, height: a.height } }].slice(
        0,
        MAX_FOTOS
      )
    )
  }

  function escolherOrigem() {
    Alert.alert('Adicionar foto', 'De onde vem a foto da sobra?', [
      { text: 'Tirar foto', onPress: () => void adicionarDaCamera() },
      { text: 'Escolher da galeria', onPress: () => void adicionarDaGaleria() },
      { text: 'Cancelar', style: 'cancel' },
    ])
  }

  function remover(indice: number) {
    onChange(fotos.filter((_, i) => i !== indice))
  }

  return (
    <View>
      <Text className="mb-1.5 text-sm font-medium text-ink">
        Fotos <Text className="font-normal text-muted">({fotos.length}/{MAX_FOTOS})</Text>
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 py-1">
        {fotos.map((foto, i) => (
          <View key={foto.tipo === 'remota' ? foto.url : foto.foto.uri} className="relative">
            <Image
              source={{ uri: foto.tipo === 'remota' ? foto.url : foto.foto.uri }}
              style={{ width: 96, height: 96, borderRadius: 12 }}
              contentFit="cover"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remover foto ${i + 1}`}
              onPress={() => remover(i)}
              hitSlop={8}
              className="absolute -right-2 -top-2 h-7 w-7 items-center justify-center rounded-full bg-red-600"
            >
              <Feather name="x" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        ))}
        {podeAdicionar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Adicionar foto"
            onPress={escolherOrigem}
            className="h-24 w-24 items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-stone-100 active:bg-stone-200"
          >
            <Feather name="camera" size={24} color={cores.textoSecundario} />
            <Text className="mt-1 text-xs font-medium text-muted">Adicionar</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  )
}
