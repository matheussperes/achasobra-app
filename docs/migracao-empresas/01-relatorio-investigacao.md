# Migração de Empresas — Etapa 1: Relatório de Investigação

> Fase 1, Passo 1.1 · branch `feat/empresas-schema` · 11/07/2026
> **Nada foi aplicado no banco.** Nenhum SQL de migração foi escrito ainda
> (Etapa 2 aguarda aprovação deste relatório).

---

## ⚠️ 0. Limitação de acesso — leia primeiro

O ambiente desta sessão **não alcança o Supabase**: a política de rede
bloqueia qualquer conexão a `*.supabase.co` (REST e Postgres). Portanto,
"usar o banco como fonte da verdade" não foi possível daqui.

O que este relatório contém, separado por grau de confiança:

- ✅ **Confirmado no código** — verificável nos dois repositórios.
- 📄 **Inferido dos SQLs versionados** (`achasobra/supabase/sql/01..05`) e
  da doc `AchaSobra_Base.md` — é o que foi *mandado rodar* no Dashboard,
  não prova do que está *de fato aplicado* hoje.
- ❓ **Desconhecido** — só o banco responde.

Para fechar os ❓ existe o script **`supabase/sql/diagnostico_empresas.sql`**
(nesta branch): 100% somente leitura, para colar no SQL Editor do Dashboard
e devolver a saída. A Etapa 2 não deve ser escrita sem essa saída — em
especial porque a reescrita das policies de `anuncios` exige os **nomes
exatos** das policies atuais (`DROP POLICY` é por nome) e porque o prompt
exige ler o corpo real do trigger `on_auth_user_created` antes de estendê-lo.

---

## 1. Schema atual de `profiles` e `anuncios` 📄

Reconstruído de `AchaSobra_Base.md` + SQLs 03/05 + tipos TS dos dois apps.
Nullability e defaults exatos: ❓ (diagnóstico, seção A).

### `profiles`
| coluna | tipo | obs |
|---|---|---|
| id | uuid PK | FK → auth.users |
| nome | text null | |
| empresa | text null | **texto livre** com nome da marcenaria — existe ✅ (gravada pelo ProfileForm dos dois apps) |
| telefone | text null | string mascarada "(12) 3622-0000" |
| whatsapp | text null | string mascarada |
| cidade | text null | |
| estado | text null | |
| foto_url | text null | |
| created_at | timestamptz | |

### `anuncios`
| coluna | tipo | obs |
|---|---|---|
| id | uuid PK | |
| user_id | uuid NOT NULL | **FK → profiles(id)** (segundo a doc; não auth.users direto) |
| nome_cor | text NOT NULL | |
| categoria | text NOT NULL | |
| marca | text null | SQL 05 |
| padrao_id | uuid null | FK → padroes_mdf, ON DELETE SET NULL (SQL 05) |
| altura, largura | numeric NOT NULL | sempre cm |
| espessura | numeric NOT NULL | sempre mm |
| preco | numeric NOT NULL | |
| imagens | text[] default '{}' | |
| status | text NOT NULL default 'disponivel' | CHECK IN ('disponivel','vendido') |
| cidade, estado | text null | |
| descricao | text null | CHECK ≤500 chars (SQL 05) |
| created_at | timestamptz | |
| expira_em | timestamptz default now()+30d | |
| compra_reportada | boolean NOT NULL default false | SQL 03 |

Outras tabelas no banco: `padroes_mdf`, `push_subscriptions`,
`notificacoes_enviadas`, `contatos_whatsapp` (nenhuma é tocada pela
migração, mas `contatos_whatsapp` e o cron do legado dependem de
`anuncios.user_id` — ver §5).

---

## 2. Policies RLS existentes 📄 (nomes pré-Sprint-2: ❓)

### `profiles`
| nome | cmd | role | expressão | origem |
|---|---|---|---|---|
| "Usuário lê próprio perfil" | SELECT | ? | `auth.uid() = id` | pré-repo (doc) — **nome/role exatos ❓** |
| (atualiza) | UPDATE | ? | `auth.uid() = id` | pré-repo (doc) — **nome exato ❓** |
| (insere) | INSERT | ? | `auth.uid() = id` | pré-repo (doc) — **nome exato ❓** |
| "Perfis visíveis para autenticados" | SELECT | authenticated | `true` | SQL 01 ✅ |

### `anuncios`
| nome | cmd | role | expressão | origem |
|---|---|---|---|---|
| "Marketplace público" (nome ❓) | SELECT | ? | `status <> 'vendido'` | pré-repo (doc) |
| "Dono lê próprios anúncios" | SELECT | authenticated | `auth.uid() = user_id` | SQL 01 ✅ |
| (cria próprio) | INSERT | ? | `auth.uid() = user_id` | pré-repo (doc) — **nome ❓** |
| (edita próprio) | UPDATE | ? | `auth.uid() = user_id` | pré-repo (doc) — **nome ❓** |
| (exclui próprio) | DELETE | ? | `auth.uid() = user_id` | pré-repo (doc) — **nome ❓** |

**Ponto crítico para a Etapa 3 do prompt:** o SELECT de `anuncios` hoje são
**duas** policies somadas. O prompt manda "manter o comportamento atual
(todos os autenticados veem o feed)", mas não menciona a segunda ("Dono lê
próprios") — sem um equivalente dela, a tela Meus Anúncios **para de listar
vendidos/expirados**. Proposta registrada em §7-P1.

---

## 3. Triggers e functions existentes

| objeto | onde | o que faz | fonte |
|---|---|---|---|
| trigger `on_auth_user_created` em `auth.users` | function ❓ (nome/corpo desconhecidos) | insere linha em `profiles` com `id = new.id` e demais campos NULL | 📄 doc apenas — **o SQL não está em nenhum repositório** (criado direto no Dashboard, pré-Sprint-2) |
| function `public.marcar_compra_reportada()` (SECURITY DEFINER) + trigger `contatos_whatsapp_compra_reportada` (AFTER INSERT/UPDATE OF comprou) | `contatos_whatsapp` | seta `anuncios.compra_reportada = true` quando comprador responde "Comprei" | SQL 03 ✅ |

O prompt exige "estender o `on_auth_user_created` existente — NÃO
substituir cegamente — leia o que ele faz hoje". **Sem o dump do
diagnóstico, é impossível cumprir isso.** É bloqueador da Etapa 2.

---

## 4. Contagem de linhas ❓

Não obtível desta sessão. Diagnóstico, seção D — retorna contagem de
`profiles`, `anuncios`, e `profiles` com `empresa` preenchida (item 6).

---

## 5. Onde o código lê/escreve `anuncios.user_id` ✅

### App Expo (`achasobra-app`)
| arquivo:linha | operação |
|---|---|
| `components/AnuncioForm.tsx:146` | **INSERT** — `user_id: user!.id` (sem `empresa_id` hoje → a ponte BEFORE INSERT cobre este app também, até o Passo 1.2) |
| `app/(app)/meus-anuncios/index.tsx:30` | **SELECT** — `.eq('user_id', user.id)` (a tela "Meus Anúncios") |
| `lib/anuncios.ts:19` | tipo `Anuncio.user_id` |
| `lib/imagens.ts:68,91` | path do Storage usa `{user_id}/…` (não muda — as policies do bucket são por pasta do uploader) |

### App Next.js legado (`achasobra`) — **precisa continuar funcionando**
| arquivo:linha | operação |
|---|---|
| `components/anuncios/anuncio-form.tsx:158` | **INSERT** — `user_id: user.id`, sem `empresa_id` → **é para este caminho que a ponte BEFORE INSERT existe** |
| `app/(app)/meus-anuncios/page.tsx:43` | SELECT `.eq('user_id', …)` |
| `components/anuncios/expiracao-alerta.tsx:58` | SELECT `.eq('user_id', …)` |
| `app/(app)/anuncios/[id]/editar/page.tsx:53` | checagem de posse `encontrado.user_id !== user.id` (client-side; a garantia real é RLS) |
| `components/anuncios/anuncio-detalhe.tsx:35` | `ehMeuAnuncio = user?.id === anuncio.user_id` |
| `app/api/cron/notificar-expirando/route.ts:64,100-115` | cron (service role) agrupa anúncios expirando por `user_id` p/ push |

Conclusão ✅ compatível com o plano: `user_id` preservada e preenchida →
nada disso quebra. UPDATE/DELETE do legado passam a depender das novas
policies `eh_membro(empresa_id)` — funciona porque, após o backfill, todo
criador é dono da própria empresa.

## 6. `profiles.empresa` ✅ existe / contagem ❓

Coluna confirmada no código (ProfileForm de ambos os apps grava; AuthContext
seleciona). Quantos perfis a têm preenchida: diagnóstico, seção D.

---

## 7. Divergências e pontos que exigem sua decisão (antes da Etapa 2)

**P1 — SELECT de `anuncios` na reescrita.** Proposta: substituir "Dono lê
próprios anúncios" por "Membro lê anúncios da empresa"
(`eh_membro(empresa_id)`), mantendo a policy do feed. Sem isso, Meus
Anúncios perde vendidos/expirados. *Aprovar?*

**P2 — Sincronia profile→empresa e o campo `nome`.** O trigger de ponte
atualizará `empresas.nome` com a mesma regra do backfill —
`COALESCE(NULLIF(profile.empresa,''), profile.nome)` — só quando o autor do
UPDATE for **dono**. Efeito colateral aceito: editar "Empresa/marcenaria" no
perfil renomeia a empresa (razoável na ponte; a tela própria vem na Fase 4).
*Aprovar essa regra de nome?*

**P3 — "Dono não pode ser removido nem rebaixado".** Proposta: **trigger**
`BEFORE UPDATE OR DELETE ON empresa_membros` que aborta se `OLD.papel =
'dono'` (exceto quando executado por service role). Por quê trigger e não
policy: policy de DELETE/UPDATE permitiria ao próprio dono se remover (ele
passa no `eh_dono`); CHECK não vê DELETE. O trigger fecha os dois casos, é
imune a policies futuras, e não recursa.

**P4 — FKs das tabelas novas.** O prompt manda referenciar `auth.users(id)`;
`anuncios.user_id` hoje referencia `profiles(id)`. Como `profiles.id` é FK
1:1 de `auth.users(id)`, os valores são idênticos — seguirei o prompt
(`auth.users`), registrando a mistura de alvos. *Ok?*

**P5 — INSERT em `empresas` sem policy exige SECURITY DEFINER.** O trigger
de signup estendido precisa ser (ou continuar sendo) `SECURITY DEFINER` para
inserir em `empresas`/`empresa_membros` sem policy de INSERT. O corpo atual
do trigger (❓) define se isso já é verdade.

**Notas de compatibilidade já verificadas (sem decisão necessária):**
- Ordem BEFORE INSERT trigger → depois RLS `WITH CHECK`: a ponte preenche
  `empresa_id` **antes** da avaliação da policy de INSERT — compatível.
- `cadastro.tsx` (Expo) faz `UPDATE profiles.whatsapp` logo após o signup →
  com a sincronia AFTER UPDATE, a empresa recém-criada herda o WhatsApp
  automaticamente. Compatível.
- Cron de push do legado usa service role (bypassa RLS) e `user_id` — intocado.

---

## 8. Próximo passo

1. Você roda `supabase/sql/diagnostico_empresas.sql` no SQL Editor e cola a
   saída (são só SELECTs).
2. Você bate o martelo em P1–P5.
3. Só então escrevo `supabase/sql/006_empresas.sql` (numeração continua a do
   repo web, que parou no 05) + plano do Passo 1.2 + plano de teste.
