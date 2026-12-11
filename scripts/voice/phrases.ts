/* Lista as frases da voz guiada (texto + nome do arquivo) para o gerador de áudio.
   Uso: pnpm voice:phrases > /tmp/frases.json  (o pnpm voice:generate já chama isto) */
import { SEED, clipKey, voicePhrases } from "../../packages/shared/src";

const phrases = voicePhrases(SEED.MINDFULNESS).map(text => ({ key: clipKey(text), text }));
process.stdout.write(JSON.stringify(phrases, null, 1) + "\n");
