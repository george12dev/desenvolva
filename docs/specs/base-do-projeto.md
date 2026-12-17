# Base do projeto

**Estado:** Feito

## Para quê

Ter o esqueleto onde todo o resto vai morar: monorepo, qualidade automática, design system e as 4 abas navegáveis.

## O que a pessoa vê e faz

- Abre o app e cai no Hoje.
- Navega pelas abas Hoje, Experiências, Apoio e Você (embaixo no celular, coluna à esquerda a partir de 900 px).
- Hoje e Você mostram o estado vazio com "Ver experiências". Apoio já mostra CVV 188 e SAMU 192.

## Regras

- Cores, tipografia e medidas só por tokens (`apps/web/src/ui/tokens.css`), conforme a Fase 2.
- Fonte Plus Jakarta Sans servida pelo próprio site (sem chamada ao Google).
- Alvos de toque de pelo menos 44 px, foco visível, link "Pular para o conteúdo".
- API responde `/health` e erros no formato `{ error: { code, message } }`; CORS só para o endereço do site.

## Fora do escopo

Login, banco, conteúdo das experiências (próximos passos).

## Como sabemos que funciona

- Unitários: pilares, objetivos, códigos de erro, abas.
- API: `/health`, 404 padronizado, CORS.
- Playwright (celular e computador): entrada leva ao Hoje, abas navegam e marcam a atual, sem erros de console, axe sem violações graves.
