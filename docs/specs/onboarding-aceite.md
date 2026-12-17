# Entrar, aceite e onboarding

**Estado:** Feito

## Para quê

Deixar a pessoa entrar, aceitar o uso dos dados e escolher o que quer desenvolver (etapa **Escolher**), em menos de um minuto.

## O que a pessoa vê e faz

1. **Entrar:** botão "Entrar com Google" (no modo local: "Entrar (modo local)", que cria uma pessoa de teste nova).
2. **Passo 1 de 3:** o que é o app, aviso de que não é terapia (CVV 188) e a caixa "Tenho 18 anos ou mais e aceito…" com link para a privacidade. Continuar só com a caixa marcada.
3. **Passo 2 de 3:** "O que você quer desenvolver?" com os 8 objetivos, **sem limite**. Continuar com pelo menos um.
4. **Passo 3 de 3:** "Tudo pronto." e o botão Começar, que leva ao Hoje.

## Regras

- As abas só aparecem para quem entrou, aceitou e terminou o onboarding; senão a pessoa vai para Entrar ou para o onboarding.
- Quem sai no meio volta no passo onde parou.
- O aceite grava a versão (`CONSENT_VERSION`); se a versão subir, todos aceitam de novo.
- Erros aparecem na tela com texto simples e sem perder o que foi escolhido.
- `/dev/login` só existe no servidor local (Node), nunca no Worker.

## Fora do escopo

- Mudar objetivos depois (vai para a aba Você).
- Sair da conta e apagar dados (passo 7).

## Como sabemos que funciona

- e2e `onboarding.spec.ts`: sem login vai para Entrar; entrar, aceitar, escolher 2 objetivos e chegar no Hoje; retomar no passo 2; acessibilidade de Entrar e do onboarding.
- Unidade `useMe.test.ts`: para onde cada estado manda.
