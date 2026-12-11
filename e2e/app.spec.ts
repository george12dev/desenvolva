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
  await expect(page.getByTestId("next-why")).not.toBeEmpty();
  const nav = page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link");
  await expect(nav).toHaveText(["Início", "Treinar", "Laboratório", "Jornada", "Biblioteca"]);
  // no começo, só Missões e Mapa (o resto aparece quando um mentor apresenta) e "Todas"
  const bar = page.getByRole("navigation", { name: "Janelas do personagem" }).getByRole("button");
  await expect(bar).toHaveText([/Missões/, /Mapa/, /Todas/]);
  await page.locator("#hot-todas").click();
  await expect(bar).toHaveCount(6);
  await expect(page.getByText("Seus seis caminhos")).toBeHidden();
  await page.getByText("Ver mais").click();
  await expect(page.getByText("Seus seis caminhos")).toBeVisible();
});

test("a meta de hoje diz qual habilidade cada item treina e quando usar", async ({ page }) => {
  await enter(page);
  const hint = page.locator(".next.day").getByTestId("skill-hint").first();
  await expect(hint).toContainText(/Habilidade .+: use quando/);
  await hint.click();
  const dlg = page.getByRole("dialog");
  await expect(dlg.getByTestId("when-to-use")).toContainText("Exemplo:");
  await expect(dlg.getByRole("button", { name: /Praticar esta técnica/ })).toBeVisible();
});

test("sinal ! na aba que tem algo para fazer, e some ao abrir", async ({ page }) => {
  await enter(page);
  const nav = page.getByRole("navigation", { name: "Navegação principal" });
  // no Início, o próprio Início não tem sinal
  await expect(nav.getByRole("link", { name: /Início/ }).getByRole("img", { name: "a meta de hoje está esperando" })).toHaveCount(0);
  await nav.getByRole("link", { name: /Treinar/ }).click();
  await expect(nav.getByRole("link", { name: /Início/ }).getByRole("img", { name: "a meta de hoje está esperando" })).toBeVisible();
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
  await dlg.getByRole("button", { name: "Foi outro" }).click();
  await expect(dlg).toContainText("Qual monstro apareceu?");
  await dlg.getByRole("button", { name: /Holofote/ }).click();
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
  await expect(chips).toHaveCount(6);
  const n = 6;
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

test("personagem aparece no Início e na Jornada, e o RPG discreto esconde tudo", async ({ page }) => {
  await enter(page);
  await expect(page.locator(".charstrip")).toContainText(/Nv base \d+ · Aprendiz Nv \d+/);
  await page.goto("/evolucao/?tab=jornada"); // endereço antigo: vai para a Jornada
  await expect(page).toHaveURL(/\/jornada\//);
  await expect(page.getByRole("heading", { name: "Aprendiz" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Personagem: Aprendiz" })).toBeVisible();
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

test("Ficha da Jornada: atributos, atalhos para um momento difícil e runas", async ({ page }) => {
  await enter(page);
  await page.goto("/jornada/");
  await expect(page.getByRole("heading", { name: "Atributos" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Runas", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Respirar" })).toBeVisible();
  await page.getByRole("button", { name: "Um pensamento apareceu" }).click();
  await expect(page.getByRole("dialog")).toContainText("Qual monstro apareceu?");
});

test("árvore de habilidades: um ponto desbloqueia uma técnica real", async ({ page }) => {
  await enter(page);
  await (await suggestedMission(page)).click();
  await page.getByRole("dialog").getByRole("button", { name: /Concluir/ }).click();
  await page.getByRole("button", { name: "Registrar participação" }).click();
  await expect(page.locator(".toast")).toContainText("XP");
  await page.goto("/jornada/?tab=ficha&win=habilidades");
  await expect(page.getByRole("heading", { name: "Árvore de habilidades" })).toBeVisible();
  await page.getByRole("button", { name: /Varredura Corporal/ }).click();
  const dlg = page.getByRole("dialog");
  await expect(dlg.getByRole("heading", { name: "Varredura Corporal" })).toBeVisible();
  await dlg.getByRole("button", { name: /Desbloquear · 1 ponto/ }).click();
  await expect(page.locator(".toast")).toContainText("Varredura Corporal desbloqueada");
  await expect(dlg.getByText("Nível 1")).toBeVisible();
});

test("registrar pensamento vence o monstro e dá a carta", async ({ page }) => {
  await enter(page);
  await page.goto("/treinar/?tab=laboratorio"); // endereço antigo: vai para o Laboratório
  await expect(page).toHaveURL(/\/laboratorio\//);
  await page.getByRole("button", { name: "Registrar pensamento" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByRole("button", { name: /Remoedor/ }).click();
  await dlg.getByRole("radio", { name: "Fiz mesmo assim" }).click();
  await dlg.getByLabel(/O que você fez\?/).fill("Mandei a mensagem e fui dormir sem reler.");
  await dlg.getByRole("button", { name: "Registrar" }).click();
  await expect(page.locator(".toast")).toContainText(/Remoedor/);
  await page.goto("/jornada/?tab=bestiario");
  await page.getByRole("button", { name: /Remoedor/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Mandei a mensagem"); // na carta (ou entre as respostas, se a carta já existia)
  await expect(page.getByRole("dialog")).toContainText("Efeito da carta");
});

test("equipamento: o primeiro item é ganho e pode ser equipado", async ({ page }) => {
  await enter(page);
  await page.goto("/jornada/?tab=ficha&win=equipamento");
  await page.getByText("Itens", { exact: true }).click();
  await page.getByRole("button", { name: /Bastão de Aprendiz/ }).last().click();
  const dlg = page.getByRole("dialog");
  if (await dlg.getByRole("button", { name: "Guardar" }).isVisible()) await dlg.getByRole("button", { name: "Guardar" }).click();
  await dlg.getByRole("button", { name: "Equipar" }).click();
  await expect(page.locator(".toast")).toContainText("Bastão de Aprendiz equipado");
  await expect(page.getByRole("button", { name: "Mão: Bastão de Aprendiz" })).toBeVisible();
});

test("chefe: escolher uma situação real e enfrentar o primeiro degrau; aceitar um mentor", async ({ page }) => {
  await enter(page);
  await page.goto("/evolucao/?tab=personagem&win=missoes"); // endereço antigo: vai para Jornada › Missões
  await expect(page.getByRole("region", { name: "Janela Missões" })).toBeVisible();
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
  await page.getByRole("button", { name: /Sêneca/ }).click();
  const accept = dlg.getByRole("button", { name: "Aceitar as missões" });
  if (await accept.isVisible()) await accept.click();
  await expect(accept).toBeHidden();
  await expect(dlg).toContainText("No fim: Colar");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Diário de missões" })).toBeVisible();
  await expect(page.locator(".quest", { hasText: "Sêneca" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Mudança de classe" })).toBeVisible();
});

test("mochila: abas com o que foi ganho e lembranças de práticas reais; janelas por atalho", async ({ page }) => {
  await enter(page);
  await (await suggestedMission(page)).click();
  await page.getByRole("dialog").getByRole("button", { name: /Concluir/ }).click();
  await page.getByRole("button", { name: "Registrar participação" }).click();
  await expect(page.locator(".toast")).toContainText("XP");
  await page.goto("/jornada/");
  const all = page.locator("#hot-todas"); // as janelas aparecem quando um mentor apresenta, ou todas de uma vez
  await expect(page.locator("#hot-mapa")).toBeVisible();
  if (await all.isVisible()) await all.click();
  await page.locator("#hot-mochila").click();
  await expect(page.getByRole("region", { name: "Janela Mochila" })).toBeVisible();
  await page.getByRole("tab", { name: "Equip", exact: true }).click();
  await expect(page.getByRole("button", { name: /Bastão de Aprendiz/ })).toBeVisible();
  await page.getByRole("tab", { name: "Diversos" }).click();
  await page.getByRole("button", { name: /Pegada de Viajante, quantidade \d+/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Cai sempre que você concluir uma missão");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+KeyS");
  await expect(page.getByRole("heading", { name: "Árvore de habilidades" })).toBeVisible();
  await page.keyboard.press("Alt+KeyB"); // uma janela por vez: troca para o Bestiário
  await expect(page.getByRole("region", { name: "Janela Bestiário" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Janela Habilidades" })).toHaveCount(0);
  await page.keyboard.press("Escape"); // Esc fecha a janela
  await expect(page.getByRole("region", { name: "Janela Bestiário" })).toHaveCount(0);
  await page.goto("/treinar/"); // a barra de janelas está em todas as páginas
  await page.locator("#hot-missoes").click();
  await expect(page.getByRole("heading", { name: "Mentores" })).toBeVisible();
  await page.getByRole("button", { name: "Fechar janela Missões" }).click();
  await expect(page.getByRole("region", { name: "Janela Missões" })).toHaveCount(0);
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
  await page.getByRole("button", { name: "Um monstro apareceu agora" }).click();
  await expect(page.getByRole("dialog")).toContainText("Qual monstro apareceu?");
});

test("guia pelos NPCs: a meta de hoje traz a Nina, ela oferece a missão e o diário mostra a tarefa", async ({ page }) => {
  await enter(page);
  const item = page.locator('.daylist li[data-kind="npc"]');
  await expect(item).toContainText("Fale com Instrutora Nina");
  await item.getByRole("button", { name: "Falar" }).click();
  const dlg = page.getByRole("dialog");
  await expect(dlg).toContainText("Bem-vindo ao Campo de Treino");
  await dlg.getByRole("button", { name: "Continuar" }).click();
  await dlg.getByRole("button", { name: "Aceitar a missão" }).click();
  await expect(page.locator(".toast")).toContainText("Missão de Instrutora Nina aceita");
  await expect(dlg).toContainText("Tarefa 1 de 3: Primeiro passo");
  await page.keyboard.press("Escape");
  // aceitar já conta na meta de hoje; a tarefa seguinte aparece como extra, sem cobrança
  await expect(item).toHaveClass(/done/);
  await expect(page.getByTestId("guide-pointer")).toContainText("Tarefa de Instrutora Nina: Primeiro passo");
  await page.locator("#hot-mapa").click();
  const win = page.getByRole("region", { name: "Janela Mapa" });
  await expect(win.getByTestId("guide-card")).toBeVisible();
  await expect(win.getByRole("heading", { name: "Diário de missões" })).toBeVisible();
  await expect(win.locator(".quest", { hasText: "Primeiro passo" })).toBeVisible();
});

test("abas funcionam pelo teclado e folhas devolvem o foco", async ({ page }) => {
  await enter(page);
  await page.goto("/treinar/");
  await page.locator("#tab-missoes").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#tab-mindfulness")).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("Mindfulness aqui não é para esvaziar a mente");
  await page.goto("/");
  const start = await suggestedMission(page);
  await start.focus(); await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(start).toBeFocused();
});

test("galeria da arte: classes e monstros animados em 8 direções", async ({ page }) => {
  await page.goto("/sobre/sprites/");
  await expect(page.getByRole("heading", { name: "Arte do jogo" })).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole("img", { name: "Personagem: Aprendiz" }).first()).toBeVisible();
  await expect(page.getByRole("img", { name: "Monstro: Holofote" })).toHaveCount(13);
});

for (const path of ["/", "/treinar/", "/treinar/?tab=mindfulness", "/treinar/?tab=autoestima", "/laboratorio/", "/jornada/", "/jornada/?tab=missoes", "/jornada/?tab=bestiario", "/jornada/?tab=mapa", "/biblioteca/", "/evolucao/", "/perfil/"]) {
  test(`acessibilidade sem violações: ${path}`, async ({ page }) => {
    await enter(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"]).analyze();
    expect(r.violations.map(v => `${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
  });
}

test("mindfulness: voz guiada escolhe a voz mais natural, fala com pausas, lembra a escolha e avisa o fim", async ({ page }) => {
  // Motor de fala falso: guarda o que seria dito e com qual voz (o Chromium de teste não tem vozes).
  await page.addInitScript(() => {
    const said: string[] = [], voices: string[] = [];
    Object.assign(window, { __said: said, __voices: voices });
    const list = [
      { name: "Eddy (Português (Brasil))", lang: "pt-BR", localService: true },
      { name: "Microsoft Maria - Portuguese (Brazil)", lang: "pt-BR", localService: true },
      { name: "Google português do Brasil", lang: "pt-BR", localService: false },
      { name: "Samantha", lang: "en-US", localService: true },
    ];
    class U { text: string; lang = ""; voice: { name: string } | null = null; rate = 1; pitch = 1; volume = 1; onend: (() => void) | null = null; constructor(t: string) { this.text = t; } }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: U, configurable: true });
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
      speak: (u: U) => { if (u.text) { said.push(u.text); voices.push(u.voice?.name ?? ""); setTimeout(() => u.onend?.(), 300); } },
      cancel: () => {}, getVoices: () => list, addEventListener: () => {}, removeEventListener: () => {},
    } });
  });
  await page.clock.install();
  await enter(page);
  await page.goto("/jornada/");
  await page.getByRole("button", { name: "Respirar" }).click();
  const said = () => page.evaluate(() => (window as unknown as { __said: string[] }).__said.join(" | "));
  await page.clock.runFor(2000);
  await expect.poll(said).toContain("Vamos começar");
  // frase por frase, com pausas: a instrução só chega depois da abertura
  await page.clock.runFor(10_000);
  await expect.poll(said).toContain("Encontre uma posição confortável.");
  expect(await page.evaluate(() => (window as unknown as { __voices: string[] }).__voices[0])).toBe("Google português do Brasil");
  await expect(page.getByText("Voz: Google português do Brasil")).toBeVisible();
  await page.clock.runFor(20_000); // 3 min em 7 passos: o 2º passo começa por volta de 26 s
  await expect.poll(said).toContain("Agora, perceba o ar entrando");
  // trocar de voz fica lembrado neste aparelho
  await page.getByRole("button", { name: "Ouvir outra voz" }).click();
  await expect(page.getByText("Voz: Maria")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("desenvolva.voz-guiada.voz"))).toBe("Microsoft Maria - Portuguese (Brazil)");
  await expect(page.getByText(/voz fica mais natural/)).toBeVisible();
  await page.getByRole("button", { name: "Pausar" }).click();
  await expect.poll(said).toContain("Vamos fazer uma pausa.");
  await page.getByRole("button", { name: "Continuar" }).click();
  // desligar fica lembrado neste aparelho
  await page.getByRole("button", { name: "Voz guiada ligada" }).click();
  await expect(page.getByRole("button", { name: "Voz guiada desligada" })).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => localStorage.getItem("desenvolva.voz-guiada"))).toBe("off");
  await page.getByRole("button", { name: "Voz guiada desligada" }).click();
  await page.clock.runFor(160_000);
  await expect(page.getByRole("heading", { name: "Prática concluída" })).toBeVisible();
  await page.clock.runFor(10_000);
  await expect.poll(said).toContain("abra os olhos devagar");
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
