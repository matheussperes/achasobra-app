# Migração de Empresas — Plano do Passo 1.2 (app) e Plano de Teste

> Fase 1, Etapa 2 · branch `feat/empresas-schema` · acompanha o
> `supabase/sql/006_empresas.sql` (escrito, **não aplicado**).
>
> **Critério de aceite do Passo 1.2:** o app funciona EXATAMENTE como
> hoje. Nenhuma tela nova, nenhum comportamento novo. Refactor invisível.
> Este documento DESCREVE — nada daqui foi implementado.

---

## 1. Ordem de implementação proposta

A ordem importa: o app atual continua funcionando com o schema novo
(`user_id` permanece e as policies aceitam o dono como membro), então o
SQL pode ser aplicado ANTES do app mudar — mas com uma exceção: o
**upload de fotos** quebra no momento em que o SQL rodar, porque a policy
de INSERT do bucket passa a exigir pasta = empresa e o app ainda sobe em
pasta = user. Por isso:

1. Aplicar o `006_empresas.sql` (rodada futura, após sua revisão).
2. **No mesmo dia**, mergear o Passo 1.2 — a janela entre os dois é o
   único período em que "criar anúncio com foto" falha (o resto do app
   segue intacto). Alternativa zero-janela: mergear o app primeiro com
   upload já no path novo? Não — o path novo exige `empresa_id`, que não
   existe antes do SQL. A janela é inevitável; manter curta.

## 2. Mudanças no app, arquivo por arquivo

### 2.1 `lib/empresas.ts` (novo)

```ts
export type Empresa = {
  id: string
  nome: string | null
  whatsapp?: string | null   // só via getWhatsAppDaEmpresa — ver 2.7
  cidade: string | null
  estado: string | null
}

// A empresa do usuário logado, via empresa_membros (RLS garante que só
// vem a(s) dele). MVP: primeira empresa — multiempresa fica pra depois.
export async function fetchEmpresaDoUsuario(userId: string): Promise<Empresa | null>

// ÚNICO ponto do app que lê empresas.whatsapp. Hoje: SELECT whatsapp
// FROM empresas WHERE id = _id. Na Fase 3 este corpo vira chamada de RPC
// SECURITY DEFINER (confere plano → registra contato → devolve número)
// SEM tocar em nenhuma tela.
export async function getWhatsAppDaEmpresa(empresaId: string): Promise<string | null>
```

### 2.2 `contexts/AuthContext.tsx`

- Novo estado: `empresa: Empresa | null`, exposto no contexto ao lado de
  `profile`.
- Carregamento dentro do MESMO `setTimeout(fn, 0)` que já busca o
  profile — ⚠️ **antipadrão do deadlock**: nenhum `await` entra no
  callback do `onAuthStateChange`; o bloco assíncrono existente passa a
  fazer `fetchProfile` + `fetchEmpresaDoUsuario` e só então
  `setLoading(false)` (mesma garantia de hoje: a UI nunca vê user sem
  profile/empresa resolvidos).
- `refreshProfile()` passa a recarregar também a empresa (a sincronia
  profile→empresa do banco muda a empresa quando o dono edita o perfil —
  recarregar juntos mantém o estado do app coerente).

### 2.3 `lib/anuncios.ts`

- Tipo `Anuncio`: + `empresa_id: string`.
- `SELECT_ANUNCIO_COM_VENDEDOR`: o join ganha a empresa:
  `*, vendedor:profiles(nome, empresa, cidade, estado, foto_url),
  empresa:empresas(id, nome, cidade, estado)` — **sem `whatsapp`** no
  join (regra do 2.7). O join a `profiles` é mantido só para exibição
  (nome/foto de quem criou), idêntico ao visual de hoje.
- `linkWhatsApp(whatsapp, anuncio)`: assinatura mantida — quem muda é o
  chamador, que obtém o número via `getWhatsAppDaEmpresa`.

### 2.4 `components/AnuncioForm.tsx`

- INSERT ganha `empresa_id: empresa.id`.
- ⚠️ `cidade`/`estado` do anúncio passam a vir **da empresa**, não do
  profile de quem cria (com funcionário, herdar do criador vira bug — o
  ajudante pode morar em outra cidade). Durante a ponte da Fase 1 os dois
  valores são idênticos (sincronia dono→empresa), então zero mudança
  visível.
- O card "Cidade do anúncio — herdada do seu perfil" muda o texto-fonte
  interno, mas exibe o mesmo valor.

### 2.5 `lib/imagens.ts`

- `uploadFotoAnuncio(foto, empresaId, anuncioId, indice)` — path novo
  `{empresa_id}/{anuncio_id}/{timestamp}-{i}.webp`.
- `uploadAvatar` NÃO muda (bucket `avatares` é pessoal).
- `removerFotosDoStorage` não muda (deriva o path da URL — funciona para
  paths antigos e novos; a ponte de DELETE na policy cobre os antigos).

### 2.6 `app/(app)/meus-anuncios/index.tsx`

- Filtro troca `.eq('user_id', user.id)` por `.eq('empresa_id',
  empresa.id)`. Com todo mundo dono da própria empresa, o resultado é
  idêntico ao de hoje.

### 2.7 `app/(app)/marketplace/[id].tsx` (detalhe)

- Card do vendedor: visual idêntico (nome/foto do criador via join de
  `profiles`, cidade de retirada agora da `empresa`).
- Botão "Falar no WhatsApp": em vez de ler `vendedor.whatsapp` do join,
  chama `getWhatsAppDaEmpresa(anuncio.empresa_id)` **no momento do
  clique** e então monta o `linkWhatsApp`. Fallback de UI existente
  ("Este vendedor ainda não cadastrou WhatsApp") permanece — 5 dos 12
  perfis não têm WhatsApp, então nascerão empresas com WhatsApp nulo.
  - Detalhe de UX a preservar: hoje o botão nem aparece quando não há
    número. Como o número deixará de vir no payload, a checagem
    "tem WhatsApp?" passa a ser feita junto do carregamento do anúncio
    (um `select whatsapp is not null` barato via a mesma função, ou
    aceitar o clique-e-avisa). Proposta: buscar no carregamento, pela
    própria `getWhatsAppDaEmpresa` — comportamento visual idêntico.

### 2.8 O que NÃO muda

`cadastro.tsx`, `completar-perfil.tsx`, `ProfileForm`, `perfil/index.tsx`
(a sincronia banco cuida da empresa), CitySelector, filtros do feed,
unidade cm/mm, telas de auth, `MeuAnuncioCard`, marcar
vendido/excluir (operam por `id`; a autorização real é a RLS nova).

---

## 3. Plano de teste (executar após aplicar SQL + Passo 1.2)

### 3.1 Vazamento — via API, com token real, NUNCA pela UI

Setup: duas contas novas (A e B) criadas pelo app → o trigger gera
empresa_A e empresa_B. Um anúncio em cada. Token = access_token da sessão
(pegável no storage do app web/Expo ou via `signInWithPassword` num
script). Todas as chamadas com `apikey` + `Authorization: Bearer <token_A>`:

| # | chamada (com token de A) | esperado |
|---|---|---|
| 1 | `GET /rest/v1/empresa_membros?empresa_id=eq.<empresa_B>` | `[]` (vazio, sem erro) |
| 2 | `PATCH /rest/v1/anuncios?id=eq.<anuncio_B>` body `{"status":"vendido"}` | 0 linhas afetadas |
| 3 | `DELETE /rest/v1/anuncios?id=eq.<anuncio_B>` | 0 linhas afetadas |
| 4 | `POST /rest/v1/anuncios` com `empresa_id = empresa_B` (e `user_id = A`) | **erro 403/RLS** |
| 5 | `POST /rest/v1/anuncios` com `empresa_id = empresa_A` e `user_id = B` | **erro** (autoria falsa) |
| 6 | `PATCH /rest/v1/empresas?id=eq.<empresa_B>` | 0 linhas afetadas |
| 7 | Storage: upload em `anuncios-imagens/<empresa_B>/x/y.webp` | **erro** |
| 8 | Storage: DELETE de objeto em `<empresa_B>/...` | 0 objetos removidos |
| 9 | `GET /rest/v1/anuncios?status=eq.disponivel` | feed inclui anúncio de B ✅ (é o marketplace) |
| 10 | A marca o próprio anúncio como vendido e refaz o GET de Meus Anúncios (`empresa_id=eq.<empresa_A>`) | o vendido **aparece** (regressão do "Dono lê próprios anúncios") |
| 11 | `PATCH /rest/v1/anuncios?id=eq.<anuncio_A>` body `{"user_id":"<uuid arbitrário>"}` — no anúncio da **própria** empresa | **erro** `user_id do anúncio não pode ser alterado por UPDATE` (trigger `anuncios_protege_autoria`; não é vazamento entre empresas — é integridade de proveniência, por isso testa na própria) |

Atenção ao formato dos "bloqueios": PostgREST devolve **0 linhas** para
UPDATE/DELETE barrados por USING (não é erro!) — o teste verifica o count,
não o status HTTP.

### 3.2 Recursão

`GET /rest/v1/empresa_membros` (sem filtro, token A) → responde normal
com só os membros de A. Se as policies tivessem subquery direta, aqui
estouraria `infinite recursion detected in policy`.

### 3.3 Proteção do dono

Com token de A (dono da empresa_A):
- `DELETE /rest/v1/empresa_membros?user_id=eq.<A>` → erro "dono não pode
  ser removido" (o trigger, não a policy).
- `PATCH ... {"papel":"funcionario"}` no próprio vínculo → erro.

### 3.4 Fluxos de regressão pela UI (depois do 3.1 passar)

- Signup novo → completar perfil → a empresa nasce e herda
  nome/WhatsApp/cidade (conferir via SQL Editor).
- Criar anúncio com 2 fotos → aparecem; path no Storage começa com o
  `empresa_id`.
- Editar um anúncio trocando uma foto → a antiga some do bucket e a nova
  entra; excluir o anúncio → as fotos somem (confere que o DELETE por
  `eh_membro_pasta` funciona de ponta a ponta).
- Detalhe de anúncio de outra conta → botão WhatsApp abre com o número
  certo; anúncio de empresa sem WhatsApp mostra o fallback.
- Meus Anúncios lista disponíveis + vendidos, como hoje.

---

## 4. Imagens antigas — DECIDIDO (opção zero, até o fim)

Registro da decisão: antes de aplicar a migração, Matheus apaga os 9
anúncios de teste pela UI **e** os 9 arquivos do bucket
`anuncios-imagens` pelo Dashboard (o Storage browser roda com service
role — ignora RLS, não precisa de script nem de policy). Bucket vazio ⇒
**a ponte `OR pasta = auth.uid()` foi REMOVIDA do SQL** — zero
superfície legada, e o backfill de `anuncios` vira no-op seguro (a
guarda continua no arquivo, inofensiva). O bucket `avatares` (1 arquivo)
não é tocado. Isso agora é o pré-requisito nº 2 no cabeçalho do
`006_empresas.sql`.
