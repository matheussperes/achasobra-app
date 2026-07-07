/**
 * Persistência local chave-valor (equivalente ao localStorage do web).
 *
 * Usa MMKV quando o módulo nativo está disponível (dev build / produção).
 * No Expo Go o MMKV não existe — caímos para um Map em memória, então o
 * filtro de cidade simplesmente não persiste entre sessões ali. É uma
 * degradação aceitável para desenvolvimento rápido.
 */
import type { MMKV } from 'react-native-mmkv'

let mmkv: MMKV | null = null
try {
  // require dinâmico: import estático quebraria o bundle no Expo Go
  const { MMKV: MMKVClass } = require('react-native-mmkv') as typeof import('react-native-mmkv')
  mmkv = new MMKVClass()
} catch {
  mmkv = null
}

const memoria = new Map<string, string>()

export const storage = {
  getString(chave: string): string | undefined {
    return mmkv ? mmkv.getString(chave) : memoria.get(chave)
  },
  set(chave: string, valor: string): void {
    if (mmkv) {
      mmkv.set(chave, valor)
    } else {
      memoria.set(chave, valor)
    }
  },
  delete(chave: string): void {
    if (mmkv) {
      mmkv.delete(chave)
    } else {
      memoria.delete(chave)
    }
  },
}
