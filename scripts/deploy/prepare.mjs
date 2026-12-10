/* Prepara o deploy no Cloudflare, rodado pelo GitHub Actions (.github/workflows/deploy.yml).
   - descobre o subdomínio workers.dev da conta e calcula as URLs da API, do app e do admin;
   - cria (ou atualiza) o Hyperdrive "desenvolva-db" apontando para o Supabase, sem cache de consultas;
   - grava as variáveis e o binding do Hyperdrive em apps/api/wrangler.toml (só na cópia do CI, nada é commitado);
   - escreve as URLs em $GITHUB_OUTPUT.
   Variáveis: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, SUPABASE_DB_URL (Session pooler, porta 5432),
   SUPABASE_URL, ADMIN_EMAILS. */
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

const env = process.env;
for (const k of ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID", "SUPABASE_DB_URL", "SUPABASE_URL"]) {
  if (!env[k]) throw new Error(`Falta ${k}`);
}
const base = `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}`;

async function cf(path, init = {}) {
  const r = await fetch(base + path, { ...init, headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, "Content-Type": "application/json" } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok || body.success === false) {
    const msg = (body.errors ?? []).map(e => `${e.code}: ${e.message}`).join("; ") || r.status;
    throw new Error(`Cloudflare ${init.method ?? "GET"} ${path}: ${msg}`);
  }
  return body.result;
}

// 1. Subdomínio workers.dev
let sub;
try { sub = (await cf("/workers/subdomain")).subdomain; } catch (e) { sub = null; }
if (!sub) throw new Error("A conta Cloudflare ainda não tem subdomínio workers.dev. Abra Workers & Pages no painel uma vez e escolha um.");
const urls = {
  api: `https://desenvolva-api.${sub}.workers.dev`,
  web: `https://desenvolva.${sub}.workers.dev`,
  admin: `https://desenvolva-admin.${sub}.workers.dev`
};

// 2. Hyperdrive
const u = new URL(env.SUPABASE_DB_URL);
const config = {
  name: "desenvolva-db",
  origin: {
    scheme: "postgres",
    host: u.hostname,
    port: Number(u.port || 5432),
    database: decodeURIComponent(u.pathname.slice(1) || "postgres"),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password)
  },
  // Sem cache: o app lê logo depois de gravar, e cache deixaria a tela desatualizada.
  caching: { disabled: true }
};
const existing = (await cf("/hyperdrive/configs")).find(c => c.name === config.name);
const hd = existing
  ? await cf(`/hyperdrive/configs/${existing.id}`, { method: "PUT", body: JSON.stringify(config) })
  : await cf("/hyperdrive/configs", { method: "POST", body: JSON.stringify(config) });
console.log(`Hyperdrive ${existing ? "atualizado" : "criado"}: ${hd.id}`);

// 3. wrangler.toml da API (cópia do CI)
const file = "apps/api/wrangler.toml";
const vars = {
  WEB_ORIGIN: env.WEB_ORIGIN || `${urls.web},${urls.admin}`,
  SUPABASE_URL: env.SUPABASE_URL,
  ...(env.ADMIN_EMAILS ? { ADMIN_EMAILS: env.ADMIN_EMAILS } : {})
};
let toml = readFileSync(file, "utf8");
const varsBlock = "[vars]\n" + Object.entries(vars).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join("\n") + "\n";
toml = toml.replace(/\[vars\]\nWEB_ORIGIN = .*\n/, varsBlock);
if (!toml.includes(`WEB_ORIGIN = ${JSON.stringify(vars.WEB_ORIGIN)}`)) throw new Error("Não consegui ajustar [vars] no wrangler.toml");
toml += `\n[[hyperdrive]]\nbinding = "HYPERDRIVE"\nid = "${hd.id}"\n`;
writeFileSync(file, toml);

if (env.GITHUB_OUTPUT) {
  appendFileSync(env.GITHUB_OUTPUT, `api_url=${urls.api}\nweb_url=${urls.web}\nadmin_url=${urls.admin}\n`);
}
console.log(urls);
