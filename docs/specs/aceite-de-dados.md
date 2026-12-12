# Aceite de dados sensíveis (LGPD)

> Status: feita · Data: 2026-12-12 · PR: #48

## Por quê
Para outras pessoas usarem, o app precisa pedir consentimento para guardar dados de saúde emocional.

## O que muda
- Na primeira entrada, tela de aceite antes de qualquer coisa (`profiles.consent_at` e `consent_version`).
- Páginas públicas `/privacidade/` e `/termos/`; formulário "Falar com o responsável" (sem e-mail exposto).

## Regras
- Mudou o texto do aceite? Subir `CONSENT_VERSION` em `packages/shared/src/launch.ts`: todos aceitam de novo.
- Exportar e excluir conta continuam disponíveis no Perfil.

## Fora de escopo
- E-mail de contato público (George não quer).

## Pronto quando
- [x] Sem aceite, nenhuma tela do app abre.
