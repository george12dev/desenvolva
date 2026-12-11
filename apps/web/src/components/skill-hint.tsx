"use client";
/* Liga a rotina às habilidades: mostra qual técnica um passo do dia treina e quando usá-la fora do app.
   Só informa; nada aqui dá ou tira XP, e nada fica bloqueado. Some com o RPG discreto. */
import { skillOfStep, type RpgSkill } from "@desenvolva/shared";
import { useApp } from "./app-context";
import { SkillDetail } from "./skill-tree";
import { Icon } from "./ui";

/** Uma linha: "Treina X · use quando …". Tocar abre a habilidade. */
export function SkillHint({ kind, id }: { kind: string; id: string }) {
  const { state, sheet } = useApp();
  const k = state.profile.rpgHidden ? null : skillOfStep(kind, id);
  if (!k) return null;
  return (
    <button className="link sm skillhint" data-testid="skill-hint" onClick={() => sheet(<SkillDetail id={k.id} />)}>
      <Icon n="spark" /> <span>Habilidade <b>{k.name}</b>: use quando {k.when}.</span>
    </button>
  );
}

/** Caixa "Quando usar" com o exemplo curto. */
export function WhenToUse({ skill, locked }: { skill: RpgSkill; locked?: boolean }) {
  return (
    <div className="note whenuse" data-testid="when-to-use" style={{ margin: "12px 0" }}>
      <b style={{ color: "var(--ink)" }}>Use quando</b> {skill.when}.<br /><span className="mut sm">Exemplo: {skill.example}</span>
      {locked && <><br /><span className="xs mut">Você já pode usar no dia a dia, mesmo bloqueada. Cada uso já conta; desbloquear só abre as variações mais profundas.</span></>}
    </div>
  );
}

/** Na folha de uma missão: a técnica que ela treina, com quando usar e o exemplo. */
export function StepSkill({ kind, id }: { kind: string; id: string }) {
  const { state, sheet } = useApp();
  const k = state.profile.rpgHidden ? null : skillOfStep(kind, id);
  if (!k) return null;
  return (
    <div className="note whenuse" data-testid="step-skill" style={{ margin: "12px 0" }}>
      <b style={{ color: "var(--ink)" }}>Habilidade que você treina: {k.name}</b><br />
      <span>Use quando {k.when}.</span><br />
      <span className="mut sm">Exemplo: {k.example}</span>
      <div><button className="link sm" style={{ paddingBottom: 0 }} onClick={() => sheet(<SkillDetail id={k.id} />)}>Ver habilidade</button></div>
    </div>
  );
}
