# Núcleo, banco e login de teste

**Estado:** Feito

## Para quê

Dar à API um banco real, a conferência do login e as primeiras regras (aceite e objetivos), sem precisar de nenhuma conta para rodar local.

## O que a pessoa vê e faz

Nada visível ainda: é a base do onboarding (passo 3).

## Regras

- 5 tabelas (profiles, goals, experiments, milestones, usage_counts), com RLS ligado e sem políticas: só a API acessa.
- Toda rota `/v1` exige token. Produção confere o token do Supabase pelas chaves públicas; local e testes usam um login de teste que recusa ligar em produção.
- Sem aceite da versão atual (`CONSENT_VERSION`), nenhuma rota grava (`consent_required`).
- Objetivos: quantos a pessoa quiser (mínimo 1), só ids conhecidos do conteúdo. Trocar a lista substitui a anterior.
- Erros nunca repetem o texto enviado.

## Rotas

`GET /v1/me`, `PUT /v1/me/consent`, `PUT /v1/me/goals`, `POST /v1/me/onboarding`.

## Fora do escopo

Experimentos, Hoje, evolução (passos 4 e 5).

## Como sabemos que funciona

Testes da API contra PGlite com as migrations reais: sem token, token forjado, login de teste em produção, aceite, objetivos, isolamento entre pessoas.
