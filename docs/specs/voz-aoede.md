# Voz guiada com a Aoede (Google)

> Status: feita · Data: 2026-12-14 · PR: #72

## Por quê
George ouviu amostras das vozes pt-BR do Google Cloud e da Dora (Kokoro) com o mesmo trecho e gostou mais da Aoede (Chirp 3 HD).

## O que muda
- Os ~120 áudios da prática guiada passam a ser da Aoede (`/voz/aoede/`). A tela mostra "Voz: Aoede".
- `pnpm voice:generate` usa o Google (`scripts/voice/generate_google.py`); o gerador do Kokoro fica como `voice:generate:kokoro`.

## Regras
- Áudios gerados uma vez e servidos pelo app: quem usa o app nunca chama o Google, então mais pessoas não aumentam o custo.
- A chave do Google fica fora do repo (arquivo local ou variável), nunca em commit.
- Mesmas frases, pausas e voz do navegador como reserva.

## Fora de escopo
- Gerar áudio na hora (por pessoa) ou escolher voz no app.

## Pronto quando
- [x] Toda frase do conteúdo inicial tem áudio da Aoede (teste `voice-guide.test.ts`).
- [x] e2e da prática guiada toca `/voz/aoede/`.
