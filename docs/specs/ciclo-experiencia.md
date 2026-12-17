# Hoje, Experiência e Como foi?

**Estado:** Feito

## Para quê

Fechar o ciclo inteiro (**Escolher → Experimentar → Refletir → Evoluir**) com só dois toques obrigatórios: "Vou tentar" e "Como foi?".

## O que a pessoa vê e faz

1. **Hoje:** uma sugestão por vez ligada ao objetivo em foco, com "Vou tentar" e "Escolher outra". Se há algo combinado sem resposta, o topo diz "Ontem você ia…" (ou "Combinado para hoje: …"), a frase para levar e "Contar como foi". Embaixo, "N experiências vividas até aqui" (só texto, sem gráfico).
2. **Experiências:** as 24 do catálogo agrupadas por pilar, com as dos seus objetivos primeiro, e "Criar a minha".
3. **Experiência:** para que serve, quando usar, até 3 passos, "Antes, se quiser" (previsão e proteção, fechado e opcional) e "Vou tentar".
4. **Como foi?** (tela cheia, sem abas): Fiz, Fiz uma parte ou Não rolou hoje. Para Fiz/Fiz uma parte, 3 perguntas opcionais e Salvar. Para Não rolou: "Tudo bem. Nada se perde." com "Tentar outro dia" (continua combinado) ou "Trocar por outra".
5. **Pronto, isso já conta.** e, se quiser, um próximo passo.

## Regras

- O objetivo em foco alterna entre **todos** os escolhidos, um por dia (meia-noite no fuso da pessoa).
- Sugestões: objetivo em foco primeiro; o que foi vivido nos últimos 7 dias vai para o fim; quem viveu menos de 3 vê as leves antes. Mesma ordem o dia todo. Nunca sugere o que já está combinado.
- Próximo passo: depois de "Fiz", um nível acima; de "Fiz uma parte", o mesmo nível; de "Não rolou", mais leve. Sempre no mesmo pilar e outra experiência. Experiência própria não tem próximo passo.
- "Vivida" = Fiz ou Fiz uma parte. "Não rolou" não conta e não apaga nada.
- O id do registro nasce no aparelho; repetir o envio devolve o mesmo registro.
- Métricas anônimas por dia: `onboarding-fim`, `experiencia-escolhida`, `como-foi` (primeira resposta). Sem id de pessoa.
- Conteúdo é rascunho para George revisar (`packages/content/src/experiences.ts`).

## Fora do escopo

- Registro livre, histórico e Você (passo 5); "Entender por quê" (passo 6); fila offline (passo 7).
- Marcos (passo 5).

## Como sabemos que funciona

- Unidade: `today.test.ts` (foco, sugestões, próximo passo, frase), `experiences.test.ts` (8 por pilar, ids, campos, cada objetivo com 3+).
- API: `experiments.test.ts` (ciclo, repetir sem duplicar, isolamento, validação sem ecoar, aceite, métricas).
- e2e: `ciclo.spec.ts` (ciclo completo, escolher outra, não rolou, lista com antes, criar a minha, axe).
