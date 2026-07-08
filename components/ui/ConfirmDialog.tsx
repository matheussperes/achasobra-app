import { Modal, Pressable, Text, View } from 'react-native'
import { Button } from '@/components/ui/Button'

type ConfirmDialogProps = {
  visivel: boolean
  titulo: string
  mensagem: string
  textoConfirmar?: string
  textoCancelar?: string
  destrutivo?: boolean
  loading?: boolean
  onConfirmar: () => void
  onCancelar: () => void
}

/**
 * Diálogo de confirmação em bottom sheet.
 *
 * Substitui Alert.alert(title, msg, [botão, botão]) — no React Native Web
 * o Alert com mais de um botão não dispara callbacks de forma confiável
 * (RNW só mapeia 1 ou 2 botões para window.alert/confirm, e confirm()
 * pode vir bloqueado em contextos de preview). Um modal próprio funciona
 * igual em Web, iOS e Android.
 */
export function ConfirmDialog({
  visivel,
  titulo,
  mensagem,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  destrutivo = false,
  loading = false,
  onConfirmar,
  onCancelar,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={onCancelar}>
      <Pressable className="flex-1 items-center justify-center bg-black/40 px-6" onPress={onCancelar}>
        <Pressable className="w-full max-w-sm rounded-2xl bg-white p-5" onPress={(e) => e.stopPropagation()}>
          <Text className="text-lg font-bold text-ink">{titulo}</Text>
          <Text className="mt-2 text-sm leading-5 text-muted">{mensagem}</Text>
          <View className="mt-5 flex-row gap-3">
            <View className="flex-1">
              <Button titulo={textoCancelar} variante="outline" onPress={onCancelar} disabled={loading} />
            </View>
            <View className="flex-1">
              <Button
                titulo={textoConfirmar}
                variante={destrutivo ? 'destructive' : 'primary'}
                loading={loading}
                onPress={onConfirmar}
              />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  )
}
