import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { enter, suggestedMission, xpOnHome } from "./helpers";

test("Início mostra o checklist do dia e 5 abas", async ({ page }) => {
  await enter(page);
  await expect(page.getByText("Meta de hoje", { exact: true })).toBeVisible();
  await expect(page.locator(".next.day .daylist li")).toHaveCount(4);
  // a conversa com o NPC é um item da meta (e o aviso abaixo não repete a mesma coisa)
  await expect(page.locator('.daylist li[data-kind="npc"]')).toContainText("Instrutora Nina");
  await expect(page.getByTestId("guide-pointer")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^(Começar|Continuar|Registrar agora|Ver o degrau)$/ })).toBeVisible();
  // o porquê, a técnica e a recompensa ficam em "Detalhes": à vista só título, tempo e botão
  await expect(page.getByTestId("next-why").first()).toBeHidden();
  await page.locator('.daylist li[data-kind="mission"]').getByText("Detalhes").click();
  await expect(page.getByTestId("next-why")).not.toBeEmpty();
  await expect(page.getByTestId("next-why")).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link");
  await expect(nav).toHaveText(["Hoje", "Trilhas", "Praticar", "Personagem"]);
  // sem barra de janelas por cima das páginas: um caminho para cada coisa
  await expect(page.getByRole("navigation", { name: "Janelas do personagem" })).toHaveCount(0);
  await expect(page.getByText("Atividades recentes")).toBeHidden();
  await page.getByText("Ver mais").click();
  await expect(page.getByText("Atividades recentes")).toBeVisible();
});

test("a meta de hoje diz qual habilidade cada item treina e quando usar", async ({ page }) => {
  await enter(page);
  await page.locator(".next.day").getByText("Detalhes").first().click();
  const hint = page.locator(".next.day").getByTestId("skill-hint").first();
  await expect(hint).toContainText(/Do Kit de bolso: .+, use quando/);
  await hint.click();
  const dlg = page.getByRole("dialog");
  await expect(dlg.getByTestId("when-to-use")).toContainText("Exemplo:");
  await expect(dlg.getByRole("button", { name: "Praticar agora" })).toBeVisible();
});

test("notificações: o sino junta o que está esperando, numa lista só, e leva até lá", async ({ page }) => {
  await enter(page);
  const nav = page.getByRole("navigation", { name: "Navegação principal" });
  // nenhuma aba tem "!" agora
  await expect(nav.locator(".hot-mark")).toHaveCount(0);
  // em Hoje, a meta de hoje não precisa de aviso
  await page.getByRole("button", { name: /^Notificações/ }).click();
  await expect(page.getByRole("dialog")).not.toContainText("A meta de hoje está esperando");
  await expect(page.getByRole("dialog")).toContainText("Lembrete no celular");
  await page.keyboard.press("Escape");
  await nav.getByRole("link", { name: /Praticar/ }).click();
  // a conversa da Nina (e, se o dia ainda não começou, a meta de hoje) estão na lista; cada linha leva até lá
  await page.getByRole("button", { name: "Notificações: há algo esperando por você" }).click();
  await page.getByRole("dialog").getByRole("link", { name: /Instrutora Nina quer falar com você/ }).click();
  await expect(page).toHaveURL(/\/mapa\/$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("concluir a missão sugerida concede XP", async ({ page }) => {
  await enter(page);
  const before = await xpOnHome(page);
  await (await suggestedMission(page)).click();
  await page.getByRole("dialog").getByRole("button", { name: /Concluir/ }).click();
  await page.getByRole("button", { name: "Registrar participação" }).click();
  await expect(page.locator(".toast")).toContainText("XP");
  await expect.poll(() => xpOnHome(page)).toBeGreaterThan(before);
});

test("checklist do dia: a missão se marca sozinha, depois mais uma ou parar por hoje", async ({ page }) => {
  await enter(page);
  await (await suggestedMission(page)).click();
  await page.getByRole("dialog").getByRole("button", { name: /Concluir/ }).click();
  await page.getByRole("button", { name: "Registrar participação" }).click();
  await expect(page.locator(".toast")).toContainText("XP");
  const day = page.locator(".next.day");
  await expect(day.locator('li[data-kind="mission"]')).toHaveClass(/done/);
  await page.getByRole("button", { name: "Nenhum", exact: true }).click(); // pergunta dos monstrinhos: um toque pula
  await page.getByRole("button", { name: "Parar por hoje" }).click();
  await expect(day).toContainText("Dia encerrado");
  await page.reload();
  await expect(page.locator(".next.day")).toContainText("Dia encerrado");
  await page.getByRole("button", { name: "Mudei de ideia, quero continuar" }).click();
  await expect(page.getByText("Mais uma, se quiser")).toBeVisible();
  await expect(page.locator(".next[data-kind]")).toBeVisible();
});

test("ao concluir, pergunta se algum monstrinho apareceu e abre o registro dele", async ({ page }) => {
  await enter(page);
  await (await suggestedMission(page)).click();
  await page.getByRole("dialog").getByRole("button", { name: /Concluir/ }).click();
  await page.getByRole("button", { name: "Registrar participação" }).click();
  const dlg = page.getByRole("dialog");
  await expect(dlg.getByRole("heading", { name: "Algum destes monstrinhos apareceu?" })).toBeVisible();
  await expect(dlg.getByRole("group", { name: "Monstros que podem ter aparecido" }).getByRole("button")).toHaveCount(3);
  await dlg.getByRole("button", { name: "Outro pensamento" }).click();
  // registro livre: começa pelo texto, sem grade de monstros; o texto sugere o Holofote
  await expect(dlg.getByRole("heading", { name: "O que passou na sua cabeça?" })).toBeVisible();
  await expect(dlg.getByRole("group", { name: "Monstros", exact: true })).toBeHidden();
  await dlg.getByLabel(/Do jeito que veio/).fill("Todo mundo está olhando pra mim");
  await dlg.getByTestId("thought-suggest").getByRole("button", { name: /Holofote/ }).click();
  await expect(dlg.getByTestId("thought-monster")).toContainText("Holofote");
  await expect(dlg.getByRole("region", { name: "Passo 1: O pensamento" })).toBeVisible();
  await page.keyboard.press("Escape");
  // "não perguntar mais" desliga, e o Perfil liga de novo
  await page.goto("/");
  await (await suggestedMission(page)).click();
  await page.getByRole("dialog").getByRole("button", { name: /Concluir/ }).click();
  await page.getByRole("button", { name: "Registrar participação" }).click();
  await dlg.getByRole("button", { name: "Não perguntar mais" }).click();
  await expect(dlg).toHaveCount(0);
  await page.goto("/perfil/");
  const sw = page.getByRole("switch", { name: "Perguntar sobre monstrinhos ao concluir" });
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "true");
});

test("dá para marcar todas as áreas em destaque", async ({ page }) => {
  await enter(page);
  await page.goto("/perfil/");
  const chips = page.locator(".chips").first().getByRole("button");
  await expect(chips).toHaveCount(10); // 6 habilidades + 4 áreas novas
  const n = 10;
  for (let i = 0; i < n; i++) if ((await chips.nth(i).getAttribute("aria-pressed")) !== "true") await chips.nth(i).click();
  for (let i = 0; i < n; i++) await expect(chips.nth(i)).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  for (let i = 0; i < n; i++) await expect(chips.nth(i)).toHaveAttribute("aria-pressed", "true");
});

test("sem internet, a ação fica na fila e é enviada quando a conexão volta", async ({ page, context }) => {
  await enter(page);
  const before = await xpOnHome(page);
  const mission = await suggestedMission(page);
  await context.route("http://localhost:8787/**", r => r.abort("internetdisconnected"));
  await mission.click();
  await page.getByRole("dialog").getByRole("button", { name: /Concluir/ }).click();
  await page.getByRole("button", { name: "Registrar participação" }).click();
  await expect(page.locator(".toast")).toContainText("Guardado neste aparelho");
  await expect(page.locator(".banner.soft")).toContainText("aguarda envio");
  await context.unroute("http://localhost:8787/**");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.locator(".toast")).toContainText("enviado");
  await expect(page.locator(".banner.soft")).toHaveCount(0);
  await expect.poll(() => xpOnHome(page)).toBeGreaterThan(before);
});

test("dados deste aparelho são da conta: ações de outra conta não são enviadas e Sair apaga tudo", async ({ page }) => {
  await enter(page);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("desenvolva.cache") || "{}").uid)).toBe("local");
  // uma ação de outra conta deixada na fila deste aparelho nunca vai para a conta atual
  await page.evaluate(() => localStorage.setItem("desenvolva.fila", JSON.stringify([{ key: "x1", path: "/inventory", method: "POST", body: { category: "qualidades", text: "de outra conta" }, ts: Date.now(), uid: "outra-conta" }])));
  await page.reload();
  await expect(page.getByRole("navigation", { name: "Navegação principal" })).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => page.evaluate(() => localStorage.getItem("desenvolva.fila"))).toBe("[]");
  await expect(page.locator(".banner.soft")).toHaveCount(0);
  await page.goto("/perfil/");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar\/$/);
  expect(await page.evaluate(() => [localStorage.getItem("desenvolva.cache"), localStorage.getItem("desenvolva.fila")])).toEqual([null, null]);
});

test("personagem aparece no Início e na Jornada, e o RPG discreto esconde tudo", async ({ page }) => {
  await enter(page);
  // um só nível visível no Início: "Nível N"; o nível de classe fica na ficha
  await expect(page.locator(".charstrip")).toContainText(/Nível \d+/);
  await expect(page.locator(".charstrip")).toContainText("Aprendiz");
  await expect(page.locator(".charstrip")).not.toContainText(/Nível de Aprendiz/);
  await page.goto("/evolucao/?tab=jornada"); // endereço antigo: vai para a Jornada
  await expect(page).toHaveURL(/\/jornada\//);
  await expect(page.getByRole("heading", { name: "Aprendiz" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Personagem: Aprendiz" }).first()).toBeVisible();
  await page.goto("/perfil/");
  const sw = page.getByRole("switch", { name: "RPG discreto" });
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await page.goto("/");
  await expect(page.locator(".charstrip")).toHaveCount(0);
  await expect(page.locator(".lvstrip")).toBeVisible();
  await page.goto("/perfil/");
  await page.getByRole("switch", { name: "RPG discreto" }).click();
  await expect(page.getByRole("switch", { name: "RPG discreto" })).toHaveAttribute("aria-checked", "false");
});

test("Kit de bolso: uma pergunta, poucas respostas, 1 técnica e o resto recolhido", async ({ page }) => {
  await enter(page);
  await page.getByTestId("kit-button").click(); // do Início, mesmo sem janelas
  const dlg = page.getByRole("dialog");
  await expect(dlg.getByRole("heading", { name: "Kit de bolso" })).toBeVisible();
  await expect(dlg.getByRole("heading", { name: "O que está acontecendo agora?" })).toBeVisible();
  // só a pergunta: 5 respostas + "Outra coisa" fechada; o resto não aparece
  await expect(dlg.getByTestId("kit-now").locator("button[data-now]")).toHaveCount(5);
  await expect(dlg.getByTestId("kit-all")).not.toHaveAttribute("open", "");
  await expect(dlg.getByRole("button", { name: "Respirar" })).toBeHidden();
  // uma resposta leva a 1 técnica com "Fazer agora"; as outras ficam recolhidas
  await dlg.getByRole("button", { name: /Meu coração disparou/ }).click();
  const ans = dlg.getByTestId("kit-now-answer");
  await expect(ans.getByRole("heading", { name: "Respiração Âncora" })).toBeVisible();
  await expect(ans).toContainText("Atenção plena"); // área da lista única
  await expect(ans.getByRole("button", { name: "Fazer agora" })).toBeVisible();
  await expect(ans.locator("[data-skill]").first()).toBeHidden();
  await ans.getByText("Ver outras técnicas e frases").click();
  await expect(ans.getByText("Posso sentir isso e continuar.").first()).toBeVisible();
  await ans.getByRole("button", { name: "Voltar" }).click();
  // a resposta usada sobe e ganha "você usa mais"
  await expect(dlg.getByTestId("kit-now").locator("button[data-now]").first()).toHaveAttribute("data-now", "disparou");
  await expect(dlg.getByText("você usa mais")).toBeVisible();
  // "Outra coisa" guarda tudo o que já existia, recolhido
  await dlg.getByTestId("kit-all").locator("summary").first().click();
  await expect(dlg.getByRole("button", { name: "Respirar" })).toBeVisible();
  await expect(dlg.locator("details.kitrow[name=kit][open]")).toHaveCount(0);
  await dlg.locator("[data-situation=corpo] > summary").click();
  await expect(dlg.getByText("Posso sentir isso e continuar.").first()).toBeVisible();
  // abrir outro fecha o anterior
  await dlg.getByText("Na hora: a ansiedade subiu").click();
  await expect(dlg.locator("details.kitrow[name=kit][open]")).toHaveCount(1);
  await dlg.getByRole("button", { name: /Varredura Corporal/ }).click();
  await expect(dlg.getByRole("heading", { name: "Varredura Corporal" })).toBeVisible();
  await expect(dlg.getByTestId("when-to-use")).toBeVisible();
  await expect(dlg.getByRole("button", { name: /Desbloquear|ponto/ })).toHaveCount(0);
  await expect(dlg.getByRole("button", { name: "Praticar agora" })).toBeVisible();
  await expect(dlg.getByTestId("more-examples").locator("li")).toHaveCount(2);
  // caminho "Estou remoendo": uma das respostas da pergunta, 3 passos um por vez
  await page.keyboard.press("Escape");
  await page.getByTestId("kit-button").click();
  await dlg.getByRole("button", { name: /Não paro de pensar numa coisa/ }).click();
  await expect(dlg).toContainText("Passo 1 de 3");
  await expect(dlg.getByRole("button", { name: "Próximo" })).toBeDisabled();
  await dlg.getByRole("button", { name: /Algo que pode acontecer/ }).click();
  await expect(dlg.getByTestId("rumination-topic")).toContainText("Posso sentir medo e seguir mesmo assim.");
  await dlg.getByRole("button", { name: "Próximo" }).click();
  await expect(dlg).toContainText("Passo 2 de 3");
  await dlg.getByRole("button", { name: "Pular" }).click();
  await expect(dlg).toContainText("Passo 3 de 3");
  await dlg.getByRole("button", { name: /Mudar de atividade/ }).click();
  await expect(dlg.getByTestId("rumination-switch").locator("li")).toHaveCount(5);
  await dlg.getByRole("button", { name: /Escrever em uma frase/ }).click();
  await expect(dlg.getByTestId("thought-monster")).toContainText("Remoedor");
  await page.goto("/jornada/?win=habilidades"); // endereço antigo: vai para Personagem › Kit de bolso
  await expect(page).toHaveURL(/tab=kit/);
  await expect(page.getByTestId("pocket-kit")).toBeVisible();
  await page.getByTestId("kit-all").locator("summary").first().click();
  await page.getByRole("button", { name: "Um pensamento apareceu" }).click();
  await expect(page.getByRole("dialog")).toContainText("O que passou na sua cabeça?");
  await page.keyboard.press("Escape");
  // destaque: o Kit abre do topo de qualquer página
  await page.goto("/treinar/");
  await page.getByTestId("kit-top").click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Kit de bolso" })).toBeVisible();
});

test("registrar pensamento vence o monstro e dá a carta", async ({ page }) => {
  await enter(page);
  await page.goto("/treinar/?tab=laboratorio"); // endereço antigo: vai para o Laboratório
  await expect(page).toHaveURL(/\/laboratorio\//);
  await page.getByRole("button", { name: "Registrar pensamento" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByText("Ver todos os padrões").click();
  await dlg.getByRole("button", { name: /Remoedor/ }).click();
  // resposta numa frase só; o começo "Fiz mesmo assim" é opcional e não vai para a carta
  await expect(dlg.getByRole("radio")).toHaveCount(0);
  await dlg.getByLabel(/O que você diria a um amigo/).fill("Mandei a mensagem e fui dormir sem reler.");
  await dlg.getByRole("button", { name: "Fiz mesmo assim" }).click();
  await expect(dlg.getByLabel(/O que você diria a um amigo/)).toHaveValue("Fiz mesmo assim: Mandei a mensagem e fui dormir sem reler.");
  await dlg.getByRole("button", { name: "Registrar" }).click();
  await expect(page.locator(".toast")).toContainText(/Remoedor/);
  await page.goto("/jornada/?tab=bestiario");
  await page.getByRole("button", { name: /Remoedor/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Mandei a mensagem"); // na carta (ou entre as respostas, se a carta já existia)
  await expect(page.getByRole("dialog")).toContainText("Efeito da carta");
});

test("chefe: escolher uma situação real e enfrentar o primeiro degrau; trilhas no lugar das missões de mentor", async ({ page }) => {
  await enter(page);
  await page.goto("/evolucao/?tab=personagem&win=missoes"); // endereço antigo: vai para o Mapa
  await expect(page).toHaveURL(/\/mapa\//);
  await expect(page.getByRole("heading", { name: "Chefes" })).toBeVisible();
  await page.getByRole("button", { name: "Escolher um chefe" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByRole("radio", { name: "Jardim da Autovalorização" }).click();
  const title = `Aceitar elogio ${Date.now()}`;
  await dlg.getByLabel("A situação (o chefe)").fill(title);
  await dlg.getByRole("button", { name: "Escolher este chefe" }).click();
  await expect(page.locator(".toast")).toContainText("Chefe escolhido");
  await page.getByRole("button", { name: new RegExp(title) }).click();
  await expect(dlg).toContainText("Faltam 3 de 3 degraus");
  await expect(dlg).toContainText("Enfrentar este degrau"); // o degrau atual em destaque
  await expect(dlg).toContainText("Ao vencer o chefe");
  await expect(dlg).toContainText("Costumam aparecer perto dele");
  await dlg.getByRole("button", { name: /Notar quando eu desvio/ }).click();
  await dlg.getByLabel("O que você previa que ia acontecer?").fill("Vou parecer arrogante");
  await dlg.getByRole("button", { name: "Registrar o degrau" }).click();
  await expect(page.locator(".toast").first()).toContainText("Degrau enfrentado");
  await page.getByRole("button", { name: "Nenhum", exact: true }).click();
  await page.getByRole("button", { name: new RegExp(title) }).click();
  await expect(dlg).toContainText("Faltam 2 de 3 degraus");
  await page.keyboard.press("Escape");
  // missões novas de mentores de região viraram trilhas (docs/specs/trilhas.md): o Mapa mostra as trilhas, não o Sêneca
  await expect(page.locator("#trilhas").getByRole("heading", { name: "Trilhas" })).toBeVisible();
  await expect(page.locator('[data-trail-item="ser-mais-gentil-comigo"]')).toBeVisible();
  await expect(page.locator("#mentores ~ .list").first().getByRole("button", { name: /Sêneca/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Escolha de classe" })).toBeVisible();
});

test("personagem: duas abas (Kit de bolso e Bestiário), sem Mochila; Trilhas na barra", async ({ page }) => {
  await enter(page);
  await (await suggestedMission(page)).click();
  await page.getByRole("dialog").getByRole("button", { name: /Concluir/ }).click();
  await page.getByRole("button", { name: "Registrar participação" }).click();
  await expect(page.locator(".toast")).toContainText("XP");
  // a pergunta dos monstrinhos pode aparecer depois de concluir: um toque pula
  const none = page.getByRole("button", { name: "Nenhum", exact: true });
  if (await none.waitFor({ state: "visible", timeout: 4000 }).then(() => true, () => false)) await none.click();
  await page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: /Personagem/ }).click();
  await expect(page.getByRole("tab", { name: "Kit de bolso", selected: true })).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(2);
  await expect(page.getByRole("tab", { name: "Mochila" })).toHaveCount(0);
  // a primeira peça é ganha com o primeiro passo e veste sozinha: sem tela de equipar
  await page.getByRole("button", { name: /Bastão de Aprendiz/ }).first().click();
  await expect(page.getByRole("dialog")).toContainText("Já está no visual do seu personagem");
  await expect(page.getByRole("dialog").getByRole("button", { name: "Equipar" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByText(/Nível de Aprendiz/)).toHaveCount(0); // um só nível na ficha
  await expect(page.getByTestId("pocket-kit")).toBeVisible();
  await page.getByRole("tab", { name: "Bestiário" }).click();
  await expect(page.getByRole("button", { name: "Registrar um pensamento" })).toBeVisible();
  await page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: /Trilhas/ }).click();
  await expect(page.getByRole("heading", { name: "Mentores" })).toBeVisible();
  await page.goto("/jornada/?tab=ficha&win=equipamento"); // endereço antigo de Equipar: vai para o Personagem
  await expect(page).toHaveURL(/\/jornada\/$/);
  await expect(page.getByRole("tab", { name: "Kit de bolso", selected: true })).toBeVisible();
});

test("Campo de Treino aparece para todos, com a Fita de Aprendiz no fim", async ({ page }) => {
  await enter(page);
  await page.goto("/jornada/?tab=missoes");
  await page.getByRole("button", { name: /^Instrutora Nina/ }).first().click(); // atalho da cena 2.5D do Campo de Treino
  await expect(page.getByRole("dialog")).toContainText("Instrutora Nina");
  await page.getByRole("dialog").getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ver todas as tarefas" }).click();
  await expect(page.getByRole("dialog")).toContainText("Fita de Aprendiz");
  await page.keyboard.press("Escape");
  await page.goto("/jornada/?tab=bestiario");
  await expect(page.getByRole("button", { name: /Termômetro/ })).toBeVisible();
  await page.getByRole("button", { name: "Registrar um pensamento" }).click();
  await expect(page.getByRole("dialog")).toContainText("O que passou na sua cabeça?");
});

test("guia pelos NPCs: a meta de hoje traz a Nina, ela oferece a missão e o diário mostra a tarefa", async ({ page }) => {
  await enter(page);
  const item = page.locator('.daylist li[data-kind="npc"]');
  await expect(item).toContainText("Fale com Instrutora Nina");
  await item.getByRole("button", { name: "Falar" }).click();
  const dlg = page.getByRole("dialog");
  await expect(dlg).toContainText("Boas-vindas ao Campo de Treino");
  await dlg.getByRole("button", { name: "Continuar" }).click();
  await dlg.getByRole("button", { name: "Aceitar a missão" }).click();
  await expect(page.locator(".toast")).toContainText("Missão de Instrutora Nina aceita");
  // o Campo de Treino conta o que já foi feito antes de aceitar: a tarefa de agora depende dos testes anteriores
  await expect(dlg).toContainText(/Tarefa \d de 3: /);
  await page.keyboard.press("Escape");
  // aceitar já conta na meta de hoje; a tarefa seguinte aparece como extra, sem cobrança
  await expect(item).toHaveClass(/done/);
  await expect(page.getByTestId("guide-pointer")).toContainText("Tarefa de Instrutora Nina: ");
  await page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: /Trilhas/ }).click();
  await expect(page.getByTestId("guide-card")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Suas missões" })).toBeVisible();
  await expect(page.locator(".quest", { hasText: "Instrutora Nina" })).toBeVisible();
});

test("abas funcionam pelo teclado e folhas devolvem o foco", async ({ page }) => {
  await enter(page);
  await page.goto("/biblioteca/");
  await page.locator("#tab-conteudos").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#tab-estoicismo")).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("Estoicismo aqui não é engolir emoções");
  await page.goto("/");
  const start = await suggestedMission(page);
  await start.focus(); await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(start).toBeFocused();
});

test("galeria da arte: classes e monstros animados em 8 direções (só administração)", async ({ page }) => {
  await enter(page); // o usuário do modo local é administrador
  await page.goto("/arte/");
  await expect(page.getByRole("heading", { name: "Arte do jogo" })).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole("img", { name: "Personagem: Aprendiz" }).first()).toBeVisible();
  await expect(page.getByRole("img", { name: "Monstro: Holofote" })).toHaveCount(13);
});

for (const path of ["/", "/treinar/", "/treinar/?tab=mindfulness", "/treinar/?tab=autoestima", "/laboratorio/", "/mapa/", "/jornada/", "/jornada/?tab=kit", "/jornada/?tab=bestiario", "/biblioteca/", "/evolucao/", "/perfil/"]) {
  test(`acessibilidade sem violações: ${path}`, async ({ page }) => {
    await enter(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"]).analyze();
    expect(r.violations.map(v => `${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
  });
}

test("abrir e tocar no app não mexe no áudio (a música de outro app continua); só a prática guiada destrava o som", async ({ page }) => {
  await page.addInitScript(() => {
    const calls: string[] = [];
    Object.assign(window, { __audio: calls });
    HTMLMediaElement.prototype.play = function () { calls.push("play"); return Promise.resolve(); };
    const AC = window.AudioContext;
    if (AC) window.AudioContext = class extends AC { constructor(o?: AudioContextOptions) { super(o); calls.push("AudioContext"); } };
    if ("speechSynthesis" in window) {
      const speak = window.speechSynthesis.speak.bind(window.speechSynthesis);
      window.speechSynthesis.speak = (u: SpeechSynthesisUtterance) => { calls.push("speak"); speak(u); };
    }
  });
  const calls = () => page.evaluate(() => (window as unknown as { __audio: string[] }).__audio.join(","));
  await enter(page);
  await page.locator("body").click({ position: { x: 5, y: 200 } });
  await page.goto("/jornada/?win=habilidades");
  await page.locator("body").click({ position: { x: 5, y: 200 } });
  await page.getByTestId("kit-all").locator("summary").first().click(); // atalhos ficam em "Outra coisa"
  expect(await calls()).toBe("");
  await page.getByRole("button", { name: "Respirar" }).click();
  await expect.poll(calls).toContain("play");
});

test("mindfulness: voz guiada toca os áudios gravados com pausas, usa a voz do aparelho só como reserva e avisa o fim", async ({ page }) => {
  // Player falso: guarda qual áudio tocou e "termina" em 300 ms (ou dá erro se o arquivo não carregar).
  // A fala do navegador também é falsa, para ver quando a reserva entra.
  await page.addInitScript(() => {
    const played: string[] = [], said: string[] = [];
    Object.assign(window, { __played: played, __said: said });
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      const src = this.src;
      if (src.startsWith("data:")) return Promise.resolve();
      played.push(src.replace(/^.*\/voz\//, ""));
      fetch(src).then(r => r.ok ? setTimeout(() => this.dispatchEvent(new Event("ended")), 300) : this.dispatchEvent(new Event("error")),
        () => this.dispatchEvent(new Event("error")));
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {};
    class U { text: string; lang = ""; voice: unknown = null; rate = 1; onend: (() => void) | null = null; onerror: (() => void) | null = null; constructor(t: string) { this.text = t; } }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: U, configurable: true });
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
      speak: (u: U) => { if (u.text) { said.push(u.text); setTimeout(() => u.onend?.(), 300); } },
      cancel: () => {}, getVoices: () => [{ name: "Luciana", lang: "pt-BR", localService: true }], addEventListener: () => {}, removeEventListener: () => {},
    } });
  });
  // Um áudio que não carrega: essa frase sai pela voz do aparelho.
  await page.route("**/voz/aoede/486b49b5.mp3", r => r.fulfill({ status: 404, body: "" }));
  await page.clock.install();
  await enter(page);
  await page.goto("/jornada/?win=habilidades");
  await page.getByTestId("kit-all").locator("summary").first().click(); // atalhos ficam em "Outra coisa"
  await page.getByRole("button", { name: "Respirar" }).click();
  const played = () => page.evaluate(() => (window as unknown as { __played: string[] }).__played.join(" | "));
  const said = () => page.evaluate(() => (window as unknown as { __said: string[] }).__said.join(" | "));
  await expect(page.getByText("Voz: Aoede")).toBeVisible();
  await page.clock.runFor(2000);
  await expect.poll(played).toContain("aoede/d6b5fc57.mp3"); // "Vamos começar."
  // frase por frase, com pausas; a que não carregou vai para a reserva e a prática segue
  await page.clock.runFor(10_000);
  await expect.poll(said).toBe("Encontre uma posição confortável.");
  await page.clock.runFor(20_000); // 3 min em 7 passos: o 2º passo começa por volta de 26 s
  await expect.poll(played).toContain("aoede/fa2676ee.mp3"); // "Agora, perceba o ar entrando…"
  await page.getByRole("button", { name: "Pausar" }).click();
  await expect.poll(played).toContain("aoede/7945b30e.mp3"); // "Vamos fazer uma pausa."
  await page.getByRole("button", { name: "Continuar" }).click();
  // desligar fica lembrado neste aparelho
  await page.getByRole("button", { name: "Voz guiada ligada" }).click();
  await expect(page.getByRole("button", { name: "Voz guiada desligada" })).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => localStorage.getItem("desenvolva.voz-guiada"))).toBe("off");
  await page.getByRole("button", { name: "Voz guiada desligada" }).click();
  await page.clock.runFor(160_000);
  await expect(page.getByRole("heading", { name: "Prática concluída" })).toBeVisible();
  await page.clock.runFor(10_000);
  await expect.poll(played).toContain("aoede/c1a83e41.mp3"); // "Quando quiser, abra os olhos devagar."
  expect(await said()).toBe("Encontre uma posição confortável.");
});

test("botão tocado mostra carregando e ignora toques repetidos até a resposta", async ({ page }) => {
  await enter(page);
  let posts = 0;
  await page.goto("/perfil/");
  // servidor lento: segura cada ação por 1,5 s
  await page.route("**/v1/me", async route => { if (route.request().method() === "PATCH") { posts++; await new Promise(r => setTimeout(r, 1500)); } await route.continue(); });
  const btn = page.getByRole("button", { name: "Salvar" }).first();
  await btn.click();
  await expect(btn).toHaveAttribute("aria-busy", "true");
  await expect(page.locator(".busybar")).toBeVisible();
  await btn.click({ force: true }); // segundo toque enquanto carrega
  await expect(btn).not.toHaveAttribute("aria-busy", "true", { timeout: 6000 });
  await expect(page.locator(".busybar")).toHaveCount(0);
  expect(posts).toBe(1);
});

test("modo jogo: o Mapa vira um mundo aberto e o NPC com sinal abre a mesma conversa", async ({ page }) => {
  await enter(page);
  // o Mapa não tem mais o atalho do modo jogo: ele liga no Perfil
  await page.goto("/mapa/");
  await expect(page.getByRole("button", { name: "Modo jogo: andar pelo mundo aberto" })).toHaveCount(0);
  await page.goto("/perfil/");
  await page.getByRole("switch", { name: "Modo jogo" }).click();
  await page.goto("/mapa/");
  const world = page.getByRole("application");
  await expect(world).toBeVisible();
  await expect(page.locator(".world-place")).toHaveText("Campo de Treino");
  // tocar no chão não quebra nada; o botão leva até a Nina e abre a conversa dela
  const box = (await world.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.6);
  // quem está na região onde você está (e quem tem sinal, em qualquer lugar) tem um botão "Ir até"
  await page.getByRole("button", { name: /Ir até Instrutora Nina/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Instrutora Nina", { timeout: 15_000 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"]).analyze();
  expect(r.violations.map(v => `${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
  // a escolha fica salva e aparece no Perfil; desligar volta ao mapa simples
  await page.goto("/perfil/");
  await expect(page.getByRole("switch", { name: "Modo jogo" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("switch", { name: "Modo jogo" }).click();
  await page.goto("/mapa/");
  await expect(page.getByRole("application")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Mentores" })).toBeVisible();
});
