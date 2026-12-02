// Capturas das mudanças de dezembro/2026 em recorrências, contratações e turmas,
// no Studio Aurora, para três manuais:
// - administrador (manual.html): 18-recorrencias-lista, 19-recorrencia-nova,
//   24-contratacao-detalhe, 24b-alterar-agenda, 24c-trocar-plano,
//   25-contratacao-nova;
// - Turmas (manual-turmas.html): 84b-turma-alterar, 95-contratacao-em-turma,
//   99b-trocar-turma;
// - Pilates mensal (manual-pilates-mensal.html): pm03b-contratacao-turma.
// Usa o Playwright. SÓ ABRE E PREENCHE TELAS: não clica em Cadastrar,
// Contratar, Trocar plano, Passar para a combinar, Salvar nem Trocar; nada é
// gravado.
//
// Uso: node scripts/cap-17-contratacoes-turmas.mjs (frontend e API no ar; a
// contratação mensal em turma da Sofia Barreto e a recorrência em turma da
// Fernanda Gomes no Aurora).
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { AURORA } from "./demo-config.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const { chromium } = await import(join(root, "node_modules/playwright/index.mjs"));

const APP = process.env.APP_URL ?? "http://localhost:3000";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "images");
// Contratação mensal em turma (Sofia Barreto) e recorrência em turma (Fernanda Gomes).
const CLIENT_PLAN = process.env.CLIENT_PLAN_ID ?? "b9331819-6481-48f5-8451-d9fe62bb8fd8";
const RECURRENCE = process.env.RECURRENCE_ID ?? "557bcd5c-ecdd-4560-9e44-03ae74c6c379";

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
  const dialog = page.locator('[role="dialog"], [role="alertdialog"]').last();
  await dialog.waitFor();
  await sleep(600);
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
  await sleep(400);
}

// Cliente, plano, período, modalidade e datas da contratação (sem contratar).
async function fillContract(client) {
  await page.locator("#client-plan-client").click();
  await page.locator("[cmdk-input]").fill(client.split(" ")[0]);
  await sleep(1000);
  await page.getByRole("option", { name: client }).click();
  await pick(page.locator("#client-plan-plan"), "Pilates Mensal");
  await pick(page.locator("#client-plan-months"), /6 meses/);
  await pick(page.locator("#client-plan-billing"), /Mensal/);
  await page.locator("#client-plan-start").pressSequentially("07122026");
  await page.locator("#client-plan-due").pressSequentially("10122026");
  await page.locator("#client-plan-due").blur();
  await sleep(1200);
}

// Bloco de um serviço na contratação (recorte).
const serviceBlock = (name) =>
  page
    .locator("h3", { hasText: name })
    .locator("xpath=ancestor::div[contains(@class,'rounded-control')][1]");

try {
  await page.goto(`${APP}/login`, { waitUntil: "networkidle" });
  await page.locator('input[type="email"]').fill(AURORA.email);
  await page.locator('input[type="password"]').fill(AURORA.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20000 });

  // ===== Recorrências: lista e nova (sem cadastrar) =====
  await page.goto(`${APP}/recorrencias`, { waitUntil: "networkidle" });
  await sleep(1000);
  await page.screenshot({ path: `${OUT}/18-recorrencias-lista.png` });

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${APP}/recorrencias/nova`, { waitUntil: "networkidle" });
  await page.locator("#recurrence-client").click();
  await page.locator("[cmdk-input]").fill("Beatriz");
  await sleep(1000);
  await page.getByRole("option", { name: "Beatriz Nogueira" }).click();
  await page.locator("#recurrence-service").click();
  await page.getByRole("option", { name: /Massagem/ }).first().click();
  await pick(page.locator("#recurrence-professional"), "Camila Rocha");
  await page.locator("#recurrence-start").pressSequentially("07122026");
  await page.locator("#recurrence-end").pressSequentially("31012027");
  await page.locator("#recurrence-end").blur();
  await page.getByRole("button", { name: "Terça-feira" }).click();
  await page.getByRole("button", { name: "Quinta-feira" }).click();
  await sleep(2500);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: `${OUT}/19-recorrencia-nova.png` });

  // ===== Contratação: nova (com o aviso de plano vigente) =====
  await page.setViewportSize({ width: 1440, height: 1250 });
  await page.goto(`${APP}/pacotes/contratacoes/nova`, { waitUntil: "networkidle" });
  await fillContract("Sofia Barreto");
  await pick(page.locator('[id$="-class"]').first(), /Pilates 9h/);
  await page.getByText(/Segunda-feira, 09:00/).click();
  await page.getByText(/Quarta-feira, 09:00/).click();
  await sleep(800);
  await page.screenshot({ path: `${OUT}/25-contratacao-nova.png` });
  // O bloco do Pilates na turma: manual de Turmas e de Pilates mensal.
  await serviceBlock("Pilates").screenshot({ path: `${OUT}/95-contratacao-em-turma.png` });
  await serviceBlock("Pilates").screenshot({ path: `${OUT}/pm03b-contratacao-turma.png` });

  // ===== Contratação: detalhe, Alterar agenda e Trocar plano =====
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto(`${APP}/pacotes/contratacoes/${CLIENT_PLAN}`, { waitUntil: "networkidle" });
  await sleep(1000);
  await page.screenshot({ path: `${OUT}/24-contratacao-detalhe.png` });
  await page.getByRole("button", { name: "Alterar agenda" }).first().click();
  await shotDialog("24b-alterar-agenda.png");
  await page.keyboard.press("Escape");
  await sleep(500);

  await page.goto(`${APP}/pacotes/contratacoes/${CLIENT_PLAN}/trocar`, { waitUntil: "networkidle" });
  await pick(page.locator("#client-plan-plan"), "Turma Pilates 06 meses");
  await pick(page.locator("#client-plan-months"), /6 meses/);
  await pick(page.locator("#client-plan-billing"), /Mensal/);
  await page.locator("#client-plan-start").pressSequentially("05012027");
  await page.locator("#client-plan-due").pressSequentially("10012027");
  await page.locator("#client-plan-due").blur();
  await sleep(1000);
  await page.screenshot({ path: `${OUT}/24c-trocar-plano.png` });

  // ===== Turmas: Alterar (horário com alunos fixos travado) =====
  await page.setViewportSize({ width: 1440, height: 1250 });
  await page.goto(`${APP}/turmas`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Alterar Pilates 10h/ }).first().click();
  await page.getByText(/aluno(s)? fixo(s)?: não pode/).first().waitFor({ timeout: 15000 });
  // O nome vem selecionado (foco inicial): tira a seleção para a imagem.
  await page.keyboard.press("End");
  await shotDialog("84b-turma-alterar.png");
  await page.keyboard.press("Escape");

  // ===== Recorrência em turma: Trocar turma ou dias =====
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${APP}/recorrencias/${RECURRENCE}`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Trocar turma ou dias/ }).first().click();
  await shotDialog("99b-trocar-turma.png");
  await page.keyboard.press("Escape");

  console.log("Capturas feitas em", OUT);
} finally {
  await browser.close();
}
