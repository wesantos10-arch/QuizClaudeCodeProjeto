# PRD — Quiz Verdadeiro ou Falso sobre Claude Code

> Documento de requisitos de produto destinado a ser consumido pelo Claude Code para construir o projeto.
> Versão: 1.0 · Data: 2026-11-26 · Status: Aprovado para MVP

---

## 1. Visão geral

### 1.1 Resumo
Aplicação web de quiz **Verdadeiro ou Falso** sobre o **Claude Code**, com foco em **aprendizado**. Cada partida tem **15 perguntas** em **progressão contínua de dificuldade** (iniciante/negócio → intermediário → avançado). Após cada resposta o usuário vê se acertou, uma **explicação curta** e um **link para a documentação oficial**. A partida é gamificada com **timer**, **pontuação**, **selo final**, **ranking** e **compartilhamento** do resultado. Disponível em **português (PT-BR) e inglês**.

### 1.2 Problema
- Pessoas e times que estão adotando o Claude Code não têm uma forma rápida e leve de testar e consolidar o que sabem.
- A documentação é extensa; falta um ponto de entrada lúdico que aponte "o que você ainda não sabe" e leve para a doc certa.
- Gestores de times internos não têm um termômetro simples de familiaridade com a ferramenta.

### 1.3 Proposta de valor
- **Para quem aprende:** em ~5 minutos descobre lacunas de conhecimento e recebe links diretos para estudar.
- **Para times internos:** ranking filtrável por equipe estimula engajamento em treinamentos/onboarding.
- **Para o público geral:** conteúdo compartilhável que divulga boas práticas de Claude Code.

---

## 2. Público-alvo e personas

| Persona | Descrição | Necessidade principal |
|---|---|---|
| **Gestor/negócio (iniciante)** | PM, líder, analista de negócio; não programa no dia a dia | Entender o que é o Claude Code, para que serve, riscos e benefícios |
| **Dev iniciando** | Desenvolvedor que instalou o Claude Code recentemente | Aprender comandos, CLAUDE.md, permissões, fluxo básico |
| **Dev praticante** | Usa o Claude Code no dia a dia | Aprofundar em MCP, skills, subagents, plan mode, hooks |
| **Power user / plataforma** | Automatiza, integra em CI, cria plugins | Validar conhecimento avançado: SDK, headless, settings, GitHub Actions |
| **Facilitador de treinamento** | Conduz onboarding/workshop de um time | Ranking por equipe para medir e engajar |

**Canais de uso:** times internos (treinamento/onboarding) e público geral (internet). Ambos usam o **mesmo site**; a diferenciação é o campo opcional **equipe**.

---

## 3. Objetivos e métricas de sucesso

### 3.1 Objetivos
1. **Ensinar**: cada pergunta deve deixar um aprendizado (explicação + fonte).
2. **Engajar**: partidas curtas, com timer e ranking, que incentivem rejogar.
3. **Medir**: dar ao usuário (e às equipes) uma noção clara do nível atual.

### 3.2 KPIs (pós-lançamento)
| Métrica | Meta inicial |
|---|---|
| Taxa de conclusão de partida (iniciou → terminou) | ≥ 70% |
| Cliques em "Saiba mais" (link da doc) por partida | ≥ 1,5 |
| Partidas por usuário (rejogar) | ≥ 1,8 |
| Compartilhamentos / partidas concluídas | ≥ 10% |
| Tempo médio de partida | 4–7 min |

Instrumentação: eventos anônimos (ver §9.6). Sem coleta de dados pessoais além do apelido/equipe.

---

## 4. Escopo

### 4.1 Dentro do escopo (MVP)
- Tela inicial com seleção de idioma, apelido (obrigatório) e equipe (opcional).
- Partida de 15 perguntas V/F com progressão de dificuldade (5 + 5 + 5).
- Timer de 30 s por pergunta, com bônus por velocidade.
- Feedback imediato: certo/errado, explicação, link "Saiba mais".
- Tela de resultado: pontuação, acertos, selo, resumo por nível, botão de compartilhar, botão de jogar novamente.
- Ranking (leaderboard) global e filtrável por equipe e por período.
- Banco inicial de **60 perguntas** (20 por nível) em PT-BR e EN, mantido em JSON no repositório.
- Pontuação validada no servidor (anti-trapaça básica).
- Internacionalização PT-BR / EN.
- Responsivo (mobile first) e acessível (WCAG 2.1 AA).

### 4.2 Fora do escopo (MVP)
- Login com e-mail/senha/OAuth.
- Painel administrativo para editar perguntas (edição é via PR no JSON).
- Salas privadas com código.
- Outros formatos de pergunta (múltipla escolha, etc.).
- Modo ao vivo/multiplayer síncrono.
- Certificados em PDF.

---

## 5. Experiência do usuário

### 5.1 Fluxo principal
```
[Home] → informa apelido (+ equipe opcional) → [Iniciar]
   → [Pergunta 1..15]
        ├─ responde V ou F (ou tempo esgota)
        └─ [Feedback] certo/errado + explicação + "Saiba mais" → [Próxima]
   → [Resultado] pontos, acertos, selo, resumo por nível
        ├─ [Compartilhar]
        ├─ [Ver ranking]
        └─ [Jogar novamente]
```

### 5.2 Telas

**Home (`/[locale]`)**
- Título, subtítulo explicando o quiz ("15 perguntas, do básico ao avançado, ~5 min").
- Campo **Apelido** (obrigatório, 2–20 caracteres, filtro de palavrões).
- Campo **Equipe** (opcional, 2–30 caracteres; autocomplete com equipes já existentes).
- Botão **Começar**. Link para **Ranking**. Seletor de idioma PT | EN.
- Apelido e equipe ficam salvos em `localStorage` para a próxima partida.

**Pergunta (`/[locale]/play`)**
- Barra de progresso (ex.: 6/15) e indicador do nível atual (Iniciante / Intermediário / Avançado) com cor distinta.
- Timer visual circular/barra de 30 s; muda de cor nos últimos 10 s.
- Enunciado da afirmação (máx. ~200 caracteres).
- Dois botões grandes: **Verdadeiro** e **Falso**. Atalhos de teclado: `V`/`T` e `F`, ou `←`/`→`.
- Pontuação acumulada visível.

**Feedback (mesmo route, estado após resposta)**
- Banner ✅ "Correto!" ou ❌ "Incorreto" (ou ⏱ "Tempo esgotado").
- Resposta correta, explicação (1–3 frases) e link **Saiba mais** (abre em nova aba).
- Pontos ganhos nesta pergunta (base + bônus).
- Botão **Próxima** (atalho `Enter`). O timer não corre nesta tela.

**Resultado (`/[locale]/result/[sessionId]`)**
- Pontuação total, acertos (x/15), tempo total.
- **Selo** conquistado (ver §6.4) com ilustração/ícone.
- Desempenho por nível (ex.: Iniciante 5/5, Intermediário 3/5, Avançado 2/5).
- Lista de perguntas erradas com explicação e link (revisão de estudo).
- Posição no ranking (global e da equipe, se houver).
- Botões: **Compartilhar**, **Ver ranking**, **Jogar novamente**.
- Página pública com Open Graph image dinâmica (para preview ao compartilhar).

**Ranking (`/[locale]/leaderboard`)**
- Abas/filtros: **Período** (Hoje · Semana · Mês · Sempre) e **Equipe** (Todas · equipe específica).
- Tabela: posição, apelido, equipe, pontuação, acertos, data.
- Top 50; destaque da linha do usuário atual, se presente.
- Ranking conta a **melhor pontuação por apelido+equipe** no período.

### 5.3 Compartilhamento
- Web Share API no mobile; fallback para botões **LinkedIn**, **X/Twitter**, **WhatsApp** e **Copiar link**.
- Texto padrão (i18n): "Fiz {score} pontos no Quiz de Claude Code e conquistei o selo {badge}! Consegue me superar? {url}".
- URL aponta para `/[locale]/result/[sessionId]` com OG image gerada (`next/og`).

---

## 6. Regras do jogo

### 6.1 Composição da partida
- 15 perguntas: **5 iniciante → 5 intermediário → 5 avançado**, nesta ordem.
- Sorteio aleatório dentro de cada nível, a partir do banco.
- Balanceamento: em cada partida, entre **6 e 9** respostas corretas devem ser "Verdadeiro" (evitar padrão previsível).
- Evitar repetição: o cliente envia ao servidor os IDs das últimas 2 partidas (de `localStorage`); o sorteio prioriza perguntas não vistas.
- Diversidade de temas: no máximo 2 perguntas da mesma categoria por nível.

### 6.2 Timer
- 30 segundos por pergunta.
- Tempo esgotado = resposta errada (0 pontos), mostra feedback normalmente.
- Tempo medido pelo **servidor** (timestamp de entrega da pergunta vs. recebimento da resposta), com tolerância de +2 s para latência.

### 6.3 Pontuação
| Nível | Pontos base por acerto |
|---|---|
| Iniciante | 100 |
| Intermediário | 150 |
| Avançado | 200 |

- **Bônus de velocidade** (somente em acertos): `floor(50 × tempoRestante / 30)` → 0 a 50 pontos.
- Erro ou tempo esgotado: 0 pontos (sem pontuação negativa).
- **Pontuação máxima**: 5×100 + 5×150 + 5×200 + 15×50 = **3.000**.
- Desempate no ranking: maior pontuação → mais acertos → menor tempo total → mais antiga.

### 6.4 Selos (baseados em acertos)
| Acertos | Selo PT | Selo EN |
|---|---|---|
| 0–5 | Explorador | Explorer |
| 6–9 | Praticante | Practitioner |
| 10–12 | Especialista | Specialist |
| 13–14 | Expert em Claude Code | Claude Code Expert |
| 15 | Mestre do Claude Code | Claude Code Master |

---

## 7. Conteúdo — banco de perguntas

### 7.1 Níveis e temas
| Nível | Categorias (`category`) | Exemplos de assunto |
|---|---|---|
| **Iniciante (negócio/conceitos)** | `concepts`, `business`, `security-privacy`, `surfaces` | O que é o Claude Code; agente de código vs. chat; onde roda (terminal, desktop, web, IDE); planos/acesso; casos de uso; o humano revisa/aprova; privacidade e permissões em alto nível |
| **Intermediário (uso básico + recursos)** | `getting-started`, `claude-md`, `slash-commands`, `permissions`, `mcp`, `skills`, `subagents`, `plan-mode`, `memory`, `worktrees` | Instalação; `CLAUDE.md`; `/init`, `/clear`, `/compact`; modos de permissão; plan mode; o que é MCP; skills; subagents; git worktrees |
| **Avançado** | `hooks`, `settings`, `headless-ci`, `agent-sdk`, `plugins`, `github-actions`, `context-management` | Eventos de hooks e onde se configuram; hierarquia de `settings.json`; modo headless (`-p`); Agent SDK; plugins e marketplaces; GitHub Actions; gestão de contexto/compactação |

Distribuição do banco inicial: **20 perguntas por nível = 60 no total**, todas com tradução PT-BR e EN.

### 7.2 Diretrizes de redação (obrigatórias)
1. **Uma única afirmação por pergunta**, sem ambiguidade; deve ser inequivocamente V ou F segundo a documentação oficial.
2. Evitar absolutos enganosos ("sempre", "nunca") a menos que sejam o próprio ponto da pergunta.
3. Evitar dupla negação.
4. Afirmações falsas devem ser **plausíveis** (erros comuns de entendimento), não absurdas.
5. Explicação de 1–3 frases que **corrija ou reforce** o conceito, não só repita "é verdadeiro".
6. Toda pergunta tem **`sourceUrl`** apontando para a página da documentação oficial do Claude Code que comprova a resposta.
7. Evitar perguntas que dependem de detalhes voláteis (preços exatos, números de versão, nomes de modelos específicos). Se inevitável, marcar `volatile: true`.
8. Iniciante: linguagem de negócio, sem jargão de código.
9. Proporção aproximada de 50% verdadeiras / 50% falsas em cada nível do banco.

### 7.3 Processo de autoria
- O Claude Code **gera as 60 perguntas** a partir da documentação oficial atual (consultar a doc no momento da geração, não apenas memória).
- Cada pergunta entra com `reviewed: false`. Um humano revisa e altera para `true` via PR.
- Em produção, somente perguntas com `reviewed: true` são sorteadas (flag de ambiente `ALLOW_UNREVIEWED=true` permite todas em desenvolvimento).
- Script `npm run validate:questions` valida schema, distribuição por nível, balanceamento V/F, IDs únicos, presença de ambos os idiomas e URL válida.

### 7.4 Schema do JSON (`content/questions.json`)
```json
{
  "version": 1,
  "updatedAt": "2026-11-26",
  "questions": [
    {
      "id": "beg-001",
      "level": "beginner",
      "category": "surfaces",
      "answer": false,
      "statement": {
        "pt": "O Claude Code só pode ser usado pelo navegador.",
        "en": "Claude Code can only be used through a web browser."
      },
      "explanation": {
        "pt": "Falso. O Claude Code roda no terminal (CLI), no app desktop, na web e em integrações com IDEs como VS Code e JetBrains.",
        "en": "False. Claude Code runs in the terminal (CLI), the desktop app, the web, and IDE integrations such as VS Code and JetBrains."
      },
      "sourceUrl": "https://code.claude.com/docs/en/overview",
      "volatile": false,
      "reviewed": false
    }
  ]
}
```
- `id`: prefixo `beg-` | `int-` | `adv-` + número de 3 dígitos.
- `level`: `"beginner" | "intermediate" | "advanced"`.
- `answer`: `true` = Verdadeiro.

### 7.5 Exemplos adicionais (referência de tom e dificuldade)
| Nível | Afirmação (PT) | Resposta |
|---|---|---|
| Iniciante | O Claude Code pode ler arquivos, editar código e executar comandos no projeto, pedindo permissão conforme as configurações. | V |
| Iniciante | Usar o Claude Code dispensa qualquer revisão humana do código gerado. | F |
| Intermediário | O arquivo `CLAUDE.md` é lido automaticamente pelo Claude Code para obter instruções e contexto do projeto. | V |
| Intermediário | O MCP (Model Context Protocol) permite conectar o Claude Code a ferramentas e fontes de dados externas. | V |
| Intermediário | No plan mode, o Claude Code edita arquivos livremente enquanto planeja. | F |
| Avançado | Hooks são executados pelo próprio harness do Claude Code a partir da configuração em `settings.json`, e não decididos pelo modelo. | V |
| Avançado | A flag `-p` executa o Claude Code em modo não interativo (headless), útil para scripts e CI. | V |

> Os URLs de documentação devem ser verificados durante a geração; a estrutura da doc oficial pode mudar.

---

## 8. Requisitos funcionais

| ID | Requisito | Prioridade |
|---|---|---|
| RF-01 | Usuário informa apelido (obrigatório) e equipe (opcional) antes de jogar | Must |
| RF-02 | Apelido/equipe persistidos em `localStorage` | Should |
| RF-03 | Partida com 15 perguntas, 5 por nível, em ordem crescente de dificuldade | Must |
| RF-04 | Sorteio aleatório com balanceamento V/F e diversidade de categorias | Must |
| RF-05 | Timer de 30 s por pergunta; tempo esgotado conta como erro | Must |
| RF-06 | Feedback imediato com explicação e link da documentação | Must |
| RF-07 | Pontuação com base por nível + bônus de velocidade, calculada no servidor | Must |
| RF-08 | Tela de resultado com selo, resumo por nível e revisão das erradas | Must |
| RF-09 | Ranking com filtros por período e equipe | Must |
| RF-10 | Compartilhamento com Web Share API + fallbacks e OG image dinâmica | Should |
| RF-11 | Interface e perguntas em PT-BR e EN, com seletor de idioma | Must |
| RF-12 | Atalhos de teclado para responder e avançar | Should |
| RF-13 | Evitar repetir perguntas das 2 últimas partidas do mesmo navegador | Could |
| RF-14 | Filtro de palavrões/termos ofensivos em apelido e equipe | Must |
| RF-15 | Abandono: partida não concluída em 30 min expira e não entra no ranking | Must |

---

## 9. Requisitos técnicos

### 9.1 Stack
| Camada | Tecnologia |
|---|---|
| Framework | **Next.js 15+ (App Router)** com **TypeScript** (strict) |
| Estilo | **Tailwind CSS** + componentes próprios (opcional: shadcn/ui) |
| i18n | **next-intl** com rotas `/pt` e `/en` (default `pt`, detecção por `Accept-Language`) |
| Banco | **Supabase (Postgres)** — acesso somente pelo servidor via `service_role` |
| Validação | **Zod** (payloads de API e schema das perguntas) |
| OG images | `next/og` (`ImageResponse`) |
| Testes | **Vitest** (unidade), **Playwright** (E2E) |
| Lint/format | ESLint + Prettier |
| Hospedagem | **Vercel** (deploy contínuo via GitHub) |
| Gerenciador | npm |

### 9.2 Arquitetura
- Perguntas ficam em `content/questions.json`, empacotado **somente no servidor** (nunca importado em Client Components) para que as respostas não vão para o bundle do cliente.
- O cliente nunca recebe `answer` nem `explanation` antes de responder.
- A partida é uma **sessão no servidor** (tabela `quiz_sessions`), que registra perguntas sorteadas, timestamps e respostas. A pontuação final é sempre calculada no servidor.
- Rate limiting simples por IP nos endpoints de início de partida (ex.: 20 partidas/hora/IP) usando tabela no Supabase ou `@upstash/ratelimit` (opcional).

```
Browser (Next.js client)
   │  POST /api/quiz/start            → { sessionId, question #1 (sem resposta) }
   │  POST /api/quiz/answer           → { correct, answer, explanation, sourceUrl, points, next question | done }
   │  GET  /api/leaderboard?period&team
   ▼
Next.js Route Handlers (server) ── lê content/questions.json
   ▼
Supabase Postgres (quiz_sessions, session_answers, scores)
```

### 9.3 Estrutura de pastas sugerida
```
/
├─ content/
│  └─ questions.json
├─ messages/
│  ├─ pt.json
│  └─ en.json
├─ src/
│  ├─ app/
│  │  ├─ [locale]/
│  │  │  ├─ page.tsx                 # Home
│  │  │  ├─ play/page.tsx            # Partida
│  │  │  ├─ result/[sessionId]/page.tsx
│  │  │  ├─ result/[sessionId]/opengraph-image.tsx
│  │  │  └─ leaderboard/page.tsx
│  │  └─ api/
│  │     ├─ quiz/start/route.ts
│  │     ├─ quiz/answer/route.ts
│  │     ├─ leaderboard/route.ts
│  │     └─ teams/route.ts           # autocomplete de equipes
│  ├─ components/                    # QuestionCard, Timer, FeedbackPanel, Badge, LeaderboardTable, ShareButtons...
│  ├─ lib/
│  │  ├─ questions.ts                # carga + sorteio (server-only)
│  │  ├─ scoring.ts                  # cálculo de pontos e selos (puro, testável)
│  │  ├─ profanity.ts
│  │  ├─ supabase.ts                 # client server-only
│  │  └─ schemas.ts                  # Zod
│  └─ i18n/
├─ scripts/
│  └─ validate-questions.ts
├─ supabase/
│  └─ migrations/0001_init.sql
├─ tests/
│  ├─ unit/
│  └─ e2e/
├─ CLAUDE.md
└─ README.md
```

### 9.4 Modelo de dados (Supabase / Postgres)
```sql
create table quiz_sessions (
  id            uuid primary key default gen_random_uuid(),
  nickname      text not null check (char_length(nickname) between 2 and 20),
  team          text check (team is null or char_length(team) between 2 and 30),
  team_slug     text,                       -- normalizado (lowercase, sem acento) para filtro
  locale        text not null check (locale in ('pt','en')),
  question_ids  text[] not null,            -- 15 IDs na ordem da partida
  current_index int  not null default 0,
  current_served_at timestamptz,            -- quando a pergunta atual foi entregue
  status        text not null default 'in_progress' check (status in ('in_progress','completed','expired')),
  score         int  not null default 0,
  correct_count int  not null default 0,
  total_time_ms int  not null default 0,
  ip_hash       text,                       -- hash do IP para rate limit (sem IP em claro)
  created_at    timestamptz not null default now(),
  completed_at  timestamptz
);

create table session_answers (
  session_id    uuid references quiz_sessions(id) on delete cascade,
  question_index int not null,
  question_id   text not null,
  user_answer   boolean,                    -- null = tempo esgotado
  correct       boolean not null,
  time_ms       int not null,
  points        int not null,
  primary key (session_id, question_index)
);

create index on quiz_sessions (status, completed_at desc);
create index on quiz_sessions (team_slug, status, score desc);
```
- RLS habilitado em todas as tabelas, **sem policies públicas**: todo acesso passa pelas Route Handlers com `SUPABASE_SERVICE_ROLE_KEY`.
- Ranking: consulta sobre `quiz_sessions` com `status = 'completed'`, `distinct on (nickname, team_slug)` pegando a melhor pontuação no período (ou view materializada se necessário).
- Job de limpeza (cron Vercel ou `pg_cron`): marcar como `expired` sessões `in_progress` com mais de 30 min.

### 9.5 API

**`POST /api/quiz/start`**
```json
// request
{ "nickname": "wes", "team": "Plataforma", "locale": "pt", "recentQuestionIds": ["beg-003", "..."] }
// response 200
{
  "sessionId": "uuid",
  "total": 15,
  "index": 0,
  "question": { "id": "beg-012", "level": "beginner", "statement": "..." },
  "timeLimitSec": 30
}
```
Erros: `400` (validação/palavrão), `429` (rate limit).

**`POST /api/quiz/answer`**
```json
// request
{ "sessionId": "uuid", "index": 0, "answer": true }      // answer: null = tempo esgotado
// response 200
{
  "correct": true,
  "correctAnswer": true,
  "explanation": "...",
  "sourceUrl": "https://...",
  "points": 142,
  "score": 142,
  "next": { "index": 1, "question": { "id": "...", "level": "beginner", "statement": "..." } }
  // ou, na última pergunta:
  // "done": true, "result": { "score": 2310, "correctCount": 12, "badge": "specialist", "byLevel": {...}, "rank": { "global": 7, "team": 2 } }
}
```
Regras do servidor:
- Rejeitar `index` diferente de `current_index` (`409`) — impede responder duas vezes ou pular.
- `time_ms = now - current_served_at`; se `> 32.000 ms`, tratar como tempo esgotado.
- Rejeitar sessões `completed`/`expired` (`410`).
- `current_served_at` é atualizado quando a próxima pergunta é retornada.

**`GET /api/leaderboard?period=day|week|month|all&team=<slug>&limit=50`** → lista ordenada conforme §6.3.

**`GET /api/teams?q=<prefixo>`** → até 10 equipes existentes para autocomplete.

**`GET /[locale]/result/[sessionId]`** (página) → dados públicos da sessão concluída: apelido, equipe, score, acertos, selo, resumo por nível. Revisão das perguntas erradas aparece apenas para o próprio navegador que jogou (sessionId guardado em `localStorage`).

### 9.6 Analytics
- Vercel Analytics (page views) + eventos customizados sem PII: `quiz_started`, `question_answered` (level, correct), `learn_more_clicked` (questionId), `quiz_completed` (score bucket, badge), `share_clicked` (canal).

### 9.7 Variáveis de ambiente
```
NEXT_PUBLIC_SITE_URL=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
IP_HASH_SALT=
ALLOW_UNREVIEWED=false
```
Fornecer `.env.example`. Nunca expor `SUPABASE_SERVICE_ROLE_KEY` em código cliente.

---

## 10. Requisitos não funcionais

| Categoria | Requisito |
|---|---|
| **Performance** | LCP < 2,5 s em 4G; resposta das APIs p95 < 300 ms; Lighthouse ≥ 90 em Performance, Acessibilidade e Boas Práticas |
| **Acessibilidade** | WCAG 2.1 AA: contraste, foco visível, navegação 100% por teclado, `aria-live` para feedback e timer, não depender só de cor (ícones ✅/❌), respeitar `prefers-reduced-motion` |
| **Acessibilidade — timer** | Opção "sem timer" (modo estudo) que não pontua no ranking, para usuários que precisam de mais tempo — **Should** |
| **Responsividade** | Mobile first; layout funcional de 320 px a desktop |
| **Tema** | Suporte a claro/escuro via `prefers-color-scheme` |
| **Segurança** | Respostas nunca enviadas ao cliente antes da resposta do usuário; validação Zod em todas as entradas; RLS ativo; rate limit; sanitização de apelido/equipe |
| **Privacidade / LGPD** | Não coletar e-mail, nome real ou IP em claro (apenas hash salgado); aviso de privacidade curto no rodapé; apelido é público no ranking (informar na Home) |
| **Confiabilidade** | Se o Supabase falhar, exibir mensagem amigável e permitir tentar de novo |
| **Manutenibilidade** | `scoring.ts` e sorteio como funções puras com testes; conteúdo separado do código |
| **SEO** | Metadados por idioma, `hreflang`, sitemap |

---

## 11. Identidade visual
- Estética limpa, inspirada em ferramentas de desenvolvedor: fundo neutro, tipografia sans-serif legível, uma fonte monoespaçada para termos de código (`CLAUDE.md`, `/init`).
- Cores por nível (com rótulo textual, não apenas cor): Iniciante = verde, Intermediário = âmbar, Avançado = roxo.
- Não usar logotipos ou marcas registradas da Anthropic/Claude sem autorização; usar nome do produto apenas de forma descritiva. Rodapé: "Projeto independente, não oficial."

---

## 12. Qualidade e testes

### 12.1 Unitários (Vitest)
- `scoring`: pontos base por nível, bônus de velocidade nos limites (0 s, 15 s, 30 s, > 30 s), selos em cada faixa, máximo de 3.000.
- Sorteio: 5 por nível na ordem, V/F entre 6 e 9, ≤ 2 por categoria/nível, prioridade para perguntas não vistas, somente `reviewed: true` em produção.
- Validação de apelido/equipe e filtro de palavrões.

### 12.2 E2E (Playwright)
- Fluxo completo de uma partida em PT e EN até o resultado.
- Tempo esgotado conta como erro.
- Tentativa de responder `index` fora de ordem retorna erro.
- Ranking exibe a partida concluída e filtra por equipe.
- Navegação apenas por teclado.

### 12.3 Validação de conteúdo
- `npm run validate:questions` no CI: schema Zod, 20 por nível, IDs únicos, ambos idiomas, URLs `https://`, proporção V/F entre 40% e 60% por nível.

### 12.4 CI
- GitHub Actions: `lint` → `typecheck` → `validate:questions` → `test` → `build` em cada PR. Preview deploy pela Vercel.

---

## 13. Critérios de aceite do MVP
- [ ] Usuário consegue jogar uma partida completa de 15 perguntas em PT e EN.
- [ ] Ordem de dificuldade 5/5/5 respeitada em 100% das partidas.
- [ ] Nenhuma resposta correta aparece no bundle JS ou na resposta de rede antes do usuário responder (verificável no DevTools).
- [ ] Pontuação exibida bate com a calculada no servidor; máximo 3.000.
- [ ] Selo correto para cada faixa de acertos.
- [ ] Ranking mostra a melhor pontuação por apelido+equipe e filtra por período e equipe.
- [ ] Compartilhamento gera link com preview (OG image) funcional.
- [ ] Banco com 60 perguntas válidas passando no `validate:questions`.
- [ ] Lighthouse ≥ 90 (Performance, Acessibilidade, Boas Práticas) na Home e na tela de pergunta.
- [ ] Todos os testes unitários e E2E passando no CI.
- [ ] README com setup local, variáveis de ambiente, migrations do Supabase e como adicionar perguntas.

---

## 14. Plano de entrega (sugestão de ordem para o Claude Code)

1. **Fundação** — scaffold Next.js + TS + Tailwind + ESLint/Prettier; next-intl com `/pt` e `/en`; `CLAUDE.md` do projeto com convenções.
2. **Conteúdo** — schema Zod, `validate-questions.ts`, geração das 60 perguntas (PT+EN) a partir da documentação oficial, com `reviewed: false`.
3. **Lógica pura** — `scoring.ts`, sorteio, selos, com testes unitários.
4. **Backend** — migration Supabase, client server-only, rotas `start`/`answer`, rate limit, expiração de sessões.
5. **UI da partida** — Home, pergunta, timer, feedback, atalhos, acessibilidade.
6. **Resultado e compartilhamento** — tela de resultado, revisão das erradas, OG image, Web Share + fallbacks.
7. **Ranking** — endpoint, página, filtros, autocomplete de equipes.
8. **Qualidade** — E2E, Lighthouse, CI no GitHub Actions, README.
9. **Deploy** — Vercel + Supabase de produção; revisão humana das perguntas antes de abrir ao público.

---

## 15. Riscos e mitigações

| Risco | Impacto | Mitigação |
|---|---|---|
| Perguntas desatualizadas (o Claude Code evolui rápido) | Ensina algo errado | `sourceUrl` obrigatório, flag `volatile`, campo `updatedAt`, revisão trimestral, evitar detalhes voláteis |
| Perguntas geradas por IA com erro factual | Perda de credibilidade | `reviewed` obrigatório para produção; validar contra a doc no momento da geração |
| Trapaça no ranking | Ranking sem valor | Pontuação e tempo no servidor, respostas ocultas, rate limit, ordem forçada de `index` |
| Apelidos ofensivos | Exposição pública | Filtro de palavrões + possibilidade de remover entrada manualmente no Supabase |
| Uso indevido de marca | Questões legais | Aviso "não oficial", sem logotipos oficiais |

---

## 16. Evoluções futuras (pós-MVP)
- Salas privadas com código para turmas/eventos.
- Modo estudo por categoria (ex.: só "Hooks").
- Painel admin para curadoria de perguntas e moderação do ranking.
- Novos formatos (múltipla escolha, completar comando).
- Login opcional para histórico pessoal e evolução ao longo do tempo.
- Estatísticas por pergunta (taxa de acerto) para calibrar dificuldade.

---

## 17. Glossário
- **Partida/sessão**: uma execução de 15 perguntas.
- **Nível**: Iniciante (negócio/conceitos), Intermediário, Avançado.
- **Selo**: título dado ao final conforme número de acertos.
- **Equipe**: texto livre opcional que agrupa jogadores no ranking.
