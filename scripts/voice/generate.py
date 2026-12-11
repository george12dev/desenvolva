"""Gera os áudios da voz guiada do mindfulness com Kokoro (voz neural, Apache-2.0), sem internet depois do download.

Uso (da raiz do repo):  pnpm voice:generate
Precisa de: Python 3.10+, ffmpeg e o modelo do Kokoro (veja docs/VOZ.md). Variáveis opcionais:
  KOKORO_DIR   pasta com kokoro-v1.0.onnx e voices-v1.0.bin (padrão: ~/.cache/kokoro)
  VOICE        voz do Kokoro (padrão: pf_dora)       SPEED  velocidade (padrão: 0.9)

Lê a lista de frases (JSON de scripts/voice/phrases.ts) da entrada padrão, grava um MP3 por frase em
apps/web/public/voz/<pasta>/<hash>.mp3 (só as que faltam), apaga os que sobraram e reescreve
packages/shared/src/voice-clips.ts com a lista do que existe."""
import json, os, subprocess, sys, tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[2]
VOICE = os.environ.get("VOICE", "pf_dora")
SPEED = float(os.environ.get("SPEED", "0.9"))
NAMES = {"pf_dora": "Dora", "pm_alex": "Alex", "pm_santa": "Santa"}
NAME = NAMES.get(VOICE, VOICE)
DIR_NAME = NAME.lower()
OUT = ROOT / "apps/web/public/voz" / DIR_NAME
MODEL = Path(os.environ.get("KOKORO_DIR", Path.home() / ".cache/kokoro"))


def trim(audio: np.ndarray, sr: int) -> np.ndarray:
    """Tira o silêncio das pontas (as pausas entre frases são do app) e deixa 80 ms de folga."""
    loud = np.where(np.abs(audio) > 0.01)[0]
    if not len(loud):
        return audio
    pad = int(sr * 0.08)
    return audio[max(0, loud[0] - pad): loud[-1] + pad]


def main() -> None:
    phrases = json.load(sys.stdin)
    OUT.mkdir(parents=True, exist_ok=True)
    kokoro = Kokoro(str(MODEL / "kokoro-v1.0.onnx"), str(MODEL / "voices-v1.0.bin"))
    keep = set()
    made = 0
    for p in phrases:
        key, text = p["key"], p["text"]
        keep.add(key)
        dest = OUT / f"{key}.mp3"
        if dest.exists():
            continue
        audio, sr = kokoro.create(text, voice=VOICE, speed=SPEED, lang="pt-br")
        audio = trim(audio, sr)
        audio = audio * (0.89 / max(1e-6, float(np.abs(audio).max())))  # mesmo volume em todas as frases
        # Fade de 15 ms nas pontas para não estalar.
        f = int(sr * 0.015)
        audio[:f] *= np.linspace(0, 1, f); audio[-f:] *= np.linspace(1, 0, f)
        with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
            sf.write(wav.name, audio, sr)
            # MP3 mono toca em todo navegador (inclusive iPhone); 48 kb/s basta para voz.
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav.name, "-ac", "1", "-b:a", "48k", str(dest)], check=True)
        made += 1
        print(f"  {key}  {text}", file=sys.stderr)
    gone = [f for f in OUT.glob("*.mp3") if f.stem not in keep]
    for f in gone:
        f.unlink()
    keys = sorted(keep)
    ts = ROOT / "packages/shared/src/voice-clips.ts"
    ts.write_text(
        "/* Gerado por scripts/voice (pnpm voice:generate). Não editar à mão. */\n"
        f"/** Voz gravada da prática guiada: Kokoro {VOICE} (Apache-2.0), {len(keys)} frases. */\n"
        f"export const VOICE_CLIPS = {{\n  name: {json.dumps(NAME)},\n  dir: \"/voz/{DIR_NAME}/\",\n"
        "  keys: [\n" + "".join(f"    \"{k}\",\n" for k in keys) + "  ] as string[],\n};\n",
        encoding="utf-8",
    )
    print(f"{made} áudios novos, {len(gone)} apagados, {len(keys)} no total em {OUT.relative_to(ROOT)}", file=sys.stderr)


if __name__ == "__main__":
    main()
