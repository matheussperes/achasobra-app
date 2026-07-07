/**
 * Estrutura base de push notifications (Expo Notifications).
 *
 * Nesta versão NÃO há servidor de push configurado — este módulo apenas
 * pede permissão e obtém o Expo Push Token, deixando o terreno pronto
 * para o backend de notificações do anti-fantasma (Sprint futuro).
 */
import * as Notifications from 'expo-notifications'
import Constants from 'expo-constants'
import { Platform } from 'react-native'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
})

/**
 * Pede permissão e retorna o Expo Push Token, ou null quando o usuário
 * negou / o dispositivo não suporta (emulador, Expo Go no Android).
 */
export async function registrarPushToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Padrão',
        importance: Notifications.AndroidImportance.DEFAULT,
      })
    }

    const { status: statusAtual } = await Notifications.getPermissionsAsync()
    let status = statusAtual
    if (status !== 'granted') {
      const pedido = await Notifications.requestPermissionsAsync()
      status = pedido.status
    }
    if (status !== 'granted') return null

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId
    const token = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    )
    return token.data
  } catch (err) {
    console.warn('[PUSH] Não foi possível registrar o push token:', err)
    return null
  }
}
