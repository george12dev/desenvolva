# DESENVOLVA — Arquitetura

*Uma jornada para viver com mais liberdade.*

Pergunta-guia de todas as decisões: **isto ajuda a viver com mais liberdade, ou só aumenta o automonitoramento?**

---

## 1. Arquitetura da informação

Quatro abas (barra inferior no celular, lateral no desktop), um sino e o Perfil:

| Seção | O que contém |
|---|---|
| **Hoje** (`/`) | *Meta de hoje*: checklist do dia (missão, pausa de atenção plena, ideia do dia e a conversa com o NPC da vez), estável no dia e que nunca volta atrás. Depois: "Mais uma tarefa" ou "Parar por hoje", sem culpa. Botão "Momento difícil?" (Kit de bolso + CVV 188). Após 3 dias sem prática, um cartão de recomeço com pausa de 2 min. Um só nível visível |
| **Mapa** (`/mapa/`) | Centro da jornada: NPCs guiam um passo por vez (Nina enquanto Aprendiz, depois o mestre da classe; Epicteto, Sêneca, Rui e Marco apresentam o resto), Diário de missões, regiões, níveis e conquistas. *Modo jogo* (mundo aberto, opcional, desligado por padrão) está **congelado**: fica como está, sem evoluir |
| **Praticar** | Faixa com Tarefas, Atenção plena, Autoestima (`/treinar/`), Laboratório (`/laboratorio/`, experimentos de TCC) e Ler (`/biblioteca/`: módulos, estoicos, livros) |
| **Personagem** (`/jornada/`) | Ficha (boneco, Aparência e Atributos em janela, Evolução) + abas Mochila, Kit de bolso (técnicas por momento: antes, na hora, depois) e Bestiário (monstrinhos = padrões de pensamento; cartas) |
| *Sino* (topo) | Notificações numa lista só (mentores, meta, missão, experimento, classe) e o estado do lembrete. Substituiu os "!" nas abas |
| *Perfil* e *Admin* | Perfil: nome, prioridades, lembretes, aparência, exportar JSON, falar com o responsável, sair, excluir conta. Admin (app separado, `apps/admin`): conteúdo, XP, importação do v1, mensagens, contagem de uso, galeria de sprites |

Páginas públicas: `/sobre/`, `/privacidade/` (com o formulário de contato) e `/termos/`. Na primeira entrada, aceite do uso de dados sensíveis (LGPD, versão em `CONSENT_VERSION`).

## 2. Fluxos principais

1. **Fazer o dia:** Hoje → Meta de hoje → item → instruções → "Concluir" → registro opcional de aprendizado → +XP → pergunta opcional "Algum destes monstrinhos apareceu?" (abre o registro de pensamento em 3 passos). Missões de NPC começam no Mapa (falar → aceitar → tarefas).
2. **Tarefa avulsa:** Praticar → Tarefas → tarefa sugerida → instruções → "Concluir" → registro opcional de aprendizado → +XP com microanimação. Alternativas sempre visíveis: *trocar sugestão* e *deixar para depois* (sem penalidade).
3. **Experimento (fluxo central):** Laboratório → Novo → situação → previsão → crença (0–100, opcional) → comportamentos de segurança → comportamento a experimentar → experimento gradual → salvar como *planejado* → depois: *registrar resultado* → fatos observados vs. interpretações → aprendizado → comparação previsão x resultado. XP por realizar e por refletir, nunca pelo resultado emocional.
4. **Atenção plena:** Praticar → prática → duração → timer com instruções que mudam com o tempo (com voz gravada, para praticar de olhos fechados) → encerrar quando quiser → registro opcional. Encerrar antes conta como prática.
5. **Autoestima:** Inventário de Valor (6 categorias) e diário com notas opcionais 0–10 de autoestima e confiança como *registro subjetivo*, sem XP ligado ao número.
6. **Leitura:** Praticar → Ler → livro → registrar páginas/capítulos → nota, conceito favorito ou reflexão ligada a uma atividade.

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

- XP padrão: mindfulness 20, reflexão 15, leitura 15, experimento 40, redução de comportamento de segurança 30, registro de aprendizado 20. Editável só no admin (mudar o próprio XP tiraria o sentido do número).
- **Nunca** há XP por "menos ansiedade" ou "menos medo", e **nunca** se perde XP. Nível alcançado não regride.
- Níveis exigem XP **e** experiências (ex.: Praticante pede 1 experimento e 3 práticas de mindfulness), nunca estados emocionais.
- Sem streaks: a evolução mostra "dias com prática nas últimas 4 semanas", apenas informativo. Existe a conquista **Recomeço**, por voltar depois de uma pausa.
- Regiões do mapa se abrem por exploração (ex.: o primeiro experimento abre as Montanhas da Coragem), e todas podem ser consultadas desde o início.

## 6. Escopo

Feito: o MVP (dashboard, XP e níveis, seis atributos, missões, mindfulness com voz gravada, laboratório TCC, autoestima, biblioteca e leitura, evolução, mapa), a v2 (API com login, admin, tour, PWA, importação do v1), o RPG (classes, Kit de bolso, Bestiário, Mochila, chefes, mentores e NPCs), lembretes por push e a preparação para outras pessoas (LGPD, contato, termos, contagem anônima de uso).

Congelado (fica como está, sem evoluir): modo jogo e mundo aberto. Fora de escopo: ranking, social, streaks e novos sistemas de RPG.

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
- **Estado numa ida ao banco**: `loadState` (`services/game.ts`) busca perfil, personagem e as 20 tabelas do usuário numa única consulta (um `json_agg` por tabela) e converte as linhas com as colunas do próprio esquema (`rowsFromJson`). Uma ação carrega o estado antes e depois (2 consultas de estado) e **devolve o estado novo** em `state`; o app usa direto, sem pedir `/v1/state` de novo.
- **API em módulos**: `app.ts` só tem o que vale para todas as rotas (Server-Timing e log, CORS, erros, banco por pedido, login, limite, transação das ações). As rotas ficam em `src/routes/` por assunto (`public`, `me`, `rpg`, `practice`, `push`, `admin`) e o que compartilham em `routes/kit.ts`.
- **Lembretes sem fila externa**: o cron do Workers (a cada 15 min) filtra em memória quem está no horário e atende em lotes de 8 em paralelo (`Promise.allSettled`, até 4 conexões): uma falha não para as outras. Cada pessoa é marcada antes do envio, então nada se repete no ciclo seguinte. Se um dia não couber num cron, o próximo passo é dividir por faixa de horário, ainda sem fila.
- **Conteúdo**: cache em memória por isolate, conferido no banco no máximo a cada 5 s (versão = última alteração + quantidade); `/v1/content` responde com ETag.
- **Qualidade**: `pnpm typecheck`, `pnpm lint` (ESLint + typescript-eslint na API, no shared e nos scripts), `pnpm test` (Vitest; a API testa com PGlite) e e2e com Playwright (+ axe). Tudo no CI; o deploy só roda depois do CI verde na `main`.

## 8. Rotas da API (`/v1`)

| Método | Rota | O que faz |
|---|---|---|
| GET | `/health`, `/health/db` | API no ar; `/health/db` confere o banco e diz o tempo (`dbMs`) |
| GET | `/content` | Conteúdo completo (público, ETag) |
| POST | `/client-errors`, `/usage`, `/contact` | Sem login: erros do navegador, contagem anônima de uso (dia, evento, quantidade), "Falar com o responsável" |
| GET | `/state` | Estado completo do usuário |
| PATCH | `/me` | Preferências (nome, prioridades, frequência, dificuldade, preferidas, fuso, onboarding, tour, lembrete) |
| POST | `/me/consent` | Aceite do uso de dados sensíveis |
| POST | `/me/reroll` | Troca as sugestões do dia |
| GET | `/export` | Exporta todos os dados em JSON |
| DELETE | `/me` | Exclui todos os dados (e o login, com a service role) |
| POST | `/import` | Importa o JSON do app v1 (idempotente) |
| POST | `/activities/:id/complete` | Conclui missão (nota, redução de segurança, repetir) |
| PUT/DELETE | `/quests/:id` | Aceita, adia ou remove missão |
| POST | `/experiments`, `/experiments/complete`, `/experiments/:id/result` | Planeja; planeja e conclui; registra o resultado |
| DELETE | `/experiments/:id` | Apaga experimento |
| POST | `/mindfulness`, `/journal`, `/reads/:id` | Prática, diário/reflexão, conteúdo estudado |
| POST/DELETE | `/inventory(/:id)` | Inventário de Valor |
| POST/PATCH/DELETE | `/books(/:id)`; POST `/books/:id/logs`, `/books/:id/notes` | Livros, registros de leitura e anotações |
| POST | `/rpg/class`, `/rpg/class/repick`, `/rpg/skills/:id` | Classe, reescolha (7 dias), habilidade |
| POST/DELETE | `/rpg/thoughts(/:id)`; PUT `/rpg/cards/:monsterId` | Registrar pensamento; carta do monstro |
| PUT | `/rpg/equipment`, `/rpg/sockets` | Equipar; encaixar cartas (sem tela desde o RPG enxuto; ficam por compatibilidade) |
| POST/DELETE | `/rpg/bosses(/:id)`; POST `/rpg/bosses/:id/steps/:i` | Chefes (situações reais) e degraus |
| POST | `/rpg/quests/:mentorId` | Aceita a missão de um mentor |
| GET/PUT/DELETE | `/push/key`, `/push`; POST `/push/test`, `/reminder/rest` | Notificações e "parar por hoje" |
| GET/PUT/DELETE/POST | `/admin/content…`, `/admin/messages…`, `/admin/usage` | Admin: conteúdo, mensagens, uso |

Toda ação que pode render XP responde `{ xp, achievements, levelUp, rpg, state }`. Ações vindas da fila offline levam `X-Client-Time` e `Idempotency-Key`.

## 9. Operação e observabilidade

- **Server-Timing** (`app;dur=ms`) em toda resposta: dá para ver o tempo de cada pedido no DevTools.
- **Logs** (Workers Logs, `[observability]` no `wrangler.toml`): o Cloudflare já registra cada chamada; a API acrescenta uma linha JSON só para pedidos lentos (≥ 1,5 s) ou com erro 5xx, com o padrão da rota (`/v1/books/:id`), nunca ids nem dados da pessoa. O cron registra `{"msg":"lembretes","checked","due","sent","failed","ms"}`.
- **Erros**: API, app e admin mandam erros para o log e, se `SENTRY_DSN` estiver definido, para o Sentry (rota e `CF-Ray` junto, para achar a chamada). Falhas de lembrete também.
- **Saúde**: `/health` (deploy) e `/health/db` (banco e tempo de resposta).

## 10. Próximos passos sugeridos

- Assistente reflexivo com IA (fora do núcleo, sem diagnóstico nem prescrição); o motor do próximo passo já reserva `extraScore` para isso.
- Lint também no app e no admin (precisa das regras de React/Next).
- Se o número de pessoas crescer muito: estado por partes (só o que a tela usa) e lembretes por faixa de horário.
