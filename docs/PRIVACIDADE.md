# Privacidade

O que o Desenvolva guarda, por quê e como apagar. A página pública é `/privacidade/`.

## Dados

| Onde                   | O quê                                                                                       | Por quê                                           |
| ---------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Supabase Auth          | Nome e e-mail do Google                                                                     | Login                                             |
| Banco (`profiles`)     | id do login, versão e data do aceite, fuso horário                                          | Saber que a pessoa aceitou; dia local             |
| Banco (`goals`)        | Objetivos escolhidos                                                                        | Sugestões do Hoje                                 |
| Banco (`experiments`)  | Experiências, previsão/proteção, como foi e textos opcionais                                | Histórico e evolução                              |
| Banco (`milestones`)   | Marcos já ganhos                                                                            | Avisar uma vez só                                 |
| Banco (`usage_counts`) | Contadores por dia e evento (`onboarding-fim`, `experiencia-escolhida`, `como-foi`), sem id | Saber se o beta funciona, sem identificar ninguém |
| Aparelho               | Fila de registros feitos sem internet (`desenvolva.fila`), telas visitadas (service worker) | Funcionar sem conexão                             |

## Regras

- **Aceite explícito com versão** (`CONSENT_VERSION`): registros sobre emoções podem ser dados sensíveis (LGPD). Sem aceite, nada é gravado. Só maiores de 18 anos.
- **Logs sem conteúdo:** só rota, status e tipo de erro. Nunca corpo da requisição, texto de registro ou e-mail. Mensagens de erro nunca repetem o que a pessoa escreveu.
- **Banco fechado:** Data API do Supabase desligada e RLS negando acesso direto; só a API entra.
- **Cada consulta filtra pelo id do token**, nunca por um id vindo do navegador.
- **Exportar:** `GET /v1/me/export` devolve um JSON com tudo, sem o id de login.
- **Apagar conta:** `DELETE /v1/me` com `{ "confirm": "apagar" }` apaga primeiro o login no Supabase (com a chave de serviço `SUPABASE_SERVICE_ROLE_KEY`, só no Worker) e depois o perfil; o resto cai em cascata. Sair ou apagar limpa a fila do aparelho.
- **Sem anúncios, rastreadores ou IA lendo registros.** Nada vai para serviços além de Supabase e Cloudflare.
- **Criptografia:** HTTPS em trânsito e padrão do Supabase em repouso. Criptografia por campo fica para depois do beta.
