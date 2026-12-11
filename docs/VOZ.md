# Voz guiada do mindfulness

A prática guiada fala cada instrução para quem está de olhos fechados.

## Como funciona

- **Voz principal: áudios gravados.** Cada frase falada tem um MP3 curto em `apps/web/public/voz/dora/`, gerado com a voz neural **Dora** (`pf_dora`) do [Kokoro-82M](https://github.com/hexgrad/kokoro) (licença Apache-2.0, uso comercial permitido, sem conta nem custo). São ~120 frases, ~1,7 MB no total.
- O arquivo de cada frase é o hash do texto (`clipKey` em `packages/shared/src/voice-guide.ts`), e a lista do que existe fica em `packages/shared/src/voice-clips.ts` (gerado).
- O app (`apps/web/src/lib/voice.ts`) fala frase a frase, com as pausas de `pauseAfter`. Ao abrir uma prática, baixa os áudios dela; o service worker guarda tudo em `/voz/`, então da segunda vez em diante funciona sem internet.
- **Reserva: voz do navegador** (Web Speech API, melhor voz pt-BR do aparelho), só para frases sem áudio (ex.: instrução editada no admin depois da geração) ou quando um áudio não carrega em 12 s.
- Com a voz desligada, um sino baixinho marca a troca de passo.

## O que é falado

`packages/shared/src/voice-guide.ts`: `SPOKEN` (versão falada de cada instrução, em tom de convite) e `VOICE_LINES` (abertura, pausa, volta e fim). Instruções do conteúdo de produção vêm do banco: se alguém mudar uma no admin, a frase nova sai pela voz do aparelho até os áudios serem gerados de novo.

## Gerar os áudios de novo

Depois de mudar frases, práticas ou a voz:

```bash
# uma vez: Python 3.10+, ffmpeg e o modelo (~350 MB)
python3 -m venv ~/.venvs/kokoro && ~/.venvs/kokoro/bin/pip install kokoro-onnx soundfile
mkdir -p ~/.cache/kokoro && cd ~/.cache/kokoro
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin

# na raiz do repo (com o python do venv no PATH)
PATH=~/.venvs/kokoro/bin:$PATH pnpm voice:generate
```

Só as frases novas são geradas; áudios de frases que não existem mais são apagados. `VOICE=pm_alex` ou `VOICE=pm_santa` troca a voz (vozes masculinas do Kokoro) e `SPEED=0.9` ajusta a velocidade. O teste `packages/shared/test/voice-guide.test.ts` falha se alguma frase do conteúdo inicial ficar sem áudio.

## Por que não outras opções

- **Voz do navegador** (versão anterior): qualidade varia muito por aparelho e soou ruim em todos os testes.
- **edge-tts** (vozes da Microsoft pela internet): usa um serviço não oficial, sem licença clara para publicar os áudios.
- **Piper**: as boas vozes pt-BR têm licenças de dados variadas; Kokoro tem licença única e simples.
- **Google Cloud / Azure TTS**: soam mais naturais, mas pedem conta com cartão. Se um dia valer a pena, basta trocar o gerador: o app só precisa dos MP3 e do `voice-clips.ts`.
