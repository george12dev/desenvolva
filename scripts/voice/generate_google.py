"""Gera os áudios da voz guiada do mindfulness com o Google Cloud Text-to-Speech (voz Chirp 3 HD Aoede).

Uso (da raiz do repo):  GOOGLE_TTS_KEY=... pnpm voice:generate
Precisa de: Python 3.10+, ffmpeg e uma chave de API do Google restrita à Cloud Text-to-Speech API
(veja docs/VOZ.md). Sem dependências de Python. Variáveis:
  GOOGLE_TTS_KEY       chave de API (ou GOOGLE_TTS_KEY_FILE com o caminho de um arquivo com a chave)
  VOICE                voz do Google (padrão: pt-BR-Chirp3-HD-Aoede)
  SPEED                velocidade (padrão: 1.0, a mesma da amostra escolhida)

Lê a lista de frases (JSON de scripts/voice/phrases.ts) da entrada padrão, grava um MP3 por frase em
apps/web/public/voz/<pasta>/<hash>.mp3 (só as que faltam), apaga os que sobraram e reescreve
packages/shared/src/voice-clips.ts com a lista do que existe. Custo: ~5 mil caracteres por geração
completa, dentro da cota grátis mensal do Google (1 milhão para Chirp 3 HD)."""
import base64, json, os, subprocess, sys, tempfile, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
VOICE = os.environ.get("VOICE", "pt-BR-Chirp3-HD-Aoede")
SPEED = float(os.environ.get("SPEED", "1.0"))
NAME = VOICE.rsplit("-", 1)[-1]  # "Aoede"
OUT = ROOT / "apps/web/public/voz" / NAME.lower()
API = "https://texttospeech.googleapis.com/v1/text:synthesize"

# Tira o silêncio das pontas (as pausas entre frases são do app), deixa 80 ms de folga,
# um fade curto na entrada e o mesmo volume em todas as frases.
FILTER = ",".join([
    "silenceremove=start_periods=1:start_threshold=-45dB",
    "areverse", "silenceremove=start_periods=1:start_threshold=-45dB", "apad=pad_dur=0.08", "areverse",
    "apad=pad_dur=0.08", "afade=t=in:d=0.015", "loudnorm=I=-18:TP=-1.5",
])


def key() -> str:
    k = os.environ.get("GOOGLE_TTS_KEY") or (Path(os.environ["GOOGLE_TTS_KEY_FILE"]).expanduser().read_text() if os.environ.get("GOOGLE_TTS_KEY_FILE") else "")
    if not k.strip():
        sys.exit("Defina GOOGLE_TTS_KEY (ou GOOGLE_TTS_KEY_FILE). Veja docs/VOZ.md.")
    return k.strip()


def synth(text: str, api_key: str) -> bytes:
    body = {"input": {"text": text}, "voice": {"languageCode": VOICE[:5], "name": VOICE},
            "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": 24000, "speakingRate": SPEED}}
    req = urllib.request.Request(API, json.dumps(body).encode(), {"Content-Type": "application/json", "X-Goog-Api-Key": api_key})
    with urllib.request.urlopen(req, timeout=60) as r:
        return base64.b64decode(json.load(r)["audioContent"])


def main() -> None:
    phrases = json.load(sys.stdin)
    api_key = key()
    OUT.mkdir(parents=True, exist_ok=True)
    keep = set()
    made = 0
    for p in phrases:
        k, text = p["key"], p["text"]
        keep.add(k)
        dest = OUT / f"{k}.mp3"
        if dest.exists():
            continue
        with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
            wav.write(synth(text, api_key)); wav.flush()
            # MP3 mono toca em todo navegador (inclusive iPhone); 48 kb/s basta para voz.
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav.name, "-af", FILTER,
                            "-ar", "24000", "-ac", "1", "-b:a", "48k", str(dest)], check=True)
        made += 1
        print(f"  {k}  {text}", file=sys.stderr)
    gone = [f for f in OUT.glob("*.mp3") if f.stem not in keep]
    for f in gone:
        f.unlink()
    keys = sorted(keep)
    ts = ROOT / "packages/shared/src/voice-clips.ts"
    ts.write_text(
        "/* Gerado por scripts/voice (pnpm voice:generate). Não editar à mão. */\n"
        f"/** Voz gravada da prática guiada: Google Cloud TTS {VOICE}, {len(keys)} frases. */\n"
        f"export const VOICE_CLIPS = {{\n  name: {json.dumps(NAME)},\n  dir: \"/voz/{NAME.lower()}/\",\n"
        "  keys: [\n" + "".join(f"    \"{k}\",\n" for k in keys) + "  ] as string[],\n};\n",
        encoding="utf-8",
    )
    print(f"{made} áudios novos, {len(gone)} apagados, {len(keys)} no total em {OUT.relative_to(ROOT)}", file=sys.stderr)


if __name__ == "__main__":
    main()
