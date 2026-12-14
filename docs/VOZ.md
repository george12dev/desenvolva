# Voz guiada do mindfulness

A prática guiada fala cada instrução para quem está de olhos fechados.

## Como funciona

- **Voz principal: áudios gravados.** Cada frase falada tem um MP3 curto em `apps/web/public/voz/aoede/`, gerado com a voz **Aoede** (`pt-BR-Chirp3-HD-Aoede`) do [Google Cloud Text-to-Speech](https://cloud.google.com/text-to-speech). George escolheu ouvindo amostras (dez/2026). São ~120 frases, ~1,7 MB no total. Os áudios são gerados uma vez e servidos pelo app: quem usa o app não chama o Google.
- O arquivo de cada frase é o hash do texto (`clipKey` em `packages/shared/src/voice-guide.ts`), e a lista do que existe fica em `packages/shared/src/voice-clips.ts` (gerado).
- O app (`apps/web/src/lib/voice.ts`) fala frase a frase, com as pausas de `pauseAfter`. Ao abrir uma prática, baixa os áudios dela; o service worker guarda tudo em `/voz/`, então da segunda vez em diante funciona sem internet.
- **Reserva: voz do navegador** (Web Speech API, melhor voz pt-BR do aparelho), só para frases sem áudio (ex.: instrução editada no admin depois da geração) ou quando um áudio não carrega em 12 s.
- Com a voz desligada, um sino baixinho marca a troca de passo.

## O que é falado

`packages/shared/src/voice-guide.ts`: `SPOKEN` (versão falada de cada instrução, em tom de convite) e `VOICE_LINES` (abertura, pausa, volta e fim). Instruções do conteúdo de produção vêm do banco: se alguém mudar uma no admin, a frase nova sai pela voz do aparelho até os áudios serem gerados de novo.

## Gerar os áudios de novo

Depois de mudar frases, práticas ou a voz. Precisa de Python 3.10+, ffmpeg e uma chave de API do Google:

1. No [console do Google Cloud](https://console.cloud.google.com/apis/library/texttospeech.googleapis.com), ative a **Cloud Text-to-Speech API**.
2. Em [Credenciais](https://console.cloud.google.com/apis/credentials), crie uma **Chave de API** e restrinja só à Text-to-Speech API.
3. Guarde a chave num arquivo fora do repo (ex.: `~/dev/google-tts-key.txt`). Nunca faça commit dela.

```bash
# na raiz do repo
GOOGLE_TTS_KEY_FILE=~/dev/google-tts-key.txt pnpm voice:generate
```

Só as frases novas são geradas; áudios de frases que não existem mais são apagados. `VOICE=pt-BR-Chirp3-HD-Sulafat` troca a voz (troque também a pasta antiga) e `SPEED=0.9` ajusta a velocidade. O teste `packages/shared/test/voice-guide.test.ts` falha se alguma frase do conteúdo inicial ficar sem áudio.

**Custo:** uma geração completa usa ~5 mil caracteres. A cota grátis da Chirp 3 HD é de 1 milhão por mês (depois, US$ 30 por milhão; [preços](https://cloud.google.com/text-to-speech/pricing)). Vale ter um alerta de orçamento na conta.

**Voz anterior (Kokoro Dora, sem conta):** `scripts/voice/generate.py` continua no repo (`pnpm voice:generate:kokoro`, modelo em `~/.cache/kokoro`, veja o histórico deste arquivo).

## Por que não outras opções

- **Voz do navegador** (versão anterior): qualidade varia muito por aparelho e soou ruim em todos os testes.
- **edge-tts** (vozes da Microsoft pela internet): usa um serviço não oficial, sem licença clara para publicar os áudios.
- **Piper**: as boas vozes pt-BR têm licenças de dados variadas; Kokoro tem licença única e simples.
- **Kokoro Dora** (voz anterior, dez/2026): grátis e sem conta, mas George preferiu a Aoede do Google nas amostras.
- **Azure TTS**: também natural, mas pede outra conta; o Google já é usado no login.
