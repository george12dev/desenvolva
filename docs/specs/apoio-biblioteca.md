# Apoio e biblioteca

**Estado:** Feito

## Para quê

Ajudar num momento difícil, em 1 a 2 minutos (etapa **Experimentar**), e explicar o porquê das experiências sem virar curso.

## O que a pessoa vê e faz

1. **Apoio:** "O que está acontecendo agora?" com 8 momentos e, embaixo, ajuda profissional (CVV 188, cvv.org.br, SAMU 192).
2. **Momento:** uma ferramenta (até 4 passos e uma frase de fechamento), "Ver outra" quando há duas e "Entender por quê".
3. **Biblioteca** (em Você): 6 textos de 1 a 2 minutos. Cada texto termina com experiências "Para experimentar".
4. **Experiência:** "Entender por quê" leva ao texto que a explica.

## Regras

- Conteúdo em `packages/content` (`support.ts`, `library.ts`), escrito do zero, rascunho para George revisar.
- Nada de diagnóstico nem promessa de cura. Ferramentas são convite, sem conferir se fez certo.
- O Apoio funciona sem chamar a API (conteúdo vem no site).
- Nada é registrado ao usar o Apoio.

## Fora do escopo

- Áudio guiado. Mais temas na biblioteca.

## Como sabemos que funciona

- Unidade: `support.test.ts` (8 momentos, 1–2 ferramentas cada, até 4 passos, todos os links existem, 6 textos).
- e2e: `apoio.spec.ts` (momentos, ver outra, entender por quê, CVV, biblioteca, axe).
