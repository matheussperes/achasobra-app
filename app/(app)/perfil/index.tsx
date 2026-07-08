import { Feather } from '@expo/vector-icons'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ProfileForm } from '@/components/ProfileForm'
import { UnidadeToggle } from '@/components/UnidadeToggle'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { sombraCard } from '@/components/ui/sombra'
import { useAuth } from '@/contexts/AuthContext'
import { cores } from '@/lib/theme'

function LinhaPerfil({
  icone,
  rotulo,
  valor,
}: {
  icone: keyof typeof Feather.glyphMap
  rotulo: string
  valor: string | null | undefined
}) {
  return (
    <View className="flex-row items-center gap-3 py-3">
      <View className="h-9 w-9 items-center justify-center rounded-full bg-emerald-50">
        <Feather name={icone} size={16} color={cores.verdeEscuro} />
      </View>
      <View className="flex-1">
        <Text className="text-xs text-muted">{rotulo}</Text>
        <Text className="text-base text-ink">{valor || '—'}</Text>
      </View>
    </View>
  )
}

/**
 * Perfil com toggle de modo local (view/edit) — mesma decisão do web:
 * URL única, sem rota separada de edição.
 */
export default function PerfilScreen() {
  const { user, profile, signOut } = useAuth()
  const [modo, setModo] = useState<'view' | 'edit'>('view')
  const [confirmandoSaida, setConfirmandoSaida] = useState(false)
  const [saindo, setSaindo] = useState(false)

  async function sair() {
    setSaindo(true)
    await signOut()
    setSaindo(false)
    setConfirmandoSaida(false)
  }

  return (
    <View className="flex-1 bg-cream">
      <SafeAreaView edges={['top']} className="bg-brand">
        <View className="px-4 pb-3 pt-2">
          <Text className="text-xl font-extrabold text-cream">Perfil</Text>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerClassName="p-4 pb-12" keyboardShouldPersistTaps="handled">
          {modo === 'edit' ? (
            <View className="rounded-xl bg-white p-4" style={sombraCard}>
              <Text className="mb-4 text-lg font-bold text-ink">Editar perfil</Text>
              <ProfileForm
                profile={profile}
                textoBotao="Salvar alterações"
                onSalvo={() => setModo('view')}
                onCancelar={() => setModo('view')}
              />
            </View>
          ) : (
            <View className="gap-4">
              <View className="items-center rounded-xl bg-white p-6" style={sombraCard}>
                <Avatar nome={profile?.nome} fotoUrl={profile?.foto_url} tamanho={72} />
                <Text className="mt-3 text-xl font-bold text-ink">{profile?.nome ?? '—'}</Text>
                {profile?.empresa ? (
                  <Text className="mt-0.5 text-base text-muted">{profile.empresa}</Text>
                ) : null}
                <Text className="mt-0.5 text-sm text-muted">{user?.email}</Text>
              </View>

              <View className="rounded-xl bg-white px-4" style={sombraCard}>
                <LinhaPerfil
                  icone="map-pin"
                  rotulo="Cidade"
                  valor={profile?.cidade ? `${profile.cidade}/${profile.estado}` : null}
                />
                <View className="h-px bg-stone-100" />
                <LinhaPerfil icone="phone" rotulo="Telefone" valor={profile?.telefone} />
                <View className="h-px bg-stone-100" />
                <LinhaPerfil icone="message-circle" rotulo="WhatsApp" valor={profile?.whatsapp} />
              </View>

              <View className="rounded-xl bg-white p-4" style={sombraCard}>
                <Text className="mb-3 text-sm font-semibold text-ink">Unidade de medida</Text>
                <UnidadeToggle />
                <Text className="mt-2 text-xs text-muted">
                  Como as dimensões dos anúncios aparecem pra você.
                </Text>
              </View>

              <View className="gap-3">
                <Button
                  titulo="Editar perfil"
                  variante="outline"
                  icone={<Feather name="edit-2" size={18} color={cores.textoPrincipal} />}
                  onPress={() => setModo('edit')}
                />
                <Button
                  titulo="Sair"
                  variante="ghost"
                  classNameTexto="text-red-600"
                  icone={<Feather name="log-out" size={18} color={cores.erro} />}
                  onPress={() => setConfirmandoSaida(true)}
                />
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visivel={confirmandoSaida}
        titulo="Sair da conta"
        mensagem="Tem certeza que quer sair?"
        textoConfirmar="Sair"
        destrutivo
        loading={saindo}
        onConfirmar={() => void sair()}
        onCancelar={() => setConfirmandoSaida(false)}
      />
    </View>
  )
}
