import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

import { chromium, devices } from "playwright";

const port = Number(process.env.QA_PORT ?? 3010);
const baseUrl = `http://127.0.0.1:${port}`;
const outputDir = path.resolve("qa-artifacts", "sprint-2a");
const buildLogPath = path.join(outputDir, "build.log");
const startLogPath = path.join(outputDir, "start.log");

const routes = [
  "/dashboard",
  "/food",
  "/food/add",
  "/progress",
  "/training",
  "/cardio",
  "/reports",
  "/weekly-check-in",
  "/settings",
  "/sign-in"
];

function slug(route) {
  return route === "/dashboard" ? "dashboard" : route.replaceAll("/", "-").replace(/^-/, "");
}

async function waitForServer(url, timeoutMs = 45_000) {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(url, { redirect: "manual" });
      if (response.status >= 200 && response.status < 500) {
        return;
      }
    } catch {
      await delay(750);
      continue;
    }

    await delay(750);
  }

  throw new Error(`Server did not become ready at ${url} within ${timeoutMs}ms.`);
}

async function runCommand(command, args, env, logFile, timeoutMs = 300_000) {
  await fs.mkdir(path.dirname(logFile), { recursive: true });
  const logHandle = await fs.open(logFile, "w");

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: process.cwd(),
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"]
    });

    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`${command} ${args.join(" ")} timed out after ${timeoutMs}ms.`));
    }, timeoutMs);

    child.stdout.on("data", async (chunk) => {
      await logHandle.appendFile(chunk);
    });

    child.stderr.on("data", async (chunk) => {
      await logHandle.appendFile(chunk);
    });

    child.on("error", async (error) => {
      clearTimeout(timer);
      await logHandle.close();
      reject(error);
    });

    child.on("exit", async (code) => {
      clearTimeout(timer);
      await logHandle.close();

      if (code === 0) {
        resolve(undefined);
        return;
      }

      reject(new Error(`${command} ${args.join(" ")} exited with code ${code ?? "unknown"}.`));
    });
  });
}

async function startServer(logFile) {
  await fs.mkdir(path.dirname(logFile), { recursive: true });
  const logHandle = await fs.open(logFile, "w");
  const child = spawn("npm", ["start"], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"]
  });

  child.stdout.on("data", async (chunk) => {
    await logHandle.appendFile(chunk);
  });

  child.stderr.on("data", async (chunk) => {
    await logHandle.appendFile(chunk);
  });

  child.on("exit", async () => {
    await logHandle.close();
  });

  await waitForServer(`${baseUrl}/dashboard`);

  return child;
}

async function inspectRoute(browser, route) {
  const context = await browser.newContext({
    ...devices["iPhone 13"]
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const requestFailures = [];

  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });

  page.on("requestfailed", (request) => {
    requestFailures.push(
      `${request.method()} ${request.url()} :: ${request.failure()?.errorText ?? "Unknown failure"}`
    );
  });

  const response = await page.goto(`${baseUrl}${route}`, {
    waitUntil: "domcontentloaded",
    timeout: 20_000
  });

  await page.waitForSelector("body");
  await page.waitForTimeout(1200);
  await fs.mkdir(outputDir, { recursive: true });
  await page.screenshot({
    path: path.join(outputDir, `${slug(route)}.png`),
    fullPage: true
  });

  const bodyText = await page.locator("body").innerText();
  const heading = (await page.locator("h1").first().textContent())?.trim() ?? null;
  const navLabels = await page.locator("nav a span").allTextContents();
  const formCount = await page.locator("form").count();

  const result = {
    route,
    status: response?.status() ?? null,
    heading,
    navLabels,
    formCount,
    consoleErrors,
    requestFailures,
    checks: {
      hasBodyText: bodyText.length > 100,
      hasBottomNav:
        route === "/sign-in" ? navLabels.length === 0 : navLabels.join("|") === "Dashboard|Food|Progress|Training|Reports"
    }
  };

  if (route === "/dashboard") {
    Object.assign(result.checks, {
      hasSmartCoaching: bodyText.includes("Daily coaching"),
      hasDailyCheckIn: bodyText.includes("Daily check-in"),
      hasWeeklyAverages:
        bodyText.includes("Weekly avg calories") && bodyText.includes("Weekly avg protein"),
      hasCutQuality: bodyText.includes("Cut quality score"),
      hasStreaks: bodyText.includes("Logging streak") && bodyText.includes("Protein days"),
      hasTrendWidgets:
        bodyText.includes("Weight trend") &&
        bodyText.includes("Protein trend") &&
        bodyText.includes("Calorie trend") &&
        bodyText.includes("Deficit trend")
    });
  }

  if (route === "/progress") {
    Object.assign(result.checks, {
      hasComparisonSlider: (await page.locator('input[type="range"]').count()) > 0,
      hasWeightChange: bodyText.includes("Weight change"),
      hasWaistChange: bodyText.includes("Waist change")
    });
  }

  if (route === "/reports") {
    Object.assign(result.checks, {
      hasChart: (await page.locator("svg").count()) > 0
    });
  }

  if (route === "/settings") {
    Object.assign(result.checks, {
      hasProfileForm: bodyText.includes("Profile and macro targets")
    });
  }

  await context.close();
  return result;
}

async function checkPwa(browser) {
  const context = await browser.newContext({
    ...devices["iPhone 13"]
  });
  const page = await context.newPage();

  await page.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded", timeout: 20_000 });
  await page.waitForTimeout(2500);

  const initial = await page.evaluate(async () => {
    const manifestHref =
      document.querySelector('link[rel="manifest"]')?.getAttribute("href") ??
      document.querySelector('link[rel="manifest"]')?.getAttribute("src") ??
      null;

    return {
      manifestHref,
      serviceWorkerSupported: "serviceWorker" in navigator,
      registrationCount:
        "serviceWorker" in navigator ? (await navigator.serviceWorker.getRegistrations()).length : -1
    };
  });

  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);

  const afterReload = await page.evaluate(async () => {
    return {
      controller: Boolean(navigator.serviceWorker?.controller),
      registrationCount:
        "serviceWorker" in navigator ? (await navigator.serviceWorker.getRegistrations()).length : -1
    };
  });

  await context.setOffline(true);
  const offlinePage = await context.newPage();
  let offlineWorked = false;

  try {
    await offlinePage.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded", timeout: 15_000 });
    await offlinePage.waitForSelector("body", { timeout: 5_000 });
    const text = await offlinePage.locator("body").innerText();
    offlineWorked = text.includes("Welcome back") || text.includes("You’re offline");
  } catch {
    offlineWorked = false;
  }

  await context.close();

  return {
    initial,
    afterReload,
    offlineWorked,
    installabilitySignals: {
      hasManifest: Boolean(initial.manifestHref),
      hasServiceWorkerRegistration: initial.registrationCount > 0,
      controlsPageAfterReload: afterReload.controller
    }
  };
}

async function stopServer(child) {
  if (!child || child.killed) {
    return;
  }

  child.kill("SIGTERM");

  await new Promise((resolve) => {
    child.once("exit", resolve);
    setTimeout(() => {
      if (!child.killed) {
        child.kill("SIGKILL");
      }
      resolve(undefined);
    }, 5_000);
  });
}

async function main() {
  await fs.mkdir(outputDir, { recursive: true });
  await runCommand("npm", ["run", "build"], {}, buildLogPath);

  let server;

  try {
    server = await startServer(startLogPath);
    const browser = await chromium.launch({ headless: true });
    const routeResults = [];

    for (const route of routes) {
      routeResults.push(await inspectRoute(browser, route));
    }

    const pwa = await checkPwa(browser);
    await browser.close();

    const results = {
      baseUrl,
      buildLogPath,
      startLogPath,
      routeResults,
      pwa
    };

    await fs.writeFile(path.join(outputDir, "qa-results.json"), JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
  } finally {
    await stopServer(server);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
