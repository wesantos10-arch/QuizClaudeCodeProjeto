# Changelog

Versionamento semântico. Até o lançamento público (fase 9 do PRD), a versão é `0.<fase>.<correção>`; o lançamento é `1.0.0`. Cada versão tem uma tag `vX.Y.Z` e uma Release no GitHub. Para voltar a uma versão: `git checkout vX.Y.Z`.

## [0.7.0] - 2026-11-28

Fase 7: ranking (a fase 6, página de resultado compartilhável, ainda está pendente).

- Página `/[locale]/leaderboard`: top 50, melhor partida por apelido+equipe, desempate pontos → acertos → menor tempo → mais antiga, filtros de período (janelas móveis de 24 h / 7 / 30 dias / sempre) e de equipe, destaque do jogador atual.
- `GET /api/leaderboard?period&team&limit`, sem expor ids de sessão nem hash de IP.
- Regras puras em `src/lib/leaderboard.ts`, com testes unitários e de rota.

## [0.5.1] - 2026-11-28

- Testes de contrato das rotas `/api/quiz/start`, `/next` e `/answer` (invariantes anti-cheat) com Supabase em memória.
- 60 perguntas revisadas contra a documentação oficial e marcadas `reviewed: true`; explicação de `adv-018` corrigida.
- `CLAUDE.md` atualizado; `.env.example` sem valor de `SUPABASE_DB_PASSWORD`.

## [0.5.0] - Fase 5

UI da partida: formulário, pergunta, timer, feedback, resultado, atalhos de teclado e acessibilidade.

## [0.4.0] - Fase 4

Backend: migrations Supabase, cliente server-only, rotas start/next/answer, rate limit e expiração de sessões.

## [0.3.0] - Fase 3

Lógica pura: pontuação, sorteio balanceado e selos, com testes.

## [0.2.0] - Fase 2

Conteúdo: schema Zod, `validate-questions` e 60 perguntas PT+EN.

## [0.1.0] - Fase 1

Estrutura do projeto, i18n, páginas de erro/404 localizadas.
