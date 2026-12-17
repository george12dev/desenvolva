# Registro livre, histórico, marcos e Você

**Estado:** Feito

## Para quê

Fechar o **Evoluir**: o que a pessoa viveu vira prova concreta, e ela pode registrar o que fez sem ter planejado.

## O que a pessoa vê e faz

1. **Registrar algo que vivi** (no Hoje, tela cheia): o que viveu (obrigatório), pilar, o que aconteceu e o que leva disso (opcionais). Salvar leva a "Pronto, isso já conta.".
2. **Marcos** aparecem no "Pronto" uma vez só, com o ponto amarelo (Sol): primeira experiência, primeira vez de cada experiência do catálogo, 5, 10, 25 e 50 vividas.
3. **Você:** quantas vividas, por pilar (texto, sem gráfico), marcos, últimos 5 aprendizados e links para Histórico, Seus objetivos e Privacidade.
4. **Histórico:** mais recente primeiro, 20 por vez ("Ver mais"), busca em todos os textos. Cada registro abre com as respostas, "Editar como foi" e "Apagar registro" (com confirmação na própria tela).
5. **Seus objetivos:** trocar quando quiser, sem limite.

## Regras

- Registro livre já entra como "Fiz". Conta como "como-foi" nas métricas anônimas.
- Marcos celebram a ação, nunca o medo. Sem pontos, sem nível, sem sequência de dias.
- "Não rolou" não conta como vivida nem dá marco.
- Busca: até 100 caracteres, sem diferenciar maiúsculas; `%` e `_` são texto, não curinga.
- Apagar um registro não apaga marcos já ganhos.

## Fora do escopo

- Exportar e apagar conta (passo 7). Biblioteca (passo 6).

## Como sabemos que funciona

- Unidade: `milestones.test.ts`.
- API: `historico.test.ts` (registro livre, marco uma vez só, histórico isolado, busca, páginas, apagar, Você).
- e2e: `voce.spec.ts` (Você vazio, registrar → marco → Você → histórico → busca → apagar, trocar objetivos, axe).
