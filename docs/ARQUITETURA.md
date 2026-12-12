# DESENVOLVA — Arquitetura

*Uma jornada para viver com mais liberdade.*

Pergunta-guia de todas as decisões: **isto ajuda a viver com mais liberdade, ou só aumenta o automonitoramento?**

---

## 1. Arquitetura da informação

Navegação principal (barra inferior no celular, lateral no desktop), com 6 seções e uma área secundária:

| Seção | O que contém |
|---|---|
| **Início** | Um único próximo passo (missão em andamento, resultado de experimento pendente ou sugestão), com botão grande para começar; faixa compacta de nível e XP; o resto (6 caminhos, ideia do dia, atividades recentes) recolhido em "Ver mais" |
| **Praticar** | Abas: *Missões* (sugestões de hoje e da semana, para depois; desafios graduais e lista completa recolhidos), *Laboratório* (experimentos de TCC em 10 etapas, padrões, aprendizados), *Mindfulness* (6 práticas em 2, 5 ou 10 min com timer guiado), *Autoestima* (Inventário de Valor, diário, reflexões) |
| **Biblioteca** | Conteúdos dos módulos A a F (resumos originais), Estoicismo (Epicteto, Marco Aurélio, Sêneca: conceito, explicação, aplicação, pergunta, ação), Livros (progresso, registros de leitura, anotações, conceitos favoritos, reflexões ligadas à vida real) |
| **Evolução** | Abas *Resumo* e *Jornada e níveis* (mapa das 6 regiões, atributos, níveis, conquistas). Resumo: indicadores, gráficos por área, frequência de mindfulness, registros de autoestima e confiança, comportamentos de segurança identificados x experimentados, **Previsão x Realidade**, histórico de XP (auditoria) |
| *Perfil* (ícone no topo) e *Admin* (só administradores) | Nome, áreas prioritárias, frequência desejada, dificuldade, valores de XP, exportar JSON, importar da versão anterior, rever o tour, sair, excluir conta, apoio profissional |

## 2. Fluxos principais

1. **Fazer uma missão:** Início → missão sugerida → instruções → "Concluir" → registro opcional de aprendizado → +XP com microanimação. Alternativas sempre visíveis: *trocar sugestão* e *deixar para depois* (sem penalidade).
2. **Experimento (fluxo central):** Laboratório → Novo → situação → previsão → crença (0–100, opcional) → comportamentos de segurança → comportamento a experimentar → experimento gradual → salvar como *planejado* → depois: *registrar resultado* → fatos observados vs. interpretações → aprendizado → comparação previsão x resultado. XP por realizar e por refletir, nunca pelo resultado emocional.
3. **Mindfulness:** Praticar → prática → duração → timer com instruções que mudam com o tempo → encerrar quando quiser → registro opcional. Encerrar antes conta como prática.
4. **Autoestima:** Inventário de Valor (6 categorias) e diário com notas opcionais 0–10 de autoestima e confiança como *registro subjetivo*, sem XP ligado ao número.
5. **Leitura:** Biblioteca → livro → registrar páginas/capítulos → nota, conceito favorito ou reflexão ligada a uma atividade.

## 3. Identidade visual

- **Dark mode** padrão: fundo azul-marinho grafite (#0b0f1d → #131a2e), cards com profundidade sutil e borda de luz.
- **Acentos discretos:** dourado (#d9b56a) para progresso e conquistas, azul (#7aa2f7) para atenção e ação, roxo (#a08ce6) para mindfulness e reflexão.
- **Tipografia:** Sora (títulos), Inter (texto). Ícones minimalistas em traço fino, feitos em SVG.
- **Mapa:** paisagem noturna em camadas, com uma trilha luminosa ligando as 6 regiões.
- **Microinterações:** brilho e "+XP" ao concluir, anel de progresso animado, respiração visual no timer. Tudo desligado com `prefers-reduced-motion`.
- Nada infantil, nada de estética médica: sem vidas, sem mascote, sem vermelho de erro para "falhas".

## 4. Modelo de dados

Um único objeto de estado, versionado, com coleções. Cada entidade tem `id` e `ts`. Os conteúdos (atividades, práticas, textos, níveis, regiões, conquistas) ficam num catálogo separado (`content.js`) para facilitar edição.

| Entidade | Campos principais |
|---|---|
| User / UserPreferences | nome, prioridades[], frequência, dificuldade, valores de XP, atividades preferidas |
| Skill (catálogo) | id, nome, ícone, descrição |
| UserSkillProgress | *derivado* das transações de XP (soma por atributo) |
| Activity (catálogo) | id, tipo, módulo, atributos[], período (diária/semanal), dificuldade, duração, objetivo, instruções |
| ActivityCompletion | activityId, ts, nota de aprendizado, "quero repetir" |
| QuestProgress | activityId, estado (ativa / depois), datas |
| Achievement / UserAchievement | catálogo + mapa id → data |
| Experiment (+ Prediction + Observation) | situação, previsão, crença antes, comportamentos de segurança[], comportamento escolhido, plano, estado; fatos observados, interpretações, a previsão aconteceu?, crença depois, aprendizado |
| JournalEntry / Reflection | tipo, texto, autoestima 0–10 e confiança 0–10 opcionais, pergunta de reflexão |
| ValueInventory | categoria, texto |
| Book / ReadingProgress / ReadingNote | título, autor, unidade (páginas/capítulos), total, atual; registros de leitura; notas (nota/conceito/reflexão, atividade relacionada) |
| MindfulnessPractice (catálogo) + sessão | prática, duração planejada e real, registro |
| XPTransaction | ts, valor, motivo, origem (tipo + id), atributos[]. **Só entradas positivas**; o XP total e os níveis são sempre recalculados a partir daqui |
| Level (catálogo) | nome, descrição, XP mínimo e condições de experiência |
| DailyRecommendation | *derivada* por data, prioridades e histórico |

## 5. Gamificação (regras)

- XP padrão: mindfulness 20, reflexão 15, leitura 15, experimento 40, redução de comportamento de segurança 30, registro de aprendizado 20. Tudo editável no Perfil.
- **Nunca** há XP por "menos ansiedade" ou "menos medo", e **nunca** se perde XP. Nível alcançado não regride.
- Níveis exigem XP **e** experiências (ex.: Praticante pede 1 experimento e 3 práticas de mindfulness), nunca estados emocionais.
- Sem streaks: a evolução mostra "dias com prática nas últimas 4 semanas", apenas informativo. Existe a conquista **Recomeço**, por voltar depois de uma pausa.
- Regiões do mapa se abrem por exploração (ex.: o primeiro experimento abre as Montanhas da Coragem), e todas podem ser consultadas desde o início.

## 6. Escopo do MVP

Os 12 itens do pedido: dashboard, XP e níveis, seis atributos, missões, mindfulness, laboratório TCC, diário de autoestima e confiança, biblioteca, leitura, gráficos de evolução, mapa básico e persistência. Na v2 entram também: backend com login, conteúdo editável (/admin), tour guiado, PWA e importação do v1.

Para versões futuras: assistente reflexivo com IA, notificações, integrações, recursos sociais, contas multiusuário com backend.

## 7. Decisões técnicas (v2)

- **Monorepo pnpm** com `apps/web`, `apps/api` e `packages/shared`. As regras do jogo (`rules.ts`) são as mesmas no servidor (que concede XP) e no cliente (que mostra níveis, recomendações e mapa).
- **API separada (Hono)**: roda em Cloudflare Workers (`worker.ts`) e em Node (`node.ts`), sem mudar código. Banco e verificação de token são injetados em `createApp`, o que também permite testar com PGlite.
- **Postgres via Drizzle**: migrações SQL versionadas em `apps/api/drizzle`. A tabela `experiments` reúne previsão e observação (as entidades ExperimentPrediction e ExperimentObservation do esboço original), porque são sempre 1:1.
- **XP auditável**: toda concessão grava uma linha em `xp_transactions`. Total, níveis e pontos de atributo são sempre recalculados a partir delas. O nível alcançado fica em `profiles.max_level` e não regride.
- **Ações atômicas**: toda ação (qualquer pedido que não seja GET) roda numa transação. XP, conquistas, nível e itens ficam todos gravados ou nenhum; a chave da fila offline (`Idempotency-Key`) é gravada primeiro na mesma transação, então reenvios simultâneos não duplicam. Excluir a conta também é tudo ou nada.
- **Dados no aparelho**: a última cópia do estado (`desenvolva.cache`) e a fila offline (`desenvolva.fila`) guardam a conta dona e só valem para ela; são apagadas ao sair, ao excluir a conta e quando ninguém está conectado.
- **Limites diários** (fuso do usuário) evitam XP repetitivo: diário 3/dia, inventário 1/dia, leitura 2/dia, anotações 3/dia. A leitura de um conteúdo rende XP uma vez.
- **Auth**: o frontend usa Supabase Auth (Google e e-mail/senha). A API valida o JWT pelas chaves públicas (JWKS) do projeto, ou pelo segredo legado se `SUPABASE_JWT_SECRET` estiver definido.
- **Frontend estático** (Next.js `output: "export"`) com PWA (manifest + service worker que guarda só a casca, nunca dados).

## 8. Rotas da API (`/v1`)

| Método | Rota | O que faz |
|---|---|---|
| GET | `/content` | Conteúdo completo (público, cache de 60 s) |
| GET | `/state` | Estado completo do usuário |
| PATCH | `/me` | Preferências (nome, prioridades, frequência, dificuldade, XP, preferidas, fuso, onboarding, tour) |
| POST | `/me/reroll` | Troca as sugestões do dia |
| GET | `/export` | Exporta todos os dados em JSON |
| DELETE | `/me` | Exclui todos os dados (e o login, com a service role) |
| POST | `/import` | Importa o JSON do app v1 (idempotente) |
| POST | `/activities/:id/complete` | Conclui missão (nota, redução de segurança, repetir) |
| PUT/DELETE | `/quests/:id` | Aceita, adia ou remove missão |
| POST | `/experiments` | Planeja experimento |
| POST | `/experiments/complete` | Planeja e conclui de uma vez |
| POST | `/experiments/:id/result` | Registra o resultado |
| DELETE | `/experiments/:id` | Apaga experimento |
| POST | `/mindfulness` | Registra prática |
| POST | `/journal` | Registro no diário ou reflexão |
| POST/DELETE | `/inventory(/:id)` | Inventário de Valor |
| POST | `/reads/:id` | Marca lição ou conteúdo estoico como estudado |
| POST/PATCH/DELETE | `/books(/:id)` | Livros |
| POST | `/books/:id/logs` | Registro de leitura |
| POST | `/books/:id/notes` | Anotação, conceito favorito ou reflexão |
| GET | `/admin/content` | Lista conteúdo (admin) |
| PUT/DELETE | `/admin/content/:type/:id` | Cria, edita ou remove (admin) |
| POST | `/admin/content/reorder` | Reordena (admin) |

Toda ação que pode render XP responde `{ xp, achievements, levelUp }`.

## 9. Próximos passos sugeridos

- Assistente reflexivo com IA (fora do núcleo, sem diagnóstico nem prescrição).
- Lembretes opcionais e gentis (push via PWA).
- Testes end-to-end com Playwright no CI.
