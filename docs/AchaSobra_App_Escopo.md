# AchaSobra App — Escopo e Pipeline Completo (Parte Estável)

> **Sobre este documento:** contém o que muda pouco ou nunca — visão do
> produto, stack, arquitetura, schema do banco (compartilhado com o web),
> decisões técnicas fixas e o que fica fora do escopo do MVP. Para o que
> está pronto agora, pendências e histórico recente → consultar
> `AchaSobra_App_Status.md`.
>
> Este é o repositório **nativo** (React Native / Expo). O app web
> original vive em `github.com/matheussperes/achasobra` e continua em
> produção — os dois consomem o **mesmo backend Supabase**, sem migração
> de dados nem período de transição: são duas frentes paralelas.

---

## 1. Visão do produto

Marketplace de sobras de MDF para marceneiros do Vale do Paraíba,
começando por Taubaté, Guaratinguetá e Lorena (SP). Conecta quem tem
sobra de chapa com quem precisa, na mesma região, via WhatsApp — sem
pagamento dentro do app.

- **Dono do produto:** Matheus Gonçalves Peres, marcenaria Mavic
  Planejados (Taubaté/SP).
- **Repositório nativo:** `github.com/matheussperes/achasobra-app`
  (branch `main`).
- **Deploy web (Vercel):** https://achasobra-app.vercel.app
- **Backend:** Supabase — `https://kojmhwzzljmwidourfdm.supabase.co`
  (mesma instância do app web; nunca recriar).

---

## 2. Stack técnica

| Camada | Tecnologia |
|---|---|
| Framework | Expo SDK 57 (React Native 0.86, New Architecture ligada) |
| Navegação | Expo Router (file-based, `app/`) |
| Linguagem | TypeScript estrito |
| Estilo | NativeWind v4 (Tailwind para RN) — sem `tailwind.config.ts` separado do resto, config em `tailwind.config.js` + `global.css` |
| Backend | Supabase (`@supabase/supabase-js`) — Auth, Postgres, Storage |
| Formulários | `react-hook-form` + `zod` |
| Fotos | `expo-image-picker` + `expo-image-manipulator` |
| Notificações | `expo-notifications` (estrutura base, sem servidor de push configurado) |
| Persistência local | `react-native-mmkv` (AsyncStorage/localStorage não usados para isso) |
| Pickers nativos | `@react-native-picker/picker` (Select universal Web/Android; iOS usa bottom sheet próprio) |
| Web | `react-native-web`, exportado como site estático (`expo export --platform web`) e hospedado na Vercel |

**Alvo de plataformas:** Android, iOS e Web a partir do mesmo código-fonte
(“universal app”). Não existem forks de tela por plataforma além de
pequenos `Platform.OS` checks pontuais (ex.: `Select`, `lib/supabase.ts`).

---

## 3. Arquitetura

### 3.1 Navegação (Expo Router)

```
app/
├── (public)/                  # sem autenticação
│   ├── index.tsx              # landing/splash
│   ├── login.tsx
│   ├── cadastro.tsx
│   ├── recuperar-senha.tsx
│   └── redefinir-senha.tsx
├── (app)/                     # protegido: login + perfil completo
│   ├── _layout.tsx            # Tabs: Marketplace / Meus Anúncios / Anunciar / Perfil
│   ├── marketplace/
│   │   ├── index.tsx          # feed com busca, filtros e grid responsivo
│   │   └── [id].tsx           # detalhe estilo e-commerce
│   ├── meus-anuncios/
│   │   ├── index.tsx
│   │   └── [id]/{index,editar}.tsx
│   ├── anunciar.tsx           # aba de criação (não é modal — ver §5.3)
│   └── perfil/index.tsx       # view + edição inline, toggle cm/mm
├── auth/confirm.tsx           # destino do deep link de recuperação de senha
└── completar-perfil.tsx       # obrigatório após cadastro, fora dos grupos
```

`app/_layout.tsx` é o `RouteGuard`: única fonte de decisão de redirect,
baseada em `useAuth()`. Ver regras em §5.1.

### 3.2 Contexts (estado global)

| Context | Arquivo | Para quê |
|---|---|---|
| `AuthContext` | `contexts/AuthContext.tsx` | sessão + profile, fonte única de autenticação |
| `CityFilterContext` | `contexts/CityFilterContext.tsx` | cidade do filtro do marketplace |
| `UnidadeContext` | `contexts/UnidadeContext.tsx` | preferência cm/mm |

Ordem no `app/_layout.tsx`: `SafeAreaProvider > AuthProvider >
CityFilterProvider > UnidadeProvider > RouteGuard > Stack`.

### 3.3 `lib/` — domínio e infraestrutura

- `supabase.ts` — cliente singleton (ver §5.2)
- `anuncios.ts` — tipo `Anuncio`, categorias, espessuras, formatação, link do WhatsApp
- `unidade.ts` — conversão e formatação cm/mm
- `cidades.ts` — cidades do MVP
- `padroes.ts` — catálogo de marcas/padrões MDF (tabela `padroes_mdf`)
- `imagens.ts` — compressão e upload de fotos (anúncios e avatar)
- `telefone.ts` — máscara de telefone/WhatsApp
- `storage.ts` — wrapper MMKV com fallback em memória (Expo Go)
- `notifications.ts` — registro de push token (sem backend de envio ainda)
- `validations/` — schemas Zod (`auth.ts`, `profile.ts`, `anuncio.ts`)

### 3.4 `components/` — UI

- `ui/` — kit próprio: `Button`, `Input`, `Select`, `Avatar`, `Badge`,
  `Skeleton`, `ActionSheet`, `ConfirmDialog`, `sombra.ts`
- Compostos: `AnuncioCard`, `MeuAnuncioCard`, `AnuncioForm`,
  `ProfileForm`, `FotoPicker`, `PadraoAutocomplete`, `CitySelector`,
  `UnidadeToggle`, `EmptyState`

---

## 4. Schema do Supabase (compartilhado com o app web — não recriar)

O schema é administrado a partir do repositório web
(`achasobra/supabase/sql/*.sql`) e consumido por ambos os apps. Qualquer
migração nova deve ser feita lá e documentada nos dois lados.

### `profiles`

`id, nome, empresa, telefone, whatsapp, cidade, estado, foto_url,
created_at`. Linha criada automaticamente por trigger
(`on_auth_user_created`) no signup — **o app nunca faz INSERT em
profiles, só UPDATE**.

### `anuncios`

`id, user_id, nome_cor, categoria, marca, padrao_id, altura, largura,
espessura, preco, imagens[], status, cidade, estado, descricao,
created_at, expira_em, compra_reportada`.

- `altura`/`largura`: **sempre cm** no banco (numeric).
- `espessura`: **sempre mm** no banco (numeric).
- `status`: `'disponivel' | 'vendido'`.
- `expira_em`: 30 dias a partir da criação.
- `padrao_id`: FK opcional para `padroes_mdf` (null = padrão digitado
  fora do catálogo).
- Select usa `*` de propósito (roundtrip garantido, resiliente a coluna
  nova antes do app atualizar).

### `padroes_mdf`

`id, marca, nome, categoria, linha, created_at`. Catálogo somente
leitura para `anon`/`authenticated`; escrita só via service role.
`buscarMarcas()`/`buscarPadroes()` em `lib/padroes.ts` consultam essa
tabela, com fallback estático de 10 marcas se a query falhar/vier vazia.

### Storage buckets

- `anuncios-imagens` (público) — path `{user_id}/{anuncio_id}/{timestamp}.webp`
- `avatares` (público) — path `{user_id}/{timestamp}.webp`

Ambos aceitam `image/jpeg` como content-type mesmo com extensão `.webp`
no path (decisão herdada do web).

### Auth

- Confirmação de e-mail **desabilitada** (login imediato após cadastro).
- Recuperação de senha via PKCE (`resetPasswordForEmail` +
  `exchangeCodeForSession`).
- Redirect URLs precisam incluir, além dos já configurados pro web:
  `achasobra://auth/confirm` (nativo) e a URL de produção/preview do
  Vercel deste app + `/auth/confirm` (web).

---

## 5. Decisões técnicas fixas (não reabrir sem motivo forte)

### 5.1 Proteção de rotas

Regras do `RouteGuard` (`app/_layout.tsx`), nesta ordem:

1. Não logado → força `(public)`; tentativa de `(app)` ou
   `completar-perfil` redireciona pra `/login`.
2. Logado com perfil incompleto (`nome` ou `cidade` nulos) → força
   `/completar-perfil`.
3. Logado com perfil completo → sai de rotas públicas/completar-perfil
   pro marketplace.
4. Exceções: `/auth/confirm` e `/redefinir-senha` correm com sessão de
   recovery ativa e não são redirecionadas por essas regras.

### 5.2 Auth — antipadrão do deadlock (herdado do web, mesma causa raiz)

- **Nunca `await` dentro do callback de `onAuthStateChange`** — trava o
  lock interno do Supabase (`navigator.locks`/lock nativo). Toda query
  disparada a partir do callback sai via `setTimeout(fn, 0)`.
- Cliente Supabase é **singleton** (`lib/supabase.ts`), nunca instanciar
  outro `createClient` em nenhum lugar do app.
- **Em toda troca real de sessão** (login, sessão inicial persistida) o
  contexto volta `loading=true` antes do fetch assíncrono do profile —
  sem isso o `RouteGuard` decide com o profile antigo (null) e manda o
  usuário pra `completar-perfil` por engano antes de corrigir sozinho.
  Exceção: evento `TOKEN_REFRESHED` não reseta `loading` (é silencioso,
  não deve piscar a splash pra quem já está usando o app). Bug real já
  corrigido uma vez — ver Status.md.

### 5.3 Tab "Anunciar" é uma aba de verdade, não modal nem push

O botão central "Anunciar" **não** empurra uma tela pra dentro da stack
de outra aba, e **não** é apresentado como modal. É uma
`Tabs.Screen` própria (`app/(app)/anunciar.tsx`), com `tabBarButton`
customizado só no visual (o `onPress` chama o `props.onPress` padrão da
tab, não um `router.push` manual).

Motivo: duas tentativas anteriores quebraram UX de formas diferentes —
push pra dentro da stack de "Meus Anúncios" exigia dois toques pra
voltar (React Navigation preserva a stack da aba ao trocar de aba);
modal cobria a tab bar inteira. Aba dedicada resolve os dois de uma vez.
O formulário remonta via `key` a cada foco da aba
(`useFocusEffect`) pra sempre abrir em branco.

### 5.4 Filtro de cidade

Precedência: MMKV (`achasobra:cidade-filtro`) > cidade do perfil >
Taubaté/SP (default). Editar a cidade no perfil **não** muda o filtro —
só o seletor de cidade do marketplace muda. Cidades do MVP: Taubaté,
Guaratinguetá, Lorena (estado fixo SP, `NOMES_ESTADOS`/`ESTADOS_DISPONIVEIS`
em `lib/cidades.ts` já preparados pra múltiplos estados no futuro).

### 5.5 Preferência de unidade (cm/mm)

- Banco: `altura`/`largura` sempre cm, `espessura` sempre mm — **isso
  nunca muda**, é só exibição/entrada que respeita a preferência.
- Persistida em MMKV (`achasobra:unidade-medida`), default `'cm'`.
- `lib/unidade.ts` centraliza toda conversão — nunca converter cm/mm
  manualmente em componente.
- Filtro de espessura no marketplace compara sempre o valor bruto salvo
  (mm), independente da preferência de quem está buscando.

### 5.6 Upload de fotos

- Até 5 fotos por anúncio, 1 foto de avatar (corte quadrado obrigatório).
- Compressão via `expo-image-manipulator`: máx. 1600px no maior lado,
  qualidade inicial 0.7 com fallback decrescente (0.7 → 0.5 → 0.35) até
  caber em ~1MB. Sempre convertida pra JPEG, mesmo com extensão `.webp`
  no path salvo (Storage aceita `image/jpeg` nesse content-type).

### 5.7 Mensagem do WhatsApp

Template atual (`linkWhatsApp` em `lib/anuncios.ts`):

> "Olá! Vi seu anúncio no AchaSobra: {categoria} {nome_cor} {marca} de
> {altura × largura cm · espessura mm}. Ainda está disponível para
> retirada em {cidade}? {link do anúncio}"

O link aponta pra `EXPO_PUBLIC_WEB_URL + /marketplace/{id}` (fallback
`https://achasobra-app.vercel.app`). Medidas na mensagem usam sempre
cm/mm nativos do banco, **não** a preferência de exibição de quem está
enviando (mensagem vai pra um terceiro — usar a unidade pessoal do
remetente confundiria o comprador).

### 5.8 Diálogos e menus — nunca `Alert.alert` com mais de 1 botão

`Alert.alert` com 2-3 botões não é confiável no React Native Web (a
implementação só trata 1 ou 2 botões via `window.alert`/`confirm`, que
além disso pode vir bloqueado em iframes de preview). Usar sempre:

- `components/ui/ConfirmDialog.tsx` — confirmação sim/não (substituiu
  Alert de 2 botões: marcar vendido, excluir, sair).
- `components/ui/ActionSheet.tsx` — menu de opções (substituiu Alert de
  3 botões: escolher câmera/galeria).

`Alert.alert` com 1 botão (avisos de erro) continua OK.

---

## 6. Pipeline de desenvolvimento e deploy

### 6.1 Ambiente local

```bash
npm install                 # roda scripts/gerar-icones.js no postinstall
cp .env.example .env        # preencher EXPO_PUBLIC_SUPABASE_ANON_KEY
npx expo start               # ou: npm run android / ios / web
```

Ícones (`assets/images/icon.png`, `adaptive-icon.png`) são gerados
automaticamente (placeholder verde da marca) e ficam fora do git — trocar
pela arte final antes de publicar nas lojas.

### 6.2 Git — fluxo atual (diferente do app web)

**Ainda não há o mesmo ritual de branch+PR do web.** Nesta fase inicial,
o desenvolvimento via Claude Code aconteceu direto na branch `main` do
`achasobra-app`, em blocos pequenos com commit + push imediato a cada
bloco fechado, sem preview intermediário — o usuário valida direto no
deploy de produção da Vercel. **Ao crescer, migrar para o mesmo fluxo do
web** (branch por feature, preview, PR, merge) — ver §7.

### 6.3 Deploy Web (Vercel)

Projeto `achasobra-app` na Vercel, linkado ao repo GitHub, domínio
`achasobra-app.vercel.app`. Build definido em `vercel.json`:

```json
{
  "buildCommand": "expo export --platform web",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Variáveis de ambiente necessárias na Vercel (Settings → Environment
Variables): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`,
`EXPO_PUBLIC_WEB_URL`.

### 6.4 Build nativo (Android/iOS) — ainda não configurado

Não há EAS Build configurado neste projeto ainda. Quando for a hora de
gerar um APK/AAB ou build iOS: `eas build`, precisa de conta Expo (EAS),
`eas.json`, bundle identifiers já definidos em `app.json`
(`com.mavicplanejados.achasobra`).

---

## 7. Fora do escopo do MVP (mesma decisão do app web)

- Pagamentos (Mercado Pago, Asaas)
- Planos pagos
- Notificações push com servidor de envio (estrutura de client existe,
  sem backend)
- Login social (Google, Apple)
- 2FA
- Sistema anti-fantasma completo (expiração via `expira_em` existe no
  banco; lembretes/notificações proativas não implementadas no app
  nativo — o web já tem camadas 2, 4 e 5, ver docs do web)
- Quantidade/estoque por anúncio (cada anúncio = 1 chapa; o texto "1
  unidade disponível" no detalhe é fixo, não vem de coluna nova)
- Bairro do vendedor (só cidade/estado — não existe coluna de bairro)

---

## 8. Referências

- App web (mesmo backend, lógica de referência):
  `github.com/matheussperes/achasobra`
- Schema completo e SQL de migração: `achasobra/supabase/sql/*.sql` e
  `achasobra/docs/AchaSobra_Base.md`
- Deploy web deste app: https://achasobra-app.vercel.app
- Deploy web do app original: https://achasobra.vercel.app
