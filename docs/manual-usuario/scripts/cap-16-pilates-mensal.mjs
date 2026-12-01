// Capturas do Manual de Pilates mensal (manual-pilates-mensal.html), no Studio
// Aurora: o serviço Pilates, o formulário de plano (2x por semana, 12 meses a
// 0%), a nova contratação mensal em turma, as sessões do plano com o Repor em
// turma e a confirmação de cancelar a contratação.
// Usa o Playwright. SÓ ABRE E PREENCHE TELAS: não clica em Salvar, Cadastrar,
// Contratar, Repor em turma nem Cancelar contratação; nada é gravado.
//
// Uso: node scripts/cap-16-pilates-mensal.mjs (precisa do frontend e da API no
// ar e da contratação mensal em turma da Sofia Barreto no Aurora).
// Saídas em images/: pm01-servico, pm02-plano, pm03a-contratacao-condicoes,
// pm03b-contratacao-turma,
// pm04-contratacao-detalhe, pm05-sessoes, pm06-repor-em-turma, pm07-cancelar.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { AURORA } from "./demo-config.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const { chromium } = await import(join(root, "node_modules/playwright/index.mjs"));

const APP = process.env.APP_URL ?? "http://localhost:3000";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "images");
// Contratação mensal em turma usada nas telas de sessões e cancelamento.
const CLIENT_PLAN = process.env.CLIENT_PLAN_ID ?? "b9331819-6481-48f5-8451-d9fe62bb8fd8";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
// O indicador do Next em desenvolvimento ("N") não entra nas imagens.
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = "nextjs-portal{display:none!important}";
    document.head.appendChild(style);
  });
});
const page = await context.newPage();

// Recorte do diálogo aberto, com uma folga em volta.
async function shotDialog(path, pad = 24) {
  // Pelo CSS: com um Select aberto, o Radix esconde o diálogo da busca por papel.
  const dialog = page.locator('[role="dialog"], [role="alertdialog"]').last();
  await dialog.waitFor();
  await sleep(500);
  const box = await dialog.boundingBox();
  await page.screenshot({
    path: `${OUT}/${path}`,
    clip: { x: box.x - pad, y: box.y - pad, width: box.width + pad * 2, height: box.height + pad * 2 },
  });
}

// Escolhe uma opção de um Select do Radix pelo gatilho.
async function pick(trigger, option) {
  await trigger.click();
  await page.getByRole("option", { name: option }).first().click();
  await sleep(300);
}

try {
  await page.goto(`${APP}/login`, { waitUntil: "networkidle" });
  await page.locator('input[type="email"]').fill(AURORA.email);
  await page.locator('input[type="password"]').fill(AURORA.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20000 });

  // ===== Serviço: preço da aula avulsa e Aceitar turmas (sem salvar) =====
  await page.goto(`${APP}/servicos`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Alterar Pilates" }).first().click();
  await page.locator("#service-price").waitFor();
  await page.locator("#service-price").fill("");
  await page.locator("#service-price").pressSequentially("5000");
  await page.locator("#service-name").focus();
  await shotDialog("pm01-servico.png");
  await page.keyboard.press("Escape");

  // ===== Plano: Pilates 2x por semana, R$ 190, 12 meses a 0% (sem cadastrar) =====
  await page.goto(`${APP}/pacotes/planos/novo`, { waitUntil: "networkidle" });
  await page.locator("#plan-name").fill("Pilates 2x por semana");
  await page.locator("#plan-services").click();
  await page.getByRole("option", { name: /^Pilates/ }).first().click();
  await page.keyboard.press("Escape");
  await sleep(300);
  await pick(page.getByRole("combobox", { name: "Atendimentos por semana de Pilates" }), "2× por semana");
  await page.locator("#plan-price").pressSequentially("19000");
  await page.locator("#plan-description").fill("Mensalidade sem fidelidade: cancela quando quiser.");
  if ((await page.locator('input[id$="-months"]').count()) === 0) {
    await page.getByRole("button", { name: "Adicionar período" }).click();
  }
  await page.locator('input[id$="-months"]').first().fill("12");
  await page.locator('input[id$="-discount"]').first().fill("0");
  await page.locator('input[id$="-monthly"]').first().fill("0");
  await page.locator("#plan-name").focus();
  await sleep(500);
  await page.screenshot({ path: `${OUT}/pm02-plano.png` });

  // ===== Nova contratação: mensal, na turma das 9h (sem contratar) =====
  await page.goto(`${APP}/pacotes/contratacoes/nova`, { waitUntil: "networkidle" });
  await page.locator("#client-plan-client").click();
  await page.getByRole("option").first().click();
  await sleep(300);
  await pick(page.locator("#client-plan-plan"), "Pilates Mensal");
  await pick(page.locator("#client-plan-months"), /6 meses/);
  await pick(page.locator("#client-plan-billing"), /Mensal/);
  // Datas digitadas, como a clínica faz no dia a dia.
  await page.locator("#client-plan-start").fill("");
  await page.locator("#client-plan-start").pressSequentially("01122026");
  await page.locator("#client-plan-due").pressSequentially("10122026");
  await page.locator("#client-plan-due").blur();
  // Topo do formulário: cliente, plano, período, modalidade e vencimento.
  await page.locator("main .overflow-auto").first().evaluate((el) => el.scrollTo({ top: 0 }));
  await sleep(500);
  await page.screenshot({ path: `${OUT}/pm03a-contratacao-condicoes.png` });
  const group = page.getByLabel("Turma");
  await pick(group, /Pilates 9h/);
  const days = page.getByRole("checkbox");
  if ((await days.count()) > 0) {
    await days.nth(0).click();
    await days.nth(2).click();
  } else {
    // Dias como botões ou switches: segunda e quarta.
    await page.getByRole("switch").nth(0).click();
    await page.getByRole("switch").nth(2).click();
  }
  await sleep(800);
  await page.screenshot({ path: `${OUT}/pm03b-contratacao-turma.png`, fullPage: false });

  // ===== Contratação da Sofia: detalhe, sessões e Repor em turma (sem salvar) =====
  await page.goto(`${APP}/pacotes/contratacoes/${CLIENT_PLAN}`, { waitUntil: "networkidle" });
  await sleep(800);
  await page.screenshot({ path: `${OUT}/pm04-contratacao-detalhe.png` });
  await page.getByRole("button", { name: /Ver sessões/ }).first().click();
  await page.getByRole("dialog").waitFor();
  await page.getByRole("button", { name: /^Repor em turma a sessão/ }).first().waitFor({ timeout: 15000 });
  await shotDialog("pm05-sessoes.png");
  await page.getByRole("button", { name: /^Repor em turma a sessão/ }).first().click();
  await page.getByRole("heading", { name: "Repor em turma" }).waitFor();
  await sleep(600);
  const replace = page.getByRole("dialog").last();
  const combos = replace.getByRole("combobox");
  await pick(combos.nth(0), /Pilates 10h/);
  // Escolhe a segunda sessão da lista (a primeira é o mesmo dia da aula).
  await combos.nth(1).click();
  await page.getByRole("option").nth(1).click();
  await sleep(400);
  await shotDialog("pm06-repor-em-turma.png");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await sleep(500);

  // ===== Cancelar contratação: só a confirmação (sem confirmar) =====
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Cancelar contratação" }).first().click();
  await shotDialog("pm07-cancelar.png");
} finally {
  await browser.close();
}
