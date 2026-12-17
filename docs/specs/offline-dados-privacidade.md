# Offline, exportar, apagar e privacidade

**Estado:** Feito

## Para quê

Cumprir o combinado de privacidade (coletar o mínimo, baixar e apagar tudo) e não perder um registro por falta de internet.

## O que a pessoa vê e faz

1. **Você › Privacidade e dados:** resumo do que guardamos, "Baixar meus dados" (arquivo JSON), "Sair" e "Apagar conta e dados".
2. **Apagar:** cartão na própria tela, caixa "Entendo que não dá para desfazer" e "Apagar tudo". Depois, volta para Entrar.
3. **Sem internet:** "Vou tentar", "Como foi?" e "Registrar" guardam no aparelho e avisam. Quando a conexão volta (ou ao abrir o app), tudo sobe sozinho.
4. **Telas já visitadas abrem sem internet** (service worker).
5. **/privacidade/** pública e completa: o que, para quê, onde, por quanto tempo, como apagar.

## Regras

- `DELETE /v1/me` exige `{ "confirm": "apagar" }`. Apaga primeiro o login no Supabase (chave de serviço só no Worker); se isso falhar, nada é apagado e dá para tentar de novo. O resto cai em cascata.
- Exportação sem o id de login, com `Content-Disposition: attachment` e sem cache.
- A fila do aparelho usa o id gerado no aparelho, então reenviar não duplica. Erro que não seja de conexão ou login descarta o item.
- Sair ou apagar limpa a fila do aparelho.
- O service worker nunca guarda chamadas à API, só as telas do site.
- JSON malformado ou corpo ausente vira `validation` (400), nunca 500.

## Fora do escopo

- Criptografia por campo (depois do beta).

## Como sabemos que funciona

- API: `conta.test.ts` (exportar só os próprios dados, sem id; apagar exige confirmação; apaga login, perfil e cascata; não toca em outra pessoa).
- e2e: `privacidade.spec.ts` (baixar, sair, apagar, sem internet e volta, página pública, axe).
