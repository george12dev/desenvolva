# Publicar o login do Google

Hoje o login do Google está em **modo de teste**: só entram os e-mails cadastrados como usuários de teste.
Para outras pessoas entrarem, o app precisa estar **em produção** no Google Cloud. Tudo o que o Google pede
do lado do app já existe; o que falta é feito por você no painel do Google.

## O que o app já tem

| O Google pede | Onde está |
| --- | --- |
| Página inicial pública que explica o app | `/sobre/` |
| Política de privacidade no mesmo domínio | `/privacidade/` (com base legal da LGPD, dados sensíveis e formulário de contato) |
| Termos de uso | `/termos/` |
| E-mail de suporte | o seu e-mail da conta Google (o painel exige, mas ele **não aparece no app**) |
| Escopos | só `openid`, `email` e `profile`, que não são sensíveis: não precisam de revisão de acesso a dados |
| Prova de domínio (opcional) | variável `GOOGLE_SITE_VERIFICATION` coloca a meta tag do Search Console no app |

## Caminho 1: publicar agora (grátis, recomendado para o teste com 5 a 10 pessoas)

1. [console.cloud.google.com](https://console.cloud.google.com) → projeto do DESENVOLVA → **Google Auth Platform**.
2. **Branding**: nome `DESENVOLVA`, e-mail de suporte, e os links:
   - Página inicial: `https://desenvolva.georgefeitosajr12-dev.workers.dev/sobre/`
   - Política de privacidade: `https://desenvolva.georgefeitosajr12-dev.workers.dev/privacidade/`
   - Termos de uso: `https://desenvolva.georgefeitosajr12-dev.workers.dev/termos/`
   - Não envie logo: com logo, o Google exige a verificação da marca (Caminho 2).
3. **Data Access**: confira que só há `openid`, `.../auth/userinfo.email` e `.../auth/userinfo.profile`.
4. **Audience** → **Publish app** → confirme. O status muda de *Testing* para *In production*.
5. Teste com uma conta Google que não está na lista de teste: abra o app e toque em "Continuar com Google".

Resultado: qualquer pessoa entra. Na tela do Google aparece o endereço do Supabase
(`pkxuwmzbzmbtobqtqcmc.supabase.co`) no lugar do nome "DESENVOLVA", porque a marca não foi verificada.
Com esses três escopos não aparece o aviso de "app não verificado".

## Caminho 2: nome e logo na tela do Google (depois, se o teste der certo)

Para o Google mostrar "DESENVOLVA" e o logo, a marca precisa ser verificada, e para isso **todos** os domínios
do login precisam ser seus e verificados no Google Search Console, inclusive o do retorno do login.
Hoje o retorno é `supabase.co`, que não é seu, então este caminho pede:

1. Um domínio próprio (ex.: `desenvolva.app` ou `.com.br`, por volta de R$ 40 a R$ 100 por ano), apontado para a Cloudflare.
2. Domínio próprio também no login do Supabase (*Custom domain*, recurso de plano pago do Supabase).
3. Verificar o domínio no [Search Console](https://search.google.com/search-console). Se usar a verificação por
   meta tag, ponha o código (só o valor de `content`) na variável `GOOGLE_SITE_VERIFICATION` do GitHub
   (Settings → Secrets and variables → Actions → Variables) e rode o deploy.
4. **Branding** → logo 120x120 → **Verify branding**. A revisão automática leva minutos; a manual, 2 a 3 dias úteis.
   Depois de aprovada, publique a marca em até 7 dias.

Referências: [verificação de marca](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification),
[gerenciar a marca do app](https://support.google.com/cloud/answer/15549049).
