import fs from "node:fs/promises";
import path from "node:path";
import { chromium, devices } from "playwright";

const baseUrl = process.env.QA_BASE_URL ?? "http://localhost:3000";
const outputDir = path.resolve("qa-artifacts", "production");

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
    timeout: 15000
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
    result.checks.hasCalorieCards = bodyText.includes("Calorie target") && bodyText.includes("Remaining calories");
    result.checks.hasProteinTarget = bodyText.includes("Protein target");
    result.checks.hasGoalDate = bodyText.includes("Estimated goal date");
    result.checks.hasWarnings = bodyText.includes("Coaching warnings");
  }

  if (route === "/food") {
    result.checks.hasRecentFoods = bodyText.includes("Recent foods");
    result.checks.hasDuplicateMeal = bodyText.includes("Duplicate meal");
    result.checks.hasEditDelete = bodyText.includes("Egg white oats bowl") || bodyText.includes("Chicken rice box");
  }

  if (route === "/food/add") {
    result.checks.hasRecentFoodButtons = bodyText.includes("Recent foods");
  }

  if (route === "/progress") {
    result.checks.hasComparisonSlider = (await page.locator('input[type="range"]').count()) > 0;
    result.checks.hasWaistChange = bodyText.includes("Waist change");
  }

  if (route === "/reports") {
    result.checks.hasChart = (await page.locator("svg").count()) > 0;
  }

  if (route === "/settings") {
    result.checks.hasProfileForm = bodyText.includes("Profile and macro targets");
  }

  await context.close();
  return result;
}

async function checkPwa(browser) {
  const context = await browser.newContext({
    ...devices["iPhone 13"]
  });
  const page = await context.newPage();

  await page.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded", timeout: 15000 });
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
    await offlinePage.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded", timeout: 15000 });
    await offlinePage.waitForSelector("body", { timeout: 5000 });
    const text = await offlinePage.locator("body").innerText();
    offlineWorked = text.includes("Welcome back") || text.includes("You’re offline");
  } catch {
    offlineWorked = false;
  }

  await context.close();

  return {
    initial,
    afterReload,
    offlineWorked
  };
}

async function main() {
  await fs.mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const routeResults = [];

  for (const route of routes) {
    routeResults.push(await inspectRoute(browser, route));
  }

  const pwa = await checkPwa(browser);

  await browser.close();
  const results = { routeResults, pwa };
  await fs.writeFile(path.join(outputDir, "qa-results.json"), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
