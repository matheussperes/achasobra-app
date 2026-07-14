# AchaSobra App — Escopo e Pipeline Completo (Parte Estável)

> **Sobre este documento:** contém o que muda pouco ou nunca — visão do
> produto, stack, arquitetura, schema do banco (compartilhado com o web),
> decisões técnicas fixas e o que fica fora do escopo do MVP. Para o que
> está pronto agora, pendências e histórico recente → consultar
> `AchaSobra_App_Status.md`.
>
> Este é o repositório **nativo** (React Native / Expo), hoje o **único
> cliente ativo** do backend Supabase. O app web original
> (`github.com/matheussperes/achasobra`) foi aposentado (Fase 0.5 da
> migração de empresas) e não escreve mais no banco — ele existe só como
> referência histórica de código/lógica.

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
- `empresas.ts` — `fetchEmpresaDoUsuario`, `getWhatsAppDaEmpresa` (ver §5.9)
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

## 4. Schema do Supabase

> ⚠️ **O app web legado (`achasobra`, Next.js) foi aposentado (Fase 0.5
> da migração de empresas).** Ele não escreve mais no banco. Até essa
> aposentadoria, o schema era compartilhado e qualquer migração precisava
> considerar os dois — essa restrição não existe mais. O schema agora é
> administrado a partir **deste** repositório, em `supabase/sql/*.sql`.

### `profiles`

`id, nome, empresa, telefone, whatsapp, cidade, estado, foto_url,
created_at`. Linha criada automaticamente por trigger
(`handle_new_user`, em `auth.users`) no signup — **o app nunca faz
INSERT em profiles, só UPDATE**. Desde a migração de empresas (§4.1), o
mesmo trigger também cria a empresa do usuário.

`profiles.whatsapp` continua existindo e legível por qualquer
autenticado — é **dado legado**, não a fonte de contato dos anúncios
(essa é `empresas.whatsapp`, com acesso restrito — ver §4.1 e §5.9).

### `anuncios`

`id, user_id, empresa_id, nome_cor, categoria, marca, padrao_id, altura,
largura, espessura, preco, imagens[], status, cidade, estado, descricao,
created_at, expira_em, compra_reportada`.

- `user_id`: quem fisicamente criou o anúncio (proveniência). **Imutável
  por UPDATE** (trigger `anuncios_protege_autoria` — ver §5.9).
- `empresa_id` (desde a migração de empresas): **dono real** do anúncio.
  `NOT NULL`. Toda autorização (RLS) e o WhatsApp de contato vêm daqui,
  não de `user_id`.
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

### 4.1 `empresas` e `empresa_membros` (migração de empresas, Fase 1)

Anúncios pertencem a **empresas** (marcenarias), não a pessoas.
Marceneiro solo = empresa de 1 dono. **Não existe usuário sem empresa**
— o trigger de signup garante isso.

**`empresas`**: `id, nome, whatsapp, cidade, estado, criada_por, created_at`.
`criada_por` é histórico (nullable, `ON DELETE SET NULL`), não
autorização — quem manda é `empresa_membros.papel`.

**`empresa_membros`**: `id, empresa_id, user_id, papel ('dono' |
'funcionario'), created_at`. `UNIQUE (empresa_id, user_id)` +
**índice único parcial `WHERE papel = 'dono'`** — um dono por empresa,
sempre. A linha do dono é imutável por UPDATE/DELETE de cliente
autenticado (trigger `protege_dono` — nem remoção, nem rebaixamento, nem
troca de `user_id`/`empresa_id`). Transferência de posse **não é** um
UPDATE simples — vai exigir function dedicada (fase futura).

**Ponte temporária (remover na Fase 4, quando existir tela de editar
empresa):** trigger `profiles_sync_empresa` espelha
`nome`/`whatsapp`/`cidade`/`estado` do **dono** pra empresa a cada UPDATE
em `profiles`. Efeito colateral aceito: hoje, editar "Empresa" no perfil
renomeia a empresa.

**Nota para convites (Fase 4, não implementado):** a policy de INSERT em
`empresa_membros` cobre o dono convidando; o **aceite** pelo funcionário
é auto-inserção e não passa nela — vai exigir function `SECURITY
DEFINER` (ex.: `aceitar_convite(token)`), não um `.insert()` direto.

Ver `lib/empresas.ts` no app: `fetchEmpresaDoUsuario`,
`getWhatsAppDaEmpresa` (ver §5.9).

### Storage buckets

- `anuncios-imagens` (público) — path **`{empresa_id}/{anuncio_id}/{timestamp}-{indice}.webp`**
  (mudou na migração de empresas; antes era `{user_id}/...`)
- `avatares` (público) — path `{user_id}/{timestamp}.webp` (não mudou —
  avatar é pessoal, não da empresa)

Ambos aceitam `image/jpeg` como content-type mesmo com extensão `.webp`
no path (decisão herdada do web).

### Auth

- Confirmação de e-mail **desabilitada** (login imediato após cadastro).
- Recuperação de senha via PKCE (`resetPasswordForEmail` +
  `exchangeCodeForSession`).
- Redirect URLs precisam incluir: `achasobra://auth/confirm` (nativo) e
  a URL de produção/preview do Vercel deste app + `/auth/confirm` (web).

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

### 5.9 Posse é da empresa, não da pessoa (migração de empresas, Fase 1)

Desde a migração de empresas, **todo anúncio pertence a uma empresa**
(`anuncios.empresa_id`), não a um usuário. `user_id` continua existindo
só como proveniência (quem fisicamente criou) e é **imutável por
UPDATE**. Consequências no código:

- **Criar anúncio** grava `empresa_id = empresa.id` (do `AuthContext`) —
  nunca `user_id`. Cidade/estado do anúncio vêm da **empresa**, não do
  profile de quem cria (com funcionário, herdar do criador seria bug —
  ele pode morar em outra cidade).
- **"Meus Anúncios"** filtra por `empresa_id`, não por `user_id` — todo
  membro vê e gerencia os anúncios da empresa inteira.
- **Upload de fotos** usa `empresa_id` no path (ver Storage buckets
  acima), autorizado por `eh_membro(pasta)` na RLS.
- **WhatsApp do anúncio é `empresas.whatsapp`, nunca `profiles.whatsapp`
  nem o join do "vendedor".** `lib/empresas.ts#getWhatsAppDaEmpresa` é o
  **único** ponto do app autorizado a ler essa coluna — todo lugar que
  precisa do número passa por essa função, nunca por select direto ou
  join espalhado. Isso existe pra permitir, numa fase futura, trocar o
  corpo da função por uma chamada RPC `SECURITY DEFINER` (que confere
  plano, registra o contato e só então devolve o número) **sem tocar em
  nenhuma tela**.
- `AuthContext` expõe `empresa` ao lado de `profile`, carregada no mesmo
  bloco assíncrono fora do callback do `onAuthStateChange` (mesma regra
  do §5.2 — nada de `await` direto no callback).

**Funções de autorização no banco** (todas `SECURITY DEFINER`, pra não
recursar RLS): `eh_membro(empresa_id)`, `eh_dono(empresa_id)`,
`eh_membro_pasta(texto_da_pasta)` (variante pro Storage, com cast
protegido — pasta não-UUID nega em vez de derrubar o bucket).

Detalhe completo da migração (SQL, decisões, testes de vazamento):
`supabase/sql/006_empresas.sql` e `docs/migracao-empresas/`.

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

- App web legado, aposentado (só como referência histórica de lógica —
  não escreve mais no banco): `github.com/matheussperes/achasobra`,
  deploy antigo em https://achasobra.vercel.app
- Schema deste app: `supabase/sql/*.sql` (neste repositório)
- Migração de empresas (relatório, SQL, planos de teste):
  `docs/migracao-empresas/`
- Deploy web deste app: https://achasobra-app.vercel.app
